import * as THREE from 'three';
import type {
  AuditOverlayOptions,
  DeviceSpec,
  DuoBarEdge,
  DuoPose,
  DynamicIslandMode,
  LayoutDirection,
  LiveActivityType,
  PowerState,
  StatusBarStyle,
} from './types';
import { getDuoPoseSpec } from './specs';

export interface HudRenderState {
  time: number;
  spec: DeviceSpec;
  isCover: boolean;
  pose: DuoPose;
  foldAngle: number;
  powerState: PowerState;
  /** 0..1 progress inside booting or shutting-down sequence */
  powerTransition: number;
  /** Smoothly spring-animated Dynamic Island values */
  islandWidth: number;
  islandHeight: number;
  islandRadius: number;
  islandExpand: number; // 0 -> 1
  islandMinimal: number; // 0 -> 1
  islandMode: DynamicIslandMode;
  liveActivity: LiveActivityType;
  showCutout: boolean;
  /** Top status bar style & resolved dark-text flag */
  statusBarStyle: StatusBarStyle;
  statusBarDarkText: boolean;
  /** Layout reading direction (Apple HIG LTR / RTL) */
  layoutDirection: LayoutDirection;
  /** Locale for localized labels & keyboard layout */
  locale: string;
  /** App title displayed in App Switcher header */
  appTitle: string;
  /** Preferred Duo vertical bar edge */
  duoBarEdge: DuoBarEdge;
  /** 0..1 spring progress for Swipe-Up App Switcher */
  switcherProgress: number;
  /** 0..1 spring progress for iOS Soft Keyboard */
  keyboardProgress: number;
  /** Silent/Ring pill toast progress (0..1) */
  silentToast: number;
  silentMode: boolean;
  /** Volume HUD state */
  volume: number; // 0..1
  volumeHudAlpha: number; // 0..1
  volumeHudSlim: number; // 0 (wide initial) -> 1 (slim precision bar)
  volumeOverscroll: number; // -1..+1 rubber-band stretch
  /** True when built-in Home Screen is displayed (real iOS hides bottom Home Indicator on Home Screen) */
  isHomeScreen?: boolean;
  /** Apple HIG Developer Audit Overlay */
  auditOverlay: AuditOverlayOptions;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Resolves the effective physical side ('left' | 'right') of iPhone Duo's vertical shared bar
 * taking both `duoBarEdge` ('trailing' | 'leading') and `layoutDirection` ('ltr' | 'rtl') into account.
 */
export function resolveDuoVerticalBarSide(
  barEdge: DuoBarEdge,
  dir: LayoutDirection
): 'left' | 'right' {
  const isTrailing = barEdge === 'trailing';
  if (dir === 'rtl') {
    return isTrailing ? 'left' : 'right';
  }
  return isTrailing ? 'right' : 'left';
}

/**
 * Dynamic real-time OS HUD compositor rendered onto a transparent high-DPI canvas texture.
 * All dimensions are computed directly in genuine Apple logical points (`pt`), ensuring
 * 1:1 hardware proportions for Status Bar, Dynamic Island (standard & iPhone 18 compact),
 * Swipe-Up App Switcher card labels, iOS 27 Soft Keyboard, Lock Screen, and Apple HIG Audits.
 */
export class ScreenHudCompositor {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private anisotropy = 8;

  constructor(width: number, height: number, anisotropy = 8) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.anisotropy = anisotropy;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = this.createTexture();
  }

  private createTexture(): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(this.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.anisotropy;
    return tex;
  }

  setAnisotropy(maxAniso: number) {
    this.anisotropy = Math.min(16, Math.max(1, maxAniso));
    this.texture.anisotropy = this.anisotropy;
    this.texture.needsUpdate = true;
  }

  resize(width: number, height: number): boolean {
    if (this.canvas.width === width && this.canvas.height === height) return false;
    this.canvas.width = width;
    this.canvas.height = height;
    this.texture.dispose();
    this.texture = this.createTexture();
    return true;
  }

