import { useEffect, useRef } from 'react';
import { SimulationId } from '../types';

interface SimCardPreviewProps {
  id: SimulationId;
  theme: 'dark' | 'light';
  reducedMotion: boolean;
}

export function SimCardPreview({ id, theme, reducedMotion }: SimCardPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 360;
    const h = 188;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let t = Math.random() * 10;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt * (reducedMotion ? 0.18 : 1);

      const dark = theme === 'dark';
      ctx.fillStyle = dark ? '#060c1a' : '#eef3fa';
      ctx.fillRect(0, 0, w, h);

      if (id === 'matter-antimatter') {
        const cx = w / 2;
        const cy = h / 2;
        const cycle = (t * 0.45) % 1;
        const flash = cycle > 0.42 && cycle < 0.72 ? Math.sin(((cycle - 0.42) / 0.3) * Math.PI) : 0;

        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 85);
        g.addColorStop(0, `rgba(255,255,255,${0.25 + flash * 0.55})`);
        g.addColorStop(0.4, `rgba(34,211,238,${0.12 + flash * 0.2})`);
        g.addColorStop(1, 'rgba(168,85,247,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        if (cycle < 0.48) {
          const d = (1 - cycle / 0.48) * 120;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx - d, cy + Math.sin(t * 5) * 4, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(cx + d, cy - Math.sin(t * 5) * 4, 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = (cycle - 0.48) * 210;
          ctx.strokeStyle = `rgba(34,211,238,${Math.max(0, 1 - r / 115)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(251,191,36,${Math.max(0, 1 - r / 115)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.9, cy - r * 0.5);
          ctx.lineTo(cx + r * 0.9, cy + r * 0.5);
          ctx.stroke();
        }

        for (let i = 0; i < 16; i++) {
          const a = i * 0.9 + t * 0.8;
          const dist = 28 + ((i * 23) % 70);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.55)' : 'rgba(244,63,94,0.55)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist * 0.55, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'volcano') {
        const cx = w / 2;
        // Sky glow
        const sg = ctx.createRadialGradient(cx, 72, 6, cx, 72, 110);
        sg.addColorStop(0, 'rgba(249,115,22,0.35)');
        sg.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);

        // Smoke plume
        for (let i = 0; i < 14; i++) {
          const p = ((t * 0.28 + i / 14) % 1);
          const py = 74 - p * 68;
          const px = cx + Math.sin(p * 6 + i) * (8 + p * 26);
          ctx.fillStyle = dark
            ? `rgba(148,163,184,${(1 - p) * 0.32})`
            : `rgba(71,85,105,${(1 - p) * 0.28})`;
          ctx.beginPath();
          ctx.arc(px, py, 8 + p * 18, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cone cutaway
        ctx.fillStyle = dark ? '#1e293b' : '#475569';
        ctx.beginPath();
        ctx.moveTo(45, h);
        ctx.lineTo(cx - 24, 72);
        ctx.lineTo(cx + 24, 72);
        ctx.lineTo(w - 45, h);
        ctx.closePath();
        ctx.fill();

        // Magma chamber + conduit
        const mg = ctx.createLinearGradient(0, 72, 0, h);
        mg.addColorStop(0, '#fde047');
        mg.addColorStop(0.5, '#f97316');
        mg.addColorStop(1, '#dc2626');
        ctx.fillStyle = mg;
        ctx.fillRect(cx - 6, 72, 12, h - 98);
        ctx.beginPath();
        ctx.ellipse(cx, h - 18, 42, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flowing lava flank streaks
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 18, 74);
        ctx.quadraticCurveTo(cx - 46, 118, cx - 72, 162);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 18, 74);
        ctx.quadraticCurveTo(cx + 42, 120, cx + 62, 158);
        ctx.stroke();
      } else if (id === 'solar-system') {
        const cx = w / 2;
        const cy = h / 2;
        const sg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 42);
        sg.addColorStop(0, '#fef08a');
        sg.addColorStop(0.45, 'rgba(251,146,60,0.45)');
        sg.addColorStop(1, 'rgba(251,146,60,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();

        const planets = [
          { rx: 32, ry: 14, sp: 1.8, r: 3, c: '#94a3b8' },
          { rx: 50, ry: 22, sp: 1.25, r: 4, c: '#38bdf8' },
          { rx: 72, ry: 31, sp: 0.85, r: 5.5, c: '#fb923c' },
          { rx: 102, ry: 44, sp: 0.55, r: 7, c: '#f59e0b' },
          { rx: 132, ry: 57, sp: 0.38, r: 5, c: '#60a5fa' },
        ];
        planets.forEach((p, idx) => {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(30,41,59,0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const a = t * p.sp + idx * 1.4;
          const px = cx + Math.cos(a) * p.rx;
          const py = cy + Math.sin(a) * p.ry;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (id === 'black-hole') {
        const sunX = 86;
        const sunY = h / 2;
        const bhX = 248;
        const bhY = h / 2;

        // Sun
        const sunG = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 62);
        sunG.addColorStop(0, '#fef08a');
        sunG.addColorStop(0.5, '#f97316');
        sunG.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = sunG;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();

        // Lensed rings & accretion disk
        const diskG = ctx.createRadialGradient(bhX, bhY, 16, bhX, bhY, 74);
        diskG.addColorStop(0, 'rgba(251,146,60,0.85)');
        diskG.addColorStop(0.5, 'rgba(167,139,250,0.28)');
        diskG.addColorStop(1, 'rgba(167,139,250,0)');
        ctx.fillStyle = diskG;
        ctx.beginPath();
        ctx.arc(bhX, bhY, 74, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(bhX, bhY);
        ctx.rotate(-0.18);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 13, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#02040a';
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Deflected light particle
        const px = 120 + ((t * 55) % 210);
        const dx = px - bhX;
        const bend = Math.exp(-(dx * dx) / 3600) * -28;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, 60 + bend, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'weather') {
        const cx = w / 2;
        const cy = h / 2;
        const r = 64;
        const eg = ctx.createRadialGradient(cx - 20, cy - 20, 8, cx, cy, r);
        eg.addColorStop(0, '#38bdf8');
        eg.addColorStop(0.7, '#1d4ed8');
        eg.addColorStop(1, '#0f172a');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Stylized moving cloud & wind bands
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        for (let i = 0; i < 6; i++) {
          const y = cy - 42 + i * 16;
          const xOff = Math.sin(t * 0.9 + i * 1.1) * 26;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.42)';
          ctx.beginPath();
          ctx.ellipse(cx + xOff, y, 28 + (i % 3) * 8, 7, 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Atmosphere rim
        ctx.strokeStyle = 'rgba(34,211,238,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting rain droplets
        for (let i = 0; i < 10; i++) {
          const a = t * 0.7 + (i * Math.PI * 2) / 10;
          ctx.fillStyle = 'rgba(56,189,248,0.65)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * (r + 14), cy + Math.sin(a) * (r + 14), 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'solar-system-end') {
        const cx = w / 2;
        const cy = h / 2;
        const phase = (t * 0.22) % 1;
        // Expanding nebula ring
        if (phase > 0.55) {
          const nf = (phase - 0.55) / 0.45;
          const ng = ctx.createRadialGradient(cx, cy, 8, cx, cy, 20 + nf * 66);
          ng.addColorStop(0, 'rgba(34,211,238,0)');
          ng.addColorStop(0.55, `rgba(168,85,247,${(1 - nf) * 0.52})`);
          ng.addColorStop(0.8, `rgba(34,211,238,${(1 - nf) * 0.36})`);
          ng.addColorStop(1, 'rgba(34,211,238,0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(cx, cy, 20 + nf * 66, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Protoplanetary swirling dust ring
          const dg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 82);
          dg.addColorStop(0, 'rgba(251,146,60,0.45)');
          dg.addColorStop(0.6, 'rgba(249,115,22,0.18)');
          dg.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 92, 34, -0.15, 0, Math.PI * 2);
          ctx.fill();
        }
        // Star evolving from golden -> red giant -> white dwarf -> dark ember
        const r =
          phase < 0.35
            ? 14
            : phase < 0.58
              ? 14 + ((phase - 0.35) / 0.23) * 24
              : phase < 0.85
                ? 7
                : 5;
        ctx.fillStyle =
          phase < 0.35
            ? '#fde047'
            : phase < 0.58
              ? '#ea580c'
              : phase < 0.85
                ? '#e0f2fe'
                : '#334155';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        // Faint orbiting outer planets
        [52, 74, 96].forEach((rx, idx) => {
          const a = t * (0.9 - idx * 0.22) + idx * 1.9;
          ctx.fillStyle = idx === 0 ? '#d4a373' : '#60a5fa';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rx, cy + Math.sin(a) * rx * 0.36, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Virus & human cells
        const cells = [
          { x: 108, y: 98, r: 30 },
          { x: 248, y: 84, r: 28 },
          { x: 186, y: 128, r: 22 },
        ];
        cells.forEach((c) => {
          ctx.fillStyle = dark ? 'rgba(52,211,153,0.18)' : 'rgba(16,185,129,0.2)';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(52,211,153,0.35)';
          ctx.beginPath();
          ctx.arc(c.x + 3, c.y - 2, c.r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        });

        for (let i = 0; i < 5; i++) {
          const vx = 55 + ((i * 68 + t * 18) % (w - 90));
          const vy = 40 + ((i * 37) % 110) + Math.sin(t * 2 + i) * 10;
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 1.4;
          for (let s = 0; s < 8; s++) {
            const ang = (s / 8) * Math.PI * 2 + t * 0.6;
            ctx.beginPath();
            ctx.moveTo(vx + Math.cos(ang) * 7, vy + Math.sin(ang) * 7);
            ctx.lineTo(vx + Math.cos(ang) * 12, vy + Math.sin(ang) * 12);
            ctx.stroke();
          }
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(vx, vy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [id, theme, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block object-cover"
      aria-hidden="true"
    />
  );
}
