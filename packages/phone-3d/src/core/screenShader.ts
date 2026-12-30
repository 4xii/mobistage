import * as THREE from 'three';

export interface ScreenShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uContentMap: THREE.IUniform<THREE.Texture>;
  uMainContentMap: THREE.IUniform<THREE.Texture>;
  uSwitcherCardMap: THREE.IUniform<THREE.Texture>;
  uHudMap: THREE.IUniform<THREE.Texture>;
  uTexelSize: THREE.IUniform<THREE.Vector2>;
  /** Physical width / height aspect ratio of the screen mesh */
  uAspect: THREE.IUniform<number>;
  /** Left-side corner radius as fraction of screen height (0..0.5) */
  uCornerRadiusLeft: THREE.IUniform<number>;
  /** Right-side corner radius as fraction of screen height (0..0.5) */
  uCornerRadiusRight: THREE.IUniform<number>;
  /** 0.0 (razor sharp) -> 1.0 (deep frosted Gaussian liquid-glass blur across full screen) */
  uBlur: THREE.IUniform<number>;
  /** 0.0 -> 1.0 fold transition blur applied ONLY to the left half behind the outer cover screen */
  uFoldBlur: THREE.IUniform<number>;
  /** 0.0 (own content) -> 1.0 (frosted continuity view of main screen's left half) */
  uHandoffMix: THREE.IUniform<number>;
  /** 0.0 (flat 180°) -> 1.0 (folded shut 0°) for crease shading, light gradient, and fold AO */
  uFoldAmount: THREE.IUniform<number>;
  /** 1.0 for flexible foldable inner display, 0.0 for flat rigid displays */
  uIsFoldableInner: THREE.IUniform<number>;
  /** 0.0 (OLED completely off) -> 1.0 (fully awake) */
  uPowerLevel: THREE.IUniform<number>;
  /** 0.0 (normal) -> 1.0 (lock dimmed) */
  uDimAmount: THREE.IUniform<number>;
  /** Brightness multiplier (0.35..1.35) */
  uBrightness: THREE.IUniform<number>;
  /** HUD compositing opacity (0..1) */
  uHudOpacity: THREE.IUniform<number>;
  /** Brief camera shutter flash (0..1) */
  uShutterFlash: THREE.IUniform<number>;
  /** Glass reflection intensity (0..1) */
  uReflection: THREE.IUniform<number>;
  /** 0.0 (full-screen app) -> 1.0 (iOS Swipe-Up App Switcher card deck) */
  uSwitcher: THREE.IUniform<number>;
  /** 0.0 (LTR) -> 1.0 (RTL) mirroring for App Switcher card fan direction */
  uRtl: THREE.IUniform<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uContentMap;
  uniform sampler2D uMainContentMap;
  uniform sampler2D uSwitcherCardMap;
  uniform sampler2D uHudMap;
  uniform vec2 uTexelSize;
  uniform float uAspect;
  uniform float uCornerRadiusLeft;
  uniform float uCornerRadiusRight;
  uniform float uBlur;
  uniform float uFoldBlur;
  uniform float uHandoffMix;
  uniform float uFoldAmount;
  uniform float uIsFoldableInner;
  uniform float uPowerLevel;
  uniform float uDimAmount;
  uniform float uBrightness;
  uniform float uHudOpacity;
  uniform float uShutterFlash;
  uniform float uReflection;
  uniform float uSwitcher;
  uniform float uRtl;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  // Analytical Apple G2-continuous squircle SDF (superellipse exponent ~2.82)
  float sdAppleSquircle(vec2 uv, float aspect, float rLeft, float rRight) {
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 halfSize = vec2(aspect * 0.5, 0.5);
    float r = (p.x < 0.0) ? rLeft : rRight;
    vec2 q = abs(p) - (halfSize - vec2(r));
    vec2 outside = max(q, 0.0);
    float inside = min(max(q.x, q.y), 0.0);
    float k = 2.82;
    float cornerDist = pow(pow(outside.x, k) + pow(outside.y, k), 1.0 / k);
    return cornerDist + inside - r;
  }

  // Symmetric squircle SDF for floating App Switcher cards in aspect-normalized screen space
  float sdCardSquircle(vec2 uv, vec2 center, vec2 halfExtents, float radius, float aspect) {
    vec2 p = (uv - center) * vec2(aspect, 1.0);
    vec2 b = halfExtents * vec2(aspect, 1.0);
    vec2 q = abs(p) - (b - vec2(radius));
    vec2 outside = max(q, 0.0);
    float inside = min(max(q.x, q.y), 0.0);
    float k = 2.82;
    return pow(pow(outside.x, k) + pow(outside.y, k), 1.0 / k) + inside - radius;
  }

  // Interleaved gradient noise for silky, zero-banding frosted Gaussian blur
  float ign(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  // Samples own content or blends with the left half of the inner main display during Duo fold handoff
  vec3 sampleRawSource(vec2 uv) {
    if (uHandoffMix <= 0.001) {
      return texture2D(uContentMap, uv).rgb;
    }
    vec2 mainLeftUv = vec2(clamp(uv.x * 0.5, 0.001, 0.499), clamp(uv.y, 0.001, 0.999));
    vec3 mainLeftCol = texture2D(uMainContentMap, mainLeftUv).rgb;
    if (uHandoffMix >= 0.999) {
      return mainLeftCol;
    }
    vec3 coverCol = texture2D(uContentMap, uv).rgb;
    return mix(coverCol, mainLeftCol, uHandoffMix);
  }

  // Smooth 16-tap unrolled rotated golden-angle Vogel disk Liquid Glass blur
  // (single cos/sin per pixel + zero sqrt/exp in loop)
  vec3 sampleBlurredContent(vec2 uv, float blurNorm) {
    if (blurNorm <= 0.003) {
      return sampleRawSource(uv);
    }

    float radius = (blurNorm * blurNorm * 0.062 + blurNorm * 0.016);
    vec2 scale = vec2(radius / max(uAspect, 0.35), radius);
    float jitter = ign(gl_FragCoord.xy) * 6.2831853;
    float cj = cos(jitter);
    float sj = sin(jitter);
    mat2 rot = mat2(cj, sj, -sj, cj);

    vec3 acc = sampleRawSource(uv) * 0.14;
    float weightSum = 0.14;

    #define BLUR_TAP(OX, OY, W) { \
      vec2 off = (rot * vec2(OX, OY)) * scale; \
      acc += sampleRawSource(clamp(uv + off, vec2(0.002), vec2(0.998))) * (W); \
      weightSum += (W); \
    }

    BLUR_TAP(-0.1843,  0.1690, 0.8908)
    BLUR_TAP( 0.0309, -0.3522, 0.7935)
    BLUR_TAP( 0.2528,  0.3516, 0.7069)
    BLUR_TAP(-0.4832, -0.1304, 0.6297)
    BLUR_TAP( 0.5179, -0.2105, 0.5610)
    BLUR_TAP(-0.2757,  0.5468, 0.4997)
    BLUR_TAP(-0.1579, -0.6423, 0.4452)
    BLUR_TAP( 0.5567,  0.4360, 0.3965)
    BLUR_TAP(-0.7440,  0.0942, 0.3532)
    BLUR_TAP( 0.6194, -0.4912, 0.3147)
    BLUR_TAP(-0.2044,  0.7995, 0.2803)
    BLUR_TAP(-0.3401, -0.7966, 0.2497)
    BLUR_TAP( 0.7793,  0.4530, 0.2224)
    BLUR_TAP(-0.9222,  0.1566, 0.1981)
    BLUR_TAP( 0.6928, -0.6764, 0.1765)
    BLUR_TAP(-0.1456,  0.9893, 0.1572)

    #undef BLUR_TAP

    return acc / weightSum;
  }

  // Renders iOS Swipe-Up App Switcher card deck over frosted blurred wallpaper,
  // faithfully mirroring sibling card fan direction for LTR (left) vs RTL (right).
  vec3 renderAppSwitcher(vec2 uv, float t) {
    // 1. Silky frosted iOS blurred wallpaper backdrop derived from current screen colors
    vec3 backdrop = sampleBlurredContent(uv, 0.54 * t + 0.14);
    float bgLuma = dot(backdrop, vec3(0.299, 0.587, 0.114));
    backdrop = mix(vec3(bgLuma), backdrop, 1.15);
    backdrop = mix(backdrop * 0.62 + vec3(0.05, 0.06, 0.08), backdrop * 0.72, 0.45);

    // Direction: LTR fans background cards to the LEFT (-1); RTL mirrors to the RIGHT (+1)
    float fanDir = (uRtl > 0.5) ? 1.0 : -1.0;

    // 2. Two realistic translucent sibling cards peeking behind the active card
    vec3 col = backdrop;
    float isWide = step(1.05, uAspect);
    float cardScale = mix(0.695, 0.665, isWide);
    float activeScale = mix(1.0, cardScale, t);
    float activeCenterY = mix(0.5, 0.465, t);
    float activeCenterX = mix(0.5, 0.5 + fanDir * (-0.015), t);
    float cardRad = mix(max(uCornerRadiusLeft, uCornerRadiusRight), 0.048, t);

    // Far-back sibling card (#2)
    vec2 sib2Center = vec2(activeCenterX + fanDir * 0.255 * t, activeCenterY + 0.006 * t);
    vec2 sib2Half = vec2(0.5) * (cardScale * 0.875);
    float sdSib2 = sdCardSquircle(uv, sib2Center, sib2Half, cardRad * 0.88, uAspect);
    float sib2Shadow = smoothstep(0.055, -0.01, sdSib2) * 0.30 * t;
    col *= (1.0 - sib2Shadow);
    float sib2Mask = (1.0 - smoothstep(-0.002, 0.002, sdSib2)) * t;
    if (sib2Mask > 0.001) {
      vec2 sUv = (uv - (sib2Center - sib2Half)) / (sib2Half * 2.0);
      vec3 sib2Fill = mix(vec3(0.84, 0.86, 0.89), vec3(0.74, 0.77, 0.82), clamp(1.0 - sUv.y, 0.0, 1.0));
      // Subtle muted list bars inside far card for believable app depth
      float rowBand = smoothstep(0.82, 0.84, sUv.y) * 0.08;
      sib2Fill = mix(sib2Fill, vec3(0.92, 0.93, 0.95), rowBand);
      col = mix(col, sib2Fill * 0.78, sib2Mask);
    }

    // Mid-back sibling card (#1) — mirrors Calendar/Mail-like light card behind foreground app
    vec2 sib1Center = vec2(activeCenterX + fanDir * 0.145 * t, activeCenterY + 0.004 * t);
    vec2 sib1Half = vec2(0.5) * (cardScale * 0.935);
    float sdSib1 = sdCardSquircle(uv, sib1Center, sib1Half, cardRad * 0.94, uAspect);
    float sib1Shadow = smoothstep(0.06, -0.01, sdSib1) * 0.36 * t;
    col *= (1.0 - sib1Shadow);
    float sib1Mask = (1.0 - smoothstep(-0.002, 0.002, sdSib1)) * t;
    if (sib1Mask > 0.001) {
      vec2 sUv = clamp((uv - (sib1Center - sib1Half)) / (sib1Half * 2.0), 0.0, 1.0);
      vec3 sib1Base = mix(vec3(0.93, 0.94, 0.96), vec3(0.86, 0.88, 0.91), 1.0 - sUv.y);
      // Subtle header & schedule rows inside neighboring card
      float headerBar = smoothstep(0.86, 0.87, sUv.y);
      float rowLines = smoothstep(0.96, 1.0, abs(sin(sUv.y * 28.0))) * 0.05;
      vec3 accentTint = mix(sib1Base, vec3(0.96, 0.97, 0.99), headerBar * 0.6) - vec3(rowLines);
      // Soft depth vignette on sibling card
      col = mix(col, accentTint * 0.88, sib1Mask);
    }

    // 3. Active foreground app card (live user content scaled down smoothly!)
    vec2 activeCenter = vec2(activeCenterX, activeCenterY);
    vec2 activeHalf = vec2(0.5) * activeScale;
    float sdActive = sdCardSquircle(uv, activeCenter, activeHalf, cardRad, uAspect);

    // Soft floating elevation shadow under foreground card
    float activeShadow = smoothstep(0.065, -0.006, sdActive) * 0.44 * t;
    col *= (1.0 - activeShadow);

    float activeAA = max(fwidth(sdActive), 0.0012);
    float activeMask = 1.0 - smoothstep(-activeAA, activeAA, sdActive);
    if (activeMask > 0.001) {
      vec2 cardUv = clamp((uv - (activeCenter - activeHalf)) / (activeHalf * 2.0), 0.001, 0.999);
      vec3 cardContent = texture2D(uSwitcherCardMap, cardUv).rgb;
      // Subtle 1px crisp glass highlight rim on active floating card
      float rim = smoothstep(-0.0055, -0.0008, sdActive) * (1.0 - smoothstep(-0.0008, 0.001, sdActive));
      cardContent += vec3(0.16) * rim * t;
      col = mix(col, cardContent, activeMask);
    }

    return col;
  }

  void main() {
    // Sub-pixel analytical corner anti-aliasing using screen-space derivatives
    float sdf = sdAppleSquircle(vUv, uAspect, uCornerRadiusLeft, uCornerRadiusRight);
    float aa = max(fwidth(sdf), 0.0008);
    float mask = 1.0 - smoothstep(-aa * 0.65, aa * 0.65, sdf);
    if (mask < 0.005) discard;

    // Subtle ultra-fine inner bezel micro-vignette (OLED edge seal)
    float edgeSeal = smoothstep(0.0, -0.0038, sdf);

    // Center fold distance (0 at center hinge crease, 1 at outer edge)
    float distCenter = abs(vUv.x - 0.5) * 2.0;

    // On iPhone Duo inner screen, ONLY the left half (behind the small outer screen, vUv.x < 0.5)
    // blurs during folding; the right half of the main screen stays 100% RAZOR SHARP!
    float localFoldBlur = 0.0;
    if (uIsFoldableInner > 0.5 && uFoldBlur > 0.005) {
      float leftHalfMask = 1.0 - smoothstep(0.485, 0.515, vUv.x);
      localFoldBlur = uFoldBlur * leftHalfMask;
    }
    float totalBlur = clamp(max(uBlur, localFoldBlur), 0.0, 1.0);

    vec3 content;
    if (uSwitcher > 0.004) {
      content = renderAppSwitcher(vUv, uSwitcher);
      if (totalBlur > 0.005) {
        vec3 blurred = sampleBlurredContent(vUv, totalBlur);
        content = mix(content, blurred, clamp(totalBlur * 0.85, 0.0, 1.0));
      }
    } else {
      content = sampleBlurredContent(vUv, totalBlur);
    }

    // Apple Liquid Glass vibrancy preservation & silky frosted glass sheen (applied strictly where blurred!)
    if (totalBlur > 0.03) {
      float lumaBlur = dot(content, vec3(0.299, 0.587, 0.114));
      content = mix(vec3(lumaBlur), content, 1.0 + totalBlur * 0.16);
      // Luminous translucent frosted-glass veil that clarifies cleanly as blur -> 0
      vec3 glassVeil = mix(vec3(0.14, 0.15, 0.18), vec3(0.22, 0.23, 0.27), vUv.y);
      float frostTint = totalBlur * (0.28 + uHandoffMix * 0.16);
      content = mix(content, content * 0.86 + glassVeil, frostTint);
    }

    // Apply OLED dimming for Lock Screen
    if (uDimAmount > 0.001) {
      float luma = dot(content, vec3(0.299, 0.587, 0.114));
      vec3 desat = mix(content, vec3(luma), uDimAmount * 0.32);
      content = desat * mix(1.0, 0.52, uDimAmount);
    }

    // Apply user display brightness & clean edge seal
    content *= uBrightness * mix(0.86, 1.0, edgeSeal);

    // View-dependent physical optics
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    float ndotv = clamp(abs(dot(N, viewDir)), 0.0, 1.0);

    // Signature Apple iPhone Duo smooth physical fold light-to-shadow gradient!
    if (uIsFoldableInner > 0.5 && uFoldAmount > 0.005) {
      // 1. Directional studio light rolloff across angled left & right panels
      // Gives the unmistakable silky brightness gradient between folded halves
      vec3 keyDir = normalize(vec3(0.52, 0.38, 0.76));
      float wingLight = dot(N, keyDir);
      float panelGrad = mix(1.0, 0.87 + 0.16 * clamp(wingLight, 0.0, 1.0), smoothstep(0.0, 0.65, uFoldAmount));
      content *= panelGrad;

      // 2. Smooth, feathered hinge valley ambient shadow (graceful gradient, never a harsh black line)
      float foldCavity = exp(-pow(distCenter / (0.11 + uFoldAmount * 0.24), 2.0));
      float aoStrength = uFoldAmount * uFoldAmount * 0.38 + uFoldAmount * 0.10;
      content *= (1.0 - foldCavity * aoStrength);

      // 3. Delicate nano-texture glass refraction highlight gliding along the hinge arc
      float ridge = exp(-pow((distCenter - 0.014) / 0.032, 2.0));
      float grazing = pow(1.0 - ndotv, 1.45);
      content += vec3(0.95, 0.97, 1.0) * ridge * uFoldAmount * (0.032 + grazing * 0.10) * uPowerLevel;
    }

    // True OLED emission ramp: deep optical black (#030305) when off
    float oledCurve = smoothstep(0.0, 1.0, uPowerLevel);
    vec3 oledOffBase = vec3(0.012, 0.013, 0.018);
    vec3 litScreen = mix(oledOffBase, content, oledCurve);

    // Composite razor-sharp Retina System HUD (Status Bar, Dynamic Island, Switcher Labels, Keyboard, HIG Audit)
    vec4 hud = texture2D(uHudMap, vUv);
    float hudAlpha = hud.a * uHudOpacity;
    vec3 combined = mix(litScreen, hud.rgb, hudAlpha);

    // Camera Control brief shutter flash
    if (uShutterFlash > 0.001) {
      combined = mix(combined, vec3(1.0), clamp(uShutterFlash * 0.85, 0.0, 0.85));
    }

    // Ceramic Shield 2 anti-reflective glass sheen
    float fresnel = pow(1.0 - ndotv, 3.6);
    vec3 reflectDir = reflect(-viewDir, N);
    float softboxBand = smoothstep(0.36, 0.94, dot(reflectDir, normalize(vec3(-0.45, 0.55, 0.70))));
    float secondaryBand = smoothstep(0.58, 0.98, dot(reflectDir, normalize(vec3(0.55, 0.35, 0.75))));
    vec3 arTint = mix(vec3(0.94, 0.97, 1.0), vec3(0.80, 0.93, 0.97), fresnel);
    float offBoost = mix(2.0, 1.0, oledCurve);
    vec3 glassSheen =
      arTint * (fresnel * 0.12 + softboxBand * 0.032 + secondaryBand * 0.020) * uReflection * offBoost;
    combined += glassSheen;

    gl_FragColor = vec4(combined, mask);
  }
