import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SliderControl, ToggleControl } from '../components/ControlWidgets';
import { ControlProps } from '../types';
import {
  applyStudioEnvironment,
  createEarthTexture,
  createLabRenderer,
  createStarfield,
  detectSoftwareWebGL,
  disposeSceneResources,
  scheduleSoftwareSafeFrame,
} from './threeUtils';

export interface WeatherParams {
  globalTempC: number;
  humidityPct: number;
  windSpeedKmh: number;
  airPressureHpa: number;
  cloudDensityPct: number;
  solarRadiationWm2: number;
  timeOfDayHrs: number;
  showTempOverlay: boolean;
  showOceanCurrents: boolean;
}

export const DEFAULT_WEATHER_PARAMS: WeatherParams = {
  globalTempC: 15,
  humidityPct: 62,
  windSpeedKmh: 38,
  airPressureHpa: 1004,
  cloudDensityPct: 58,
  solarRadiationWm2: 1361,
  timeOfDayHrs: 12,
  showTempOverlay: false,
  showOceanCurrents: true,
};

export function WeatherControls({
  params,
  onChange,
}: {
  params: WeatherParams;
  onChange: (next: WeatherParams) => void;
}) {
  return (
    <div className="space-y-4">
      <SliderControl
        label="Global temperature"
        value={params.globalTempC}
        min={-15}
        max={45}
        step={1}
        unit="°C"
        onChange={(v) => onChange({ ...params, globalTempC: v })}
      />
      <SliderControl
        label="Atmospheric humidity"
        value={params.humidityPct}
        min={10}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, humidityPct: v })}
      />
      <SliderControl
        label="Wind speed"
        value={params.windSpeedKmh}
        min={0}
        max={180}
        step={2}
        unit="km/h"
        onChange={(v) => onChange({ ...params, windSpeedKmh: v })}
      />
      <SliderControl
        label="Air pressure"
        value={params.airPressureHpa}
        min={940}
        max={1045}
        step={1}
        unit="hPa"
        onChange={(v) => onChange({ ...params, airPressureHpa: v })}
      />
      <SliderControl
        label="Cloud density"
        value={params.cloudDensityPct}
        min={0}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, cloudDensityPct: v })}
      />
      <SliderControl
        label="Solar radiation"
        value={params.solarRadiationWm2}
        min={400}
        max={1650}
        step={10}
        unit="W/m²"
        onChange={(v) => onChange({ ...params, solarRadiationWm2: v })}
      />
      <SliderControl
        label="Solar time progression"
        value={params.timeOfDayHrs}
        min={0}
        max={24}
        step={0.5}
        precision={1}
        unit="hr"
        onChange={(v) => onChange({ ...params, timeOfDayHrs: v })}
      />
      <ToggleControl
        label="Temperature heatmap overlay"
        checked={params.showTempOverlay}
        onChange={(v) => onChange({ ...params, showTempOverlay: v })}
      />
      <ToggleControl
        label="Ocean current streams"
        checked={params.showOceanCurrents}
        onChange={(v) => onChange({ ...params, showOceanCurrents: v })}
      />
    </div>
  );
}

