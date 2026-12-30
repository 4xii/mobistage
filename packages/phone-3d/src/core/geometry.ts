import * as THREE from 'three';
import type { HardwareButtonId } from './types';

export interface InteractiveButtonHandle {
  id: HardwareButtonId;
  mesh: THREE.Object3D;
  /** Direction vector in local space the button depresses into the chassis */
  pressAxis: THREE.Vector3;
  basePosition: THREE.Vector3;
  travel: number;
  currentPress: number;
  targetPress: number;
}

/**
 * Generates an Apple G2-continuous squircle rounded rectangle centered at (0, 0).
 * High-tessellation 40-segment corners eliminate polygon faceting even under macro zoom.
 */
export function createContinuousRectShape(
  width: number,
  height: number,
  rLeft: number,
  rRight = rLeft,
  cornerSegments = 40
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const maxR = Math.min(hw, hh) * 0.99;
  const rl = Math.min(Math.max(rLeft, 0.004), maxR);
  const rr = Math.min(Math.max(rRight, 0.004), maxR);

  // Apple continuous squircle curvature exponent
  const exp = 2.82;
  const points: THREE.Vector2[] = [];

  const pushCorner = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startAngle: number,
    endAngle: number
  ) => {
    for (let i = 0; i <= cornerSegments; i++) {
      const t = i / cornerSegments;
      const a = startAngle + (endAngle - startAngle) * t;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = cx + Math.sign(ca) * Math.pow(Math.abs(ca), 2 / exp) * rx;
      const y = cy + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / exp) * ry;
      points.push(new THREE.Vector2(x, y));
    }
  };

  pushCorner(hw - rr, hh - rr, rr, rr, 0, Math.PI / 2);
  pushCorner(-hw + rl, hh - rl, rl, rl, Math.PI / 2, Math.PI);
  pushCorner(-hw + rl, -hh + rl, rl, rl, Math.PI, Math.PI * 1.5);
  pushCorner(hw - rr, -hh + rr, rr, rr, Math.PI * 1.5, Math.PI * 2);

  const shape = new THREE.Shape(points);
  shape.closePath();
  return shape;
}

/**
 * Planar UV mapping in [0, 1] x [0, 1] so flat screens & inlays map 1:1 without distortion.
 */
