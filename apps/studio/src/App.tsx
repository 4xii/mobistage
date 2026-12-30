import React, { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import {
  PhoneStage,
  getDeviceSpec,
  getDuoPoseSpec,
  type AuditOverlayOptions,
  type CameraPreset,
  type DeviceId,
  type DeviceInteractionEvent,
  type DuoBarEdge,
  type DuoPose,
  type DynamicIslandMode,
  type LayoutDirection,
  type LightingPreset,
  type LiveActivityType,
  type MediaSource,
  type PhoneEngineHandle,
  type PhoneStageProps,
  type PowerState,
  type ScreenFit,
  type ScreenPreviewMode,
  type StatusBarStyle,
} from 'mobistage';
import { LOCALE_OPTIONS, STRINGS, type LocaleId } from './i18n';
import { TopBar } from './components/TopBar';
import { DuoFoldTrack } from './components/DuoFoldTrack';
import { CodeExportModal } from './components/CodeExportModal';
import { buildShareUrl, parseShareParams } from './shareState';

export const App: React.FC = () => {
  const phoneRef = useRef<PhoneEngineHandle | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const sharedInitRef = useRef(
    typeof window !== 'undefined' ? parseShareParams(window.location.search) : {}
  );
  const initialShared = sharedInitRef.current;
  const pendingCameraRestoreRef = useRef(initialShared.camera);

  const initialModel: DeviceId = initialShared.model ?? 'iphone-duo';
  const initialSpec = getDeviceSpec(initialModel);
  const initialPose: DuoPose = initialShared.pose ?? 'book';
  const initialFoldAngle: number =
    initialShared.foldAngle ?? getDuoPoseSpec(initialPose).foldAngle;

  const [locale, setLocale] = useState<LocaleId>(initialShared.locale ?? 'zh-CN');
  const [layoutDirection, setLayoutDirection] = useState<LayoutDirection>(
    initialShared.layoutDirection ??
      LOCALE_OPTIONS.find((o) => o.id === (initialShared.locale ?? 'zh-CN'))?.defaultDir ??
      'ltr'
  );
  const strings = STRINGS[locale];

  const [model, setModel] = useState<DeviceId>(initialModel);
  const spec = getDeviceSpec(model);

  const [finishId, setFinishId] = useState<string>(
    initialShared.finish ?? initialSpec.defaultFinishId
  );
  const [source, setSource] = useState<MediaSource>(
    initialShared.source ?? { type: 'sample', id: 'home' }
  );
  const [coverSource, setCoverSource] = useState<MediaSource | undefined>(undefined);
  const [screenFit, setScreenFit] = useState<ScreenFit>(initialShared.screenFit ?? 'cover');

  const [backdrop, setBackdrop] = useState<NonNullable<PhoneStageProps['backdrop']>>(
    initialShared.backdrop ?? 'light'
  );
  const lighting: LightingPreset = backdrop === 'dark' ? 'dark' : 'studio';
  const [showShadow, setShowShadow] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(
    initialShared.cameraPreset ?? 'hero'
  );

  const [pose, setPose] = useState<DuoPose>(initialPose);
  const [foldAngle, setFoldAngle] = useState<number>(initialFoldAngle);
  const [duoBarEdge, setDuoBarEdge] = useState<DuoBarEdge>('trailing');
  const [foldBlurEnabled, setFoldBlurEnabled] = useState<boolean>(true);

  const [powerState, setPowerState] = useState<PowerState>('on');
  const [previewMode, setPreviewMode] = useState<ScreenPreviewMode>('app');
  const [statusBarStyle, setStatusBarStyle] = useState<StatusBarStyle>(
    initialShared.statusBarStyle ?? 'auto'
  );
  const [dynamicIsland, setDynamicIsland] = useState<DynamicIslandMode>('idle');
  const [liveActivity, setLiveActivity] = useState<LiveActivityType>('music');
  const [auditOverlay, setAuditOverlay] = useState<AuditOverlayOptions>({
    bars: false,
    foldRegion: false,
    innerCameraActive: false,
  });

  const [iframeInteractive, setIframeInteractive] = useState<boolean>(
    initialShared.source?.type === 'url'
  );
  const [codeModalOpen, setCodeModalOpen] = useState<boolean>(false);
  const [openPopoverSide, setOpenPopoverSide] = useState<'start' | 'end' | null>(null);
  const [stageDragOver, setStageDragOver] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const isDarkUi = backdrop === 'dark';

  // Sync HTML dir & lang attributes for true browser-level RTL mirroring
  useEffect(() => {
    document.documentElement.dir = layoutDirection;
    document.documentElement.lang = locale;
  }, [layoutDirection, locale]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 1900);
  }, []);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Concise keyboard shortcuts: F (Fold/Unfold Duo), R (Reset Camera), S (App Switcher), K (Keyboard)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        if (spec.isFoldable) {
          e.preventDefault();
          phoneRef.current?.playFoldDemo();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setCameraPreset('hero');
        phoneRef.current?.resetCamera();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setPreviewMode((cur) => (cur === 'switcher' ? 'app' : 'switcher'));
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setPreviewMode((cur) => (cur === 'keyboard' ? 'app' : 'keyboard'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spec.isFoldable]);

  const handleChangeLocale = (nextLocale: LocaleId) => {
    setLocale(nextLocale);
    const meta = LOCALE_OPTIONS.find((o) => o.id === nextLocale);
    if (meta) {
      setLayoutDirection(meta.defaultDir);
    }
  };

  const handleSelectModel = (id: DeviceId) => {
    const nextSpec = getDeviceSpec(id);
    setModel(id);
    setFinishId(nextSpec.defaultFinishId);
    if (nextSpec.isFoldable) {
      setPose('book');
      setFoldAngle(getDuoPoseSpec('book').foldAngle);
      setDynamicIsland('idle');
    }
    setCameraPreset('hero');
    setIframeInteractive(source.type === 'url');
  };

  const handleSelectPose = (nextPose: DuoPose) => {
    const pSpec = getDuoPoseSpec(nextPose);
    setPose(nextPose);
    setFoldAngle(pSpec.foldAngle);
    setCameraPreset('hero');
    phoneRef.current?.setPose(nextPose, false);
  };

  const handleInteraction = useCallback(
    (ev: DeviceInteractionEvent) => {
      if (ev.type === 'power-change' && ev.powerState) {
        setPowerState(ev.powerState);
      } else if (ev.type === 'pose-change' && ev.pose) {
        setPose(ev.pose);
        setFoldAngle(getDuoPoseSpec(ev.pose).foldAngle);
      } else if (ev.type === 'preview-mode-change' && ev.previewMode) {
        setPreviewMode(ev.previewMode);
        showToast(
          ev.previewMode === 'switcher' ? strings.toastSwitcherOn : strings.toastSwitcherOff
        );
      } else if (ev.type === 'island-change' && ev.dynamicIsland) {
        setDynamicIsland(ev.dynamicIsland);
      }
    },
    [showToast, strings.toastSwitcherOff, strings.toastSwitcherOn]
  );

  const handleUploadFile = useCallback(
    (file: File, target: 'main' | 'cover') => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      const isVideo = file.type.startsWith('video/');
      const media: MediaSource = isVideo
        ? { type: 'video', url, label: file.name, muted: true, loop: true }
        : { type: 'image', url, label: file.name };

      if (target === 'cover') {
        setCoverSource(media);
        showToast(`${strings.toastLoadedCover}: ${file.name}`);
      } else {
        setSource(media);
        setIframeInteractive(false);
        showToast(`${strings.toastLoaded}: ${file.name}`);
      }
    },
    [showToast, strings.toastLoaded, strings.toastLoadedCover]
  );

  const handleSnapshot = async () => {
    const dataUrl = await phoneRef.current?.captureSnapshot({
      background: backdrop === 'transparent' ? null : undefined,
    });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `${model}-${finishId}.png`;
    link.href = dataUrl;
    link.click();
    showToast(strings.toastSnapshot);
  };

  const handleShare = async () => {
    const camera = phoneRef.current?.getCameraState();
    const shareUrl = buildShareUrl({
      model,
      finish: finishId,
      source,
      screenFit,
      backdrop,
      cameraPreset,
      camera,
      isFoldable: spec.isFoldable,
      pose,
      foldAngle,
      statusBarStyle,
      layoutDirection,
      locale,
    });

    try {
      window.history.replaceState(null, '', shareUrl);
    } catch {
      // Ignore if running in restricted context
    }

    const isLocalMedia = source.type === 'image' || source.type === 'video';
    const message = isLocalMedia
      ? strings.toastShareLocalMedia
      : strings.toastShareCopied;

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(message);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      showToast(message);
    }
  };

  const activeAppTitle =
    source.type === 'image' || source.type === 'video'
      ? (source.label || strings.appPreviewTitle).replace(/\.[^.]+$/, '')
      : source.type === 'url'
      ? (() => {
          try {
            return new URL(source.url).hostname.replace(/^www\./, '');
          } catch {
            return strings.appPreviewTitle;
          }
        })()
      : strings.appPreviewTitle;

  const isCoverActive = spec.isFoldable && (pose === 'tent' || foldAngle < 25);

  // Smoothly shift the 3D camera frustum away from any open topbar popover so it never overlaps the phone
  const popoverShiftSign = layoutDirection === 'rtl' ? -1 : 1;
  const stageOffsetX =
    typeof window !== 'undefined' && window.innerWidth <= 680
      ? 0
      : openPopoverSide === 'end'
      ? 148 * popoverShiftSign
      : openPopoverSide === 'start'
      ? -136 * popoverShiftSign
      : 0;

  return (
    <div className={`studio-root ${isDarkUi ? 'is-dark' : ''}`} dir={layoutDirection}>
      <TopBar
        spec={spec}
        finishId={finishId}
        isCoverActive={isCoverActive}
        onPopoverSideChange={setOpenPopoverSide}
        onSelectModel={handleSelectModel}
        onChangeFinish={setFinishId}
        source={source}
        coverSource={coverSource}
        screenFit={screenFit}
        iframeInteractive={iframeInteractive}
        onChangeSource={(src) => {
          setSource(src);
          setIframeInteractive(src.type === 'url');
        }}
        onChangeCoverSource={setCoverSource}
        onChangeScreenFit={setScreenFit}
        onToggleIframeInteractive={() => setIframeInteractive((v) => !v)}
        onUploadFile={handleUploadFile}
        previewMode={previewMode}
        onChangePreviewMode={(nextMode) => {
          setPreviewMode(nextMode);
          phoneRef.current?.setPreviewMode(nextMode);
        }}
        powerState={powerState}
        onToggleLock={() =>
          setPowerState((cur) => (cur === 'locked' ? 'on' : 'locked'))
        }
        statusBarStyle={statusBarStyle}
        onChangeStatusBarStyle={setStatusBarStyle}
        dynamicIsland={dynamicIsland}
        onChangeDynamicIsland={(mode) => {
          setDynamicIsland(mode);
          phoneRef.current?.setDynamicIsland(mode, liveActivity);
        }}
        liveActivity={liveActivity}
        onChangeLiveActivity={(act) => {
          setLiveActivity(act);
          phoneRef.current?.setDynamicIsland(
            dynamicIsland === 'idle' ? 'compact' : dynamicIsland,
            act
          );
        }}
        duoBarEdge={duoBarEdge}
        onChangeDuoBarEdge={setDuoBarEdge}
        foldBlurEnabled={foldBlurEnabled}
        onToggleFoldBlur={() => setFoldBlurEnabled((v) => !v)}
        auditOverlay={auditOverlay}
        onChangeAuditOverlay={(patch) =>
          setAuditOverlay((prev) => ({ ...prev, ...patch }))
        }
        cameraPreset={cameraPreset}
        onToggleViewAngle={() => {
          const next: CameraPreset = cameraPreset === 'front' ? 'hero' : 'front';
          setCameraPreset(next);
          phoneRef.current?.setCameraPreset(next, false);
        }}
        locale={locale}
        layoutDirection={layoutDirection}
        onChangeLocale={handleChangeLocale}
        onChangeDirection={setLayoutDirection}
        backdrop={backdrop}
        isDarkUi={isDarkUi}
        showShadow={showShadow}
        onChangeBackdrop={setBackdrop}
        onToggleShadow={() => setShowShadow((v) => !v)}
        onSnapshot={handleSnapshot}
        onShare={handleShare}
        onOpenCode={() => setCodeModalOpen(true)}
        strings={strings}
      />

      <main
        className="stage-area"
        onDoubleClick={() => {
          setCameraPreset('hero');
          phoneRef.current?.resetCamera();
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setStageDragOver(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setStageDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setStageDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
            handleUploadFile(file, 'main');
          }
        }}
      >
        <PhoneStage
          ref={phoneRef}
          model={model}
          finish={finishId}
          source={source}
          coverSource={coverSource}
          screenFit={screenFit}
          lighting={lighting}
          backdrop={backdrop}
          cameraPreset={cameraPreset}
          pose={spec.isFoldable ? pose : undefined}
          foldAngle={spec.isFoldable ? foldAngle : undefined}
          powerState={powerState}
          previewMode={previewMode}
          statusBarStyle={statusBarStyle}
          layoutDirection={layoutDirection}
          locale={locale}
          appTitle={activeAppTitle}
          duoBarEdge={duoBarEdge}
          dynamicIsland={dynamicIsland}
          liveActivity={liveActivity}
          auditOverlay={auditOverlay}
          foldBlurEnabled={foldBlurEnabled}
          showShadow={showShadow}
          stageOffsetX={stageOffsetX}
          interactive
          hardwareInteractive
          iframeInteractive={iframeInteractive}
          iframeSafeAreaTop
          statusBarOverlay
          onReady={() => {
            if (pendingCameraRestoreRef.current) {
              const cam = pendingCameraRestoreRef.current;
              pendingCameraRestoreRef.current = undefined;
              phoneRef.current?.setCameraState(cam, true);
            }
          }}
          onInteraction={handleInteraction}
          footer={
            spec.isFoldable ? (
              <DuoFoldTrack
                pose={pose}
                foldAngle={foldAngle}
                strings={strings}
                onSelectPose={handleSelectPose}
                onChangeFoldAngle={setFoldAngle}
              />
            ) : undefined
          }
        />

        {stageDragOver && (
          <div className="stage-drop-overlay">
            <UploadCloud size={30} strokeWidth={1.6} />
            <span>
              {strings.dropStagePrompt} {spec.name}
            </span>
          </div>
        )}
      </main>

      {codeModalOpen && (
        <CodeExportModal
          model={model}
          finish={finishId}
          source={source}
          lighting={lighting}
          pose={pose}
          foldAngle={foldAngle}
          isFoldable={spec.isFoldable}
          previewMode={previewMode}
          statusBarStyle={statusBarStyle}
          layoutDirection={layoutDirection}
          dynamicIsland={dynamicIsland}
          liveActivity={liveActivity}
          strings={strings}
          onClose={() => setCodeModalOpen(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
