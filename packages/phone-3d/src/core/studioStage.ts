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
  varying vec2 vUv;
  varying vec3 vLocalDir;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vLocalDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * 3D Cinema Soundstage / Cyclorama Dome rendered from a pre-baked equirectangular
 * cosine-compensated dot lattice texture (1 texture fetch vs ~60 trig/mod ops per pixel).
 */
const DOME_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uDotMap;
  uniform vec3 uDotColor;
  uniform vec3 uHorizonColor;
  uniform float uDotOpacity;
  uniform float uHorizonOpacity;
  uniform float uFloorY;

  varying vec2 vUv;
  varying vec3 vLocalDir;
  varying vec3 vWorldPos;

  void main() {
    // Clip cleanly below the studio floor plane with soft cove transition
    float aboveFloor = smoothstep(uFloorY - 0.35, uFloorY + 1.2, vWorldPos.y);
    if (aboveFloor <= 0.002) discard;

    float dy = vLocalDir.y;
    float elevFade = 1.0 - smoothstep(0.65, 0.96, abs(dy));
    float dotMask = texture2D(uDotMap, vUv).r;
    float dotAlpha = dotMask * elevFade * aboveFloor * uDotOpacity;

    // Soft studio infinity-cove horizon band right above the floor
    float hDist = (dy + 0.06) / 0.14;
    float horizonBand = exp(-hDist * hDist) * uHorizonOpacity;

    float finalAlpha = clamp(dotAlpha + horizonBand * aboveFloor, 0.0, 0.65);
    if (finalAlpha <= 0.002) discard;

    vec3 col = mix(uHorizonColor, uDotColor, clamp(dotAlpha / max(finalAlpha, 0.001), 0.0, 1.0));
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

function createBakedDomeDotTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const bands = 36;
  const dLatStep = Math.PI / bands;
  const pxPerRadY = height / Math.PI;

  for (let b = -bands / 2 + 1; b <= bands / 2 - 1; b++) {
    const bandLat = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, b * dLatStep));
    const cosLat = Math.max(0.16, Math.cos(bandLat));
    const ringDots = Math.max(12, Math.round(72 * cosLat));
    const cy = (0.5 - bandLat / Math.PI) * height;

    for (let l = 0; l < ringDots; l++) {
      const lonFrac = l / ringDots;
      const cx = lonFrac * width;
      const isMajor = Math.abs(b) % 3 === 0 && l % 3 === 0;
      const radY = (isMajor ? 0.0036 : 0.0025) * pxPerRadY;
      // Compensate horizontal radius for equirectangular projection cos(lat) stretch
      const radX = radY / cosLat;
      ctx.fillStyle = isMajor ? 'rgba(255,255,255,1.0)' : 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, radX, radY, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function createStudioStage(initialDark = false): StudioStageHandle {
  const group = new THREE.Group();
  group.name = 'studio-spatial-stage';

  // 1. 3D Floor Dot Matrix
  const floorGeo = new THREE.CircleGeometry(15.5, 48);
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

  // 2. 3D Cinema Cyclorama Soundstage Dome (radius 21.0 > OrbitControls maxDistance 16.0)
  const domeDotTex = createBakedDomeDotTexture();
  const domeGeo = new THREE.SphereGeometry(21.0, 24, 16);
  const domeUniforms = {
    uDotMap: { value: domeDotTex },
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
      domeDotTex.dispose();
    },
  };
}