export function applyPlanarUVs(
  geometry: THREE.BufferGeometry,
  width: number,
  height: number,
  offsetX = 0,
  offsetY = 0
): THREE.BufferGeometry {
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - offsetX;
    const y = pos.getY(i) - offsetY;
    uvs[i * 2] = x / width + 0.5;
    uvs[i * 2 + 1] = y / height + 0.5;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Capsule shape along X or Y (camera visors, USB-C port, side buttons).
 */
export function createPillShape(width: number, height: number, segs = 24): THREE.Shape {
  const r = Math.min(width, height) / 2;
  return createContinuousRectShape(width, height, r, r, segs);
}

/**
 * Precision 7-element Pro sapphire camera lens assembly:
 * 1. Machined outer anodized titanium/aluminum base collar (64-segment smooth cylinder)
 * 2. Stepped tapered crown ring
 * 3. Diamond-cut polished specular micro-chamfer lip (TorusGeometry catches razor light!)
 * 4. Deep matte black multi-stepped anti-glare internal optical baffle
 * 5. Recessed inner metallic aperture retaining ring + dark multi-coated inner element
 * 6. Dual optical AR catchlights (blue-cyan primary + violet-emerald secondary)
 * 7. Genuine curved spherical sapphire crystal top dome (convex meniscus, NOT a flat disc!)
 */
export function createCameraLensAssembly(
  radius: number,
  ringMat: THREE.Material,
  barrelMat: THREE.Material,
  glassMat: THREE.Material,
  innerOpticMat: THREE.Material,
  chamferMat?: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const segs = 64;

  // 1. Machined outer anodized base collar (open-ended outer wall + smooth tapered crown)
  const outerBaseGeo = new THREE.CylinderGeometry(radius * 1.03, radius * 1.08, 0.024, segs, 1, true);
  outerBaseGeo.rotateX(Math.PI / 2);
  const outerBase = new THREE.Mesh(outerBaseGeo, ringMat);
  outerBase.position.z = 0.012;
  group.add(outerBase);

  // 2. Stepped chamfered outer crown sleeve (open-ended so zero coplanar cap z-fighting!)
  const outerRingGeo = new THREE.CylinderGeometry(radius * 0.94, radius * 1.03, 0.030, segs, 1, true);
  outerRingGeo.rotateX(Math.PI / 2);
  const outerRing = new THREE.Mesh(outerRingGeo, ringMat);
  outerRing.position.z = 0.039;
  group.add(outerRing);

  // Top metallic rim face connecting outer bevel to inner sapphire well
  const topLipGeo = new THREE.RingGeometry(radius * 0.84, radius * 0.945, segs);
  const topLip = new THREE.Mesh(topLipGeo, ringMat);
  topLip.position.z = 0.054;
  group.add(topLip);

  // 3. Diamond-cut bright specular micro-chamfer rim at outer edge of crown
  const chamferGeo = new THREE.TorusGeometry(radius * 0.938, radius * 0.016, 12, segs);
  const chamfer = new THREE.Mesh(chamferGeo, chamferMat ?? ringMat);
  chamfer.position.z = 0.0538;
  group.add(chamfer);

  // 4. Deep recessed matte black anti-glare inner barrel wall (open-ended hollow cylinder)
  const innerWallGeo = new THREE.CylinderGeometry(radius * 0.84, radius * 0.80, 0.036, segs, 1, true);
  innerWallGeo.rotateX(Math.PI / 2);
  const innerWall = new THREE.Mesh(innerWallGeo, barrelMat);
  innerWall.position.z = 0.036;
  group.add(innerWall);

  // 5. Recessed matte black optical chamber floor (cleanly separated in Z — ZERO z-fighting!)
  const floorGeo = new THREE.CircleGeometry(radius * 0.83, segs);
  const floor = new THREE.Mesh(floorGeo, barrelMat);
  floor.position.z = 0.022;
  group.add(floor);

  // Concentric stepped internal optical baffle ledges at distinct Z planes
  const step1Geo = new THREE.RingGeometry(radius * 0.54, radius * 0.81, segs);
  const step1 = new THREE.Mesh(step1Geo, barrelMat);
  step1.position.z = 0.034;
  group.add(step1);

  const baffleRidgeGeo = new THREE.TorusGeometry(radius * 0.54, radius * 0.012, 10, 48);
  const baffleRidge = new THREE.Mesh(baffleRidgeGeo, chamferMat ?? ringMat);
  baffleRidge.position.z = 0.036;
  group.add(baffleRidge);

  const apertureRingGeo = new THREE.TorusGeometry(radius * 0.37, radius * 0.016, 10, 48);
  const apertureRing = new THREE.Mesh(apertureRingGeo, barrelMat);
  apertureRing.position.z = 0.039;
  group.add(apertureRing);

  // 6. Deep multi-coated convex internal optical element pupil
  const innerDomeR = radius * 0.72;
  const innerTheta = Math.asin(Math.min(0.95, (radius * 0.36) / innerDomeR));
  const innerDomeGeo = new THREE.SphereGeometry(innerDomeR, 40, 18, 0, Math.PI * 2, 0, innerTheta);
  innerDomeGeo.rotateX(Math.PI / 2);
  const pupil = new THREE.Mesh(innerDomeGeo, innerOpticMat);
  pupil.position.z = 0.038 - innerDomeR * Math.cos(innerTheta);
  group.add(pupil);

  // Subtle multi-coating internal element glints
  const glint1Geo = new THREE.CircleGeometry(radius * 0.068, 20);
  const glint1Mat = new THREE.MeshBasicMaterial({
    color: 0xa8d8ff,
    transparent: true,
    opacity: 0.42,
  });
  const glint1 = new THREE.Mesh(glint1Geo, glint1Mat);
  glint1.position.set(radius * 0.11, radius * 0.12, 0.049);
  group.add(glint1);

  const glint2Geo = new THREE.CircleGeometry(radius * 0.036, 16);
  const glint2Mat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.32,
  });
  const glint2 = new THREE.Mesh(glint2Geo, glint2Mat);
  glint2.position.set(-radius * 0.12, -radius * 0.10, 0.049);
  group.add(glint2);

  // 7. Genuine curved spherical sapphire crystal cover meniscus floating cleanly at z = 0.054
  const domeR = radius * 3.8;
  const thetaMax = Math.asin(Math.min(0.95, (radius * 0.845) / domeR));
  const glassDomeGeo = new THREE.SphereGeometry(domeR, 48, 16, 0, Math.PI * 2, 0, thetaMax);
  glassDomeGeo.rotateX(Math.PI / 2);
  const glass = new THREE.Mesh(glassDomeGeo, glassMat);
  glass.position.z = 0.0548 - domeR * Math.cos(thetaMax);
  group.add(glass);

  return group;
}

