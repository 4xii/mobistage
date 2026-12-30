import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Code2,
  Globe,
  ImagePlus,
  Moon,
  Share2,
  Sun,
} from 'lucide-react';
import {
  DEVICE_LIST,
  type AuditOverlayOptions,
  type CameraPreset,
  type DeviceId,
  type DeviceSpec,
  type DuoBarEdge,
  type DynamicIslandMode,
  type LayoutDirection,
  type LiveActivityType,
  type MediaSource,
  type PhoneStageProps,
  type PowerState,
  type SampleScreenId,
  type ScreenFit,
  type ScreenPreviewMode,
  type StatusBarStyle,
} from 'mobistage';
import { LOCALE_OPTIONS, type LocaleId, type StudioStrings } from '../i18n';
import {
  IconAppSwitcher,
  IconKeyboard,
  IconOrbit3D,
  IconSafeArea,
  IconSystemUI,
} from './Icons';

type PopoverId = 'device' | 'media' | 'system' | 'audit' | 'lang' | 'stage' | null;
type BackdropOption = NonNullable<PhoneStageProps['backdrop']>;

interface TopBarProps {
  spec: DeviceSpec;
  finishId: string;
  isCoverActive: boolean;
  onSelectModel: (id: DeviceId) => void;
  onChangeFinish: (id: string) => void;

  source: MediaSource;
  coverSource?: MediaSource;
  screenFit: ScreenFit;
  iframeInteractive: boolean;
  onChangeSource: (src: MediaSource) => void;
  onChangeCoverSource: (src: MediaSource | undefined) => void;
  onChangeScreenFit: (fit: ScreenFit) => void;
  onToggleIframeInteractive: () => void;
  onUploadFile: (file: File, target: 'main' | 'cover') => void;

  previewMode: ScreenPreviewMode;
  onChangePreviewMode: (mode: ScreenPreviewMode) => void;

  powerState: PowerState;
  onToggleLock: () => void;
  statusBarStyle: StatusBarStyle;
  onChangeStatusBarStyle: (style: StatusBarStyle) => void;
  dynamicIsland: DynamicIslandMode;
  onChangeDynamicIsland: (mode: DynamicIslandMode) => void;
  liveActivity: LiveActivityType;
  onChangeLiveActivity: (act: LiveActivityType) => void;
  duoBarEdge: DuoBarEdge;
  onChangeDuoBarEdge: (edge: DuoBarEdge) => void;
  foldBlurEnabled: boolean;
  onToggleFoldBlur: () => void;

  auditOverlay: AuditOverlayOptions;
  onChangeAuditOverlay: (patch: Partial<AuditOverlayOptions>) => void;

  cameraPreset: CameraPreset;
  onToggleViewAngle: () => void;

  locale: LocaleId;
  layoutDirection: LayoutDirection;
  onChangeLocale: (loc: LocaleId) => void;
  onChangeDirection: (dir: LayoutDirection) => void;

  backdrop: BackdropOption;
  isDarkUi: boolean;
  showShadow: boolean;
  onChangeBackdrop: (bg: BackdropOption) => void;
  onToggleShadow: () => void;

  onSnapshot: () => void;
  onShare: () => void;
  onOpenCode: () => void;
  onPopoverSideChange?: (side: 'start' | 'end' | null) => void;
  strings: StudioStrings;
}