export function WeatherCycleSim({
  params,
  running,
  speedMultiplier,
  resetSignal,
  stepSignal,
  cameraResetSignal,
  theme,
  onReadouts,
}: ControlProps & { params: WeatherParams }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ params, running, speedMultiplier, theme, onReadouts });
  propsRef.current = { params, running, speedMultiplier, theme, onReadouts };

  const clockRef = useRef(0);
  const camResetRef = useRef(0);
  useEffect(() => {
    clockRef.current = 0;
  }, [resetSignal]);
  useEffect(() => {
    clockRef.current += 0.3 * speedMultiplier;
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
      42,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      220
    );
    camera.position.set(0, 2.2, 11.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.4;
    controls.maxDistance = 24;
    controls.update();

    scene.add(createStarfield(1100, 50, 150));

    const sunLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
    sunLight.position.set(14, 6, 12);
    scene.add(sunLight);
    scene.add(new THREE.HemisphereLight(0x60a5fa, 0x0f172a, 0.52));

    const EARTH_R = 3.2;
    const { map, cloudMap } = createEarthTexture(maxAniso);

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_R, 56, 42),
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    scene.add(earthMesh);

    // Thermal overlay shell (shows conceptual temperature band shift)
    const thermalMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const thermalShell = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_R + 0.03, 40, 30),
      thermalMat
    );
    scene.add(thermalShell);

    // Rotating cloud layer
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      roughness: 0.9,
    });
    const cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_R + 0.09, 48, 36),
      cloudMat
    );
    scene.add(cloudMesh);

    // Atmospheric Fresnel glow rim
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { glowColor: { value: new THREE.Color(0x38bdf8) } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
          gl_FragColor = vec4(glowColor, clamp(intensity * 1.15, 0.0, 1.0));
        }
      `,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(EARTH_R + 0.38, 40, 32), atmoMat));

    // Ocean current glowing arcs
    const currentGroup = new THREE.Group();
    earthMesh.add(currentGroup);
    const currentDefs = [
      { lat: 0.32, start: 0.2, end: 1.8, color: 0xf97316 }, // Warm Gulf / North Atlantic drift
      { lat: -0.25, start: 2.1, end: 3.7, color: 0x22d3ee }, // Cool southern current
      { lat: 0.1, start: 3.9, end: 5.4, color: 0xfb923c }, // Equatorial warm flow
      { lat: -0.45, start: 0.4, end: 2.5, color: 0x38bdf8 }, // Antarctic circumpolar
    ];
    currentDefs.forEach((def) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const lon = def.start + (i / 24) * (def.end - def.start);
        const lat = def.lat + Math.sin((i / 24) * Math.PI) * 0.14;
        const r = EARTH_R + 0.05;
        pts.push(
          new THREE.Vector3(
            r * Math.cos(lat) * Math.cos(lon),
            r * Math.sin(lat),
            r * Math.cos(lat) * Math.sin(lon)
          )
        );
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.032, 6, false),
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.72 })
      );
      currentGroup.add(tube);
    });

    // Precipitation particle ring (rain droplets or snowflakes)
    const PRECIP_COUNT = 260;
    const pPos = new Float32Array(PRECIP_COUNT * 3);
    const pSeeds = Array.from({ length: PRECIP_COUNT }, () => ({
      lat: (Math.random() - 0.5) * 2.4,
      lon: Math.random() * Math.PI * 2,
      alt: Math.random(),
      spd: 0.6 + Math.random() * 0.9,
    }));
    const precipGeo = new THREE.BufferGeometry();
    precipGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const precipMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.09,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const precipPoints = new THREE.Points(precipGeo, precipMat);
    scene.add(precipPoints);

    // Thunderstorm flash point light
    const lightningLight = new THREE.PointLight(0xe0f2fe, 0, 10);
    lightningLight.position.set(1.8, 1.5, 3.2);
    scene.add(lightningLight);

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
    let readoutTimer = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { params: p, running: isRun, speedMultiplier: spd, theme: th, onReadouts: emit } =
        propsRef.current;

      scene.background = new THREE.Color(th === 'dark' ? 0x040814 : 0x101c33);

      if (camResetRef.current !== lastResetSeen) {
        lastResetSeen = camResetRef.current;
        camera.position.set(0, 2.2, 11.4);
        controls.target.set(0, 0, 0);
        controls.update();
      }

      if (isRun) {
        clockRef.current += rawDt * spd;
      }
      const t = clockRef.current;

      // Solar position controlled by Time of Day slider
      const sunAngle = ((p.timeOfDayHrs - 6) / 24) * Math.PI * 2;
      sunLight.position.set(Math.cos(sunAngle) * 16, 5, Math.sin(sunAngle) * 16);
      sunLight.intensity = 1.1 + (p.solarRadiationWm2 / 1650) * 1.9;

      // Earth rotation + faster cloud advection driven by wind speed
      earthMesh.rotation.y = t * 0.08;
      cloudMesh.rotation.y = t * (0.08 + p.windSpeedKmh * 0.0022);
      cloudMat.opacity = Math.min(0.94, (p.cloudDensityPct / 100) * 0.9);
      currentGroup.visible = p.showOceanCurrents;

      // Thermal overlay tinting
      if (p.showTempOverlay) {
        const tempNorm = THREE.MathUtils.clamp((p.globalTempC + 15) / 60, 0, 1);
        thermalMat.color.setHSL(0.62 - tempNorm * 0.62, 0.9, 0.52);
        thermalMat.opacity = 0.28;
      } else {
        thermalMat.opacity = 0;
      }

      // Derived conceptual weather metrics
      const lowPressureFactor = THREE.MathUtils.clamp((1018 - p.airPressureHpa) / 78, 0, 1);
      const moistureFactor = (p.humidityPct / 100) * (p.cloudDensityPct / 100);
      const precipRate = Math.max(0, (moistureFactor * 16 + lowPressureFactor * 18) * (p.solarRadiationWm2 / 1361));
      const isSnow = p.globalTempC <= 1;
      const isStorm = !isSnow && lowPressureFactor > 0.48 && p.humidityPct > 65 && p.windSpeedKmh > 65;

      // Atmosphere glow shifts subtly with temperature
      const warmGlow = THREE.MathUtils.clamp((p.globalTempC - 18) / 28, 0, 1);
      atmoMat.uniforms.glowColor.value.setRGB(
        0.22 + warmGlow * 0.62,
        0.74 - warmGlow * 0.24,
        0.97 - warmGlow * 0.55
      );

      // Update precipitation particles (rain vs crystalline snow)
      precipPoints.visible = precipRate > 1.8;
      precipMat.color.setHex(isSnow ? 0xffffff : 0x7dd3fc);
      precipMat.size = isSnow ? 0.13 : 0.085;
      precipMat.opacity = Math.min(0.85, precipRate / 20);
      const attr = precipGeo.getAttribute('position') as THREE.BufferAttribute;
      const fallSpeed = isSnow ? 0.28 : 0.72 + p.windSpeedKmh * 0.004;
      for (let i = 0; i < PRECIP_COUNT; i++) {
        const s = pSeeds[i];
        const altFrac = 1 - ((s.alt + t * fallSpeed * s.spd) % 1);
        const r = EARTH_R + 0.06 + altFrac * 0.65;
        const lon = s.lon + t * (0.06 + p.windSpeedKmh * 0.0018);
        attr.setXYZ(
          i,
          r * Math.cos(s.lat) * Math.cos(lon),
          r * Math.sin(s.lat),
          r * Math.cos(s.lat) * Math.sin(lon)
        );
      }
      attr.needsUpdate = true;

      // Intermittent convective thunderstorm flash
      if (isStorm && Math.sin(t * 9.3) * Math.cos(t * 5.7) > 0.86) {
        lightningLight.intensity = 10;
      } else {
        lightningLight.intensity *= 0.75;
      }

      controls.update();
      renderer.render(scene, camera);

      readoutTimer += rawDt;
      if (readoutTimer > 0.14) {
        readoutTimer = 0;
        let condition = 'Clear sky';
        let tone: 'emerald' | 'cyan' | 'amber' | 'rose' = 'emerald';
        if (isStorm) {
          condition = 'Thunderstorm activity';
          tone = 'rose';
        } else if (isSnow && precipRate > 2) {
          condition = 'Snowfall';
          tone = 'cyan';
        } else if (precipRate > 5.5) {
          condition = 'Heavy rainfall';
          tone = 'cyan';
        } else if (p.globalTempC >= 34 && p.humidityPct < 45) {
          condition = 'Dry heatwave';
          tone = 'amber';
        } else if (p.cloudDensityPct > 55) {
          condition = 'Overcast cloud cover';
          tone = 'cyan';
        }

        emit(
          [
            { label: 'Temperature', value: `${p.globalTempC > 0 ? '+' : ''}${p.globalTempC}`, unit: '°C', tone: p.globalTempC > 30 ? 'amber' : 'cyan' },
            { label: 'Humidity', value: String(p.humidityPct), unit: '%' },
            { label: 'Wind speed', value: String(p.windSpeedKmh), unit: 'km/h' },
            { label: 'Pressure', value: String(p.airPressureHpa), unit: 'hPa' },
            { label: 'Precipitation', value: precipRate.toFixed(1), unit: 'mm/h' },
            { label: 'Solar irradiance', value: String(p.solarRadiationWm2), unit: 'W/m²' },
          ],
          { label: condition, tone }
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
