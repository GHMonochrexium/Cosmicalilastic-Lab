import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SelectControl, SliderControl, ToggleControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';
import {
  applyStudioEnvironment,
  createGasGiantTexture,
  createLabRenderer,
  createRadialGlowTexture,
  createStarfield,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareSafeFrame,
} from './threeUtils';

export interface SolarSystemEndParams {
  progress: number; // 0..100 normalized timelapse
  autoAdvance: boolean;
  showOrbits: boolean;
  showNebula: boolean;
  zoomLevel: number;
}

export const DEFAULT_SOLAR_END_PARAMS: SolarSystemEndParams = {
  progress: 0,
  autoAdvance: true,
  showOrbits: true,
  showNebula: true,
  zoomLevel: 1.0,
};

interface StageInfo {
  id: string;
  label: string;
  progress: number;
  epochText: string;
  tone: 'cyan' | 'amber' | 'rose' | 'purple' | 'emerald' | 'default';
}

const STAGES: StageInfo[] = [
  { id: 'proto', label: 'Protoplanetary Disk', progress: 0, epochText: '4.6 Gya (0 Myr)', tone: 'amber' },
  { id: 'accretion', label: 'Planetary Accretion', progress: 18, epochText: '4.5 Gya (~50 Myr)', tone: 'amber' },
  { id: 'main', label: 'Main Sequence (Present)', progress: 34, epochText: 'Present (~4.6 Gyr)', tone: 'cyan' },
  { id: 'warming', label: 'Warming Sun', progress: 50, epochText: '+2.5 Gyr (7.1 Gyr)', tone: 'amber' },
  { id: 'red-giant', label: 'Red Giant Branch', progress: 65, epochText: '+7.0 Gyr (11.6 Gyr)', tone: 'rose' },
  { id: 'nebula', label: 'Planetary Nebula', progress: 78, epochText: '+7.8 Gyr (12.4 Gyr)', tone: 'purple' },
  { id: 'white-dwarf', label: 'White Dwarf', progress: 88, epochText: '+10¹⁰ – 10¹² yr', tone: 'cyan' },
  { id: 'black-dwarf', label: 'Black Dwarf', progress: 97, epochText: '~10¹⁴ – 10¹⁵ yr', tone: 'default' },
];

function getStageFromProgress(p: number): StageInfo {
  let current = STAGES[0];
  for (const s of STAGES) {
    if (p >= s.progress) current = s;
  }
  return current;
}

