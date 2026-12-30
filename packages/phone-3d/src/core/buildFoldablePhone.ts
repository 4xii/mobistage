import * as THREE from 'three';
import type { DeviceSpec, FinishSpec, HardwareButtonId } from './types';
import type { DeviceMaterials } from './materials';
import type { BuiltDevice } from './buildBarPhone';
import { createScreenShaderMaterial } from './screenShader';
import {
  applyPlanarUVs,
  createBottomEdgeDetails,
  createCameraLensAssembly,
  createContinuousRectShape,
  createPillShape,
  createSideButton,
  type InteractiveButtonHandle,
} from './geometry';

/**
 * Pixel-accurate articulated foldable iPhone Duo (164.6 × 117.8 × 5.2 mm unfolded):
 * - Grade 5 Titanium 5.2 mm ultra-thin wing frames (40-seg G2 squircles, 10-seg chamfers)
 * - Precision multi-link titanium hinge spine with micro-etched articulation grooves
 * - Left wing back  = 5.4" Super Retina XDR outer display (1398×2034, analytical SDF corners,
 *                     top-right multi-coated punch-hole front camera)
 * - Right wing back = Ceramic Shield rear + mirror emblem + 48MP Dual Fusion visor bar + True Tone flash
 * - Right rail      = Touch ID Sapphire Side Button + Volume Up / Volume Down (all raycastable!)
 * - Inner side      = Continuous 7.6" Nano-Texture flexible OLED (112×36 silky deformable mesh)
 *                     with analytical SDF squircle corners, 24-tap Vogel optical fold blur,
 *                     crease AO, and smooth outer handoff.
 */
