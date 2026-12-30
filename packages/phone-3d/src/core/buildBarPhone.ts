import * as THREE from 'three';
import type { DeviceSpec, FinishSpec, HardwareButtonId } from './types';
import type { DeviceMaterials } from './materials';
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

export interface BuiltDevice {
  root: THREE.Group;
  /** Group rotated/translated for iPhone Duo 6 official poses (or identity for bar phones) */
  poseRig: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.ShaderMaterial;
  screenGlassMaterial: THREE.MeshPhysicalMaterial;
  coverScreenMesh?: THREE.Mesh;
  coverScreenMaterial?: THREE.ShaderMaterial;
  coverGlassMaterial?: THREE.MeshPhysicalMaterial;
  coverCutoutMesh?: THREE.Object3D;
  /** Interactive physical hardware buttons for 3D raycasting & press depression animation */
  buttons: InteractiveButtonHandle[];
  /** World-space screen corner helper for live iframe homography */
  getScreenQuad: (surface: 'main' | 'cover') => {
    tl: THREE.Vector3;
    tr: THREE.Vector3;
    br: THREE.Vector3;
    bl: THREE.Vector3;
    normal: THREE.Vector3;
    center: THREE.Vector3;
    pixelWidth: number;
    pixelHeight: number;
    cornerRadiusPx: number;
  } | null;
  setFoldAngle?: (deg: number) => void;
  dispose: () => void;
}

