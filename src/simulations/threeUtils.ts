import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createLabRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
  container.appendChild(renderer.domElement);
  return renderer;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

export function scheduleSoftwareSafeFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  tick: () => void,
  setTimer: (id: number, isTimeout: boolean) => void
): void {
  if (!isSoftwareGl) {
    setTimer(requestAnimationFrame(tick), false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || !gl.fenceSync) {
    setTimer(window.setTimeout(tick, 90), true);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      setTimer(window.setTimeout(poll, 6), true);
    } else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(tick, 75), true);
    }
  };
  setTimer(window.setTimeout(poll, 6), true);
}

export function createRadialGlowTexture(
  stops: Array<[number, string]>
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([offset, color]) => g.addColorStop(offset, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStarfield(count: number, minR: number, maxR: number): THREE.Points {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = minR + Math.random() * (maxR - minR);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = Math.random();
    if (tint < 0.25) tmpColor.setHex(0xbfdbfe);
    else if (tint < 0.4) tmpColor.setHex(0xfef3c7);
    else if (tint < 0.52) tmpColor.setHex(0xe9d5ff);
    else tmpColor.setHex(0xffffff);

    col[i * 3] = tmpColor.r;
    col[i * 3 + 1] = tmpColor.g;
    col[i * 3 + 2] = tmpColor.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.75,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

export function createEarthTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Ocean base gradient
  const og = ctx.createLinearGradient(0, 0, 0, h);
  og.addColorStop(0, '#0f2947');
  og.addColorStop(0.25, '#0b4a7d');
  og.addColorStop(0.5, '#0c5c94');
  og.addColorStop(0.75, '#0b4a7d');
  og.addColorStop(1, '#0f2947');
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, w, h);

  // Stylized recognizable continents (approx lon/lat blobs)
  const drawLand = (cx: number, cy: number, rx: number, ry: number, rot: number, color: string) => {
    ctx.save();
    ctx.translate(cx * w, cy * h);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const wobble = 0.82 + 0.24 * Math.sin(a * 3 + cx * 12) + 0.12 * Math.cos(a * 5 + cy * 9);
      const px = Math.cos(a) * rx * w * wobble;
      const py = Math.sin(a) * ry * h * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // North America
  drawLand(0.22, 0.3, 0.1, 0.13, -0.35, '#2d7a4f');
  drawLand(0.26, 0.42, 0.04, 0.06, -0.6, '#43894c');
  // South America
  drawLand(0.32, 0.62, 0.055, 0.14, 0.25, '#2b7843');
  // Europe
  drawLand(0.53, 0.27, 0.065, 0.07, 0.1, '#3d7d52');
  // Africa
  drawLand(0.54, 0.52, 0.075, 0.16, 0.05, '#a48a4c');
  drawLand(0.55, 0.62, 0.052, 0.09, 0.05, '#3b7c4a');
  // Asia
  drawLand(0.7, 0.3, 0.15, 0.14, 0.08, '#478255');
  drawLand(0.75, 0.44, 0.07, 0.08, -0.1, '#9c8b52');
  // Australia
  drawLand(0.84, 0.68, 0.055, 0.065, 0.1, '#a97447');
  // Polar ice caps
  ctx.fillStyle = '#e2eef8';
  ctx.fillRect(0, 0, w, h * 0.08);
  ctx.fillRect(0, h * 0.9, w, h * 0.1);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  // Procedural swirling cloud texture
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = w;
  cloudCanvas.height = h;
  const cctx = cloudCanvas.getContext('2d')!;
  cctx.clearRect(0, 0, w, h);

  for (let i = 0; i < 140; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const rx = 22 + Math.random() * 68;
    const ry = 8 + Math.random() * 20;
    const g = cctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.5, 'rgba(241,245,249,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cctx.save();
    cctx.translate(x, y);
    cctx.rotate((Math.random() - 0.5) * 0.4);
    cctx.scale(1, ry / rx);
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.arc(0, 0, rx, 0, Math.PI * 2);
    cctx.fill();
    cctx.restore();
  }
  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.anisotropy = maxAnisotropy;

  return { map, cloudMap };
}

export function createGasGiantTexture(
  bands: string[],
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const step = c.height / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * step, c.width, step + 1);
  });
  // Soft turbulent streaks
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * c.width,
      Math.random() * c.height,
      30 + Math.random() * 80,
      2 + Math.random() * 5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function disposeSceneResources(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.normalMap) std.normalMap.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        m.dispose();
      });
    }
  });
}
