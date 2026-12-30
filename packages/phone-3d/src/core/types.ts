export type DeviceId =
  | 'iphone-duo'
  | 'iphone-18-pro'
  | 'iphone-18-pro-max'
  | 'iphone-17-air'
  | 'iphone-17-pro'
  | 'iphone-17-pro-max'
  | 'iphone-16';

export type LightingPreset = 'studio' | 'daylight' | 'dramatic' | 'dark';

export type CameraPreset = 'front' | 'quarter' | 'back' | 'side' | 'hinge' | 'hero';

/**
 * Official Apple HIG iPhone Duo device poses:
 * - closed: Folded shut (0°), outer 5.4" display facing user, vertical controls on edge
 * - tent: Partially folded (~64°) standing in inverted V on edges, outer display angled upward
 * - flat-landscape: Fully unfolded (180°) landscape inner display, vertical controls on edge
 * - book: Partially folded (~126°) vertical hinge like a book, center fold division region active
 * - flat-portrait: Fully unfolded (180°) rotated 90° portrait inner display, standard horizontal bars
 * - tabletop: Horizontal hinge folded (~112°) resting like a mini laptop on surface
 */
export type DuoPose =
  | 'closed'
  | 'tent'
  | 'flat-landscape'
  | 'book'
  | 'flat-portrait'
  | 'tabletop';

export type PowerState = 'on' | 'locked' | 'aod' | 'booting' | 'shutting-down' | 'off';

export type DynamicIslandMode = 'idle' | 'compact' | 'minimal' | 'expanded';

export type LiveActivityType = 'music' | 'timer' | 'delivery' | 'call';

export type LayoutDirection = 'ltr' | 'rtl';

export type StatusBarStyle = 'auto' | 'light' | 'dark' | 'hidden';

export type ScreenPreviewMode = 'app' | 'switcher' | 'keyboard';

export type DuoBarEdge = 'trailing' | 'leading';

export type HardwareButtonId =
  | 'power'
  | 'volume-up'
  | 'volume-down'
  | 'action'
  | 'camera-control';

export interface AuditOverlayOptions {
  /** Highlight Apple HIG safe area & vertical/horizontal bar placement */
  bars?: boolean;
  /** Highlight ReservedRegion.Kind.division (center fold / hinge region) */
  foldRegion?: boolean;
  /** Highlight ReservedRegion.Kind.occlusion (outer camera / inner UDC / Dynamic Island) */
  occlusions?: boolean;
  /** Simulate inner under-display camera active state on iPhone Duo */
  innerCameraActive?: boolean;
}

export interface DuoPoseSpec {
  id: DuoPose;
  label: string;
  zhLabel: string;
  arLabel: string;
  description: string;
  foldAngle: number;
  /** Euler rotation of device rig in radians [x, y, z] */
  rigRotation: [number, number, number];
  /** Vertical offset to keep edges naturally resting above contact plane */
  rigOffsetY: number;
  /** Recommended camera position & target for this pose */
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  /** Active display surface in this pose */
  activeSurface: 'outer' | 'inner';
  /** Apple HIG bar axis presentation in this pose */
  barAxis: 'vertical' | 'horizontal';
  /** Apple HIG horizontal size class */
  sizeClass: 'Compact' | 'Regular';
  /** Logical viewport dimensions in points */
  logicalPoints: string;
  /** Whether center hinge division ReservedRegion is active */
  hasFoldDivision: boolean;
}

export type ScreenFit = 'cover' | 'contain';

export type SampleScreenId = 'home' | 'settings' | 'showcase' | 'analytics';

export type MediaSource =
  | { type: 'sample'; id: SampleScreenId }
  | { type: 'image'; url: string; label?: string }
  | { type: 'video'; url: string; label?: string; muted?: boolean; loop?: boolean }
  | { type: 'url'; url: string; label?: string }
  | { type: 'color'; value: string };

export interface FinishSpec {
  id: string;
  label: string;
  swatch: string;
  frameColor: string;
  frameMetalness: number;
  frameRoughness: number;
  backColor: string;
  backRoughness: number;
  backMetalness: number;
  plateauColor: string;
  plateauRoughness: number;
  antennaColor: string;
  bezelColor: string;
  hingeColor?: string;
}

