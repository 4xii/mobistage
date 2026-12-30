import type { DeviceId, DeviceSpec, DuoPose, DuoPoseSpec, FinishSpec } from './types';

/**
 * Official Apple iPhone 18 Pro & 18 Pro Max finishes (Sept 2026):
 * Refined brushed titanium-aluminum unibody + Ceramic Shield 2 rear inlay.
 */
const PRO_18_FINISHES: FinishSpec[] = [
  {
    id: 'burgundy',
    label: 'Burgundy',
    swatch: '#6e2434',
    frameColor: '#692131',
    frameMetalness: 0.90,
    frameRoughness: 0.24,
    backColor: '#7c2b3d',
    backRoughness: 0.30,
    backMetalness: 0.10,
    plateauColor: '#621d2c',
    plateauRoughness: 0.24,
    antennaColor: '#481320',
    bezelColor: '#050507',
  },
  {
    id: 'glacier',
    label: 'Glacier',
    swatch: '#dce8f1',
    frameColor: '#cedce8',
    frameMetalness: 0.92,
    frameRoughness: 0.22,
    backColor: '#e8f1f8',
    backRoughness: 0.28,
    backMetalness: 0.05,
    plateauColor: '#d2e0ec',
    plateauRoughness: 0.22,
    antennaColor: '#aebfcc',
    bezelColor: '#050507',
  },
  {
    id: 'silver',
    label: 'Silver',
    swatch: '#dfe2e6',
    frameColor: '#d4d7dc',
    frameMetalness: 0.92,
    frameRoughness: 0.22,
    backColor: '#eff1f4',
    backRoughness: 0.28,
    backMetalness: 0.04,
    plateauColor: '#d1d4d9',
    plateauRoughness: 0.22,
    antennaColor: '#b0b4bc',
    bezelColor: '#050507',
  },
  {
    id: 'black',
    label: 'Black',
    swatch: '#1c1d21',
    frameColor: '#24262c',
    frameMetalness: 0.90,
    frameRoughness: 0.24,
    backColor: '#16181d',
    backRoughness: 0.32,
    backMetalness: 0.12,
    plateauColor: '#1f2127',
    plateauRoughness: 0.24,
    antennaColor: '#101216',
    bezelColor: '#040406',
  },
];

/**
 * Official Apple iPhone 17 Pro & 17 Pro Max finishes:
 * Aerospace-grade 7000-series forged aluminum unibody + two-tone Ceramic Shield rear inlay.
 */
const PRO_17_FINISHES: FinishSpec[] = [
  {
    id: 'cosmic-orange',
    label: 'Cosmic Orange',
    swatch: '#de6b32',
    frameColor: '#d9672f',
    frameMetalness: 0.88,
    frameRoughness: 0.28,
    backColor: '#ea854e',
    backRoughness: 0.34,
    backMetalness: 0.08,
    plateauColor: '#d6632b',
    plateauRoughness: 0.28,
    antennaColor: '#a84b1e',
    bezelColor: '#050507',
  },
  {
    id: 'deep-blue',
    label: 'Deep Blue',
    swatch: '#1f304a',
    frameColor: '#22344f',
    frameMetalness: 0.88,
    frameRoughness: 0.28,
    backColor: '#2c4161',
    backRoughness: 0.34,
    backMetalness: 0.10,
    plateauColor: '#1e2f48',
    plateauRoughness: 0.28,
    antennaColor: '#131f32',
    bezelColor: '#050507',
  },
  {
    id: 'silver',
    label: 'Silver',
    swatch: '#dfe2e6',
    frameColor: '#d5d8dd',
    frameMetalness: 0.90,
    frameRoughness: 0.25,
    backColor: '#eff1f4',
    backRoughness: 0.32,
    backMetalness: 0.04,
    plateauColor: '#d2d5da',
    plateauRoughness: 0.25,
    antennaColor: '#b0b4bc',
    bezelColor: '#050507',
  },
];

/**
 * Official Apple iPhone Duo finishes:
 * Grade 5 Titanium frame & precision titanium hinge cover + Ceramic Shield back.
 */
