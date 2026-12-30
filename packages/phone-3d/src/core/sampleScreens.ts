import type { DeviceSpec, DuoBarEdge, DuoPose, LayoutDirection, SampleScreenId } from './types';
import { resolveDuoVerticalBarSide } from './screenCompositor';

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

function drawSquircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radiusRatio = 0.225
) {
  const r = size * radiusRatio;
  const k = r * 1.18;
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + size - k, y);
  ctx.bezierCurveTo(x + size - r * 0.42, y, x + size, y + r * 0.42, x + size, y + k);
  ctx.lineTo(x + size, y + size - k);
  ctx.bezierCurveTo(
    x + size,
    y + size - r * 0.42,
    x + size - r * 0.42,
    y + size,
    x + size - k,
    y + size
  );
  ctx.lineTo(x + k, y + size);
  ctx.bezierCurveTo(x + r * 0.42, y + size, x, y + size - r * 0.42, x, y + size - k);
  ctx.lineTo(x, y + k);
  ctx.bezierCurveTo(x, y + r * 0.42, x + r * 0.42, y, x + k, y);
  ctx.closePath();
}

function drawAppIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  label: string,
  drawArtwork: (x: number, y: number, size: number) => void,
  labelColor = 'rgba(255,255,255,0.95)',
  pt = 1
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 11 * pt;
  ctx.shadowOffsetY = 4 * pt;
  drawSquircle(ctx, x, y, size);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawSquircle(ctx, x, y, size);
  ctx.clip();
  drawArtwork(x, y, size);

  const topSheen = ctx.createLinearGradient(x, y, x, y + size * 0.42);
  topSheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  topSheen.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  topSheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topSheen;
  ctx.fillRect(x, y, size, size * 0.42);
  ctx.restore();

  ctx.save();
  drawSquircle(ctx, x + 0.5, y + 0.5, size - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, 0.8 * pt);
  ctx.stroke();
  ctx.restore();

  if (label) {
    ctx.save();
    ctx.fillStyle = labelColor;
    ctx.font = `500 ${Math.round(12 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 5 * pt;
    ctx.shadowOffsetY = 1 * pt;
    ctx.fillText(label, x + size / 2, y + size + 5.5 * pt);
    ctx.restore();
  }
}

// ============================================================================
// AUTHENTIC VECTOR iOS APP ICONS (Non-directional icons never mirror in RTL!)
// ============================================================================

function drawPhotosIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  const petals = [
    ['#ff9500', '#ffb340'],
    ['#ffd60a', '#ffe64d'],
    ['#74d93c', '#a2ec68'],
    ['#32c7b8', '#68dfd2'],
    ['#3094ff', '#62b4ff'],
    ['#7c65f6', '#a08cff'],
    ['#d55ee2', '#ea89f4'],
    ['#ff453a', '#ff736a'],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  petals.forEach(([c1, c2], i) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 4);
    const g = ctx.createLinearGradient(0, -sz * 0.39, 0, -sz * 0.04);
    g.addColorStop(0, c2);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.88;
    const pw = sz * 0.22;
    const ph = sz * 0.35;
    drawRoundedRect(ctx, -pw / 2, -sz * 0.40, pw, ph, pw / 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawCalendarIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  ctx.fillStyle = '#ff3b30';
  ctx.font = `600 ${Math.round(sz * 0.20)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Wed', cx, y + sz * 0.25);
  ctx.fillStyle = '#1c1c1e';
  ctx.font = `300 ${Math.round(sz * 0.56)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.fillText('1', cx, y + sz * 0.64);
}

function drawNotesIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sz, sz);
  const headerG = ctx.createLinearGradient(x, y, x, y + sz * 0.28);
  headerG.addColorStop(0, '#ffd426');
  headerG.addColorStop(1, '#f5b800');
  ctx.fillStyle = headerG;
  ctx.fillRect(x, y, sz, sz * 0.27);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = Math.max(1, sz * 0.015);
  ctx.setLineDash([sz * 0.04, sz * 0.03]);
  ctx.beginPath();
  ctx.moveTo(x, y + sz * 0.30);
  ctx.lineTo(x + sz, y + sz * 0.30);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(60, 60, 67, 0.14)';
  for (let i = 1; i <= 3; i++) {
    const ly = y + sz * (0.30 + i * 0.19);
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.lineTo(x + sz, ly);
    ctx.stroke();
  }
}

function drawClockIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#1c1c1e';
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  const r = sz * 0.43;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1e';
  ctx.font = `600 ${Math.round(sz * 0.11)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', cx, cy - r * 0.72);
  ctx.fillText('3', cx + r * 0.74, cy + sz * 0.01);
  ctx.fillText('6', cx, cy + r * 0.74);
  ctx.fillText('9', cx - r * 0.74, cy + sz * 0.01);
  ctx.strokeStyle = '#1c1c1e';
  ctx.lineCap = 'round';
  ctx.lineWidth = sz * 0.036;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - r * 0.40, cy - r * 0.24);
  ctx.stroke();
  ctx.lineWidth = sz * 0.028;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.50, cy - r * 0.42);
  ctx.stroke();
  ctx.strokeStyle = '#ff9500';
  ctx.lineWidth = sz * 0.016;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.18);
  ctx.lineTo(cx + r * 0.10, cy + r * 0.72);
  ctx.stroke();
  ctx.fillStyle = '#ff9500';
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.032, 0, Math.PI * 2);
  ctx.fill();
}

function drawAppleTvIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const g = ctx.createLinearGradient(x, y, x, y + sz);
  g.addColorStop(0, '#3a3a40');
  g.addColorStop(1, '#16161a');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, sz, sz);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(sz * 0.42)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('tv', x + sz * 0.56, y + sz * 0.52);
  // Subtle geometric glyph beside tv
  ctx.beginPath();
  ctx.arc(x + sz * 0.27, y + sz * 0.52, sz * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

function drawAppStoreIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const g = ctx.createLinearGradient(x, y, x, y + sz);
  g.addColorStop(0, '#35b4ff');
  g.addColorStop(1, '#0c63f2');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = sz * 0.088;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - sz * 0.28);
  ctx.lineTo(cx - sz * 0.23, cy + sz * 0.24);
  ctx.moveTo(cx, cy - sz * 0.28);
  ctx.lineTo(cx + sz * 0.23, cy + sz * 0.24);
  ctx.moveTo(cx - sz * 0.28, cy + sz * 0.10);
  ctx.lineTo(cx + sz * 0.28, cy + sz * 0.10);
  ctx.stroke();
}

function drawGamesIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const g = ctx.createLinearGradient(x, y, x + sz, y + sz);
  g.addColorStop(0, '#ff5247');
  g.addColorStop(1, '#e82442');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -sz * 0.30);
  ctx.quadraticCurveTo(sz * 0.16, -sz * 0.08, sz * 0.12, sz * 0.16);
  ctx.lineTo(-sz * 0.12, sz * 0.16);
  ctx.quadraticCurveTo(-sz * 0.16, -sz * 0.08, 0, -sz * 0.30);
  ctx.closePath();
  ctx.fill();
  // Rocket fins
  ctx.beginPath();
  ctx.moveTo(-sz * 0.12, sz * 0.04);
  ctx.lineTo(-sz * 0.24, sz * 0.20);
  ctx.lineTo(-sz * 0.10, sz * 0.16);
  ctx.moveTo(sz * 0.12, sz * 0.04);
  ctx.lineTo(sz * 0.24, sz * 0.20);
  ctx.lineTo(sz * 0.10, sz * 0.16);
  ctx.fill();
  // Window
  ctx.fillStyle = '#ff4b45';
  ctx.beginPath();
  ctx.arc(0, -sz * 0.04, sz * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCompassIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#18181b';
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  const r = sz * 0.36;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = sz * 0.025;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.06);
  ctx.lineTo(cx - sz * 0.05, cy - r * 0.78);
  ctx.lineTo(cx + sz * 0.05, cy - r * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = sz * 0.022;
  ctx.beginPath();
  ctx.moveTo(cx - sz * 0.14, cy);
  ctx.lineTo(cx + sz * 0.14, cy);
  ctx.moveTo(cx, cy - sz * 0.14);
  ctx.lineTo(cx, cy + sz * 0.14);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `600 ${Math.round(sz * 0.10)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - r * 0.56);
  ctx.fillText('S', cx, cy + r * 0.58);
  ctx.fillText('W', cx - r * 0.58, cy);
  ctx.fillText('E', cx + r * 0.58, cy);
}

function drawStocksIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#181a20';
  ctx.fillRect(x, y, sz, sz);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = Math.max(1, sz * 0.014);
  for (let i = 1; i <= 3; i++) {
    const gx = x + (sz * i) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + sz);
    ctx.stroke();
  }
  const pts = [
    [0.06, 0.70],
    [0.20, 0.58],
    [0.34, 0.66],
    [0.48, 0.44],
    [0.62, 0.52],
    [0.74, 0.34],
    [0.94, 0.48],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + sz * px, y + sz * py);
    else ctx.lineTo(x + sz * px, y + sz * py);
  });
  ctx.lineTo(x + sz * 0.94, y + sz);
  ctx.lineTo(x + sz * 0.06, y + sz);
  ctx.closePath();
  const fillG = ctx.createLinearGradient(x, y + sz * 0.32, x, y + sz);
  fillG.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
  fillG.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
  ctx.fillStyle = fillG;
  ctx.fill();
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + sz * px, y + sz * py);
    else ctx.lineTo(x + sz * px, y + sz * py);
  });
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = sz * 0.036;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // Active cyan scrub rule & node
  const sx = x + sz * 0.74;
  const sy = y + sz * 0.34;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = sz * 0.028;
  ctx.beginPath();
  ctx.moveTo(sx, y + sz * 0.10);
  ctx.lineTo(sx, y + sz * 0.90);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(sx, sy, sz * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawMapsIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(x, y, sz, sz);
  ctx.fillStyle = '#6ad46e';
  ctx.fillRect(x, y, sz * 0.54, sz * 0.52);
  ctx.fillStyle = '#f9c7c3';
  ctx.fillRect(x, y + sz * 0.56, sz * 0.44, sz * 0.44);
  ctx.fillStyle = '#64c2ff';
  ctx.fillRect(x + sz * 0.58, y, sz * 0.42, sz * 0.42);
  ctx.fillStyle = '#ffd15c';
  ctx.fillRect(x + sz * 0.44, y, sz * 0.14, sz);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y + sz * 0.48, sz, sz * 0.12);

  const bx = x + sz * 0.67;
  const by = y + sz * 0.68;
  const br = sz * 0.24;
  ctx.fillStyle = '#0a84ff';
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = sz * 0.065;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - br * 0.24, by + br * 0.46);
  ctx.lineTo(bx - br * 0.24, by - br * 0.08);
  ctx.quadraticCurveTo(bx - br * 0.24, by - br * 0.30, bx + br * 0.04, by - br * 0.30);
  ctx.lineTo(bx + br * 0.28, by - br * 0.30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + br * 0.14, by - br * 0.54);
  ctx.lineTo(bx + br * 0.48, by - br * 0.30);
  ctx.lineTo(bx + br * 0.14, by - br * 0.06);
  ctx.closePath();
  ctx.fill();
}

function drawHealthIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sz, sz);
  const hx = x + sz * 0.64;
  const hy = y + sz * 0.36;
  const hs = sz * 0.24;
  const hg = ctx.createLinearGradient(hx, hy - hs, hx, hy + hs);
  hg.addColorStop(0, '#ff6482');
  hg.addColorStop(1, '#ff2d55');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(hx, hy + hs * 0.88);
  ctx.bezierCurveTo(hx - hs * 1.15, hy + hs * 0.15, hx - hs * 1.12, hy - hs * 0.92, hx - hs * 0.46, hy - hs * 0.92);
  ctx.bezierCurveTo(hx - hs * 0.14, hy - hs * 0.92, hx, hy - hs * 0.65, hx, hy - hs * 0.48);
  ctx.bezierCurveTo(hx, hy - hs * 0.65, hx + hs * 0.14, hy - hs * 0.92, hx + hs * 0.46, hy - hs * 0.92);
  ctx.bezierCurveTo(hx + hs * 1.12, hy - hs * 0.92, hx + hs * 1.15, hy + hs * 0.15, hx, hy + hs * 0.88);
  ctx.closePath();
  ctx.fill();
}

function drawWalletIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#2c2c2e');
  bg.addColorStop(1, '#141416');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const padX = sz * 0.14;
  const cw = sz - padX * 2;
  const wx = x + padX;
  const wy = y + sz * 0.18;
  const wh = sz * 0.64;
  ctx.fillStyle = '#3a3a3c';
  drawRoundedRect(ctx, wx, wy, cw, wh, sz * 0.11);
  ctx.fill();
  ctx.save();
  drawRoundedRect(ctx, wx + sz * 0.03, wy + sz * 0.03, cw - sz * 0.06, wh - sz * 0.06, sz * 0.08);
  ctx.clip();
  ['#2b8eff', '#ffba1a', '#30d158', '#ff5b4d'].forEach((col, i) => {
    ctx.fillStyle = col;
    drawRoundedRect(ctx, wx + sz * 0.03, wy + sz * (0.04 + i * 0.085), cw - sz * 0.06, sz * 0.24, sz * 0.055);
    ctx.fill();
  });
  ctx.restore();
  const py = wy + wh * 0.49;
  const ph = wh * 0.51;
  const notchR = sz * 0.105;
  const cx = x + sz / 2;
  ctx.fillStyle = '#ececf2';
  ctx.beginPath();
  ctx.moveTo(wx, py);
  ctx.lineTo(cx - notchR, py);
  ctx.arc(cx, py, notchR, Math.PI, 0, true);
  ctx.lineTo(wx + cw, py);
  ctx.lineTo(wx + cw, py + ph - sz * 0.10);
  ctx.quadraticCurveTo(wx + cw, py + ph, wx + cw - sz * 0.10, py + ph);
  ctx.lineTo(wx + sz * 0.10, py + ph);
  ctx.quadraticCurveTo(wx, py + ph, wx, py + ph - sz * 0.10);
  ctx.closePath();
  ctx.fill();
}

function drawSettingsIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#d8dbe0');
  bg.addColorStop(1, '#8e9299');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  ctx.fillStyle = '#2c2e33';
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.40, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  const teeth = 24;
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? sz * 0.38 : sz * 0.325;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#25272b';
  ctx.beginPath();
  ctx.arc(0, 0, sz * 0.275, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = sz * 0.055;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * sz * 0.28, Math.sin(a) * sz * 0.28);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.arc(0, 0, sz * 0.135, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3d42';
  ctx.beginPath();
  ctx.arc(0, 0, sz * 0.072, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeatherIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#1a6ef0');
  bg.addColorStop(1, '#68c3ff');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const sunX = x + sz * 0.62;
  const sunY = y + sz * 0.36;
  const sunG = ctx.createRadialGradient(sunX, sunY, sz * 0.02, sunX, sunY, sz * 0.21);
  sunG.addColorStop(0, '#fff4a3');
  sunG.addColorStop(0.55, '#ffd426');
  sunG.addColorStop(1, '#ff9f0a');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sz * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.arc(x + sz * 0.34, y + sz * 0.61, sz * 0.145, 0, Math.PI * 2);
  ctx.arc(x + sz * 0.52, y + sz * 0.52, sz * 0.175, 0, Math.PI * 2);
  ctx.arc(x + sz * 0.66, y + sz * 0.62, sz * 0.135, 0, Math.PI * 2);
  drawRoundedRect(ctx, x + sz * 0.22, y + sz * 0.58, sz * 0.56, sz * 0.175, sz * 0.088);
  ctx.fill();
}

function drawMailIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#1c6cf0');
  bg.addColorStop(1, '#68d0ff');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  const ew = sz * 0.68;
  const eh = sz * 0.46;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, cx - ew / 2, cy - eh / 2, ew, eh, sz * 0.065);
  ctx.fill();
  ctx.strokeStyle = '#2d93fa';
  ctx.lineWidth = sz * 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - ew / 2 + sz * 0.035, cy - eh / 2 + sz * 0.04);
  ctx.lineTo(cx, cy + sz * 0.06);
  ctx.lineTo(cx + ew / 2 - sz * 0.035, cy - eh / 2 + sz * 0.04);
  ctx.stroke();
}

function drawCameraIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#eef0f4');
  bg.addColorStop(1, '#9ca0a8');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz * 0.53;
  ctx.fillStyle = '#25262b';
  drawRoundedRect(ctx, cx - sz * 0.37, cy - sz * 0.21, sz * 0.74, sz * 0.47, sz * 0.09);
  ctx.fill();
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.arc(cx, cy + sz * 0.02, sz * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(cx, cy + sz * 0.02, sz * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function drawPhoneIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#62ee72');
  bg.addColorStop(1, '#1dc44d');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI * 0.25);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-sz * 0.28, -sz * 0.05);
  ctx.bezierCurveTo(-sz * 0.28, -sz * 0.19, -sz * 0.14, -sz * 0.20, -sz * 0.11, -sz * 0.11);
  ctx.lineTo(-sz * 0.09, -sz * 0.05);
  ctx.bezierCurveTo(-sz * 0.04, -sz * 0.01, sz * 0.04, -sz * 0.01, sz * 0.09, -sz * 0.05);
  ctx.lineTo(sz * 0.11, -sz * 0.11);
  ctx.bezierCurveTo(sz * 0.14, -sz * 0.20, sz * 0.28, -sz * 0.19, sz * 0.28, -sz * 0.05);
  ctx.bezierCurveTo(sz * 0.28, sz * 0.14, sz * 0.12, sz * 0.18, 0, sz * 0.18);
  ctx.bezierCurveTo(-sz * 0.12, sz * 0.18, -sz * 0.28, sz * 0.14, -sz * 0.28, -sz * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSafariIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  const r = sz * 0.41;
  const dialG = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  dialG.addColorStop(0, '#29b6ff');
  dialG.addColorStop(1, '#1967f5');
  ctx.fillStyle = dialG;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const nLen = r * 0.76;
  const nWid = r * 0.17;
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(0, -nLen);
  ctx.lineTo(nWid, 0);
  ctx.lineTo(-nWid, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, nLen);
  ctx.lineTo(nWid, 0);
  ctx.lineTo(-nWid, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMessagesIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x, y + sz);
  bg.addColorStop(0, '#62ee72');
  bg.addColorStop(1, '#1dc44d');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz * 0.47;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, cy, sz * 0.34, sz * 0.27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - sz * 0.16, cy + sz * 0.18);
  ctx.quadraticCurveTo(cx - sz * 0.24, cy + sz * 0.33, cx - sz * 0.34, cy + sz * 0.33);
  ctx.quadraticCurveTo(cx - sz * 0.12, cy + sz * 0.32, cx - sz * 0.04, cy + sz * 0.22);
  ctx.closePath();
  ctx.fill();
}

function drawMusicIcon(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const bg = ctx.createLinearGradient(x, y, x + sz * 0.2, y + sz);
  bg.addColorStop(0, '#ff5c7a');
  bg.addColorStop(1, '#d91636');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sz, sz);
  const cx = x + sz / 2;
  const cy = y + sz / 2;
  ctx.fillStyle = '#ffffff';
  const leftStemX = cx - sz * 0.11;
  const rightStemX = cx + sz * 0.18;
  const stemW = sz * 0.068;
  ctx.beginPath();
  ctx.moveTo(leftStemX, cy - sz * 0.20);
  ctx.lineTo(rightStemX + stemW, cy - sz * 0.28);
  ctx.lineTo(rightStemX + stemW, cy - sz * 0.15);
  ctx.lineTo(leftStemX, cy - sz * 0.07);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(leftStemX, cy - sz * 0.18, stemW, sz * 0.40);
  ctx.fillRect(rightStemX, cy - sz * 0.26, stemW, sz * 0.42);
  ctx.beginPath();
  ctx.ellipse(leftStemX - sz * 0.03, cy + sz * 0.23, sz * 0.10, sz * 0.075, -0.26, 0, Math.PI * 2);
  ctx.ellipse(rightStemX - sz * 0.03, cy + sz * 0.16, sz * 0.10, sz * 0.075, -0.26, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws the official Apple iPhone Duo 4-icon Liquid Glass vertical Dock (Phone, Safari, Messages, Music)
 * plus the bottom circular Liquid Glass Search Orb, cleanly aligned to the resolved vertical bar side.
 */
function drawDuoLiquidGlassEdgeDock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pt: number,
  side: 'left' | 'right',
  isLightBg = false
) {
  const dockW = 58 * pt;
  const dockH = 228 * pt;
  const margin = 14 * pt;
  const dx = side === 'right' ? w - margin - dockW : margin;
  const dy = Math.round(h * 0.365);

  // Frosted Liquid Glass capsule Dock (4 authentic iOS icons: Phone, Safari, Messages, Music)
  ctx.save();
  ctx.shadowColor = isLightBg ? 'rgba(0,0,0,0.09)' : 'rgba(0,0,0,0.20)';
  ctx.shadowBlur = 16 * pt;
  ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.84)' : 'rgba(255, 255, 255, 0.24)';
  drawRoundedRect(ctx, dx, dy, dockW, dockH, 29 * pt);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = isLightBg ? 'rgba(17, 17, 20, 0.12)' : 'rgba(255, 255, 255, 0.50)';
  ctx.lineWidth = 1.15 * pt;
  ctx.stroke();

  const iconSz = 42 * pt;
  const ix = dx + (dockW - iconSz) / 2;
  const padY = 12 * pt;
  const stepY = (dockH - padY * 2 - iconSz) / 3;
  const dockDrawers = [
    (a: number, b: number, s: number) => drawPhoneIcon(ctx, a, b, s),
    (a: number, b: number, s: number) => drawSafariIcon(ctx, a, b, s),
    (a: number, b: number, s: number) => drawMessagesIcon(ctx, a, b, s),
    (a: number, b: number, s: number) => drawMusicIcon(ctx, a, b, s),
  ];
  dockDrawers.forEach((drawFn, idx) => {
    drawAppIcon(ctx, ix, dy + padY + idx * stepY, iconSz, '', drawFn, '#fff', pt);
  });

  // Bottom-corner Liquid Glass Search Orb (exact Apple iPhone Duo detail)
  const sr = 21 * pt;
  const sx = dx + dockW / 2;
  const sy = h - 46 * pt;
  ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.84)' : 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isLightBg ? 'rgba(17, 17, 20, 0.12)' : 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 1.15 * pt;
  ctx.stroke();

  // Magnifying glass glyph
  ctx.strokeStyle = isLightBg ? 'rgba(17, 17, 20, 0.78)' : 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 2.0 * pt;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sx - 2 * pt, sy - 2 * pt, 6.2 * pt, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx + 2.8 * pt, sy + 2.8 * pt);
  ctx.lineTo(sx + 7.2 * pt, sy + 7.2 * pt);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the official Apple iPhone Duo serene California Sky & Desert Sand Dunes wallpaper
 * (or signature finish-matched wallpapers for bar iPhones).
 */
function drawWallpaper(ctx: CanvasRenderingContext2D, w: number, h: number, spec: DeviceSpec) {
  if (spec.id === 'iphone-duo') {
    // 1. Luminous California coastal blue sky -> warm desert horizon haze
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#78a5cc');
    sky.addColorStop(0.45, '#9ec1d9');
    sky.addColorStop(0.82, '#c8d6df');
    sky.addColorStop(1, '#ddd7c9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Distant desert mountain silhouette ridge across the horizon
    ctx.beginPath();
    ctx.moveTo(0, h * 0.64);
    ctx.lineTo(0, h * 0.49);
    ctx.bezierCurveTo(w * 0.16, h * 0.45, w * 0.28, h * 0.50, w * 0.42, h * 0.44);
    ctx.bezierCurveTo(w * 0.54, h * 0.39, w * 0.68, h * 0.45, w * 0.82, h * 0.40);
    ctx.bezierCurveTo(w * 0.92, h * 0.37, w * 0.98, h * 0.41, w, h * 0.43);
    ctx.lineTo(w, h * 0.68);
    ctx.closePath();
    const mtnG = ctx.createLinearGradient(0, h * 0.37, 0, h * 0.64);
    mtnG.addColorStop(0, '#746c5c');
    mtnG.addColorStop(0.55, '#595246');
    mtnG.addColorStop(1, '#433d33');
    ctx.fillStyle = mtnG;
    ctx.fill();

    // 3. Midground sweeping sand dune shadow trough
    ctx.beginPath();
    ctx.moveTo(0, h * 0.58);
    ctx.bezierCurveTo(w * 0.24, h * 0.50, w * 0.48, h * 0.57, w * 0.72, h * 0.51);
    ctx.bezierCurveTo(w * 0.86, h * 0.48, w * 0.94, h * 0.52, w, h * 0.54);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const midDune = ctx.createLinearGradient(0, h * 0.48, w, h * 0.85);
    midDune.addColorStop(0, '#c6b698');
    midDune.addColorStop(0.45, '#9d8e75');
    midDune.addColorStop(1, '#6f6350');
    ctx.fillStyle = midDune;
    ctx.fill();

    // 4. Foreground sunlit sweeping golden-sand dune crest (iconic S-curve!)
    ctx.beginPath();
    ctx.moveTo(0, h * 0.60);
    ctx.bezierCurveTo(w * 0.22, h * 0.67, w * 0.44, h * 0.60, w * 0.68, h * 0.68);
    ctx.bezierCurveTo(w * 0.84, h * 0.73, w * 0.94, h * 0.69, w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const fgDune = ctx.createLinearGradient(0, h * 0.60, 0, h);
    fgDune.addColorStop(0, '#dad0b9');
    fgDune.addColorStop(0.42, '#c8b89b');
    fgDune.addColorStop(0.78, '#b2a082');
    fgDune.addColorStop(1, '#8c7d64');
    ctx.fillStyle = fgDune;
    ctx.fill();

    // Subtle sunlit dune wind-ripple lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.14)';
    ctx.lineWidth = Math.max(1, h * 0.0022);
    for (let i = 0; i < 6; i++) {
      const yBase = h * (0.68 + i * 0.052);
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(w * 0.30, yBase + h * 0.028, w * 0.65, yBase - h * 0.022, w, yBase + h * 0.012);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (spec.id === 'iphone-18-pro' || spec.id === 'iphone-18-pro-max') {
    bg.addColorStop(0, '#18101a');
    bg.addColorStop(0.36, '#592032');
    bg.addColorStop(0.72, '#24273c');
    bg.addColorStop(1, '#0d0f17');
  } else if (spec.id === 'iphone-17-pro' || spec.id === 'iphone-17-pro-max') {
    bg.addColorStop(0, '#0f1628');
    bg.addColorStop(0.36, '#1f365c');
    bg.addColorStop(0.70, '#964e2b');
    bg.addColorStop(1, '#120f15');
  } else {
    bg.addColorStop(0, '#dff0ff');
    bg.addColorStop(0.36, '#87b9e8');
    bg.addColorStop(0.74, '#365f94');
    bg.addColorStop(1, '#152036');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Draws the Find My / Channel St San Francisco Maps square widget matching the official Apple Duo photo.
 */
function drawSanFranciscoFindMyWidget(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pt: number,
  isRtl: boolean
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24 * pt);
  ctx.clip();

  // Warm light Apple Maps land base
  ctx.fillStyle = '#f3f1ea';
  ctx.fillRect(x, y, w, h);

  // Mission Creek water channel (diagonal soft aqua ribbon)
  ctx.fillStyle = '#9bd4f8';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.14, y + h * 0.60);
  ctx.quadraticCurveTo(x + w * 0.56, y + h * 0.36, x + w * 0.86, y + h * 0.10);
  ctx.lineTo(x + w * 0.98, y + h * 0.22);
  ctx.quadraticCurveTo(x + w * 0.62, y + h * 0.50, x + w * 0.24, y + h * 0.72);
  ctx.closePath();
  ctx.fill();

  // Park green patches along Mission Creek
  ctx.fillStyle = '#b9e4a9';
  drawRoundedRect(ctx, x + w * 0.08, y + h * 0.26, w * 0.36, h * 0.26, 8 * pt);
  ctx.fill();
  drawRoundedRect(ctx, x + w * 0.48, y + h * 0.48, w * 0.34, h * 0.22, 8 * pt);
  ctx.fill();

  // Crisp street grid lines
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.2 * pt;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.05, y + h * 0.18);
  ctx.lineTo(x + w * 0.95, y + h * 0.76);
  ctx.moveTo(x + w * 0.22, y + h * 0.02);
  ctx.lineTo(x + w * 0.78, y + h * 0.98);
  ctx.moveTo(x + w * 0.66, y);
  ctx.lineTo(x + w * 0.12, y + h * 0.95);
  ctx.stroke();

  // Yellow arterial road
  ctx.strokeStyle = '#ffd966';
  ctx.lineWidth = 3.2 * pt;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.40, y);
  ctx.lineTo(x + w * 0.98, y + h * 0.44);
  ctx.stroke();

  // Circular Avatar Pin (upper right)
  const ax = x + w * 0.68;
  const ay = y + h * 0.34;
  const ar = 20 * pt;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 8 * pt;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ax, ay, ar + 2.5 * pt, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const avG = ctx.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar);
  avG.addColorStop(0, '#c8f0d4');
  avG.addColorStop(1, '#79c99e');
  ctx.fillStyle = avG;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.fill();
  // Stylized minimalist avatar silhouette
  ctx.fillStyle = '#4a3222';
  ctx.beginPath();
  ctx.arc(ax, ay - 2 * pt, ar * 0.46, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c19c';
  ctx.beginPath();
  ctx.arc(ax, ay - 1 * pt, ar * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5a623';
  ctx.beginPath();
  ctx.arc(ax, ay + ar * 0.72, ar * 0.48, Math.PI, Math.PI * 2);
  ctx.fill();

  // Frosted white bottom label gradient
  const scrim = ctx.createLinearGradient(x, y + h * 0.56, x, y + h);
  scrim.addColorStop(0, 'rgba(248, 249, 250, 0)');
  scrim.addColorStop(0.45, 'rgba(248, 249, 250, 0.86)');
  scrim.addColorStop(1, 'rgba(248, 249, 250, 0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y + h * 0.56, w, h * 0.44);

  const tx = isRtl ? x + w - 12 * pt : x + 12 * pt;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(60, 60, 67, 0.65)';
  ctx.font = `500 ${Math.round(9.5 * pt)}px -apple-system, sans-serif`;
  ctx.fillText(isRtl ? 'الآن' : 'Now', tx, y + h - 41 * pt);
  ctx.fillStyle = '#111114';
  ctx.font = `600 ${Math.round(11.5 * pt)}px -apple-system, sans-serif`;
  ctx.fillText('Channel St', tx, y + h - 29 * pt);
  ctx.fillStyle = 'rgba(60, 60, 67, 0.72)';
  ctx.font = `400 ${Math.round(10 * pt)}px -apple-system, sans-serif`;
  ctx.fillText('San Francisco, CA', tx, y + h - 16 * pt);

  ctx.restore();
}

/**
 * Draws the San Francisco 54° Weather square widget matching the official Apple Duo photo.
 */
function drawSanFranciscoWeatherWidget(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pt: number,
  isRtl: boolean
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24 * pt);
  const wg = ctx.createLinearGradient(x, y, x, y + h);
  wg.addColorStop(0, '#2a6bb8');
  wg.addColorStop(0.55, '#4688cd');
  wg.addColorStop(1, '#68a3d8');
  ctx.fillStyle = wg;
  ctx.fill();

  const tx = isRtl ? x + w - 14 * pt : x + 14 * pt;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(12.5 * pt)}px -apple-system, sans-serif`;
  ctx.fillText(isRtl ? 'سان فرانسيسكو' : 'San Francisco', tx, y + 13 * pt);
  ctx.font = `300 ${Math.round(38 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.fillText('54°', tx, y + 29 * pt);

  // Small sun + cloud glyph
  const icX = isRtl ? x + w - 22 * pt : x + 22 * pt;
  const icY = y + h - 48 * pt;
  ctx.fillStyle = '#ffd426';
  ctx.beginPath();
  ctx.arc(icX + 4 * pt, icY - 3 * pt, 4.5 * pt, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(icX - 2 * pt, icY + 1 * pt, 4.5 * pt, 0, Math.PI * 2);
  ctx.arc(icX + 3 * pt, icY, 5.2 * pt, 0, Math.PI * 2);
  ctx.arc(icX + 7.5 * pt, icY + 1.5 * pt, 3.8 * pt, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.font = `500 ${Math.round(10.5 * pt)}px -apple-system, sans-serif`;
  ctx.fillText(isRtl ? 'غائم جزئياً' : 'Partly Cloudy', tx, y + h - 34 * pt);
  ctx.font = `500 ${Math.round(10.5 * pt)}px -apple-system, sans-serif`;
  ctx.fillText(isRtl ? 'H:57° L:49°' : 'H:57° L:49°', tx, y + h - 20 * pt);
  ctx.restore();
}

/**
 * Draws the full-height editorial Photos Memory card ("On This Day / APRIL 1, 2025")
 * for the left half of iPhone Duo, strictly clear of the center fold hinge.
 */
function drawEditorialMemoryWidget(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pt: number,
  isRtl: boolean
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 18 * pt;
  ctx.shadowOffsetY = 6 * pt;
  drawRoundedRect(ctx, x, y, w, h, 30 * pt);
  ctx.fillStyle = '#4e5aa6';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 30 * pt);
  ctx.clip();

  // Studio cobalt-periwinkle portrait backdrop (matching official Apple Duo editorial photo!)
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, '#5a6cb8');
  bg.addColorStop(0.52, '#4a5aa4');
  bg.addColorStop(1, '#323c74');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Soft sunlit warm studio glow behind subject
  const glow = ctx.createRadialGradient(
    x + w * 0.56,
    y + h * 0.38,
    w * 0.05,
    x + w * 0.52,
    y + h * 0.42,
    w * 0.72
  );
  glow.addColorStop(0, 'rgba(246, 214, 186, 0.42)');
  glow.addColorStop(0.5, 'rgba(182, 146, 168, 0.16)');
  glow.addColorStop(1, 'rgba(50, 60, 116, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  // Sculpted warm editorial botanical & folded-pleat fabric illustration (artistic abstract tribute)
  ctx.save();
  // Warm terracotta / champagne editorial arch silhouette
  const figG = ctx.createLinearGradient(x + w * 0.25, y + h * 0.14, x + w * 0.85, y + h * 0.82);
  figG.addColorStop(0, '#c78c6d');
  figG.addColorStop(0.45, '#9b634d');
  figG.addColorStop(1, '#4c3228');
  ctx.fillStyle = figG;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.54, y + h * 0.40, w * 0.30, h * 0.26, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping cream pleated silk fan sweeping diagonally across lower half
  const silkG = ctx.createLinearGradient(x + w * 0.08, y + h * 0.52, x + w * 0.92, y + h * 0.92);
  silkG.addColorStop(0, '#f3ece4');
  silkG.addColorStop(0.48, '#ddd1c4');
  silkG.addColorStop(1, '#9c8c7e');
  ctx.fillStyle = silkG;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.06, y + h * 0.72);
  ctx.quadraticCurveTo(x + w * 0.46, y + h * 0.42, x + w * 1.06, y + h * 0.58);
  ctx.lineTo(x + w * 1.06, y + h * 1.04);
  ctx.lineTo(x - w * 0.06, y + h * 1.04);
  ctx.closePath();
  ctx.fill();

  // Delicate pleated ridges
  ctx.strokeStyle = 'rgba(72, 58, 52, 0.14)';
  ctx.lineWidth = 1.4 * pt;
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    ctx.beginPath();
    ctx.moveTo(x + w * (0.04 + t * 0.94), y + h * (0.64 - Math.sin(t * Math.PI) * 0.12));
    ctx.lineTo(x + w * (0.12 + t * 0.88), y + h);
    ctx.stroke();
  }

  // Rose-magenta floral accent bloom on the cream silk
  const fx = x + w * 0.68;
  const fy = y + h * 0.60;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - 0.3;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 62, 118, 0.86)' : 'rgba(238, 108, 152, 0.78)';
    ctx.beginPath();
    ctx.ellipse(fx + Math.cos(a) * 16 * pt, fy + Math.sin(a) * 14 * pt, 15 * pt, 9 * pt, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4e7c44';
  ctx.beginPath();
  ctx.ellipse(fx - 18 * pt, fy + 16 * pt, 14 * pt, 6 * pt, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft bottom dark readability gradient
  const scrim = ctx.createLinearGradient(x, y + h * 0.66, x, y + h);
  scrim.addColorStop(0, 'rgba(12, 14, 22, 0)');
  scrim.addColorStop(1, 'rgba(12, 14, 22, 0.68)');
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y + h * 0.66, w, h * 0.34);

  // "On This Day" + "APRIL 1, 2025" typography
  const pad = 20 * pt;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.textBaseline = 'bottom';
  const tx = isRtl ? x + w - pad : x + pad;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(18 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.fillText(isRtl ? 'في مثل هذا اليوم' : 'On This Day', tx, y + h - 32 * pt);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.80)';
  ctx.font = `600 ${Math.round(10 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
  ctx.fillText('APRIL 1, 2025', tx, y + h - 16 * pt);

  // Translucent Play Button circle (opposite corner)
  const pr = 16 * pt;
  const px = isRtl ? x + pad + pr : x + w - pad - pr;
  const py = y + h - pad - pr + 2 * pt;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.0 * pt;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px - 3.5 * pt, py - 5.5 * pt);
  ctx.lineTo(px + 6 * pt, py);
  ctx.lineTo(px - 3.5 * pt, py + 5.5 * pt);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function renderHomeScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: DeviceSpec,
  isCover: boolean,
  verticalBar: boolean,
  dir: LayoutDirection,
  barEdge: DuoBarEdge
) {
  const logicalShortPt = spec.isFoldable
    ? isCover
      ? spec.coverLogicalPtWidth ?? 466
      : Math.min(spec.logicalPtWidth, spec.logicalPtHeight)
    : Math.min(spec.logicalPtWidth, spec.logicalPtHeight);
  const pt = Math.min(w, h) / logicalShortPt;
  const isRtl = dir === 'rtl';

  drawWallpaper(ctx, w, h, spec);

  // iPhone Duo Wide Landscape / Book Home Screen (100% faithful to Apple iPhone Duo with strict center hinge clearance!)
  if (spec.isFoldable && !isCover && w > h * 1.1) {
    const barSide = resolveDuoVerticalBarSide(barEdge, dir);
    const barRailW = 86 * pt;
    const centerX = w / 2;
    // Sacred center fold clearance (±38 pt = 76 pt clear channel -> 100% clear of HIG .division band!)
    const hingeHalf = 38 * pt;

    const leftWingStart = barSide === 'left' ? barRailW + 14 * pt : 58 * pt;
    const leftWingEnd = centerX - hingeHalf;
    const rightWingStart = centerX + hingeHalf;
    const rightWingEnd = barSide === 'right' ? w - barRailW - 14 * pt : w - 58 * pt;

    // Assign editorial memory card to leading wing, Weather/Maps + 4x4 grid to trailing wing
    const memoryX = isRtl ? rightWingStart : leftWingStart;
    const memoryW = isRtl ? rightWingEnd - rightWingStart : leftWingEnd - leftWingStart;
    const appsX = isRtl ? leftWingStart : rightWingStart;
    const appsW = isRtl ? leftWingEnd - leftWingStart : rightWingEnd - rightWingStart;

    // 1. Editorial Photos Memory Card ("On This Day") on leading wing — zero hinge overlap!
    drawEditorialMemoryWidget(ctx, memoryX, 66 * pt, memoryW, h - 132 * pt, pt, isRtl);

    // 2. Weather + Find My Map Square Widgets on trailing wing — zero hinge overlap!
    const topY = 64 * pt;
    const wGap = 15 * pt;
    const sqW = (appsW - wGap) / 2;
    const sqH = Math.min(144 * pt, sqW * 0.98);

    const weatherX = isRtl ? appsX + sqW + wGap : appsX;
    const mapX = isRtl ? appsX : appsX + sqW + wGap;
    drawSanFranciscoWeatherWidget(ctx, weatherX, topY, sqW, sqH, pt, isRtl);
    drawSanFranciscoFindMyWidget(ctx, mapX, topY, sqW, sqH, pt, isRtl);

    // 3. Official Apple iPhone Duo 4×4 Clean App Icon Grid (no text labels beneath icons!)
    const cols = 4;
    const rows = 4;
    const iconSize = Math.min(62 * pt, (appsW - 16 * pt * (cols - 1)) / cols);
    const colSpan = (appsW - iconSize) / (cols - 1);
    const gridY = topY + sqH + 22 * pt;
    const rowGap = Math.min(17 * pt, (h - gridY - 62 * pt - rows * iconSize) / (rows - 1));
    const rowStep = iconSize + Math.max(10 * pt, rowGap);

    const duoIcons: Array<(a: number, b: number, s: number) => void> = [
      (a, b, s) => drawCalendarIcon(ctx, a, b, s),
      (a, b, s) => drawPhotosIcon(ctx, a, b, s),
      (a, b, s) => drawCameraIcon(ctx, a, b, s),
      (a, b, s) => drawMailIcon(ctx, a, b, s),

      (a, b, s) => drawNotesIcon(ctx, a, b, s),
      (a, b, s) => drawClockIcon(ctx, a, b, s),
      (a, b, s) => drawMapsIcon(ctx, a, b, s),
      (a, b, s) => drawAppleTvIcon(ctx, a, b, s),

      (a, b, s) => drawAppStoreIcon(ctx, a, b, s),
      (a, b, s) => drawGamesIcon(ctx, a, b, s),
      (a, b, s) => drawHealthIcon(ctx, a, b, s),
      (a, b, s) => drawWalletIcon(ctx, a, b, s),

      (a, b, s) => drawCompassIcon(ctx, a, b, s),
      (a, b, s) => drawSettingsIcon(ctx, a, b, s),
      (a, b, s) => drawWeatherIcon(ctx, a, b, s),
      (a, b, s) => drawStocksIcon(ctx, a, b, s),
    ];

    duoIcons.forEach((drawFn, i) => {
      const logicalCol = i % cols;
      const visualCol = isRtl ? cols - 1 - logicalCol : logicalCol;
      const row = Math.floor(i / cols);
      drawAppIcon(
        ctx,
        appsX + visualCol * colSpan,
        gridY + row * rowStep,
        iconSize,
        '',
        drawFn,
        '#ffffff',
        pt
      );
    });

    // Page indicator dots centered cleanly beneath the apps wing (never on the center hinge!)
    const dotsCx = appsX + appsW / 2;
    const dotsY = h - 42 * pt;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dotsCx - 5.5 * pt, dotsY, 3.0 * pt, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.44)';
    ctx.beginPath();
    ctx.arc(dotsCx + 5.5 * pt, dotsY, 3.0 * pt, 0, Math.PI * 2);
    ctx.fill();

    if (verticalBar) {
      drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide);
    }
    return;
  }

  // Standard Bar iPhone / Duo Cover / Duo Portrait Home Screen
  const barSide = resolveDuoVerticalBarSide(barEdge, dir);
  const pad = isCover ? 22 * pt : 26 * pt;
  const barReserve = verticalBar ? 92 * pt : 0;
  const leftStart = verticalBar && barSide === 'left' ? barReserve : pad;
  const rightEnd = verticalBar && barSide === 'right' ? w - barReserve : w - pad;
  const contentW = rightEnd - leftStart;

  const cols = isCover ? 4 : 4;
  const iconSize = Math.min(isCover ? 62 * pt : 62 * pt, (contentW - 18 * pt * (cols - 1)) / cols);
  const topY = isCover ? 52 * pt : 74 * pt;

  // Weather + Find My / Calendar top widgets
  const wGap = 15 * pt;
  const widgetW = (contentW - wGap) / 2;
  const widgetH = Math.min(widgetW * 0.96, 154 * pt);

  const weatherX = isRtl ? leftStart + widgetW + wGap : leftStart;
  const mapX = isRtl ? leftStart : leftStart + widgetW + wGap;

  drawSanFranciscoWeatherWidget(ctx, weatherX, topY, widgetW, widgetH, pt, isRtl);
  drawSanFranciscoFindMyWidget(ctx, mapX, topY, widgetW, widgetH, pt, isRtl);

  // App icons grid (clean Duo icon grid on cover, labeled on bar iPhones)
  const apps = [
    { name: isRtl ? 'التقويم' : 'Calendar', draw: (a: number, b: number, s: number) => drawCalendarIcon(ctx, a, b, s) },
    { name: isRtl ? 'الصور' : 'Photos', draw: (a: number, b: number, s: number) => drawPhotosIcon(ctx, a, b, s) },
    { name: isRtl ? 'الكاميرا' : 'Camera', draw: (a: number, b: number, s: number) => drawCameraIcon(ctx, a, b, s) },
    { name: isRtl ? 'البريد' : 'Mail', draw: (a: number, b: number, s: number) => drawMailIcon(ctx, a, b, s) },
    { name: isRtl ? 'الملاحظات' : 'Notes', draw: (a: number, b: number, s: number) => drawNotesIcon(ctx, a, b, s) },
    { name: isRtl ? 'الساعة' : 'Clock', draw: (a: number, b: number, s: number) => drawClockIcon(ctx, a, b, s) },
    { name: isRtl ? 'الخرائط' : 'Maps', draw: (a: number, b: number, s: number) => drawMapsIcon(ctx, a, b, s) },
    { name: 'TV', draw: (a: number, b: number, s: number) => drawAppleTvIcon(ctx, a, b, s) },
    { name: 'App Store', draw: (a: number, b: number, s: number) => drawAppStoreIcon(ctx, a, b, s) },
    { name: 'Games', draw: (a: number, b: number, s: number) => drawGamesIcon(ctx, a, b, s) },
    { name: isRtl ? 'صحتي' : 'Health', draw: (a: number, b: number, s: number) => drawHealthIcon(ctx, a, b, s) },
    { name: isRtl ? 'المحفظة' : 'Wallet', draw: (a: number, b: number, s: number) => drawWalletIcon(ctx, a, b, s) },
    { name: isRtl ? 'البوصلة' : 'Compass', draw: (a: number, b: number, s: number) => drawCompassIcon(ctx, a, b, s) },
    { name: isRtl ? 'الإعدادات' : 'Settings', draw: (a: number, b: number, s: number) => drawSettingsIcon(ctx, a, b, s) },
    { name: isRtl ? 'الطقس' : 'Weather', draw: (a: number, b: number, s: number) => drawWeatherIcon(ctx, a, b, s) },
    { name: isRtl ? 'الأسهم' : 'Stocks', draw: (a: number, b: number, s: number) => drawStocksIcon(ctx, a, b, s) },
  ];

  const startY = topY + widgetH + (isCover ? 24 * pt : 26 * pt);
  const rowStep = isCover ? iconSize + 20 * pt : iconSize + 34 * pt;
  const colStep = (contentW - iconSize) / Math.max(1, cols - 1);

  apps.slice(0, isCover ? 16 : 8).forEach((app, idx) => {
    const logicalCol = idx % cols;
    const visualCol = isRtl ? cols - 1 - logicalCol : logicalCol;
    const row = Math.floor(idx / cols);
    const ix = leftStart + visualCol * colStep;
    const iy = startY + row * rowStep;
    drawAppIcon(ctx, ix, iy, iconSize, isCover ? '' : app.name, app.draw, 'rgba(255,255,255,0.95)', pt);
  });

  if (verticalBar) {
    // Clean page indicator dots centered under the cover icon grid
    const dotsCx = leftStart + contentW / 2;
    const dotsY = h - 38 * pt;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dotsCx - 5.5 * pt, dotsY, 3.0 * pt, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.44)';
    ctx.beginPath();
    ctx.arc(dotsCx + 5.5 * pt, dotsY, 3.0 * pt, 0, Math.PI * 2);
    ctx.fill();

    drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide);
  } else {
    // Classic bottom Liquid Glass Dock
    const dockH = iconSize + 24 * pt;
    const dockW = w - pad * 1.3;
    const dockX = (w - dockW) / 2;
    const dockY = h - dockH - 26 * pt;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    drawRoundedRect(ctx, dockX, dockY, dockW, dockH, 30 * pt);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.1 * pt;
    ctx.stroke();
    ctx.restore();

    const dockApps = [
      (a: number, b: number, s: number) => drawPhoneIcon(ctx, a, b, s),
      (a: number, b: number, s: number) => drawSafariIcon(ctx, a, b, s),
      (a: number, b: number, s: number) => drawMessagesIcon(ctx, a, b, s),
      (a: number, b: number, s: number) => drawMusicIcon(ctx, a, b, s),
    ];
    dockApps.forEach((drawFn, i) => {
      const vi = isRtl ? 3 - i : i;
      const dx = dockX + 16 * pt + vi * ((dockW - 32 * pt - iconSize) / 3);
      drawAppIcon(ctx, dx, dockY + 12 * pt, iconSize, '', drawFn, '#fff', pt);
    });
  }
}