export interface CameraLensSpec {
  x: number;
  y: number;
  outerRadius: number;
  innerRadius: number;
  depth?: number;
}

export interface DeviceSpec {
  id: DeviceId;
  name: string;
  shortName: string;
  tagline: string;
  osLabel: string;
  isFoldable: boolean;
  /** Physical proportions in world units (1 world unit = 50 mm) */
  width: number;
  height: number;
  depth: number;
  cornerRadius: number;
  screenInset: number;
  screenCornerRadius: number;
  /** Physical screen pixel dimensions */
  screenPxWidth: number;
  screenPxHeight: number;
  /** Logical viewport width/height in points (@3x) */
  logicalPtWidth: number;
  logicalPtHeight: number;
  /** Cover screen specs (foldable only) */
  coverScreenPxWidth?: number;
  coverScreenPxHeight?: number;
  coverLogicalPtWidth?: number;
  coverLogicalPtHeight?: number;
  /** Dynamic island (standard / iPhone 18 compact) or punch-hole style */
  cutout: 'island' | 'island-compact' | 'punch-right' | 'none';
  cameraLayout: 'pro-plateau' | 'air-pill' | 'dual-vertical' | 'duo-bar';
  finishes: FinishSpec[];
  defaultFinishId: string;
  defaultFoldAngle?: number;
  /** Hinge width gap for foldable devices */
  hingeHalfGap?: number;
}

export interface DeviceInteractionEvent {
  type:
    | 'button-press'
    | 'power-change'
    | 'volume-change'
    | 'silent-change'
    | 'pose-change'
    | 'preview-mode-change'
    | 'island-change';
  button?: HardwareButtonId;
  powerState?: PowerState;
  volume?: number;
  silent?: boolean;
  pose?: DuoPose;
  previewMode?: ScreenPreviewMode;
  dynamicIsland?: DynamicIslandMode;
}

export interface PerfStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  foldAngle: number;
  zoom: number;
  foldBlur: number;
  powerState: PowerState;
  volume: number;
  pose?: DuoPose;
}

export interface PhoneEngineOptions {
  model?: DeviceId;
  finish?: string;
  source?: MediaSource;
  coverSource?: MediaSource;
  screenFit?: ScreenFit;
  lighting?: LightingPreset;
  cameraPreset?: CameraPreset;
  /** Official iPhone Duo pose preset */
  pose?: DuoPose;
  /** Fold opening angle in degrees: 0 (closed) -> 180 (completely flat open). Applies to foldable models. */
  foldAngle?: number;
  /** Device power & lock state */
  powerState?: PowerState;
  /** Active OS preview state: normal app, swipe-up App Switcher, or soft keyboard */
  previewMode?: ScreenPreviewMode;
  /** Top status bar overlay style (renders authentic iOS time/signal/battery over any media) */
  statusBarStyle?: StatusBarStyle;
  /** Layout reading direction inside the phone screen (Apple HIG LTR / RTL) */
  layoutDirection?: LayoutDirection;
  /** UI language for in-screen system elements (e.g. App Switcher label, keyboard layout) */
  locale?: string;
  /** App title displayed above the active card in App Switcher */
  appTitle?: string;
  /** Preferred vertical shared bar edge on iPhone Duo (asymmetric safe area testing) */
  duoBarEdge?: DuoBarEdge;
  /** System volume level (0..1) */
  volume?: number;
  /** Silent mode toggle (controlled via Action button) */
  silentMode?: boolean;
  /** Dynamic Island presentation state */
  dynamicIsland?: DynamicIslandMode;
  /** Live Activity scenario rendered inside Dynamic Island */
  liveActivity?: LiveActivityType;
  /** Apple HIG developer audit overlays rendered live on the 3D screen */
  auditOverlay?: AuditOverlayOptions;
  /** Show Dynamic Island / punch-hole cutout & subtle OLED reflection */
  showCutout?: boolean;
  /** Enable optical fold blur transition when closing/opening iPhone Duo (default true) */
  foldBlurEnabled?: boolean;
  /** Subtle glass reflection intensity (0..1) */
  reflection?: number;
  /** Screen brightness multiplier (0.2..1.35) */
  brightness?: number;
  /** Gentle idle levitation/float */
  autoRotate?: boolean;
  /** Subtle pointer-reactive hand-held parallax tilt */
  handTilt?: boolean;
  /** Enable mouse/touch orbit controls */
  interactive?: boolean;
  /** Allow clicking directly on 3D physical hardware buttons (default true) */
  hardwareInteractive?: boolean;
  /** Subtle tactile WebAudio click feedback on hardware button press */
  soundFeedback?: boolean;
  /** Background color (null = transparent) */
  background?: string | null;
  /** Show contact floor shadow */
  showShadow?: boolean;
  /** Show 3D studio spatial reference stage (floor dots & cyclorama dome) */
  showStage?: boolean;
  /** Horizontal camera frustum offset in CSS px (shifts device smoothly clear of side popovers) */
  stageOffsetX?: number;
  /** Telemetry callback */
  onStats?: (stats: PerfStats) => void;
  /** Called on every projected frame for the live iframe overlay homography */
  onScreenProject?: (projection: ScreenProjectionState) => void;
  /** Called when a user clicks a 3D hardware button or device state changes internally */
  onInteraction?: (event: DeviceInteractionEvent) => void;
  /** Called when user starts/stops dragging 3D orbit controls */
  onOrbitStateChange?: (orbiting: boolean) => void;
  /** Called when engine finishes initializing */
  onReady?: () => void;
}