const DUO_FINISHES: FinishSpec[] = [
  {
    id: 'star-white',
    label: 'Star White',
    swatch: '#f3f2ed',
    frameColor: '#d8d7d2',
    frameMetalness: 0.96,
    frameRoughness: 0.14,
    backColor: '#f5f4ef',
    backRoughness: 0.24,
    backMetalness: 0.04,
    plateauColor: '#ecebe5',
    plateauRoughness: 0.18,
    antennaColor: '#b5b4ae',
    bezelColor: '#050507',
    hingeColor: '#dadbe0',
  },
  {
    id: 'night-sky',
    label: 'Night Sky',
    swatch: '#1c1f26',
    frameColor: '#292d36',
    frameMetalness: 0.94,
    frameRoughness: 0.18,
    backColor: '#171920',
    backRoughness: 0.30,
    backMetalness: 0.14,
    plateauColor: '#20232c',
    plateauRoughness: 0.22,
    antennaColor: '#12141a',
    bezelColor: '#040406',
    hingeColor: '#303540',
  },
];

/**
 * Official Apple iPhone Air finishes:
 * Ultra-thin 5.64mm mirror-polished Grade 5 Titanium frame + Ceramic Shield back.
 */
const AIR_FINISHES: FinishSpec[] = [
  {
    id: 'sky-blue',
    label: 'Sky Blue',
    swatch: '#d6e7f5',
    frameColor: '#c5d7e7',
    frameMetalness: 0.98,
    frameRoughness: 0.10,
    backColor: '#e4eff8',
    backRoughness: 0.26,
    backMetalness: 0.05,
    plateauColor: '#d7e6f4',
    plateauRoughness: 0.18,
    antennaColor: '#9fb4c8',
    bezelColor: '#050507',
  },
  {
    id: 'cloud-white',
    label: 'Cloud White',
    swatch: '#f7f7f9',
    frameColor: '#dfe1e6',
    frameMetalness: 0.98,
    frameRoughness: 0.10,
    backColor: '#f8f8fa',
    backRoughness: 0.24,
    backMetalness: 0.04,
    plateauColor: '#eef0f3',
    plateauRoughness: 0.16,
    antennaColor: '#bdbfc6',
    bezelColor: '#050507',
  },
  {
    id: 'light-gold',
    label: 'Light Gold',
    swatch: '#f4ecd8',
    frameColor: '#e2d6be',
    frameMetalness: 0.98,
    frameRoughness: 0.10,
    backColor: '#faf5ea',
    backRoughness: 0.25,
    backMetalness: 0.06,
    plateauColor: '#f2ead9',
    plateauRoughness: 0.17,
    antennaColor: '#c2b69d',
    bezelColor: '#050507',
  },
  {
    id: 'space-black',
    label: 'Space Black',
    swatch: '#1c1d21',
    frameColor: '#25272d',
    frameMetalness: 0.96,
    frameRoughness: 0.12,
    backColor: '#141519',
    backRoughness: 0.28,
    backMetalness: 0.12,
    plateauColor: '#1d1f25',
    plateauRoughness: 0.18,
    antennaColor: '#101115',
    bezelColor: '#040406',
  },
];

/**
 * Official Apple iPhone 16 finishes (retained for backwards compatibility).
 */
const IPHONE_16_FINISHES: FinishSpec[] = [
  {
    id: 'ultramarine',
    label: 'Ultramarine',
    swatch: '#6380e6',
    frameColor: '#526fd4',
    frameMetalness: 0.84,
    frameRoughness: 0.29,
    backColor: '#6b87eb',
    backRoughness: 0.34,
    backMetalness: 0.06,
    plateauColor: '#5c78df',
    plateauRoughness: 0.20,
    antennaColor: '#435bb8',
    bezelColor: '#050507',
  },
  {
    id: 'white',
    label: 'White',
    swatch: '#f3f4f6',
    frameColor: '#d7d9de',
    frameMetalness: 0.87,
    frameRoughness: 0.24,
    backColor: '#f5f6f8',
    backRoughness: 0.30,
    backMetalness: 0.03,
    plateauColor: '#ebedf0',
    plateauRoughness: 0.18,
    antennaColor: '#b9bcc4',
    bezelColor: '#050507',
  },
  {
    id: 'black',
    label: 'Black',
    swatch: '#24262b',
    frameColor: '#2c2f36',
    frameMetalness: 0.84,
    frameRoughness: 0.28,
    backColor: '#1d1f24',
    backRoughness: 0.35,
    backMetalness: 0.08,
    plateauColor: '#25282e',
    plateauRoughness: 0.21,
    antennaColor: '#15171b',
    bezelColor: '#040406',
  },
];