/**
 * Subtle, precision mirror-polished rear center emblem inlay matching the visual balance
 * of frosted Ceramic Shield rear glass (clean geometric precision ring, catches light smoothly).
 */
export function createRearMirrorEmblem(
  scale: number,
  material: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const outerGeo = new THREE.RingGeometry(scale * 0.72, scale, 48);
  const outer = new THREE.Mesh(outerGeo, material);
  group.add(outer);

  const innerGeo = new THREE.CircleGeometry(scale * 0.34, 36);
  const inner = new THREE.Mesh(innerGeo, material);
  group.add(inner);

  return group;
}

/**
 * Machined bottom edge details:
 * - Chamfered metallic USB-C port collar + deep dark cavity + internal connector tongue
 * - Dual Apple Pentalobe security screws flanking the USB-C port
 * - Asymmetric precision-drilled speaker & microphone perforations
 */
export function createBottomEdgeDetails(
  width: number,
  depth: number,
  frameDarkMat: THREE.Material,
  metalAccentMat: THREE.Material,
  options?: {
    centerX?: number;
    holeCountLeft?: number;
    holeCountRight?: number;
    includePort?: boolean;
    includeScrews?: boolean;
  }
): THREE.Group {
  const group = new THREE.Group();
  const centerX = options?.centerX ?? 0;
  const includePort = options?.includePort ?? true;
  const includeScrews = options?.includeScrews ?? includePort;
  const holeCountLeft = options?.holeCountLeft ?? 4;
  const holeCountRight = options?.holeCountRight ?? 6;

  const holeRadius = Math.min(0.014, depth * 0.112);
  const holeGeo = new THREE.CylinderGeometry(holeRadius, holeRadius, 0.008, 20);
  const holeChamferGeo = new THREE.RingGeometry(holeRadius, holeRadius * 1.24, 20);
  holeChamferGeo.rotateX(Math.PI / 2);

  if (includePort) {
    const portW = Math.min(0.225, width * 0.165);
    const portH = Math.min(0.052, depth * 0.34);

    // Subtle metallic chamfered USB-C rim collar
    const rimShape = createPillShape(portW + 0.022, portH + 0.018, 16);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.004,
      bevelEnabled: false,
    });
    rimGeo.rotateX(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, metalAccentMat);
    rimMesh.position.set(centerX, 0.0018, 0);
    group.add(rimMesh);

    // Dark recessed USB-C port cavity
    const portShape = createPillShape(portW, portH, 16);
    const portGeo = new THREE.ExtrudeGeometry(portShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 3,
    });
    portGeo.rotateX(Math.PI / 2);
    const portMesh = new THREE.Mesh(portGeo, frameDarkMat);
    portMesh.position.set(centerX, 0.0045, 0);
    group.add(portMesh);

    // Center USB-C internal tongue
    const tongueGeo = new THREE.BoxGeometry(portW * 0.64, 0.008, portH * 0.22);
    const tongue = new THREE.Mesh(tongueGeo, metalAccentMat);
    tongue.position.set(centerX, 0.0005, 0);
    group.add(tongue);

    // Dual precision Pentalobe security screws flanking USB-C port
    if (includeScrews) {
      const screwR = Math.min(0.013, depth * 0.098);
      const screwGeo = new THREE.CylinderGeometry(screwR, screwR, 0.004, 20);
      const screwDotGeo = new THREE.CylinderGeometry(screwR * 0.45, screwR * 0.45, 0.005, 5);
      const screwOffset = portW / 2 + 0.048;
      for (const side of [-1, 1]) {
        const screw = new THREE.Mesh(screwGeo, metalAccentMat);
        screw.position.set(centerX + side * screwOffset, -0.0006, 0);
        group.add(screw);
        const star = new THREE.Mesh(screwDotGeo, frameDarkMat);
        star.position.set(centerX + side * screwOffset, -0.001, 0);
        group.add(star);
      }
    }
  }

  // Speaker & Mic laser-drilled perforations with micro-bevel ring
  const spacing = holeRadius * 2.95;
  const startOffset = includePort ? Math.min(0.265, width * 0.195) : 0.075;

  for (let i = 0; i < holeCountLeft; i++) {
    const hx = centerX - startOffset - i * spacing;
    const hole = new THREE.Mesh(holeGeo, frameDarkMat);
    hole.position.set(hx, -0.0012, 0);
    group.add(hole);
    const ch = new THREE.Mesh(holeChamferGeo, metalAccentMat);
    ch.position.set(hx, -0.0005, 0);
    group.add(ch);
  }

  for (let i = 0; i < holeCountRight; i++) {
    const hx = centerX + startOffset + i * spacing;
    const hole = new THREE.Mesh(holeGeo, frameDarkMat);
    hole.position.set(hx, -0.0012, 0);
    group.add(hole);
    const ch = new THREE.Mesh(holeChamferGeo, metalAccentMat);
    ch.position.set(hx, -0.0005, 0);
    group.add(ch);
  }

  return group;
}