export interface ScreenProjectionState {
  visible: boolean;
  /** Optional reason when the live iframe overlay is hidden */
  hiddenReason?: 'folded-bend' | 'switcher' | 'back-facing' | 'power-off';
  surface: 'main' | 'cover' | 'none';
  width: number;
  height: number;
  transform: string;
  opacity: number;
  borderRadius: string;
  /** Recommended top safe-area inset in CSS px to clear Dynamic Island / cutout */
  safeAreaTop: number;
  /** Current status bar style preference */
  statusBarStyle: StatusBarStyle;
  /** Current optical blur in px (synced for iframe mode during fold/lock transitions) */
  blurPx: number;
  /** Current OLED power visibility multiplier (0 = off, 1 = on) */
  screenOpacity: number;
  /** Screen cutout style for compositing realistic hardware chrome over live iframe */
  cutout: 'island' | 'island-compact' | 'punch-right' | 'none';
  /** Whether Dynamic Island/cutout chrome should be rendered on top of live iframe */
  showCutout: boolean;
  /** Reflection strength (0..1) for subtle Ceramic Shield glass sheen over live iframe */
  reflection: number;
}

export interface CameraState {
  position: [number, number, number];
  target: [number, number, number];
}

export interface PhoneEngineHandle {
  update(patch: Partial<PhoneEngineOptions>): void;
  setCameraPreset(preset: CameraPreset, instant?: boolean): void;
  setPose(pose: DuoPose, instant?: boolean): void;
  /** Play a choreographed open ↔ close continuity animation on iPhone Duo */
  playFoldDemo(): void;
  /** Short press side/power button: toggles Wake <-> Lock, or powers on if off */
  pressPower(): void;
  /** Long press side/power button: smoothly powers device off or boots it back on */
  longPressPower(): void;
  /** Press hardware Volume Up button (with tactile depression + iOS Volume HUD) */
  pressVolumeUp(): void;
  /** Press hardware Volume Down button (with tactile depression + iOS Volume HUD) */
  pressVolumeDown(): void;
  /** Press Action button (toggles Silent/Ring with Dynamic Island pill animation) */
  pressAction(): void;
  /** Press Camera Control button (subtle shutter flash & optic feedback) */
  pressCameraControl(): void;
  /** Trigger Dynamic Island mode transition with spring physics */
  setDynamicIsland(mode: DynamicIslandMode, activity?: LiveActivityType): void;
  /** Switch between normal app view, swipe-up App Switcher, and soft keyboard */
  setPreviewMode(mode: ScreenPreviewMode): void;
  resetCamera(): void;
  getCameraState(): CameraState;
  setCameraState(state: CameraState, instant?: boolean): void;
  captureSnapshot(options?: { scale?: number; background?: string | null }): Promise<string>;
  getStats(): PerfStats;
  dispose(): void;
}
