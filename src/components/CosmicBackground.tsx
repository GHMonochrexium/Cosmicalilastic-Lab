import { useEffect, useRef } from 'react';
import { BackgroundSceneId } from '../types';

const SCENE_ORDER: BackgroundSceneId[] = [
  'atom',
  'black-hole',
  'star-planet',
  'molecule',
  'galaxy',
  'virus',
];

interface MorphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  baseColor: [number, number, number];
  srcColor: [number, number, number];
  tgtColor: [number, number, number];
  size: number;
  phase: number;
  orbitSpeed: number;
  orbitRole: number;
}

interface AmbientDrifter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  kind: 'atom' | 'star' | 'molecule' | 'planet' | 'proton' | 'virus';
  hue: 'cyan' | 'purple' | 'blue' | 'orange';
  alpha: number;
}

interface CosmicBackgroundProps {
  theme: 'dark' | 'light';
  density: 'low' | 'balanced' | 'high';
  reducedMotion: boolean;
  autoMorph: boolean;
  activeScene: BackgroundSceneId;
  subtleMode?: boolean;
  onSceneChange?: (scene: BackgroundSceneId) => void;
}

function sampleScenePoints(
  scene: BackgroundSceneId,
  count: number,
  radius: number,
  time: number
): Array<{ x: number; y: number; color: [number, number, number]; size: number }> {
  const pts: Array<{ x: number; y: number; color: [number, number, number]; size: number }> = [];

  for (let i = 0; i < count; i++) {
    const f = i / count;
    const angle = f * Math.PI * 2;
    let x = 0;
    let y = 0;
    let color: [number, number, number] = [34, 211, 238];
    let size = 1.6;

    if (scene === 'atom') {
      if (f < 0.24) {
        // Dense nucleus cluster (protons + neutrons)
        const r = Math.pow((i * 17 % 100) / 100, 0.55) * radius * 0.16;
        const a = i * 2.39996 + time * 0.25;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        color = i % 2 === 0 ? [249, 115, 22] : [96, 165, 250];
        size = 2.6;
      } else {
        // 3 tilted electron orbital ellipses
        const shell = i % 3;
        const tilt = shell * (Math.PI / 3) + time * (0.1 + shell * 0.03);
        const t = (f * 3) * Math.PI * 2 + time * (0.65 - shell * 0.12);
        const rx = radius * (0.62 + shell * 0.16);
        const ry = radius * (0.24 + shell * 0.04);
        const lx = Math.cos(t) * rx;
        const ly = Math.sin(t) * ry;
        x = lx * Math.cos(tilt) - ly * Math.sin(tilt);
        y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
        const isElectronNode = i % 38 === 0;
        color = isElectronNode
          ? [255, 255, 255]
          : shell === 0
            ? [34, 211, 238]
            : shell === 1
              ? [167, 139, 250]
              : [59, 130, 246];
        size = isElectronNode ? 4.2 : 1.5;
      }
    } else if (scene === 'black-hole') {
      if (f < 0.26) {
        // Photon ring encircling event horizon shadow
        const a = angle * 1.0 + time * 0.4;
        const r = radius * (0.28 + Math.sin(a * 6 + time) * 0.008);
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        color = [251, 191, 36];
        size = 2.1;
      } else if (f < 0.78) {
        // Relativistic tilted accretion disk
        const u = ((i * 73) % 1000) / 1000;
        const r = radius * (0.31 + Math.pow(u, 0.85) * 0.65);
        const a = angle * 4.5 + time * (1.2 - u * 0.85) * 0.45;
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r * 0.22;
        const tilt = -0.22;
        x = lx * Math.cos(tilt) - ly * Math.sin(tilt);
        y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
        const heat = 1 - u;
        color =
          heat > 0.65
            ? [255, 214, 140]
            : heat > 0.35
              ? [249, 115, 22]
              : [168, 85, 247];
        size = 1.4 + heat * 1.5;
      } else {
        // Gravitationally lensed upper/lower halo arch
        const topSign = i % 2 === 0 ? -1 : 1;
        const t = ((i % 90) / 90) * Math.PI;
        const r = radius * (0.33 + ((i * 19) % 100) / 100 * 0.16);
        x = Math.cos(t) * r * 1.15;
        y = Math.sin(t) * r * 0.72 * topSign;
        color = topSign < 0 ? [251, 146, 60] : [139, 92, 246];
        size = 1.5;
      }
    } else if (scene === 'star-planet') {
      if (f < 0.56) {
        // Glowing central star sphere & corona rays
        const u = ((i * 31) % 1000) / 1000;
        const r = radius * (u < 0.82 ? Math.pow(u / 0.82, 0.55) * 0.34 : 0.34 + (u - 0.82) * 0.85);
        const a = i * 2.39996 + time * 0.08;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        color = u > 0.82 ? [251, 191, 36] : u > 0.5 ? [249, 115, 22] : [254, 243, 199];
        size = u > 0.82 ? 1.3 : 2.1;
      } else if (f < 0.86) {
        // Orbital ring track
        const a = ((f - 0.56) / 0.3) * Math.PI * 2;
        x = Math.cos(a) * radius * 0.78;
        y = Math.sin(a) * radius * 0.28;
        color = [56, 189, 248];
        size = 1.25;
      } else {
        // Orbiting planet + tiny moon
        const orbitA = time * 0.35 + 0.6;
        const px = Math.cos(orbitA) * radius * 0.78;
        const py = Math.sin(orbitA) * radius * 0.28;
        if (i % 7 === 0) {
          const ma = time * 1.4 + i;
          x = px + Math.cos(ma) * radius * 0.14;
          y = py + Math.sin(ma) * radius * 0.08;
          color = [203, 213, 225];
          size = 1.4;
        } else {
          const pr = Math.sqrt(((i * 53) % 100) / 100) * radius * 0.085;
          const pa = i * 2.39996;
          x = px + Math.cos(pa) * pr;
          y = py + Math.sin(pa) * pr;
          color = [56, 189, 248];
          size = 2.1;
        }
      }
    } else if (scene === 'molecule') {
      // Hexagonal benzene-like double-ring molecular lattice with nodes & bonds
      const nodes: Array<[number, number]> = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + time * 0.1;
        nodes.push([Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36]);
        nodes.push([Math.cos(a + 0.12) * radius * 0.72, Math.sin(a + 0.12) * radius * 0.72]);
      }
      const edgeIndex = i % 18;
      if (f < 0.35) {
        // Dense atom spheres at nodes
        const n = nodes[i % nodes.length];
        const a = i * 2.39996;
        const r = Math.sqrt(((i * 29) % 100) / 100) * radius * 0.068;
        x = n[0] + Math.cos(a) * r;
        y = n[1] + Math.sin(a) * r;
        color = (i % nodes.length) % 2 === 0 ? [34, 211, 238] : [167, 139, 250];
        size = 2.3;
      } else {
        // Bond segments connecting ring & radial substituents
        let aIdx = 0;
        let bIdx = 0;
        if (edgeIndex < 6) {
          aIdx = edgeIndex * 2;
          bIdx = ((edgeIndex + 1) % 6) * 2;
        } else if (edgeIndex < 12) {
          aIdx = (edgeIndex - 6) * 2;
          bIdx = aIdx + 1;
        } else {
          aIdx = (edgeIndex - 12) * 2 + 1;
          bIdx = ((edgeIndex - 11) % 6) * 2 + 1;
        }
        const t = ((i * 37) % 100) / 100;
        const spread = (((i * 13) % 100) / 100 - 0.5) * 4;
        x = nodes[aIdx][0] + (nodes[bIdx][0] - nodes[aIdx][0]) * t + spread;
        y = nodes[aIdx][1] + (nodes[bIdx][1] - nodes[aIdx][1]) * t - spread * 0.5;
        color = edgeIndex < 6 ? [96, 165, 250] : [52, 211, 153];
        size = 1.45;
      }
    } else if (scene === 'galaxy') {
      const arms = 3;
      const arm = i % arms;
      const u = Math.pow(((i * 97) % 1000) / 1000, 0.72);
      const r = u * radius * 0.92;
      const spin = u * 4.2 + (arm * Math.PI * 2) / arms + time * 0.14;
      const jitter = (((i * 41) % 100) / 100 - 0.5) * radius * (0.08 + u * 0.2);
      const lx = Math.cos(spin) * r + Math.cos(spin + 1.57) * jitter;
      const ly = (Math.sin(spin) * r + Math.sin(spin + 1.57) * jitter) * 0.54;
      const tilt = -0.35;
      x = lx * Math.cos(tilt) - ly * Math.sin(tilt);
      y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
      color =
        u < 0.22
          ? [254, 240, 138]
          : u < 0.55
            ? [167, 139, 250]
            : u < 0.8
              ? [34, 211, 238]
              : [59, 130, 246];
      size = u < 0.2 ? 2.2 : 1.3 + (i % 4) * 0.35;
    } else {
      // Virus virion: icosahedral-feeling spherical capsid + protruding spike proteins
      if (f < 0.62) {
        const phi = Math.acos(1 - 2 * ((i % Math.floor(count * 0.62)) / (count * 0.62)));
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + time * 0.18;
        const r = radius * 0.44;
        x = Math.sin(phi) * Math.cos(theta) * r;
        y = Math.cos(phi) * r * 0.95;
        const depth = (Math.sin(phi) * Math.sin(theta) + 1) * 0.5;
        color = depth > 0.5 ? [52, 211, 153] : [34, 211, 238];
        size = 1.4 + depth * 1.1;
      } else {
        const spikes = 16;
        const sIdx = i % spikes;
        const sAngle = (sIdx / spikes) * Math.PI * 2 + time * 0.18;
        const t = ((i * 59) % 100) / 100;
        if (t < 0.65) {
          // Spike stalk
          const r = radius * (0.44 + (t / 0.65) * 0.26);
          x = Math.cos(sAngle) * r;
          y = Math.sin(sAngle) * r;
          color = [168, 85, 247];
          size = 1.65;
        } else {
          // Spike glycoprotein crown head
          const headA = sAngle + (((i * 23) % 100) / 100 - 0.5) * 0.2;
          const r = radius * (0.7 + ((t - 0.65) / 0.35) * 0.08);
          x = Math.cos(headA) * r;
          y = Math.sin(headA) * r;
          color = [244, 63, 94];
          size = 2.2;
        }
      }
    }

    pts.push({ x, y, color, size });
  }
  return pts;
}

