import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  CameraPreset,
  CameraState,
  DeviceId,
  DeviceSpec,
  DuoPose,
  DynamicIslandMode,
  FinishSpec,
  HardwareButtonId,
  LightingPreset,
  LiveActivityType,
  MediaSource,
  PerfStats,
  PhoneEngineHandle,
  PhoneEngineOptions,
  PowerState,
  ScreenFit,
  ScreenPreviewMode,
  ScreenProjectionState,
} from './types';
import {
  computeAspectFitDistance,
  getDeviceSpec,
  getDuoPoseSpec,
  getFinishSpec,
} from './specs';
import { createStudioEnvironment } from './environment';
import { createDeviceMaterials, type DeviceMaterials } from './materials';
import { renderSampleScreenCanvas } from './sampleScreens';
import { buildBarPhone, type BuiltDevice } from './buildBarPhone';
import { buildFoldablePhone } from './buildFoldablePhone';
import { ScreenHudCompositor } from './screenCompositor';
import { computeMatrix3dFromQuad } from './homography';
import { createStudioStage } from './studioStage';

interface SphericalCameraTransition {
  startSph: THREE.Spherical;
  endSph: THREE.Spherical;
  deltaTheta: number;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface FoldChoreography {
  direction: 'closing' | 'opening';
  elapsed: number;
  duration: number;
  startFold: number;
  endFold: number;
  startQuat: THREE.Quaternion;
  endQuat: THREE.Quaternion;
  startOffsetY: number;
  endOffsetY: number;
  startSph: THREE.Spherical;
  endSph: THREE.Spherical;
  deltaTheta: number;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  latchSoundPlayed: boolean;
}

function easeInOutQuint(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function shortestAngleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

class SpringValue {
  value: number;
  velocity = 0;
  target: number;

  constructor(initial: number) {
    this.value = initial;
    this.target = initial;
  }

  snap(v: number) {
    this.value = v;
    this.target = v;
    this.velocity = 0;
  }

  step(dt: number, stiffness = 270, damping = 24): boolean {
    const force = (this.target - this.value) * stiffness;
    const accel = force - this.velocity * damping;
    this.velocity += accel * dt;
    this.value += this.velocity * dt;
    if (Math.abs(this.target - this.value) < 0.0008 && Math.abs(this.velocity) < 0.0008) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

function createPlaceholderTexture(hex = '#0b0c10'): THREE.DataTexture {
  const c = new THREE.Color(hex);
  const data = new Uint8Array([
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
    255,
  ]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCoverFitCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  targetW: number,
  targetH: number,
  fit: ScreenFit
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, targetW, targetH);

  const sw =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth || source.width;
  const sh =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight || source.height;
  if (!sw || !sh) return canvas;

  const srcAspect = sw / sh;
  const dstAspect = targetW / targetH;
  let dw = targetW;
  let dh = targetH;
  let dx = 0;
  let dy = 0;

  if (fit === 'cover') {
    if (srcAspect > dstAspect) {
      dw = targetH * srcAspect;
      dx = (targetW - dw) / 2;
    } else {
      dh = targetW / srcAspect;
      dy = (targetH - dh) / 2;
    }
  } else {
    if (srcAspect > dstAspect) {
      dh = targetW / srcAspect;
      dy = (targetH - dh) / 2;
    } else {
      dw = targetH * srcAspect;
      dx = (targetW - dw) / 2;
    }
  }

  ctx.drawImage(source, dx, dy, dw, dh);
  return canvas;
}

function renderUrlFoldedFallbackCanvas(targetW: number, targetH: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = targetW;
  c.height = targetH;
  const ctx = c.getContext('2d')!;
  // Keep bezel border OLED-black so zero edge bleed occurs beneath the flat live iframe
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, targetW, targetH);

  const cx = targetW / 2;
  const cy = targetH / 2;
  const cardW = Math.min(targetW * 0.56, 860);
  const cardH = Math.min(targetH * 0.24, 280);
  const r = 36;
  const x = cx - cardW / 2;
  const y = cy - cardH / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + cardW, y, x + cardW, y + cardH, r);
  ctx.arcTo(x + cardW, y + cardH, x, y + cardH, r);
  ctx.arcTo(x, y + cardH, x, y, r);
  ctx.arcTo(x, y, x + cardW, y, r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const titleSize = Math.max(20, Math.round(targetH * 0.024));
  const subSize = Math.max(15, Math.round(targetH * 0.017));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = `600 ${titleSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
  ctx.fillText('Live URL paused while folded', cx, cy - subSize * 1.1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
  ctx.fillText('Unfold to 180° or close to 0° for live iframe preview', cx, cy + titleSize * 0.9);
  ctx.restore();
  return c;
}

/**
 * Samples the top 8% strip of a canvas to auto-detect whether iOS status bar text
 * should be dark (light top background) or white (dark top background).
 */
function detectTopStripIsLight(canvas: HTMLCanvasElement): boolean {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const sampleH = Math.max(4, Math.round(canvas.height * 0.07));
    const data = ctx.getImageData(0, 0, canvas.width, sampleH).data;
    let lumaSum = 0;
    let count = 0;
    const step = Math.max(4, Math.floor(data.length / 4 / 600)) * 4;
    for (let i = 0; i < data.length; i += step) {
      lumaSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      count++;
    }
    return count > 0 && lumaSum / count > 165;
  } catch {
    return false;
  }
}

function createGalleryShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const outer = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.49
  );
  outer.addColorStop(0, 'rgba(0, 0, 0, 0.14)');
  outer.addColorStop(0.36, 'rgba(0, 0, 0, 0.075)');
  outer.addColorStop(0.70, 'rgba(0, 0, 0, 0.022)');
  outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, size, size);

  const core = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.01,
    size / 2,
    size / 2,
    size * 0.18
  );
  core.addColorStop(0, 'rgba(0, 0, 0, 0.11)');
  core.addColorStop(0.6, 'rgba(0, 0, 0, 0.035)');
  core.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function playTactileClick(pitch = 920, duration = 0.016, gainLevel = 0.038) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.34, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close().catch(() => {}), 90);
  } catch {
    // Ignore autoplay restriction
  }
}

/**
 * Smooth, continuous wrist-follow yaw as user scrubs the iPhone Duo fold slider:
 * - 180° (flat open): 0 rad
 * - 180°..105°: gentle showcase turn (~0.16 rad) keeping inner screen centered
 * - 105°..0°: smoothly rotates to +90° (PI/2) so the outer cover display turns into view
 *   early enough to watch the frosted main-left-half clarify into the outer cover display
 */
function computeWristFollowYaw(foldDeg: number): number {
  const clamped = Math.max(0, Math.min(180, foldDeg));
  if (clamped <= 105) {
    const u = easeInOutCubic(1 - clamped / 105);
    return 0.16 + u * (Math.PI / 2 - 0.16);
  }
  const u = (180 - clamped) / 75;
  return easeInOutCubic(u) * 0.16;
}

export function createPhoneEngine(
  container: HTMLElement,
  initialOptions: PhoneEngineOptions = {}
): PhoneEngineHandle {
  const options: Required<
    Omit<
      PhoneEngineOptions,
      | 'onStats'
      | 'onScreenProject'
      | 'onInteraction'
      | 'onOrbitStateChange'
      | 'onReady'
      | 'coverSource'
      | 'background'
      | 'finish'
      | 'foldAngle'
      | 'pose'
    >
  > &
    Pick<
      PhoneEngineOptions,
      | 'onStats'
      | 'onScreenProject'
      | 'onInteraction'
      | 'onOrbitStateChange'
      | 'onReady'
      | 'coverSource'
      | 'background'
      | 'finish'
      | 'foldAngle'
      | 'pose'
    > = {
    model: initialOptions.model ?? 'iphone-duo',
    finish: initialOptions.finish,
    source: initialOptions.source ?? { type: 'sample', id: 'home' },
    coverSource: initialOptions.coverSource,
    screenFit: initialOptions.screenFit ?? 'cover',
    lighting: initialOptions.lighting ?? 'studio',
    cameraPreset: initialOptions.cameraPreset ?? 'hero',
    pose: initialOptions.pose ?? 'book',
    foldAngle: initialOptions.foldAngle,
    powerState: initialOptions.powerState ?? 'on',
    previewMode: initialOptions.previewMode ?? 'app',
    statusBarStyle: initialOptions.statusBarStyle ?? 'auto',
    layoutDirection: initialOptions.layoutDirection ?? 'ltr',
    locale: initialOptions.locale ?? 'zh-CN',
    appTitle: initialOptions.appTitle ?? '',
    duoBarEdge: initialOptions.duoBarEdge ?? 'trailing',
    volume: initialOptions.volume ?? 0.62,
    silentMode: initialOptions.silentMode ?? false,
    dynamicIsland: initialOptions.dynamicIsland ?? 'idle',
    liveActivity: initialOptions.liveActivity ?? 'music',
    auditOverlay: initialOptions.auditOverlay ?? {},
    showCutout: initialOptions.showCutout ?? true,
    foldBlurEnabled: initialOptions.foldBlurEnabled ?? true,
    reflection: initialOptions.reflection ?? 0.42,
    brightness: initialOptions.brightness ?? 1.0,
    autoRotate: initialOptions.autoRotate ?? false,
    handTilt: initialOptions.handTilt ?? false,
    interactive: initialOptions.interactive ?? true,
    hardwareInteractive: initialOptions.hardwareInteractive ?? true,
    soundFeedback: initialOptions.soundFeedback ?? true,
    background: initialOptions.background === undefined ? null : initialOptions.background,
    showShadow: initialOptions.showShadow ?? true,
    showStage: initialOptions.showStage ?? true,
    stageOffsetX: initialOptions.stageOffsetX ?? 0,
    onStats: initialOptions.onStats,
    onScreenProject: initialOptions.onScreenProject,
    onInteraction: initialOptions.onInteraction,
    onOrbitStateChange: initialOptions.onOrbitStateChange,
    onReady: initialOptions.onReady,
  };

  let spec: DeviceSpec = getDeviceSpec(options.model);
  const initialSourceIsUrl = options.source.type === 'url';
  let activePose: DuoPose =
    options.pose ??
    (spec.isFoldable && initialSourceIsUrl && initialOptions.foldAngle === undefined
      ? 'flat-landscape'
      : 'book');
  let currentFold =
    options.foldAngle ?? (spec.isFoldable ? getDuoPoseSpec(activePose).foldAngle : 180);
  let targetFold = currentFold;
  let currentFoldBlur = 0;

  let powerState: PowerState = options.powerState;
  let powerTransition = 0;
  let currentPowerLevel = powerState === 'off' ? 0 : 1;
  let currentDimAmount = powerState === 'locked' ? 0.16 : 0;
  let currentLockBlur = powerState === 'locked' ? 0.12 : 0;
  let shutterFlash = 0;

  // Auto-detected status bar text polarity (true = dark text on light top bar)
  let mainAutoDarkStatus = false;
  let coverAutoDarkStatus = false;

  // Preview Mode Springs (App Switcher & Soft Keyboard)
  let previewMode: ScreenPreviewMode = options.previewMode;
  const switcherSpring = new SpringValue(previewMode === 'switcher' ? 1 : 0);
  const keyboardSpring = new SpringValue(previewMode === 'keyboard' ? 1 : 0);

  let volume = Math.max(0, Math.min(1, options.volume));
  let silentMode = options.silentMode;
  let volumeHudTimer = 0;
  let volumeHudAlpha = 0;
  let volumeHudSlim = 0;
  let volumePressBurst = 0;
  let volumeOverscroll = 0;
  let silentToastTimer = 0;
  let silentToastAlpha = 0;

  let targetFinishSpec: FinishSpec | null = null;
  const entranceScale = new SpringValue(1.0);
  const entranceOffsetY = new SpringValue(0.0);
  const viewOffsetXSpring = new SpringValue(options.stageOffsetX ?? 0);

  let tiltTargetX = 0;
  let tiltTargetY = 0;
  let tiltCurrentX = 0;
  let tiltCurrentY = 0;
  let isOrbitDragging = false;

  // Dynamic Island spring physics
  const islandWidth = new SpringValue(1.0);
  const islandHeight = new SpringValue(1.0);
  const islandRadius = new SpringValue(0.5);
  const islandExpand = new SpringValue(0.0);
  const islandMinimal = new SpringValue(0.0);

  const syncIslandTargets = () => {
    const mode: DynamicIslandMode = options.dynamicIsland;
    const isCompact18 = spec.cutout === 'island-compact';
    if (silentToastTimer > 0) {
      islandWidth.target = isCompact18 ? 2.1 : 1.56;
      islandHeight.target = 1.04;
      islandRadius.target = 0.5;
      islandExpand.target = 0;
      islandMinimal.target = 0;
      return;
    }
    if (mode === 'expanded') {
      islandWidth.target = isCompact18 ? 4.05 : 2.74;
      islandHeight.target = isCompact18 ? 3.25 : 2.86;
      islandRadius.target = 0.72;
      islandExpand.target = 1.0;
      islandMinimal.target = 0;
    } else if (mode === 'compact') {
      islandWidth.target = isCompact18 ? 2.35 : 1.66;
      islandHeight.target = 1.03;
      islandRadius.target = 0.5;
      islandExpand.target = 0;
      islandMinimal.target = 0;
    } else if (mode === 'minimal') {
      islandWidth.target = isCompact18 ? 1.82 : 1.32;
      islandHeight.target = 1.02;
      islandRadius.target = 0.5;
      islandExpand.target = 0;
      islandMinimal.target = 1.0;
    } else {
      islandWidth.target = 1.0;
      islandHeight.target = 1.0;
      islandRadius.target = 0.5;
      islandExpand.target = 0;
      islandMinimal.target = 0;
    }
  };
  syncIslandTargets();

  const currentPoseQuat = new THREE.Quaternion();
  const targetPoseQuat = new THREE.Quaternion();
  let currentPoseOffsetY = 0;
  let targetPoseOffsetY = 0;
  let activeChoreo: FoldChoreography | null = null;
  let manualScrubWristFollow = false;

  const setPoseQuaternionTarget = (pose: DuoPose, instant = false) => {
    const pSpec = getDuoPoseSpec(pose);
    const euler = new THREE.Euler(
      pSpec.rigRotation[0],
      pSpec.rigRotation[1],
      pSpec.rigRotation[2],
      'XYZ'
    );
    targetPoseQuat.setFromEuler(euler);
    targetPoseOffsetY = pSpec.rigOffsetY;
    if (instant) {
      currentPoseQuat.copy(targetPoseQuat);
      currentPoseOffsetY = targetPoseOffsetY;
    }
  };

  if (spec.isFoldable) {
    setPoseQuaternionTarget(activePose, true);
  }

  let activeVideoEl: HTMLVideoElement | null = null;
  let activeCoverVideoEl: HTMLVideoElement | null = null;
  let disposed = false;
  let needsRender = true;
  let hudDirty = true;

  // --- High-DPI Native Retina Renderer ---
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.outline = 'none';
  container.appendChild(renderer.domElement);

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);

  const scene = new THREE.Scene();
  if (options.background) {
    scene.background = new THREE.Color(options.background);
  }

  const width0 = Math.max(container.clientWidth, 1);
  const height0 = Math.max(container.clientHeight, 1);
  const camera = new THREE.PerspectiveCamera(26, width0 / height0, 0.1, 100);
  camera.position.set(0.58, 1.72, 10.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.068;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 22.0;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.minPolarAngle = Math.PI * 0.08;
  controls.enabled = options.interactive;

  let cameraTransition: SphericalCameraTransition | null = null;
  controls.addEventListener('start', () => {
    isOrbitDragging = true;
    cameraTransition = null;
    activeChoreo = null;
    tiltTargetX = 0;
    tiltTargetY = 0;
    options.onOrbitStateChange?.(true);
    needsRender = true;
  });
  controls.addEventListener('end', () => {
    isOrbitDragging = false;
    options.onOrbitStateChange?.(false);
  });
  controls.addEventListener('change', () => {
    needsRender = true;
  });

  // --- Studio Lighting Rig ---
  let envTexture = createStudioEnvironment(renderer, options.lighting);
  scene.environment = envTexture;

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8dce4, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffdf9, 1.24);
  keyLight.position.set(4.5, 6.5, 5.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xeef4ff, 0.96);
  rimLight.position.set(-5, 3, -4.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.46);
  fillLight.position.set(-3, -2, 5);
  scene.add(fillLight);

  // --- 3D Cinema Soundstage Spatial Reference (Floor Dots + Cyclorama Dome) ---
  const studioStage = createStudioStage(
    options.lighting === 'dark' || options.lighting === 'dramatic'
  );
  studioStage.setVisible(options.showStage);
  scene.add(studioStage.group);

  const applyLightPreset = (preset: LightingPreset) => {
    envTexture.dispose();
    envTexture = createStudioEnvironment(renderer, preset);
    scene.environment = envTexture;
    studioStage.setTheme(preset === 'dark' || preset === 'dramatic');

    if (preset === 'studio') {
      renderer.toneMappingExposure = 1.05;
      hemiLight.intensity = 0.72;
      keyLight.intensity = 1.24;
      rimLight.intensity = 0.96;
      fillLight.intensity = 0.46;
    } else if (preset === 'daylight') {
      renderer.toneMappingExposure = 1.10;
      hemiLight.intensity = 0.92;
      keyLight.intensity = 1.36;
      rimLight.intensity = 0.74;
      fillLight.intensity = 0.56;
    } else if (preset === 'dramatic') {
      renderer.toneMappingExposure = 0.98;
      hemiLight.intensity = 0.24;
      keyLight.intensity = 1.72;
      rimLight.intensity = 1.48;
      fillLight.intensity = 0.18;
    } else {
      renderer.toneMappingExposure = 0.99;
      hemiLight.intensity = 0.28;
      keyLight.intensity = 1.28;
      rimLight.intensity = 1.28;
      fillLight.intensity = 0.24;
    }
    needsRender = true;
  };
  applyLightPreset(options.lighting);

  // --- Soft Gallery Contact Shadow ---
  const shadowTex = createGalleryShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(4.4, 2.3);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -1.78;
  shadowMesh.visible = options.showShadow;
  scene.add(shadowMesh);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  let mainTexture: THREE.Texture = createPlaceholderTexture('#0b0c10');
  let coverTexture: THREE.Texture = createPlaceholderTexture('#0b0c10');
  let switcherMainTexture: THREE.Texture | null = null;
  let switcherCoverTexture: THREE.Texture | null = null;
  let switcherMainKey = '';
  let switcherCoverKey = '';
  const mainHudCompositor = new ScreenHudCompositor(1280, 1280, maxAnisotropy);
  const coverHudCompositor = new ScreenHudCompositor(960, 1396, maxAnisotropy);

  let deviceMaterials: DeviceMaterials | null = null;
  let builtDevice: BuiltDevice | null = null;
  let cachedButtonMeshes: THREE.Object3D[] = [];
  let cachedRect: DOMRect | null = null;

  const disposeSwitcherTextures = () => {
    if (switcherMainTexture) {
      switcherMainTexture.dispose();
      switcherMainTexture = null;
      switcherMainKey = '';
    }
    if (switcherCoverTexture) {
      switcherCoverTexture.dispose();
      switcherCoverTexture = null;
      switcherCoverKey = '';
    }
  };

  /**
   * Keeps the App Switcher foreground card realistic: in real iOS, the Home Screen is never
   * a card inside App Switcher. When the current source is the built-in Home Screen, we keep
   * the Home Screen as the blurred backdrop and display a built-in app preview ('showcase')
   * as the foreground multitasking card.
   */
  const syncSwitcherCardTextures = () => {
    if (!builtDevice) return;
    const isMainHome = options.source.type === 'sample' && options.source.id === 'home';
    const effectiveCoverSource = options.coverSource ?? options.source;
    const isCoverHome =
      spec.isFoldable &&
      effectiveCoverSource.type === 'sample' &&
      effectiveCoverSource.id === 'home';

    if (isMainHome) {
      const key = `${spec.id}|${activePose}|${options.layoutDirection}|${options.duoBarEdge}|main`;
      if (key !== switcherMainKey || !switcherMainTexture) {
        switcherMainTexture?.dispose();
        const c = renderSampleScreenCanvas('showcase', spec, {
          isCover: false,
          pose: activePose,
          layoutDirection: options.layoutDirection,
          duoBarEdge: options.duoBarEdge,
        });
        switcherMainTexture = new THREE.CanvasTexture(c);
        configureSharpTexture(switcherMainTexture, false);
        switcherMainKey = key;
      }
      builtDevice.screenMaterial.uniforms.uSwitcherCardMap.value = switcherMainTexture;
    } else {
      builtDevice.screenMaterial.uniforms.uSwitcherCardMap.value = mainTexture;
    }

    if (builtDevice.coverScreenMaterial) {
      if (isCoverHome) {
        const key = `${spec.id}|${activePose}|${options.layoutDirection}|${options.duoBarEdge}|cover`;
        if (key !== switcherCoverKey || !switcherCoverTexture) {
          switcherCoverTexture?.dispose();
          const c = renderSampleScreenCanvas('showcase', spec, {
            isCover: true,
            pose: activePose,
            layoutDirection: options.layoutDirection,
            duoBarEdge: options.duoBarEdge,
          });
          switcherCoverTexture = new THREE.CanvasTexture(c);
          configureSharpTexture(switcherCoverTexture, false);
          switcherCoverKey = key;
        }
        builtDevice.coverScreenMaterial.uniforms.uSwitcherCardMap.value = switcherCoverTexture;
      } else {
        builtDevice.coverScreenMaterial.uniforms.uSwitcherCardMap.value = coverTexture;
      }
    }
  };

  const disposeMainTexture = () => {
    if (activeVideoEl) {
      activeVideoEl.pause();
      activeVideoEl.src = '';
      activeVideoEl.load();
      activeVideoEl = null;
    }
    mainTexture.dispose();
  };

  const disposeCoverTexture = () => {
    if (activeCoverVideoEl) {
      activeCoverVideoEl.pause();
      activeCoverVideoEl.src = '';
      activeCoverVideoEl.load();
      activeCoverVideoEl = null;
    }
    coverTexture.dispose();
  };

  const syncHudCanvasDimensions = (targetSpec: DeviceSpec) => {
    const scaleM = Math.min(1, 1800 / Math.max(targetSpec.screenPxWidth, targetSpec.screenPxHeight));
    const resizedMain = mainHudCompositor.resize(
      Math.max(512, Math.round(targetSpec.screenPxWidth * scaleM)),
      Math.max(512, Math.round(targetSpec.screenPxHeight * scaleM))
    );
    mainHudCompositor.setAnisotropy(maxAnisotropy);
    if (resizedMain && builtDevice) {
      builtDevice.screenMaterial.uniforms.uHudMap.value = mainHudCompositor.texture;
    }
    if (targetSpec.isFoldable && targetSpec.coverScreenPxWidth && targetSpec.coverScreenPxHeight) {
      const scaleC = Math.min(
        1,
        1600 / Math.max(targetSpec.coverScreenPxWidth, targetSpec.coverScreenPxHeight)
      );
      const resizedCover = coverHudCompositor.resize(
        Math.max(512, Math.round(targetSpec.coverScreenPxWidth * scaleC)),
        Math.max(512, Math.round(targetSpec.coverScreenPxHeight * scaleC))
      );
      coverHudCompositor.setAnisotropy(maxAnisotropy);
      if (resizedCover && builtDevice?.coverScreenMaterial) {
        builtDevice.coverScreenMaterial.uniforms.uHudMap.value = coverHudCompositor.texture;
      }
    }
    hudDirty = true;
  };

  const configureSharpTexture = (tex: THREE.Texture, isVideo = false) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    if (!isVideo) {
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAnisotropy;
    } else {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
    }
    tex.needsUpdate = true;
  };

  const loadTextureForSource = (src: MediaSource, targetSpec: DeviceSpec, isCover: boolean) => {
    const pxW =
      isCover && targetSpec.coverScreenPxWidth
        ? targetSpec.coverScreenPxWidth
        : targetSpec.screenPxWidth;
    const pxH =
      isCover && targetSpec.coverScreenPxHeight
        ? targetSpec.coverScreenPxHeight
        : targetSpec.screenPxHeight;
    const maxDim = 2200;
    const scale = Math.min(1, maxDim / Math.max(pxW, pxH));
    const canvasW = Math.max(512, Math.round(pxW * scale));
    const canvasH = Math.max(512, Math.round(pxH * scale));

    const assign = (tex: THREE.Texture, isVideo = false, isLightTop = false) => {
      configureSharpTexture(tex, isVideo);
      if (isCover) {
        disposeCoverTexture();
        coverTexture = tex;
        coverAutoDarkStatus = isLightTop;
        if (builtDevice?.coverScreenMaterial) {
          builtDevice.coverScreenMaterial.uniforms.uContentMap.value = tex;
        }
      } else {
        disposeMainTexture();
        mainTexture = tex;
        mainAutoDarkStatus = isLightTop;
        if (builtDevice) {
          builtDevice.screenMaterial.uniforms.uContentMap.value = tex;
          if (builtDevice.coverScreenMaterial) {
            builtDevice.coverScreenMaterial.uniforms.uMainContentMap.value = tex;
          }
        }
      }
      syncSwitcherCardTextures();
      hudDirty = true;
      needsRender = true;
    };

    if (src.type === 'sample') {
      const c = renderSampleScreenCanvas(src.id, targetSpec, {
        isCover,
        pose: activePose,
        layoutDirection: options.layoutDirection,
        duoBarEdge: options.duoBarEdge,
      });
      assign(new THREE.CanvasTexture(c), false, src.id === 'settings');
    } else if (src.type === 'color') {
      const col = new THREE.Color(src.value);
      const isLight = col.r * 0.299 + col.g * 0.587 + col.b * 0.114 > 0.65;
      assign(createPlaceholderTexture(src.value), false, isLight);
    } else if (src.type === 'url') {
      // On foldable inner displays, render a subtle paused hint (covered seamlessly by iframe when flat 180°).
      // On bar phones & outer cover displays, keep pure OLED bezel-matched black so zero edge bleed occurs.
      if (targetSpec.isFoldable && !isCover) {
        const c = renderUrlFoldedFallbackCanvas(canvasW, canvasH);
        assign(new THREE.CanvasTexture(c), false, false);
      } else {
        const c = document.createElement('canvas');
        c.width = canvasW;
        c.height = canvasH;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#050507';
        ctx.fillRect(0, 0, canvasW, canvasH);
        assign(new THREE.CanvasTexture(c), false, false);
      }
    } else if (src.type === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed) return;
        const c = createCoverFitCanvas(img, canvasW, canvasH, options.screenFit);
        const isLightTop = detectTopStripIsLight(c);
        assign(new THREE.CanvasTexture(c), false, isLightTop);
      };
      img.onerror = () => {
        if (disposed) return;
        const c = renderSampleScreenCanvas('home', targetSpec, {
          isCover,
          pose: activePose,
          layoutDirection: options.layoutDirection,
          duoBarEdge: options.duoBarEdge,
        });
        assign(new THREE.CanvasTexture(c), false, false);
      };
      img.src = src.url;
    } else if (src.type === 'video') {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = src.url;
      video.loop = src.loop ?? true;
      video.muted = src.muted ?? true;
      video.volume = volume;
      video.playsInline = true;
      video.autoplay = true;
      video.play().catch(() => {});

      const tex = new THREE.VideoTexture(video);
      assign(tex, true, false);
      if (isCover) activeCoverVideoEl = video;
      else activeVideoEl = video;
    }
  };

  const applyVisualTweaks = () => {
    if (!builtDevice) return;
    const reflOpacity = Math.max(0, Math.min(0.24, options.reflection * 0.14));
    builtDevice.screenGlassMaterial.opacity = spec.isFoldable ? reflOpacity * 0.65 : reflOpacity;
    builtDevice.screenMaterial.uniforms.uBrightness.value = options.brightness;
    builtDevice.screenMaterial.uniforms.uReflection.value = options.reflection;
    builtDevice.screenMaterial.uniforms.uRtl.value = options.layoutDirection === 'rtl' ? 1.0 : 0.0;

    if (builtDevice.coverGlassMaterial) {
      builtDevice.coverGlassMaterial.opacity = reflOpacity * 0.95;
    }
    if (builtDevice.coverScreenMaterial) {
      builtDevice.coverScreenMaterial.uniforms.uBrightness.value = options.brightness;
      builtDevice.coverScreenMaterial.uniforms.uReflection.value = options.reflection;
      builtDevice.coverScreenMaterial.uniforms.uRtl.value =
        options.layoutDirection === 'rtl' ? 1.0 : 0.0;
    }
    if (builtDevice.coverCutoutMesh) {
      builtDevice.coverCutoutMesh.visible = options.showCutout;
    }
    hudDirty = true;
    needsRender = true;
  };

  let lastHiddenReason: ScreenProjectionState['hiddenReason'] | null = null;
  let lastEmitWasHidden = false;
  let lastFloorY = Number.NaN;

  const setFloorYIfChanged = (y: number) => {
    if (Math.abs(y - lastFloorY) > 0.0005) {
      lastFloorY = y;
      studioStage.setFloorY(y);
    }
  };

  const updateShadowForState = () => {
    if (!spec.isFoldable) {
      shadowMesh.position.y = -(spec.height / 2) - 0.30;
      shadowMesh.scale.set(0.64, 0.80, 1);
      setFloorYIfChanged(shadowMesh.position.y - 0.015);
      return;
    }
    const foldT = 1 - currentFold / 180;
    if (activePose === 'tent') {
      shadowMesh.position.y = -1.24;
      shadowMesh.scale.set(0.92, 0.96, 1);
    } else if (activePose === 'tabletop') {
      shadowMesh.position.y = -1.04;
      shadowMesh.scale.set(1.06, 1.08, 1);
    } else if (activePose === 'flat-portrait') {
      shadowMesh.position.y = -1.94;
      shadowMesh.scale.set(0.80, 0.80, 1);
    } else {
      shadowMesh.position.y = -(spec.height / 2) - 0.30;
      const sx = 1.12 * (1 - foldT) + 0.58 * foldT;
      const sy = 0.86 * (1 - foldT) + 0.74 * foldT;
      shadowMesh.scale.set(sx, sy, 1);
    }
    setFloorYIfChanged(shadowMesh.position.y - 0.015);
  };

  const rebuildDevice = (newModel: DeviceId, preserveFold = false, animateEntrance = false) => {
    spec = getDeviceSpec(newModel);
    const finish = getFinishSpec(spec, options.finish);
    targetFinishSpec = null;
    activeChoreo = null;
    manualScrubWristFollow = false;
    syncHudCanvasDimensions(spec);
    syncIslandTargets();

    if (builtDevice) {
      stageGroup.remove(builtDevice.root);
      builtDevice.dispose();
      builtDevice = null;
    }
    if (deviceMaterials) {
      deviceMaterials.dispose();
      deviceMaterials = null;
    }

    deviceMaterials = createDeviceMaterials(finish);

    if (!preserveFold) {
      if (spec.isFoldable) {
        currentFold = options.foldAngle ?? getDuoPoseSpec(activePose).foldAngle;
        targetFold = currentFold;
        setPoseQuaternionTarget(activePose, true);
      } else {
        currentFold = 180;
        targetFold = 180;
        currentPoseQuat.identity();
        targetPoseQuat.identity();
        currentPoseOffsetY = 0;
        targetPoseOffsetY = 0;
      }
    }

    if (spec.isFoldable) {
      builtDevice = buildFoldablePhone(
        spec,
        finish,
        deviceMaterials,
        mainTexture,
        coverTexture,
        mainHudCompositor.texture,
        coverHudCompositor.texture
      );
      builtDevice.setFoldAngle?.(currentFold);
      builtDevice.poseRig.quaternion.copy(currentPoseQuat);
      builtDevice.poseRig.position.y = currentPoseOffsetY;
    } else {
      builtDevice = buildBarPhone(
        spec,
        finish,
        deviceMaterials,
        mainTexture,
        mainHudCompositor.texture
      );
    }

    stageGroup.add(builtDevice.root);
    cachedButtonMeshes = builtDevice.buttons.map((b) => b.mesh);
    updateShadowForState();

    if (animateEntrance) {
      entranceScale.snap(0.95);
      entranceScale.target = 1.0;
      entranceOffsetY.snap(-0.06);
      entranceOffsetY.target = 0.0;
    } else {
      entranceScale.snap(1.0);
      entranceOffsetY.snap(0.0);
    }

    loadTextureForSource(options.source, spec, false);
    if (spec.isFoldable) {
      loadTextureForSource(options.coverSource ?? options.source, spec, true);
    }
    applyVisualTweaks();
    hudDirty = true;
    needsRender = true;
  };

  const getSubjectWidth = (targetSpec: DeviceSpec, pose: DuoPose, foldDeg: number): number => {
    if (!targetSpec.isFoldable) return targetSpec.width * 1.15;
    if (pose === 'closed' || pose === 'tent') return targetSpec.width * 1.18;
    if (pose === 'flat-portrait' || pose === 'tabletop') return targetSpec.height * 1.05;
    const gap = (targetSpec.hingeHalfGap ?? 0.024) * 2;
    const halfRad = (Math.max(90, Math.min(180, foldDeg)) * Math.PI) / 360;
    return (targetSpec.width * 2 * Math.sin(halfRad) + gap) * 1.08;
  };

  const applyAspectFitToCameraGoal = (
    pos: THREE.Vector3,
    target: THREE.Vector3,
    pose = activePose,
    foldDeg = targetFold
  ): THREE.Vector3 => {
    const offset = pos.clone().sub(target);
    const baseDist = offset.length();
    if (baseDist < 1e-4) return pos;
    const aspect = camera.aspect || 1;
    const subjectWidth = getSubjectWidth(spec, pose, foldDeg);
    const fitDist = computeAspectFitDistance(baseDist, aspect, subjectWidth, camera.fov, 0.82);
    if (fitDist > baseDist) {
      offset.setLength(fitDist);
      return target.clone().add(offset);
    }
    return pos;
  };

  const computeCameraGoal = (preset: CameraPreset): { pos: THREE.Vector3; target: THREE.Vector3 } => {
    const target = new THREE.Vector3(0, -0.18, 0);
    const isMax = spec.id === 'iphone-18-pro-max' || spec.id === 'iphone-17-pro-max';
    const baseDist = spec.isFoldable ? 10.2 : isMax ? 10.8 : 10.2;

    if (spec.isFoldable && preset === 'hero') {
      const pSpec = getDuoPoseSpec(activePose);
      const rawPos = new THREE.Vector3(...pSpec.cameraPos);
      const rawTarget = new THREE.Vector3(...pSpec.cameraTarget);
      return {
        pos: applyAspectFitToCameraGoal(rawPos, rawTarget, activePose, pSpec.foldAngle),
        target: rawTarget,
      };
    }

    let rawPos: THREE.Vector3;
    switch (preset) {
      case 'front':
        rawPos = new THREE.Vector3(0, target.y + 0.1, baseDist * 0.85);
        break;
      case 'back':
        rawPos = new THREE.Vector3(0.28, target.y + 0.9, -baseDist * 0.88);
        break;
      case 'side':
        rawPos = new THREE.Vector3(baseDist * 0.78, target.y + 0.8, 0.9);
        break;
      case 'hinge':
        rawPos = new THREE.Vector3(-2.8, target.y + 1.0, -6.2);
        break;
      case 'quarter':
        rawPos = new THREE.Vector3(2.4, target.y + 1.5, baseDist * 0.90);
        break;
      case 'hero':
      default:
        rawPos = new THREE.Vector3(0.58, target.y + 1.9, baseDist);
        break;
    }
    return { pos: applyAspectFitToCameraGoal(rawPos, target), target };
  };

  const startSphericalCameraTransition = (
    destPos: THREE.Vector3,
    destTarget: THREE.Vector3,
    duration = 0.72,
    instant = false
  ) => {
    if (instant) {
      camera.position.copy(destPos);
      controls.target.copy(destTarget);
      controls.update();
      cameraTransition = null;
      needsRender = true;
      return;
    }

    const startOffset = camera.position.clone().sub(controls.target);
    const endOffset = destPos.clone().sub(destTarget);
    const startSph = new THREE.Spherical().setFromVector3(startOffset);
    const endSph = new THREE.Spherical().setFromVector3(endOffset);
    const deltaTheta = shortestAngleDelta(startSph.theta, endSph.theta);

    cameraTransition = {
      startSph,
      endSph,
      deltaTheta,
      startTarget: controls.target.clone(),
      endTarget: destTarget.clone(),
      elapsed: 0,
      duration,
    };
    needsRender = true;
  };

  const setCameraPreset = (preset: CameraPreset, instant = false) => {
    options.cameraPreset = preset;
    if (activeChoreo && preset === 'hero' && !instant) {
      return;
    }
    activeChoreo = null;
    const goal = computeCameraGoal(preset);
    startSphericalCameraTransition(goal.pos, goal.target, 0.68, instant);
  };

  const setPose = (pose: DuoPose, instant = false) => {
    if (!spec.isFoldable) return;
    const prevPose = activePose;
    const prevFold = currentFold;
    activePose = pose;
    options.pose = pose;
    manualScrubWristFollow = false;
    const pSpec = getDuoPoseSpec(pose);
    targetFold = pSpec.foldAngle;

    if (prevPose !== pose) {
      if (options.source.type === 'sample') {
        loadTextureForSource(options.source, spec, false);
      }
      if (!options.coverSource && options.source.type === 'sample') {
        loadTextureForSource(options.source, spec, true);
      } else if (options.coverSource?.type === 'sample') {
        loadTextureForSource(options.coverSource, spec, true);
      }
    }

    const pTarget = new THREE.Vector3(...pSpec.cameraTarget);
    const pCamPos = applyAspectFitToCameraGoal(
      new THREE.Vector3(...pSpec.cameraPos),
      pTarget,
      pose,
      pSpec.foldAngle
    );

    if (instant) {
      activeChoreo = null;
      currentFold = targetFold;
      builtDevice?.setFoldAngle?.(currentFold);
      setPoseQuaternionTarget(pose, true);
      builtDevice?.poseRig.quaternion.copy(currentPoseQuat);
      if (builtDevice) builtDevice.poseRig.position.y = currentPoseOffsetY;
      updateShadowForState();
      startSphericalCameraTransition(pCamPos, pTarget, 0, true);
      hudDirty = true;
      needsRender = true;
      options.onInteraction?.({ type: 'pose-change', pose });
      return;
    }

    // Single continuous C²-smooth S-curve choreography + spherical camera arc (zero mid-stop!)
    const isClosingToCover = pose === 'closed' && prevFold > 24;
    const isOpeningFromCover =
      prevFold < 24 && (pose === 'book' || pose === 'flat-landscape');

    if (isClosingToCover || isOpeningFromCover) {
      cameraTransition = null;
      const endQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(pSpec.rigRotation[0], pSpec.rigRotation[1], pSpec.rigRotation[2], 'XYZ')
      );
      const startOffset = camera.position.clone().sub(controls.target);
      const endTarget = pTarget.clone();
      const endOffset = pCamPos.clone().sub(endTarget);
      const startSph = new THREE.Spherical().setFromVector3(startOffset);
      const endSph = new THREE.Spherical().setFromVector3(endOffset);

      activeChoreo = {
        direction: isClosingToCover ? 'closing' : 'opening',
        elapsed: 0,
        duration: 1.45,
        startFold: prevFold,
        endFold: pSpec.foldAngle,
        startQuat: currentPoseQuat.clone(),
        endQuat,
        startOffsetY: currentPoseOffsetY,
        endOffsetY: pSpec.rigOffsetY,
        startSph,
        endSph,
        deltaTheta: shortestAngleDelta(startSph.theta, endSph.theta),
        startTarget: controls.target.clone(),
        endTarget,
        latchSoundPlayed: false,
      };
      targetPoseQuat.copy(endQuat);
      targetPoseOffsetY = pSpec.rigOffsetY;
    } else {
      activeChoreo = null;
      setPoseQuaternionTarget(pose, false);
      startSphericalCameraTransition(pCamPos, pTarget, 0.74, false);
    }

    updateShadowForState();
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'pose-change', pose });
  };

  const playFoldDemo = () => {
    if (!spec.isFoldable) return;
    if (currentFold > 30) {
      setPose('closed', false);
    } else {
      setPose('flat-landscape', false);
    }
  };

  const setPreviewModeInternal = (next: ScreenPreviewMode) => {
    previewMode = next;
    options.previewMode = next;
    switcherSpring.target = next === 'switcher' ? 1 : 0;
    keyboardSpring.target = next === 'keyboard' ? 1 : 0;
    if (next !== 'app' && powerState !== 'on') {
      powerState = 'on';
      options.powerState = 'on';
      options.onInteraction?.({ type: 'power-change', powerState: 'on' });
    }
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'preview-mode-change', previewMode: next });
  };

  // --- Hardware Button Action Handlers ---
  const triggerButtonPressVisual = (id: HardwareButtonId) => {
    if (!builtDevice) return;
    for (const btn of builtDevice.buttons) {
      if (btn.id === id) {
        btn.targetPress = 1;
        setTimeout(() => {
          btn.targetPress = 0;
          needsRender = true;
        }, 120);
      }
    }
    if (options.soundFeedback) {
      playTactileClick(id === 'power' ? 760 : id === 'camera-control' ? 1180 : 940);
    }
    needsRender = true;
  };

  const setPowerStateInternal = (next: PowerState) => {
    powerState = next;
    options.powerState = next;
    if (next === 'booting' || next === 'shutting-down') {
      powerTransition = 0;
    }
    if (next !== 'on' && previewMode !== 'app') {
      previewMode = 'app';
      options.previewMode = 'app';
      switcherSpring.target = 0;
      keyboardSpring.target = 0;
    }
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'power-change', powerState: next });
  };

  const pressPower = () => {
    triggerButtonPressVisual('power');
    options.onInteraction?.({ type: 'button-press', button: 'power' });
    if (powerState === 'off') {
      setPowerStateInternal('booting');
    } else if (powerState === 'on') {
      setPowerStateInternal('locked');
    } else {
      setPowerStateInternal('on');
    }
  };

  const longPressPower = () => {
    triggerButtonPressVisual('power');
    options.onInteraction?.({ type: 'button-press', button: 'power' });
    if (powerState === 'off') {
      setPowerStateInternal('booting');
    } else if (powerState !== 'shutting-down') {
      setPowerStateInternal('shutting-down');
    }
  };

  const adjustVolume = (delta: number, btnId: 'volume-up' | 'volume-down') => {
    triggerButtonPressVisual(btnId);
    options.onInteraction?.({ type: 'button-press', button: btnId });
    if (powerState === 'off' || powerState === 'booting' || powerState === 'shutting-down') return;

    const next = volume + delta;
    if (next > 1) {
      volumeOverscroll = 0.95;
      volume = 1;
    } else if (next < 0) {
      volumeOverscroll = -0.95;
      volume = 0;
    } else {
      volume = Math.round(next * 100) / 100;
    }
    options.volume = volume;

    if (activeVideoEl) {
      activeVideoEl.volume = volume;
      if (volume > 0 && activeVideoEl.muted) {
        activeVideoEl.muted = false;
      }
    }

    volumePressBurst = volumeHudTimer > 0 ? Math.min(1, volumePressBurst + 0.5) : 0;
    volumeHudTimer = 2.25;
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'volume-change', volume });
  };

  const pressVolumeUp = () => adjustVolume(0.08, 'volume-up');
  const pressVolumeDown = () => adjustVolume(-0.08, 'volume-down');

  const pressAction = () => {
    triggerButtonPressVisual('action');
    options.onInteraction?.({ type: 'button-press', button: 'action' });
    if (powerState === 'off' || powerState === 'booting' || powerState === 'shutting-down') return;
    silentMode = !silentMode;
    options.silentMode = silentMode;
    silentToastTimer = 1.95;
    syncIslandTargets();
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'silent-change', silent: silentMode });
  };

  const pressCameraControl = () => {
    triggerButtonPressVisual('camera-control');
    options.onInteraction?.({ type: 'button-press', button: 'camera-control' });
    if (powerState === 'off' || powerState === 'booting' || powerState === 'shutting-down') return;
    shutterFlash = 1.0;
    needsRender = true;
  };

  const setDynamicIsland = (mode: DynamicIslandMode, activity?: LiveActivityType) => {
    options.dynamicIsland = mode;
    if (activity) options.liveActivity = activity;
    silentToastTimer = 0;
    syncIslandTargets();
    hudDirty = true;
    needsRender = true;
    options.onInteraction?.({ type: 'island-change', dynamicIsland: mode });
  };

  // --- 3D Raycasting: Hardware Buttons + On-Screen Home Bar Swipe-Up & Dynamic Island Tap ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let hoveredButton: HardwareButtonId | null = null;
  let hoveredScreenZone: 'home-bar' | 'island' | null = null;
  let pressedButton: HardwareButtonId | null = null;
  let screenGesture: {
    kind: 'home-swipe' | 'island-tap';
    startY: number;
    startX: number;
    startSwitcher: number;
    didDrag: boolean;
  } | null = null;
  let pointerDownPos = { x: 0, y: 0 };
  let longPressTimer: ReturnType<typeof setTimeout> | null = null;
  let longPressFired = false;

  const getCanvasRect = (): DOMRect => {
    if (!cachedRect) {
      cachedRect = renderer.domElement.getBoundingClientRect();
    }
    return cachedRect;
  };

  const setPointerNdc = (clientX: number, clientY: number): boolean => {
    const rect = getCanvasRect();
    if (rect.width === 0 || rect.height === 0) return false;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    return true;
  };

  const raycastHardwareButton = (clientX: number, clientY: number): HardwareButtonId | null => {
    if (!options.hardwareInteractive || !builtDevice || cachedButtonMeshes.length === 0) return null;
    if (!setPointerNdc(clientX, clientY)) return null;
    const hits = raycaster.intersectObjects(cachedButtonMeshes, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (cur.userData?.hardwareButton) {
          return cur.userData.hardwareButton as HardwareButtonId;
        }
        cur = cur.parent;
      }
    }
    return null;
  };

  const raycastScreenZone = (clientX: number, clientY: number): 'home-bar' | 'island' | null => {
    if (!builtDevice || powerState !== 'on') return null;
    if (!setPointerNdc(clientX, clientY)) return null;
    const targets: THREE.Object3D[] = [builtDevice.screenMesh];
    if (builtDevice.coverScreenMesh) targets.push(builtDevice.coverScreenMesh);
    const hits = raycaster.intersectObjects(targets, false);
    const hit = hits[0];
    if (!hit || !hit.uv) return null;
    const uv = hit.uv;
    // Bottom 14% center band = Home Indicator swipe-up zone
    if (uv.y <= 0.14 && uv.x >= 0.18 && uv.x <= 0.82) return 'home-bar';
    // Top center pill zone = Dynamic Island tap zone (bar iPhones with Dynamic Island only)
    if (
      options.showCutout &&
      !spec.isFoldable &&
      uv.y >= 0.88 &&
      uv.x >= 0.28 &&
      uv.x <= 0.72
    ) {
      return 'island';
    }
    return null;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (screenGesture) {
      const dy = screenGesture.startY - e.clientY; // positive when dragging UP
      if (screenGesture.kind === 'home-swipe' && Math.abs(dy) > 6) {
        screenGesture.didDrag = true;
        const dragNorm = Math.max(0, Math.min(1, screenGesture.startSwitcher + dy / 150));
        switcherSpring.snap(dragNorm);
        hudDirty = true;
        needsRender = true;
      }
      return;
    }

    if (isOrbitDragging || pressedButton) {
      return;
    }

    const hitBtn = raycastHardwareButton(e.clientX, e.clientY);
    const hitZone = hitBtn ? null : raycastScreenZone(e.clientX, e.clientY);
    if (hitBtn !== hoveredButton || hitZone !== hoveredScreenZone) {
      hoveredButton = hitBtn;
      hoveredScreenZone = hitZone;
      renderer.domElement.style.cursor = hitBtn
        ? 'pointer'
        : hitZone === 'home-bar'
        ? 'ns-resize'
        : hitZone === 'island'
        ? 'pointer'
        : options.interactive
        ? 'grab'
        : 'default';
    }

    if (options.handTilt && !isOrbitDragging && !options.autoRotate && !hitBtn && !hitZone) {
      const rect = getCanvasRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        tiltTargetY = Math.max(-1, Math.min(1, nx)) * 0.052;
        tiltTargetX = Math.max(-1, Math.min(1, ny)) * 0.036;
        needsRender = true;
      }
    } else if (hitBtn || !options.handTilt) {
      tiltTargetX = 0;
      tiltTargetY = 0;
    }
  };

  const onPointerLeave = () => {
    tiltTargetX = 0;
    tiltTargetY = 0;
    needsRender = true;
  };

  const onPointerDown = (e: PointerEvent) => {
    const hitBtn = raycastHardwareButton(e.clientX, e.clientY);
    if (hitBtn) {
      pressedButton = hitBtn;
      longPressFired = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      controls.enabled = false;
      if (builtDevice) {
        const btn = builtDevice.buttons.find((b) => b.id === hitBtn);
        if (btn) btn.targetPress = 1;
      }
      needsRender = true;

      if (hitBtn === 'power') {
        longPressTimer = setTimeout(() => {
          if (pressedButton === 'power') {
            longPressFired = true;
            longPressPower();
          }
        }, 520);
      }
      return;
    }

    const hitZone = raycastScreenZone(e.clientX, e.clientY);
    if (hitZone) {
      screenGesture = {
        kind: hitZone === 'home-bar' ? 'home-swipe' : 'island-tap',
        startX: e.clientX,
        startY: e.clientY,
        startSwitcher: switcherSpring.value,
        didDrag: false,
      };
      controls.enabled = false;
      needsRender = true;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (screenGesture) {
      const g = screenGesture;
      screenGesture = null;
      controls.enabled = options.interactive;

      if (g.kind === 'home-swipe') {
        if (g.didDrag) {
          const openSwitcher = switcherSpring.value > 0.34;
          setPreviewModeInternal(openSwitcher ? 'switcher' : 'app');
        } else {
          // Quick tap on home bar toggles switcher cleanly
          setPreviewModeInternal(previewMode === 'switcher' ? 'app' : 'switcher');
        }
      } else if (g.kind === 'island-tap') {
        const moved = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
        if (moved < 10) {
          const nextMode: DynamicIslandMode =
            options.dynamicIsland === 'idle'
              ? 'compact'
              : options.dynamicIsland === 'compact'
              ? 'expanded'
              : 'idle';
          setDynamicIsland(nextMode);
        }
      }
      return;
    }

    if (!pressedButton) return;
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
    const btnId = pressedButton;
    pressedButton = null;
    controls.enabled = options.interactive;

    if (builtDevice) {
      const btn = builtDevice.buttons.find((b) => b.id === btnId);
      if (btn) btn.targetPress = 0;
    }

    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved < 10 && !longPressFired) {
      if (btnId === 'power') pressPower();
      else if (btnId === 'volume-up') pressVolumeUp();
      else if (btnId === 'volume-down') pressVolumeDown();
      else if (btnId === 'action') pressAction();
      else if (btnId === 'camera-control') pressCameraControl();
    }
    needsRender = true;
  };

  const invalidateRect = () => {
    cachedRect = null;
  };
  window.addEventListener('scroll', invalidateRect, { passive: true });
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // --- Initial Build ---
  rebuildDevice(options.model, false, false);
  setCameraPreset(options.cameraPreset, true);

  const applyCameraViewOffset = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    const off = viewOffsetXSpring.value;
    if (Math.abs(off) > 0.25) {
      camera.setViewOffset(w, h, off, 0, w, h);
    } else {
      camera.clearViewOffset();
    }
  };

  const resize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    applyCameraViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    cachedRect = null;
    needsRender = true;
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  // --- Projection Helper for Exact-Point Live Iframe Overlay ---
  const emitScreenProjection = () => {
    if (!options.onScreenProject || !builtDevice) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;

    const surface: 'main' | 'cover' =
      spec.isFoldable && (currentFold < 28 || activePose === 'tent') ? 'cover' : 'main';

    const cutoutStyle =
      surface === 'cover' ? 'punch-right' : spec.isFoldable ? 'none' : spec.cutout;
    const safeAreaTop =
      options.showCutout && cutoutStyle === 'island'
        ? 54
        : options.showCutout && cutoutStyle === 'island-compact'
        ? 50
        : options.statusBarStyle !== 'hidden'
        ? 44
        : 0;

    const emitHidden = (hiddenReason: ScreenProjectionState['hiddenReason']) => {
      if (lastEmitWasHidden && lastHiddenReason === hiddenReason) return;
      lastEmitWasHidden = true;
      lastHiddenReason = hiddenReason;
      options.onScreenProject?.({
        visible: false,
        hiddenReason,
        surface: 'none',
        width: 0,
        height: 0,
        transform: 'none',
        opacity: 0,
        borderRadius: '0px',
        safeAreaTop,
        statusBarStyle: options.statusBarStyle,
        blurPx: 0,
        screenOpacity: 0,
        cutout: cutoutStyle,
        showCutout: options.showCutout,
        reflection: options.reflection,
      });
    };

    // Hide live flat iframe during active fold bend (or App Switcher for non-URL modes).
    // In URL mode, we keep the live iframe visible and project it straight onto the floating
    // App Switcher card so the web preview never turns black!
    const isUrlMode = options.source.type === 'url';
    const swT = switcherSpring.value;
    if (swT > 0.08 && !isUrlMode) {
      emitHidden('switcher');
      return;
    }
    if (spec.isFoldable && surface === 'main' && currentFold >= 28 && currentFold <= 170) {
      emitHidden('folded-bend');
      return;
    }

    const quad = builtDevice.getScreenQuad(surface);
    if (!quad) {
      emitHidden('back-facing');
      return;
    }

    const viewDir = camera.position.clone().sub(quad.center).normalize();
    const facing = quad.normal.dot(viewDir);
    if (currentPowerLevel < 0.04) {
      emitHidden('power-off');
      return;
    }
    if (facing <= 0.14) {
      emitHidden('back-facing');
      return;
    }

    const cssScale = 1 / 3;
    const cssW = Math.round(quad.pixelWidth * cssScale);
    const cssH = Math.round(quad.pixelHeight * cssScale);
    // Match visual curvature of the 3D Apple squircle bezel (superellipse k=2.82 -> ~0.86 circular CSS radius)
    let radius = Math.round(quad.cornerRadiusPx * cssScale * 0.86);

    let projTl = quad.tl;
    let projTr = quad.tr;
    let projBr = quad.br;
    let projBl = quad.bl;

    if (isUrlMode && swT > 0.004) {
      const aspect = quad.pixelWidth / Math.max(1, quad.pixelHeight);
      const isWide = aspect >= 1.05;
      const cardScale = isWide ? 0.665 : 0.695;
      const activeScale = 1 + (cardScale - 1) * swT;
      const fanDir = options.layoutDirection === 'rtl' ? 1 : -1;
      const activeCenterX = 0.5 + fanDir * -0.015 * swT;
      const activeCenterY = 0.5 + (0.465 - 0.5) * swT;
      const half = 0.5 * activeScale;
      const uL = activeCenterX - half;
      const uR = activeCenterX + half;
      const vB = activeCenterY - half;
      const vT = activeCenterY + half;

      const bilerp = (u: number, v: number) =>
        new THREE.Vector3()
          .lerpVectors(quad.bl, quad.br, u)
          .lerp(new THREE.Vector3().lerpVectors(quad.tl, quad.tr, u), v);

      projTl = bilerp(uL, vT);
      projTr = bilerp(uR, vT);
      projBr = bilerp(uR, vB);
      projBl = bilerp(uL, vB);

      const baseRadFrac = quad.cornerRadiusPx / Math.max(1, quad.pixelHeight);
      const cardRadFrac = baseRadFrac + (0.048 - baseRadFrac) * swT;
      radius = Math.round((cardRadFrac / activeScale) * cssH * 0.86);
    }

    const toPx = (v: THREE.Vector3) => {
      const p = v.clone().project(camera);
      return {
        x: (p.x * 0.5 + 0.5) * w,
        y: (-p.y * 0.5 + 0.5) * h,
      };
    };

    const tl = toPx(projTl);
    const tr = toPx(projTr);
    const br = toPx(projBr);
    const bl = toPx(projBl);

    const matrix = computeMatrix3dFromQuad(cssW, cssH, tl, tr, br, bl);
    if (!matrix) {
      emitHidden('back-facing');
      return;
    }

    lastEmitWasHidden = false;
    lastHiddenReason = null;
    const opacity = Math.min(1, Math.max(0, (facing - 0.14) / 0.22)) * currentPowerLevel;
    const totalBlur = Math.max(currentFoldBlur, currentLockBlur);
    options.onScreenProject({
      visible: true,
      surface,
      width: cssW,
      height: cssH,
      transform: matrix,
      opacity,
      borderRadius: `${radius}px`,
      safeAreaTop,
      statusBarStyle: options.statusBarStyle,
      blurPx: Math.round(totalBlur * 22),
      screenOpacity: currentPowerLevel,
      cutout: cutoutStyle,
      showCutout: options.showCutout,
      reflection: options.reflection,
    });
  };

  // --- Animation & Physics Loop ---
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let frameCount = 0;
  let fpsTimer = 0;
  let hudDynamicTimer = 0;
  let currentFps = 60;
  let didEmitInitialStats = false;

  const _tmpOffset = new THREE.Vector3();
  const _tmpSph = new THREE.Spherical();
  const _tmpEuler = new THREE.Euler();

  const getStats = (): PerfStats => ({
    fps: currentFps,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    foldAngle: Math.round(currentFold),
    zoom: Number((10.2 / camera.position.distanceTo(controls.target)).toFixed(2)),
    foldBlur: Number(currentFoldBlur.toFixed(2)),
    powerState,
    volume: Number(volume.toFixed(2)),
    pose: spec.isFoldable ? activePose : undefined,
  });

  const tick = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    if (targetFinishSpec && deviceMaterials) {
      const stillMorphing = deviceMaterials.lerpTowardFinish(
        targetFinishSpec,
        Math.min(1, dt * 11)
      );
      needsRender = true;
      if (!stillMorphing) {
        targetFinishSpec = null;
      }
    }

    const sScaleMoved = entranceScale.step(dt, 240, 22);
    const sOffYMoved = entranceOffsetY.step(dt, 240, 22);
    const viewOffMoved = viewOffsetXSpring.step(dt, 210, 25);
    if (sScaleMoved || sOffYMoved) {
      stageGroup.scale.setScalar(entranceScale.value);
      needsRender = true;
    }
    if (viewOffMoved) {
      applyCameraViewOffset();
      camera.updateProjectionMatrix();
      needsRender = true;
    }

    // Preview mode springs (App Switcher & Soft Keyboard)
    const swMoved = !screenGesture && switcherSpring.step(dt, 250, 25);
    const kbMoved = keyboardSpring.step(dt, 260, 26);
    if (swMoved || kbMoved) {
      hudDirty = true;
      needsRender = true;
    }

    // 1. Single Continuous C²-Smooth Duo Fold/Unfold Choreography
    if (activeChoreo && spec.isFoldable && builtDevice) {
      activeChoreo.elapsed += dt;
      const u = Math.min(1, activeChoreo.elapsed / activeChoreo.duration);
      const e = easeInOutQuint(u);

      currentFold = activeChoreo.startFold + (activeChoreo.endFold - activeChoreo.startFold) * e;
      currentPoseQuat.slerpQuaternions(activeChoreo.startQuat, activeChoreo.endQuat, e);
      currentPoseOffsetY =
        activeChoreo.startOffsetY + (activeChoreo.endOffsetY - activeChoreo.startOffsetY) * e;

      // True spherical camera arc (no straight-line zoom bounce!)
      _tmpSph.radius =
        activeChoreo.startSph.radius +
        (activeChoreo.endSph.radius - activeChoreo.startSph.radius) * e;
      _tmpSph.phi =
        activeChoreo.startSph.phi + (activeChoreo.endSph.phi - activeChoreo.startSph.phi) * e;
      _tmpSph.theta = activeChoreo.startSph.theta + activeChoreo.deltaTheta * e;
      controls.target.lerpVectors(activeChoreo.startTarget, activeChoreo.endTarget, e);
      _tmpOffset.setFromSpherical(_tmpSph);
      camera.position.copy(controls.target).add(_tmpOffset);

      if (
        !activeChoreo.latchSoundPlayed &&
        ((activeChoreo.direction === 'closing' && currentFold < 5) ||
          (activeChoreo.direction === 'opening' && currentFold > 7))
      ) {
        activeChoreo.latchSoundPlayed = true;
        if (options.soundFeedback) {
          playTactileClick(activeChoreo.direction === 'closing' ? 520 : 680, 0.022, 0.042);
        }
      }

      builtDevice.setFoldAngle?.(currentFold);
      builtDevice.poseRig.quaternion.copy(currentPoseQuat);
      builtDevice.poseRig.position.y = currentPoseOffsetY;
      targetFold = currentFold;
      updateShadowForState();
      if (options.auditOverlay.foldRegion) {
        hudDirty = true;
      }
      needsRender = true;

      if (u >= 1) {
        currentFold = activeChoreo.endFold;
        targetFold = activeChoreo.endFold;
        currentPoseQuat.copy(activeChoreo.endQuat);
        currentPoseOffsetY = activeChoreo.endOffsetY;
        builtDevice.setFoldAngle?.(currentFold);
        builtDevice.poseRig.quaternion.copy(currentPoseQuat);
        builtDevice.poseRig.position.y = currentPoseOffsetY;
        activeChoreo = null;
      }
    } else {
      if (spec.isFoldable && Math.abs(targetFold - currentFold) > 0.04) {
        currentFold += (targetFold - currentFold) * Math.min(1, dt * 12.5);
        builtDevice?.setFoldAngle?.(currentFold);
        updateShadowForState();
        if (options.auditOverlay.foldRegion) {
          hudDirty = true;
        }
        needsRender = true;
      } else if (spec.isFoldable && currentFold !== targetFold) {
        currentFold = targetFold;
        builtDevice?.setFoldAngle?.(currentFold);
        updateShadowForState();
        if (options.auditOverlay.foldRegion) {
          hudDirty = true;
        }
        needsRender = true;
      }

      if (
        spec.isFoldable &&
        manualScrubWristFollow &&
        (activePose === 'flat-landscape' || activePose === 'book' || activePose === 'closed')
      ) {
        const wristYaw = computeWristFollowYaw(currentFold);
        _tmpEuler.set(0.03 * Math.sin((1 - currentFold / 180) * Math.PI), wristYaw, 0, 'XYZ');
        targetPoseQuat.setFromEuler(_tmpEuler);
        targetPoseOffsetY = 0;
      }

      if (builtDevice && spec.isFoldable) {
        if (currentPoseQuat.angleTo(targetPoseQuat) > 0.001) {
          currentPoseQuat.slerp(targetPoseQuat, Math.min(1, dt * 9.5));
          builtDevice.poseRig.quaternion.copy(currentPoseQuat);
          needsRender = true;
        }
        if (Math.abs(targetPoseOffsetY - currentPoseOffsetY) > 0.001) {
          currentPoseOffsetY += (targetPoseOffsetY - currentPoseOffsetY) * Math.min(1, dt * 9.5);
          builtDevice.poseRig.position.y = currentPoseOffsetY;
          needsRender = true;
        }
      }
    }

    if (builtDevice) {
      for (const btn of builtDevice.buttons) {
        if (Math.abs(btn.targetPress - btn.currentPress) > 0.005) {
          btn.currentPress += (btn.targetPress - btn.currentPress) * Math.min(1, dt * 26);
          btn.mesh.position
            .copy(btn.basePosition)
            .addScaledVector(btn.pressAxis, btn.currentPress * btn.travel);
          needsRender = true;
        }
      }
    }

    if (powerState === 'booting') {
      powerTransition = Math.min(1, powerTransition + dt * 0.65);
      hudDirty = true;
      needsRender = true;
      if (powerTransition >= 1) setPowerStateInternal('on');
    } else if (powerState === 'shutting-down') {
      powerTransition = Math.min(1, powerTransition + dt * 0.9);
      hudDirty = true;
      needsRender = true;
      if (powerTransition >= 1) setPowerStateInternal('off');
    }

    const targetPower =
      powerState === 'off'
        ? 0
        : powerState === 'shutting-down'
        ? Math.max(0, 1 - powerTransition * 1.15)
        : powerState === 'booting'
        ? Math.min(1, powerTransition * 3.5)
        : 1;
    if (Math.abs(targetPower - currentPowerLevel) > 0.002) {
      currentPowerLevel += (targetPower - currentPowerLevel) * Math.min(1, dt * 9);
      needsRender = true;
    }

    const targetDim = powerState === 'locked' ? 0.16 : 0;
    if (Math.abs(targetDim - currentDimAmount) > 0.002) {
      currentDimAmount += (targetDim - currentDimAmount) * Math.min(1, dt * 9);
      needsRender = true;
    }

    const targetLockBlur = powerState === 'locked' ? 0.12 : 0;
    if (Math.abs(targetLockBlur - currentLockBlur) > 0.002) {
      currentLockBlur += (targetLockBlur - currentLockBlur) * Math.min(1, dt * 9);
      needsRender = true;
    }

    if (shutterFlash > 0.002) {
      shutterFlash = Math.max(0, shutterFlash - dt * 5.2);
      needsRender = true;
    }

    if (volumeHudTimer > 0) {
      volumeHudTimer = Math.max(0, volumeHudTimer - dt);
      volumeHudAlpha += (1 - volumeHudAlpha) * Math.min(1, dt * 18);
      volumeHudSlim += (volumePressBurst - volumeHudSlim) * Math.min(1, dt * 10);
      hudDirty = true;
      needsRender = true;
    } else if (volumeHudAlpha > 0.005) {
      volumeHudAlpha *= Math.max(0, 1 - dt * 11);
      if (volumeHudAlpha <= 0.006) {
        volumeHudAlpha = 0;
        volumeHudSlim = 0;
        volumePressBurst = 0;
      }
      hudDirty = true;
      needsRender = true;
    }
    if (Math.abs(volumeOverscroll) > 0.005) {
      volumeOverscroll *= Math.max(0, 1 - dt * 14);
      hudDirty = true;
      needsRender = true;
    }

    if (silentToastTimer > 0) {
      silentToastTimer = Math.max(0, silentToastTimer - dt);
      silentToastAlpha += (1 - silentToastAlpha) * Math.min(1, dt * 16);
      hudDirty = true;
      needsRender = true;
      if (silentToastTimer === 0) syncIslandTargets();
    } else if (silentToastAlpha > 0.005) {
      silentToastAlpha *= Math.max(0, 1 - dt * 12);
      if (silentToastAlpha <= 0.006) silentToastAlpha = 0;
      hudDirty = true;
      needsRender = true;
    }

    const sp1 = islandWidth.step(dt, 280, 22);
    const sp2 = islandHeight.step(dt, 270, 22);
    const sp3 = islandRadius.step(dt, 260, 23);
    const sp4 = islandExpand.step(dt, 260, 23);
    const sp5 = islandMinimal.step(dt, 270, 21);
    if (sp1 || sp2 || sp3 || sp4 || sp5) {
      hudDirty = true;
      needsRender = true;
    }

    const isLiveActivityAnimating =
      powerState === 'on' &&
      options.showCutout &&
      options.dynamicIsland !== 'idle' &&
      (!spec.isFoldable || currentFold > 20 || activePose === 'closed');
    if (isLiveActivityAnimating) {
      hudDynamicTimer += dt;
      if (hudDynamicTimer >= 0.033) {
        hudDynamicTimer = 0;
        hudDirty = true;
        needsRender = true;
      }
    } else {
      hudDynamicTimer = 0;
    }

    // 8. Duo Optical Frosted-Glass Continuity Handoff:
    //    - 180°..110°: Inner display 100% razor-sharp
    //    - 110°..0°: Outer cover wakes early showing main screen's LEFT HALF through thick frosted glass,
    //      progressively clarifying and smoothly resolving into the crisp outer cover display by 0°!
    if (builtDevice) {
      const islandFocusBlur = islandExpand.value * 0.12;
      const rtlVal = options.layoutDirection === 'rtl' ? 1.0 : 0.0;

      if (spec.isFoldable) {
        const isTent = activePose === 'tent';
        let innerBlur = 0;
        let innerPower = currentPowerLevel;
        let outerBlur = 0;
        let outerPower = currentPowerLevel;
        let outerHandoffMix = 0;
        let outerHudFade = 1;

        if (isTent) {
          innerBlur = 0.85;
          innerPower = 0;
          outerBlur = currentLockBlur;
          outerPower = currentPowerLevel;
          outerHandoffMix = 0;
          outerHudFade = 1;
        } else {
          // On inner main screen: ONLY the left half (behind the outer cover display) softens into frosted glass
          // during folding; the right half of the main screen stays 100% RAZOR SHARP until the screen shuts!
          if (options.foldBlurEnabled && currentFold < 96) {
            const tInnerClose = Math.max(0, Math.min(1, (96 - currentFold) / 80));
            innerBlur = easeInOutCubic(tInnerClose) * 0.86;
          }
          // Keep inner right half clearly lit until right before closing shut (< 16° -> 2°)
          const innerFade = easeInOutCubic(Math.max(0, Math.min(1, (currentFold - 2) / 16)));
          innerPower = currentPowerLevel * innerFade;

          if (options.foldBlurEnabled) {
            // Wake outer cover display EARLY (112° -> 80°) so as it swings into view, you immediately
            // see the frosted-glass left half of the main screen!
            const outerWake = easeInOutCubic(Math.max(0, Math.min(1, (112 - currentFold) / 32)));
            outerPower = currentPowerLevel * outerWake;

            // Continuously clarify the frosted glass across 96° -> 3° (thick blur -> razor sharp)
            const tClarify = Math.max(0, Math.min(1, (96 - currentFold) / 93));
            const clarity = easeInOutCubic(tClarify);
            outerBlur = Math.pow(1 - clarity, 1.08) * 0.96 + currentLockBlur;

            // 112°..48°: 100% left half of main screen through frosted glass
            // 48°..12°: smoothly morphs into the crisp outer cover screen as glass clears
            const tMorph = Math.max(0, Math.min(1, (48 - currentFold) / 36));
            outerHandoffMix = 1 - easeInOutCubic(tMorph);

            // Cover status bar / HUD fades in cleanly once the cover screen comes into focus (< 32°)
            outerHudFade = easeInOutCubic(Math.max(0, Math.min(1, (32 - currentFold) / 24)));
          } else {
            const outerWake = easeInOutCubic(Math.max(0, Math.min(1, (42 - currentFold) / 30)));
            outerPower = currentPowerLevel * outerWake;
            outerBlur = currentLockBlur;
            outerHandoffMix = 0;
            outerHudFade = outerWake;
          }
        }

        currentFoldBlur = isTent || currentFold < 24 ? outerBlur : innerBlur;

        const baseGlassOp = Math.max(0, Math.min(0.26, options.reflection * 0.14));
        const offBoost = 1 + (1 - currentPowerLevel) * 1.35;
        builtDevice.screenGlassMaterial.opacity = baseGlassOp * 0.65 * offBoost;
        if (builtDevice.coverGlassMaterial) {
          builtDevice.coverGlassMaterial.opacity = baseGlassOp * 0.95 * offBoost;
        }

        const innerU = builtDevice.screenMaterial.uniforms;
        innerU.uBlur.value = Math.min(1, Math.max(currentLockBlur, islandFocusBlur));
        innerU.uFoldBlur.value = innerBlur;
        innerU.uHandoffMix.value = 0;
        innerU.uPowerLevel.value = innerPower;
        innerU.uDimAmount.value = currentDimAmount;
        innerU.uHudOpacity.value = powerState === 'off' ? 0 : Math.min(1, innerPower * 1.4);
        innerU.uShutterFlash.value = shutterFlash;
        innerU.uSwitcher.value = switcherSpring.value;
        innerU.uRtl.value = rtlVal;

        if (builtDevice.coverScreenMaterial) {
          const outerU = builtDevice.coverScreenMaterial.uniforms;
          outerU.uBlur.value = Math.min(1, Math.max(outerBlur, islandFocusBlur * 0.7));
          outerU.uFoldBlur.value = 0;
          outerU.uHandoffMix.value = outerHandoffMix;
          outerU.uPowerLevel.value = outerPower;
          outerU.uDimAmount.value = currentDimAmount;
          outerU.uHudOpacity.value =
            powerState === 'off' ? 0 : Math.min(1, outerPower * outerHudFade);
          outerU.uShutterFlash.value = shutterFlash;
          outerU.uSwitcher.value = switcherSpring.value;
          outerU.uRtl.value = rtlVal;
        }
      } else {
        currentFoldBlur = 0;
        const baseGlassOp = Math.max(0, Math.min(0.26, options.reflection * 0.14));
        builtDevice.screenGlassMaterial.opacity =
          baseGlassOp * (1 + (1 - currentPowerLevel) * 1.6);
        const mainU = builtDevice.screenMaterial.uniforms;
        mainU.uBlur.value = Math.min(1, Math.max(currentLockBlur, islandFocusBlur));
        mainU.uPowerLevel.value = currentPowerLevel;
        mainU.uDimAmount.value = currentDimAmount;
        mainU.uHudOpacity.value = powerState === 'off' ? 0 : 1;
        mainU.uShutterFlash.value = shutterFlash;
        mainU.uSwitcher.value = switcherSpring.value;
        mainU.uRtl.value = rtlVal;
      }
    }

    // 9. Re-render Dynamic Retina HUD Canvas Texture only when dirty
    if (hudDirty && builtDevice) {
      const baseHudState = {
        time: elapsed,
        spec,
        pose: activePose,
        foldAngle: currentFold,
        powerState,
        powerTransition,
        islandWidth: islandWidth.value,
        islandHeight: islandHeight.value,
        islandRadius: islandRadius.value,
        islandExpand: islandExpand.value,
        islandMinimal: islandMinimal.value,
        islandMode: options.dynamicIsland,
        liveActivity: options.liveActivity,
        showCutout: options.showCutout,
        statusBarStyle: options.statusBarStyle,
        layoutDirection: options.layoutDirection,
        locale: options.locale,
        appTitle: options.appTitle,
        duoBarEdge: options.duoBarEdge,
        switcherProgress: switcherSpring.value,
        keyboardProgress: keyboardSpring.value,
        silentToast: silentToastAlpha,
        silentMode,
        volume,
        volumeHudAlpha,
        volumeHudSlim,
        volumeOverscroll,
        isHomeScreen: options.source.type === 'sample' && options.source.id === 'home',
        auditOverlay: options.auditOverlay,
      };
      mainHudCompositor.render({
        ...baseHudState,
        isCover: false,
        statusBarDarkText: mainAutoDarkStatus,
      });
      if (spec.isFoldable) {
        coverHudCompositor.render({
          ...baseHudState,
          isCover: true,
          statusBarDarkText: coverAutoDarkStatus,
        });
      }
      hudDirty = false;
      needsRender = true;
    }

    // 10. Spherical Orbit Camera Transition
    if (cameraTransition) {
      cameraTransition.elapsed += dt;
      const u = Math.min(1, cameraTransition.elapsed / cameraTransition.duration);
      const e = easeInOutCubic(u);

      _tmpSph.radius =
        cameraTransition.startSph.radius +
        (cameraTransition.endSph.radius - cameraTransition.startSph.radius) * e;
      _tmpSph.phi =
        cameraTransition.startSph.phi +
        (cameraTransition.endSph.phi - cameraTransition.startSph.phi) * e;
      _tmpSph.theta = cameraTransition.startSph.theta + cameraTransition.deltaTheta * e;

      controls.target.lerpVectors(cameraTransition.startTarget, cameraTransition.endTarget, e);
      _tmpOffset.setFromSpherical(_tmpSph);
      camera.position.copy(controls.target).add(_tmpOffset);
      needsRender = true;

      if (u >= 1) cameraTransition = null;
    }

    // 11. Subtle Turntable OR Hand-Held Micro-Tilt
    if (options.autoRotate) {
      stageGroup.rotation.y += dt * 0.36;
      stageGroup.rotation.x *= 1 - Math.min(1, dt * 8);
      stageGroup.position.y = entranceOffsetY.value;
      needsRender = true;
    } else {
      const tiltLerp = Math.min(1, dt * 6.5);
      if (
        Math.abs(tiltTargetX - tiltCurrentX) > 0.0004 ||
        Math.abs(tiltTargetY - tiltCurrentY) > 0.0004
      ) {
        tiltCurrentX += (tiltTargetX - tiltCurrentX) * tiltLerp;
        tiltCurrentY += (tiltTargetY - tiltCurrentY) * tiltLerp;
        needsRender = true;
      }
      stageGroup.rotation.x += (tiltCurrentX - stageGroup.rotation.x) * Math.min(1, dt * 9);
      stageGroup.rotation.y += (tiltCurrentY - stageGroup.rotation.y) * Math.min(1, dt * 9);
      stageGroup.position.y = entranceOffsetY.value;
      if (
        Math.abs(stageGroup.rotation.x - tiltCurrentX) > 0.0005 ||
        Math.abs(stageGroup.rotation.y - tiltCurrentY) > 0.0005
      ) {
        needsRender = true;
      }
    }

    const controlsChanged = controls.update();
    if (controlsChanged) needsRender = true;

    const hasVideo =
      Boolean(activeVideoEl && !activeVideoEl.paused) ||
      Boolean(activeCoverVideoEl && !activeCoverVideoEl.paused);
    if (hasVideo) needsRender = true;

    if (needsRender) {
      renderer.render(scene, camera);
      emitScreenProjection();
      needsRender = false;
      if (!didEmitInitialStats) {
        didEmitInitialStats = true;
        options.onStats?.(getStats());
      }
    }

    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 0.45) {
      currentFps = Math.min(120, Math.round(frameCount / fpsTimer));
      frameCount = 0;
      fpsTimer = 0;
      options.onStats?.(getStats());
    }
  };

  rafId = requestAnimationFrame(tick);
  options.onReady?.();

  // --- Public Update API ---
  const update = (patch: Partial<PhoneEngineOptions>) => {
    const prevModel = options.model;
    const prevFinish = options.finish;
    const prevLighting = options.lighting;
    const prevSource = options.source;
    const prevCover = options.coverSource;
    const prevFit = options.screenFit;
    const prevBg = options.background;
    const prevPose = activePose;
    const prevPower = powerState;
    const prevPreviewMode = previewMode;
    const prevIsland = options.dynamicIsland;
    const prevActivity = options.liveActivity;
    const prevFoldOpt = options.foldAngle;
    const prevDir = options.layoutDirection;
    const prevBarEdge = options.duoBarEdge;

    Object.assign(options, patch);

    if (patch.onStats) options.onStats = patch.onStats;
    if (patch.onScreenProject) options.onScreenProject = patch.onScreenProject;
    if (patch.onInteraction) options.onInteraction = patch.onInteraction;
    if (patch.onOrbitStateChange) options.onOrbitStateChange = patch.onOrbitStateChange;

    if (patch.interactive !== undefined) controls.enabled = patch.interactive;
    if (patch.handTilt === false) {
      tiltTargetX = 0;
      tiltTargetY = 0;
    }
    if (patch.showShadow !== undefined) {
      shadowMesh.visible = patch.showShadow;
      needsRender = true;
    }
    if (patch.showStage !== undefined) {
      studioStage.setVisible(patch.showStage);
      needsRender = true;
    }
    if (patch.stageOffsetX !== undefined) {
      viewOffsetXSpring.target = patch.stageOffsetX;
      needsRender = true;
    }
    if (patch.background !== undefined && patch.background !== prevBg) {
      scene.background = patch.background ? new THREE.Color(patch.background) : null;
      needsRender = true;
    }
    if (patch.lighting && patch.lighting !== prevLighting) {
      applyLightPreset(patch.lighting);
    }
    if (patch.powerState !== undefined && patch.powerState !== prevPower) {
      setPowerStateInternal(patch.powerState);
    }
    if (patch.previewMode !== undefined && patch.previewMode !== prevPreviewMode) {
      setPreviewModeInternal(patch.previewMode);
    }
    if (patch.volume !== undefined) {
      volume = Math.max(0, Math.min(1, patch.volume));
      if (activeVideoEl) activeVideoEl.volume = volume;
      hudDirty = true;
    }
    if (patch.silentMode !== undefined) {
      silentMode = patch.silentMode;
      hudDirty = true;
    }
    if (
      (patch.dynamicIsland !== undefined && patch.dynamicIsland !== prevIsland) ||
      (patch.liveActivity !== undefined && patch.liveActivity !== prevActivity)
    ) {
      syncIslandTargets();
      hudDirty = true;
    }
    if (
      patch.auditOverlay !== undefined ||
      patch.statusBarStyle !== undefined ||
      patch.locale !== undefined ||
      patch.appTitle !== undefined
    ) {
      hudDirty = true;
    }

    const modelChanged = patch.model !== undefined && patch.model !== prevModel;
    const finishChanged = patch.finish !== undefined && patch.finish !== prevFinish;
    const layoutChanged =
      (patch.layoutDirection !== undefined && patch.layoutDirection !== prevDir) ||
      (patch.duoBarEdge !== undefined && patch.duoBarEdge !== prevBarEdge);

    if (modelChanged) {
      rebuildDevice(options.model, false, true);
      setCameraPreset(options.cameraPreset, false);
    } else {
      if (finishChanged) {
        targetFinishSpec = getFinishSpec(spec, options.finish);
        needsRender = true;
      }

      if (patch.pose !== undefined && patch.pose !== prevPose && spec.isFoldable) {
        setPose(patch.pose, false);
      } else if (
        patch.foldAngle !== undefined &&
        patch.foldAngle !== prevFoldOpt &&
        spec.isFoldable &&
        !activeChoreo
      ) {
        targetFold = Math.max(0, Math.min(180, patch.foldAngle));
        if (activePose === 'flat-landscape' || activePose === 'book' || activePose === 'closed') {
          manualScrubWristFollow = true;
        }
        if (options.auditOverlay.foldRegion) {
          hudDirty = true;
        }
        needsRender = true;
      }

      // If user loads a Live Web URL on Duo while half-folded, auto-unfold flat to 180° so iframe shows!
      if (
        patch.source !== undefined &&
        patch.source.type === 'url' &&
        spec.isFoldable &&
        currentFold >= 28 &&
        currentFold <= 170
      ) {
        setPose('flat-landscape', false);
      }

      const needSampleReload = layoutChanged && options.source.type === 'sample';
      if (
        needSampleReload ||
        (patch.source !== undefined && (patch.source !== prevSource || patch.screenFit !== prevFit))
      ) {
        loadTextureForSource(options.source, spec, false);
        if (spec.isFoldable && !options.coverSource) {
          loadTextureForSource(options.source, spec, true);
        }
      }
      if (
        (layoutChanged && options.coverSource?.type === 'sample') ||
        (patch.coverSource !== undefined &&
          (patch.coverSource !== prevCover || patch.screenFit !== prevFit))
      ) {
        if (spec.isFoldable) {
          loadTextureForSource(options.coverSource ?? options.source, spec, true);
        }
      }
      if (patch.screenFit !== undefined && patch.screenFit !== prevFit && !patch.source) {
        loadTextureForSource(options.source, spec, false);
        if (spec.isFoldable) {
          loadTextureForSource(options.coverSource ?? options.source, spec, true);
        }
      }
      if (
        patch.showCutout !== undefined ||
        patch.reflection !== undefined ||
        patch.brightness !== undefined ||
        patch.foldBlurEnabled !== undefined ||
        layoutChanged
      ) {
        applyVisualTweaks();
      }
    }

    if (patch.cameraPreset !== undefined && !modelChanged) {
      setCameraPreset(patch.cameraPreset, false);
    }
    needsRender = true;
  };

  const captureSnapshot = async (snapOpts?: { scale?: number; background?: string | null }) => {
    const prevBg = scene.background;
    const prevStageVis = studioStage.group.visible;
    if (snapOpts?.background !== undefined) {
      scene.background = snapOpts.background ? new THREE.Color(snapOpts.background) : null;
      if (snapOpts.background === null) {
        studioStage.setVisible(false);
      }
    }
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png', 1.0);
    scene.background = prevBg;
    studioStage.setVisible(prevStageVis);
    renderer.render(scene, camera);
    return dataUrl;
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (longPressTimer) clearTimeout(longPressTimer);
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    window.removeEventListener('scroll', invalidateRect);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    controls.dispose();
    builtDevice?.dispose();
    deviceMaterials?.dispose();
    disposeMainTexture();
    disposeCoverTexture();
    disposeSwitcherTextures();
    mainHudCompositor.dispose();
    coverHudCompositor.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    shadowTex.dispose();
    studioStage.dispose();
    envTexture.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    update,
    setCameraPreset,
    setPose,
    playFoldDemo,
    pressPower,
    longPressPower,
    pressVolumeUp,
    pressVolumeDown,
    pressAction,
    pressCameraControl,
    setDynamicIsland,
    setPreviewMode: setPreviewModeInternal,
    resetCamera: () => setCameraPreset('hero', false),
    getCameraState: (): CameraState => ({
      position: [
        Number(camera.position.x.toFixed(3)),
        Number(camera.position.y.toFixed(3)),
        Number(camera.position.z.toFixed(3)),
      ],
      target: [
        Number(controls.target.x.toFixed(3)),
        Number(controls.target.y.toFixed(3)),
        Number(controls.target.z.toFixed(3)),
      ],
    }),
    setCameraState: (state: CameraState, instant = false) => {
      activeChoreo = null;
      startSphericalCameraTransition(
        new THREE.Vector3(...state.position),
        new THREE.Vector3(...state.target),
        0.65,
        instant
      );
    },
    captureSnapshot,
    getStats,
    dispose,
  };
}
