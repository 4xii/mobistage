import {
  DEVICE_PRESETS,
  DUO_POSES,
  getDeviceSpec,
  getDuoPoseSpec,
  type CameraPreset,
  type CameraState,
  type DeviceId,
  type DuoPose,
  type LayoutDirection,
  type MediaSource,
  type PhoneStageProps,
  type SampleScreenId,
  type ScreenFit,
  type StatusBarStyle,
} from 'mobistage';
import type { LocaleId } from './i18n';

export type ShareBackdrop = NonNullable<PhoneStageProps['backdrop']>;

export interface SharedStudioState {
  model?: DeviceId;
  finish?: string;
  source?: MediaSource;
  screenFit?: ScreenFit;
  backdrop?: ShareBackdrop;
  cameraPreset?: CameraPreset;
  camera?: CameraState;
  pose?: DuoPose;
  foldAngle?: number;
  statusBarStyle?: StatusBarStyle;
  layoutDirection?: LayoutDirection;
  locale?: LocaleId;
}

const VALID_CAMERA_PRESETS = new Set<CameraPreset>([
  'front',
  'quarter',
  'back',
  'side',
  'hinge',
  'hero',
]);

const VALID_SAMPLES = new Set<SampleScreenId>(['home', 'settings', 'showcase', 'analytics']);
const VALID_BACKDROPS = new Set<ShareBackdrop>(['light', 'dark', 'transparent', 'neutral', 'grid']);
const VALID_STATUS_BARS = new Set<StatusBarStyle>(['auto', 'light', 'dark', 'hidden']);
const VALID_FITS = new Set<ScreenFit>(['cover', 'contain']);
const VALID_LOCALES = new Set<LocaleId>(['zh-CN', 'en', 'ar']);

function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function parseCameraState(raw: string | null): CameraState | undefined {
  if (!raw) return undefined;
  const parts = raw.split(',').map((n) => Number(n));
  if (parts.length !== 6 || parts.some((n) => !Number.isFinite(n))) return undefined;
  return {
    position: [parts[0], parts[1], parts[2]],
    target: [parts[3], parts[4], parts[5]],
  };
}

function formatNum(n: number): string {
  return String(Number(n.toFixed(2)));
}

export function parseShareParams(search: string): SharedStudioState {
  const params = new URLSearchParams(search);
  const state: SharedStudioState = {};

  const modelParam = params.get('model') as DeviceId | null;
  if (modelParam && Object.prototype.hasOwnProperty.call(DEVICE_PRESETS, modelParam)) {
    state.model = modelParam;
    const spec = getDeviceSpec(modelParam);
    const finishParam = params.get('finish');
    if (finishParam && spec.finishes.some((f) => f.id === finishParam)) {
      state.finish = finishParam;
    }
  } else {
    const finishParam = params.get('finish');
    if (finishParam) {
      const spec = getDeviceSpec('iphone-duo');
      if (spec.finishes.some((f) => f.id === finishParam)) {
        state.finish = finishParam;
      }
    }
  }

  const urlParam = params.get('url');
  const screenParam = params.get('screen') as SampleScreenId | null;
  if (urlParam) {
    const safeUrl = sanitizeHttpUrl(urlParam);
    if (safeUrl) {
      state.source = { type: 'url', url: safeUrl };
    }
  } else if (screenParam && VALID_SAMPLES.has(screenParam)) {
    state.source = { type: 'sample', id: screenParam };
  }

  const fitParam = params.get('fit') as ScreenFit | null;
  if (fitParam && VALID_FITS.has(fitParam)) {
    state.screenFit = fitParam;
  }

  const bgParam = params.get('bg') as ShareBackdrop | null;
  if (bgParam && VALID_BACKDROPS.has(bgParam)) {
    state.backdrop = bgParam;
  }

  const viewParam = params.get('view') as CameraPreset | null;
  if (viewParam && VALID_CAMERA_PRESETS.has(viewParam)) {
    state.cameraPreset = viewParam;
  }

  const cam = parseCameraState(params.get('cam'));
  if (cam) {
    state.camera = cam;
  }

  const poseParam = params.get('pose') as DuoPose | null;
  if (poseParam && Object.prototype.hasOwnProperty.call(DUO_POSES, poseParam)) {
    state.pose = poseParam;
    state.foldAngle = getDuoPoseSpec(poseParam).foldAngle;
  }

  const foldParam = params.get('fold');
  if (foldParam !== null && foldParam !== '') {
    const angle = Number(foldParam);
    if (Number.isFinite(angle)) {
      state.foldAngle = Math.max(0, Math.min(180, Math.round(angle)));
    }
  }

  const sbParam = params.get('sb') as StatusBarStyle | null;
  if (sbParam && VALID_STATUS_BARS.has(sbParam)) {
    state.statusBarStyle = sbParam;
  }

  const dirParam = params.get('dir');
  if (dirParam === 'ltr' || dirParam === 'rtl') {
    state.layoutDirection = dirParam;
  }

  const langParam = params.get('lang') as LocaleId | null;
  if (langParam && VALID_LOCALES.has(langParam)) {
    state.locale = langParam;
  }

  return state;
}

export interface BuildShareUrlInput {
  model: DeviceId;
  finish: string;
  source: MediaSource;
  screenFit: ScreenFit;
  backdrop: ShareBackdrop;
  cameraPreset: CameraPreset;
  camera?: CameraState;
  isFoldable: boolean;
  pose: DuoPose;
  foldAngle: number;
  statusBarStyle: StatusBarStyle;
  layoutDirection: LayoutDirection;
  locale: LocaleId;
}

export function buildShareUrl(input: BuildShareUrlInput, baseUrl?: string): string {
  const params = new URLSearchParams();
  params.set('model', input.model);
  params.set('finish', input.finish);

  if (input.source.type === 'url') {
    params.set('url', input.source.url);
  } else if (input.source.type === 'sample' && input.source.id !== 'home') {
    params.set('screen', input.source.id);
  }

  if (input.isFoldable) {
    params.set('pose', input.pose);
    params.set('fold', String(Math.round(input.foldAngle)));
  }

  if (input.cameraPreset !== 'hero') {
    params.set('view', input.cameraPreset);
  }

  if (input.camera) {
    const { position, target } = input.camera;
    params.set(
      'cam',
      [
        formatNum(position[0]),
        formatNum(position[1]),
        formatNum(position[2]),
        formatNum(target[0]),
        formatNum(target[1]),
        formatNum(target[2]),
      ].join(',')
    );
  }

  if (input.screenFit !== 'cover') {
    params.set('fit', input.screenFit);
  }

  if (input.backdrop !== 'light') {
    params.set('bg', input.backdrop);
  }

  if (input.statusBarStyle !== 'auto') {
    params.set('sb', input.statusBarStyle);
  }

  if (input.layoutDirection !== 'ltr') {
    params.set('dir', input.layoutDirection);
  }

  if (input.locale !== 'zh-CN') {
    params.set('lang', input.locale);
  }

  const origin =
    baseUrl ??
    `${window.location.origin}${window.location.pathname}`;
  const query = params.toString();
  return query ? `${origin}?${query}` : origin;
}
