// Outlines for the plan's six place shapes, as point lists in a w×h box (origin top-left, y down —
// the plan's own axes). They follow apps/web/lib/plan-layout.ts's `shapePath` corner for corner, so a
// place reads as the same shape in 2D and 3D. Rounded corners are sampled into short arcs.

export type Point = [number, number];

export const SHAPES = ["rect", "oval", "pill", "lshape", "triangle", "hexagon"] as const;
export type Shape = (typeof SHAPES)[number];

export function isShape(value: string): value is Shape {
  return (SHAPES as readonly string[]).includes(value);
}

/** Corners of a polygon, each rounded by up to `r` (never more than half the shorter adjoining edge). */
function rounded(points: Point[], r: number, steps = 4): Point[] {
  if (r <= 0) return points;
  const out: Point[] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [px, py] = points[i]!;
    const [ax, ay] = points[(i - 1 + n) % n]!;
    const [bx, by] = points[(i + 1) % n]!;
    const la = Math.hypot(ax - px, ay - py);
    const lb = Math.hypot(bx - px, by - py);
    const t = Math.min(r, la / 2, lb / 2);
    const s: Point = [px + ((ax - px) / la) * t, py + ((ay - py) / la) * t];
    const e: Point = [px + ((bx - px) / lb) * t, py + ((by - py) / lb) * t];
    // Quadratic curve s → (corner) → e, as in the 2D path.
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const v = 1 - u;
      out.push([v * v * s[0] + 2 * v * u * px + u * u * e[0], v * v * s[1] + 2 * v * u * py + u * u * e[1]]);
    }
  }
  return out;
}

export function shapeOutline(shape: Shape, w: number, h: number, r = Math.min(w, h) * 0.06): Point[] {
  switch (shape) {
    case "oval": {
      const n = 48;
      return Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return [w / 2 + (Math.cos(a) * w) / 2, h / 2 + (Math.sin(a) * h) / 2] as Point;
      });
    }
    case "pill":
      return rounded(
        [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ],
        Math.min(w, h) / 2,
        10,
      );
    case "lshape":
      return rounded(
        [
          [0, 0],
          [w * 0.5, 0],
          [w * 0.5, h * 0.5],
          [w, h * 0.5],
          [w, h],
          [0, h],
        ],
        r,
      );
    case "triangle":
      return rounded(
        [
          [w / 2, 0],
          [w, h],
          [0, h],
        ],
        r,
      );
    case "hexagon":
      return rounded(
        [
          [w * 0.25, 0],
          [w * 0.75, 0],
          [w, h / 2],
          [w * 0.75, h],
          [w * 0.25, h],
          [0, h / 2],
        ],
        r,
      );
    default:
      return rounded(
        [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ],
        r,
      );
  }
}

/** Point-in-polygon (even–odd), for placing pins inside non-rectangular places. */
export function insideOutline(points: Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!;
    const [xj, yj] = points[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
