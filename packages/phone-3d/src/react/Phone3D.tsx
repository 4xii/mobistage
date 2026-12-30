import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { createPhoneEngine } from '../core/PhoneEngine';
import type {
  AuditOverlayOptions,
  CameraPreset,
  DeviceId,
  DeviceInteractionEvent,
  DuoBarEdge,
  DuoPose,
  DynamicIslandMode,
  LayoutDirection,
  LightingPreset,
  LiveActivityType,
  MediaSource,
  PerfStats,
  PhoneEngineHandle,
  PowerState,
  ScreenFit,
  ScreenPreviewMode,
  ScreenProjectionState,
  StatusBarStyle,
} from '../core/types';

export interface Phone3DProps {
  /** Device hardware preset */
  model?: DeviceId;
  /** Official Apple finish id */
  finish?: string;
  /** Screen content: built-in sample, image URL/dataURL, video URL, solid color, or live interactive web URL */
  source?: MediaSource;
  /** Optional separate cover display source for foldable devices */
  coverSource?: MediaSource;
  /** Aspect fitting mode for images & videos */
  screenFit?: ScreenFit;
  /** Procedural studio lighting preset */
  lighting?: LightingPreset;
  /** Camera angle preset */
  cameraPreset?: CameraPreset;
  /** Official Apple HIG iPhone Duo device pose */
  pose?: DuoPose;
  /** Fold opening angle in degrees: 0 (closed) -> 180 (flat open) */
  foldAngle?: number;
  /** Device power & lock state */
  powerState?: PowerState;
  /** Active screen preview state: normal app, swipe-up App Switcher, or soft keyboard */
  previewMode?: ScreenPreviewMode;
  /** Top status bar overlay style */
  statusBarStyle?: StatusBarStyle;
  /** Layout reading direction inside phone screen (Apple HIG LTR / RTL) */
  layoutDirection?: LayoutDirection;
  /** Active locale for in-screen system elements */
  locale?: string;
  /** App title shown above foreground card in App Switcher */
  appTitle?: string;
  /** Preferred vertical shared bar edge on iPhone Duo */
  duoBarEdge?: DuoBarEdge;
  /** System volume level (0..1) */
  volume?: number;
  /** Silent mode state */
  silentMode?: boolean;
  /** Dynamic Island presentation state */
  dynamicIsland?: DynamicIslandMode;
  /** Live Activity scenario shown inside Dynamic Island */
  liveActivity?: LiveActivityType;
  /** Apple HIG developer audit overlays rendered live on the 3D display */
  auditOverlay?: AuditOverlayOptions;
  /** Show Dynamic Island / camera punch-hole cutout */
  showCutout?: boolean;
  /** Enable real-time GPU optical fold blur transition on iPhone Duo */
  foldBlurEnabled?: boolean;
  /** Front glass specular reflection (0..1) */
  reflection?: number;
  /** OLED emissive brightness multiplier (0.2..1.35) */
  brightness?: number;
  /** Gentle idle spin */
  autoRotate?: boolean;
  /** Subtle pointer-reactive hand-held parallax tilt */
  handTilt?: boolean;
  /** Allow mouse/touch orbit dragging */
  interactive?: boolean;
  /** Allow direct clicking on 3D physical hardware side buttons */
  hardwareInteractive?: boolean;
  /** Subtle tactile WebAudio click feedback */
  soundFeedback?: boolean;
  /** Canvas background hex color (null = transparent) */
  background?: string | null;
  /** Soft ground contact shadow */
  showShadow?: boolean;
  /** 3D studio spatial reference stage (floor dots & cyclorama dome) */
  showStage?: boolean;
  /** Horizontal camera frustum offset in CSS px to shift device clear of side popovers */
  stageOffsetX?: number;
  /** Enable pointer interaction directly inside embedded live URL iframe */
  iframeInteractive?: boolean;
  /** Reserve top safe-area inset above live URL iframe (true = device default, number = custom px) */
  iframeSafeAreaTop?: boolean | number;
  /** Render a minimal iOS status bar (time/signal/battery) inside the reserved safe area */
  statusBarOverlay?: boolean;
  /** Telemetry callback (~2Hz) */
  onStats?: (stats: PerfStats) => void;
  /** Fires when user clicks 3D hardware buttons or performs on-screen gestures */
  onInteraction?: (event: DeviceInteractionEvent) => void;
  /** Called once the WebGL engine is mounted */
  onReady?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export const Phone3D = forwardRef<PhoneEngineHandle, Phone3DProps>(function Phone3D(
  {
    model = 'iphone-duo',
    finish,
    source = { type: 'sample', id: 'home' },
    coverSource,
    screenFit = 'cover',
    lighting = 'studio',
    cameraPreset = 'hero',
    pose = 'book',
    foldAngle,
    powerState = 'on',
    previewMode = 'app',
    statusBarStyle = 'auto',
    layoutDirection = 'ltr',
    locale = 'zh-CN',
    appTitle = '',
    duoBarEdge = 'trailing',
    volume = 0.62,
    silentMode = false,
    dynamicIsland = 'idle',
    liveActivity = 'music',
    auditOverlay,
    showCutout = true,
    foldBlurEnabled = true,
    reflection = 0.42,
    brightness = 1.0,
    autoRotate = false,
    handTilt = false,
    interactive = true,
    hardwareInteractive = true,
    soundFeedback = true,
    background = null,
    showShadow = true,
    showStage = true,
    stageOffsetX = 0,
    iframeInteractive = false,
    iframeSafeAreaTop = false,
    statusBarOverlay = false,
    onStats,
    onInteraction,
    onReady,
    className,
    style,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PhoneEngineHandle | null>(null);
  const [projection, setProjection] = useState<ScreenProjectionState | null>(null);
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);

  const onStatsRef = useRef(onStats);
  onStatsRef.current = onStats;
  const onInteractionRef = useRef(onInteraction);
  onInteractionRef.current = onInteraction;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const isUrlMode = source.type === 'url';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = createPhoneEngine(el, {
      model,
      finish,
      source,
      coverSource,
      screenFit,
      lighting,
      cameraPreset,
      pose,
      foldAngle,
      powerState,
      previewMode,
      statusBarStyle,
      layoutDirection,
      locale,
      appTitle,
      duoBarEdge,
      volume,
      silentMode,
      dynamicIsland,
      liveActivity,
      auditOverlay,
      showCutout,
      foldBlurEnabled,
      reflection,
      brightness,
      autoRotate,
      handTilt,
      interactive,
      hardwareInteractive,
      soundFeedback,
      background,
      showShadow,
      showStage,
      stageOffsetX,
      onStats: (s) => onStatsRef.current?.(s),
      onInteraction: (ev) => onInteractionRef.current?.(ev),
      onOrbitStateChange: (orbiting) => setIsOrbiting(orbiting),
      onReady: () => onReadyRef.current?.(),
      onScreenProject: (p) => setProjection(p),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.update({
      model,
      finish,
      source,
      coverSource,
      screenFit,
      lighting,
      pose,
      foldAngle,
      powerState,
      previewMode,
      statusBarStyle,
      layoutDirection,
      locale,
      appTitle,
      duoBarEdge,
      volume,
      silentMode,
      dynamicIsland,
      liveActivity,
      auditOverlay,
      showCutout,
      foldBlurEnabled,
      reflection,
      brightness,
      autoRotate,
      handTilt,
      interactive,
      hardwareInteractive,
      soundFeedback,
      background,
      showShadow,
      showStage,
      stageOffsetX,
    });
  }, [
    model,
    finish,
    source,
    coverSource,
    screenFit,
    lighting,
    pose,
    foldAngle,
    powerState,
    previewMode,
    statusBarStyle,
    layoutDirection,
    locale,
    appTitle,
    duoBarEdge,
    volume,
    silentMode,
    dynamicIsland,
    liveActivity,
    auditOverlay,
    showCutout,
    foldBlurEnabled,
    reflection,
    brightness,
    autoRotate,
    handTilt,
    interactive,
    hardwareInteractive,
    soundFeedback,
    background,
    showShadow,
    showStage,
    stageOffsetX,
  ]);

  useEffect(() => {
    engineRef.current?.setCameraPreset(cameraPreset, false);
  }, [cameraPreset]);

  useImperativeHandle(
    ref,
    () => ({
      update: (patch) => engineRef.current?.update(patch),
      setCameraPreset: (preset, instant) => engineRef.current?.setCameraPreset(preset, instant),
      setPose: (nextPose, instant) => engineRef.current?.setPose(nextPose, instant),
      playFoldDemo: () => engineRef.current?.playFoldDemo(),
      pressPower: () => engineRef.current?.pressPower(),
      longPressPower: () => engineRef.current?.longPressPower(),
      pressVolumeUp: () => engineRef.current?.pressVolumeUp(),
      pressVolumeDown: () => engineRef.current?.pressVolumeDown(),
      pressAction: () => engineRef.current?.pressAction(),
      pressCameraControl: () => engineRef.current?.pressCameraControl(),
      setDynamicIsland: (mode, act) => engineRef.current?.setDynamicIsland(mode, act),
      setPreviewMode: (mode) => engineRef.current?.setPreviewMode(mode),
      resetCamera: () => engineRef.current?.resetCamera(),
      captureSnapshot: (opts) =>
        engineRef.current?.captureSnapshot(opts) ?? Promise.resolve(''),
      getStats: () =>
        engineRef.current?.getStats() ?? {
          fps: 0,
          drawCalls: 0,
          triangles: 0,
          geometries: 0,
          textures: 0,
          foldAngle: 180,
          zoom: 1,
          foldBlur: 0,
          powerState: 'on',
          volume: 0.62,
        },
      dispose: () => engineRef.current?.dispose(),
    }),
    []
  );

  const isCompactIsland = projection?.cutout === 'island-compact';
  const resolvedSafeAreaTop =
    typeof iframeSafeAreaTop === 'number'
      ? Math.max(0, iframeSafeAreaTop)
      : iframeSafeAreaTop
      ? projection?.safeAreaTop ?? 0
      : 0;
  const showIframeStatusBar =
    statusBarOverlay && resolvedSafeAreaTop > 0 && statusBarStyle !== 'hidden';
  const statusBarInk = statusBarStyle === 'dark' ? '#0f172a' : '#f8fafc';
  const statusBarBg =
    statusBarStyle === 'dark' ? 'rgba(255, 255, 255, 0.96)' : 'rgba(5, 5, 7, 0.96)';

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
        ...style,
      }}
    >
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          cursor: interactive ? 'grab' : 'default',
        }}
      />

      {/* Exact-Point Projective CSS3D Live Web Overlay with Point-Accurate Hardware Chrome */}
      {isUrlMode && projection?.visible && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${projection.width}px`,
            height: `${projection.height}px`,
            transformOrigin: '0 0',
            transform: projection.transform,
            opacity: projection.opacity,
            borderRadius: projection.borderRadius,
            clipPath: `inset(0 round ${projection.borderRadius})`,
            overflow: 'hidden',
            isolation: 'isolate',
            pointerEvents: iframeInteractive && !isOrbiting ? 'auto' : 'none',
            touchAction: iframeInteractive ? 'auto' : 'none',
            backgroundColor: '#050507',
            boxShadow: '0 0 0 1.5px #050507',
            filter: projection.blurPx > 0 ? `blur(${projection.blurPx}px)` : undefined,
            willChange: 'transform, opacity, filter',
          }}
        >
          <iframe
            src={source.url}
            title={source.label || 'Live Web Preview'}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            style={{
              position: 'absolute',
              top: resolvedSafeAreaTop > 0 ? `${resolvedSafeAreaTop}px` : '-1px',
              left: '-1px',
              width: 'calc(100% + 2px)',
              height:
                resolvedSafeAreaTop > 0
                  ? `calc(100% - ${resolvedSafeAreaTop}px + 1px)`
                  : 'calc(100% + 2px)',
              border: 'none',
              display: 'block',
              backgroundColor: 'transparent',
            }}
          />

          {showIframeStatusBar && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: `${resolvedSafeAreaTop}px`,
                background: statusBarBg,
                color: statusBarInk,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 24px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: '-0.01em',
                pointerEvents: 'none',
              }}
            >
              <span>9:41</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: 11, letterSpacing: '0.02em' }}>5G</span>
                <span
                  style={{
                    width: 22,
                    height: 11,
                    borderRadius: 3,
                    border: `1.5px solid ${statusBarInk}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: 1.5,
                    opacity: 0.9,
                  }}
                >
                  <span
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 1.2,
                      background: statusBarInk,
                    }}
                  />
                </span>
              </span>
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              borderRadius: projection.borderRadius,
              boxShadow: 'inset 0 0 0 1.5px #050507',
              background: `linear-gradient(128deg, rgba(255,255,255,${(projection.reflection * 0.10).toFixed(3)}) 0%, rgba(255,255,255,0) 34%, rgba(255,255,255,0) 68%, rgba(210,232,255,${(projection.reflection * 0.06).toFixed(3)}) 100%)`,
            }}
          >
            {projection.showCutout &&
              (projection.cutout === 'island' || projection.cutout === 'island-compact') && (
                <div
                  style={{
                    position: 'absolute',
                    top: 11,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: isCompactIsland ? 84 : 126,
                    height: isCompactIsland ? 32 : 37,
                    borderRadius: 999,
                    background: '#040406',
                    boxShadow: '0 1px 6px rgba(0,0,0,0.36), inset 0 0 0 1px rgba(255,255,255,0.09)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    paddingRight: isCompactIsland ? 9 : 11,
                  }}
                >
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background:
                        'radial-gradient(circle at 35% 35%, #4b74c9 0%, #141e3a 52%, #05070e 100%)',
                      boxShadow: 'inset 0 0 2px rgba(180,220,255,0.55)',
                    }}
                  />
                </div>
              )}

            {projection.showCutout && projection.cutout === 'punch-right' && (
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  right: 18,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#040406',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 0 0 1px rgba(255,255,255,0.08)',
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background:
                      'radial-gradient(circle at 35% 35%, #4b74c9 0%, #101933 60%, #040406 100%)',
                  }}
                />
              </div>
            )}

            <div
              style={{
                position: 'absolute',
                bottom: 8,
                left: '50%',
                transform: 'translateX(-50%)',
                width: Math.min(140, Math.round(projection.width * 0.35)),
                height: 5,
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.78)',
                mixBlendMode: 'difference',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
});
