import * as THREE from 'three';
import type { FinishSpec } from './types';

export interface DeviceMaterials {
  frame: THREE.MeshPhysicalMaterial;
  hinge: THREE.MeshPhysicalMaterial;
  backGlass: THREE.MeshPhysicalMaterial;
  backEmblem: THREE.MeshPhysicalMaterial;
  plateau: THREE.MeshPhysicalMaterial;
  bezel: THREE.MeshPhysicalMaterial;
  gasket: THREE.MeshStandardMaterial;
  lensRing: THREE.MeshPhysicalMaterial;
  lensChamfer: THREE.MeshPhysicalMaterial;
  lensBarrel: THREE.MeshStandardMaterial;
  lensGlass: THREE.MeshPhysicalMaterial;
  innerOptic: THREE.MeshPhysicalMaterial;
  flash: THREE.MeshPhysicalMaterial;
  lidarGlass: THREE.MeshPhysicalMaterial;
  antenna: THREE.MeshStandardMaterial;
  portDark: THREE.MeshStandardMaterial;
  portMetal: THREE.MeshPhysicalMaterial;
  sapphireCap: THREE.MeshPhysicalMaterial;
  /** Smoothly interpolate all finish-dependent PBR properties in place (zero flicker / zero rebuild!) */
  lerpTowardFinish: (target: FinishSpec, alpha: number) => boolean;
  dispose: () => void;
}

/**
 * Generates an ultra-fine 1024px directional CNC satin/brushed micro-sheen texture.
 * Calibrated to be silky smooth with zero visible pixelation or digital grain even under macro zoom.
 */
function createFineBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle smooth harmonic brushed bands instead of harsh white-noise pixels
  for (let y = 0; y < size; y++) {
    const wave =
      Math.sin(y * 0.41) * 2.2 +
      Math.sin(y * 1.17) * 1.5 +
      Math.sin(y * 2.73) * 0.9;
    const v = Math.round(128 + wave);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * High-resolution 512px Quad-LED Adaptive True Tone Flash Fresnel lens diffuser.
 * Features concentric stepped micro-Fresnel rings + dual-temperature warm/cool LED die glow.
 */
function createFlashTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Ceramic diffuser base
  const g = ctx.createRadialGradient(c, c, 8, c, c, c * 0.96);
  g.addColorStop(0, '#fffef7');
  g.addColorStop(0.32, '#fbf1d7');
  g.addColorStop(0.66, '#ebe0c6');
  g.addColorStop(0.90, '#d2cbbd');
  g.addColorStop(1, '#a9a59c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle dual-tone warm/cool quad-LED dies beneath the Fresnel lens
  const warm = ctx.createRadialGradient(c - 42, c - 36, 4, c - 42, c - 36, 90);
  warm.addColorStop(0, 'rgba(255, 226, 150, 0.55)');
  warm.addColorStop(1, 'rgba(255, 226, 150, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, size, size);

  const cool = ctx.createRadialGradient(c + 42, c + 36, 4, c + 42, c + 36, 90);
  cool.addColorStop(0, 'rgba(235, 246, 255, 0.45)');
  cool.addColorStop(1, 'rgba(235, 246, 255, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, size, size);

  // Precision concentric micro-Fresnel diffuser rings
  for (let r = 24; r <= c * 0.88; r += 22) {
    ctx.strokeStyle = 'rgba(155, 138, 102, 0.30)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(c, c, r + 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();

function lerpColor(matColor: THREE.Color, targetHex: string, alpha: number): boolean {
  _tmpColorA.set(targetHex);
  const diff =
    Math.abs(matColor.r - _tmpColorA.r) +
    Math.abs(matColor.g - _tmpColorA.g) +
    Math.abs(matColor.b - _tmpColorA.b);
  if (diff < 0.002) {
    matColor.copy(_tmpColorA);
    return false;
  }
  matColor.lerp(_tmpColorA, alpha);
  return true;
}

function lerpScalar(current: number, target: number, alpha: number): [number, boolean] {
  if (Math.abs(current - target) < 0.002) return [target, false];
  return [current + (target - current) * alpha, true];
}

export function createDeviceMaterials(finish: FinishSpec): DeviceMaterials {
  const brushedBump = createFineBrushedMetalTexture();
  const flashMap = createFlashTexture();

  const isMirrorPolished = finish.frameRoughness <= 0.14;

  // Grade 5 Titanium / Forged 7000-series Aluminum mid-frame
  const frame = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameColor),
    metalness: finish.frameMetalness,
    roughness: finish.frameRoughness,
    bumpMap: brushedBump,
    bumpScale: isMirrorPolished ? 0.00018 : 0.00065,
    envMapIntensity: isMirrorPolished ? 1.65 : 1.35,
    clearcoat: isMirrorPolished ? 0.55 : 0.22,
    clearcoatRoughness: isMirrorPolished ? 0.05 : 0.22,
  });

  // Precision multi-link titanium hinge spine
  const hinge = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.hingeColor ?? finish.frameColor),
    metalness: 0.97,
    roughness: Math.max(0.09, finish.frameRoughness - 0.03),
    bumpMap: brushedBump,
    bumpScale: 0.00045,
    envMapIntensity: 1.6,
    clearcoat: 0.45,
    clearcoatRoughness: 0.08,
  });

  // Satin-etched Ceramic Shield 2 rear glass — silky continuous optical frost with ZERO coarse noise grain!
  const backGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.backColor),
    metalness: finish.backMetalness,
    roughness: finish.backRoughness,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
    sheen: 0.18,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(finish.backColor).lerp(new THREE.Color('#ffffff'), 0.35),
    envMapIntensity: 1.12,
  });

  // Subtle mirror-polished rear center emblem inlay (like Apple's glossy inset on matte frosted glass)
  const backEmblem = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.backColor).lerp(new THREE.Color(finish.frameColor), 0.35),
    metalness: 0.68,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.55,
  });

  // Camera plateau (anodized aluminum unibody on Pro, polished glass on Air/16/Duo)
  const plateau = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.plateauColor),
    metalness:
      finish.frameMetalness > 0.86
        ? finish.frameMetalness * 0.94
        : finish.backMetalness * 0.8 + 0.10,
    roughness: finish.plateauRoughness,
    bumpMap: finish.frameMetalness > 0.86 ? brushedBump : undefined,
    bumpScale: 0.00045,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.32,
  });

  // Ultra-deep jet-black Ceramic Shield 2 front bezel
  const bezel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.bezelColor),
    metalness: 0.06,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 1.25,
  });

  // Precision micro-gasket perimeter lip separating metal frame & Ceramic Shield glass
  const gasket = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    metalness: 0.18,
    roughness: 0.42,
  });

  // Machined anodized camera bezel ring
  const lensRing = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameColor),
    metalness: 0.96,
    roughness: 0.13,
    envMapIntensity: 1.6,
    clearcoat: 0.55,
    clearcoatRoughness: 0.06,
  });

  // Diamond-cut bright inner specular chamfer lip around sapphire crystal
  const lensChamfer = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameColor).lerp(new THREE.Color('#ffffff'), 0.28),
    metalness: 0.99,
    roughness: 0.05,
    envMapIntensity: 1.95,
    clearcoat: 0.85,
    clearcoatRoughness: 0.02,
  });

  // Deep anti-reflective matte black stepped optical barrel
  const lensBarrel = new THREE.MeshStandardMaterial({
    color: 0x050608,
    metalness: 0.35,
    roughness: 0.58,
    envMapIntensity: 0.35,
  });

  // Multi-coated sapphire crystal curved meniscus dome (real IOR 1.77 + subtle violet-cyan AR iridescence)
  const lensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0b1630,
    metalness: 0.08,
    roughness: 0.012,
    transparent: true,
    opacity: 0.36,
    ior: 1.77,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    iridescence: 0.92,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: [180, 420],
    envMapIntensity: 2.35,
  });

  // Deep multi-coated internal optical element pupil
  const innerOptic = new THREE.MeshPhysicalMaterial({
    color: 0x071535,
    metalness: 0.88,
    roughness: 0.06,
    iridescence: 0.85,
    iridescenceIOR: 1.44,
    iridescenceThicknessRange: [220, 460],
    envMapIntensity: 2.25,
  });

  const flash = new THREE.MeshPhysicalMaterial({
    map: flashMap,
    metalness: 0.05,
    roughness: 0.18,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.3,
  });

  // LiDAR ToF Scanner dark ruby-tinted optical glass
  const lidarGlass = new THREE.MeshPhysicalMaterial({
    color: 0x110b14,
    metalness: 0.38,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.45,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.8,
  });

  const antenna = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.antennaColor),
    metalness: 0.12,
    roughness: 0.52,
  });

  const portDark = new THREE.MeshStandardMaterial({
    color: 0x0b0c0f,
    metalness: 0.25,
    roughness: 0.68,
  });

  const portMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameColor).lerp(new THREE.Color('#d2d5dc'), 0.35),
    metalness: 0.96,
    roughness: 0.15,
    envMapIntensity: 1.48,
  });

  // Flush sapphire crystal capacitive cap (Camera Control & iPhone Duo Touch ID Side Button)
  const sapphireCap = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameColor).multiplyScalar(0.78),
    metalness: 0.26,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.6,
  });

  const lerpTowardFinish = (target: FinishSpec, alpha: number): boolean => {
    let dirty = false;
    const mirror = target.frameRoughness <= 0.14;

    if (lerpColor(frame.color, target.frameColor, alpha)) dirty = true;
    [frame.metalness, dirty] = [
      ...lerpScalar(frame.metalness, target.frameMetalness, alpha),
    ].reduce<[number, boolean]>((acc, v, idx) => (idx === 0 ? [v as number, acc[1]] : [acc[0], acc[1] || (v as boolean)]), [frame.metalness, dirty]);
    const [fR, dFR] = lerpScalar(frame.roughness, target.frameRoughness, alpha);
    frame.roughness = fR;
    dirty = dirty || dFR;
    const [fCC, dFCC] = lerpScalar(frame.clearcoat, mirror ? 0.55 : 0.22, alpha);
    frame.clearcoat = fCC;
    dirty = dirty || dFCC;
    frame.bumpScale = mirror ? 0.00018 : 0.00065;
    frame.envMapIntensity = mirror ? 1.65 : 1.35;

    if (lerpColor(hinge.color, target.hingeColor ?? target.frameColor, alpha)) dirty = true;
    const [hR, dHR] = lerpScalar(hinge.roughness, Math.max(0.09, target.frameRoughness - 0.03), alpha);
    hinge.roughness = hR;
    dirty = dirty || dHR;

    if (lerpColor(backGlass.color, target.backColor, alpha)) dirty = true;
    const [bR, dBR] = lerpScalar(backGlass.roughness, target.backRoughness, alpha);
    backGlass.roughness = bR;
    dirty = dirty || dBR;
    const [bM, dBM] = lerpScalar(backGlass.metalness, target.backMetalness, alpha);
    backGlass.metalness = bM;
    dirty = dirty || dBM;

    _tmpColorB.set(target.backColor).lerp(_tmpColorA.set(target.frameColor), 0.35);
    if (lerpColor(backEmblem.color, `#${_tmpColorB.getHexString()}`, alpha)) dirty = true;

    if (lerpColor(plateau.color, target.plateauColor, alpha)) dirty = true;
    const [pR, dPR] = lerpScalar(plateau.roughness, target.plateauRoughness, alpha);
    plateau.roughness = pR;
    dirty = dirty || dPR;

    if (lerpColor(bezel.color, target.bezelColor, alpha)) dirty = true;
    if (lerpColor(lensRing.color, target.frameColor, alpha)) dirty = true;

    _tmpColorB.set(target.frameColor).lerp(_tmpColorA.set('#ffffff'), 0.28);
    if (lerpColor(lensChamfer.color, `#${_tmpColorB.getHexString()}`, alpha)) dirty = true;

    if (lerpColor(antenna.color, target.antennaColor, alpha)) dirty = true;

    _tmpColorB.set(target.frameColor).lerp(_tmpColorA.set('#d2d5dc'), 0.35);
    if (lerpColor(portMetal.color, `#${_tmpColorB.getHexString()}`, alpha)) dirty = true;

    _tmpColorB.set(target.frameColor).multiplyScalar(0.78);
    if (lerpColor(sapphireCap.color, `#${_tmpColorB.getHexString()}`, alpha)) dirty = true;

    return dirty;
  };

  return {
    frame,
    hinge,
    backGlass,
    backEmblem,
    plateau,
    bezel,
    gasket,
    lensRing,
    lensChamfer,
    lensBarrel,
    lensGlass,
    innerOptic,
    flash,
    lidarGlass,
    antenna,
    portDark,
    portMetal,
    sapphireCap,
    lerpTowardFinish,
    dispose: () => {
      brushedBump.dispose();
      flashMap.dispose();
      frame.dispose();
      hinge.dispose();
      backGlass.dispose();
      backEmblem.dispose();
      plateau.dispose();
      bezel.dispose();
      gasket.dispose();
      lensRing.dispose();
      lensChamfer.dispose();
      lensBarrel.dispose();
      lensGlass.dispose();
      innerOptic.dispose();
      flash.dispose();
      lidarGlass.dispose();
      antenna.dispose();
      portDark.dispose();
      portMetal.dispose();
      sapphireCap.dispose();
    },
  };
}