/**
 * Apple HIG LTR / RTL compliant Settings screen (sidebar & disclosure chevrons mirror cleanly!).
 */
function renderSettingsScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: DeviceSpec,
  isCover: boolean,
  verticalBar: boolean,
  dir: LayoutDirection,
  barEdge: DuoBarEdge
) {
  const logicalShortPt = spec.isFoldable
    ? isCover
      ? spec.coverLogicalPtWidth ?? 466
      : Math.min(spec.logicalPtWidth, spec.logicalPtHeight)
    : Math.min(spec.logicalPtWidth, spec.logicalPtHeight);
  const pt = Math.min(w, h) / logicalShortPt;
  const isRtl = dir === 'rtl';

  ctx.fillStyle = '#f2f2f7';
  ctx.fillRect(0, 0, w, h);

  const items = isRtl
    ? [
        { label: 'عام', color: '#8e8e93', active: false },
        { label: 'شاشة العرض والإضاءة', color: '#007aff', active: true },
        { label: 'الجزيرة التفاعلية', color: '#111827', active: false },
        { label: 'أوضاع iPhone Duo', color: '#5856d6', active: false },
        { label: 'الأصوات والحس اللمسي', color: '#ff2d55', active: false },
      ]
    : [
        { label: 'General', color: '#8e8e93', active: false },
        { label: 'Display & Brightness', color: '#007aff', active: true },
        { label: 'Dynamic Island', color: '#111827', active: false },
        { label: 'iPhone Duo Poses', color: '#5856d6', active: false },
        { label: 'Sounds & Haptics', color: '#ff2d55', active: false },
      ];

  const isSplit = spec.isFoldable && !isCover && w > h;
  const barSide = resolveDuoVerticalBarSide(barEdge, dir);
  const pad = 22 * pt;

  if (isSplit) {
    const centerX = w / 2;
    const hingeHalf = 36 * pt;
    const sidebarStart = isRtl ? centerX + hingeHalf : barSide === 'left' ? 88 * pt : pad;
    const sidebarEnd = isRtl ? (barSide === 'right' ? w - 88 * pt : w - pad) : centerX - hingeHalf;
    const sidebarW = sidebarEnd - sidebarStart;

    const detailStart = isRtl ? (barSide === 'left' ? 88 * pt : pad) : centerX + hingeHalf;
    const detailEnd = isRtl ? centerX - hingeHalf : barSide === 'right' ? w - 88 * pt : w - pad;
    const dw = detailEnd - detailStart;

    ctx.fillStyle = '#ebebf0';
    ctx.fillRect(isRtl ? centerX : 0, 0, centerX, h);

    ctx.fillStyle = '#111114';
    ctx.font = `700 ${Math.round(28 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isRtl ? 'الإعدادات' : 'Settings', isRtl ? sidebarEnd : sidebarStart, 42 * pt);

    const rowH = 44 * pt;
    const startY = 96 * pt;
    items.forEach((it, i) => {
      const ry = startY + i * (rowH + 4 * pt);
      if (it.active) {
        ctx.fillStyle = '#007aff';
        drawRoundedRect(ctx, sidebarStart - 6 * pt, ry, sidebarW + 12 * pt, rowH, 12 * pt);
        ctx.fill();
      }
      const iconX = isRtl ? sidebarEnd - 26 * pt : sidebarStart;
      ctx.fillStyle = it.active ? 'rgba(255,255,255,0.25)' : it.color;
      drawRoundedRect(ctx, iconX, ry + 9 * pt, 26 * pt, 26 * pt, 7 * pt);
      ctx.fill();

      ctx.fillStyle = it.active ? '#ffffff' : '#111114';
      ctx.font = `500 ${Math.round(15 * pt)}px -apple-system, sans-serif`;
      ctx.textBaseline = 'middle';
      const tx = isRtl ? iconX - 11 * pt : iconX + 36 * pt;
      ctx.fillText(it.label, tx, ry + rowH / 2);
    });

    // Detail pane strictly clear of the center fold hinge
    ctx.fillStyle = '#111114';
    ctx.font = `700 ${Math.round(24 * pt)}px -apple-system, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillText(
      isRtl ? 'شاشة العرض والإضاءة' : 'Display & Brightness',
      isRtl ? detailEnd : detailStart,
      44 * pt
    );

    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, detailStart, 96 * pt, dw, 140 * pt, 18 * pt);
    ctx.fill();
    ctx.fillStyle = '#111114';
    ctx.font = `600 ${Math.round(15 * pt)}px -apple-system, sans-serif`;
    ctx.fillText(
      isRtl ? 'السطوع التلقائي · ProMotion 120Hz' : 'True Tone · ProMotion 120Hz',
      isRtl ? detailEnd - 18 * pt : detailStart + 18 * pt,
      118 * pt
    );

    // Brightness slider fills from leading -> trailing (mirrors in RTL per Apple HIG!)
    const slY = 172 * pt;
    const slW = dw - 36 * pt;
    ctx.fillStyle = '#e5e5ea';
    drawRoundedRect(ctx, detailStart + 18 * pt, slY, slW, 6 * pt, 3 * pt);
    ctx.fill();
    ctx.fillStyle = '#007aff';
    const fillW = slW * 0.74;
    drawRoundedRect(ctx, isRtl ? detailStart + 18 * pt + (slW - fillW) : detailStart + 18 * pt, slY, fillW, 6 * pt, 3 * pt);
    ctx.fill();

    if (verticalBar) drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide, true);
    return;
  }

  // Single-column Settings (Bar iPhone / Duo Cover / Duo Portrait)
  const leftStart = verticalBar && barSide === 'left' ? 76 * pt : pad;
  const rightEnd = verticalBar && barSide === 'right' ? w - 76 * pt : w - pad;
  const cw = rightEnd - leftStart;

  ctx.fillStyle = '#111114';
  ctx.font = `700 ${Math.round(32 * pt)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(isRtl ? 'الإعدادات' : 'Settings', isRtl ? rightEnd : leftStart, 72 * pt);

  const listY = 126 * pt;
  const rowH = 50 * pt;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, leftStart, listY, cw, rowH * items.length, 16 * pt);
  ctx.fill();

  items.forEach((it, i) => {
    const ry = listY + i * rowH;
    if (i > 0) {
      ctx.strokeStyle = '#e5e5ea';
      ctx.lineWidth = 1 * pt;
      ctx.beginPath();
      ctx.moveTo(isRtl ? leftStart + 14 * pt : leftStart + 52 * pt, ry);
      ctx.lineTo(isRtl ? rightEnd - 52 * pt : rightEnd - 14 * pt, ry);
      ctx.stroke();
    }
    const badgeSz = 28 * pt;
    const bx = isRtl ? rightEnd - 14 * pt - badgeSz : leftStart + 14 * pt;
    ctx.fillStyle = it.color;
    drawRoundedRect(ctx, bx, ry + (rowH - badgeSz) / 2, badgeSz, badgeSz, 7 * pt);
    ctx.fill();

    ctx.fillStyle = '#111114';
    ctx.font = `400 ${Math.round(16 * pt)}px -apple-system, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillText(it.label, isRtl ? bx - 12 * pt : bx + badgeSz + 12 * pt, ry + rowH / 2);

    // Directional disclosure chevron — mirrors in RTL per Apple HIG!
    const chevX = isRtl ? leftStart + 16 * pt : rightEnd - 16 * pt;
    ctx.strokeStyle = '#c7c7cc';
    ctx.lineWidth = 1.8 * pt;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (isRtl) {
      ctx.moveTo(chevX + 4 * pt, ry + rowH / 2 - 5 * pt);
      ctx.lineTo(chevX - 1 * pt, ry + rowH / 2);
      ctx.lineTo(chevX + 4 * pt, ry + rowH / 2 + 5 * pt);
    } else {
      ctx.moveTo(chevX - 4 * pt, ry + rowH / 2 - 5 * pt);
      ctx.lineTo(chevX + 1 * pt, ry + rowH / 2);
      ctx.lineTo(chevX - 4 * pt, ry + rowH / 2 + 5 * pt);
    }
    ctx.stroke();
  });

  if (verticalBar) drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide, true);
}

function renderShowcaseScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: DeviceSpec
) {
  const s = Math.min(w, h) / 800;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#07090e');
  g.addColorStop(0.5, '#121624');
  g.addColorStop(1, '#070709');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const orb = ctx.createRadialGradient(w * 0.5, h * 0.44, 12 * s, w * 0.5, h * 0.44, Math.min(w, h) * 0.42);
  orb.addColorStop(0, 'rgba(255,244,228,0.95)');
  orb.addColorStop(0.30, 'rgba(180,205,255,0.42)');
  orb.addColorStop(0.68, 'rgba(80,115,210,0.12)');
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(68 * s)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
  ctx.fillText(spec.name, w / 2, h * 0.72);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = `400 ${Math.round(24 * s)}px -apple-system, sans-serif`;
  ctx.fillText(spec.osLabel, w / 2, h * 0.79);
}

function renderAnalyticsScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: DeviceSpec,
  verticalBar: boolean,
  dir: LayoutDirection,
  barEdge: DuoBarEdge
) {
  const logicalShortPt = spec.isFoldable
    ? Math.min(spec.logicalPtWidth, spec.logicalPtHeight)
    : Math.min(spec.logicalPtWidth, spec.logicalPtHeight);
  const pt = Math.min(w, h) / logicalShortPt;
  const isRtl = dir === 'rtl';
  const barSide = resolveDuoVerticalBarSide(barEdge, dir);

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, w, h);

  const pad = 28 * pt;
  const barReserve = verticalBar ? 88 * pt : pad;
  const leftStart = verticalBar && barSide === 'left' ? barReserve : pad;
  const rightEnd = verticalBar && barSide === 'right' ? w - barReserve : w - pad;

  const isWideSplit = spec.isFoldable && w > h * 1.1;
  if (isWideSplit) {
    const centerX = w / 2;
    const hingeHalf = 38 * pt;
    const leftW = centerX - hingeHalf - leftStart;
    const rightX = centerX + hingeHalf;
    const rightW = rightEnd - rightX;

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(28 * pt)}px -apple-system, sans-serif`;
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillText(isRtl ? 'نظرة عامة' : 'Overview', isRtl ? centerX - hingeHalf : leftStart, 72 * pt);

    const cy = 104 * pt;
    const ch = h - 168 * pt;
    ctx.fillStyle = '#141721';
    drawRoundedRect(ctx, leftStart, cy, leftW, ch, 24 * pt);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(44 * pt)}px -apple-system, sans-serif`;
    ctx.fillText('99.4%', isRtl ? centerX - hingeHalf - 22 * pt : leftStart + 22 * pt, cy + 64 * pt);

    const gx = leftStart + 22 * pt;
    const gw = leftW - 44 * pt;
    const gy = cy + ch - 34 * pt;
    const pts = [0.42, 0.56, 0.48, 0.72, 0.65, 0.84, 0.78, 0.94];
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = gx + (i / (pts.length - 1)) * gw;
      const py = gy - p * (ch * 0.45);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = '#0a84ff';
    ctx.lineWidth = 3.2 * pt;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Right-wing KPI cards strictly clear of center hinge
    const cardH = (ch - 18 * pt) / 2;
    const metrics = [
      { label: 'Frame Rate', value: '120 Hz', color: '#30d158' },
      { label: 'Latency', value: '4.2 ms', color: '#38bdf8' },
    ];
    metrics.forEach((m, idx) => {
      const my = cy + idx * (cardH + 18 * pt);
      ctx.fillStyle = '#141721';
      drawRoundedRect(ctx, rightX, my, rightW, cardH, 24 * pt);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = `500 ${Math.round(13 * pt)}px -apple-system, sans-serif`;
      ctx.fillText(m.label, isRtl ? rightEnd - 22 * pt : rightX + 22 * pt, my + 40 * pt);
      ctx.fillStyle = m.color;
      ctx.font = `700 ${Math.round(36 * pt)}px -apple-system, sans-serif`;
      ctx.fillText(m.value, isRtl ? rightEnd - 22 * pt : rightX + 22 * pt, my + 94 * pt);
    });

    if (verticalBar) drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide);
    return;
  }

  const cw = rightEnd - leftStart;

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(28 * pt)}px -apple-system, sans-serif`;
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillText(isRtl ? 'نظرة عامة' : 'Overview', isRtl ? rightEnd : leftStart, 88 * pt);

  const cy = 122 * pt;
  const ch = h * 0.36;
  ctx.fillStyle = '#141721';
  drawRoundedRect(ctx, leftStart, cy, cw, ch, 22 * pt);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(42 * pt)}px -apple-system, sans-serif`;
  ctx.fillText('99.4%', isRtl ? rightEnd - 20 * pt : leftStart + 20 * pt, cy + 62 * pt);

  // Trend chart (chronological time progresses left-to-right per Apple HIG)
  const gx = leftStart + 20 * pt;
  const gw = cw - 40 * pt;
  const gy = cy + ch - 26 * pt;
  const pts = [0.42, 0.56, 0.48, 0.72, 0.65, 0.84, 0.78, 0.94];
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = gx + (i / (pts.length - 1)) * gw;
    const py = gy - p * (ch * 0.42);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#0a84ff';
  ctx.lineWidth = 3.2 * pt;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (verticalBar) drawDuoLiquidGlassEdgeDock(ctx, w, h, pt, barSide, true);
}

