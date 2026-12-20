import { useEffect, useRef, useState } from 'react';
import { SliderControl, ToggleControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';

export interface MatterAntimatterParams {
  matterAmount: number;
  antimatterAmount: number;
  particleSpeed: number;
  collisionEnergy: number; // kinetic energy per particle in MeV
  particleScale: number; // visual size multiplier
  showPhotonTrails: boolean;
}

export const DEFAULT_MATTER_PARAMS: MatterAntimatterParams = {
  matterAmount: 28,
  antimatterAmount: 28,
  particleSpeed: 1.2,
  collisionEnergy: 1.5,
  particleScale: 1.0,
  showPhotonTrails: true,
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'matter' | 'antimatter';
  trail: Array<[number, number]>;
  radius: number;
}

interface Photon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  energy: number;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

const REST_ENERGY_MEV = 0.511; // electron / positron rest mass energy

export function MatterAntimatterControls({
  params,
  onChange,
}: {
  params: MatterAntimatterParams;
  onChange: (next: MatterAntimatterParams) => void;
}) {
  return (
    <div className="space-y-4">
      <SliderControl
        label="Matter particles (e⁻)"
        value={params.matterAmount}
        min={2}
        max={80}
        step={1}
        unit="qty"
        onChange={(v) => onChange({ ...params, matterAmount: v })}
      />
      <SliderControl
        label="Antimatter particles (e⁺)"
        value={params.antimatterAmount}
        min={2}
        max={80}
        step={1}
        unit="qty"
        onChange={(v) => onChange({ ...params, antimatterAmount: v })}
      />
      <SliderControl
        label="Beam velocity"
        value={params.particleSpeed}
        min={0.2}
        max={3.5}
        step={0.1}
        precision={1}
        unit="×cₐ"
        onChange={(v) => onChange({ ...params, particleSpeed: v })}
      />
      <SliderControl
        label="Kinetic collision energy"
        value={params.collisionEnergy}
        min={0.1}
        max={15}
        step={0.1}
        precision={1}
        unit="MeV"
        onChange={(v) => onChange({ ...params, collisionEnergy: v })}
      />
      <SliderControl
        label="Particle visual scale"
        value={params.particleScale}
        min={0.6}
        max={1.8}
        step={0.1}
        precision={1}
        unit="×"
        onChange={(v) => onChange({ ...params, particleScale: v })}
      />
      <ToggleControl
        label="Show gamma photon rays"
        checked={params.showPhotonTrails}
        onChange={(v) => onChange({ ...params, showPhotonTrails: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        Drag to pan or scroll to zoom inside the collision chamber. Adjusting particle counts
        spawns or removes particles in real time.
      </p>
    </div>
  );
}

export function MatterAntimatterSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  reducedMotion,
  onReadouts,
}: ControlProps & { params: MatterAntimatterParams }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    params,
    running,
    speedMultiplier,
    theme,
    reducedMotion,
    onReadouts,
  });
  stateRef.current = { params, running, speedMultiplier, theme, reducedMotion, onReadouts };

  const simRef = useRef<{
    particles: Particle[];
    photons: Photon[];
    waves: Shockwave[];
    annihilations: number;
    energyReleased: number;
    initialTotalEnergy: number;
    zoom: number;
    panX: number;
    panY: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
    flashAlpha: number;
  }>({
    particles: [],
    photons: [],
    waves: [],
    annihilations: 0,
    energyReleased: 0,
    initialTotalEnergy: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    flashAlpha: 0,
  });

  const [zoomDisplay, setZoomDisplay] = useState(1);

  const spawnParticle = (kind: 'matter' | 'antimatter', speed: number): Particle => {
    const spreadY = (Math.random() - 0.5) * 240;
    const x =
      kind === 'matter'
        ? -240 - Math.random() * 160
        : 240 + Math.random() * 160;
    const vx = (kind === 'matter' ? 1 : -1) * (55 + Math.random() * 35) * speed;
    const vy = (Math.random() - 0.5) * 42 * speed;
    return {
      x,
      y: spreadY,
      vx,
      vy,
      kind,
      trail: [],
      radius: 5.5,
    };
  };

  const resetChamber = () => {
    const s = simRef.current;
    const p = stateRef.current.params;
    s.particles = [];
    for (let i = 0; i < p.matterAmount; i++) {
      s.particles.push(spawnParticle('matter', p.particleSpeed));
    }
    for (let i = 0; i < p.antimatterAmount; i++) {
      s.particles.push(spawnParticle('antimatter', p.particleSpeed));
    }
    s.photons = [];
    s.waves = [];
    s.annihilations = 0;
    s.energyReleased = 0;
    s.flashAlpha = 0;
    const totalCount = p.matterAmount + p.antimatterAmount;
    s.initialTotalEnergy = totalCount * (REST_ENERGY_MEV + p.collisionEnergy);
  };

  useEffect(() => {
    resetChamber();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    simRef.current.zoom = 1;
    simRef.current.panX = 0;
    simRef.current.panY = 0;
    setZoomDisplay(1);
  }, [cameraResetSignal]);

  // Synchronize particle quantities smoothly when user adjusts matter/antimatter sliders
  useEffect(() => {
    const s = simRef.current;
    const curM = s.particles.filter((pt) => pt.kind === 'matter');
    const curA = s.particles.filter((pt) => pt.kind === 'antimatter');
    const diffM = params.matterAmount - curM.length;
    const diffA = params.antimatterAmount - curA.length;

    if (s.annihilations === 0 || diffM > 0) {
      for (let i = 0; i < diffM; i++) {
        s.particles.push(spawnParticle('matter', params.particleSpeed));
      }
    }
    if (diffM < 0 && s.annihilations === 0) {
      let rem = -diffM;
      s.particles = s.particles.filter((pt) => {
        if (pt.kind === 'matter' && rem > 0) {
          rem--;
          return false;
        }
        return true;
      });
    }
    if (s.annihilations === 0 || diffA > 0) {
      for (let i = 0; i < diffA; i++) {
        s.particles.push(spawnParticle('antimatter', params.particleSpeed));
      }
    }
    if (diffA < 0 && s.annihilations === 0) {
      let rem = -diffA;
      s.particles = s.particles.filter((pt) => {
        if (pt.kind === 'antimatter' && rem > 0) {
          rem--;
          return false;
        }
        return true;
      });
    }
    const totalNow = s.particles.length;
    s.initialTotalEnergy =
      s.energyReleased + totalNow * (REST_ENERGY_MEV + params.collisionEnergy);
  }, [params.matterAmount, params.antimatterAmount, params.collisionEnergy, params.particleSpeed]);

  const stepPhysics = (dt: number) => {
    const s = simRef.current;
    const p = stateRef.current.params;
    const halfW = 420;
    const halfH = 260;

    // Gentle mutual electrostatic attraction between opposite charges + beam confinement
    for (let i = 0; i < s.particles.length; i++) {
      const a = s.particles[i];
      let ax = -a.x * 0.16 * p.particleSpeed;
      let ay = -a.y * 0.25 * p.particleSpeed;

      for (let j = i + 1; j < s.particles.length; j++) {
        const b = s.particles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy + 160;
        const invD = 1 / Math.sqrt(d2);
        const force = (a.kind === b.kind ? -320 : 1250) / d2;
        const fx = dx * invD * force;
        const fy = dy * invD * force;
        ax += fx;
        ay += fy;
        if (a.kind === b.kind) {
          b.vx -= fx * dt * 0.5;
          b.vy -= fy * dt * 0.5;
        }
      }

      a.vx += ax * dt;
      a.vy += ay * dt;

      // Clamp speed gently to match slider
      const targetMax = 145 * p.particleSpeed;
      const spd = Math.hypot(a.vx, a.vy);
      if (spd > targetMax) {
        a.vx = (a.vx / spd) * targetMax;
        a.vy = (a.vy / spd) * targetMax;
      }

      a.x += a.vx * dt;
      a.y += a.vy * dt;

      // Keep inside chamber with smooth bounce
      if (a.x < -halfW) {
        a.x = -halfW;
        a.vx = Math.abs(a.vx) * 0.9;
      } else if (a.x > halfW) {
        a.x = halfW;
        a.vx = -Math.abs(a.vx) * 0.9;
      }
      if (a.y < -halfH) {
        a.y = -halfH;
        a.vy = Math.abs(a.vy) * 0.9;
      } else if (a.y > halfH) {
        a.y = halfH;
        a.vy = -Math.abs(a.vy) * 0.9;
      }

      a.trail.push([a.x, a.y]);
      if (a.trail.length > 14) a.trail.shift();
    }

    // Check matter-antimatter annihilation collisions
    const removed = new Set<number>();
    const hitRadius = 15 * p.particleScale;
    const hitR2 = hitRadius * hitRadius;

    for (let i = 0; i < s.particles.length; i++) {
      if (removed.has(i)) continue;
      const a = s.particles[i];
      for (let j = i + 1; j < s.particles.length; j++) {
        if (removed.has(j)) continue;
        const b = s.particles[j];
        if (a.kind === b.kind) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy <= hitR2) {
          removed.add(i);
          removed.add(j);
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const pairEnergy = 2 * REST_ENERGY_MEV + 2 * p.collisionEnergy;
          s.annihilations += 1;
          s.energyReleased += pairEnergy;
          s.flashAlpha = Math.min(0.6, s.flashAlpha + 0.16);

          // Expanding annihilation shockwaves
          s.waves.push({
            x: mx,
            y: my,
            r: 4,
            maxR: 60 + p.collisionEnergy * 10,
            alpha: 0.95,
            color: '#fef08a',
          });
          s.waves.push({
            x: mx,
            y: my,
            r: 2,
            maxR: 95 + p.collisionEnergy * 12,
            alpha: 0.7,
            color: '#22d3ee',
          });

          // Counter-propagating gamma photon pair (conserves net momentum)
          const ang = Math.random() * Math.PI * 2;
          const photonSpeed = 290 + p.collisionEnergy * 14;
          s.photons.push(
            {
              x: mx,
              y: my,
              vx: Math.cos(ang) * photonSpeed,
              vy: Math.sin(ang) * photonSpeed,
              energy: pairEnergy * 0.5,
              life: 0,
              maxLife: 1.8,
            },
            {
              x: mx,
              y: my,
              vx: -Math.cos(ang) * photonSpeed,
              vy: -Math.sin(ang) * photonSpeed,
              energy: pairEnergy * 0.5,
              life: 0,
              maxLife: 1.8,
            }
          );
          break;
        }
      }
    }

    if (removed.size > 0) {
      s.particles = s.particles.filter((_, idx) => !removed.has(idx));
    }

    // Update gamma photons
    for (let i = s.photons.length - 1; i >= 0; i--) {
      const ph = s.photons[i];
      ph.x += ph.vx * dt;
      ph.y += ph.vy * dt;
      ph.life += dt;
      if (ph.life >= ph.maxLife) s.photons.splice(i, 1);
    }

    // Update shockwaves
    for (let i = s.waves.length - 1; i >= 0; i--) {
      const w = s.waves[i];
      w.r += (115 + p.collisionEnergy * 18) * dt;
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      if (w.r >= w.maxR) s.waves.splice(i, 1);
    }

    s.flashAlpha = Math.max(0, s.flashAlpha - dt * 1.4);
  };

  useEffect(() => {
    if (stepSignal > 0) {
      stepPhysics(0.05 * speedMultiplier);
    }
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

      const {
        running: isRun,
        speedMultiplier: spd,
        params: p,
        theme: th,
        reducedMotion: red,
        onReadouts: emit,
      } = stateRef.current;
      const s = simRef.current;
      const dark = th === 'dark';

      if (isRun) {
        stepPhysics(rawDt * spd * (red ? 0.45 : 1));
      }

      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;

      // Background collider chamber
      const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.72);
      if (dark) {
        bg.addColorStop(0, '#0f172e');
        bg.addColorStop(0.65, '#070c1b');
        bg.addColorStop(1, '#03060f');
      } else {
        bg.addColorStop(0, '#f8fafc');
        bg.addColorStop(0.65, '#edf2f8');
        bg.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2 + s.panX, h / 2 + s.panY);
      ctx.scale(s.zoom, s.zoom);

      // Magnetic containment field grid & detector rings
      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.07)';
      ctx.lineWidth = 1;
      for (let gx = -420; gx <= 420; gx += 60) {
        ctx.beginPath();
        ctx.moveTo(gx, -260);
        ctx.lineTo(gx, 260);
        ctx.stroke();
      }
      for (let gy = -240; gy <= 240; gy += 60) {
        ctx.beginPath();
        ctx.moveTo(-420, gy);
        ctx.lineTo(420, gy);
        ctx.stroke();
      }

      // Detector ring reticle
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.14)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 140, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 235, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Chamber border
      ctx.strokeStyle = dark ? 'rgba(34,211,238,0.28)' : 'rgba(14,116,144,0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-420, -260, 840, 520);

      // Ambient annihilation flash
      if (s.flashAlpha > 0.01) {
        const fg = ctx.createRadialGradient(0, 0, 10, 0, 0, 280);
        fg.addColorStop(0, `rgba(254,240,138,${s.flashAlpha * 0.45})`);
        fg.addColorStop(0.5, `rgba(34,211,238,${s.flashAlpha * 0.18})`);
        fg.addColorStop(1, 'rgba(34,211,238,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(-420, -260, 840, 520);
      }

      // Shockwaves
      for (let i = 0; i < s.waves.length; i++) {
        const wv = s.waves[i];
        ctx.strokeStyle = wv.color;
        ctx.globalAlpha = wv.alpha * 0.85;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Emitted gamma photon pairs
      if (p.showPhotonTrails) {
        for (let i = 0; i < s.photons.length; i++) {
          const ph = s.photons[i];
          const alpha = Math.max(0, 1 - ph.life / ph.maxLife);
          const ang = Math.atan2(ph.vy, ph.vx);
          const tailLen = 28 + p.collisionEnergy * 2.5;
          const tx = ph.x - Math.cos(ang) * tailLen;
          const ty = ph.y - Math.sin(ang) * tailLen;

          const grad = ctx.createLinearGradient(tx, ty, ph.x, ph.y);
          grad.addColorStop(0, 'rgba(251,191,36,0)');
          grad.addColorStop(1, `rgba(254,240,138,${alpha})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(ph.x, ph.y);
          ctx.stroke();

          // Photon wave squiggle marker
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(ph.x, ph.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particles and trails
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        const isMatter = pt.kind === 'matter';
        const rgb = isMatter ? '56,189,248' : '232,121,249';
        const coreCol = isMatter ? '#7dd3fc' : '#f472b6';

        if (pt.trail.length > 1) {
          ctx.strokeStyle = `rgba(${rgb},${dark ? 0.32 : 0.4})`;
          ctx.lineWidth = 2 * p.particleScale;
          ctx.beginPath();
          ctx.moveTo(pt.trail[0][0], pt.trail[0][1]);
          for (let k = 1; k < pt.trail.length; k++) {
            ctx.lineTo(pt.trail[k][0], pt.trail[k][1]);
          }
          ctx.stroke();
        }

        const r = pt.radius * p.particleScale;
        const glow = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, r * 3.4);
        glow.addColorStop(0, `rgba(${rgb},0.85)`);
        glow.addColorStop(0.5, `rgba(${rgb},0.2)`);
        glow.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Charge glyph (+ or -) for color-blind accessibility
        ctx.fillStyle = dark ? '#020617' : '#0f172a';
        ctx.font = `700 ${Math.max(8, Math.round(r * 1.4))}px IBM Plex Mono, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isMatter ? '−' : '+', pt.x, pt.y + 0.5);
      }

      ctx.restore();

      // Throttled live telemetry readout emission (~8 Hz)
      readoutTimer += rawDt;
      if (readoutTimer > 0.12) {
        readoutTimer = 0;
        const mLeft = s.particles.filter((pt) => pt.kind === 'matter').length;
        const aLeft = s.particles.filter((pt) => pt.kind === 'antimatter').length;
        const remEnergy = (mLeft + aLeft) * (REST_ENERGY_MEV + p.collisionEnergy);
        const totalConserved = s.energyReleased + remEnergy;

        let statusLabel = 'Approaching';
        let statusTone: 'cyan' | 'amber' | 'emerald' | 'purple' = 'cyan';
        if (mLeft === 0 && aLeft === 0) {
          statusLabel = 'Complete annihilation';
          statusTone = 'emerald';
        } else if (mLeft === 0 || aLeft === 0) {
          statusLabel = mLeft > 0 ? 'Matter surplus remains' : 'Antimatter surplus remains';
          statusTone = 'purple';
        } else if (s.waves.length > 0) {
          statusLabel = 'Annihilating';
          statusTone = 'amber';
        }

        emit(
          [
            { label: 'Matter remaining', value: String(mLeft), unit: 'e⁻', tone: 'cyan' },
            { label: 'Antimatter remaining', value: String(aLeft), unit: 'e⁺', tone: 'purple' },
            { label: 'Energy released', value: s.energyReleased.toFixed(2), unit: 'MeV', tone: 'amber' },
            { label: 'Total particles left', value: String(mLeft + aLeft), unit: 'qty' },
            { label: 'Annihilation events', value: String(s.annihilations), unit: 'pairs' },
            { label: 'Conserved total energy', value: totalConserved.toFixed(2), unit: 'MeV', tone: 'emerald' },
          ],
          { label: statusLabel, tone: statusTone }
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

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const s = simRef.current;
    const next = Math.min(2.4, Math.max(0.55, s.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
    s.zoom = next;
    setZoomDisplay(next);
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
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
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-[11px] font-mono px-2.5 py-1 rounded-md bg-white/80 dark:bg-black/55 border border-slate-900/10 dark:border-white/10 text-slate-700 dark:text-slate-300">
        <span>e⁻ Matter (blue)</span>
        <span>·</span>
        <span>e⁺ Antimatter (magenta)</span>
        <span>·</span>
        <span>γ Photons (gold)</span>
        <span>·</span>
        <span>Zoom {(zoomDisplay * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}
