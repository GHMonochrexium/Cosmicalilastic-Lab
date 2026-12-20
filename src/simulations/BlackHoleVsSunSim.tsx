import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SelectControl, SliderControl, ToggleControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';
import {
  applyStudioEnvironment,
  createLabRenderer,
  createRadialGlowTexture,
  createStarfield,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareSafeFrame,
} from './threeUtils';

export interface BlackHoleParams {
  blackHoleMassSolar: number; // Initial M☉ (3.0..50)
  separationRSun: number; // Initial distance in solar radii
  viewingAngleDeg: number; // camera elevation tilt
  lensingIntensity: number; // 0..100
  showAccretionDisk: boolean;
  pullEnabled: boolean; // gravitational pull & mass absorption active
  scaleMode: 'magnified' | 'relative';
}

export const DEFAULT_BLACK_HOLE_PARAMS: BlackHoleParams = {
  blackHoleMassSolar: 3.3,
  separationRSun: 10.5,
  viewingAngleDeg: 18,
  lensingIntensity: 80,
  showAccretionDisk: true,
  pullEnabled: true,
  scaleMode: 'magnified',
};

export function BlackHoleControls({
  params,
  onChange,
}: {
  params: BlackHoleParams;
  onChange: (next: BlackHoleParams) => void;
}) {
  return (
    <div className="space-y-4">
      <ToggleControl
        label="Pull in & absorb the Sun"
        checked={params.pullEnabled}
        onChange={(v) => onChange({ ...params, pullEnabled: v })}
      />
      <SliderControl
        label="Initial black hole mass"
        value={params.blackHoleMassSolar}
        min={3.0}
        max={50.0}
        step={0.1}
        precision={1}
        unit="M☉"
        onChange={(v) => onChange({ ...params, blackHoleMassSolar: v })}
      />
      <SliderControl
        label="Initial separation"
        value={params.separationRSun}
        min={3.0}
        max={24}
        step={0.5}
        precision={1}
        unit="R☉"
        onChange={(v) => onChange({ ...params, separationRSun: v })}
      />
      <SliderControl
        label="Viewing angle"
        value={params.viewingAngleDeg}
        min={-35}
        max={60}
        step={1}
        unit="°"
        onChange={(v) => onChange({ ...params, viewingAngleDeg: v })}
      />
      <SliderControl
        label="Gravitational lensing"
        value={params.lensingIntensity}
        min={0}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, lensingIntensity: v })}
      />
      <SelectControl
        label="Size comparison mode"
        value={params.scaleMode}
        options={[
          { value: 'magnified', label: 'Magnified BH Inspection' },
          { value: 'relative', label: 'Scaled Horizon Indicator' },
        ]}
        onChange={(v) => onChange({ ...params, scaleMode: v })}
      />
      <ToggleControl
        label="Show accretion disk"
        checked={params.showAccretionDisk}
        onChange={(v) => onChange({ ...params, showAccretionDisk: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        Press Reset to restart the infall from the initial separation. As the Sun crosses the
        Roche limit, plasma streams into the accretion disk and transfers mass to the black hole.
      </p>
    </div>
  );
}

export function BlackHoleVsSunSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  onReadouts,
}: ControlProps & { params: BlackHoleParams }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ params, running, speedMultiplier, theme, onReadouts });
  propsRef.current = { params, running, speedMultiplier, theme, onReadouts };

  const dynRef = useRef({
    t: 0,
    separation: params.separationRSun,
    sunMass: 1.0,
    bhMass: params.blackHoleMassSolar,
    absorbed: 0,
    infallSpeed: 0,
  });

  const resetCamRef = useRef(0);

  const resetInfall = () => {
    const p = propsRef.current.params;
    dynRef.current = {
      t: 0,
      separation: p.separationRSun,
      sunMass: 1.0,
      bhMass: p.blackHoleMassSolar,
      absorbed: 0,
      infallSpeed: 0,
    };
  };

  useEffect(() => {
    resetInfall();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal, params.blackHoleMassSolar, params.separationRSun]);

  useEffect(() => {
    dynRef.current.t += 0.25 * speedMultiplier;
  }, [stepSignal, speedMultiplier]);

  useEffect(() => {
    resetCamRef.current += 1;
  }, [cameraResetSignal]);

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
      300
    );
    camera.position.set(0, 6.5, 24.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 55;
    controls.update();

    scene.add(createStarfield(1600, 65, 190));

    // Sun group (pulled toward black hole from left side)
    const sunGroup = new THREE.Group();
    scene.add(sunGroup);

    const sunMat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, heatBoost: { value: 0 } },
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
        uniform float heatBoost;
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
          float n = noise(vPos * 1.4 + time * 0.35) * 0.6 + noise(vPos * 3.1 - time * 0.5) * 0.4;
          vec3 dark = vec3(0.92, 0.32, 0.04);
          vec3 bright = vec3(1.0, 0.88, 0.45);
          vec3 col = mix(dark, bright, smoothstep(0.2, 0.85, n));
          col += vec3(0.3, 0.18, 0.05) * heatBoost;
          float limb = pow(1.0 - max(0.0, vNormal.z), 2.2);
          col += vec3(1.0, 0.48, 0.12) * limb * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.5, 42, 42), sunMat);
    sunGroup.add(sunMesh);

    const sunGlowTex = createRadialGlowTexture([
      [0, 'rgba(255,244,180,0.85)'],
      [0.35, 'rgba(251,146,60,0.36)'],
      [0.7, 'rgba(234,88,12,0.08)'],
      [1, 'rgba(234,88,12,0)'],
    ]);
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      })
    );
    sunGlow.scale.set(13.5, 13.5, 1);
    sunGroup.add(sunGlow);

    // Black Hole group (dominant center-right anchor)
    const bhGroup = new THREE.Group();
    scene.add(bhGroup);

    const horizonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 40, 40),
      new THREE.MeshBasicMaterial({ color: 0x010205 })
    );
    bhGroup.add(horizonMesh);

    const photonRingMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, lens: { value: 0.8 }, flare: { value: 0.0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float lens;
        uniform float flare;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          float ring = exp(-pow((d - 0.48) * 14.0, 2.0));
          float halo = exp(-pow((d - 0.54) * 4.8, 2.0)) * (0.45 * lens + flare * 0.55);
          float shimmer = 0.88 + 0.12 * sin(atan(p.y, p.x) * 6.0 - time * 2.6);
          vec3 col = mix(vec3(0.62, 0.38, 0.98), vec3(1.0, 0.82, 0.44), smoothstep(0.65, 0.42, d));
          gl_FragColor = vec4(col * shimmer * (1.0 + flare * 0.7), clamp(ring + halo, 0.0, 1.0));
        }
      `,
    });
    const photonBillboard = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), photonRingMat);
    bhGroup.add(photonBillboard);

    const diskMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, intensity: { value: 1.0 }, flare: { value: 0.0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float intensity;
        uniform float flare;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float band = smoothstep(0.28, 0.36, r) * (1.0 - smoothstep(0.76, 1.0, r));
          float swirl = 0.5 + 0.5 * sin(r * 28.0 - time * (3.2 + flare * 2.5) + ang * 3.0);
          float swirl2 = 0.5 + 0.5 * sin(r * 16.0 + time * 2.0 - ang * 2.0);
          float doppler = 0.72 + 0.52 * cos(ang + 0.3);
          vec3 innerCol = vec3(1.0, 0.94, 0.72);
          vec3 midCol = vec3(0.98, 0.48, 0.14);
          vec3 outerCol = vec3(0.55, 0.25, 0.92);
          vec3 col = mix(innerCol, midCol, smoothstep(0.32, 0.62, r));
          col = mix(col, outerCol, smoothstep(0.62, 0.95, r));
          float alpha = band * (0.48 + 0.46 * swirl * swirl2) * doppler * intensity * (1.0 + flare * 0.45);
          gl_FragColor = vec4(col * doppler * (1.0 + flare * 0.8), clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const accretionDisk = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.6), diskMat);
    accretionDisk.rotation.x = Math.PI / 2 - 0.22;
    bhGroup.add(accretionDisk);

    const lensedArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.15, 12, 64, Math.PI),
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bhGroup.add(lensedArch);

    // Tidal accretion stream (solar plasma pulled from Sun into black hole)
    const STREAM_COUNT = 340;
    const streamPos = new Float32Array(STREAM_COUNT * 3);
    const streamCol = new Float32Array(STREAM_COUNT * 3);
    const streamSeeds = Array.from({ length: STREAM_COUNT }, (_, i) => ({
      offset: Math.random(),
      spreadY: (Math.random() - 0.5) * 0.9,
      spreadZ: (Math.random() - 0.5) * 1.1,
      spd: 0.55 + Math.random() * 0.65,
      phase: i * 0.37,
    }));
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
    streamGeo.setAttribute('color', new THREE.BufferAttribute(streamCol, 3));
    const streamMat = new THREE.PointsMaterial({
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tidalStream = new THREE.Points(streamGeo, streamMat);
    scene.add(tidalStream);

    // Bent light rays
    const RAY_COUNT = 10;
    const rays: THREE.Line[] = [];
    for (let i = 0; i < RAY_COUNT; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 48 }, () => new THREE.Vector3())
      );
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xa78bfa,
        transparent: true,
        opacity: 0.32,
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      rays.push(line);
    }

    // Orbiting accretion test particles
    const TEST_COUNT = 140;
    const tPos = new Float32Array(TEST_COUNT * 3);
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    const testParticles = new THREE.Points(
      tGeo,
      new THREE.PointsMaterial({
        color: 0xfde68a,
        size: 0.16,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    bhGroup.add(testParticles);

    const testSeeds = Array.from({ length: TEST_COUNT }, () => ({
      r: 2.2 + Math.random() * 4.4,
      ang: Math.random() * Math.PI * 2,
      inc: (Math.random() - 0.5) * 0.42,
      spd: 0.45 + Math.random() * 1.15,
    }));

    const _c = new THREE.Color();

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
    let lastResetSeen = resetCamRef.current;
    let lastAngleApplied = propsRef.current.params.viewingAngleDeg;
    let readoutTimer = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { params: p, running: isRun, speedMultiplier: spd, theme: th, onReadouts: emit } =
        propsRef.current;
      const st = dynRef.current;

      scene.background = new THREE.Color(th === 'dark' ? 0x03060f : 0x0b1224);

      if (resetCamRef.current !== lastResetSeen) {
        lastResetSeen = resetCamRef.current;
        camera.position.set(0, 6.5, 24.5);
        controls.target.set(0, 0, 0);
        controls.update();
      } else if (Math.abs(p.viewingAngleDeg - lastAngleApplied) > 0.5) {
        lastAngleApplied = p.viewingAngleDeg;
        const dist = camera.position.length();
        const rad = THREE.MathUtils.degToRad(p.viewingAngleDeg);
        camera.position.y = Math.sin(rad) * dist;
        camera.position.z = Math.cos(rad) * dist;
        camera.lookAt(0, 0, 0);
      }

      if (isRun) {
        const dt = rawDt * spd;
        st.t += dt;

        if (p.pullEnabled && st.sunMass > 0.001) {
          // Accelerated gravitational pull-in proportional to black hole mass / r^2
          const gravPull = (0.35 + st.bhMass * 0.14) / Math.max(2.2, st.separation * st.separation) * 28;
          st.infallSpeed = Math.min(4.2, st.infallSpeed + gravPull * dt * 0.55);
          st.separation = Math.max(0.25, st.separation - st.infallSpeed * dt);

          // Tidal disruption & mass transfer inside the Roche zone (< 6.8 R☉)
          if (st.separation < 6.8) {
            const closeness = THREE.MathUtils.clamp((6.8 - st.separation) / 5.5, 0, 1);
            const transferRate = (0.08 + closeness * 0.28) * (0.7 + st.bhMass * 0.03);
            const dM = Math.min(st.sunMass, transferRate * dt);
            st.sunMass -= dM;
            st.bhMass += dM;
            st.absorbed += dM;
          }
          if (st.separation <= 0.65 && st.sunMass > 0) {
            const dM = Math.min(st.sunMass, 0.55 * dt);
            st.sunMass -= dM;
            st.bhMass += dM;
            st.absorbed += dM;
          }
        }
      }

      const t = st.t;
      const massRatioAbsorbed = THREE.MathUtils.clamp(st.absorbed, 0, 1);
      const streamActive =
        p.pullEnabled && st.sunMass > 0.01 && st.separation < 8.4;
      const streamIntensity = streamActive
        ? THREE.MathUtils.clamp((8.4 - st.separation) / 4.2, 0.12, 1.0)
        : 0;

      // Physics readouts
      const G = 6.6743e-11;
      const M_SUN = 1.98847e30;
      const R_SUN = 6.9634e8;
      const rsKm = 2.95325 * st.bhMass;
      const distMeters = Math.max(0.5, st.separation) * R_SUN;
      const gAccel = (G * st.bhMass * M_SUN) / (distMeters * distMeters);

      // Visual placement: black hole anchored toward right, Sun pulled inward
      const bhX = 3.2;
      const sunDistVisual = THREE.MathUtils.mapLinear(st.separation, 0.25, 24, 0, 16.5);
      const sunX = bhX - sunDistVisual;
      const orbitY = Math.sin(t * 2.2) * Math.min(0.45, streamIntensity * 0.45);
      const orbitZ = Math.cos(t * 1.9) * Math.min(0.9, (1 - st.separation / 24) * 0.8);

      bhGroup.position.set(bhX, 0, 0);
      sunGroup.position.set(sunX, orbitY, orbitZ);

      // Sun shrinks as mass transfers & elongates toward the black hole (tidal spaghettification)
      const sunRadiusScale = st.sunMass > 0.005 ? Math.pow(st.sunMass, 0.38) : 0.001;
      const stretchX = 1.0 + streamIntensity * 0.58;
      const squashYZ = 1.0 / Math.sqrt(stretchX);
      sunGroup.visible = st.sunMass > 0.005;
      sunMesh.scale.set(
        sunRadiusScale * stretchX,
        sunRadiusScale * squashYZ,
        sunRadiusScale * squashYZ
      );
      sunGlow.scale.set(
        13.5 * sunRadiusScale * (1 + streamIntensity * 0.25),
        13.5 * sunRadiusScale,
        1
      );
      sunMat.uniforms.time.value = t;
      sunMat.uniforms.heatBoost.value = streamIntensity * 0.9;

      // Black hole grows proportionally as it absorbs the Sun's mass
      const massGrowth = Math.pow(st.bhMass / 3.3, 0.42);
      const bhVisualScale = p.scaleMode === 'magnified' ? 0.86 * massGrowth : 0.09 * massGrowth;
      const flare = Math.min(1.2, streamIntensity * 0.85 + (st.sunMass < 0.01 ? 0.35 : 0));

      horizonMesh.scale.setScalar(bhVisualScale);
      photonBillboard.scale.setScalar(bhVisualScale);
      photonBillboard.quaternion.copy(camera.quaternion);
      photonRingMat.uniforms.time.value = t;
      photonRingMat.uniforms.lens.value = p.lensingIntensity / 100;
      photonRingMat.uniforms.flare.value = flare;

      lensedArch.scale.setScalar(bhVisualScale);
      lensedArch.quaternion.copy(camera.quaternion);
      lensedArch.visible = p.lensingIntensity > 10 && p.showAccretionDisk;
      (lensedArch.material as THREE.MeshBasicMaterial).opacity =
        (p.lensingIntensity / 100) * (0.42 + flare * 0.35);

      accretionDisk.visible = p.showAccretionDisk;
      accretionDisk.scale.setScalar(
        bhVisualScale * (p.scaleMode === 'relative' ? 3.2 : 1.0 + massRatioAbsorbed * 0.32)
      );
      diskMat.uniforms.time.value = t;
      diskMat.uniforms.intensity.value = p.showAccretionDisk ? 1.0 : 0.0;
      diskMat.uniforms.flare.value = flare;

      // Update swirling plasma tidal stream bridging Sun -> Black Hole accretion disk
      tidalStream.visible = streamActive;
      streamMat.opacity = Math.min(0.95, 0.25 + streamIntensity * 0.72);
      if (streamActive) {
        const sp = streamGeo.getAttribute('position') as THREE.BufferAttribute;
        const sc = streamGeo.getAttribute('color') as THREE.BufferAttribute;
        for (let i = 0; i < STREAM_COUNT; i++) {
          const sd = streamSeeds[i];
          const u = (sd.offset + t * sd.spd) % 1;
          const ease = u * u * (3 - 2 * u);
          // Arching spiral path curving into the accretion disk plane
          const px = THREE.MathUtils.lerp(sunX + 1.2 * sunRadiusScale, bhX, ease);
          const swirlAmp = Math.sin(u * Math.PI) * (1.8 + 0.6 * streamIntensity);
          const py =
            THREE.MathUtils.lerp(orbitY, 0, ease) +
            Math.sin(u * Math.PI * 2.2 + sd.phase) * sd.spreadY * (1 - u * 0.6);
          const pz =
            THREE.MathUtils.lerp(orbitZ, 0, ease) +
            Math.sin(u * Math.PI) * swirlAmp * 0.75 +
            sd.spreadZ * (1 - u * 0.7);
          sp.setXYZ(i, px, py, pz);

          // Hotter white-gold color as plasma approaches event horizon
          _c.setHSL(0.08 - u * 0.04, 0.96, 0.56 + u * 0.34);
          sc.setXYZ(i, _c.r, _c.g, _c.b);
        }
        sp.needsUpdate = true;
        sc.needsUpdate = true;
      }

      // Bent light rays
      const lensFactor = (p.lensingIntensity / 100) * (0.65 + st.bhMass * 0.03);
      for (let i = 0; i < RAY_COUNT; i++) {
        const line = rays[i];
        line.visible = p.lensingIntensity > 5;
        const posAttr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
        const yBase = (i - (RAY_COUNT - 1) / 2) * 1.25;
        for (let k = 0; k < 48; k++) {
          const x = -12 + (k / 47) * 28;
          const dx = x - bhX;
          const d2 = dx * dx + yBase * yBase + 3.2;
          const pull = (lensFactor * 11.5 * (-Math.sign(yBase || 1))) / d2;
          posAttr.setXYZ(k, x, yBase + pull * Math.min(2.6, Math.abs(yBase) + 0.3), -0.8);
        }
        posAttr.needsUpdate = true;
      }

      // Orbiting accretion test particles
      const tp = testParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < TEST_COUNT; i++) {
        const s = testSeeds[i];
        const ang = s.ang + t * s.spd * Math.sqrt(st.bhMass / 3.3) * (0.7 + flare * 0.45);
        const rad = s.r * bhVisualScale * (p.scaleMode === 'relative' ? 3.4 : 1);
        tp.setXYZ(i, Math.cos(ang) * rad, Math.sin(ang) * rad * s.inc, Math.sin(ang) * rad);
      }
      tp.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        let phaseLabel = 'Close encounter';
        let phaseTone: 'purple' | 'amber' | 'rose' | 'emerald' = 'purple';
        if (st.sunMass <= 0.01) {
          phaseLabel = 'Absorption complete';
          phaseTone = 'emerald';
        } else if (streamActive) {
          phaseLabel = 'Tidal disruption & accretion';
          phaseTone = 'rose';
        } else if (p.pullEnabled) {
          phaseLabel = 'Gravitational infall';
          phaseTone = 'amber';
        }

        emit(
          [
            { label: 'Black hole mass', value: st.bhMass.toFixed(2), unit: 'M☉', tone: 'purple' },
            { label: 'Remaining Sun mass', value: st.sunMass.toFixed(2), unit: 'M☉', tone: 'amber' },
            { label: 'Solar mass absorbed', value: `${(st.absorbed * 100).toFixed(0)}`, unit: '%', tone: 'rose' },
            { label: 'Schwarzschild radius', value: rsKm.toFixed(2), unit: 'km', tone: 'cyan' },
            { label: 'Separation', value: st.separation.toFixed(2), unit: 'R☉' },
            { label: 'Grav. accel. at sep.', value: gAccel >= 1000 ? `${(gAccel / 1000).toFixed(1)}k` : gAccel.toFixed(1), unit: 'm/s²' },
          ],
          { label: phaseLabel, tone: phaseTone }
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
      sunGlowTex.dispose();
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
        <span>Left: Sun (pulled in by gravity)</span>
        <span>·</span>
        <span>Right: Black hole (absorbs mass &amp; grows)</span>
      </div>
    </div>
  );
}
