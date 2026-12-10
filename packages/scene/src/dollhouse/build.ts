// Turns a household's site plan into a plain description of a cut-away 3D "dollhouse": a slab per
// place stacked by nesting, low walls for buildings and rooms, trees, ponds and beds, pins for things
// and lamp spots for night. No Three.js here, so it's cheap to test; dollhouse.tsx draws the result.

import { insideOutline, isShape, shapeOutline, type Point, type Shape } from "./outline";

export interface PlanRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One place on the plan. The web app's PlacedPlace already has this shape. */
export interface ScenePlace {
  id: string;
  parentId: string | null;
  name: string;
  kind: string;
  shape: string;
  rect: PlanRect;
  depth: number;
}

/** A thing, pinned when planX/planY are set. */
export interface SceneThing {
  id: string;
  name: string;
  locationId: string | null;
  planX: number | null;
  planY: number | null;
}

export interface Walls {
  height: number;
  thickness: number;
}

export interface Part {
  id: string;
  name: string;
  kind: string;
  shape: Shape;
  depth: number;
  /** Plan-space outline, in world units relative to the part's centre (x right, z towards the viewer). */
  outline: Point[];
  /** World centre on the ground plane. */
  x: number;
  z: number;
  w: number;
  d: number;
  /** Bottom of the slab and the surface things stand on. */
  base: number;
  top: number;
  walls: Walls | null;
  /** 0–2, picks one of a few floor tones so neighbouring rooms differ. */
  tone: number;
}

export interface Pin {
  id: string;
  name: string;
  placeId: string | null;
  x: number;
  y: number;
  z: number;
}

export interface LampSpot {
  placeId: string;
  x: number;
  y: number;
  z: number;
}

export interface Dollhouse {
  parts: Part[];
  pins: Pin[];
  lamps: LampSpot[];
  /** Radius of a circle around the origin that holds everything, for framing the camera. */
  radius: number;
}

/** World units per plan unit: the 1200×760 plot becomes 24 × 15.2. */
export const SCALE = 0.02;

interface KindSpec {
  thickness: number;
  walls: Walls | null;
  lamp: boolean;
}

const KINDS: Record<string, KindSpec> = {
  house: { thickness: 0.12, walls: { height: 0.9, thickness: 0.12 }, lamp: false },
  room: { thickness: 0.03, walls: { height: 0.7, thickness: 0.06 }, lamp: true },
  garage: { thickness: 0.08, walls: { height: 0.85, thickness: 0.1 }, lamp: true },
  shed: { thickness: 0.08, walls: { height: 0.85, thickness: 0.1 }, lamp: true },
  garden: { thickness: 0.06, walls: null, lamp: false },
  bed: { thickness: 0.18, walls: null, lamp: false },
  pond: { thickness: 0.02, walls: null, lamp: false },
  tree: { thickness: 0, walls: null, lamp: false },
  drive: { thickness: 0.04, walls: null, lamp: false },
  area: { thickness: 0.04, walls: null, lamp: false },
};

const spec = (kind: string) => KINDS[kind] ?? KINDS.area!;

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function buildDollhouse(places: ScenePlace[], things: SceneThing[]): Dollhouse {
  if (places.length === 0) return { parts: [], pins: [], lamps: [], radius: 6 };

  // Centre the drawing on the origin.
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of places) {
    x0 = Math.min(x0, p.rect.x);
    y0 = Math.min(y0, p.rect.y);
    x1 = Math.max(x1, p.rect.x + p.rect.w);
    y1 = Math.max(y1, p.rect.y + p.rect.h);
  }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const toX = (px: number) => (px - cx) * SCALE;
  const toZ = (py: number) => (py - cy) * SCALE;

  // Parents first, so every child can sit on its parent's surface.
  const ordered = [...places].sort((a, b) => a.depth - b.depth);
  const byId = new Map<string, Part>();
  const parts: Part[] = [];
  for (const p of ordered) {
    const s = spec(p.kind);
    const parent = p.parentId ? byId.get(p.parentId) : undefined;
    const base = parent ? parent.top : 0;
    const w = p.rect.w * SCALE;
    const d = p.rect.h * SCALE;
    const shape: Shape = isShape(p.shape) ? p.shape : "rect";
    const part: Part = {
      id: p.id,
      name: p.name,
      kind: p.kind,
      shape,
      depth: p.depth,
      outline: shapeOutline(shape, w, d).map(([x, y]) => [x - w / 2, y - d / 2] as Point),
      x: toX(p.rect.x + p.rect.w / 2),
      z: toZ(p.rect.y + p.rect.h / 2),
      w,
      d,
      base,
      top: base + s.thickness,
      // Walls never taller than the part is wide, so a tiny room doesn't become a chimney.
      walls: s.walls ? { ...s.walls, height: Math.min(s.walls.height, Math.max(0.25, Math.min(w, d) * 0.6)) } : null,
      tone: hash(p.id) % 3,
    };
    byId.set(p.id, part);
    parts.push(part);
  }

  // A pin stands on the deepest place under it; failing that, on its own place's surface.
  const pins: Pin[] = [];
  for (const t of things) {
    if (t.planX == null || t.planY == null) continue;
    let host: Part | undefined;
    for (const part of parts) {
      const lx = toX(t.planX) - part.x;
      const lz = toZ(t.planY) - part.z;
      if (Math.abs(lx) > part.w / 2 || Math.abs(lz) > part.d / 2 || !insideOutline(part.outline, lx, lz)) continue;
      if (!host || part.depth > host.depth || (part.depth === host.depth && part.w * part.d < host.w * host.d))
        host = part;
    }
    host ??= t.locationId ? byId.get(t.locationId) : undefined;
    pins.push({
      id: t.id,
      name: t.name,
      placeId: host?.id ?? null,
      x: toX(t.planX),
      y: host ? (host.kind === "tree" ? host.base : host.top) : 0,
      z: toZ(t.planY),
    });
  }

  const lamps: LampSpot[] = parts
    .filter((p) => spec(p.kind).lamp)
    .map((p) => ({ placeId: p.id, x: p.x, y: p.top + (p.walls?.height ?? 0.7) * 0.9, z: p.z }));

  const radius = Math.max(4, Math.hypot((x1 - x0) * SCALE, (y1 - y0) * SCALE) / 2);
  return { parts, pins, lamps, radius };
}