export function CosmicBackground({
  theme,
  density,
  reducedMotion,
  autoMorph,
  activeScene,
  subtleMode = false,
  onSceneChange,
}: CosmicBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ theme, density, reducedMotion, autoMorph, activeScene, subtleMode, onSceneChange });
  propsRef.current = { theme, density, reducedMotion, autoMorph, activeScene, subtleMode, onSceneChange };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particleCount = density === 'low' ? 180 : density === 'high' ? 520 : 340;
    const drifterCount = density === 'low' ? 10 : density === 'high' ? 24 : 16;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let currentScene: BackgroundSceneId = propsRef.current.activeScene;
    let targetScene: BackgroundSceneId = propsRef.current.activeScene;
    let morphProgress = 1; // 1 = settled
    let morphElapsed = 0;
    let holdTimer = 0;
    const MORPH_DURATION = 3.6;
    const HOLD_DURATION = 7.2;

    const radius = () => Math.min(width, height) * (subtleMode ? 0.34 : 0.32);

    const initialPts = sampleScenePoints(currentScene, particleCount, radius(), 0);
    const particles: MorphParticle[] = initialPts.map((p, i) => ({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      sx: p.x,
      sy: p.y,
      tx: p.x,
      ty: p.y,
      baseColor: p.color,
      srcColor: p.color,
      tgtColor: p.color,
      size: p.size,
      phase: (i * 1.618) % (Math.PI * 2),
      orbitSpeed: 0.4 + ((i * 13) % 10) * 0.08,
      orbitRole: i % 3,
    }));

    const kinds: AmbientDrifter['kind'][] = ['atom', 'star', 'molecule', 'planet', 'proton', 'virus'];
    const hues: AmbientDrifter['hue'][] = ['cyan', 'purple', 'blue', 'orange'];
    const drifters: AmbientDrifter[] = Array.from({ length: drifterCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 12,
      size: 12 + (i % 5) * 7,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.35,
      kind: kinds[i % kinds.length],
      hue: hues[i % hues.length],
      alpha: 0.14 + Math.random() * 0.2,
    }));

    const starCount = density === 'low' ? 60 : density === 'high' ? 170 : 110;
    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.5,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.2,
    }));

    const triggerMorph = (next: BackgroundSceneId, nowSec: number) => {
      if (next === targetScene && morphProgress < 1) return;
      currentScene = targetScene;
      targetScene = next;
      morphProgress = 0;
      morphElapsed = 0;
      holdTimer = 0;
      const nextPts = sampleScenePoints(targetScene, particleCount, radius(), nowSec);
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        pt.sx = pt.x;
        pt.sy = pt.y;
        pt.srcColor = [...pt.baseColor];
        pt.tx = nextPts[i].x;
        pt.ty = nextPts[i].y;
        pt.tgtColor = nextPts[i].color;
      }
    };

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const getPalette = (hue: AmbientDrifter['hue'], dark: boolean) => {
      if (hue === 'cyan') return dark ? 'rgba(34,211,238,' : 'rgba(8,145,178,';
      if (hue === 'purple') return dark ? 'rgba(167,139,250,' : 'rgba(109,40,217,';
      if (hue === 'orange') return dark ? 'rgba(251,146,60,' : 'rgba(234,88,12,';
      return dark ? 'rgba(96,165,250,' : 'rgba(37,99,235,';
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const {
        theme: curTheme,
        reducedMotion: reduce,
        autoMorph: auto,
        activeScene: desiredScene,
        subtleMode: subtle,
        onSceneChange: emitScene,
      } = propsRef.current;

      const dark = curTheme === 'dark';
      const motionScale = reduce ? 0.15 : 1;
      elapsed += dt * motionScale;

      if (desiredScene !== targetScene) {
        triggerMorph(desiredScene, elapsed);
      } else if (auto && !reduce) {
        if (morphProgress >= 1) {
          holdTimer += dt;
          if (holdTimer >= HOLD_DURATION) {
            const idx = SCENE_ORDER.indexOf(targetScene);
            const next = SCENE_ORDER[(idx + 1) % SCENE_ORDER.length];
            triggerMorph(next, elapsed);
            emitScene?.(next);
          }
        }
      }

      // Clear background with smooth atmospheric gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.62,
        height * 0.45,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      if (dark) {
        bgGrad.addColorStop(0, '#0d152b');
        bgGrad.addColorStop(0.45, '#070b18');
        bgGrad.addColorStop(1, '#04060d');
      } else {
        bgGrad.addColorStop(0, '#eaf1fb');
        bgGrad.addColorStop(0.5, '#f2f6fc');
        bgGrad.addColorStop(1, '#e8eef7');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle ambient nebula washes
      const washAlpha = subtle ? (dark ? 0.08 : 0.06) : dark ? 0.16 : 0.12;
      const wash1 = ctx.createRadialGradient(
        width * (0.28 + Math.sin(elapsed * 0.12) * 0.04),
        height * (0.3 + Math.cos(elapsed * 0.1) * 0.04),
        10,
        width * 0.28,
        height * 0.3,
        width * 0.42
      );
      wash1.addColorStop(0, `rgba(124, 58, 237, ${washAlpha})`);
      wash1.addColorStop(1, 'rgba(124, 58, 237, 0)');
      ctx.fillStyle = wash1;
      ctx.fillRect(0, 0, width, height);

      const wash2 = ctx.createRadialGradient(
        width * (0.76 + Math.cos(elapsed * 0.09) * 0.04),
        height * (0.62 + Math.sin(elapsed * 0.11) * 0.05),
        10,
        width * 0.76,
        height * 0.62,
        width * 0.45
      );
      wash2.addColorStop(0, `rgba(6, 182, 212, ${washAlpha})`);
      wash2.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = wash2;
      ctx.fillRect(0, 0, width, height);

      // Ambient twinkling starfield / micro-dust
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.twinkle);
        const alpha = (dark ? 0.48 : 0.22) * tw * (subtle ? 0.55 : 1);
        ctx.fillStyle = dark ? `rgba(226, 232, 240, ${alpha})` : `rgba(30, 64, 175, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating mini scientific objects in background
      ctx.save();
      const drifterOpacityFactor = subtle ? 0.4 : 0.85;
      for (let i = 0; i < drifters.length; i++) {
        const d = drifters[i];
        d.x += d.vx * dt * motionScale;
        d.y += d.vy * dt * motionScale;
        d.rotation += d.rotSpeed * dt * motionScale;
        if (d.x < -60) d.x = width + 60;
        if (d.x > width + 60) d.x = -60;
        if (d.y < -60) d.y = height + 60;
        if (d.y > height + 60) d.y = -60;

        const baseCol = getPalette(d.hue, dark);
        const a = d.alpha * drifterOpacityFactor;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotation);
        ctx.strokeStyle = `${baseCol}${a})`;
        ctx.fillStyle = `${baseCol}${a})`;
        ctx.lineWidth = 1.1;

        if (d.kind === 'atom') {
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
          for (let s = 0; s < 2; s++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, d.size, d.size * 0.4, (s * Math.PI) / 2, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (d.kind === 'molecule') {
          const r = d.size * 0.6;
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI * 2) / 3;
            const nx = Math.cos(ang) * r;
            const ny = Math.sin(ang) * r;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(nx, ny);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === 'planet') {
          ctx.beginPath();
          ctx.arc(0, 0, d.size * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = `${baseCol}${a * 0.65})`;
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, 0, d.size * 0.85, d.size * 0.25, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        } else if (d.kind === 'virus') {
          ctx.beginPath();
          ctx.arc(0, 0, d.size * 0.38, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * d.size * 0.38, Math.sin(ang) * d.size * 0.38);
            ctx.lineTo(Math.cos(ang) * d.size * 0.65, Math.sin(ang) * d.size * 0.65);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, d.size * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();

      // Morphing centerpiece positioned elegantly toward right-center on homepage so text remains unobstructed
      const cx = width >= 900 ? width * 0.68 : width * 0.5;
      const cy = width >= 900 ? height * 0.5 : height * 0.52;
      const curR = radius();

      if (morphProgress < 1) {
        morphElapsed += dt;
        morphProgress = Math.min(morphElapsed / MORPH_DURATION, 1);
      }
      const eased = easeInOutCubic(morphProgress);
      const liveTargets = sampleScenePoints(targetScene, particleCount, curR, elapsed);
      const dissolveWave = Math.sin(morphProgress * Math.PI); // peaks at mid-transition

      // Soft central luminous halo behind morphing structure
      const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, curR * 1.1);
      if (targetScene === 'black-hole') {
        coreGlow.addColorStop(0, dark ? 'rgba(0,0,0,0.65)' : 'rgba(15,23,42,0.18)');
        coreGlow.addColorStop(0.28, dark ? 'rgba(249,115,22,0.18)' : 'rgba(249,115,22,0.12)');
        coreGlow.addColorStop(1, 'rgba(124,58,237,0)');
      } else if (targetScene === 'star-planet') {
        coreGlow.addColorStop(0, dark ? 'rgba(251,191,36,0.22)' : 'rgba(245,158,11,0.14)');
        coreGlow.addColorStop(0.55, dark ? 'rgba(249,115,22,0.06)' : 'rgba(249,115,22,0.04)');
        coreGlow.addColorStop(1, 'rgba(249,115,22,0)');
      } else {
        coreGlow.addColorStop(0, dark ? 'rgba(34,211,238,0.14)' : 'rgba(14,165,233,0.1)');
        coreGlow.addColorStop(0.5, dark ? 'rgba(124,58,237,0.06)' : 'rgba(109,40,217,0.05)');
        coreGlow.addColorStop(1, 'rgba(124,58,237,0)');
      }
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, curR * 1.1, 0, Math.PI * 2);
      ctx.fill();

      const heroAlpha = subtle ? (dark ? 0.34 : 0.24) : dark ? 0.88 : 0.72;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const lt = liveTargets[i];

        // Smooth morph interpolation with cinematic vortex curl dissolution mid-flight
        const swirlR = dissolveWave * curR * (0.28 + (i % 7) * 0.05);
        const swirlAng = p.phase + morphProgress * 3.8 + elapsed * 0.5;
        const swirlX = Math.cos(swirlAng) * swirlR;
        const swirlY = Math.sin(swirlAng) * swirlR;

        const targetX = p.sx + (lt.x - p.sx) * eased + swirlX;
        const targetY = p.sy + (lt.y - p.sy) * eased + swirlY;

        const prevX = p.x;
        const prevY = p.y;
        p.x = targetX;
        p.y = targetY;

        const cr = Math.round(p.srcColor[0] + (lt.color[0] - p.srcColor[0]) * eased);
        const cg = Math.round(p.srcColor[1] + (lt.color[1] - p.srcColor[1]) * eased);
        const cb = Math.round(p.srcColor[2] + (lt.color[2] - p.srcColor[2]) * eased);
        p.baseColor = [cr, cg, cb];

        const drawR = dark ? cr : Math.max(0, cr - 45);
        const drawG = dark ? cg : Math.max(0, cg - 45);
        const drawB = dark ? cb : Math.max(0, cb - 20);

        // Draw particle motion trail during morph transitions
        if (dissolveWave > 0.08 && !reduce) {
          ctx.strokeStyle = `rgba(${drawR},${drawG},${drawB},${heroAlpha * dissolveWave * 0.42})`;
          ctx.lineWidth = Math.max(0.7, lt.size * 0.55);
          ctx.beginPath();
          ctx.moveTo(cx + prevX, cy + prevY);
          ctx.lineTo(cx + p.x, cy + p.y);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${drawR},${drawG},${drawB},${heroAlpha})`;
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, lt.size * (subtle ? 0.8 : 1.05), 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw event horizon dark disk when black-hole scene is dominant
      if (targetScene === 'black-hole' && morphProgress > 0.25) {
        const holeOpacity = Math.min(1, (morphProgress - 0.25) / 0.5) * (subtle ? 0.55 : 0.96);
        ctx.fillStyle = dark ? `rgba(2, 4, 10, ${holeOpacity})` : `rgba(15, 23, 42, ${holeOpacity * 0.88})`;
        ctx.beginPath();
        ctx.arc(cx, cy, curR * 0.265, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle connecting lines for molecule state
      if (targetScene === 'molecule' && morphProgress > 0.45 && !subtle) {
        const lineAlpha = Math.min(1, (morphProgress - 0.45) / 0.45) * (dark ? 0.14 : 0.16);
        ctx.strokeStyle = dark ? `rgba(34,211,238,${lineAlpha})` : `rgba(14,116,144,${lineAlpha})`;
        ctx.lineWidth = 0.8;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + elapsed * 0.1;
          const b = ((k + 1) / 6) * Math.PI * 2 + elapsed * 0.1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * curR * 0.36, cy + Math.sin(a) * curR * 0.36);
          ctx.lineTo(cx + Math.cos(b) * curR * 0.36, cy + Math.sin(b) * curR * 0.36);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [density, subtleMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
