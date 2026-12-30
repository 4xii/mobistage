export { Phone3D } from './react/Phone3D';
export type { Phone3DProps } from './react/Phone3D';

export { PhoneStage } from './react/PhoneStage';
export type { PhoneStageProps } from './react/PhoneStage';

export {
  createPhoneEngine,
  DEVICE_PRESETS,
  DEVICE_LIST,
  BAR_DEVICE_LIST,
  DUO_POSES,
  DUO_POSE_LIST,
  filterDevices,
  computeAspectFitDistance,
  getDeviceSpec,
  getFinishSpec,
  getDuoPoseSpec,
  renderSampleScreenCanvas,
  createContinuousRectShape,
  applyPlanarUVs,
  createPillShape,
  computeMatrix3dFromQuad,
} from './core/index';

export type {
  DeviceId,
  DeviceSpec,
  DuoPose,
  DuoPoseSpec,
  DuoBarEdge,
  PowerState,
  DynamicIslandMode,
  LiveActivityType,
  LayoutDirection,
  StatusBarStyle,
  ScreenPreviewMode,
  HardwareButtonId,
  AuditOverlayOptions,
  DeviceInteractionEvent,
  FinishSpec,
  LightingPreset,
  CameraPreset,
  CameraState,
  ScreenFit,
  SampleScreenId,
  MediaSource,
  PerfStats,
  PhoneEngineOptions,
  PhoneEngineHandle,
  ScreenProjectionState,
} from './core/index';