  render(state: HudRenderState) {
    const { ctx } = this;
    const rawW = this.canvas.width;
    const rawH = this.canvas.height;
    ctx.clearRect(0, 0, rawW, rawH);

    if (state.powerState === 'off') {
      this.texture.needsUpdate = true;
      return;
    }

    const isDuoRotatedPortrait =
      state.spec.isFoldable &&
      !state.isCover &&
      (state.pose === 'flat-portrait' || state.pose === 'tabletop');
    const isDuoTentCover = state.spec.isFoldable && state.isCover && state.pose === 'tent';

    ctx.save();
    let w = rawW;
    let h = rawH;

    if (isDuoRotatedPortrait) {
      ctx.translate(rawW / 2, rawH / 2);
      ctx.rotate(state.pose === 'flat-portrait' ? -Math.PI / 2 : Math.PI / 2);
      ctx.translate(-rawH / 2, -rawW / 2);
      w = rawH;
      h = rawW;
    } else if (isDuoTentCover) {
      ctx.translate(rawW / 2, rawH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.translate(-rawH / 2, -rawW / 2);
      w = rawH;
      h = rawW;
    }

    // Compute exact 1 logical point in canvas pixels!
    // e.g. iPhone 18 Pro: logicalPtWidth = 402pt -> pt = w / 402
    // iPhone Duo inner: logicalShortPt = 626pt -> pt = min(w, h) / 626
    // iPhone Duo cover: coverLogicalPtWidth = 466pt -> pt = min(w, h) / 466
    const logicalShortPt = state.spec.isFoldable
      ? state.isCover
        ? state.spec.coverLogicalPtWidth ?? 466
        : Math.min(state.spec.logicalPtWidth, state.spec.logicalPtHeight)
      : Math.min(state.spec.logicalPtWidth, state.spec.logicalPtHeight);

    const pt = Math.min(w, h) / logicalShortPt;

    // 1. Booting / Shutting-down full-screen OS sequences
    if (state.powerState === 'booting' || state.powerState === 'shutting-down') {
      this.drawPowerSequence(ctx, w, h, pt, state);
      ctx.restore();
      this.texture.needsUpdate = true;
      return;
    }

    // 2. Lock Screen overlay
    if (state.powerState === 'locked' || state.powerState === 'aod') {
      this.drawLockScreen(ctx, w, h, pt, state);
    }

    // 3. Soft Keyboard Overlay (when active and not in switcher/locked)
    if (state.keyboardProgress > 0.01 && state.powerState === 'on' && state.switcherProgress < 0.2) {
      this.drawSoftKeyboard(ctx, w, h, pt, state);
    }

    // 4. App Switcher Floating Card Labels & Neighbor Icon Badges (over GPU-rendered cards)
    if (state.switcherProgress > 0.04 && state.powerState === 'on') {
      this.drawAppSwitcherOverlay(ctx, w, h, pt, state);
    }

    // 5. Authentic Point-Accurate Top Status Bar (hidden when App Switcher is fully open, just like iOS!)
    const statusFade = Math.max(0, 1 - state.switcherProgress * 1.6);
    if (state.statusBarStyle !== 'hidden' && statusFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = statusFade;
      this.drawStatusBar(ctx, w, h, pt, state);
      ctx.restore();
    }

    // 6. Apple HIG Developer Audit Overlay (bars, .division fold region, .occlusion camera/island)
    const audit = state.auditOverlay;
    if (audit.bars || audit.foldRegion || audit.occlusions || audit.innerCameraActive) {
      this.drawAppleHigAudit(ctx, w, h, pt, state);
    }

    // 7. Dynamic Island (point-accurate: 126x37pt standard, 84x32pt on iPhone 18 Pro!)
    const isDuoLandscapeInner =
      state.spec.isFoldable &&
      !state.isCover &&
      (state.pose === 'flat-landscape' || state.pose === 'book');
    const islandActive =
      state.islandMode !== 'idle' ||
      state.islandExpand > 0.02 ||
      state.islandWidth > 1.03 ||
      state.silentToast > 0.02;
    const shouldDrawIsland =
      state.showCutout &&
      (!state.spec.isFoldable || (!state.isCover && !isDuoLandscapeInner) || islandActive);
    if (shouldDrawIsland) {
      this.drawDynamicIsland(ctx, w, h, pt, state);
    }

    // 8. Hardware-Aligned iOS Volume HUD
    if (state.volumeHudAlpha > 0.01) {
      this.drawVolumeHud(ctx, w, h, pt, state);
    }

    // 9. Adaptive Bottom Home Indicator (hidden on Home Screen & App Switcher, just like real iOS)
    const showHomeBar =
      state.powerState === 'locked' || (state.powerState === 'on' && !state.isHomeScreen);
    if (showHomeBar) {
      const homeAlpha = Math.max(0, 1 - state.switcherProgress * 1.25);
      if (homeAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = homeAlpha;
        this.drawHomeIndicator(ctx, w, h, pt, state);
        ctx.restore();
      }
    }

    ctx.restore();
    this.texture.needsUpdate = true;
  }

  /**
   * Authentic Apple iOS 27 Status Bar rendered at true logical-point proportions:
   * - Bar iPhones: 16pt Semibold time at leading edge; 17×11pt signal bars + 16×11pt Wi-Fi + 25×12pt battery at trailing edge.
   *   Per Apple HIG "Right to left", hardware-anchored status bar elements stay hardware-anchored.
   * - iPhone Duo vertical-bar poses (Closed / Landscape / Book): compact time + arc wireless cluster
   *   aligned with the vertical shared bar edge (matching Apple's official iPhone Duo Simulator!).
   */
  private drawStatusBar(
    ctx: CanvasRenderingContext2D,
    w: number,
    _h: number,
    pt: number,
    state: HudRenderState
  ) {
    const darkText =
      state.powerState === 'locked' || state.powerState === 'aod'
        ? false
        : state.statusBarStyle === 'dark'
        ? true
        : state.statusBarStyle === 'light'
        ? false
        : state.statusBarDarkText;

    const color = darkText ? '#111114' : '#ffffff';
    const isDuoVertical =
      state.spec.isFoldable &&
      (state.isCover || state.pose === 'flat-landscape' || state.pose === 'book');

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (!darkText) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
      ctx.shadowBlur = 4 * pt;
    }

    if (isDuoVertical) {
      // Official Apple iPhone Duo top-corner status cluster:
      // "9:41" + signature circular Battery-arc / Wi-Fi / curved cellular-dots emblem!
      const side = resolveDuoVerticalBarSide(state.duoBarEdge, state.layoutDirection);
      const hasTopRightCamera = state.isCover && state.pose !== 'tent' && side === 'right';
      const cx = side === 'right' ? w - 43 * pt : 43 * pt;
      const topY = hasTopRightCamera ? 66 * pt : 36 * pt;

      ctx.font = `600 ${Math.round(14 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('9:41', cx, topY);

      // Circular Apple Duo orbital status emblem centered cleanly beneath time
      const cy = topY + 27 * pt;
      const ringR = 14.2 * pt;
      ctx.lineCap = 'round';

      // 1. Upper-hemisphere Battery Ring Arc (track + charged fill)
      ctx.lineWidth = 2.0 * pt;
      ctx.globalAlpha = 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, Math.PI * 0.90, Math.PI * 2.10);
      ctx.stroke();
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, Math.PI * 0.90, Math.PI * 1.98);
      ctx.stroke();

      // 2. Centered crisp Wi-Fi arcs inside the orbital ring
      const wy = cy + 3.4 * pt;
      ctx.lineWidth = 1.65 * pt;
      ctx.beginPath();
      ctx.arc(cx, wy - 0.5 * pt, 1.3 * pt, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(cx, wy, (4.3 + i * 3.5) * pt, -Math.PI * 0.76, -Math.PI * 0.24);
        ctx.stroke();
      }

      // 3. Five tiny cellular signal dots forming the lower orbital curve (matching official Apple photo!)
      const dotAngles = [0.74, 0.62, 0.50, 0.38, 0.26];
      dotAngles.forEach((aFrac, idx) => {
        const a = Math.PI * aFrac;
        ctx.globalAlpha = idx < 4 ? 0.92 : 0.36;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, 1.45 * pt, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
      return;
    }

    // Standard Horizontal Status Bar (Bar iPhones & Duo Portrait / Tabletop)
    // Exact Apple proportions: centered vertically with Dynamic Island (~29pt from top on bar iPhones, ~18pt on Duo)
    const isCompactIsland = state.spec.cutout === 'island-compact';
    const barY = state.spec.isFoldable ? 22 * pt : 29.5 * pt;
    const sidePad = state.spec.isFoldable ? 26 * pt : isCompactIsland ? 34 * pt : 27 * pt;

    // Leading: Time ("9:41" in crisp 16.5pt SF Pro Semibold)
    ctx.font = `600 ${Math.round(16.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const timeX = state.spec.isFoldable ? sidePad + 16 * pt : sidePad + (isCompactIsland ? 24 : 21) * pt;
    ctx.fillText('9:41', timeX, barY + 0.5 * pt);

    // Trailing: Cellular (4 bars) + Wi-Fi + Battery (25×12pt)
    const battW = 24.5 * pt;
    const battH = 12 * pt;
    const battTipW = 1.6 * pt;
    const battX = w - sidePad - battW - battTipW - 2 * pt;
    const battY = barY - battH / 2;

    // Battery shell
    ctx.lineWidth = 1.35 * pt;
    ctx.globalAlpha = 0.42;
    drawRoundedRect(ctx, battX, battY, battW, battH, 3.6 * pt);
    ctx.stroke();
    // Positive terminal nub
    drawRoundedRect(ctx, battX + battW + 1.3 * pt, barY - 2.2 * pt, battTipW, 4.4 * pt, 0.8 * pt);
    ctx.fill();

    // Battery charge fill (full rounded core)
    ctx.globalAlpha = 1;
    drawRoundedRect(ctx, battX + 2.0 * pt, battY + 2.0 * pt, battW - 4.0 * pt, battH - 4.0 * pt, 2.0 * pt);
    ctx.fill();

    // Wi-Fi icon (16×11.5pt)
    const wifiX = battX - 15.5 * pt;
    const wifiBaseY = barY + 5.0 * pt;
    ctx.lineWidth = 1.85 * pt;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(wifiX, wifiBaseY - 1.1 * pt, 1.35 * pt, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(wifiX, wifiBaseY - 0.8 * pt, (4.3 + i * 3.4) * pt, -Math.PI * 0.77, -Math.PI * 0.23);
      ctx.stroke();
    }

    // 4-Bar Cellular Signal (17.5×11.5pt)
    const sigRight = wifiX - 13.5 * pt;
    const barWidth = 3.1 * pt;
    const barGap = 1.7 * pt;
    const sigBaseY = barY + 5.4 * pt;
    const heights = [4.5, 6.8, 9.2, 11.4];
    for (let i = 0; i < 4; i++) {
      const bx = sigRight - (3 - i) * (barWidth + barGap) - barWidth;
      const bh = heights[i] * pt;
      drawRoundedRect(ctx, bx, sigBaseY - bh, barWidth, bh, 1.1 * pt);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Draws floating App Switcher header (App icon + name above active card, plus neighbor icons
   * above the background fanned cards), mirroring cleanly for LTR vs RTL.
   */
  private drawAppSwitcherOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const t = state.switcherProgress;
    const alpha = Math.max(0, Math.min(1, (t - 0.15) / 0.65));
    if (alpha <= 0.01) return;

    const isRtl = state.layoutDirection === 'rtl';
    const fanDir = isRtl ? 1 : -1;
    const isWide = w > h * 1.05;
    const cardScale = isWide ? 0.665 : 0.695;

    // Match shader card geometry! (Note: Canvas Y=0 is TOP, WebGL UV Y=0 is BOTTOM)
    const activeCenterX = (0.5 + fanDir * -0.015) * w;
    const activeCenterY = (1 - 0.465) * h; // 0.535 * h
    const cardW = w * cardScale;
    const cardH = h * cardScale;
    const cardTop = activeCenterY - cardH / 2;
    const cardLeadX = isRtl ? activeCenterX + cardW / 2 : activeCenterX - cardW / 2;

    const iconSz = (isWide ? 24 : 26) * pt;
    const headerY = cardTop - iconSz - 12 * pt;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Neighbor card #2 icon (furthest back)
    const sib2CenterX = activeCenterX + fanDir * 0.255 * w;
    const sib2HalfW = (w * cardScale * 0.875) / 2;
    const sib2LeadX = isRtl ? sib2CenterX + sib2HalfW - iconSz : sib2CenterX - sib2HalfW;
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = '#34c759';
    drawRoundedRect(ctx, sib2LeadX, headerY + 4 * pt, iconSz * 0.88, iconSz * 0.88, 6 * pt);
    ctx.fill();

    // 2. Neighbor card #1 icon (mid-back)
    const sib1CenterX = activeCenterX + fanDir * 0.145 * w;
    const sib1HalfW = (w * cardScale * 0.935) / 2;
    const sib1LeadX = isRtl ? sib1CenterX + sib1HalfW - iconSz : sib1CenterX - sib1HalfW;
    ctx.globalAlpha = alpha * 0.82;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, sib1LeadX, headerY + 2 * pt, iconSz * 0.94, iconSz * 0.94, 7 * pt);
    ctx.fill();
    ctx.fillStyle = '#0a84ff';
    ctx.beginPath();
    ctx.arc(
      sib1LeadX + iconSz * 0.47,
      headerY + 2 * pt + iconSz * 0.47,
      iconSz * 0.26,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // 3. Active foreground card App Icon + App Title (aligned to leading edge of card!)
    ctx.globalAlpha = alpha;
    const iconX = isRtl ? cardLeadX - iconSz - 6 * pt : cardLeadX + 6 * pt;
    const iconGrad = ctx.createLinearGradient(iconX, headerY, iconX + iconSz, headerY + iconSz);
    iconGrad.addColorStop(0, '#0a84ff');
    iconGrad.addColorStop(1, '#3b82f6');
    ctx.fillStyle = iconGrad;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 10 * pt;
    drawRoundedRect(ctx, iconX, headerY, iconSz, iconSz, 7.5 * pt);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Minimal geometric glyph inside active app badge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0 * pt;
    drawRoundedRect(ctx, iconX + iconSz * 0.27, headerY + iconSz * 0.27, iconSz * 0.46, iconSz * 0.46, 3 * pt);
    ctx.stroke();

    // App Title text
    const title = state.appTitle || (state.locale.startsWith('ar') ? 'معاينة التطبيق' : state.locale.startsWith('zh') ? '当前预览' : 'Preview');
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${Math.round(15 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 8 * pt;
    if (isRtl) {
      ctx.textAlign = 'right';
      ctx.fillText(title, iconX - 9 * pt, headerY + iconSz / 2 + 0.5 * pt);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(title, iconX + iconSz + 9 * pt, headerY + iconSz / 2 + 0.5 * pt);
    }

    ctx.restore();
  }

  /**
   * iOS 27 Liquid Glass Soft Keyboard sliding smoothly from the bottom.
   * Adapts to LTR (QWERTY) and RTL (Arabic layout) for real form/input occlusion testing.
   */
  private drawSoftKeyboard(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const p = state.keyboardProgress;
    const isWide = w > h * 1.05;
    const isAr = state.locale.startsWith('ar') || state.layoutDirection === 'rtl';
    const kbH = isWide ? h * 0.42 : h * 0.345;
    const kbY = h - kbH * p;

    ctx.save();
    // Frosted Liquid Glass keyboard tray
    const bg = ctx.createLinearGradient(0, kbY, 0, h);
    bg.addColorStop(0, 'rgba(222, 225, 232, 0.94)');
    bg.addColorStop(1, 'rgba(204, 208, 218, 0.97)');
    ctx.fillStyle = bg;
    drawRoundedRect(ctx, 0, kbY, w, kbH + 20 * pt, 24 * pt);
    ctx.fill();

    // Top glass separator hairline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2 * pt;
    ctx.beginPath();
    ctx.moveTo(0, kbY + 0.6 * pt);
    ctx.lineTo(w, kbY + 0.6 * pt);
    ctx.stroke();

    // Predictive quick-bar strip
    const barH = 34 * pt;
    const suggestions = isAr
      ? ['مرحباً', 'شكراً', 'تمام']
      : state.locale.startsWith('zh')
      ? ['好的', '确认', '没问题']
      : ['The', 'Thanks', 'Looks good'];
    ctx.fillStyle = 'rgba(17, 17, 20, 0.84)';
    ctx.font = `400 ${Math.round(14.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colW = w / 3;
    suggestions.forEach((word, i) => {
      ctx.fillText(word, colW * (i + 0.5), kbY + barH / 2 + 2 * pt);
      if (i > 0) {
        ctx.strokeStyle = 'rgba(17, 17, 20, 0.12)';
        ctx.lineWidth = 1 * pt;
        ctx.beginPath();
        ctx.moveTo(colW * i, kbY + 8 * pt);
        ctx.lineTo(colW * i, kbY + barH - 6 * pt);
        ctx.stroke();
      }
    });

    const rows = isAr
      ? [
          ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح'],
          ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك'],
          ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز'],
        ]
      : [
          ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
          ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
          ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
        ];

    const padX = (isWide ? 24 : 5) * pt;
    const gapX = (isWide ? 7 : 5.5) * pt;
    const gapY = (isWide ? 8 : 9.5) * pt;
    const keysTop = kbY + barH + 8 * pt;
    const availH = kbH - barH - 44 * pt;
    const rowH = Math.min(44 * pt, (availH - gapY * 3) / 4);

    const drawKey = (x: number, y: number, kw: number, kh: number, label: string, muted = false, accent = false) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.16)';
      ctx.shadowBlur = 1.5 * pt;
      ctx.shadowOffsetY = 1.2 * pt;
      ctx.fillStyle = accent ? '#007aff' : muted ? 'rgba(174, 179, 190, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      drawRoundedRect(ctx, x, y, kw, kh, 6.5 * pt);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = accent ? '#ffffff' : '#111114';
      ctx.font = `${label.length > 2 ? 500 : 400} ${Math.round((label.length > 2 ? 14 : 19) * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + kw / 2, y + kh / 2 + 0.5 * pt);
    };

    const usableW = w - padX * 2;
    const baseKeyW = (usableW - gapX * 9) / 10;

    rows.forEach((row, rIdx) => {
      const ry = keysTop + rIdx * (rowH + gapY);
      const totalRowW = row.length * baseKeyW + (row.length - 1) * gapX;
      const startX = (w - totalRowW) / 2;

      if (rIdx === 2) {
        // Shift & Backspace flanking row 3
        const specW = Math.max(36 * pt, startX - padX - gapX);
        drawKey(padX, ry, specW, rowH, '⇧', true);
        drawKey(w - padX - specW, ry, specW, rowH, '⌫', true);
      }

      row.forEach((ch, cIdx) => {
        drawKey(startX + cIdx * (baseKeyW + gapX), ry, baseKeyW, rowH, ch);
      });
    });

    // Bottom row: 123 / Space / Return (mirrored for RTL!)
    const r4Y = keysTop + 3 * (rowH + gapY);
    const sideW = usableW * 0.22;
    const spaceW = usableW - sideW * 2 - gapX * 2;
    const numLabel = isAr ? '١٢٣' : '123';
    const spaceLabel = isAr ? 'مسافة' : state.locale.startsWith('zh') ? '空格' : 'space';
    const retLabel = isAr ? 'تم' : state.locale.startsWith('zh') ? '完成' : 'done';

    if (isAr) {
      drawKey(padX, r4Y, sideW, rowH, retLabel, false, true);
      drawKey(padX + sideW + gapX, r4Y, spaceW, rowH, spaceLabel);
      drawKey(w - padX - sideW, r4Y, sideW, rowH, numLabel, true);
    } else {
      drawKey(padX, r4Y, sideW, rowH, numLabel, true);
      drawKey(padX + sideW + gapX, r4Y, spaceW, rowH, spaceLabel);
      drawKey(w - padX - sideW, r4Y, sideW, rowH, retLabel, false, true);
    }

    ctx.restore();
  }

  private drawPowerSequence(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const isBoot = state.powerState === 'booting';
    const p = state.powerTransition;

    const bgAlpha = isBoot
      ? p < 0.78
        ? 1
        : Math.max(0, 1 - (p - 0.78) / 0.22)
      : Math.min(1, p * 1.4);

    ctx.fillStyle = `rgba(4, 4, 6, ${bgAlpha})`;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    if (isBoot) {
      const emblemAlpha =
        p < 0.16 ? p / 0.16 : p > 0.74 ? Math.max(0, 1 - (p - 0.74) / 0.2) : 1;
      ctx.save();
      ctx.globalAlpha = emblemAlpha;

      const r = 24 * pt;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 3 * pt;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const barW = 72 * pt;
      const barH = 2.5 * pt;
      const barY = cy + 48 * pt;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      drawRoundedRect(ctx, cx - barW / 2, barY, barW, barH, barH / 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      drawRoundedRect(ctx, cx - barW / 2, barY, barW * Math.min(1, p / 0.8), barH, barH / 2);
      ctx.fill();
      ctx.restore();
    } else {
      const spinAlpha = p < 0.72 ? Math.min(1, p * 4) : Math.max(0, 1 - (p - 0.72) / 0.28);
      ctx.save();
      ctx.globalAlpha = spinAlpha;
      const spokes = 12;
      const rIn = 10 * pt;
      const rOut = 18 * pt;
      const phase = Math.floor(state.time * 12);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.4 * pt;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const step = (i - phase + spokes * 10) % spokes;
        ctx.strokeStyle = `rgba(255,255,255,${0.15 + (step / spokes) * 0.8})`;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawLockScreen(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const isLandscape = w > h * 1.1;

    // Clean Apple iOS 27 frosted Lock Screen backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (state.spec.id === 'iphone-18-pro' || state.spec.id === 'iphone-18-pro-max') {
      bg.addColorStop(0, '#180f18');
      bg.addColorStop(0.42, '#4a1d2c');
      bg.addColorStop(0.78, '#201e2b');
      bg.addColorStop(1, '#0d0e14');
    } else if (state.spec.id === 'iphone-17-air') {
      bg.addColorStop(0, '#a8d5f7');
      bg.addColorStop(0.46, '#5a94ce');
      bg.addColorStop(0.85, '#24426e');
      bg.addColorStop(1, '#101a2c');
    } else {
      bg.addColorStop(0, '#c6bfb4');
      bg.addColorStop(0.40, '#816f5d');
      bg.addColorStop(0.76, '#342e2a');
      bg.addColorStop(1, '#121114');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Date formatted cleanly for the active locale (real date!)
    const now = new Date();
    let dateText = 'Wednesday, December 30';
    try {
      dateText = new Intl.DateTimeFormat(state.locale || 'en', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }).format(now);
    } catch {
      // Fallback
    }

    const islandShift = state.islandExpand * (isLandscape ? 54 * pt : 68 * pt);
    const clockY = (isLandscape ? h * 0.30 : h * 0.22) + islandShift;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Date
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.font = `600 ${Math.round(18 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.fillText(dateText, w / 2, clockY - 36 * pt);

    // Large Time (9:41)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.font = `700 ${Math.round((isLandscape ? 86 : 98) * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 18 * pt;
    ctx.fillText('9:41', w / 2, clockY + 24 * pt);
    ctx.shadowBlur = 0;

    // Frosted Liquid Glass bottom action buttons (Flashlight & Camera)
    const btnR = 23 * pt;
    const btnY = h - 60 * pt;
    const btnOffset = Math.min(w * 0.34, 146 * pt);

    for (const side of [-1, 1]) {
      const bx = w / 2 + side * btnOffset;
      ctx.fillStyle = 'rgba(20, 22, 28, 0.38)';
      ctx.beginPath();
      ctx.arc(bx, btnY, btnR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 1.2 * pt;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      if (side === -1) {
        drawRoundedRect(ctx, bx - 3.6 * pt, btnY - 7 * pt, 7.2 * pt, 16 * pt, 2 * pt);
        ctx.fill();
        drawRoundedRect(ctx, bx - 5.5 * pt, btnY - 10 * pt, 11 * pt, 4.5 * pt, 1.5 * pt);
        ctx.fill();
      } else {
        drawRoundedRect(ctx, bx - 9.5 * pt, btnY - 6.5 * pt, 19 * pt, 13 * pt, 3.2 * pt);
        ctx.fill();
        ctx.fillStyle = 'rgba(20,22,28,0.85)';
        ctx.beginPath();
        ctx.arc(bx, btnY, 3.8 * pt, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * Point-accurate Dynamic Island:
   * - iPhone 16 / 17 Pro / Air: 126 × 37 pt
   * - iPhone 18 Pro / 18 Pro Max (under-display Face ID): 84 × 32 pt
   */
  private drawDynamicIsland(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const isLandscape = w > h * 1.1;
    const isCompact18 = state.spec.cutout === 'island-compact';

    const basePillW = isLandscape ? 112 * pt : (isCompact18 ? 84 : 126) * pt;
    const basePillH = isLandscape ? 33 * pt : (isCompact18 ? 32 : 37) * pt;

    const iw = state.islandWidth * basePillW;
    const ih = state.islandHeight * basePillH;
    const ir = Math.min(state.islandRadius * basePillH, ih / 2);

    const topMargin = isLandscape ? 13 * pt : 11 * pt;
    const cx = w / 2;
    const y = topMargin;
    const x = cx - iw / 2;

    if (state.islandExpand > 0.02) {
      const grad = ctx.createLinearGradient(0, 0, 0, y + ih + 96 * pt);
      grad.addColorStop(0, `rgba(0, 0, 0, ${state.islandExpand * 0.30})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, y + ih + 96 * pt);
    }

    ctx.save();
    if (state.islandWidth > 1.04 || state.islandExpand > 0.02 || state.silentToast > 0.02) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = (12 + state.islandExpand * 18) * pt;
      ctx.shadowOffsetY = (4 + state.islandExpand * 7) * pt;
    }

    ctx.fillStyle = '#040406';
    drawRoundedRect(ctx, x, y, iw, ih, ir);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    const rimAlpha = 0.09 + Math.max(state.islandExpand, state.silentToast) * 0.14;
    ctx.strokeStyle = `rgba(255, 255, 255, ${rimAlpha})`;
    ctx.lineWidth = 1.0 * pt;
    drawRoundedRect(ctx, x + 0.5 * pt, y + 0.5 * pt, iw - 1.0 * pt, ih - 1.0 * pt, ir);
    ctx.stroke();

    // Minimal mode detached secondary activity bubble
    if (state.islandMinimal > 0.04) {
      const m = state.islandMinimal;
      const bubbleD = basePillH * (0.76 + 0.24 * m);
      const isRtl = state.layoutDirection === 'rtl';
      const bx = isRtl
        ? x - 8 * pt * m - bubbleD / 2
        : x + iw + 8 * pt * m + bubbleD / 2;
      const by = y + basePillH / 2;

      ctx.fillStyle = '#040406';
      ctx.beginPath();
      ctx.arc(bx, by, bubbleD / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.0 * pt;
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = Math.max(0, (m - 0.25) / 0.75);
      ctx.strokeStyle = '#ff9f0a';
      ctx.lineWidth = 2.4 * pt;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(bx, by, bubbleD * 0.27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    drawRoundedRect(ctx, x, y, iw, ih, ir);
    ctx.clip();

    // Idle optical selfie lens pupil glint
    const idleLensAlpha = Math.max(0, 1 - state.islandExpand * 2.2 - state.silentToast * 1.8);
    if (idleLensAlpha > 0.02 && !state.spec.isFoldable) {
      const lx = isCompact18 ? cx + basePillW * 0.20 : cx + basePillW * 0.29;
      const ly = y + basePillH / 2;
      ctx.save();
      ctx.globalAlpha = idleLensAlpha;
      const lensG = ctx.createRadialGradient(lx - 1.2 * pt, ly - 1.2 * pt, 0.8 * pt, lx, ly, 7.5 * pt);
      lensG.addColorStop(0, '#3a5ba0');
      lensG.addColorStop(0.45, '#131d38');
      lensG.addColorStop(1, '#060810');
      ctx.fillStyle = lensG;
      ctx.beginPath();
      ctx.arc(lx, ly, 6.8 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180, 220, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(lx - 2.0 * pt, ly - 2.0 * pt, 1.5 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (state.silentToast > 0.04) {
      const a = state.silentToast;
      ctx.save();
      ctx.globalAlpha = a;
      const color = state.silentMode ? '#ff453a' : '#ffffff';
      const iconX = x + 22 * pt;
      const midY = y + ih / 2;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(iconX, midY - 1.5 * pt, 6.2 * pt, Math.PI, 0);
      ctx.lineTo(iconX + 7.5 * pt, midY + 5.5 * pt);
      ctx.lineTo(iconX - 7.5 * pt, midY + 5.5 * pt);
      ctx.closePath();
      ctx.fill();
      if (state.silentMode) {
        ctx.strokeStyle = '#ff453a';
        ctx.lineWidth = 2.0 * pt;
        ctx.beginPath();
        ctx.moveTo(iconX - 8 * pt, midY - 7.5 * pt);
        ctx.lineTo(iconX + 8 * pt, midY + 7.5 * pt);
        ctx.stroke();
      }

      ctx.fillStyle = color;
      ctx.font = `600 ${Math.round(13.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.silentMode ? 'Silent' : 'Ring', x + iw - 16 * pt, midY + 0.5 * pt);
      ctx.restore();
    } else if (state.islandExpand > 0.15) {
      this.drawExpandedLiveActivity(ctx, x, y, iw, ih, pt, state);
    } else if (state.islandWidth > 1.15) {
      this.drawCompactLiveActivity(ctx, x, y, iw, ih, pt, state);
    }

    ctx.restore();
    ctx.restore();
  }

  private drawCompactLiveActivity(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const fade = Math.min(1, Math.max(0, (state.islandWidth - 1.15) / 0.45));
    ctx.save();
    ctx.globalAlpha = fade;
    const midY = y + h / 2;
    const act = state.liveActivity;

    if (act === 'music') {
      const artSz = h * 0.62;
      const ag = ctx.createLinearGradient(x + 9 * pt, midY - artSz / 2, x + 9 * pt + artSz, midY + artSz / 2);
      ag.addColorStop(0, '#ff5e62');
      ag.addColorStop(0.5, '#ff9966');
      ag.addColorStop(1, '#7f53ac');
      ctx.fillStyle = ag;
      drawRoundedRect(ctx, x + 10 * pt, midY - artSz / 2, artSz, artSz, 5 * pt);
      ctx.fill();

      const barCount = 6;
      const bxStart = x + w - 12 * pt - barCount * 4.5 * pt;
      const colors = ['#ff6b6b', '#ff8e53', '#ffb347', '#c084fc', '#60a5fa', '#38bdf8'];
      for (let i = 0; i < barCount; i++) {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(state.time * 5.2 + i * 0.95));
        const bh = Math.max(4 * pt, h * 0.50 * wave);
        ctx.fillStyle = colors[i];
        drawRoundedRect(ctx, bxStart + i * 4.5 * pt, midY - bh / 2, 2.5 * pt, bh, 1.2 * pt);
        ctx.fill();
      }
    } else if (act === 'timer') {
      ctx.strokeStyle = '#ff9f0a';
      ctx.lineWidth = 2.0 * pt;
      ctx.beginPath();
      ctx.arc(x + 17 * pt, midY, 7.2 * pt, -Math.PI / 2, Math.PI * 0.9);
      ctx.stroke();

      const rem = Math.max(0, 168 - (Math.floor(state.time) % 168));
      const mm = Math.floor(rem / 60);
      const ss = String(rem % 60).padStart(2, '0');
      ctx.fillStyle = '#ff9f0a';
      ctx.font = `600 ${Math.round(13.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mm}:${ss}`, x + w - 12 * pt, midY + 0.5 * pt);
    } else if (act === 'delivery') {
      ctx.fillStyle = '#30d158';
      ctx.beginPath();
      ctx.arc(x + 17 * pt, midY, 7.2 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#30d158';
      ctx.font = `600 ${Math.round(13 * pt)}px -apple-system, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('4 min', x + w - 12 * pt, midY + 0.5 * pt);
    } else {
      ctx.fillStyle = '#30d158';
      ctx.beginPath();
      ctx.arc(x + 17 * pt, midY, 7.2 * pt, 0, Math.PI * 2);
      ctx.fill();

      const bars = 5;
      const bxStart = x + w - 12 * pt - bars * 4.8 * pt;
      for (let i = 0; i < bars; i++) {
        const wave = 0.3 + 0.7 * Math.abs(Math.sin(state.time * 7.0 + i * 1.3));
        const bh = Math.max(4 * pt, h * 0.48 * wave);
        ctx.fillStyle = '#30d158';
        drawRoundedRect(ctx, bxStart + i * 4.8 * pt, midY - bh / 2, 2.6 * pt, bh, 1.2 * pt);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawExpandedLiveActivity(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const alpha = Math.min(1, Math.max(0, (state.islandExpand - 0.18) / 0.65));
    ctx.save();
    ctx.globalAlpha = alpha;
    const pad = 16 * pt;
    const act = state.liveActivity;

    if (act === 'music') {
      const art = 44 * pt;
      const ag = ctx.createLinearGradient(x + pad, y + pad, x + pad + art, y + pad + art);
      ag.addColorStop(0, '#ff5e62');
      ag.addColorStop(0.5, '#ff9966');
      ag.addColorStop(1, '#7f53ac');
      ctx.fillStyle = ag;
      drawRoundedRect(ctx, x + pad, y + pad, art, art, 11 * pt);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${Math.round(14.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.fillText('Midnight Titanium', x + pad + art + 11 * pt, y + pad + 14 * pt);
      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.font = `400 ${Math.round(12 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('Spatial Audio · Lossless', x + pad + art + 11 * pt, y + pad + 32 * pt);

      for (let i = 0; i < 6; i++) {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(state.time * 5.2 + i * 0.9));
        const bh = Math.max(5 * pt, 20 * pt * wave);
        ctx.fillStyle = i % 2 === 0 ? '#ff7e6b' : '#c084fc';
        drawRoundedRect(ctx, x + w - pad - 30 * pt + i * 5 * pt, y + pad + 21 * pt - bh / 2, 2.8 * pt, bh, 1.4 * pt);
        ctx.fill();
      }

      const barY = y + h - 32 * pt;
      const barW = w - pad * 2;
      const prog = 0.35 + ((state.time * 0.025) % 0.55);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      drawRoundedRect(ctx, x + pad, barY, barW, 4 * pt, 2 * pt);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, x + pad, barY, barW * prog, 4 * pt, 2 * pt);
      ctx.fill();

      // Media playback controls never mirror in RTL per Apple HIG
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = `600 ${Math.round(13 * pt)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('⏮     ⏸     ⏭', x + w / 2, y + h - 14 * pt);
    } else if (act === 'timer') {
      const rem = Math.max(0, 168 - (Math.floor(state.time) % 168));
      const mm = Math.floor(rem / 60);
      const ss = String(rem % 60).padStart(2, '0');

      ctx.fillStyle = 'rgba(255, 159, 10, 0.24)';
      ctx.beginPath();
      ctx.arc(x + pad + 18 * pt, y + h / 2, 18 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9f0a';
      ctx.font = `700 ${Math.round(14 * pt)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⏸', x + pad + 18 * pt, y + h / 2 + 0.5 * pt);

      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(x + pad + 60 * pt, y + h / 2, 18 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText('✕', x + pad + 60 * pt, y + h / 2 + 0.5 * pt);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 159, 10, 0.85)';
      ctx.font = `500 ${Math.round(12 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('Timer', x + w - pad, y + h / 2 - 14 * pt);
      ctx.fillStyle = '#ff9f0a';
      ctx.font = `600 ${Math.round(30 * pt)}px -apple-system, sans-serif`;
      ctx.fillText(`${mm}:${ss}`, x + w - pad, y + h / 2 + 11 * pt);
    } else if (act === 'delivery') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#30d158';
      ctx.font = `600 ${Math.round(11.5 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('4 min away', x + pad, y + pad + 9 * pt);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${Math.round(15 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('Order arriving soon', x + pad, y + pad + 29 * pt);

      const py = y + h - 22 * pt;
      const pw = w - pad * 2;
      const prog = 0.62 + Math.sin(state.time * 0.6) * 0.04;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      drawRoundedRect(ctx, x + pad, py, pw, 5 * pt, 2.5 * pt);
      ctx.fill();
      ctx.fillStyle = '#30d158';
      drawRoundedRect(ctx, x + pad, py, pw * prog, 5 * pt, 2.5 * pt);
      ctx.fill();
    } else {
      const avR = 18 * pt;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x + pad + avR, y + h / 2, avR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(14 * pt)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AF', x + pad + avR, y + h / 2 + 0.5 * pt);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = `500 ${Math.round(11 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('Audio Call', x + pad + avR * 2 + 10 * pt, y + h / 2 - 10 * pt);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${Math.round(15 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('Alex Foster', x + pad + avR * 2 + 10 * pt, y + h / 2 + 9 * pt);

      ctx.fillStyle = '#ff453a';
      ctx.beginPath();
      ctx.arc(x + w - pad - 54 * pt, y + h / 2, 16 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#30d158';
      ctx.beginPath();
      ctx.arc(x + w - pad - 15 * pt, y + h / 2, 16 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.round(12.5 * pt)}px -apple-system, sans-serif`;
      ctx.fillText('✕', x + w - pad - 54 * pt, y + h / 2 + 0.5 * pt);
      ctx.fillText('✓', x + w - pad - 15 * pt, y + h / 2 + 0.5 * pt);
    }

    ctx.restore();
  }

  private drawVolumeHud(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const a = state.volumeHudAlpha;
    const slim = state.volumeHudSlim;
    const stretch = state.volumeOverscroll;
    const onRight = state.spec.isFoldable && !state.isCover;

    const pillW = (26 - slim * 15) * pt;
    const baseH = 148 * pt;
    const pillH = baseH * (1 + Math.abs(stretch) * 0.08);
    const slideOffset = (1 - a) * 20 * pt;
    const edgeMargin = 12 * pt;

    const px = onRight ? w - edgeMargin - pillW + slideOffset : edgeMargin - slideOffset;
    const py = h * 0.24 - (stretch > 0 ? Math.abs(stretch) * 8 * pt : 0);

    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 14 * pt;
    ctx.fillStyle = 'rgba(28, 30, 36, 0.68)';
    drawRoundedRect(ctx, px, py, pillW, pillH, pillW / 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.0 * pt;
    drawRoundedRect(ctx, px, py, pillW, pillH, pillW / 2);
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, px, py, pillW, pillH, pillW / 2);
    ctx.clip();
    const fillH = pillH * Math.max(0, Math.min(1, state.volume));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(px, py + pillH - fillH, pillW, fillH);
    ctx.restore();
    ctx.restore();
  }

  private drawAppleHigAudit(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const audit = state.auditOverlay;
    const isFoldable = state.spec.isFoldable;
    const poseSpec = getDuoPoseSpec(state.pose);
    const isVerticalBar =
      isFoldable &&
      (state.isCover || state.pose === 'flat-landscape' || state.pose === 'book');

    ctx.save();

    if (audit.bars) {
      if (isVerticalBar) {
        const side = resolveDuoVerticalBarSide(state.duoBarEdge, state.layoutDirection);
        const barW = Math.round(86 * pt);
        const bx = side === 'right' ? w - barW : 0;
        const lineX = side === 'right' ? bx : barW;

        ctx.fillStyle = 'rgba(0, 113, 227, 0.14)';
        ctx.fillRect(bx, 0, barW, h);
        ctx.strokeStyle = 'rgba(0, 113, 227, 0.82)';
        ctx.lineWidth = 1.6 * pt;
        ctx.setLineDash([5 * pt, 4 * pt]);
        ctx.beginPath();
        ctx.moveTo(lineX, 0);
        ctx.lineTo(lineX, h);
        ctx.stroke();
        ctx.setLineDash([]);

        const zones: Array<{ y0: number; y1: number; label: string; pos: 'top' | 'bottom' }> = [
          { y0: 0.03, y1: 0.25, label: 'Status', pos: 'bottom' },
          { y0: 0.30, y1: 0.77, label: 'Dock', pos: 'top' },
          { y0: 0.80, y1: 0.96, label: 'Search', pos: 'top' },
        ];
        ctx.font = `600 ${Math.round(10.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const z of zones) {
          const zy = h * z.y0;
          const zh = h * (z.y1 - z.y0);
          ctx.strokeStyle = 'rgba(0, 113, 227, 0.55)';
          ctx.lineWidth = 1.1 * pt;
          drawRoundedRect(ctx, bx + 6 * pt, zy, barW - 12 * pt, zh, 12 * pt);
          ctx.stroke();
          // High-contrast label pill tucked cleanly inside top/bottom margin so it never covers live icons
          const pillW = Math.min(barW - 18 * pt, 56 * pt);
          const pillH = 17 * pt;
          const pillY = z.pos === 'bottom' ? zy + zh - pillH - 6 * pt : zy + 6 * pt;
          ctx.fillStyle = 'rgba(12, 14, 18, 0.76)';
          drawRoundedRect(
            ctx,
            bx + (barW - pillW) / 2,
            pillY,
            pillW,
            pillH,
            pillH / 2
          );
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(z.label, bx + barW / 2, pillY + pillH / 2 + 0.5 * pt);
        }

        const chipX = side === 'right' ? 16 * pt : barW + 16 * pt;
        const dimsLabel = state.isCover
          ? state.pose === 'tent'
            ? `${state.spec.coverLogicalPtHeight ?? 678} × ${state.spec.coverLogicalPtWidth ?? 466} pt`
            : `${state.spec.coverLogicalPtWidth ?? 466} × ${state.spec.coverLogicalPtHeight ?? 678} pt`
          : poseSpec.logicalPoints;
        this.drawAuditChip(
          ctx,
          chipX,
          16 * pt,
          `Safe Area · ${dimsLabel}`,
          '#0071e3',
          pt
        );
      } else {
        const topH = (state.spec.isFoldable ? 44 : 59) * pt;
        const botH = 34 * pt;
        ctx.fillStyle = 'rgba(0, 113, 227, 0.14)';
        ctx.fillRect(0, 0, w, topH);
        ctx.fillRect(0, h - botH, w, botH);
        ctx.strokeStyle = 'rgba(0, 113, 227, 0.82)';
        ctx.lineWidth = 1.4 * pt;
        ctx.setLineDash([5 * pt, 4 * pt]);
        ctx.beginPath();
        ctx.moveTo(0, topH);
        ctx.lineTo(w, topH);
        ctx.moveTo(0, h - botH);
        ctx.lineTo(w, h - botH);
        ctx.stroke();
        ctx.setLineDash([]);

        this.drawAuditChip(
          ctx,
          16 * pt,
          topH + 10 * pt,
          `Safe Area · ${state.layoutDirection.toUpperCase()} · ${state.spec.logicalPtWidth}×${state.spec.logicalPtHeight} pt`,
          '#0071e3',
          pt
        );
      }
    }

    if (audit.foldRegion && isFoldable && !state.isCover) {
      const isHorizontalFold = state.pose === 'tabletop' || state.pose === 'flat-portrait';
      const foldProgress = Math.max(0, 1 - state.foldAngle / 180);
      const activeDiv = state.foldAngle < 172;
      const bandThickness = (activeDiv ? 34 + foldProgress * 22 : 16) * pt;

      ctx.fillStyle = activeDiv ? 'rgba(255, 159, 10, 0.22)' : 'rgba(255, 159, 10, 0.09)';
      ctx.strokeStyle = activeDiv ? 'rgba(255, 159, 10, 0.90)' : 'rgba(255, 159, 10, 0.45)';
      ctx.lineWidth = 1.4 * pt;

      if (isHorizontalFold) {
        const fy = h / 2 - bandThickness / 2;
        ctx.fillRect(0, fy, w, bandThickness);
        ctx.setLineDash([5 * pt, 4 * pt]);
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(w, fy);
        ctx.moveTo(0, fy + bandThickness);
        ctx.lineTo(w, fy + bandThickness);
        ctx.stroke();
        ctx.setLineDash([]);
        this.drawAuditChip(ctx, w / 2 - 90 * pt, fy - 26 * pt, `.division · ${Math.round(state.foldAngle)}°`, '#ff9f0a', pt);
      } else {
        const fx = w / 2 - bandThickness / 2;
        ctx.fillRect(fx, 0, bandThickness, h);
        ctx.setLineDash([5 * pt, 4 * pt]);
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx, h);
        ctx.moveTo(fx + bandThickness, 0);
        ctx.lineTo(fx + bandThickness, h);
        ctx.stroke();
        ctx.setLineDash([]);
        this.drawAuditChip(ctx, w / 2 - 44 * pt, 18 * pt, `.division · ${Math.round(state.foldAngle)}°`, '#ff9f0a', pt);
      }
    }

    if (audit.innerCameraActive && isFoldable && !state.isCover) {
      // Real hardware UDC location: top bezel zone of the right wing (completely clear of 9:41 and center fold)
      const camX = w * 0.605;
      const camY = 30 * pt;
      const lensG = ctx.createRadialGradient(camX - 2 * pt, camY - 2 * pt, 1 * pt, camX, camY, 12 * pt);
      lensG.addColorStop(0, '#3658a6');
      lensG.addColorStop(0.5, '#0b1020');
      lensG.addColorStop(1, '#040406');
      ctx.fillStyle = lensG;
      ctx.beginPath();
      ctx.arc(camX, camY, 11.5 * pt, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#30d158';
      ctx.beginPath();
      ctx.arc(camX + 20 * pt, camY, 3.6 * pt, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(48, 209, 88, 0.85)';
      ctx.lineWidth = 1.4 * pt;
      ctx.setLineDash([4 * pt, 3 * pt]);
      ctx.beginPath();
      ctx.arc(camX, camY, 16.5 * pt, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      this.drawAuditChip(ctx, camX + 30 * pt, camY - 10 * pt, 'UDC Camera', '#30d158', pt);
    }

    ctx.restore();
  }

  private drawAuditChip(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    accent: string,
    pt: number
  ) {
    ctx.save();
    ctx.font = `600 ${Math.round(10.5 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    const tw = ctx.measureText(text).width;
    const cw = tw + 16 * pt;
    const ch = 20 * pt;
    const cx = Math.max(8 * pt, Math.min(x, ctx.canvas.width - cw - 8 * pt));
    ctx.fillStyle = 'rgba(12, 14, 18, 0.84)';
    drawRoundedRect(ctx, cx, y, cw, ch, ch / 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1 * pt;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx + 8 * pt, y + ch / 2 + 0.5 * pt);
    ctx.restore();
  }

  private drawHomeIndicator(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pt: number,
    state: HudRenderState
  ) {
    const barW = Math.min(w * 0.35, (state.spec.isFoldable ? 210 : 140) * pt);
    const barH = 5 * pt;
    const bx = (w - barW) / 2;
    const by = h - 13 * pt;

    const isDarkIndicator =
      state.powerState !== 'locked' &&
      state.powerState !== 'aod' &&
      (state.statusBarStyle === 'dark' ||
        (state.statusBarStyle === 'auto' && state.statusBarDarkText));

    ctx.save();
    ctx.fillStyle = isDarkIndicator
      ? 'rgba(17, 17, 20, 0.72)'
      : state.powerState === 'locked'
      ? 'rgba(255, 255, 255, 0.86)'
      : 'rgba(255, 255, 255, 0.80)';
    if (!isDarkIndicator) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 4 * pt;
    }
    drawRoundedRect(ctx, bx, by, barW, barH, barH / 2);
    ctx.fill();
    ctx.restore();
  }

  dispose() {
    this.texture.dispose();
  }
}