/**
 * Six official Apple HIG iPhone Duo poses matching Apple Developer Documentation
 * ("Designing for iPhone Duo" & "Adjusting bar behavior on iPhone Duo").
 * Camera targets are cleanly centered for gallery composition.
 */
export const DUO_POSES: Record<DuoPose, DuoPoseSpec> = {
  closed: {
    id: 'closed',
    label: 'Closed',
    zhLabel: '折叠外屏',
    arLabel: 'مغلق',
    description: '5.4" outer display · Compact width · Vertical side bar',
    foldAngle: 0,
    rigRotation: [0, Math.PI / 2, 0],
    rigOffsetY: 0,
    cameraPos: [0.0, 1.55, 9.65],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'outer',
    barAxis: 'vertical',
    sizeClass: 'Compact',
    logicalPoints: '466 × 678 pt',
    hasFoldDivision: false,
  },
  tent: {
    id: 'tent',
    label: 'Tent',
    zhLabel: '帐篷立放',
    arLabel: 'وضع الخيمة',
    description: 'Inverted-V edge stand · Outer display angled for hands-free viewing',
    foldAngle: 64,
    rigRotation: [Math.PI / 2, 0, -Math.PI / 2],
    rigOffsetY: -0.08,
    cameraPos: [1.95, 1.65, 9.6],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'outer',
    barAxis: 'vertical',
    sizeClass: 'Compact',
    logicalPoints: '678 × 466 pt',
    hasFoldDivision: false,
  },
  'flat-landscape': {
    id: 'flat-landscape',
    label: 'Unfolded',
    zhLabel: '展开横屏',
    arLabel: 'مفتوح أفقي',
    description: '7.6" flat inner display · Regular width · Vertical shared bar',
    foldAngle: 180,
    rigRotation: [0, 0, 0],
    rigOffsetY: 0,
    cameraPos: [0.0, 1.65, 10.35],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'inner',
    barAxis: 'vertical',
    sizeClass: 'Regular',
    logicalPoints: '890 × 626 pt',
    hasFoldDivision: false,
  },
  book: {
    id: 'book',
    label: 'Book',
    zhLabel: '书本半折',
    arLabel: 'وضع الكتاب',
    description: 'Partially folded vertical hinge · Active .division fold region',
    foldAngle: 132,
    rigRotation: [0.03, 0, 0],
    rigOffsetY: 0,
    cameraPos: [0.58, 1.72, 10.2],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'inner',
    barAxis: 'vertical',
    sizeClass: 'Regular',
    logicalPoints: '890 × 626 pt',
    hasFoldDivision: true,
  },
  'flat-portrait': {
    id: 'flat-portrait',
    label: 'Portrait',
    zhLabel: '展开竖屏',
    arLabel: 'مفتوح عمودي',
    description: '7.6" unfolded vertical orientation · Classic horizontal bars',
    foldAngle: 180,
    rigRotation: [0, 0, -Math.PI / 2],
    rigOffsetY: 0,
    cameraPos: [0.0, 1.75, 10.85],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'inner',
    barAxis: 'horizontal',
    sizeClass: 'Regular',
    logicalPoints: '626 × 890 pt',
    hasFoldDivision: false,
  },
  tabletop: {
    id: 'tabletop',
    label: 'Tabletop',
    zhLabel: '桌面悬停',
    arLabel: 'وضع الطاولة',
    description: 'Horizontal hinge (~112°) · Bottom resting flat, top angled up',
    foldAngle: 112,
    rigRotation: [-0.9774, 0, Math.PI / 2],
    rigOffsetY: -0.08,
    cameraPos: [2.4, 2.05, 9.75],
    cameraTarget: [0, -0.18, 0],
    activeSurface: 'inner',
    barAxis: 'horizontal',
    sizeClass: 'Regular',
    logicalPoints: '626 × 890 pt',
    hasFoldDivision: true,
  },
};

export const DUO_POSE_LIST: DuoPoseSpec[] = [
  DUO_POSES.closed,
  DUO_POSES.book,
  DUO_POSES['flat-landscape'],
  DUO_POSES['flat-portrait'],
  DUO_POSES.tabletop,
  DUO_POSES.tent,
];

