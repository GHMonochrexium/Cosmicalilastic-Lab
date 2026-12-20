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

export interface SolarSystemParams {
  timeMyr: number; // 0 to 5.0 million years
  showOrbits: boolean;
  showGravityVectors: boolean;
  selectedPlanet: string;
  zoomLevel: number; // 0.4..2.2
}

export const DEFAULT_SOLAR_PARAMS: SolarSystemParams = {
  timeMyr: 0,
  showOrbits: true,
  showGravityVectors: true,
  selectedPlanet: 'earth',
  zoomLevel: 1.0,
};

interface PlanetSpec {
  id: string;
  name: string;
  semiMajorAU: number;
  sceneRadius: number;
  bodySize: number;
  eccentricity: number;
  inclinationDeg: number;
  orbitalVelocityKms: number;
  massKg: number;
  periodYears: number;
  precessionDegPerMyr: number;
  color: number;
  hasRing?: boolean;
  ringColor?: number;
  bandColors?: string[];
}

const PLANETS: PlanetSpec[] = [
  { id: 'mercury', name: 'Mercury', semiMajorAU: 0.387, sceneRadius: 4.5, bodySize: 0.32, eccentricity: 0.2056, inclinationDeg: 7.0, orbitalVelocityKms: 47.36, massKg: 3.301e23, periodYears: 0.241, precessionDegPerMyr: 155.4, color: 0xa1a1aa },
  { id: 'venus', name: 'Venus', semiMajorAU: 0.723, sceneRadius: 6.4, bodySize: 0.5, eccentricity: 0.0067, inclinationDeg: 3.39, orbitalVelocityKms: 35.02, massKg: 4.867e24, periodYears: 0.615, precessionDegPerMyr: 50.0, color: 0xe6c79c },
  { id: 'earth', name: 'Earth', semiMajorAU: 1.0, sceneRadius: 8.6, bodySize: 0.54, eccentricity: 0.0167, inclinationDeg: 0.0, orbitalVelocityKms: 29.78, massKg: 5.972e24, periodYears: 1.0, precessionDegPerMyr: 32.2, color: 0x38bdf8 },
  { id: 'mars', name: 'Mars', semiMajorAU: 1.524, sceneRadius: 11.0, bodySize: 0.4, eccentricity: 0.0934, inclinationDeg: 1.85, orbitalVelocityKms: 24.07, massKg: 6.417e23, periodYears: 1.881, precessionDegPerMyr: 44.3, color: 0xd97757 },
  { id: 'jupiter', name: 'Jupiter', semiMajorAU: 5.204, sceneRadius: 15.6, bodySize: 1.25, eccentricity: 0.0489, inclinationDeg: 1.3, orbitalVelocityKms: 13.07, massKg: 1.898e27, periodYears: 11.86, precessionDegPerMyr: 17.8, color: 0xd4a373, bandColors: ['#c89b6e', '#e7d0b3', '#b07b50', '#dfc2a0', '#a96c4a', '#d7b48d'] },
  { id: 'saturn', name: 'Saturn', semiMajorAU: 9.582, sceneRadius: 20.5, bodySize: 1.02, eccentricity: 0.0565, inclinationDeg: 2.49, orbitalVelocityKms: 9.68, massKg: 5.683e26, periodYears: 29.45, precessionDegPerMyr: 13.5, color: 0xe3cf9a, hasRing: true, ringColor: 0xdccaa2, bandColors: ['#dfd0a5', '#cbb783', '#eadcb9', '#bfa671', '#e0cfa3'] },
  { id: 'uranus', name: 'Uranus', semiMajorAU: 19.2, sceneRadius: 25.2, bodySize: 0.72, eccentricity: 0.0457, inclinationDeg: 0.77, orbitalVelocityKms: 6.8, massKg: 8.681e25, periodYears: 84.01, precessionDegPerMyr: 4.9, color: 0x7dd3fc, hasRing: true, ringColor: 0x93c5fd },
  { id: 'neptune', name: 'Neptune', semiMajorAU: 30.05, sceneRadius: 29.5, bodySize: 0.7, eccentricity: 0.0113, inclinationDeg: 1.77, orbitalVelocityKms: 5.43, massKg: 1.024e26, periodYears: 164.8, precessionDegPerMyr: 2.1, color: 0x3b82f6 },
];