export function buildFoldablePhone(
  spec: DeviceSpec,
  _finish: FinishSpec,
  materials: DeviceMaterials,
  innerScreenTexture: THREE.Texture,
  coverScreenTexture: THREE.Texture,
  innerHudTexture: THREE.Texture,
  coverHudTexture: THREE.Texture
): BuiltDevice {
  const root = new THREE.Group();
  const poseRig = new THREE.Group();
  root.add(poseRig);

  const foldRig = new THREE.Group();
  poseRig.add(foldRig);

  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const buttons: InteractiveButtonHandle[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const W = spec.width; // 1.622 (81.1mm)
  const H = spec.height; // 2.356 (117.8mm)
  const T = spec.depth; // 0.104 (5.2mm ultra-thin!)
  const g = spec.hingeHalfGap ?? 0.024;
  const cornerR = spec.cornerRadius;
  const hingeEdgeR = 0.012;
  const bevel = 0.015;

  // Inner wing pivots sitting directly on the flexible OLED neutral plane (z = 0)
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-g, 0, 0);
  foldRig.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(g, 0, 0);
  foldRig.add(rightPivot);

  const makeWingBody = (isLeft: boolean) => {
    const rL = isLeft ? cornerR - bevel : hingeEdgeR;
    const rR = isLeft ? hingeEdgeR : cornerR - bevel;
    const shape = createContinuousRectShape(W - bevel * 2, H - bevel * 2, rL, rR, 38);
    const geo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: T - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 9,
        curveSegments: 38,
      })
    );
    geo.center();
    geo.translate(isLeft ? -W / 2 : W / 2, 0, -T / 2);
    const mesh = new THREE.Mesh(geo, materials.frame);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  leftPivot.add(makeWingBody(true));
  rightPivot.add(makeWingBody(false));

  // Inner ultra-slim dark OLED protective lip bezel on both wings (tight to hinge edge = zero V-gap!)
  const makeInnerBezel = (isLeft: boolean) => {
    const rL = isLeft ? cornerR - 0.020 : 0.004;
    const rR = isLeft ? 0.004 : cornerR - 0.020;
    const shape = createContinuousRectShape(W - 0.010, H - 0.026, rL, rR, 36);
    const geo = track(new THREE.ShapeGeometry(shape, 36));
    const mesh = new THREE.Mesh(geo, materials.bezel);
    mesh.position.set(isLeft ? -W / 2 - 0.005 : W / 2 + 0.005, 0, 0.0008);
    return mesh;
  };
  leftPivot.add(makeInnerBezel(true));
  rightPivot.add(makeInnerBezel(false));

  // Flexible black OLED center bridge backing behind the hinge arc (eliminates any V-gap at top/bottom!)
  const bridgeBackingGeo = track(new THREE.PlaneGeometry(g * 2.5, H - 0.026, 12, 1));
  const bridgeBacking = new THREE.Mesh(bridgeBackingGeo, materials.bezel);
  bridgeBacking.position.set(0, 0, -0.004);
  foldRig.add(bridgeBacking);

  // Flush Titanium antenna injection seams on outer edges
  const antGeo = track(new THREE.BoxGeometry(0.006, 0.019, T * 0.90));
  for (const ay of [H * 0.35, -H * 0.35]) {
    const aL = new THREE.Mesh(antGeo, materials.antenna);
    aL.position.set(-W + 0.002, ay, -T / 2);
    leftPivot.add(aL);
    const aR = new THREE.Mesh(antGeo, materials.antenna);
    aR.position.set(W - 0.002, ay, -T / 2);
    rightPivot.add(aR);
  }

  // --- LEFT WING BACK = 5.4" OUTER COVER SUPER RETINA XDR DISPLAY ---
  const coverInsetX = 0.056;
  const coverInsetY = 0.056;
  const coverW = W - coverInsetX * 2;
  const coverH = H - coverInsetY * 2;
  const coverR = spec.screenCornerRadius;

  // Deep black Ceramic Shield cover bezel (straight left hinge edge, rounded outer right corners)
  const coverBezelShape = createContinuousRectShape(W - 0.022, H - 0.022, 0.012, cornerR - 0.018, 36);
  const coverBezelGeo = track(new THREE.ShapeGeometry(coverBezelShape, 36));
  const coverBezelMesh = new THREE.Mesh(coverBezelGeo, materials.bezel);
  coverBezelMesh.rotation.y = Math.PI;
  coverBezelMesh.position.set(-W / 2, 0, -T - 0.0012);
  leftPivot.add(coverBezelMesh);

  // Active 5.4" Outer OLED Display using analytical SDF squircle + 24-tap Liquid Glass shader!
  const coverGeo = track(new THREE.PlaneGeometry(coverW, coverH, 1, 1));
  applyPlanarUVs(coverGeo, coverW, coverH);

  const coverScreenMaterial = createScreenShaderMaterial({
    contentMap: coverScreenTexture,
    mainContentMap: innerScreenTexture,
    hudMap: coverHudTexture,
    widthPx: spec.coverScreenPxWidth ?? 1398,
    heightPx: spec.coverScreenPxHeight ?? 2034,
    aspect: coverW / coverH,
    cornerRadiusLeft: 0.032 / coverH,
    cornerRadiusRight: coverR / coverH,
    isFoldableInner: false,
  });
  extraMaterials.push(coverScreenMaterial);

  const coverScreenMesh = new THREE.Mesh(coverGeo, coverScreenMaterial);
  coverScreenMesh.rotation.y = Math.PI;
  coverScreenMesh.position.set(-W / 2, 0, -T - 0.0028);
  leftPivot.add(coverScreenMesh);

  const coverGlassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.085,
    roughness: 0.022,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 1.55,
    depthWrite: false,
  });
  extraMaterials.push(coverGlassMaterial);
  const coverGlassMesh = new THREE.Mesh(coverBezelGeo, coverGlassMaterial);
  coverGlassMesh.rotation.y = Math.PI;
  coverGlassMesh.position.set(-W / 2, 0, -T - 0.0038);
  leftPivot.add(coverGlassMesh);

  // Outer Front-Facing Corner Camera (sleek ~22pt top-right punch-hole with generous status clearance)
  const coverCutoutGroup = new THREE.Group();
  const camOuterGeo = track(new THREE.CircleGeometry(0.036, 40));
  const camOuterMat = new THREE.MeshBasicMaterial({ color: 0x040406 });
  extraMaterials.push(camOuterMat);
  coverCutoutGroup.add(new THREE.Mesh(camOuterGeo, camOuterMat));

  const camOpticGeo = track(new THREE.CircleGeometry(0.018, 32));
  const camOptic = new THREE.Mesh(camOpticGeo, materials.innerOptic);
  camOptic.position.z = 0.0006;
  coverCutoutGroup.add(camOptic);

  const camGlintGeo = track(new THREE.CircleGeometry(0.005, 16));
  const camGlintMat = new THREE.MeshBasicMaterial({
    color: 0xbfe0ff,
    transparent: true,
    opacity: 0.56,
  });
  extraMaterials.push(camGlintMat);
  const camGlint = new THREE.Mesh(camGlintGeo, camGlintMat);
  camGlint.position.set(0.005, 0.005, 0.0012);
  coverCutoutGroup.add(camGlint);

  coverCutoutGroup.position.set(coverW / 2 - 0.105, coverH / 2 - 0.098, 0.0016);
  coverScreenMesh.add(coverCutoutGroup);

  // Ultra-slim outer earpiece slit along top bezel
  const coverEarShape = createPillShape(0.28, 0.009, 10);
  const coverEarGeo = track(new THREE.ShapeGeometry(coverEarShape, 10));
  const coverEar = new THREE.Mesh(coverEarGeo, materials.portDark);
  coverEar.position.set(0, coverH / 2 + 0.024, 0.0012);
  coverScreenMesh.add(coverEar);

  // --- RIGHT WING BACK = CERAMIC SHIELD BACK + 48MP DUAL FUSION CAMERA BAR ---
  const backPlateShape = createContinuousRectShape(W - 0.022, H - 0.022, cornerR - 0.018, 0.012, 36);
  const backPlateGeo = track(new THREE.ShapeGeometry(backPlateShape, 36));
  const backPlate = new THREE.Mesh(backPlateGeo, materials.backGlass);
  backPlate.rotation.y = Math.PI;
  backPlate.position.set(W / 2, 0, -T - 0.0012);
  rightPivot.add(backPlate);

  // Horizontal 48MP Dual Fusion Camera Visor Bar (upper back of right wing)
  const camBarGroup = new THREE.Group();
  camBarGroup.rotation.y = Math.PI;
  camBarGroup.position.set(W / 2, H / 2 - 0.315, -T - 0.0016);

  const barW = W * 0.82;
  const barH = 0.42;
  const barShape = createPillShape(barW, barH, 28);
  const barGeo = track(
    new THREE.ExtrudeGeometry(barShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 9,
    })
  );
  barGeo.center();
  const barMesh = new THREE.Mesh(barGeo, materials.plateau);
  barMesh.position.set(-0.01, 0, 0.021);
  camBarGroup.add(barMesh);

  // 48MP Fusion Main + 48MP Fusion Ultra Wide 7-element sapphire lenses
  const lensR = 0.145;
  for (const lx of [-0.365, 0.015]) {
    const lens = createCameraLensAssembly(
      lensR,
      materials.lensRing,
      materials.lensBarrel,
      materials.lensGlass,
      materials.innerOptic,
      materials.lensChamfer
    );
    lens.position.set(lx, 0, 0.044);
    camBarGroup.add(lens);
  }

  // Rear Acoustic Mic pinhole + Adaptive True Tone LED Flash
  const rearMicGeo = track(new THREE.CircleGeometry(0.014, 24));
  const rearMic = new THREE.Mesh(rearMicGeo, materials.portDark);
  rearMic.position.set(0.24, 0, 0.060);
  camBarGroup.add(rearMic);

  const flashCoreGeo = track(new THREE.CircleGeometry(0.062, 48));
  const flashCore = new THREE.Mesh(flashCoreGeo, materials.flash);
  flashCore.position.set(0.41, 0, 0.060);
  camBarGroup.add(flashCore);

  const flashRingGeo = track(new THREE.TorusGeometry(0.068, 0.007, 10, 48));
  const flashRing = new THREE.Mesh(flashRingGeo, materials.lensChamfer);
  flashRing.position.set(0.41, 0, 0.0612);
  camBarGroup.add(flashRing);

  rightPivot.add(camBarGroup);

  // --- INTERACTIVE HARDWARE SIDE BUTTONS ON RIGHT WING RAIL ---
  // Official Apple iPhone Duo: Touch ID built directly into the slightly wider sapphire Side Button!
  const sideThick = T * 0.42;
  const registerRightButton = (
    id: HardwareButtonId,
    mesh: THREE.Group,
    pos: THREE.Vector3,
    travel = 0.010
  ) => {
    mesh.position.copy(pos);
    rightPivot.add(mesh);
    buttons.push({
      id,
      mesh,
      pressAxis: new THREE.Vector3(-1, 0, 0),
      basePosition: pos.clone(),
      travel,
      currentPress: 0,
      targetPress: 0,
    });
  };

  registerRightButton(
    'power',
    createSideButton(0.295, sideThick * 1.18, 0.018, materials.sapphireCap, {
      id: 'power',
      trimMaterial: materials.portMetal,
    }),
    new THREE.Vector3(W + 0.002, H * 0.19, -T / 2),
    0.008
  );
  registerRightButton(
    'volume-up',
    createSideButton(0.185, sideThick, 0.020, materials.frame, { id: 'volume-up' }),
    new THREE.Vector3(W + 0.004, H * 0.055, -T / 2)
  );
  registerRightButton(
    'volume-down',
    createSideButton(0.185, sideThick, 0.020, materials.frame, { id: 'volume-down' }),
    new THREE.Vector3(W + 0.004, -H * 0.055, -T / 2)
  );

  // Action button on Left wing outer rail (convenient thumb access when closed!)
  const actionMesh = createSideButton(0.135, sideThick, 0.020, materials.frame, { id: 'action' });
  const actionPos = new THREE.Vector3(-W - 0.004, H * 0.18, -T / 2);
  actionMesh.position.copy(actionPos);
  leftPivot.add(actionMesh);
  buttons.push({
    id: 'action',
    mesh: actionMesh,
    pressAxis: new THREE.Vector3(1, 0, 0),
    basePosition: actionPos.clone(),
    travel: 0.010,
    currentPress: 0,
    targetPress: 0,
  });

  // Bottom details: USB-C + Pentalobe screws + speaker arrays on right wing, acoustic array on left wing
  const bottomRight = createBottomEdgeDetails(W, T, materials.portDark, materials.portMetal, {
    centerX: W / 2,
    holeCountLeft: 4,
    holeCountRight: 5,
    includePort: true,
    includeScrews: true,
  });
  bottomRight.position.set(0, -H / 2, -T / 2);
  rightPivot.add(bottomRight);

  const bottomLeft = createBottomEdgeDetails(W, T, materials.portDark, materials.portMetal, {
    centerX: -W / 2,
    holeCountLeft: 5,
    holeCountRight: 5,
    includePort: false,
    includeScrews: false,
  });
  bottomLeft.position.set(0, -H / 2, -T / 2);
  leftPivot.add(bottomLeft);

  // --- PRECISION GRADE 5 TITANIUM MULTI-LINK ARTICULATED HINGE SPINE ---
  const hingeGroup = new THREE.Group();
  const hingeRadius = T * 0.58;
  const hingeGeo = track(new THREE.CylinderGeometry(hingeRadius, hingeRadius, H * 0.996, 64));
  const hingeBody = new THREE.Mesh(hingeGeo, materials.hinge);
  hingeBody.castShadow = true;
  hingeGroup.add(hingeBody);

  // Chamfered titanium hinge endcaps top & bottom
  const capGeo = track(new THREE.CylinderGeometry(hingeRadius * 0.88, hingeRadius * 1.0, 0.036, 48));
  const topCap = new THREE.Mesh(capGeo, materials.frame);
  topCap.position.y = H / 2 - 0.015;
  hingeGroup.add(topCap);
  const botCap = new THREE.Mesh(capGeo, materials.frame);
  botCap.position.y = -H / 2 + 0.015;
  hingeGroup.add(botCap);

  // Precision micro-etched articulation seams & bright chamfer lines along titanium hinge spine
  const grooveGeo = track(new THREE.TorusGeometry(hingeRadius * 1.003, 0.0028, 10, 48));
  grooveGeo.rotateX(Math.PI / 2);
  for (const gy of [-H * 0.44, -H * 0.24, H * 0.24, H * 0.44]) {
    const gr = new THREE.Mesh(grooveGeo, materials.portDark);
    gr.position.y = gy;
    hingeGroup.add(gr);
  }

  foldRig.add(hingeGroup);

  // --- CONTINUOUS 7.6" NANO-TEXTURE FLEXIBLE INNER OLED DISPLAY ---
  const innerMargin = spec.screenInset;
  const innerTotalW = (W + g - innerMargin) * 2;
  const innerH = H - innerMargin * 2;
  const segX = 64;
  const segY = 1;

  const screenGeo = track(new THREE.PlaneGeometry(innerTotalW, innerH, segX, segY));
  const posAttr = screenGeo.attributes.position as THREE.BufferAttribute;
  const normAttr = screenGeo.attributes.normal as THREE.BufferAttribute;
  const baseXs = new Float32Array(posAttr.count);
  const baseYs = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    baseXs[i] = posAttr.getX(i);
    baseYs[i] = posAttr.getY(i);
  }

  // Analytical SDF squircle corners directly in fragment shader -> razor-sharp at any zoom!
  const screenMaterial = createScreenShaderMaterial({
    contentMap: innerScreenTexture,
    hudMap: innerHudTexture,
    widthPx: spec.screenPxWidth,
    heightPx: spec.screenPxHeight,
    aspect: innerTotalW / innerH,
    cornerRadiusLeft: spec.screenCornerRadius / innerH,
    cornerRadiusRight: spec.screenCornerRadius / innerH,
    isFoldableInner: true,
  });
  extraMaterials.push(screenMaterial);

  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  foldRig.add(screenMesh);

  // High-res G2 squircle alpha mask strictly for the subtle Nano-Texture clearcoat specular layer
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 1024;
  maskCanvas.height = 720;
  const mctx = maskCanvas.getContext('2d')!;
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, 1024, 720);
  mctx.fillStyle = '#ffffff';
  const radPx = Math.round((spec.screenCornerRadius / innerTotalW) * 1024);
  mctx.beginPath();
  mctx.moveTo(radPx, 0);
  mctx.arcTo(1024, 0, 1024, 720, radPx);
  mctx.arcTo(1024, 720, 0, 720, radPx);
  mctx.arcTo(0, 720, 0, 0, radPx);
  mctx.arcTo(0, 0, 1024, 0, radPx);
  mctx.closePath();
  mctx.fill();
  const alphaMask = new THREE.CanvasTexture(maskCanvas);

  // Authentic Nano-Texture Satin Anti-Reflective OLED Finish (softer roughness than glossy outer glass!)
  const screenGlassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    alphaMap: alphaMask,
    transparent: true,
    opacity: 0.06,
    roughness: 0.13,
    metalness: 0.04,
    clearcoat: 0.68,
    clearcoatRoughness: 0.11,
    envMapIntensity: 1.08,
    depthWrite: false,
  });
  extraMaterials.push(screenGlassMaterial);
  const innerGlassMesh = new THREE.Mesh(screenGeo, screenGlassMaterial);
  innerGlassMesh.position.z = 0.0014;
  foldRig.add(innerGlassMesh);

  // Smooth circular-arc hinge bend kinematics for any foldAngle in [0, 180]
  const applyFoldAngle = (deg: number) => {
    const clamped = Math.max(0, Math.min(180, deg));
    const phi = ((180 - clamped) / 2) * (Math.PI / 180); // 0 = flat, PI/2 = closed
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);

    leftPivot.rotation.y = phi;
    rightPivot.rotation.y = -phi;

    const foldT = 1 - clamped / 180; // 0 flat -> 1 closed
    const zScreenOffset = 0.0046;
    const effectiveGap = g;
    const arcLen = Math.max(0.001, effectiveGap);
    const oledCenterZ =
      phi > 0.001
        ? -(arcLen / Math.max(sinP, 0.001)) * (1 - cosP) + zScreenOffset * cosP
        : zScreenOffset;
    const hingeScaleZ = 0.72 + foldT * 0.24;
    // Mathematically guarantee the titanium hinge spine stays strictly behind the curved OLED trough
    const minClearZ = oledCenterZ - hingeRadius * hingeScaleZ - 0.008;
    const desiredZ = -T * (0.56 * (1 - foldT) + 0.78 * foldT);
    hingeGroup.position.set(0, 0, Math.min(desiredZ, minClearZ));
    hingeGroup.scale.set(0.82 + foldT * 0.24, 1, hingeScaleZ);

    // Deform inner flexible OLED mesh along tangent circular arc in [-g, +g]

    for (let i = 0; i < posAttr.count; i++) {
      const s = baseXs[i];
      const y = baseYs[i];
      let x = s;
      let z = zScreenOffset;
      let nx = 0;
      let nz = 1;

      if (phi > 0.001) {
        if (Math.abs(s) <= arcLen) {
          const u = s / arcLen;
          const theta = u * phi;
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);
          const R = arcLen / Math.max(sinP, 0.001);
          x = (R - zScreenOffset) * sinT;
          z = -R * (cosT - cosP) + zScreenOffset * cosT;
          nx = -sinT;
          nz = cosT;
        } else if (s < -arcLen) {
          const dx = s + effectiveGap;
          x = -effectiveGap + dx * cosP + zScreenOffset * sinP;
          z = -dx * sinP + zScreenOffset * cosP;
          nx = sinP;
          nz = cosP;
        } else {
          const dx = s - effectiveGap;
          x = effectiveGap + dx * cosP - zScreenOffset * sinP;
          z = dx * sinP + zScreenOffset * cosP;
          nx = -sinP;
          nz = cosP;
        }
      }
      posAttr.setXYZ(i, x, y, z);
      normAttr.setXYZ(i, nx, 0, nz);
    }
    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;

    // Tuck center black bridge smoothly inside the hinge crease
    bridgeBacking.position.z =
      phi > 0.001 ? -(arcLen / Math.max(sinP, 0.001)) * (1 - cosP) - 0.003 : -0.003;
    bridgeBacking.visible = clamped > 4;

    // Update GPU shader fold amount for crease AO, curvature specular, and progressive blur
    screenMaterial.uniforms.uFoldAmount.value = sinP;

    // Keep book center of gravity accurately centered when closing
    foldRig.position.z = -foldT * (W * 0.47);

    // Only hide inner OLED once completely shut (< 1.5°); above that, optical blur + OLED fade handles it smoothly!
    const innerVisible = clamped > 1.5;
    screenMesh.visible = innerVisible;
    innerGlassMesh.visible = innerVisible;
  };

  applyFoldAngle(spec.defaultFoldAngle ?? 126);

  return {
    root,
    poseRig,
    screenMesh,
    screenMaterial,
    screenGlassMaterial,
    coverScreenMesh,
    coverScreenMaterial,
    coverGlassMaterial,
    coverCutoutMesh: coverCutoutGroup,
    buttons,
    setFoldAngle: applyFoldAngle,
    getScreenQuad: (surface) => {
      root.updateMatrixWorld(true);
      if (surface === 'cover') {
        const hw = coverW / 2;
        const hh = coverH / 2;
        const tl = new THREE.Vector3(-hw, hh, 0.002).applyMatrix4(coverScreenMesh.matrixWorld);
        const tr = new THREE.Vector3(hw, hh, 0.002).applyMatrix4(coverScreenMesh.matrixWorld);
        const br = new THREE.Vector3(hw, -hh, 0.002).applyMatrix4(coverScreenMesh.matrixWorld);
        const bl = new THREE.Vector3(-hw, -hh, 0.002).applyMatrix4(coverScreenMesh.matrixWorld);
        const center = new THREE.Vector3(0, 0, 0.002).applyMatrix4(coverScreenMesh.matrixWorld);
        const normal = new THREE.Vector3(0, 0, 1)
          .applyQuaternion(coverScreenMesh.getWorldQuaternion(new THREE.Quaternion()))
          .normalize();
        return {
          tl,
          tr,
          br,
          bl,
          normal,
          center,
          pixelWidth: spec.coverScreenPxWidth ?? 1398,
          pixelHeight: spec.coverScreenPxHeight ?? 2034,
          cornerRadiusPx: Math.round((coverR / coverW) * (spec.coverScreenPxWidth ?? 1398)),
        };
      }

      const hw = innerTotalW / 2;
      const hh = innerH / 2;
      const z = 0.005;
      const tl = new THREE.Vector3(-hw, hh, z).applyMatrix4(foldRig.matrixWorld);
      const tr = new THREE.Vector3(hw, hh, z).applyMatrix4(foldRig.matrixWorld);
      const br = new THREE.Vector3(hw, -hh, z).applyMatrix4(foldRig.matrixWorld);
      const bl = new THREE.Vector3(-hw, -hh, z).applyMatrix4(foldRig.matrixWorld);
      const center = new THREE.Vector3(0, 0, z).applyMatrix4(foldRig.matrixWorld);
      const normal = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(foldRig.getWorldQuaternion(new THREE.Quaternion()))
        .normalize();
      return {
        tl,
        tr,
        br,
        bl,
        normal,
        center,
        pixelWidth: spec.screenPxWidth,
        pixelHeight: spec.screenPxHeight,
        cornerRadiusPx: Math.round((spec.screenCornerRadius / innerTotalW) * spec.screenPxWidth),
      };
    },
    dispose: () => {
      alphaMask.dispose();
      geometries.forEach((geo) => geo.dispose());
      extraMaterials.forEach((mat) => mat.dispose());
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !geometries.includes(obj.geometry)) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
