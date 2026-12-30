import * as THREE from 'three';
import type { LightingPreset } from './types';

interface SoftboxPanelSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  size: [number, number];
  color: string;
  intensity: number;
  shape: 'rect' | 'strip' | 'ring' | 'flag';
}

function createSoftboxTexture(shape: SoftboxPanelSpec['shape']): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  if (shape === 'flag') {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.88)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else if (shape === 'ring') {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.58, 'rgba(255,255,255,0.94)');
    g.addColorStop(0.84, 'rgba(255,255,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else if (shape === 'strip') {
    const gx = ctx.createLinearGradient(0, 0, size, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.16, 'rgba(255,255,255,0.74)');
    gx.addColorStop(0.5, 'rgba(255,255,255,1)');
    gx.addColorStop(0.84, 'rgba(255,255,255,0.74)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gx;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'destination-in';
    const gy = ctx.createLinearGradient(0, 0, 0, size);
    gy.addColorStop(0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.12, 'rgba(255,255,255,1)');
    gy.addColorStop(0.88, 'rgba(255,255,255,1)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gy;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const pad = size * 0.08;
    ctx.fillStyle = '#ffffff';
    ctx.filter = 'blur(14px)';
    ctx.fillRect(pad, pad, size - pad * 2, size - pad * 2);
    ctx.filter = 'none';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * High-key Apple Gallery / Xcode Simulator HDR Studio Environment via PMREMGenerator.
 * Delivers razor-clean titanium bezel contrast with soft feathered overhead cycloramas
 * and disciplined dark negative-fill flags so hardware edges look crisp on light stages.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  preset: LightingPreset = 'studio'
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const configs: Record<
    LightingPreset,
    { bg: string; panels: SoftboxPanelSpec[]; floorColor: string }
  > = {
    studio: {
      bg: '#eceef2',
      panels: [
        // Pure overhead white gallery cyclorama
        { pos: [0, 9.6, 2.5], rot: [Math.PI / 2, 0, 0], size: [20, 14], color: '#ffffff', intensity: 3.1, shape: 'ring' },
        // Crisp tall left titanium specular highlight
        { pos: [-9.0, 1.4, 4.6], rot: [0, Math.PI / 2.45, 0], size: [3.2, 18], color: '#ffffff', intensity: 4.8, shape: 'strip' },
        // Deep architectural negative-fill flag for razor-sharp metallic contour definition
        { pos: [-7.8, 0.2, -1.8], rot: [0, Math.PI / 2.05, 0], size: [4.2, 16], color: '#0d0f13', intensity: 0.22, shape: 'flag' },
        // Clean neutral-warm right rim strip
        { pos: [9.2, 1.2, 4.0], rot: [0, -Math.PI / 2.45, 0], size: [3.0, 17], color: '#fffaf2', intensity: 3.8, shape: 'strip' },
        // Right negative-fill contrast band
        { pos: [8.0, 0.0, -2.2], rot: [0, -Math.PI / 2.05, 0], size: [4.0, 15], color: '#111318', intensity: 0.28, shape: 'flag' },
        // Diagonal specular kicker for titanium chamfers & hinge bevels
        { pos: [3.8, 6.4, 7.2], rot: [Math.PI / 4, -Math.PI / 5, 0], size: [1.7, 12], color: '#ffffff', intensity: 5.2, shape: 'strip' },
        // Rear upper scrim to sculpt camera plateau & Ceramic Shield backplate
        { pos: [-1.4, 3.6, -9.2], rot: [0, 0, 0], size: [15, 5.5], color: '#f7f9fc', intensity: 3.6, shape: 'rect' },
        // Bright gallery floor bounce
        { pos: [0, -7.8, 3.5], rot: [-Math.PI / 2, 0, 0], size: [22, 18], color: '#e6e8ec', intensity: 1.25, shape: 'ring' },
      ],
      floorColor: '#dadde3',
    },
    daylight: {
      bg: '#e2ecf8',
      panels: [
        { pos: [0, 9.8, 4], rot: [Math.PI / 2.3, 0, 0], size: [21, 15], color: '#fffdf7', intensity: 3.4, shape: 'ring' },
        { pos: [-9.8, 4, 2.8], rot: [0, Math.PI / 2.4, 0], size: [6.8, 15], color: '#edf6ff', intensity: 3.3, shape: 'strip' },
        { pos: [9.8, 3, 2.8], rot: [0, -Math.PI / 2.4, 0], size: [6.4, 13], color: '#fff5e4', intensity: 2.9, shape: 'strip' },
        { pos: [0, 4, -10], rot: [0, 0, 0], size: [17, 8.5], color: '#e5f0ff', intensity: 2.6, shape: 'rect' },
        { pos: [5, 6, 6], rot: [Math.PI / 4, -Math.PI / 4, 0], size: [2.0, 10], color: '#ffffff', intensity: 4.2, shape: 'strip' },
        { pos: [0, -8, 0], rot: [-Math.PI / 2, 0, 0], size: [22, 22], color: '#d8dfe6', intensity: 1.05, shape: 'ring' },
      ],
      floorColor: '#c9d2dc',
    },
    dramatic: {
      bg: '#101217',
      panels: [
        { pos: [-8.0, 3, 5.4], rot: [0, Math.PI / 2.85, 0], size: [2.4, 17], color: '#ffffff', intensity: 5.8, shape: 'strip' },
        { pos: [8.4, 2, -3.4], rot: [0, -Math.PI / 1.5, 0], size: [2.4, 14], color: '#cfe4ff', intensity: 4.2, shape: 'strip' },
        { pos: [0, 8.6, -1.5], rot: [Math.PI / 2, 0, 0], size: [9.5, 3.4], color: '#fff2e0', intensity: 3.5, shape: 'rect' },
        { pos: [3.8, 5.4, 6.4], rot: [Math.PI / 4, -Math.PI / 5, 0], size: [1.3, 9.5], color: '#ffffff', intensity: 5.0, shape: 'strip' },
        { pos: [2, -6.5, 6], rot: [-Math.PI / 2.5, 0, 0], size: [10, 8], color: '#242836', intensity: 0.72, shape: 'ring' },
      ],
      floorColor: '#090a0e',
    },
    dark: {
      bg: '#090a0e',
      panels: [
        { pos: [-8.8, 2, 4.6], rot: [0, Math.PI / 2.65, 0], size: [2.8, 16], color: '#f0f5ff', intensity: 5.2, shape: 'strip' },
        { pos: [8.8, 1.2, 3.4], rot: [0, -Math.PI / 2.55, 0], size: [2.4, 15], color: '#fff0dc', intensity: 3.9, shape: 'strip' },
        { pos: [0, 8.4, 2], rot: [Math.PI / 2, 0, 0], size: [12, 4.8], color: '#ffffff', intensity: 3.6, shape: 'rect' },
        { pos: [0, 2.2, -9], rot: [0, 0, 0], size: [11, 4.4], color: '#dce7ff', intensity: 3.2, shape: 'rect' },
        { pos: [0, -7, 0], rot: [-Math.PI / 2, 0, 0], size: [18, 18], color: '#171922', intensity: 0.60, shape: 'ring' },
      ],
      floorColor: '#08090c',
    },
  };

  const cfg = configs[preset];
  envScene.background = new THREE.Color(cfg.bg);

  const shapeTextures: Partial<Record<SoftboxPanelSpec['shape'], THREE.CanvasTexture>> = {};
  const getTex = (shape: SoftboxPanelSpec['shape']) => {
    if (!shapeTextures[shape]) shapeTextures[shape] = createSoftboxTexture(shape);
    return shapeTextures[shape]!;
  };

  for (const p of cfg.panels) {
    const geo = new THREE.PlaneGeometry(p.size[0], p.size[1]);
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      alphaMap: getTex(p.shape),
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    envScene.add(mesh);
  }

  const darkBandGeo = new THREE.PlaneGeometry(36, 36);
  const darkBandMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.floorColor),
    side: THREE.DoubleSide,
  });
  const floorBand = new THREE.Mesh(darkBandGeo, darkBandMat);
  floorBand.position.set(0, -10.5, 0);
  floorBand.rotation.set(-Math.PI / 2, 0, 0);
  envScene.add(floorBand);

  const envRT = pmrem.fromScene(envScene, 0.014);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
  Object.values(shapeTextures).forEach((t) => t?.dispose());
  pmrem.dispose();

  return envRT.texture;
}