export function SolarSystemControls({
  params,
  onChange,
}: {
  params: SolarSystemParams;
  onChange: (next: SolarSystemParams) => void;
}) {
  return (
    <div className="space-y-4">
      <SliderControl
        label="Timeline progression"
        value={params.timeMyr}
        min={0}
        max={5.0}
        step={0.05}
        precision={2}
        unit="Myr"
        onChange={(v) => onChange({ ...params, timeMyr: v })}
      />
      <SelectControl
        label="Inspect planet"
        value={params.selectedPlanet}
        options={PLANETS.map((p) => ({ value: p.id, label: p.name }))}
        onChange={(v) => onChange({ ...params, selectedPlanet: v })}
      />
      <SliderControl
        label="Camera zoom level"
        value={params.zoomLevel}
        min={0.5}
        max={2.2}
        step={0.05}
        precision={2}
        unit="×"
        onChange={(v) => onChange({ ...params, zoomLevel: v })}
      />
      <ToggleControl
        label="Display orbital paths"
        checked={params.showOrbits}
        onChange={(v) => onChange({ ...params, showOrbits: v })}
      />
      <ToggleControl
        label="Show gravitational force vectors"
        checked={params.showGravityVectors}
        onChange={(v) => onChange({ ...params, showGravityVectors: v })}
      />
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
        Over 5 million years, planetary orbits remain tightly bounded and stable; the main
        changes are gradual perihelion precession and subtle eccentricity cycles.
      </p>
    </div>
  );
}

