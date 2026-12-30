/**
 * Computes an exact CSS `matrix3d(...)` projective homography mapping a source rectangle
 * (0,0)-(width,0)-(width,height)-(0,height) onto 4 arbitrary destination screen points (x,y).
 * This allows a real interactive <iframe> to stay pixel-locked inside a tilted 3D phone screen.
 */
export interface Point2D {
  x: number;
  y: number;
}

function solveLinearSystem8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        maxRow = r;
      }
    }
    if (maxVal < 1e-10) return null;
    if (maxRow !== col) {
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
    }

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= pivot;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

export function computeMatrix3dFromQuad(
  w: number,
  h: number,
  tl: Point2D,
  tr: Point2D,
  br: Point2D,
  bl: Point2D
): string | null {
  const src: Point2D[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const dst: Point2D[] = [tl, tr, br, bl];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const x = solveLinearSystem8(A, b);
  if (!x) return null;

  const [h11, h12, h13, h21, h22, h23, h31, h32] = x;

  // CSS matrix3d is column-major 4x4
  const m = [
    h11, h21, 0, h31,
    h12, h22, 0, h32,
    0,   0,   1, 0,
    h13, h23, 0, 1,
  ];

  if (m.some((v) => !Number.isFinite(v))) return null;
  return `matrix3d(${m.map((v) => v.toFixed(6)).join(',')})`;
}