/**
 * Exact physical proportions scaled at 1 world unit = 50 mm (0.02 units/mm)
 * directly from Apple Technical Specifications.
 */
export const DEVICE_PRESETS: Record<DeviceId, DeviceSpec> = {
  'iphone-duo': {
    id: 'iphone-duo',
    name: 'iPhone Duo',
    shortName: 'Duo',
    tagline: '7.6" Folding / 5.4" Cover · 890×626 pt',
    osLabel: 'iOS 27.2',
    isFoldable: true,
    width: 1.622,
    height: 2.356,
    depth: 0.104,
    cornerRadius: 0.28,
    screenInset: 0.062,
    screenCornerRadius: 0.224,
    screenPxWidth: 2670,
    screenPxHeight: 1878,
    logicalPtWidth: 890,
    logicalPtHeight: 626,
    coverScreenPxWidth: 1398,
    coverScreenPxHeight: 2034,
    coverLogicalPtWidth: 466,
    coverLogicalPtHeight: 678,
    cutout: 'punch-right',
    cameraLayout: 'duo-bar',
    finishes: DUO_FINISHES,
    defaultFinishId: 'star-white',
    defaultFoldAngle: 132,
    hingeHalfGap: 0.024,
  },
  'iphone-18-pro': {
    id: 'iphone-18-pro',
    name: 'iPhone 18 Pro',
    shortName: '18 Pro',
    tagline: '6.3" Super Retina XDR · 402×874 pt · Compact Island',
    osLabel: 'iOS 27.2',
    isFoldable: false,
    width: 1.438,
    height: 3.000,
    depth: 0.175,
    cornerRadius: 0.275,
    screenInset: 0.042,
    screenCornerRadius: 0.236,
    screenPxWidth: 1206,
    screenPxHeight: 2622,
    logicalPtWidth: 402,
    logicalPtHeight: 874,
    cutout: 'island-compact',
    cameraLayout: 'pro-plateau',
    finishes: PRO_18_FINISHES,
    defaultFinishId: 'glacier',
  },
  'iphone-18-pro-max': {
    id: 'iphone-18-pro-max',
    name: 'iPhone 18 Pro Max',
    shortName: '18 Pro Max',
    tagline: '6.9" Super Retina XDR · 440×956 pt · Compact Island',
    osLabel: 'iOS 27.2',
    isFoldable: false,
    width: 1.560,
    height: 3.268,
    depth: 0.175,
    cornerRadius: 0.292,
    screenInset: 0.042,
    screenCornerRadius: 0.254,
    screenPxWidth: 1320,
    screenPxHeight: 2868,
    logicalPtWidth: 440,
    logicalPtHeight: 956,
    cutout: 'island-compact',
    cameraLayout: 'pro-plateau',
    finishes: PRO_18_FINISHES,
    defaultFinishId: 'burgundy',
  },
  'iphone-17-air': {
    id: 'iphone-17-air',
    name: 'iPhone Air',
    shortName: 'Air',
    tagline: '6.5" Super Retina XDR · 420×912 pt · 5.64 mm',
    osLabel: 'iOS 27.2',
    isFoldable: false,
    width: 1.494,
    height: 3.124,
    depth: 0.1128,
    cornerRadius: 0.284,
    screenInset: 0.048,
    screenCornerRadius: 0.238,
    screenPxWidth: 1260,
    screenPxHeight: 2736,
    logicalPtWidth: 420,
    logicalPtHeight: 912,
    cutout: 'island',
    cameraLayout: 'air-pill',
    finishes: AIR_FINISHES,
    defaultFinishId: 'sky-blue',
  },
  'iphone-17-pro': {
    id: 'iphone-17-pro',
    name: 'iPhone 17 Pro',
    shortName: '17 Pro',
    tagline: '6.3" Super Retina XDR · 402×874 pt',
    osLabel: 'iOS 27.2',
    isFoldable: false,
    width: 1.438,
    height: 3.000,
    depth: 0.175,
    cornerRadius: 0.275,
    screenInset: 0.044,
    screenCornerRadius: 0.234,
    screenPxWidth: 1206,
    screenPxHeight: 2622,
    logicalPtWidth: 402,
    logicalPtHeight: 874,
    cutout: 'island',
    cameraLayout: 'pro-plateau',
    finishes: PRO_17_FINISHES,
    defaultFinishId: 'silver',
  },
  'iphone-17-pro-max': {
    id: 'iphone-17-pro-max',
    name: 'iPhone 17 Pro Max',
    shortName: '17 Pro Max',
    tagline: '6.9" Super Retina XDR · 440×956 pt',
    osLabel: 'iOS 27.2',
    isFoldable: false,
    width: 1.560,
    height: 3.268,
    depth: 0.175,
    cornerRadius: 0.292,
    screenInset: 0.044,
    screenCornerRadius: 0.252,
    screenPxWidth: 1320,
    screenPxHeight: 2868,
    logicalPtWidth: 440,
    logicalPtHeight: 956,
    cutout: 'island',
    cameraLayout: 'pro-plateau',
    finishes: PRO_17_FINISHES,
    defaultFinishId: 'deep-blue',
  },
  'iphone-16': {
    id: 'iphone-16',
    name: 'iPhone 16',
    shortName: '16',
    tagline: '6.1" Super Retina XDR · 393×852 pt',
    osLabel: 'iOS 26',
    isFoldable: false,
    width: 1.432,
    height: 2.952,
    depth: 0.156,
    cornerRadius: 0.268,
    screenInset: 0.058,
    screenCornerRadius: 0.212,
    screenPxWidth: 1179,
    screenPxHeight: 2556,
    logicalPtWidth: 393,
    logicalPtHeight: 852,
    cutout: 'island',
    cameraLayout: 'dual-vertical',
    finishes: IPHONE_16_FINISHES,
    defaultFinishId: 'white',
  },
};