export const TopBar: React.FC<TopBarProps> = ({
  spec,
  finishId,
  isCoverActive,
  onSelectModel,
  onChangeFinish,
  source,
  coverSource,
  screenFit,
  iframeInteractive,
  onChangeSource,
  onChangeCoverSource,
  onChangeScreenFit,
  onToggleIframeInteractive,
  onUploadFile,
  previewMode,
  onChangePreviewMode,
  powerState,
  onToggleLock,
  statusBarStyle,
  onChangeStatusBarStyle,
  dynamicIsland,
  onChangeDynamicIsland,
  liveActivity,
  onChangeLiveActivity,
  duoBarEdge,
  onChangeDuoBarEdge,
  foldBlurEnabled,
  onToggleFoldBlur,
  auditOverlay,
  onChangeAuditOverlay,
  cameraPreset,
  onToggleViewAngle,
  locale,
  layoutDirection,
  onChangeLocale,
  onChangeDirection,
  backdrop,
  isDarkUi,
  showShadow,
  onChangeBackdrop,
  onToggleShadow,
  onSnapshot,
  onShare,
  onOpenCode,
  onPopoverSideChange,
  strings,
}) => {
  const [openPopover, setOpenPopover] = useState<PopoverId>(null);

  useEffect(() => {
    const side =
      openPopover === 'device' ? 'start' : openPopover !== null ? 'end' : null;
    onPopoverSideChange?.(side);
  }, [openPopover, onPopoverSideChange]);
  const [urlInput, setUrlInput] = useState(
    source.type === 'url' ? source.url : 'https://example.com'
  );
  useEffect(() => {
    if (source.type === 'url') {
      setUrlInput(source.url);
    }
  }, [source]);
  const headerRef = useRef<HTMLElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!openPopover) return;
    const onOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPopover]);

  const togglePopover = (id: Exclude<PopoverId, null>) => {
    setOpenPopover((cur) => (cur === id ? null : id));
  };

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    onChangeSource({ type: 'url', url: normalized });
    setOpenPopover(null);
  };

  const hasDynamicIsland = spec.cutout === 'island' || spec.cutout === 'island-compact';
  const hasMultiHigGuides = spec.isFoldable && !isCoverActive;

  const hasAuditActive = hasMultiHigGuides
    ? Boolean(auditOverlay.bars || auditOverlay.foldRegion || auditOverlay.innerCameraActive)
    : Boolean(auditOverlay.bars);

  const is3dView = cameraPreset !== 'front';

  const sampleItems: Array<{ id: SampleScreenId; label: string }> = [
    { id: 'home', label: strings.screenHome },
    { id: 'settings', label: strings.screenSettings },
    { id: 'showcase', label: strings.screenShowcase },
    { id: 'analytics', label: strings.screenMetrics },
  ];

  const statusItems: Array<{ id: StatusBarStyle; label: string }> = [
    { id: 'auto', label: strings.statusAuto },
    { id: 'light', label: strings.statusLight },
    { id: 'dark', label: strings.statusDark },
    { id: 'hidden', label: strings.statusHidden },
  ];

  const islandModes: Array<{ id: DynamicIslandMode; label: string }> = [
    { id: 'idle', label: strings.islandIdle },
    { id: 'compact', label: strings.islandCompact },
    { id: 'minimal', label: strings.islandMinimal },
    { id: 'expanded', label: strings.islandExpanded },
  ];

  const activities: Array<{ id: LiveActivityType; label: string }> = [
    { id: 'music', label: strings.actMusic },
    { id: 'timer', label: strings.actTimer },
    { id: 'delivery', label: strings.actDelivery },
    { id: 'call', label: strings.actCall },
  ];

  return (
    <header className="topbar" ref={headerRef}>
      {/* Leading: Minimal Apple Simulator Device & OS Title Trigger */}
      <div className="topbar-start">
        <div className="popover-host">
          <button
            type="button"
            className={`device-trigger ${openPopover === 'device' ? 'active' : ''}`}
            onClick={() => togglePopover('device')}
            title={strings.deviceSelector}
            aria-expanded={openPopover === 'device'}
          >
            <span className="device-trigger-name">{spec.name}</span>
            <span className="device-trigger-os">{spec.osLabel}</span>
            <ChevronDown
              size={14}
              strokeWidth={1.7}
              className={`trigger-chevron ${openPopover === 'device' ? 'open' : ''}`}
            />
          </button>

          {openPopover === 'device' && (
            <div className="popover popover-start popover-wide" role="dialog">
              <div className="popover-list">
                {DEVICE_LIST.map((device) => {
                  const selected = device.id === spec.id;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      className={`device-row ${selected ? 'active' : ''}`}
                      onClick={() => onSelectModel(device.id)}
                    >
                      <div className="device-row-main">
                        <span className="device-row-name">{device.name}</span>
                        <span className="device-row-meta">
                          {device.logicalPtWidth}×{device.logicalPtHeight} pt
                        </span>
                      </div>
                      {selected && <Check size={15} strokeWidth={2} />}
                    </button>
                  );
                })}
              </div>

              <div className="popover-divider" />

              <div className="popover-group">
                <div className="popover-row-head">
                  <span className="popover-label">{strings.finish}</span>
                  <span className="popover-value">
                    {spec.finishes.find((f) => f.id === finishId)?.label}
                  </span>
                </div>
                <div className="swatch-row">
                  {spec.finishes.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`swatch ${finishId === f.id ? 'active' : ''}`}
                      style={{ background: f.swatch }}
                      title={f.label}
                      onClick={() => onChangeFinish(f.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Trailing: Single-row monochrome Simulator-style tool icons (zero duplicate refresh arrows!) */}
      <div className="topbar-end" role="toolbar">
        {/* 1. Import Media / URL / Built-in Screens */}
        <div className="popover-host">
          <button
            type="button"
            className={`tool-btn ${openPopover === 'media' ? 'active' : ''}`}
            onClick={() => togglePopover('media')}
            title={strings.mediaTooltip}
            aria-label={strings.mediaTooltip}
          >
            <ImagePlus size={18} strokeWidth={1.55} />
          </button>

          {openPopover === 'media' && (
            <div className="popover popover-end popover-wide" role="dialog">
              <div className="popover-title">{strings.mediaTitle}</div>

              <button
                type="button"
                className="upload-zone"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus size={18} strokeWidth={1.5} />
                <span className="upload-zone-title">{strings.dropTitle}</span>
                <span className="upload-zone-sub">{strings.dropSub}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadFile(file, 'main');
                    setOpenPopover(null);
                  }
                  e.target.value = '';
                }}
              />

              {(source.type === 'image' || source.type === 'video') && (
                <div className="popover-group">
                  <span className="popover-label">{strings.aspectFit}</span>
                  <div className="segmented">
                    <button
                      type="button"
                      className={`seg-option ${screenFit === 'cover' ? 'active' : ''}`}
                      onClick={() => onChangeScreenFit('cover')}
                    >
                      {strings.fitCover}
                    </button>
                    <button
                      type="button"
                      className={`seg-option ${screenFit === 'contain' ? 'active' : ''}`}
                      onClick={() => onChangeScreenFit('contain')}
                    >
                      {strings.fitContain}
                    </button>
                  </div>
                </div>
              )}

              <div className="popover-divider" />

              <div className="popover-group">
                <span className="popover-label">{strings.liveUrl}</span>
                <form className="url-form" onSubmit={handleLoadUrl}>
                  <input
                    className="field-input"
                    type="text"
                    dir="ltr"
                    placeholder={strings.urlPlaceholder}
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                  <button type="submit" className="btn-quiet">
                    {strings.loadUrl}
                  </button>
                </form>
                {source.type === 'url' && (
                  <div className="segmented">
                    <button
                      type="button"
                      className={`seg-option ${!iframeInteractive ? 'active' : ''}`}
                      onClick={() => iframeInteractive && onToggleIframeInteractive()}
                    >
                      {strings.orbit3dMode}
                    </button>
                    <button
                      type="button"
                      className={`seg-option ${iframeInteractive ? 'active' : ''}`}
                      onClick={() => !iframeInteractive && onToggleIframeInteractive()}
                    >
                      {strings.interactWebMode}
                    </button>
                  </div>
                )}
              </div>

              <div className="popover-divider" />

              <div className="popover-group">
                <span className="popover-label">{strings.builtInScreens}</span>
                <div className="segmented">
                  {sampleItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`seg-option ${
                        source.type === 'sample' && source.id === item.id ? 'active' : ''
                      }`}
                      onClick={() => onChangeSource({ type: 'sample', id: item.id })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {spec.isFoldable && (
                <>
                  <div className="popover-divider" />
                  <div className="popover-group">
                    <div className="popover-row-head">
                      <span className="popover-label">{strings.coverScreen}</span>
                      {coverSource && (
                        <button
                          type="button"
                          className="link-action"
                          onClick={() => onChangeCoverSource(undefined)}
                        >
                          {strings.syncMain}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn-quiet full"
                      onClick={() => coverFileRef.current?.click()}
                    >
                      {coverSource ? strings.replaceCover : strings.customCover}
                    </button>
                    <input
                      ref={coverFileRef}
                      type="file"
                      accept="image/*,video/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onUploadFile(file, 'cover');
                          setOpenPopover(null);
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* 2. App Switcher (Swipe-Up Multitasking Card Deck) */}
        <button
          type="button"
          className={`tool-btn ${previewMode === 'switcher' ? 'active' : ''}`}
          onClick={() =>
            onChangePreviewMode(previewMode === 'switcher' ? 'app' : 'switcher')
          }
          title={strings.switcherTooltip}
          aria-label={strings.switcherTooltip}
          aria-pressed={previewMode === 'switcher'}
        >
          <IconAppSwitcher size={18} />
        </button>

        {/* 3. Soft Keyboard Toggle */}
        <button
          type="button"
          className={`tool-btn ${previewMode === 'keyboard' ? 'active' : ''}`}
          onClick={() =>
            onChangePreviewMode(previewMode === 'keyboard' ? 'app' : 'keyboard')
          }
          title={strings.keyboardTooltip}
          aria-label={strings.keyboardTooltip}
          aria-pressed={previewMode === 'keyboard'}
        >
          <IconKeyboard size={18} />
        </button>

        {/* 4. System UI & Display States (Status Bar, Dynamic Island, Lock, Duo Bar Edge) */}
        <div className="popover-host">
          <button
            type="button"
            className={`tool-btn ${
              openPopover === 'system' ||
              (hasDynamicIsland && dynamicIsland !== 'idle') ||
              powerState === 'locked'
                ? 'active'
                : ''
            }`}
            onClick={() => togglePopover('system')}
            title={strings.systemTooltip}
            aria-label={strings.systemTooltip}
          >
            <IconSystemUI size={18} />
          </button>

          {openPopover === 'system' && (
            <div className="popover popover-end popover-wide" role="dialog">
              <div className="popover-title">{strings.systemTitle}</div>

              <div className="popover-group">
                <span className="popover-label">{strings.statusBar}</span>
                <div className="segmented">
                  {statusItems.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      className={`seg-option ${statusBarStyle === it.id ? 'active' : ''}`}
                      onClick={() => onChangeStatusBarStyle(it.id)}
                    >
                      {it.label}
                    </button>
                  ))}
                </div>
              </div>

              {hasDynamicIsland && (
                <>
                  <div className="popover-divider" />
                  <div className="popover-group">
                    <span className="popover-label">{strings.dynamicIsland}</span>
                    <div className="segmented">
                      {islandModes.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`seg-option ${dynamicIsland === m.id ? 'active' : ''}`}
                          onClick={() => onChangeDynamicIsland(m.id)}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    {dynamicIsland !== 'idle' && (
                      <div className="segmented">
                        {activities.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            className={`seg-option ${liveActivity === a.id ? 'active' : ''}`}
                            onClick={() => onChangeLiveActivity(a.id)}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="popover-divider" />

              <label className="switch-row">
                <span>{strings.lockScreen}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={powerState === 'locked'}
                  className={`switch ${powerState === 'locked' ? 'on' : ''}`}
                  onClick={onToggleLock}
                />
              </label>

              {spec.isFoldable && (
                <>
                  <div className="popover-divider" />
                  <div className="popover-group">
                    <span className="popover-label">{strings.duoBarEdge}</span>
                    <div className="segmented">
                      <button
                        type="button"
                        className={`seg-option ${duoBarEdge === 'trailing' ? 'active' : ''}`}
                        onClick={() => onChangeDuoBarEdge('trailing')}
                      >
                        {strings.edgeTrailing}
                      </button>
                      <button
                        type="button"
                        className={`seg-option ${duoBarEdge === 'leading' ? 'active' : ''}`}
                        onClick={() => onChangeDuoBarEdge('leading')}
                      >
                        {strings.edgeLeading}
                      </button>
                    </div>
                  </div>
                  <label className="switch-row">
                    <span>{strings.duoOpticalTransition}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={foldBlurEnabled}
                      className={`switch ${foldBlurEnabled ? 'on' : ''}`}
                      onClick={onToggleFoldBlur}
                    />
                  </label>
                </>
              )}
            </div>
          )}
        </div>

        {/* 5. Apple HIG Layout Guides (always opens popover for consistent UX) */}
        <div className="popover-host">
          <button
            type="button"
            className={`tool-btn ${openPopover === 'audit' || hasAuditActive ? 'active' : ''}`}
            onClick={() => togglePopover('audit')}
            title={strings.auditTooltip}
            aria-label={strings.auditTooltip}
            aria-expanded={openPopover === 'audit'}
          >
            <IconSafeArea size={18} />
          </button>

          {openPopover === 'audit' && (
            <div className="popover popover-end" role="dialog">
              <div className="popover-title">{strings.auditTitle}</div>
              <label className="switch-row">
                <span>{strings.auditBars}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(auditOverlay.bars)}
                  className={`switch ${auditOverlay.bars ? 'on' : ''}`}
                  onClick={() => onChangeAuditOverlay({ bars: !auditOverlay.bars })}
                />
              </label>
              {hasMultiHigGuides && (
                <>
                  <label className="switch-row">
                    <span>{strings.auditFoldRegion}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(auditOverlay.foldRegion)}
                      className={`switch ${auditOverlay.foldRegion ? 'on' : ''}`}
                      onClick={() =>
                        onChangeAuditOverlay({ foldRegion: !auditOverlay.foldRegion })
                      }
                    />
                  </label>
                  <label className="switch-row">
                    <span>{strings.auditInnerCamera}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(auditOverlay.innerCameraActive)}
                      className={`switch ${auditOverlay.innerCameraActive ? 'on' : ''}`}
                      onClick={() =>
                        onChangeAuditOverlay({
                          innerCameraActive: !auditOverlay.innerCameraActive,
                        })
                      }
                    />
                  </label>
                </>
              )}
            </div>
          )}
        </div>

        {/* 6. 3D Perspective / Front View Toggle (single crisp Simulator orbit icon!) */}
        <button
          type="button"
          className={`tool-btn ${is3dView ? 'active' : ''}`}
          onClick={onToggleViewAngle}
          title={is3dView ? strings.viewFrontTooltip : strings.view3dTooltip}
          aria-label={is3dView ? strings.viewFrontTooltip : strings.view3dTooltip}
          aria-pressed={is3dView}
        >
          <IconOrbit3D size={18} />
        </button>

        <div className="toolbar-sep" />

        {/* 7. Multi-language & LTR / RTL Direction */}
        <div className="popover-host">
          <button
            type="button"
            className={`tool-btn ${
              openPopover === 'lang' || layoutDirection === 'rtl' ? 'active' : ''
            }`}
            onClick={() => togglePopover('lang')}
            title={strings.langTooltip}
            aria-label={strings.langTooltip}
          >
            <Globe size={17} strokeWidth={1.55} />
          </button>

          {openPopover === 'lang' && (
            <div className="popover popover-end popover-wide" role="dialog">
              <div className="popover-title">{strings.langTitle}</div>

              <div className="popover-group">
                <span className="popover-label">{strings.language}</span>
                <div className="segmented">
                  {LOCALE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`seg-option ${locale === opt.id ? 'active' : ''}`}
                      onClick={() => onChangeLocale(opt.id)}
                    >
                      {opt.nativeName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="popover-group">
                <span className="popover-label">{strings.layoutDirection}</span>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-option ${layoutDirection === 'ltr' ? 'active' : ''}`}
                    onClick={() => onChangeDirection('ltr')}
                  >
                    {strings.dirLtr}
                  </button>
                  <button
                    type="button"
                    className={`seg-option ${layoutDirection === 'rtl' ? 'active' : ''}`}
                    onClick={() => onChangeDirection('rtl')}
                  >
                    {strings.dirRtl}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 8. Stage Backdrop Theme */}
        <div className="popover-host">
          <button
            type="button"
            className={`tool-btn ${openPopover === 'stage' ? 'active' : ''}`}
            onClick={() => togglePopover('stage')}
            title={strings.stageTooltip}
            aria-label={strings.stageTooltip}
          >
            {isDarkUi ? <Moon size={17} strokeWidth={1.55} /> : <Sun size={17} strokeWidth={1.55} />}
          </button>

          {openPopover === 'stage' && (
            <div className="popover popover-end" role="dialog">
              <div className="popover-title">{strings.stageTitle}</div>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-option ${backdrop === 'light' || backdrop === 'auto' ? 'active' : ''}`}
                  onClick={() => onChangeBackdrop('light')}
                >
                  {strings.stageLight}
                </button>
                <button
                  type="button"
                  className={`seg-option ${backdrop === 'dark' ? 'active' : ''}`}
                  onClick={() => onChangeBackdrop('dark')}
                >
                  {strings.stageDark}
                </button>
                <button
                  type="button"
                  className={`seg-option ${backdrop === 'transparent' ? 'active' : ''}`}
                  onClick={() => onChangeBackdrop('transparent')}
                >
                  {strings.stageClear}
                </button>
              </div>
              <label className="switch-row">
                <span>{strings.stageShadow}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showShadow}
                  className={`switch ${showShadow ? 'on' : ''}`}
                  onClick={onToggleShadow}
                />
              </label>
            </div>
          )}
        </div>

        {/* 9. Copy Share Link */}
        <button
          type="button"
          className="tool-btn"
          onClick={onShare}
          title={strings.shareTooltip}
          aria-label={strings.shareTooltip}
        >
          <Share2 size={16} strokeWidth={1.65} />
        </button>

        {/* 10. Export PNG Snapshot */}
        <button
          type="button"
          className="tool-btn"
          onClick={onSnapshot}
          title={strings.snapshotTooltip}
          aria-label={strings.snapshotTooltip}
        >
          <Camera size={17} strokeWidth={1.55} />
        </button>

        {/* 11. Embed Code */}
        <button
          type="button"
          className="tool-btn hide-compact"
          onClick={onOpenCode}
          title={strings.codeTooltip}
          aria-label={strings.codeTooltip}
        >
          <Code2 size={17} strokeWidth={1.55} />
        </button>
      </div>
    </header>
  );
};