`;

export function createScreenShaderMaterial(options: {
  contentMap: THREE.Texture;
  mainContentMap?: THREE.Texture;
  hudMap: THREE.Texture;
  widthPx: number;
  heightPx: number;
  aspect: number;
  cornerRadiusLeft: number;
  cornerRadiusRight?: number;
  isFoldableInner?: boolean;
}): THREE.ShaderMaterial {
  const uniforms: ScreenShaderUniforms = {
    uContentMap: { value: options.contentMap },
    uMainContentMap: { value: options.mainContentMap ?? options.contentMap },
    uSwitcherCardMap: { value: options.contentMap },
    uHudMap: { value: options.hudMap },
    uTexelSize: {
      value: new THREE.Vector2(
        1 / Math.max(1, options.widthPx),
        1 / Math.max(1, options.heightPx)
      ),
    },
    uAspect: { value: options.aspect },
    uCornerRadiusLeft: { value: options.cornerRadiusLeft },
    uCornerRadiusRight: { value: options.cornerRadiusRight ?? options.cornerRadiusLeft },
    uBlur: { value: 0.0 },
    uFoldBlur: { value: 0.0 },
    uHandoffMix: { value: 0.0 },
    uFoldAmount: { value: 0.0 },
    uIsFoldableInner: { value: options.isFoldableInner ? 1.0 : 0.0 },
    uPowerLevel: { value: 1.0 },
    uDimAmount: { value: 0.0 },
    uBrightness: { value: 1.0 },
    uHudOpacity: { value: 1.0 },
    uShutterFlash: { value: 0.0 },
    uReflection: { value: 0.45 },
    uSwitcher: { value: 0.0 },
    uRtl: { value: 0.0 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    toneMapped: false,
  });
}