export function SolarSystemSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  onReadouts,
}: ControlProps & { params: SolarSystemParams }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ params, running, speedMultiplier, theme, onReadouts });
  propsRef.current = { params, running, speedMultiplier, theme, onReadouts };

  const clockRef = useRef(0);
  const camResetRef = useRef(0);
  useEffect(() => {
    clockRef.current = 0;
  }, [resetSignal]);
  useEffect(() => {
    clockRef.current += 0.4 * speedMultiplier;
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
      45,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      400
    );
    camera.position.set(0, 24, 42);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 95;
    controls.update();

    const stars = createStarfield(1400, 90, 220);
    scene.add(stars);

    const sunLight = new THREE.PointLight(0xfff4d6, 4.2, 160, 0.3);
    scene.add(sunLight);
    scene.add(new THREE.AmbientLight(0x475569, 0.55));

    // Sun + soft corona sprite
    const sunGeo = new THREE.SphereGeometry(2.35, 36, 36);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    const glowTex = createRadialGlowTexture([
      [0, 'rgba(255,244,180,0.95)'],
      [0.32, 'rgba(251,146,60,0.48)'],
      [0.65, 'rgba(234,88,12,0.12)'],
      [1, 'rgba(234,88,12,0)'],
    ]);
    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      })
    );
    corona.scale.set(11.5, 11.5, 1);
    scene.add(corona);

    // Build planets, orbital ellipses, rings, Moon, and gravity force arrows
    const planetEntries = PLANETS.map((spec, idx) => {
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.z = THREE.MathUtils.degToRad(spec.inclinationDeg);
      scene.add(orbitGroup);

      // Orbital path line
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const r = spec.sceneRadius * (1 - spec.eccentricity * spec.eccentricity * 0.4) /
          (1 + spec.eccentricity * 0.35 * Math.cos(a));
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const orbitMat = new THREE.LineBasicMaterial({
        color: idx === 2 ? 0x38bdf8 : 0x64748b,
        transparent: true,
        opacity: idx === 2 ? 0.55 : 0.32,
      });
      const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
      orbitGroup.add(orbitLine);

      // Planet mesh
      const mat = spec.bandColors
        ? new THREE.MeshStandardMaterial({
            map: createGasGiantTexture(spec.bandColors, maxAniso),
            roughness: 0.72,
          })
        : new THREE.MeshStandardMaterial({
            color: spec.color,
            roughness: 0.78,
            metalness: 0.05,
          });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.bodySize, 28, 22), mat);
      orbitGroup.add(mesh);

      // Highlight ring for selected planet
      const markerGeo = new THREE.RingGeometry(spec.bodySize * 1.45, spec.bodySize * 1.65, 32);
      const markerMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.rotation.x = Math.PI / 2;
      mesh.add(marker);

      if (spec.hasRing) {
        const ringGeo = new THREE.RingGeometry(spec.bodySize * 1.35, spec.bodySize * 2.25, 48);
        const ringMat = new THREE.MeshStandardMaterial({
          color: spec.ringColor ?? 0xdccaa2,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
          roughness: 0.85,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2.25;
        if (spec.id === 'uranus') ring.rotation.z = Math.PI * 0.45;
        mesh.add(ring);
      }

      // Earth's Moon
      let moon: THREE.Mesh | null = null;
      if (spec.id === 'earth') {
        moon = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9 })
        );
        mesh.add(moon);
      }

      // Gravitational force vector pointing inward toward Sun
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, 0, 0),
        2.2,
        0x22d3ee,
        0.55,
        0.35
      );
      orbitGroup.add(arrow);

      return { spec, orbitGroup, orbitLine, orbitMat, mesh, marker, moon, arrow, baseAngle: idx * 1.15 };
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

    const _toSun = new THREE.Vector3();
    let timerId = 0;
    let isTimeout = false;
    let disposed = false;
    let last = performance.now();
    let lastResetSeen = camResetRef.current;
    let lastZoomApplied = propsRef.current.params.zoomLevel;
    let readoutTimer = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { params: p, running: isRun, speedMultiplier: spd, theme: th, onReadouts: emit } =
        propsRef.current;

      scene.background = new THREE.Color(th === 'dark' ? 0x040712 : 0x0b1224);

      if (camResetRef.current !== lastResetSeen) {
        lastResetSeen = camResetRef.current;
        camera.position.set(0, 24, 42);
        controls.target.set(0, 0, 0);
        controls.update();
      } else if (Math.abs(p.zoomLevel - lastZoomApplied) > 0.01) {
        lastZoomApplied = p.zoomLevel;
        const targetDist = 48 / Math.max(0.45, p.zoomLevel);
        const dir = camera.position.clone().sub(controls.target).normalize();
        camera.position.copy(controls.target).addScaledVector(dir, targetDist);
      }

      if (isRun) {
        clockRef.current += rawDt * spd;
      }
      const t = clockRef.current;

      let selectedInfo = {
        distAU: 1,
        vel: 29.78,
        ecc: 0.0167,
        precession: 0,
        forceN: 3.54e22,
        name: 'Earth',
      };

      planetEntries.forEach((entry) => {
        const { spec, orbitLine, orbitMat, mesh, marker, moon, arrow, baseAngle } = entry;
        orbitLine.visible = p.showOrbits;
        arrow.visible = p.showGravityVectors;

        const isSel = spec.id === p.selectedPlanet;
        marker.visible = isSel;
        orbitMat.opacity = isSel ? 0.85 : 0.28;
        orbitMat.color.setHex(isSel ? 0x22d3ee : 0x64748b);

        // Secular orbital precession across 0..5 Myr
        const precessionRad = THREE.MathUtils.degToRad(spec.precessionDegPerMyr * p.timeMyr * 0.05);
        orbitLine.rotation.y = precessionRad;

        // Subtle eccentricity breathing (Milankovitch-like secular modulation)
        const secEcc = Math.max(
          0.002,
          spec.eccentricity + Math.sin(p.timeMyr * 6.28 * 0.4 + baseAngle) * spec.eccentricity * 0.12
        );

        const angVel = 0.55 / Math.sqrt(Math.pow(spec.semiMajorAU, 1.3));
        const angle = baseAngle + t * angVel + precessionRad * 0.25;
        const r =
          (spec.sceneRadius * (1 - secEcc * secEcc * 0.4)) /
          (1 + secEcc * 0.35 * Math.cos(angle - precessionRad));
        const px = Math.cos(angle) * r;
        const pz = Math.sin(angle) * r;
        mesh.position.set(px, 0, pz);
        mesh.rotation.y += rawDt * 0.5 * (isRun ? spd : 0);

        if (moon) {
          // Moon slightly recedes ~190 km over 5 Myr (visually gentle offset)
          const moonDist = 0.92 + p.timeMyr * 0.015;
          moon.position.set(Math.cos(t * 2.4) * moonDist, 0.08, Math.sin(t * 2.4) * moonDist);
        }

        _toSun.set(-px, 0, -pz).normalize();
        arrow.position.set(px, 0, pz);
        arrow.setDirection(_toSun);
        const arrowLen = Math.min(4.2, Math.max(1.2, 18 / (spec.semiMajorAU + 3.2)));
        arrow.setLength(arrowLen, 0.48, 0.28);

        if (isSel) {
          const G = 6.674e-11;
          const Msun = 1.989e30;
          const AU_M = 1.496e11;
          const rM = spec.semiMajorAU * (1 + secEcc * 0.5 * Math.cos(angle)) * AU_M;
          selectedInfo = {
            name: spec.name,
            distAU: rM / AU_M,
            vel: spec.orbitalVelocityKms,
            ecc: secEcc,
            precession: spec.precessionDegPerMyr * p.timeMyr,
            forceN: (G * Msun * spec.massKg) / (rM * rM),
          };
        }
      });

      corona.material.opacity = 0.88 + Math.sin(t * 1.4) * 0.06;
      controls.update();
      renderer.render(scene, camera);

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        const lunarRecessionKm = p.timeMyr * 38;
        emit(
          [
            { label: 'Elapsed epoch', value: `+${p.timeMyr.toFixed(2)}`, unit: 'Myr', tone: 'cyan' },
            { label: `${selectedInfo.name} distance`, value: selectedInfo.distAU.toFixed(3), unit: 'AU' },
            { label: 'Orbital velocity', value: selectedInfo.vel.toFixed(2), unit: 'km/s' },
            { label: 'Precession shift', value: `${selectedInfo.precession.toFixed(1)}`, unit: 'deg', tone: 'amber' },
            { label: 'Eccentricity', value: selectedInfo.ecc.toFixed(4) },
            { label: 'Moon recession', value: lunarRecessionKm.toFixed(0), unit: 'km', tone: 'emerald' },
          ],
          { label: 'Dynamically stable epoch', tone: 'emerald' }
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
      glowTex.dispose();
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full relative" />;
}
