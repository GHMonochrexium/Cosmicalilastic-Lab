import { useEffect, useRef } from 'react';
import { Flame } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SliderControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';
import {
  applyStudioEnvironment,
  createLabRenderer,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareSafeFrame,
} from './threeUtils';

export interface VolcanoParams {
  magmaPressure: number; // MPa
  magmaTemperature: number; // °C
  gasConcentration: number; // wt%
  eruptionIntensity: number; // 0..100 manual boost factor
  lavaViscosity: number; // Pa·s (log-scaled display / slider 1..100)
}

export const DEFAULT_VOLCANO_PARAMS: VolcanoParams = {
  magmaPressure: 62,
  magmaTemperature: 1080,
  gasConcentration: 3.8,
  eruptionIntensity: 55,
  lavaViscosity: 32,
};

export function VolcanoControls({
  params,
  onChange,
  onTriggerEruption,
}: {
  params: VolcanoParams;
  onChange: (next: VolcanoParams) => void;
  onTriggerEruption: () => void;
}) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onTriggerEruption}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 active:scale-[0.98] shadow-md shadow-orange-600/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        <Flame className="h-4 w-4" />
        <span>Erupt Volcano</span>
      </button>
      <SliderControl
        label="Magma chamber pressure"
        value={params.magmaPressure}
        min={5}
        max={120}
        step={1}
        unit="MPa"
        onChange={(v) => onChange({ ...params, magmaPressure: v })}
      />
      <SliderControl
        label="Magma temperature"
        value={params.magmaTemperature}
        min={650}
        max={1280}
        step={5}
        unit="°C"
        onChange={(v) => onChange({ ...params, magmaTemperature: v })}
      />
      <SliderControl
        label="Gas concentration"
        value={params.gasConcentration}
        min={0.5}
        max={8.0}
        step={0.1}
        precision={1}
        unit="wt%"
        onChange={(v) => onChange({ ...params, gasConcentration: v })}
      />
      <SliderControl
        label="Eruption intensity"
        value={params.eruptionIntensity}
        min={0}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, eruptionIntensity: v })}
      />
      <SliderControl
        label="Lava viscosity"
        value={params.lavaViscosity}
        min={5}
        max={100}
        step={1}
        unit="index"
        onChange={(v) => onChange({ ...params, lavaViscosity: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        Drag to orbit around the cutaway cross-section. Scroll to zoom into the magma chamber or
        summit crater.
      </p>
    </div>
  );
}

export function VolcanoSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  eruptionSignal = 0,
  onTriggerEruption,
  theme,
  onReadouts,
}: ControlProps & {
  params: VolcanoParams;
  eruptionSignal?: number;
  onTriggerEruption?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ params, running, speedMultiplier, theme, onReadouts });
  propsRef.current = { params, running, speedMultiplier, theme, onReadouts };

  const cameraRef = useRef<{
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    resetTimer: number;
  }>({ camera: null, controls: null, resetTimer: 0 });

  const burstRef = useRef(0);
  const prevEruptRef = useRef(eruptionSignal);
  useEffect(() => {
    if (eruptionSignal !== prevEruptRef.current) {
      prevEruptRef.current = eruptionSignal;
      burstRef.current = 1.0;
    }
  }, [eruptionSignal]);

  useEffect(() => {
    cameraRef.current.resetTimer = 1;
  }, [cameraResetSignal]);

  const simTimeRef = useRef(0);
  useEffect(() => {
    simTimeRef.current = 0;
    burstRef.current = 0;
  }, [resetSignal]);
  useEffect(() => {
    simTimeRef.current += 0.25 * speedMultiplier;
  }, [stepSignal, speedMultiplier]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createLabRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      140
    );
    camera.position.set(0.8, 5.2, 13.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6.5;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 1.4, 0);
    cameraRef.current.camera = camera;
    cameraRef.current.controls = controls;

    // Warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x3b1f16, 0.75);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.65);
    keyLight.position.set(10, 14, 12);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rimLight.position.set(-10, 7, -10);
    scene.add(rimLight);
    const magmaLight = new THREE.PointLight(0xff5a1f, 6, 14);
    magmaLight.position.set(0, -1.6, 0.8);
    scene.add(magmaLight);
    const craterLight = new THREE.PointLight(0xff8c1a, 5, 16);
    craterLight.position.set(0, 4.6, 0);
    scene.add(craterLight);

    // Cutaway volcano cone (open front ~115° facing +Z so interior chamber & conduit are visible)
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(6.5, -2.5),
      new THREE.Vector2(6.2, -0.8),
      new THREE.Vector2(4.4, 0.2),
      new THREE.Vector2(2.8, 1.7),
      new THREE.Vector2(1.5, 3.2),
      new THREE.Vector2(0.95, 4.15),
      new THREE.Vector2(0.55, 3.95),
    ];
    const coneGeo = new THREE.LatheGeometry(profile, 44, Math.PI * 0.34, Math.PI * 1.32);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x3c4048,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    scene.add(coneMesh);

    // Bedrock cutaway base slab
    const baseGeo = new THREE.CylinderGeometry(8.2, 8.6, 2.2, 36, 1, false, Math.PI * 0.34, Math.PI * 1.32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.96,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -3.4;
    scene.add(baseMesh);

    // Stratified geological rock layers inside the cutaway face
    const strataColors = [0x52453c, 0x3f3a36, 0x5c4738, 0x333740];
    strataColors.forEach((col, i) => {
      const w = 11 - i * 1.6;
      const layer = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.55, 0.24),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })
      );
      layer.position.set(0, -2.1 + i * 0.72, 0.12);
      layer.rotation.y = 0;
      scene.add(layer);
    });

    // Magma chamber (molten emissive dome)
    const chamberMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
      roughness: 0.35,
      metalness: 0.08,
    });
    const chamberMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 28, 20),
      chamberMat
    );
    chamberMesh.scale.set(1.25, 0.62, 0.78);
    chamberMesh.position.set(0, -1.75, 0.25);
    scene.add(chamberMesh);

    // Central magma conduit pipe
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0xff7b29,
      emissive: 0xff5500,
      emissiveIntensity: 1.9,
      roughness: 0.3,
    });
    const conduitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.72, 5.9, 18),
      conduitMat
    );
    conduitMesh.position.set(0, 1.15, 0.25);
    scene.add(conduitMesh);

    // Branching secondary dike
    const dikeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, -0.3, 0.25),
      new THREE.Vector3(1.15, 0.55, 0.4),
      new THREE.Vector3(2.15, 1.45, 0.55),
    ]);
    const dikeMesh = new THREE.Mesh(new THREE.TubeGeometry(dikeCurve, 14, 0.16, 8, false), conduitMat);
    scene.add(dikeMesh);

    // Summit molten crater lake
    const craterLava = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.45, 0.22, 20),
      chamberMat
    );
    craterLava.position.set(0, 3.92, 0.1);
    scene.add(craterLava);

    // Three animated lava rivers draping down flanks
    const lavaRivers: THREE.Mesh[] = [];
    const riverConfigs = [
      [
        new THREE.Vector3(-0.78, 3.95, 0.45),
        new THREE.Vector3(-1.45, 2.9, 1.05),
        new THREE.Vector3(-2.45, 1.55, 1.6),
        new THREE.Vector3(-3.8, 0.15, 1.9),
      ],
      [
        new THREE.Vector3(0.76, 3.95, 0.42),
        new THREE.Vector3(1.5, 2.75, 0.95),
        new THREE.Vector3(2.75, 1.35, 1.35),
        new THREE.Vector3(4.1, 0.1, 1.6),
      ],
      [
        new THREE.Vector3(0.15, 3.95, -0.65),
        new THREE.Vector3(0.65, 2.55, -1.7),
        new THREE.Vector3(1.3, 1.0, -3.1),
        new THREE.Vector3(2.0, -0.1, -4.3),
      ],
    ];
    const lavaFlowMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff4500,
      emissiveIntensity: 1.5,
      roughness: 0.32,
    });
    riverConfigs.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.15, 8, false), lavaFlowMat);
      scene.add(mesh);
      lavaRivers.push(mesh);
    });

    // Ash & smoke plume particles (InstancedMesh)
    const ASH_COUNT = 120;
    const ashGeo = new THREE.DodecahedronGeometry(0.32, 1);
    const ashMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.95,
      transparent: true,
      opacity: 0.58,
    });
    const ashMesh = new THREE.InstancedMesh(ashGeo, ashMat, ASH_COUNT);
    ashMesh.frustumCulled = false;
    scene.add(ashMesh);

    const ashData = Array.from({ length: ASH_COUNT }, () => ({
      age: Math.random(),
      angle: Math.random() * Math.PI * 2,
      drift: 0.4 + Math.random() * 1.4,
      speed: 0.65 + Math.random() * 0.75,
      spin: (Math.random() - 0.5) * 1.8,
    }));

    // Incandescent volcanic bombs / tephra ejecta
    const BOMB_COUNT = 55;
    const bombGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const bombMat = new THREE.MeshBasicMaterial({ color: 0xffa726 });
    const bombMesh = new THREE.InstancedMesh(bombGeo, bombMat, BOMB_COUNT);
    bombMesh.frustumCulled = false;
    scene.add(bombMesh);

    const bombData = Array.from({ length: BOMB_COUNT }, () => ({
      age: Math.random(),
      angle: Math.random() * Math.PI * 2,
      radial: 0.6 + Math.random() * 2.2,
      height: 2.5 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const _mat4 = new THREE.Matrix4();
    const _pos = new THREE.Vector3();
    const _quat = new THREE.Quaternion();
    const _euler = new THREE.Euler();
    const _scale = new THREE.Vector3();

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
    let readoutTimer = 0;

    const clearPending = () => {
      if (isTimeout) clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { params: p, running: isRun, speedMultiplier: spd, theme: th, onReadouts: emit } =
        propsRef.current;

      // Sync background & fog with light/dark mode
      const bgHex = th === 'dark' ? 0x070b16 : 0xdbe6f2;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.024);

      if (cameraRef.current.resetTimer > 0) {
        cameraRef.current.resetTimer = 0;
        camera.position.set(0.8, 5.2, 13.8);
        controls.target.set(0, 1.4, 0);
        controls.update();
      }

      if (isRun) {
        simTimeRef.current += rawDt * spd;
        burstRef.current = Math.max(0, burstRef.current - rawDt * 0.2);
      }
      const t = simTimeRef.current;
      const burst = burstRef.current;

      // Physics-derived eruption index amplified smoothly during triggered eruption burst
      const tempNorm = THREE.MathUtils.clamp((p.magmaTemperature - 650) / 630 + burst * 0.25, 0, 1);
      const pressureNorm = THREE.MathUtils.clamp(p.magmaPressure / 120 + burst * 0.35, 0, 1);
      const gasNorm = THREE.MathUtils.clamp(p.gasConcentration / 8 + burst * 0.3, 0, 1);
      const viscNorm = THREE.MathUtils.clamp(p.lavaViscosity / 100, 0, 1);

      const effectiveIntensity = THREE.MathUtils.clamp(
        0.35 * pressureNorm + 0.3 * gasNorm + 0.35 * (p.eruptionIntensity / 100) + burst * 0.45,
        0,
        1
      );
      const explosiveness = THREE.MathUtils.clamp(
        effectiveIntensity * (0.45 + 0.55 * viscNorm) * (0.5 + 0.5 * gasNorm) + burst * 0.4,
        0,
        1
      );
      const lavaFlowSpeed =
        (0.2 + 5.8 * effectiveIntensity * (0.35 + 0.65 * tempNorm)) / (0.4 + viscNorm * 1.9);
      const ashRate = Math.max(0, (effectiveIntensity - 0.14) * 145 * (0.5 + gasNorm) + burst * 120);
      const veiEstimate = Math.min(
        6,
        Math.max(0, Math.round(explosiveness * 6.5))
      );

      // Update magma glow color by temperature (dark red -> orange -> bright yellow-white)
      const glowColor = new THREE.Color().setHSL(
        0.02 + tempNorm * 0.085,
        0.95,
        0.34 + tempNorm * 0.24
      );
      chamberMat.color.copy(glowColor);
      chamberMat.emissive.copy(glowColor);
      chamberMat.emissiveIntensity = 1.0 + tempNorm * 1.4 + burst * 1.6 + Math.sin(t * 2.5) * 0.15;
      conduitMat.color.copy(glowColor);
      conduitMat.emissive.copy(glowColor);
      conduitMat.emissiveIntensity = 1.1 + effectiveIntensity * 1.4 + burst * 1.8;
      lavaFlowMat.emissive.copy(glowColor);
      lavaFlowMat.emissiveIntensity = 0.6 + effectiveIntensity * 1.4 + burst * 1.4;

      // Magma conduit level rises/falls with pressure
      const conduitHeightScale = 0.42 + pressureNorm * 0.62;
      conduitMesh.scale.set(0.8 + pressureNorm * 0.3, conduitHeightScale, 0.8 + pressureNorm * 0.3);
      conduitMesh.position.y = -1.6 + conduitHeightScale * 2.95;
      craterLava.visible = pressureNorm > 0.3;
      craterLava.position.y = 3.2 + pressureNorm * 0.78;
      lavaRivers.forEach((r) => {
        r.visible = effectiveIntensity > 0.22 && pressureNorm > 0.35;
        const thick = 0.55 + effectiveIntensity * 0.85 * (1.2 - viscNorm * 0.5) + burst * 0.42;
        r.scale.set(thick, 1, thick);
      });

      magmaLight.intensity = 3.5 + pressureNorm * 7 + burst * 6;
      craterLight.intensity = 1.2 + effectiveIntensity * 9 + burst * 14;

      // Update buoyant ash & smoke plume
      const plumeHeight = 1.2 + effectiveIntensity * 7.8 + burst * 4.2;
      for (let i = 0; i < ASH_COUNT; i++) {
        const a = ashData[i];
        const age = (a.age + t * (0.18 + burst * 0.22) * a.speed * (0.4 + effectiveIntensity)) % 1;
        const spread = (0.35 + age * (1.4 + explosiveness * 2.6 + burst * 1.1)) * a.drift;
        _pos.set(
          Math.cos(a.angle + t * 0.25) * spread + age * 1.1,
          4.15 + age * plumeHeight,
          Math.sin(a.angle + t * 0.25) * spread
        );
        const s = (0.28 + age * (1.4 + explosiveness * 1.8 + burst * 0.6)) * (effectiveIntensity > 0.08 ? 1 : 0.001);
        _euler.set(age * a.spin, t * 0.4 + i, 0);
        _quat.setFromEuler(_euler);
        _scale.set(s, s * 0.85, s);
        _mat4.compose(_pos, _quat, _scale);
        ashMesh.setMatrixAt(i, _mat4);
      }
      ashMesh.instanceMatrix.needsUpdate = true;
      ashMat.opacity = Math.min(0.84, 0.18 + effectiveIntensity * 0.46 + burst * 0.22);

      // Update incandescent tephra / volcanic bombs
      const ejectActive = effectiveIntensity > 0.22 || burst > 0.05;
      for (let i = 0; i < BOMB_COUNT; i++) {
        const b = bombData[i];
        if (!ejectActive) {
          _scale.set(0.001, 0.001, 0.001);
          _mat4.compose(_pos, _quat, _scale);
          bombMesh.setMatrixAt(i, _mat4);
          continue;
        }
        const age = (b.age + t * (0.42 + effectiveIntensity * 0.55 + burst * 0.65)) % 1;
        const peak = b.height * (0.4 + explosiveness * 1.1 + burst * 0.85);
        const y = 4.1 + 4 * peak * age * (1 - age) - age * age * 2.2;
        const r = b.radial * age * (0.65 + explosiveness * 1.2 + burst * 0.7);
        _pos.set(Math.cos(b.angle) * r, y, Math.sin(b.angle) * r);
        const s = 0.65 + burst * 0.45 + Math.sin(b.phase + t * 6) * 0.22;
        _scale.set(s, s, s);
        _mat4.compose(_pos, _quat, _scale);
        bombMesh.setMatrixAt(i, _mat4);
      }
      bombMesh.instanceMatrix.needsUpdate = true;

      // Subtle seismic tremor offset during eruption peak
      if (burst > 0.04) {
        const shake = burst * 0.09;
        camera.position.x += Math.sin(t * 52) * shake * 0.18;
        camera.position.y += Math.cos(t * 44) * shake * 0.14;
      }

      controls.update();
      renderer.render(scene, camera);

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        let phase = 'Dormant';
        let tone: 'emerald' | 'cyan' | 'amber' | 'rose' = 'emerald';
        if (effectiveIntensity > 0.68 && explosiveness > 0.45) {
          phase = 'Explosive eruption';
          tone = 'rose';
        } else if (effectiveIntensity > 0.38) {
          phase = 'Effusive eruption';
          tone = 'amber';
        } else if (pressureNorm > 0.38) {
          phase = 'Magmatic unrest';
          tone = 'cyan';
        }

        emit(
          [
            { label: 'Internal pressure', value: p.magmaPressure.toFixed(0), unit: 'MPa', tone: pressureNorm > 0.7 ? 'rose' : 'amber' },
            { label: 'Magma temperature', value: p.magmaTemperature.toFixed(0), unit: '°C', tone: 'amber' },
            { label: 'Eruption intensity', value: `VEI ${veiEstimate}`, unit: `(${(effectiveIntensity * 100).toFixed(0)}%)` },
            { label: 'Lava flow speed', value: lavaFlowSpeed.toFixed(2), unit: 'm/s' },
            { label: 'Ash production', value: ashRate.toFixed(1), unit: 't/s' },
            { label: 'Dissolved gas', value: p.gasConcentration.toFixed(1), unit: 'wt%' },
          ],
          { label: phase, tone }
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
      clearPending();
      ro.disconnect();
      controls.dispose();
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
      {onTriggerEruption && (
        <button
          type="button"
          onClick={onTriggerEruption}
          className="absolute bottom-4 left-4 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 active:scale-95 border border-orange-300/40 shadow-lg shadow-orange-600/30 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <Flame className="h-4 w-4" />
          <span>Erupt Volcano</span>
        </button>
      )}
    </div>
  );
}
