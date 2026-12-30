import * as THREE from 'three';

export interface StudioStageHandle {
  group: THREE.Group;
  setTheme: (isDark: boolean) => void;
  setFloorY: (y: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Infinite-feeling studio floor with evenly distributed anti-aliased 3D reference dots,
 * subtle major-grid calibration anchors, and a delicate turntable stage ring.
 */
const FLOOR_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uDotColor;
  uniform vec3 uAccentColor;
  uniform float uOpacityScale;
  uniform float uGridStep;

  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz;
    float dist = length(p);

    // Smooth radial studio horizon falloff
    float radialFade = 1.0 - smoothstep(4.2, 14.5, dist);
    if (radialFade <= 0.002) discard;

    // Grazing-angle fade to prevent distant horizon shimmer
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float grazing = smoothstep(0.03, 0.24, abs(viewDir.y));

    // Uniform 3D dot lattice
    vec2 cellCoord = p / uGridStep;
    vec2 cellId = floor(cellCoord + 0.5);
    vec2 local = (cellCoord - cellId) * uGridStep;
    float d = length(local);

    // Slight emphasis every 4th point so scale & perspective read effortlessly
    bool isMajor = (mod(abs(cellId.x), 4.0) < 0.5) && (mod(abs(cellId.y), 4.0) < 0.5);
    float dotRadius = isMajor ? 0.024 : 0.0155;
    float aa = max(fwidth(d), 0.004);
    float dotMask = 1.0 - smoothstep(dotRadius - aa, dotRadius + aa, d);

    // Subtle micro-crosshair on major calibration points
    float crossMask = 0.0;
    if (isMajor) {
      float cx = (1.0 - smoothstep(0.006 - aa * 0.6, 0.006 + aa * 0.6, abs(local.y)))
               * (1.0 - smoothstep(0.068 - aa, 0.068 + aa, abs(local.x)));
      float cy = (1.0 - smoothstep(0.006 - aa * 0.6, 0.006 + aa * 0.6, abs(local.x)))
               * (1.0 - smoothstep(0.068 - aa, 0.068 + aa, abs(local.y)));
      crossMask = max(cx, cy) * 0.48;
    }

    // Soft architectural stage ring around device footprint (r = 2.6)
    float ringDist = abs(dist - 2.6);
    float ringAA = max(fwidth(dist), 0.006);
    float ringMask = (1.0 - smoothstep(0.009 - ringAA, 0.009 + ringAA, ringDist)) * 0.30;

    float pattern = max(dotMask * (isMajor ? 0.96 : 0.72), max(crossMask, ringMask));
    float alpha = pattern * radialFade * grazing * uOpacityScale;
    if (alpha <= 0.002) discard;

    vec3 col = mix(uDotColor, uAccentColor, isMajor ? 0.35 : 0.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

const DOME_VERTEX = /* glsl */ `
  varying vec3 vLocalDir;
  varying vec3 vWorldPos;

  void main() {
    vLocalDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * 3D Cinema Soundstage / Cyclorama Dome with evenly distributed spherical reference dots
 * (cosine-compensated longitude rings -> zero pole bunching, true 3D depth perception on orbit).
 */
const DOME_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uDotColor;
  uniform vec3 uHorizonColor;
  uniform float uDotOpacity;
  uniform float uHorizonOpacity;
  uniform float uFloorY;

  varying vec3 vLocalDir;
  varying vec3 vWorldPos;

  const float PI = 3.14159265359;
  const float TWO_PI = 6.28318530718;

  void main() {
    // Clip cleanly below the studio floor plane with soft cove transition
    float aboveFloor = smoothstep(uFloorY - 0.35, uFloorY + 1.2, vWorldPos.y);
    if (aboveFloor <= 0.002) discard;

    vec3 dir = normalize(vLocalDir);
    float lat = asin(clamp(dir.y, -1.0, 1.0)); // -PI/2 .. PI/2
    float lon = atan(dir.z, dir.x);             // -PI .. PI

    // Fine cinema-soundstage spherical lattice (~5 degrees apart, crisp evenly distributed 3D points)
    float bands = 36.0;
    float dLatStep = PI / bands;
    float bandIdx = floor(lat / dLatStep + 0.5);
    float bandLat = clamp(bandIdx * dLatStep, -PI * 0.47, PI * 0.47);

    // Cosine-compensated longitude count so dots stay visually uniform across the whole dome
    float cosLat = max(0.16, cos(bandLat));
    float ringDots = max(12.0, floor(72.0 * cosLat + 0.5));
    float dLonStep = TWO_PI / ringDots;
    float lonIdx = floor(lon / dLonStep + 0.5);
    float dotLon = lonIdx * dLonStep;

    // True angular arc distance to nearest dome dot
    float dLat = lat - bandLat;
    float dLon = lon - dotLon;
    // Wrap seam at +/- PI
    if (dLon > PI) dLon -= TWO_PI;
    if (dLon < -PI) dLon += TWO_PI;
    float angDist = length(vec2(dLon * cosLat, dLat));

    bool isMajorDome = (mod(abs(bandIdx), 3.0) < 0.5) && (mod(abs(lonIdx), 3.0) < 0.5);
    float dotRad = isMajorDome ? 0.0028 : 0.0019;
    float aa = max(fwidth(angDist), 0.00065);
    float dotMask = (1.0 - smoothstep(dotRad - aa, dotRad + aa, angDist)) * (isMajorDome ? 1.0 : 0.72);

    // Fade gently near zenith so overhead dome feels airy
    float elevFade = 1.0 - smoothstep(0.65, 0.96, abs(dir.y));

    // Soft studio infinity-cove horizon band right above the floor
    float horizonBand = exp(-pow((dir.y + 0.06) / 0.14, 2.0)) * uHorizonOpacity;

    float dotAlpha = dotMask * elevFade * aboveFloor * uDotOpacity;
    float finalAlpha = clamp(dotAlpha + horizonBand * aboveFloor, 0.0, 0.65);
    if (finalAlpha <= 0.002) discard;

    vec3 col = mix(uHorizonColor, uDotColor, clamp(dotAlpha / max(finalAlpha, 0.001), 0.0, 1.0));
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

export function createStudioStage(initialDark = false): StudioStageHandle {
  const group = new THREE.Group();
  group.name = 'studio-spatial-stage';

  // 1. 3D Floor Dot Matrix
  const floorGeo = new THREE.CircleGeometry(15.5, 64);
  floorGeo.rotateX(-Math.PI / 2);

  const floorUniforms = {
    uDotColor: { value: new THREE.Color('#2a3140') },
    uAccentColor: { value: new THREE.Color('#0071e3') },
    uOpacityScale: { value: 0.34 },
    uGridStep: { value: 0.54 },
  };

  const floorMat = new THREE.ShaderMaterial({
    uniforms: floorUniforms,
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });

  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -1.79;
  floorMesh.renderOrder = -2;
  group.add(floorMesh);

  // 2. 3D Cinema Cyclorama Soundstage Dome (radius 17.5 > OrbitControls maxDistance 13.0)
  const domeGeo = new THREE.SphereGeometry(17.5, 48, 32);
  const domeUniforms = {
    uDotColor: { value: new THREE.Color('#2a3140') },
    uHorizonColor: { value: new THREE.Color('#d6dbe4') },
    uDotOpacity: { value: 0.14 },
    uHorizonOpacity: { value: 0.16 },
    uFloorY: { value: -1.79 },
  };

  const domeMat = new THREE.ShaderMaterial({
    uniforms: domeUniforms,
    vertexShader: DOME_VERTEX,
    fragmentShader: DOME_FRAGMENT,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });

  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.renderOrder = -3;
  group.add(domeMesh);

  const setTheme = (isDark: boolean) => {
    if (isDark) {
      floorUniforms.uDotColor.value.set('#b8c4d9');
      floorUniforms.uAccentColor.value.set('#58a6ff');
      floorUniforms.uOpacityScale.value = 0.34;

      domeUniforms.uDotColor.value.set('#b4c2db');
      domeUniforms.uHorizonColor.value.set('#222736');
      domeUniforms.uDotOpacity.value = 0.26;
      domeUniforms.uHorizonOpacity.value = 0.18;
    } else {
      floorUniforms.uDotColor.value.set('#262e3d');
      floorUniforms.uAccentColor.value.set('#0071e3');
      floorUniforms.uOpacityScale.value = 0.34;

      domeUniforms.uDotColor.value.set('#2e3748');
      domeUniforms.uHorizonColor.value.set('#dfe3eb');
      domeUniforms.uDotOpacity.value = 0.24;
      domeUniforms.uHorizonOpacity.value = 0.14;
    }
  };

  setTheme(initialDark);

  return {
    group,
    setTheme,
    setFloorY: (y: number) => {
      floorMesh.position.y = y;
      domeUniforms.uFloorY.value = y;
    },
    setVisible: (visible: boolean) => {
      group.visible = visible;
    },
    dispose: () => {
      floorGeo.dispose();
      floorMat.dispose();
      domeGeo.dispose();
      domeMat.dispose();
    },
  };
}