export function buildBarPhone(
  spec: DeviceSpec,
  _finish: FinishSpec,
  materials: DeviceMaterials,
  screenTexture: THREE.Texture,
  hudTexture: THREE.Texture
): BuiltDevice {
  const root = new THREE.Group();
  const poseRig = new THREE.Group();
  root.add(poseRig);

  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const buttons: InteractiveButtonHandle[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const { width, height, depth, cornerRadius, screenInset, screenCornerRadius } = spec;
  const isPro17 = spec.cameraLayout === 'pro-plateau';
  const isAir = spec.cameraLayout === 'air-pill';
  const bevel = isAir ? Math.min(0.015, depth * 0.14) : Math.min(0.022, depth * 0.13);

  // 1. High-Tessellation CNC Aerospace Aluminum Unibody / Grade 5 Titanium Mid-Frame
  const bodyShape = createContinuousRectShape(
    width - bevel * 2,
    height - bevel * 2,
    cornerRadius - bevel,
    cornerRadius - bevel,
    40
  );
  const bodyGeo = track(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: depth - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 10,
      curveSegments: 40,
    })
  );
  bodyGeo.center();
  const bodyMesh = new THREE.Mesh(bodyGeo, materials.frame);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  poseRig.add(bodyMesh);

  // 2. Flush Precision Antenna Injection Bands (sleek flush bands, zero protruding boxes)
  const antennaGeo = track(new THREE.BoxGeometry(0.006, 0.019, depth * 0.90));
  const antennaPositions: Array<[number, number]> = [
    [-width / 2 + 0.0025, height * 0.345],
    [width / 2 - 0.0025, height * 0.345],
    [-width / 2 + 0.0025, -height * 0.345],
    [width / 2 - 0.0025, -height * 0.345],
  ];
  for (const [ax, ay] of antennaPositions) {
    const band = new THREE.Mesh(antennaGeo, materials.antenna);
    band.position.set(ax, ay, 0);
    poseRig.add(band);
  }
  const topAntGeo = track(new THREE.BoxGeometry(0.019, 0.006, depth * 0.90));
  const topAnt = new THREE.Mesh(topAntGeo, materials.antenna);
  topAnt.position.set(width * 0.27, height / 2 - 0.0025, 0);
  poseRig.add(topAnt);
  const botAnt = new THREE.Mesh(topAntGeo, materials.antenna);
  botAnt.position.set(-width * 0.27, -height / 2 + 0.0025, 0);
  poseRig.add(botAnt);

  // 3. Back Architecture (Model-Specific Authentic Apple Construction!)
  const camGroup = new THREE.Group();
  camGroup.position.z = -depth / 2 - 0.001;
  camGroup.rotation.y = Math.PI; // local +Z points outward from rear back

  if (isPro17) {
    // iPhone 17 Pro / 17 Pro Max:
    // Forged 7000-series aluminum unibody wraps rear perimeter + sculpted full-width camera plateau,
    // with a flush precision-fitted Ceramic Shield wireless-charging glass inlay below!
    const inlayW = width - 0.142;
    const inlayH = height * 0.576;
    const inlayR = cornerRadius - 0.082;
    const inlayShape = createContinuousRectShape(inlayW, inlayH, inlayR, inlayR, 36);
    const inlayGeo = track(new THREE.ShapeGeometry(inlayShape, 36));
    const inlayMesh = new THREE.Mesh(inlayGeo, materials.backGlass);
    const inlayY = -height / 2 + inlayH / 2 + 0.078;
    inlayMesh.position.set(0, inlayY, 0.0014);
    camGroup.add(inlayMesh);

    // Precision hairline micro-seam framing the Ceramic Shield glass window
    const seamOuterShape = createContinuousRectShape(
      inlayW + 0.010,
      inlayH + 0.010,
      inlayR + 0.004,
      inlayR + 0.004,
      36
    );
    const seamHole = createContinuousRectShape(inlayW - 0.001, inlayH - 0.001, inlayR, inlayR, 36);
    seamOuterShape.holes.push(seamHole);
    const seamGeo = track(new THREE.ShapeGeometry(seamOuterShape, 36));
    const seamMesh = new THREE.Mesh(seamGeo, materials.antenna);
    seamMesh.position.set(0, inlayY, 0.0010);
    camGroup.add(seamMesh);

    // Full-width Forged Aluminum Camera Plateau with smooth sculpted fillet bevel
    const platW = width * 0.875;
    const platH = width * 0.565;
    const platShape = createContinuousRectShape(platW, platH, 0.185, 0.185, 36);
    const platGeo = track(
      new THREE.ExtrudeGeometry(platShape, {
        depth: 0.046,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.018,
        bevelSegments: 9,
      })
    );
    platGeo.center();
    const platMesh = new THREE.Mesh(platGeo, materials.plateau);
    const py = height / 2 - platH / 2 - 0.095;
    platMesh.position.set(0, py, 0.023);
    camGroup.add(platMesh);

    // 3 Large 7-Element Sapphire Pro Fusion Camera Lenses in classic left triangle
    const lx = -platW * 0.255;
    const lensR = Math.min(0.158, width * 0.108);
    const lensCoords: Array<[number, number]> = [
      [lx, py + 0.172],
      [lx, py - 0.172],
      [lx + 0.335, py],
    ];
    for (const [cx, cy] of lensCoords) {
      const lens = createCameraLensAssembly(
        lensR,
        materials.lensRing,
        materials.lensBarrel,
        materials.lensGlass,
        materials.innerOptic,
        materials.lensChamfer
      );
      lens.position.set(cx, cy, 0.046);
      camGroup.add(lens);
    }

    // Right side of plateau: Adaptive Quad-LED True Tone Flash (top), Acoustic Mic (mid), LiDAR (bottom)
    const rx = platW * 0.315;
    const flashGeo = track(new THREE.CircleGeometry(0.056, 48));
    const flashMesh = new THREE.Mesh(flashGeo, materials.flash);
    flashMesh.position.set(rx, py + 0.17, 0.0645);
    camGroup.add(flashMesh);

    const flashBezelGeo = track(new THREE.TorusGeometry(0.061, 0.0065, 10, 48));
    const flashBezel = new THREE.Mesh(flashBezelGeo, materials.lensChamfer);
    flashBezel.position.set(rx, py + 0.17, 0.065);
    camGroup.add(flashBezel);

    const micGeo = track(new THREE.CircleGeometry(0.014, 24));
    const micMesh = new THREE.Mesh(micGeo, materials.portDark);
    micMesh.position.set(rx, py, 0.0645);
    camGroup.add(micMesh);

    const lidarGeo = track(new THREE.CircleGeometry(0.054, 48));
    const lidarMesh = new THREE.Mesh(lidarGeo, materials.lidarGlass);
    lidarMesh.position.set(rx, py - 0.17, 0.0645);
    camGroup.add(lidarMesh);

    const lidarRingGeo = track(new THREE.TorusGeometry(0.058, 0.0055, 10, 48));
    const lidarRing = new THREE.Mesh(lidarRingGeo, materials.lensChamfer);
    lidarRing.position.set(rx, py - 0.17, 0.065);
    camGroup.add(lidarRing);
  } else if (isAir) {
    // iPhone Air (5.64 mm ultra-thin):
    // Full Ceramic Shield satin back + sculpted full-width horizontal single-camera plateau
    const backInset = 0.022;
    const backShape = createContinuousRectShape(
      width - backInset * 2,
      height - backInset * 2,
      cornerRadius - backInset * 0.78,
      cornerRadius - backInset * 0.78,
      36
    );
    const backGeo = track(new THREE.ShapeGeometry(backShape, 36));
    const backMesh = new THREE.Mesh(backGeo, materials.backGlass);
    backMesh.position.z = 0.0005;
    camGroup.add(backMesh);

    const pillW = width * 0.84;
    const pillH = 0.39;
    const pillShape = createPillShape(pillW, pillH, 28);
    const pillGeo = track(
      new THREE.ExtrudeGeometry(pillShape, {
        depth: 0.038,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 9,
      })
    );
    pillGeo.center();
    const pillMesh = new THREE.Mesh(pillGeo, materials.plateau);
    const py = height / 2 - 0.295;
    pillMesh.position.set(0, py, 0.020);
    camGroup.add(pillMesh);

    const lens = createCameraLensAssembly(
      0.142,
      materials.lensRing,
      materials.lensBarrel,
      materials.lensGlass,
      materials.innerOptic,
      materials.lensChamfer
    );
    lens.position.set(-pillW * 0.315, py, 0.040);
    camGroup.add(lens);

    const micGeo = track(new THREE.CircleGeometry(0.014, 24));
    const mic = new THREE.Mesh(micGeo, materials.portDark);
    mic.position.set(pillW * 0.17, py, 0.056);
    camGroup.add(mic);

    const flashGeo = track(new THREE.CircleGeometry(0.052, 44));
    const flash = new THREE.Mesh(flashGeo, materials.flash);
    flash.position.set(pillW * 0.315, py, 0.056);
    camGroup.add(flash);

    const flashRingGeo = track(new THREE.TorusGeometry(0.057, 0.006, 10, 44));
    const flashRing = new THREE.Mesh(flashRingGeo, materials.lensChamfer);
    flashRing.position.set(pillW * 0.315, py, 0.0565);
    camGroup.add(flashRing);
  } else {
    // iPhone 16: Color-infused frosted glass back + vertical pill dual-camera bump
    const backInset = 0.022;
    const backShape = createContinuousRectShape(
      width - backInset * 2,
      height - backInset * 2,
      cornerRadius - backInset * 0.78,
      cornerRadius - backInset * 0.78,
      36
    );
    const backGeo = track(new THREE.ShapeGeometry(backShape, 36));
    const backMesh = new THREE.Mesh(backGeo, materials.backGlass);
    backMesh.position.z = 0.0005;
    camGroup.add(backMesh);

    const pillW = 0.39;
    const pillH = 0.79;
    const pillShape = createPillShape(pillW, pillH, 28);
    const pillGeo = track(
      new THREE.ExtrudeGeometry(pillShape, {
        depth: 0.034,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 8,
      })
    );
    pillGeo.center();
    const pillMesh = new THREE.Mesh(pillGeo, materials.plateau);
    const px = -width / 2 + 0.305;
    const py = height / 2 - 0.495;
    pillMesh.position.set(px, py, 0.018);
    camGroup.add(pillMesh);

    for (const dy of [0.19, -0.19]) {
      const lens = createCameraLensAssembly(
        0.145,
        materials.lensRing,
        materials.lensBarrel,
        materials.lensGlass,
        materials.innerOptic,
        materials.lensChamfer
      );
      lens.position.set(px, py + dy, 0.036);
      camGroup.add(lens);
    }

    const flashGeo = track(new THREE.CircleGeometry(0.052, 44));
    const flash = new THREE.Mesh(flashGeo, materials.flash);
    flash.position.set(px + 0.30, py + 0.06, 0.003);
    camGroup.add(flash);

    const micGeo = track(new THREE.CircleGeometry(0.014, 24));
    const mic = new THREE.Mesh(micGeo, materials.portDark);
    mic.position.set(px + 0.30, py - 0.10, 0.003);
    camGroup.add(mic);
  }

  poseRig.add(camGroup);

  // 4. Precision Front Perimeter Gasket & Ceramic Shield 2 Deep-Black Display Bezel
  const gasketInset = 0.013;
  const gasketShape = createContinuousRectShape(
    width - gasketInset * 2,
    height - gasketInset * 2,
    cornerRadius - gasketInset * 0.76,
    cornerRadius - gasketInset * 0.76,
    40
  );
  const gasketGeo = track(new THREE.ShapeGeometry(gasketShape, 40));
  const gasketMesh = new THREE.Mesh(gasketGeo, materials.gasket);
  gasketMesh.position.z = depth / 2 + 0.0007;
  poseRig.add(gasketMesh);

  const bezelInset = 0.019;
  const frontBezelShape = createContinuousRectShape(
    width - bezelInset * 2,
    height - bezelInset * 2,
    cornerRadius - bezelInset * 0.72,
    cornerRadius - bezelInset * 0.72,
    40
  );
  const frontBezelGeo = track(new THREE.ShapeGeometry(frontBezelShape, 40));
  const frontBezel = new THREE.Mesh(frontBezelGeo, materials.bezel);
  frontBezel.position.z = depth / 2 + 0.0016;
  poseRig.add(frontBezel);

  // 5. Active Super Retina XDR OLED Screen (Analytical SDF Squircle + 24-Tap Liquid Glass Shader!)
  const screenW = width - screenInset * 2;
  const screenH = height - screenInset * 2;
  const screenGeo = track(new THREE.PlaneGeometry(screenW, screenH, 1, 1));
  applyPlanarUVs(screenGeo, screenW, screenH);

  const screenMaterial = createScreenShaderMaterial({
    contentMap: screenTexture,
    hudMap: hudTexture,
    widthPx: spec.screenPxWidth,
    heightPx: spec.screenPxHeight,
    aspect: screenW / screenH,
    cornerRadiusLeft: screenCornerRadius / screenH,
    cornerRadiusRight: screenCornerRadius / screenH,
    isFoldableInner: false,
  });
  extraMaterials.push(screenMaterial);

  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.z = depth / 2 + 0.0028;
  poseRig.add(screenMesh);

  // 6. Real Ceramic Shield 2 Full-Face Physical Glass Clearcoat Layer (PMREM Studio Reflections)
  const screenGlassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.075,
    roughness: 0.022,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    reflectivity: 1.0,
    envMapIntensity: 1.55,
    depthWrite: false,
  });
  extraMaterials.push(screenGlassMaterial);
  const glassMesh = new THREE.Mesh(frontBezelGeo, screenGlassMaterial);
  glassMesh.position.z = depth / 2 + 0.0038;
  poseRig.add(glassMesh);

  // 7. Interactive CNC Hardware Side Buttons (Raycastable + Spring Press Travel!)
  const sideThick = depth * 0.25;
  const registerButton = (
    id: HardwareButtonId,
    mesh: THREE.Group,
    pos: THREE.Vector3,
    pressDirX: number,
    travel = 0.011
  ) => {
    mesh.position.copy(pos);
    poseRig.add(mesh);
    buttons.push({
      id,
      mesh,
      pressAxis: new THREE.Vector3(pressDirX, 0, 0),
      basePosition: pos.clone(),
      travel,
      currentPress: 0,
      targetPress: 0,
    });
  };

  // Left Rail: Action Button + Volume Up + Volume Down
  registerButton(
    'action',
    createSideButton(0.138, sideThick, 0.024, materials.frame, { id: 'action' }),
    new THREE.Vector3(-width / 2 - 0.006, height * 0.258, 0),
    1
  );
  registerButton(
    'volume-up',
    createSideButton(0.235, sideThick, 0.024, materials.frame, { id: 'volume-up' }),
    new THREE.Vector3(-width / 2 - 0.006, height * 0.158, 0),
    1
  );
  registerButton(
    'volume-down',
    createSideButton(0.235, sideThick, 0.024, materials.frame, { id: 'volume-down' }),
    new THREE.Vector3(-width / 2 - 0.006, height * 0.058, 0),
    1
  );

  // Right Rail: Side/Power Button + Flush Sapphire Camera Control Button
  registerButton(
    'power',
    createSideButton(0.345, sideThick, 0.024, materials.frame, { id: 'power' }),
    new THREE.Vector3(width / 2 + 0.006, height * 0.138, 0),
    -1
  );
  registerButton(
    'camera-control',
    createSideButton(0.255, sideThick * 1.15, 0.014, materials.sapphireCap, {
      id: 'camera-control',
      recessed: true,
      trimMaterial: materials.portMetal,
    }),
    new THREE.Vector3(width / 2 + 0.0005, -height * 0.155, 0),
    -1,
    0.006
  );

  // 8. Bottom Edge: USB-C + Dual Pentalobe Screws + Asymmetric Speaker/Mic Perforations
  const bottomDetails = createBottomEdgeDetails(width, depth, materials.portDark, materials.portMetal, {
    holeCountLeft: 4,
    holeCountRight: 6,
    includePort: true,
    includeScrews: true,
  });
  bottomDetails.position.set(0, -height / 2, 0);
  poseRig.add(bottomDetails);

  // 9. Top Earpiece Acoustic Micro-Slit tucked flush at bezel edge
  const earShape = createPillShape(0.31, 0.010, 10);
  const earGeo = track(new THREE.ShapeGeometry(earShape, 10));
  const earMesh = new THREE.Mesh(earGeo, materials.portDark);
  earMesh.position.set(0, height / 2 - 0.024, depth / 2 + 0.0031);
  poseRig.add(earMesh);

  return {
    root,
    poseRig,
    screenMesh,
    screenMaterial,
    screenGlassMaterial,
    buttons,
    getScreenQuad: (surface) => {
      if (surface !== 'main') return null;
      root.updateMatrixWorld(true);
      const hw = screenW / 2;
      const hh = screenH / 2;
      const z = depth / 2 + 0.004;
      const tl = new THREE.Vector3(-hw, hh, z).applyMatrix4(poseRig.matrixWorld);
      const tr = new THREE.Vector3(hw, hh, z).applyMatrix4(poseRig.matrixWorld);
      const br = new THREE.Vector3(hw, -hh, z).applyMatrix4(poseRig.matrixWorld);
      const bl = new THREE.Vector3(-hw, -hh, z).applyMatrix4(poseRig.matrixWorld);
      const center = new THREE.Vector3(0, 0, z).applyMatrix4(poseRig.matrixWorld);
      const normal = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(poseRig.getWorldQuaternion(new THREE.Quaternion()))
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
        cornerRadiusPx: Math.round((screenCornerRadius / screenW) * spec.screenPxWidth),
      };
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !geometries.includes(obj.geometry)) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
