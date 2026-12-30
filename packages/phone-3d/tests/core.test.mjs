import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAR_DEVICE_LIST,
  DEVICE_LIST,
  DEVICE_PRESETS,
  DUO_POSE_LIST,
  DUO_POSES,
  computeAspectFitDistance,
  computeMatrix3dFromQuad,
  filterDevices,
  getDeviceSpec,
  getDuoPoseSpec,
  getFinishSpec,
} from '../dist/core.js';

test('DEVICE_LIST and DEVICE_PRESETS expose valid specs', () => {
  assert.ok(DEVICE_LIST.length >= 6);
  for (const spec of DEVICE_LIST) {
    assert.equal(DEVICE_PRESETS[spec.id].id, spec.id);
    assert.ok(spec.width > 0 && spec.height > 0 && spec.depth > 0);
    assert.ok(spec.finishes.length > 0);
    const defaultFinish = getFinishSpec(spec, spec.defaultFinishId);
    assert.equal(defaultFinish.id, spec.defaultFinishId);
  }
});

test('getDeviceSpec and getFinishSpec fall back safely on unknown ids', () => {
  const fallback = getDeviceSpec('non-existent-device');
  assert.equal(fallback.id, 'iphone-duo');
  const finish = getFinishSpec(fallback, 'unknown-finish');
  assert.equal(finish.id, fallback.finishes[0].id);
});

test('DUO_POSE_LIST covers all 6 official poses with valid camera distances', () => {
  assert.equal(DUO_POSE_LIST.length, 6);
  for (const pose of DUO_POSE_LIST) {
    assert.equal(DUO_POSES[pose.id].id, pose.id);
    assert.ok(pose.foldAngle >= 0 && pose.foldAngle <= 180);
    const dist = Math.hypot(...pose.cameraPos);
    assert.ok(dist >= 9.0, `Expected ${pose.id} camera distance >= 9.0 for pedestal framing, got ${dist}`);
  }
  assert.equal(getDuoPoseSpec('book').id, 'book');
});

test('computeMatrix3dFromQuad produces an identity-like matrix for a matching rectangle', () => {
  const w = 390;
  const h = 844;
  const matrix = computeMatrix3dFromQuad(
    w,
    h,
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h }
  );
  assert.ok(typeof matrix === 'string');
  assert.ok(matrix.startsWith('matrix3d(') && matrix.endsWith(')'));
  assert.ok(!matrix.includes('NaN'));
  assert.ok(!matrix.includes('Infinity'));
});

test('BAR_DEVICE_LIST and filterDevices exclude foldables and honor allowlists', () => {
  assert.ok(BAR_DEVICE_LIST.length > 0);
  assert.ok(BAR_DEVICE_LIST.every((d) => !d.isFoldable));
  assert.equal(filterDevices({ includeFoldable: false }).length, BAR_DEVICE_LIST.length);
  const subset = filterDevices({ allowedModels: ['iphone-18-pro', 'iphone-18-pro-max'] });
  assert.deepEqual(
    subset.map((d) => d.id),
    ['iphone-18-pro', 'iphone-18-pro-max']
  );
});

test('computeAspectFitDistance pulls camera back in narrow portrait containers', () => {
  const wide = computeAspectFitDistance(10.35, 16 / 9, 3.3, 26, 0.82);
  const narrow = computeAspectFitDistance(10.35, 460 / 640, 3.3, 26, 0.82);
  assert.equal(wide, 10.35);
  assert.ok(narrow > wide, `Expected narrow container distance (${narrow}) > ${wide}`);
});