/**
 * Tactile CNC side button (Action, Volume Up/Down, Power, Touch ID, or Camera Control).
 * Tagged with `userData.hardwareButton` for direct 3D raycast clicking & press depression.
 */
export function createSideButton(
  length: number,
  thickness: number,
  protrusion: number,
  material: THREE.Material,
  options?: {
    id?: HardwareButtonId;
    recessed?: boolean;
    trimMaterial?: THREE.Material;
  }
): THREE.Group {
  const group = new THREE.Group();
  const shape = createPillShape(protrusion, length, 16);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.0045, thickness * 0.18),
    bevelSize: Math.min(0.0035, thickness * 0.14),
    bevelSegments: 5,
  });
  geo.center();
  const cap = new THREE.Mesh(geo, material);
  if (options?.id) {
    cap.userData.hardwareButton = options.id;
  }
  group.add(cap);

  // Optional metallic surround ring (for flush Camera Control & iPhone Duo Touch ID Side Button!)
  if (options?.trimMaterial) {
    const trimShape = createPillShape(protrusion + 0.006, length + 0.018, 16);
    const trimGeo = new THREE.ExtrudeGeometry(trimShape, {
      depth: thickness + 0.012,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.0022,
      bevelSegments: 4,
    });
    trimGeo.center();
    const trim = new THREE.Mesh(trimGeo, options.trimMaterial);
    trim.scale.set(0.72, 1, 1);
    if (options?.id) {
      trim.userData.hardwareButton = options.id;
    }
    group.add(trim);
  }

  if (options?.id) {
    group.userData.hardwareButton = options.id;
  }
  return group;
}