export const DEVICE_LIST: DeviceSpec[] = [
  DEVICE_PRESETS['iphone-duo'],
  DEVICE_PRESETS['iphone-18-pro'],
  DEVICE_PRESETS['iphone-18-pro-max'],
  DEVICE_PRESETS['iphone-17-air'],
  DEVICE_PRESETS['iphone-17-pro'],
  DEVICE_PRESETS['iphone-17-pro-max'],
];

/** Non-foldable (bar) devices only — convenient when foldable previews should be excluded. */
export const BAR_DEVICE_LIST: DeviceSpec[] = DEVICE_LIST.filter((d) => !d.isFoldable);

/** Filter the device catalog by foldable capability or explicit allowlist. */
export function filterDevices(options?: {
  includeFoldable?: boolean;
  allowedModels?: readonly DeviceId[];
}): DeviceSpec[] {
  let list = DEVICE_LIST;
  if (options?.includeFoldable === false) {
    list = list.filter((d) => !d.isFoldable);
  }
  if (options?.allowedModels) {
    const allow = new Set(options.allowedModels);
    list = list.filter((d) => allow.has(d.id));
  }
  return list;
}

/**
 * Computes a camera distance that keeps a subject of `subjectWidth` world units
 * comfortably framed even inside narrow portrait containers.
 */
export function computeAspectFitDistance(
  baseDistance: number,
  containerAspect: number,
  subjectWidth: number,
  fovDeg = 26,
  fillRatio = 0.8
): number {
  if (!Number.isFinite(containerAspect) || containerAspect <= 0) return baseDistance;
  const halfFovRad = (fovDeg * Math.PI) / 360;
  const halfWidth = subjectWidth / 2;
  const required = halfWidth / (Math.tan(halfFovRad) * containerAspect * fillRatio);
  return Math.max(baseDistance, Math.min(22, required));
}

export function getDeviceSpec(id: DeviceId = 'iphone-duo'): DeviceSpec {
  return DEVICE_PRESETS[id] ?? DEVICE_PRESETS['iphone-duo'];
}

export function getFinishSpec(spec: DeviceSpec, finishId?: string): FinishSpec {
  if (!finishId) {
    return spec.finishes.find((f) => f.id === spec.defaultFinishId) ?? spec.finishes[0];
  }
  return spec.finishes.find((f) => f.id === finishId) ?? spec.finishes[0];
}

export function getDuoPoseSpec(pose: DuoPose = 'book'): DuoPoseSpec {
  return DUO_POSES[pose] ?? DUO_POSES.book;
}
