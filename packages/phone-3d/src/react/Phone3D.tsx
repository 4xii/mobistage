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
  const isFirstCameraPresetRef = useRef(true);
  const [projection, setProjection] = useState<ScreenProjectionState | null>(null);
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);

  const onStatsRef = useRef(onStats);
  onStatsRef.current = onStats;
  const onInteractionRef = useRef(onInteraction);
  onInteractionRef.current = onInteraction;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const isUrlMode = source.type === 'url';
  const isUrlModeRef = useRef(isUrlMode);
  isUrlModeRef.current = isUrlMode;
  const lastProjKeyRef = useRef<string>('');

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
      onScreenProject: (p) => {
        if (!isUrlModeRef.current) {
          if (lastProjKeyRef.current !== '') {
            lastProjKeyRef.current = '';
            setProjection(null);
          }
          return;
        }
        const key = p.visible
          ? `1|${p.surface}|${p.width}|${p.height}|${p.transform}|${p.opacity.toFixed(3)}|${p.blurPx}|${p.borderRadius}|${p.cutout}|${p.showCutout ? 1 : 0}|${p.reflection.toFixed(2)}`
          : `0|${p.hiddenReason ?? ''}`;
        if (key === lastProjKeyRef.current) return;
        lastProjKeyRef.current = key;
        setProjection(p);
      },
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
    if (isFirstCameraPresetRef.current) {
      isFirstCameraPresetRef.current = false;
      return;
    }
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
      getCameraState: () =>
        engineRef.current?.getCameraState() ?? {
          position: [0.58, 1.72, 10.2],
          target: [0, -0.18, 0],
        },
      setCameraState: (state, instant) => engineRef.current?.setCameraState(state, instant),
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
  const isFoldableSurface = model === 'iphone-duo';
  const isCoverSurface = projection?.surface === 'cover';
  const resolvedSafeAreaTop =
    typeof iframeSafeAreaTop === 'number'
      ? Math.max(0, iframeSafeAreaTop)
      : iframeSafeAreaTop
      ? projection?.safeAreaTop ?? 0
      : 0;
  const showIframeStatusBar =
    statusBarOverlay && resolvedSafeAreaTop > 0 && statusBarStyle !== 'hidden';
  // In URL mode, 'auto' defaults to light browser chrome (#ffffff + dark ink) to match real iOS Safari/in-app browsers.
  const useLightBrowserChrome = statusBarStyle !== 'light';
  const statusBarInk = useLightBrowserChrome ? '#111114' : '#f8fafc';
  const statusBarBg = useLightBrowserChrome ? '#ffffff' : '#14151a';
  const browserBarHeight = showIframeStatusBar ? 42 : 0;
  const chromeTopHeight = showIframeStatusBar
    ? resolvedSafeAreaTop + browserBarHeight
    : resolvedSafeAreaTop;
  const browserPillBg = useLightBrowserChrome ? '#f1f2f5' : 'rgba(255, 255, 255, 0.12)';
  const browserPillInk = useLightBrowserChrome ? '#111114' : '#f5f5f7';
  const browserIconInk = useLightBrowserChrome ? '#5c5f68' : 'rgba(255, 255, 255, 0.72)';
  const statusBarBottomBorder = useLightBrowserChrome
    ? '1px solid rgba(17, 17, 20, 0.08)'
    : '1px solid rgba(255, 255, 255, 0.10)';
  const displayUrlHost = (() => {
    if (source.type !== 'url') return '';
    try {
      return new URL(source.url).hostname.replace(/^www\./, '');
    } catch {
      return source.url.replace(/^https?:\/\//i, '').split('/')[0];
    }
  })();
  const showAuditBars = Boolean(auditOverlay?.bars);
  const showAuditFold = Boolean(auditOverlay?.foldRegion && isFoldableSurface && !isCoverSurface);
  const showAuditUdc = Boolean(
    auditOverlay?.innerCameraActive && isFoldableSurface && !isCoverSurface
  );
  const auditTopH = chromeTopHeight > 0 ? chromeTopHeight : isFoldableSurface ? 44 : 59;
  const auditBottomH = 34;

  const showIframeKeyboard =
    isUrlMode && previewMode === 'keyboard' && powerState === 'on';
  const isWideProjection = Boolean(
    projection && projection.width > projection.height * 1.05
  );
  const isArKeyboard = locale.startsWith('ar') || layoutDirection === 'rtl';
  const keyboardSuggestions = isArKeyboard
    ? ['مرحباً', 'شكراً', 'تمام']
    : locale.startsWith('zh')
    ? ['好的', '确认', '没问题']
    : ['The', 'Thanks', 'Looks good'];
  const keyboardRows = isArKeyboard
    ? [
        ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح'],
        ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك'],
        ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز'],
      ]
    : [
        ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
        ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
        ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
      ];
  const kbNumLabel = isArKeyboard ? '١٢٣' : '123';
  const kbSpaceLabel = isArKeyboard ? 'مسافة' : locale.startsWith('zh') ? '空格' : 'space';
  const kbReturnLabel = isArKeyboard ? 'تم' : locale.startsWith('zh') ? '完成' : 'done';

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
            pointerEvents:
              iframeInteractive && !isOrbiting && previewMode !== 'switcher' ? 'auto' : 'none',
            touchAction: iframeInteractive && previewMode !== 'switcher' ? 'auto' : 'none',
            backgroundColor: showIframeStatusBar ? statusBarBg : '#050507',
            boxShadow:
              previewMode === 'switcher'
                ? '0 0 0 1px rgba(255, 255, 255, 0.18)'
                : '0 0 0 1.5px #050507',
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
              top: chromeTopHeight > 0 ? `${chromeTopHeight}px` : '-1px',
              left: '-1px',
              width: 'calc(100% + 2px)',
              height:
                chromeTopHeight > 0
                  ? `calc(100% - ${chromeTopHeight}px + 1px)`
                  : 'calc(100% + 2px)',
              border: 'none',
              display: 'block',
              backgroundColor: showIframeStatusBar ? statusBarBg : 'transparent',
            }}
          />

          {showIframeStatusBar && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: `${chromeTopHeight}px`,
                background: statusBarBg,
                borderBottom: statusBarBottomBorder,
                color: statusBarInk,
                display: 'flex',
                flexDirection: 'column',
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
                pointerEvents: 'none',
              }}
            >
              {/* Status bar row */}
              <div
                style={{
                  height: `${resolvedSafeAreaTop}px`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding:
                    projection.cutout === 'punch-right'
                      ? '0 46px 0 26px'
                      : isCompactIsland
                      ? '0 34px 0 34px'
                      : '0 27px 0 27px',
                  paddingTop: projection.cutout === 'island' || isCompactIsland ? '4px' : '0px',
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  flexShrink: 0,
                }}
              >
                <span style={{ minWidth: 42, textAlign: 'center', lineHeight: 1 }}>9:41</span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    lineHeight: 1,
                  }}
                >
                  {/* 4-bar cellular signal */}
                  <svg width="18" height="12" viewBox="0 0 18 12" fill={statusBarInk} aria-hidden="true">
                    <rect x="0" y="7.5" width="3.1" height="4.5" rx="1" />
                    <rect x="4.8" y="5.2" width="3.1" height="6.8" rx="1" />
                    <rect x="9.6" y="2.8" width="3.1" height="9.2" rx="1" />
                    <rect x="14.4" y="0.5" width="3.1" height="11.5" rx="1" />
                  </svg>
                  {/* Wi-Fi arcs */}
                  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke={statusBarInk} strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                    <path d="M1.3 4.2C5.1 0.8 10.9 0.8 14.7 4.2" />
                    <path d="M3.8 6.9C6.2 4.7 9.8 4.7 12.2 6.9" />
                    <circle cx="8" cy="10.2" r="1.3" fill={statusBarInk} stroke="none" />
                  </svg>
                  {/* Battery */}
                  <svg width="27" height="13" viewBox="0 0 27 13" fill="none" aria-hidden="true">
                    <rect
                      x="0.75"
                      y="1"
                      width="22.5"
                      height="11"
                      rx="3.2"
                      stroke={statusBarInk}
                      strokeOpacity="0.45"
                      strokeWidth="1.3"
                    />
                    <rect x="2.8" y="3" width="18.4" height="7" rx="1.8" fill={statusBarInk} />
                    <rect
                      x="24.5"
                      y="4.4"
                      width="1.8"
                      height="4.2"
                      rx="0.9"
                      fill={statusBarInk}
                      fillOpacity="0.45"
                    />
                  </svg>
                </span>
              </div>

              {/* Compact iOS browser address bar */}
              <div
                style={{
                  height: `${browserBarHeight}px`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '0 14px 4px',
                  flexShrink: 0,
                }}
              >
                {/* Leading Share icon */}
                <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke={browserIconInk} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M10 3v9.5" />
                  <path d="M6.8 6.2 10 3l3.2 3.2" />
                  <path d="M5.5 9.5H4.8A1.8 1.8 0 0 0 3 11.3v4.4a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8v-4.4a1.8 1.8 0 0 0-1.8-1.8h-.7" />
                </svg>

                {/* Center hostname pill */}
                <div
                  style={{
                    flex: 1,
                    height: 30,
                    borderRadius: 999,
                    background: browserPillBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 14px',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: browserPillInk,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {displayUrlHost}
                  </span>
                </div>

                {/* Trailing More (•••) icon */}
                <svg width="19" height="19" viewBox="0 0 20 20" fill={browserIconInk} aria-hidden="true" style={{ flexShrink: 0 }}>
                  <circle cx="4.5" cy="10" r="1.45" />
                  <circle cx="10" cy="10" r="1.45" />
                  <circle cx="15.5" cy="10" r="1.45" />
                </svg>
              </div>
            </div>
          )}

          {(showAuditBars || showAuditFold || showAuditUdc) && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
              }}
            >
              {showAuditBars && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: `${auditTopH}px`,
                      background: 'rgba(0, 113, 227, 0.16)',
                      borderBottom: '1.5px dashed rgba(0, 113, 227, 0.85)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: `${auditBottomH}px`,
                      background: 'rgba(0, 113, 227, 0.16)',
                      borderTop: '1.5px dashed rgba(0, 113, 227, 0.85)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: `${auditTopH + 10}px`,
                      left: 14,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: 'rgba(12, 14, 18, 0.84)',
                      border: '1px solid #0071e3',
                      color: '#fff',
                      fontSize: 10.5,
                      fontWeight: 600,
                      letterSpacing: '0.01em',
                    }}
                  >
                    {`Safe Area · ${layoutDirection.toUpperCase()} · ${Math.round(projection.width)}×${Math.round(projection.height)} pt`}
                  </div>
                </>
              )}

              {showAuditFold && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 22,
                      background: 'rgba(255, 159, 10, 0.16)',
                      borderLeft: '1.5px dashed rgba(255, 159, 10, 0.85)',
                      borderRight: '1.5px dashed rgba(255, 159, 10, 0.85)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: `${auditTopH + 10}px`,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: 'rgba(12, 14, 18, 0.84)',
                      border: '1px solid #ff9f0a',
                      color: '#fff',
                      fontSize: 10.5,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {`.division · ${Math.round(foldAngle ?? 180)}°`}
                  </div>
                </>
              )}

              {showAuditUdc && (
                <div
                  style={{
                    position: 'absolute',
                    top: 18,
                    left: '60.5%',
                    transform: 'translateX(-50%)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      border: '1.5px dashed rgba(48, 209, 88, 0.85)',
                      display: 'grid',
                      placeItems: 'center',
                      background: 'rgba(4, 4, 6, 0.55)',
                    }}
                  >
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background:
                          'radial-gradient(circle at 35% 35%, #3658a6 0%, #0b1020 55%, #040406 100%)',
                      }}
                    />
                  </div>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: 'rgba(12, 14, 18, 0.84)',
                      border: '1px solid #30d158',
                      color: '#fff',
                      fontSize: 10.5,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    UDC Camera
                  </span>
                </div>
              )}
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
                left: 0,
                right: 0,
                bottom: 0,
                height: isWideProjection ? '42%' : '34.5%',
                background: 'linear-gradient(180deg, rgba(222, 225, 232, 0.96) 0%, rgba(204, 208, 218, 0.98) 100%)',
                backdropFilter: 'blur(20px)',
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                borderTop: '1px solid rgba(255, 255, 255, 0.72)',
                display: 'flex',
                flexDirection: 'column',
                padding: isWideProjection ? '0 24px 20px' : '0 5px 22px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
                pointerEvents: 'none',
                transform: showIframeKeyboard ? 'translateY(0)' : 'translateY(105%)',
                opacity: showIframeKeyboard ? 1 : 0,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
              }}
              aria-hidden={!showIframeKeyboard}
            >
              {/* Predictive suggestion strip */}
              <div
                style={{
                  height: 36,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                {keyboardSuggestions.map((word, idx) => (
                  <span
                    key={word}
                    style={{
                      textAlign: 'center',
                      fontSize: 14,
                      color: 'rgba(17, 17, 20, 0.86)',
                      borderLeft: idx > 0 ? '1px solid rgba(17, 17, 20, 0.12)' : 'none',
                      lineHeight: '18px',
                    }}
                  >
                    {word}
                  </span>
                ))}
              </div>

              {/* Key rows */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: isWideProjection ? 7 : 9,
                  paddingTop: 4,
                  direction: 'ltr',
                }}
              >
                {keyboardRows.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'stretch',
                      justifyContent: 'center',
                      gap: isWideProjection ? 6 : 5,
                      padding: rIdx === 1 ? '0 16px' : 0,
                    }}
                  >
                    {rIdx === 2 && (
                      <div
                        style={{
                          minWidth: 38,
                          flex: 1.2,
                          borderRadius: 6,
                          background: 'rgba(174, 179, 190, 0.92)',
                          boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 15,
                          color: '#111114',
                        }}
                      >
                        ⇧
                      </div>
                    )}
                    {row.map((ch) => (
                      <div
                        key={ch}
                        style={{
                          flex: 1,
                          maxWidth: rIdx === 2 ? undefined : '10%',
                          borderRadius: 6,
                          background: 'rgba(255, 255, 255, 0.96)',
                          boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 18,
                          color: '#111114',
                        }}
                      >
                        {ch}
                      </div>
                    ))}
                    {rIdx === 2 && (
                      <div
                        style={{
                          minWidth: 38,
                          flex: 1.2,
                          borderRadius: 6,
                          background: 'rgba(174, 179, 190, 0.92)',
                          boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 15,
                          color: '#111114',
                        }}
                      >
                        ⌫
                      </div>
                    )}
                  </div>
                ))}

                {/* Bottom row: 123 / Space / Return (mirrored for RTL) */}
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'stretch',
                    gap: isWideProjection ? 6 : 5,
                    flexDirection: isArKeyboard ? 'row-reverse' : 'row',
                  }}
                >
                  <div
                    style={{
                      flex: 1.2,
                      borderRadius: 6,
                      background: 'rgba(174, 179, 190, 0.92)',
                      boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#111114',
                    }}
                  >
                    {kbNumLabel}
                  </div>
                  <div
                    style={{
                      flex: 3.6,
                      borderRadius: 6,
                      background: 'rgba(255, 255, 255, 0.96)',
                      boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 14,
                      color: '#111114',
                    }}
                  >
                    {kbSpaceLabel}
                  </div>
                  <div
                    style={{
                      flex: 1.2,
                      borderRadius: 6,
                      background: '#007aff',
                      boxShadow: '0 1px 1.5px rgba(0,0,0,0.16)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#ffffff',
                    }}
                  >
                    {kbReturnLabel}
                  </div>
                </div>
              </div>
            </div>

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
