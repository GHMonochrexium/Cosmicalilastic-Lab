import { useEffect, useRef, useState } from 'react';
import { SliderControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';

export interface VirusParams {
  initialViruses: number;
  replicationRate: number; // relative rate
  immuneResponseStrength: number; // 0..100
  immuneCellCount: number;
  infectionProbability: number; // 0..100%
}

export const DEFAULT_VIRUS_PARAMS: VirusParams = {
  initialViruses: 24,
  replicationRate: 1.4,
  immuneResponseStrength: 58,
  immuneCellCount: 10,
  infectionProbability: 65,
};

interface HostCell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  state: 'healthy' | 'infected' | 'cleared';
  viralLoad: number;
}

interface Virion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  neutralized: boolean;
  rot: number;
  age: number;
}

interface ImmuneCell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  activity: number;
}

interface Antibody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  life: number;
}

export function VirusControls({
  params,
  onChange,
}: {
  params: VirusParams;
  onChange: (next: VirusParams) => void;
}) {
  return (
    <div className="space-y-4">
      <SliderControl
        label="Initial viral particles"
        value={params.initialViruses}
        min={4}
        max={70}
        step={1}
        unit="qty"
        onChange={(v) => onChange({ ...params, initialViruses: v })}
      />
      <SliderControl
        label="Viral replication rate"
        value={params.replicationRate}
        min={0.2}
        max={3.5}
        step={0.1}
        precision={1}
        unit="×"
        onChange={(v) => onChange({ ...params, replicationRate: v })}
      />
      <SliderControl
        label="Immune response strength"
        value={params.immuneResponseStrength}
        min={10}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, immuneResponseStrength: v })}
      />
      <SliderControl
        label="Immune cell quantity"
        value={params.immuneCellCount}
        min={2}
        max={24}
        step={1}
        unit="cells"
        onChange={(v) => onChange({ ...params, immuneCellCount: v })}
      />
      <SliderControl
        label="Infection probability"
        value={params.infectionProbability}
        min={10}
        max={100}
        step={5}
        unit="%"
        onChange={(v) => onChange({ ...params, infectionProbability: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        Educational illustrative model only—not a medical diagnostic or predictive tool. Drag to
        pan or scroll to zoom across the tissue microenvironment.
      </p>
    </div>
  );
}

export function VirusImmuneSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  reducedMotion,
  onReadouts,
}: ControlProps & { params: VirusParams }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ params, running, speedMultiplier, theme, reducedMotion, onReadouts });
  propsRef.current = { params, running, speedMultiplier, theme, reducedMotion, onReadouts };

  const simRef = useRef<{
    cells: HostCell[];
    viruses: Virion[];
    immune: ImmuneCell[];
    antibodies: Antibody[];
    neutralizedCount: number;
    antibodyConcentration: number;
    elapsed: number;
    zoom: number;
    panX: number;
    panY: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
  }>({
    cells: [],
    viruses: [],
    immune: [],
    antibodies: [],
    neutralizedCount: 0,
    antibodyConcentration: 12,
    elapsed: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const [zoomPct, setZoomPct] = useState(100);

  const resetTissue = () => {
    const s = simRef.current;
    const p = propsRef.current.params;
    s.cells = [];
    for (let i = 0; i < 18; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      s.cells.push({
        x: -310 + col * 124 + (Math.random() - 0.5) * 44,
        y: -155 + row * 155 + (Math.random() - 0.5) * 44,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        r: 26 + Math.random() * 8,
        state: 'healthy',
        viralLoad: 0,
      });
    }
    s.viruses = [];
    for (let i = 0; i < p.initialViruses; i++) {
      s.viruses.push({
        x: (Math.random() - 0.5) * 760,
        y: (Math.random() - 0.5) * 440,
        vx: (Math.random() - 0.5) * 58,
        vy: (Math.random() - 0.5) * 58,
        neutralized: false,
        rot: Math.random() * Math.PI * 2,
        age: 0,
      });
    }
    s.immune = [];
    for (let i = 0; i < p.immuneCellCount; i++) {
      s.immune.push({
        x: (Math.random() - 0.5) * 700,
        y: (Math.random() - 0.5) * 380,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        r: 17,
        activity: 0.4,
      });
    }
    s.antibodies = [];
    s.neutralizedCount = 0;
    s.antibodyConcentration = 10 + p.immuneResponseStrength * 0.25;
    s.elapsed = 0;
  };

  useEffect(() => {
    resetTissue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    simRef.current.zoom = 1;
    simRef.current.panX = 0;
    simRef.current.panY = 0;
    setZoomPct(100);
  }, [cameraResetSignal]);

  // Adjust immune cell count live when slider moves
  useEffect(() => {
    const s = simRef.current;
    while (s.immune.length < params.immuneCellCount) {
      s.immune.push({
        x: (Math.random() - 0.5) * 680,
        y: (Math.random() - 0.5) * 360,
        vx: (Math.random() - 0.5) * 45,
        vy: (Math.random() - 0.5) * 45,
        r: 17,
        activity: 0.5,
      });
    }
    if (s.immune.length > params.immuneCellCount) {
      s.immune.length = params.immuneCellCount;
    }
  }, [params.immuneCellCount]);

  const stepPhysics = (dt: number) => {
    const s = simRef.current;
    const p = propsRef.current.params;
    const halfW = 420;
    const halfH = 250;
    s.elapsed += dt;

    // Gentle tissue cell drift
    for (const c of s.cells) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (Math.abs(c.x) > halfW - 40) c.vx *= -1;
      if (Math.abs(c.y) > halfH - 40) c.vy *= -1;

      if (c.state === 'infected') {
        c.viralLoad += dt * p.replicationRate * 0.28;
        // Budding / burst of new viral particles
        if (c.viralLoad >= 1.0 && s.viruses.length < 150) {
          c.viralLoad = 0.25;
          for (let k = 0; k < 2; k++) {
            const ang = Math.random() * Math.PI * 2;
            s.viruses.push({
              x: c.x + Math.cos(ang) * (c.r + 6),
              y: c.y + Math.sin(ang) * (c.r + 6),
              vx: Math.cos(ang) * 52,
              vy: Math.sin(ang) * 52,
              neutralized: false,
              rot: ang,
              age: 0,
            });
          }
        }
      }
    }

    // Immune antibody production ramps up with infected cell count & response strength
    const infectedCells = s.cells.filter((c) => c.state === 'infected');
    const activeViruses = s.viruses.filter((v) => !v.neutralized);
    const threatLevel = Math.min(1, (infectedCells.length * 0.12 + activeViruses.length * 0.015));
    const targetAb = 12 + p.immuneResponseStrength * (0.4 + threatLevel * 0.85);
    s.antibodyConcentration += (targetAb - s.antibodyConcentration) * dt * 0.45;

    if (
      activeViruses.length > 0 &&
      s.antibodies.length < Math.round(s.antibodyConcentration * 0.55) &&
      Math.random() < dt * (2.5 + p.immuneResponseStrength * 0.08)
    ) {
      const src = s.immune[Math.floor(Math.random() * s.immune.length)];
      if (src) {
        const ang = Math.random() * Math.PI * 2;
        s.antibodies.push({
          x: src.x,
          y: src.y,
          vx: Math.cos(ang) * 78,
          vy: Math.sin(ang) * 78,
          rot: ang,
          life: 0,
        });
      }
    }

    // Update antibodies binding & neutralizing viral spikes
    for (let i = s.antibodies.length - 1; i >= 0; i--) {
      const ab = s.antibodies[i];
      ab.life += dt;
      ab.x += ab.vx * dt;
      ab.y += ab.vy * dt;
      ab.rot += dt * 1.4;
      if (Math.abs(ab.x) > halfW || Math.abs(ab.y) > halfH || ab.life > 6.5) {
        s.antibodies.splice(i, 1);
        continue;
      }
      for (const v of s.viruses) {
        if (v.neutralized) continue;
        const dx = v.x - ab.x;
        const dy = v.y - ab.y;
        if (dx * dx + dy * dy < 16 * 16) {
          v.neutralized = true;
          v.vx *= 0.25;
          v.vy *= 0.25;
          s.neutralizedCount += 1;
          s.antibodies.splice(i, 1);
          break;
        }
      }
    }

    // Immune macrophages patrol, chase active viruses & clear infected cells
    for (const im of s.immune) {
      let tx = 0;
      let ty = 0;
      let hasTarget = false;
      let minDist = Infinity;

      for (const c of infectedCells) {
        const d = Math.hypot(c.x - im.x, c.y - im.y);
        if (d < minDist) {
          minDist = d;
          tx = c.x;
          ty = c.y;
          hasTarget = true;
        }
      }
      if (!hasTarget) {
        for (const v of activeViruses) {
          const d = Math.hypot(v.x - im.x, v.y - im.y);
          if (d < minDist) {
            minDist = d;
            tx = v.x;
            ty = v.y;
            hasTarget = true;
          }
        }
      }

      if (hasTarget) {
        const dx = tx - im.x;
        const dy = ty - im.y;
        const d = Math.hypot(dx, dy) + 0.001;
        const pull = 36 + p.immuneResponseStrength * 0.65;
        im.vx += (dx / d) * pull * dt;
        im.vy += (dy / d) * pull * dt;
        im.activity = Math.min(1, im.activity + dt * 0.9);
      } else {
        im.vx += (Math.random() - 0.5) * 40 * dt;
        im.vy += (Math.random() - 0.5) * 40 * dt;
        im.activity = Math.max(0.15, im.activity - dt * 0.35);
      }

      const maxSpd = 68 + p.immuneResponseStrength * 0.45;
      const spd = Math.hypot(im.vx, im.vy);
      if (spd > maxSpd) {
        im.vx = (im.vx / spd) * maxSpd;
        im.vy = (im.vy / spd) * maxSpd;
      }

      im.x += im.vx * dt;
      im.y += im.vy * dt;
      if (Math.abs(im.x) > halfW - 20) im.vx *= -1;
      if (Math.abs(im.y) > halfH - 20) im.vy *= -1;

      // Clear infected cell contact
      for (const c of s.cells) {
        if (c.state === 'infected' && Math.hypot(c.x - im.x, c.y - im.y) < c.r + im.r) {
          c.viralLoad -= dt * (0.5 + p.immuneResponseStrength * 0.015);
          if (c.viralLoad <= 0) {
            c.state = 'healthy';
            c.viralLoad = 0;
          }
        }
      }

      // Engulf active/neutralized virions
      for (let vi = s.viruses.length - 1; vi >= 0; vi--) {
        const v = s.viruses[vi];
        if (Math.hypot(v.x - im.x, v.y - im.y) < im.r + 7) {
          if (!v.neutralized) s.neutralizedCount += 1;
          s.viruses.splice(vi, 1);
        }
      }
    }

    // Update viruses moving via Brownian drift & attempting receptor entry
    for (let i = s.viruses.length - 1; i >= 0; i--) {
      const v = s.viruses[i];
      v.age += dt;
      v.rot += dt * (v.neutralized ? 0.2 : 1.1);
      v.vx += (Math.random() - 0.5) * 44 * dt;
      v.vy += (Math.random() - 0.5) * 44 * dt;
      const cap = v.neutralized ? 16 : 62;
      const spd = Math.hypot(v.vx, v.vy);
      if (spd > cap) {
        v.vx = (v.vx / spd) * cap;
        v.vy = (v.vy / spd) * cap;
      }
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      if (Math.abs(v.x) > halfW) v.vx *= -1;
      if (Math.abs(v.y) > halfH) v.vy *= -1;

      if (v.neutralized) {
        if (v.age > 18) s.viruses.splice(i, 1);
        continue;
      }

      // Check viral entry into healthy cell
      for (const c of s.cells) {
        if (c.state !== 'healthy') continue;
        if (Math.hypot(v.x - c.x, v.y - c.y) < c.r + 5) {
          if (Math.random() * 100 < p.infectionProbability) {
            c.state = 'infected';
            c.viralLoad = 0.35;
            s.viruses.splice(i, 1);
            break;
          } else {
            // Bounce off membrane receptor
            v.vx *= -0.9;
            v.vy *= -0.9;
          }
        }
      }
    }
  };

  useEffect(() => {
    if (stepSignal > 0) stepPhysics(0.1 * speedMultiplier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    let last = performance.now();
    let readoutTimer = 0;

    const render = (now: number) => {
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { running: isRun, speedMultiplier: spd, theme: th, reducedMotion: red, onReadouts: emit } =
        propsRef.current;
      const s = simRef.current;
      const dark = th === 'dark';

      if (isRun) stepPhysics(rawDt * spd * (red ? 0.45 : 1));

      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;

      // Microscopic plasma fluid background
      const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.72);
      if (dark) {
        bg.addColorStop(0, '#0a1e26');
        bg.addColorStop(0.65, '#07111a');
        bg.addColorStop(1, '#03080e');
      } else {
        bg.addColorStop(0, '#eff9f7');
        bg.addColorStop(0.7, '#e2f1ef');
        bg.addColorStop(1, '#d3e7e4');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2 + s.panX, h / 2 + s.panY);
      ctx.scale(s.zoom, s.zoom);

      // Subtle microscope field reticle ring
      ctx.strokeStyle = dark ? 'rgba(52,211,153,0.1)' : 'rgba(13,148,136,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-420, -250, 840, 500);

      // Draw host cells
      for (const c of s.cells) {
        const infected = c.state === 'infected';
        ctx.fillStyle = infected
          ? dark
            ? 'rgba(244,63,94,0.22)'
            : 'rgba(225,29,72,0.18)'
          : dark
            ? 'rgba(52,211,153,0.16)'
            : 'rgba(16,185,129,0.18)';
        ctx.strokeStyle = infected ? '#fb7185' : '#34d399';
        ctx.lineWidth = infected ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Nucleus
        ctx.fillStyle = infected ? 'rgba(251,113,133,0.38)' : 'rgba(52,211,153,0.34)';
        ctx.beginPath();
        ctx.arc(c.x + 3, c.y - 2, c.r * 0.36, 0, Math.PI * 2);
        ctx.fill();

        // Intracellular replication progress arc
        if (infected) {
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.min(1, c.viralLoad) * Math.PI * 2);
          ctx.stroke();
        }
      }

      // Draw patrolling immune macrophages
      for (const im of s.immune) {
        const glow = ctx.createRadialGradient(im.x, im.y, 4, im.x, im.y, im.r * 1.9);
        glow.addColorStop(0, 'rgba(56,189,248,0.38)');
        glow.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(im.x, im.y, im.r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = dark ? 'rgba(56,189,248,0.34)' : 'rgba(14,165,233,0.28)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const wobble = 1 + 0.14 * Math.sin(a * 4 + s.elapsed * 3.2);
          const px = im.x + Math.cos(a) * im.r * wobble;
          const py = im.y + Math.sin(a) * im.r * wobble;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw Y-shaped antibodies
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      for (const ab of s.antibodies) {
        ctx.save();
        ctx.translate(ab.x, ab.y);
        ctx.rotate(ab.rot);
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.lineTo(0, -1);
        ctx.lineTo(-4, -5);
        ctx.moveTo(0, -1);
        ctx.lineTo(4, -5);
        ctx.stroke();
        ctx.restore();
      }

      // Draw spiked viral particles
      for (const v of s.viruses) {
        const col = v.neutralized ? '#94a3b8' : '#f43f5e';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        for (let k = 0; k < 8; k++) {
          const a = v.rot + (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(v.x + Math.cos(a) * 5.2, v.y + Math.sin(a) * 5.2);
          ctx.lineTo(v.x + Math.cos(a) * 9.2, v.y + Math.sin(a) * 9.2);
          ctx.stroke();
        }
        ctx.fillStyle = v.neutralized ? '#64748b' : '#fb7185';
        ctx.beginPath();
        ctx.arc(v.x, v.y, 5.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        const activeV = s.viruses.filter((v) => !v.neutralized).length;
        const infC = s.cells.filter((c) => c.state === 'infected').length;
        const healthyC = s.cells.length - infC;
        const avgAct =
          s.immune.length > 0
            ? (s.immune.reduce((sum, im) => sum + im.activity, 0) / s.immune.length) * 100
            : 0;

        let phase = 'Initial exposure';
        let tone: 'cyan' | 'amber' | 'rose' | 'emerald' = 'cyan';
        if (activeV === 0 && infC === 0) {
          phase = 'Cleared by immune response';
          tone = 'emerald';
        } else if (infC >= 12) {
          phase = 'High infection load';
          tone = 'rose';
        } else if (infC > 0 && s.antibodyConcentration > 35) {
          phase = 'Active immune response';
          tone = 'amber';
        }

        emit(
          [
            { label: 'Active virions', value: String(activeV), unit: 'qty', tone: activeV > 30 ? 'rose' : 'cyan' },
            { label: 'Neutralized virions', value: String(s.neutralizedCount), unit: 'qty', tone: 'emerald' },
            { label: 'Infected cells', value: String(infC), unit: 'cells', tone: infC > 6 ? 'rose' : 'amber' },
            { label: 'Healthy cells', value: String(healthyC), unit: 'cells', tone: 'emerald' },
            { label: 'Immune cell activity', value: avgAct.toFixed(0), unit: '%' },
            { label: 'Antibody conc.', value: s.antibodyConcentration.toFixed(1), unit: 'a.u.', tone: 'amber' },
          ],
          { label: phase, tone }
        );
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onWheel={(e) => {
        e.preventDefault();
        const s = simRef.current;
        const next = Math.min(2.4, Math.max(0.55, s.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
        s.zoom = next;
        setZoomPct(Math.round(next * 100));
      }}
      onPointerDown={(e) => {
        simRef.current.dragging = true;
        simRef.current.lastX = e.clientX;
        simRef.current.lastY = e.clientY;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = simRef.current;
        if (!s.dragging) return;
        s.panX += e.clientX - s.lastX;
        s.panY += e.clientY - s.lastY;
        s.lastX = e.clientX;
        s.lastY = e.clientY;
      }}
      onPointerUp={() => {
        simRef.current.dragging = false;
      }}
      className="relative w-full h-full cursor-grab active:cursor-grabbing select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 text-[11px] font-mono px-2.5 py-1 rounded-md bg-white/80 dark:bg-black/55 border border-slate-900/10 dark:border-white/10 text-slate-700 dark:text-slate-300">
        <span>Green: Healthy cell</span>
        <span>·</span>
        <span>Rose: Virus / Infected</span>
        <span>·</span>
        <span>Blue: Immune cell</span>
        <span>·</span>
        <span>Gold Y: Antibody</span>
        <span>·</span>
        <span>Zoom {zoomPct}%</span>
      </div>
    </div>
  );
}