export function SolarSystemEndControls({
  params,
  onChange,
}: {
  params: SolarSystemEndParams;
  onChange: (next: SolarSystemEndParams) => void;
}) {
  const stage = getStageFromProgress(params.progress);
  return (
    <div className="space-y-4">
      <SliderControl
        label="Cosmic timelapse"
        value={params.progress}
        min={0}
        max={100}
        step={0.5}
        precision={1}
        unit="%"
        onChange={(v) => onChange({ ...params, progress: v, autoAdvance: false })}
      />
      <SelectControl
        label="Jump to evolutionary stage"
        value={stage.id}
        options={STAGES.map((s) => ({ value: s.id, label: s.label }))}
        onChange={(id) => {
          const target = STAGES.find((s) => s.id === id);
          if (target) onChange({ ...params, progress: target.progress });
        }}
      />
      <SliderControl
        label="Camera zoom"
        value={params.zoomLevel}
        min={0.55}
        max={2.2}
        step={0.05}
        precision={2}
        unit="×"
        onChange={(v) => onChange({ ...params, zoomLevel: v })}
      />
      <ToggleControl
        label="Auto-advance timelapse"
        checked={params.autoAdvance}
        onChange={(v) => onChange({ ...params, autoAdvance: v })}
      />
      <ToggleControl
        label="Show orbital paths"
        checked={params.showOrbits}
        onChange={(v) => onChange({ ...params, showOrbits: v })}
      />
      <ToggleControl
        label="Show gas & nebula shells"
        checked={params.showNebula}
        onChange={(v) => onChange({ ...params, showNebula: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        The universe is currently ~13.8 billion years old—far too young for any real black dwarf
        to exist yet. Scrub the timeline to inspect every phase from protoplanetary dust to
        deep-time cooling.
      </p>
    </div>
  );
}

interface EvolutionPlanet {
  name: string;
  radius: number;
  size: number;
  speed: number;
  angleOffset: number;
  color: number;
  isInner: boolean;
  engulfAt: number; // progress value when engulfed by Red Giant
  bandColors?: string[];
  hasRing?: boolean;
}

const EVO_PLANETS: EvolutionPlanet[] = [
  { name: 'Mercury', radius: 5.2, size: 0.28, speed: 1.5, angleOffset: 0.4, color: 0x9ca3af, isInner: true, engulfAt: 62 },
  { name: 'Venus', radius: 7.1, size: 0.44, speed: 1.15, angleOffset: 2.1, color: 0xe5c391, isInner: true, engulfAt: 66 },
  { name: 'Earth', radius: 9.2, size: 0.48, speed: 0.9, angleOffset: 3.7, color: 0x38bdf8, isInner: true, engulfAt: 70 },
  { name: 'Mars', radius: 11.4, size: 0.36, speed: 0.72, angleOffset: 5.0, color: 0xd97757, isInner: true, engulfAt: 101 },
  { name: 'Jupiter', radius: 15.6, size: 1.12, speed: 0.44, angleOffset: 1.1, color: 0xd4a373, isInner: false, engulfAt: 101, bandColors: ['#c89b6e', '#e7d0b3', '#a96c4a', '#d7b48d'] },
  { name: 'Saturn', radius: 20.0, size: 0.92, speed: 0.32, angleOffset: 4.3, color: 0xe3cf9a, isInner: false, engulfAt: 101, hasRing: true, bandColors: ['#dfd0a5', '#c9b37c', '#eadcb9', '#bfa671'] },
  { name: 'Uranus', radius: 24.4, size: 0.66, speed: 0.22, angleOffset: 2.8, color: 0x7dd3fc, isInner: false, engulfAt: 101, hasRing: true },
  { name: 'Neptune', radius: 28.2, size: 0.64, speed: 0.16, angleOffset: 0.9, color: 0x3b82f6, isInner: false, engulfAt: 101 },
];

export function SolarSystemEndSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  onReadouts,
  onProgressSync,
}: ControlProps & {
  params: SolarSystemEndParams;
  onProgressSync?: (p: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    params,
    running,
    speedMultiplier,
    theme,
    onReadouts,
    onProgressSync,
  });
  propsRef.current = { params, running, speedMultiplier, theme, onReadouts, onProgressSync };

  const progressRef = useRef(params.progress);
  useEffect(() => {
    progressRef.current = params.progress;
  }, [params.progress]);

  const clockRef = useRef(0);
  const camResetRef = useRef(0);

  useEffect(() => {
    clockRef.current = 0;
    progressRef.current = 0;
  }, [resetSignal]);

  useEffect(() => {
    clockRef.current += 0.3 * speedMultiplier;
    progressRef.current = Math.min(100, progressRef.current + 3.0);
    propsRef.current.onProgressSync?.(Number(progressRef.current.toFixed(1)));
  }, [stepSignal, speedMultiplier]);

  useEffect(() => {
    camResetRef.current += 1;
  }, [cameraResetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createLabRenderer(container, isSoftwareGl);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      400
    );
    camera.position.set(0, 20, 44);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 7;
    controls.maxDistance = 95;
    controls.update();

    const starfield = createStarfield(1600, 90, 240);
    scene.add(starfield);

    const starLight = new THREE.PointLight(0xffeed6, 4.5, 160, 0.25);
    scene.add(starLight);
    scene.add(new THREE.AmbientLight(0x334155, 0.45));

    // Central evolving Sun shader mesh
    const sunMat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        colorA: { value: new THREE.Color(0xf97316) },
        colorB: { value: new THREE.Color(0xfef08a) },
        brightness: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 colorA;
        uniform vec3 colorB;
        uniform float brightness;
        varying vec3 vNormal;
        varying vec3 vPos;
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        void main() {
          float n = noise(vPos * 1.6 + time * 0.35) * 0.65 + noise(vPos * 3.4 - time * 0.45) * 0.35;
          vec3 col = mix(colorA, colorB, smoothstep(0.18, 0.85, n)) * brightness;
          float limb = pow(1.0 - max(0.0, vNormal.z), 2.0);
          col += colorB * limb * 0.25 * brightness;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(2.2, 42, 42), sunMat);
    scene.add(sunMesh);

    const coronaTex = createRadialGlowTexture([
      [0, 'rgba(255,244,200,0.92)'],
      [0.35, 'rgba(251,146,60,0.42)'],
      [0.7, 'rgba(234,88,12,0.12)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const corona = new THREE.Sprite(coronaMat);
    corona.scale.set(11, 11, 1);
    scene.add(corona);

    // Protoplanetary disk particle cloud (visible 0% -> 28%)
    const DISK_COUNT = 2200;
    const dPos = new Float32Array(DISK_COUNT * 3);
    const dCol = new Float32Array(DISK_COUNT * 3);
    const dSeeds = Array.from({ length: DISK_COUNT }, (_, i) => {
      const r = 3.2 + Math.pow(Math.random(), 0.78) * 24.5;
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * (0.4 + r * 0.08);
      const spd = 0.85 / Math.sqrt(r);
      const c = new THREE.Color().setHSL(0.06 + (i % 7) * 0.015, 0.82, 0.55 - (r / 30) * 0.22);
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
      return { r, a, y, spd };
    });
    const diskGeo = new THREE.BufferGeometry();
    diskGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    diskGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    const diskMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const protoDisk = new THREE.Points(diskGeo, diskMat);
    scene.add(protoDisk);

    // Expanding Planetary Nebula layered shells (visible ~70% -> 92%)
    const nebulaGroup = new THREE.Group();
    scene.add(nebulaGroup);
    const nebInnerMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const nebInner = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 28), nebInnerMat);
    nebulaGroup.add(nebInner);

    const nebOuterMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      wireframe: false,
    });
    const nebOuter = new THREE.Mesh(new THREE.SphereGeometry(1.38, 36, 28), nebOuterMat);
    nebulaGroup.add(nebOuter);

    const nebDustCount = 900;
    const ndPos = new Float32Array(nebDustCount * 3);
    const ndCol = new Float32Array(nebDustCount * 3);
    const ndDir = Array.from({ length: nebDustCount }, (_, i) => {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const col = new THREE.Color(
        i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0xc084fc : 0xfb923c
      );
      ndCol[i * 3] = col.r;
      ndCol[i * 3 + 1] = col.g;
      ndCol[i * 3 + 2] = col.b;
      return {
        dx: Math.sin(ph) * Math.cos(th),
        dy: Math.cos(ph),
        dz: Math.sin(ph) * Math.sin(th),
        jitter: 0.72 + Math.random() * 0.65,
      };
    });
    const nebDustGeo = new THREE.BufferGeometry();
    nebDustGeo.setAttribute('position', new THREE.BufferAttribute(ndPos, 3));
    nebDustGeo.setAttribute('color', new THREE.BufferAttribute(ndCol, 3));
    const nebDustMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nebDust = new THREE.Points(nebDustGeo, nebDustMat);
    nebulaGroup.add(nebDust);

    // Planets & orbits
    const planetObjects = EVO_PLANETS.map((spec) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * spec.radius, 0, Math.sin(a) * spec.radius));
      }
      const orbitMat = new THREE.LineBasicMaterial({
        color: spec.name === 'Earth' ? 0x38bdf8 : 0x64748b,
        transparent: true,
        opacity: 0.35,
      });
      const orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), orbitMat);
      scene.add(orbitLine);

      const mat = spec.bandColors
        ? new THREE.MeshStandardMaterial({
            map: createGasGiantTexture(spec.bandColors, maxAniso),
            roughness: 0.72,
          })
        : new THREE.MeshStandardMaterial({
            color: spec.color,
            roughness: 0.75,
          });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.size, 26, 20), mat);
      scene.add(mesh);

      if (spec.hasRing) {
        const rMesh = new THREE.Mesh(
          new THREE.RingGeometry(spec.size * 1.38, spec.size * 2.15, 42),
          new THREE.MeshStandardMaterial({
            color: spec.name === 'Saturn' ? 0xdccaa2 : 0x93c5fd,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.65,
          })
        );
        rMesh.rotation.x = Math.PI / 2.25;
        mesh.add(rMesh);
      }

      return { spec, orbitLine, orbitMat, mesh, mat };
    });

    const resize = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let timerId = 0;
    let isTimeout = false;
    let disposed = false;
    let last = performance.now();
    let lastResetSeen = camResetRef.current;
    let lastZoomSeen = propsRef.current.params.zoomLevel;
    let readoutTimer = 0;
    let syncTimer = 0;

    const cA = new THREE.Color();
    const cB = new THREE.Color();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const {
        params: p,
        running: isRun,
        speedMultiplier: spd,
        theme: th,
        onReadouts: emit,
        onProgressSync: syncProgress,
      } = propsRef.current;

      scene.background = new THREE.Color(th === 'dark' ? 0x03060f : 0x0b1224);

      if (camResetRef.current !== lastResetSeen) {
        lastResetSeen = camResetRef.current;
        camera.position.set(0, 20, 44);
        controls.target.set(0, 0, 0);
        controls.update();
      } else if (Math.abs(p.zoomLevel - lastZoomSeen) > 0.01) {
        lastZoomSeen = p.zoomLevel;
        const targetDist = 48 / Math.max(0.45, p.zoomLevel);
        const dir = camera.position.clone().sub(controls.target).normalize();
        camera.position.copy(controls.target).addScaledVector(dir, targetDist);
      }

      if (isRun) {
        clockRef.current += rawDt * spd;
        if (p.autoAdvance && progressRef.current < 100) {
          progressRef.current = Math.min(100, progressRef.current + rawDt * 2.2 * spd);
          syncTimer += rawDt;
          if (syncTimer > 0.18) {
            syncTimer = 0;
            syncProgress?.(Number(progressRef.current.toFixed(1)));
          }
        }
      }

      const t = clockRef.current;
      const prog = progressRef.current; // 0..100

      // --- Solar Evolution Visual & Physical Parameters ---
      let sunScale = 1.0;
      let tempK = 5778;
      let luminosity = 1.0;
      let sunRadiusSolar = 1.0;
      let brightness = 1.0;
      let coronaScale = 11.0;
      let coronaOpacity = 0.85;
      let diskOpacity = 0.0;
      let nebulaAmount = 0.0;
      let nebulaExpand = 4.0;
      let planetExpand = 1.0;

      if (prog < 18) {
        // Protoplanetary disk -> young protostar
        const f = prog / 18;
        sunScale = THREE.MathUtils.lerp(0.85, 0.96, f);
        tempK = THREE.MathUtils.lerp(4200, 5600, f);
        luminosity = THREE.MathUtils.lerp(0.6, 0.85, f);
        sunRadiusSolar = THREE.MathUtils.lerp(1.3, 0.95, f);
        cA.setHex(0xc2410c).lerp(new THREE.Color(0xf97316), f);
        cB.setHex(0xfdba74).lerp(new THREE.Color(0xfef08a), f);
        diskOpacity = THREE.MathUtils.lerp(0.95, 0.35, f);
        coronaOpacity = 0.72;
        coronaScale = 10.5;
      } else if (prog < 44) {
        // Planetary accretion -> stable main sequence
        const f = (prog - 18) / 26;
        sunScale = THREE.MathUtils.lerp(0.96, 1.05, f);
        tempK = THREE.MathUtils.lerp(5600, 5778, f);
        luminosity = THREE.MathUtils.lerp(0.85, 1.0, f);
        sunRadiusSolar = 1.0;
        cA.setHex(0xf97316);
        cB.setHex(0xfef08a);
        diskOpacity = Math.max(0, 0.35 * (1 - f * 3));
        coronaScale = 11.5;
        coronaOpacity = 0.88;
      } else if (prog < 58) {
        // Warming main sequence / subgiant brightening
        const f = (prog - 44) / 14;
        sunScale = THREE.MathUtils.lerp(1.05, 1.48, f);
        tempK = THREE.MathUtils.lerp(5778, 5200, f);
        luminosity = THREE.MathUtils.lerp(1.0, 2.8, f);
        sunRadiusSolar = THREE.MathUtils.lerp(1.0, 2.6, f);
        cA.setHex(0xf97316).lerp(new THREE.Color(0xea580c), f);
        cB.setHex(0xfef08a).lerp(new THREE.Color(0xfdba74), f);
        coronaScale = THREE.MathUtils.lerp(11.5, 16.5, f);
        coronaOpacity = 0.92;
      } else if (prog < 72) {
        // Red Giant Branch: massive swelling engulfing Mercury/Venus/Earth
        const f = (prog - 58) / 14;
        sunScale = THREE.MathUtils.lerp(1.48, 4.35, f) + Math.sin(t * 2.2) * 0.08;
        tempK = THREE.MathUtils.lerp(5200, 3150, f);
        luminosity = THREE.MathUtils.lerp(2.8, 2200, f * f);
        sunRadiusSolar = THREE.MathUtils.lerp(2.6, 180, f);
        cA.setHex(0x991b1b).lerp(new THREE.Color(0xdc2626), 1 - f * 0.3);
        cB.setHex(0xfb923c).lerp(new THREE.Color(0xf97316), f);
        coronaScale = THREE.MathUtils.lerp(16.5, 29, f);
        coronaOpacity = 0.78;
        planetExpand = THREE.MathUtils.lerp(1.0, 1.24, f);
      } else if (prog < 84) {
        // Planetary Nebula ejection exposing blazing core
        const f = (prog - 72) / 12;
        sunScale = THREE.MathUtils.lerp(4.35, 0.36, Math.pow(f, 0.55));
        tempK = THREE.MathUtils.lerp(3150, 95000, f);
        luminosity = THREE.MathUtils.lerp(2200, 40, f);
        sunRadiusSolar = THREE.MathUtils.lerp(180, 0.015, Math.pow(f, 0.5));
        cA.setHex(0xdc2626).lerp(new THREE.Color(0x60a5fa), f);
        cB.setHex(0xf97316).lerp(new THREE.Color(0xe0f2fe), f);
        nebulaAmount = Math.sin(f * Math.PI * 0.75);
        nebulaExpand = THREE.MathUtils.lerp(5.2, 22.0, f);
        coronaScale = THREE.MathUtils.lerp(24, 7.5, f);
        coronaOpacity = 0.72;
        planetExpand = 1.24;
      } else if (prog < 93) {
        // White Dwarf: tiny, hot, cooling slowly in fading nebula
        const f = (prog - 84) / 9;
        sunScale = THREE.MathUtils.lerp(0.36, 0.25, f);
        tempK = THREE.MathUtils.lerp(95000, 4800, f);
        luminosity = THREE.MathUtils.lerp(40, 0.002, Math.pow(f, 0.65));
        sunRadiusSolar = 0.01;
        cA.setHex(0x38bdf8).lerp(new THREE.Color(0x64748b), f);
        cB.setHex(0xf8fafc).lerp(new THREE.Color(0xcbd5e1), f);
        nebulaAmount = Math.max(0, (1 - f) * 0.65);
        nebulaExpand = THREE.MathUtils.lerp(22.0, 32.0, f);
        coronaScale = THREE.MathUtils.lerp(7.5, 2.8, f);
        coronaOpacity = THREE.MathUtils.lerp(0.68, 0.2, f);
        brightness = THREE.MathUtils.lerp(1.25, 0.55, f);
        planetExpand = 1.28;
      } else {
        // Black Dwarf: cold dark carbon-oxygen remnant (theoretical deep future)
        const f = (prog - 93) / 7;
        sunScale = 0.24;
        tempK = THREE.MathUtils.lerp(4800, 4, Math.pow(f, 0.5));
        luminosity = THREE.MathUtils.lerp(0.002, 0, f);
        sunRadiusSolar = 0.009;
        cA.setHex(0x334155).lerp(new THREE.Color(0x0b0f18), f);
        cB.setHex(0x64748b).lerp(new THREE.Color(0x1e293b), f);
        brightness = THREE.MathUtils.lerp(0.55, 0.12, f);
        coronaScale = 1.6;
        coronaOpacity = THREE.MathUtils.lerp(0.18, 0.0, f);
        planetExpand = 1.28;
      }

      sunMesh.scale.setScalar(sunScale);
      sunMat.uniforms.time.value = t;
      sunMat.uniforms.colorA.value.copy(cA);
      sunMat.uniforms.colorB.value.copy(cB);
      sunMat.uniforms.brightness.value = brightness;

      corona.scale.set(coronaScale, coronaScale, 1);
      coronaMat.opacity = coronaOpacity;
      coronaMat.color.copy(cB);
      starLight.color.copy(cB);
      starLight.intensity = THREE.MathUtils.clamp(brightness * 4.2, 0.12, 6.0);

      // Update protoplanetary disk swirl
      protoDisk.visible = p.showNebula && diskOpacity > 0.02;
      diskMat.opacity = diskOpacity;
      if (protoDisk.visible) {
        const attr = diskGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < DISK_COUNT; i++) {
          const s = dSeeds[i];
          const a = s.a + t * s.spd * 0.45;
          attr.setXYZ(i, Math.cos(a) * s.r, s.y * Math.sin(a * 0.5 + i), Math.sin(a) * s.r);
        }
        attr.needsUpdate = true;
      }

      // Update planetary nebula expanding shell
      nebulaGroup.visible = p.showNebula && nebulaAmount > 0.01;
      nebInner.scale.setScalar(nebulaExpand * 0.72);
      nebOuter.scale.setScalar(nebulaExpand);
      nebInnerMat.opacity = nebulaAmount * 0.16;
      nebOuterMat.opacity = nebulaAmount * 0.14;
      nebDustMat.opacity = nebulaAmount * 0.72;
      if (nebulaGroup.visible) {
        const np = nebDustGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < nebDustCount; i++) {
          const d = ndDir[i];
          const rad = nebulaExpand * d.jitter;
          np.setXYZ(i, d.dx * rad, d.dy * rad * 0.85, d.dz * rad);
        }
        np.needsUpdate = true;
      }

      // Update planetary emergence, survival, and engulfment
      const planetAppear = THREE.MathUtils.clamp((prog - 8) / 14, 0, 1);
      planetObjects.forEach((entry) => {
        const { spec, orbitLine, orbitMat, mesh, mat } = entry;
        const engulfed = prog >= spec.engulfAt;
        mesh.visible = !engulfed && planetAppear > 0.05;
        orbitLine.visible = p.showOrbits && !engulfed && prog >= 14;
        orbitMat.opacity = prog > 88 ? 0.18 : 0.34;

        const r = spec.radius * planetExpand;
        const a = spec.angleOffset + t * spec.speed * 0.48;
        mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        mesh.scale.setScalar(0.35 + planetAppear * 0.65);

        // Earth warms/desiccates before Red Giant engulfment
        if (spec.name === 'Earth') {
          if (prog > 48) {
            mat.color.setHex(0xb45309); // parched desert Earth
          } else {
            mat.color.setHex(0x38bdf8);
          }
        }
        // Dim surviving giant planets as Sun fades to black dwarf
        if (prog > 86) {
          mat.emissive.setHex(0x000000);
        }
      });

      controls.update();
      renderer.render(scene, camera);

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        const st = getStageFromProgress(prog);
        const innerStatus =
          prog < 12
            ? 'Forming from dust'
            : prog >= 70
              ? 'Mercury, Venus, Earth engulfed'
              : prog >= 66
                ? 'Mercury & Venus engulfed'
                : prog >= 62
                  ? 'Mercury engulfed'
                  : 'All 8 planets intact';

        emit(
          [
            { label: 'Cosmic epoch', value: st.epochText, tone: 'cyan' },
            { label: 'Solar radius', value: sunRadiusSolar >= 10 ? sunRadiusSolar.toFixed(0) : sunRadiusSolar.toFixed(3), unit: 'R☉', tone: prog >= 58 && prog < 74 ? 'rose' : 'amber' },
            { label: 'Surface temp.', value: tempK >= 1000 ? `${Math.round(tempK).toLocaleString()}` : tempK.toFixed(0), unit: 'K' },
            { label: 'Luminosity', value: luminosity >= 10 ? luminosity.toFixed(0) : luminosity.toFixed(3), unit: 'L☉' },
            { label: 'Timeline progress', value: prog.toFixed(1), unit: '%' },
            { label: 'System status', value: innerStatus },
          ],
          { label: st.label, tone: st.tone }
        );
      }

      scheduleSoftwareSafeFrame(renderer, isSoftwareGl, tick, (id, to) => {
        timerId = id;
        isTimeout = to;
      });
    };

    tick();

    return () => {
      disposed = true;
      if (isTimeout) clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      ro.disconnect();
      controls.dispose();
      coronaTex.dispose();
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={mountRef} className="w-full h-full relative">
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 text-[11px] font-mono px-2.5 py-1 rounded-md bg-black/60 border border-white/12 text-slate-200">
        <span>{getStageFromProgress(params.progress).label}</span>
        <span>·</span>
        <span>{getStageFromProgress(params.progress).epochText}</span>
        <span>·</span>
        <span>{params.progress.toFixed(0)}%</span>
      </div>
    </div>
  );
}