export function renderSampleScreenCanvas(
  id: SampleScreenId,
  spec: DeviceSpec,
  options?: {
    isCover?: boolean;
    pose?: DuoPose;
    layoutDirection?: LayoutDirection;
    duoBarEdge?: DuoBarEdge;
  }
): HTMLCanvasElement {
  const isCover = options?.isCover ?? false;
  const pose = options?.pose ?? 'book';
  const dir: LayoutDirection = options?.layoutDirection ?? 'ltr';
  const barEdge: DuoBarEdge = options?.duoBarEdge ?? 'trailing';

  const pxW = isCover && spec.coverScreenPxWidth ? spec.coverScreenPxWidth : spec.screenPxWidth;
  const pxH = isCover && spec.coverScreenPxHeight ? spec.coverScreenPxHeight : spec.screenPxHeight;

  const scale = Math.min(1, 2200 / Math.max(pxW, pxH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(512, Math.round(pxW * scale));
  canvas.height = Math.max(512, Math.round(pxH * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isDuoRotatedPortrait =
    spec.isFoldable && !isCover && (pose === 'flat-portrait' || pose === 'tabletop');
  const isDuoTentCover = spec.isFoldable && isCover && pose === 'tent';

  ctx.save();
  let drawW = canvas.width;
  let drawH = canvas.height;

  if (isDuoRotatedPortrait) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(pose === 'flat-portrait' ? -Math.PI / 2 : Math.PI / 2);
    ctx.translate(-canvas.height / 2, -canvas.width / 2);
    drawW = canvas.height;
    drawH = canvas.width;
  } else if (isDuoTentCover) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.translate(-canvas.height / 2, -canvas.width / 2);
    drawW = canvas.height;
    drawH = canvas.width;
  }

  const verticalBar =
    spec.isFoldable && (isCover || pose === 'flat-landscape' || pose === 'book');

  switch (id) {
    case 'home':
      renderHomeScreen(ctx, drawW, drawH, spec, isCover, verticalBar, dir, barEdge);
      break;
    case 'settings':
      renderSettingsScreen(ctx, drawW, drawH, spec, isCover, verticalBar, dir, barEdge);
      break;
    case 'analytics':
      renderAnalyticsScreen(ctx, drawW, drawH, spec, verticalBar, dir, barEdge);
      break;
    case 'showcase':
    default:
      renderShowcaseScreen(ctx, drawW, drawH, spec);
      break;
  }

  ctx.restore();
  return canvas;
}
