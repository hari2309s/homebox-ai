import { describe, expect, it } from "vitest";

import { buildDollhouse, SCALE, STOREY, type ScenePlace } from "./build";
import { insideOutline, SHAPES, shapeOutline } from "./outline";

const place = (id: string, rect: ScenePlace["rect"], extra: Partial<ScenePlace> = {}): ScenePlace => ({
  id,
  parentId: null,
  name: id,
  kind: "area",
  shape: "rect",
  rect,
  depth: 0,
  ...extra,
});

const house = place("house", { x: 100, y: 100, w: 400, h: 300 }, { kind: "house" });
const kitchen = place("kitchen", { x: 120, y: 130, w: 150, h: 120 }, { kind: "room", parentId: "house", depth: 1 });
const garden = place("garden", { x: 600, y: 100, w: 300, h: 300 }, { kind: "garden" });
const bed = place("bed", { x: 650, y: 150, w: 100, h: 60 }, { kind: "bed", parentId: "garden", depth: 1 });

describe("buildDollhouse", () => {
  it("returns an empty scene for an empty plan", () => {
    const d = buildDollhouse([], []);
    expect(d.parts).toEqual([]);
    expect(d.pins).toEqual([]);
    expect(d.radius).toBeGreaterThan(0);
  });

  it("scales plan units and centres the drawing on the origin", () => {
    const d = buildDollhouse([house, garden], []);
    const h = d.parts.find((p) => p.id === "house")!;
    const g = d.parts.find((p) => p.id === "garden")!;
    expect(h.w).toBeCloseTo(400 * SCALE);
    expect(h.d).toBeCloseTo(300 * SCALE);
    // Bounds are x 100…900, y 100…400 → centre (500, 250).
    expect(h.x).toBeCloseTo((300 - 500) * SCALE);
    expect(g.x).toBeCloseTo((750 - 500) * SCALE);
    expect(h.z).toBeCloseTo(0);
  });

  it("stacks children on their parent's surface", () => {
    const d = buildDollhouse([kitchen, house, bed, garden], []);
    const byId = new Map(d.parts.map((p) => [p.id, p]));
    expect(byId.get("kitchen")!.base).toBeCloseTo(byId.get("house")!.top);
    expect(byId.get("bed")!.base).toBeCloseTo(byId.get("garden")!.top);
    expect(byId.get("kitchen")!.top).toBeGreaterThan(byId.get("house")!.top);
  });

  it("gives buildings and rooms walls, gardens none, and rooms a lamp", () => {
    const d = buildDollhouse([house, kitchen, garden], []);
    const byId = new Map(d.parts.map((p) => [p.id, p]));
    expect(byId.get("house")!.walls).not.toBeNull();
    expect(byId.get("kitchen")!.walls).not.toBeNull();
    expect(byId.get("garden")!.walls).toBeNull();
    expect(d.lamps.map((l) => l.placeId)).toEqual(["kitchen"]);
  });

  it("stands a pin on the innermost place under it", () => {
    const things = [
      { id: "kettle", name: "Kettle", locationId: "house", planX: 150, planY: 150 },
      { id: "sofa", name: "Sofa", locationId: "house", planX: 400, planY: 350 },
      { id: "loose", name: "Loose", locationId: null, planX: null, planY: null },
    ];
    const d = buildDollhouse([house, kitchen], things);
    expect(d.pins).toHaveLength(2);
    const kettle = d.pins.find((p) => p.id === "kettle")!;
    const sofa = d.pins.find((p) => p.id === "sofa")!;
    const byId = new Map(d.parts.map((p) => [p.id, p]));
    expect(kettle.placeId).toBe("kitchen");
    expect(kettle.y).toBeCloseTo(byId.get("kitchen")!.top);
    expect(sofa.placeId).toBe("house");
    expect(sofa.y).toBeCloseTo(byId.get("house")!.top);
  });

  it("keeps tiny rooms' walls lower than they are wide", () => {
    const closet = place("closet", { x: 120, y: 300, w: 20, h: 20 }, { kind: "room", parentId: "house", depth: 1 });
    const d = buildDollhouse([house, closet], []);
    const c = d.parts.find((p) => p.id === "closet")!;
    expect(c.walls!.height).toBeLessThanOrEqual(Math.max(0.25, c.w * 0.6) + 1e-9);
  });
});

describe("floors", () => {
  const upstairs = place("study", { x: 300, y: 130, w: 150, h: 120 }, { kind: "room", parentId: "house", depth: 1, floor: 1 });
  const desk = place("desk", { x: 320, y: 150, w: 40, h: 30 }, { kind: "area", parentId: "study", depth: 2, floor: 1 });
  const cellar = place("cellar", { x: 120, y: 300, w: 100, h: 80 }, { kind: "room", parentId: "house", depth: 2, floor: -1 });
  const plan = [house, { ...kitchen, floor: 0 }, upstairs, desk, cellar];

  it("raises upper floors a storey up and sinks basements a storey down", () => {
    const d = buildDollhouse(plan, []);
    const byId = new Map(d.parts.map((p) => [p.id, p]));
    const h = byId.get("house")!;
    expect(byId.get("study")!.base).toBeCloseTo(h.top + STOREY);
    expect(byId.get("desk")!.base).toBeCloseTo(byId.get("study")!.top);
    expect(byId.get("cellar")!.base).toBeCloseTo(h.top - STOREY);
    expect(d.floors).toEqual([-1, 0, 1]);
  });

  it("grows the building's walls to the highest floor shown", () => {
    const all = buildDollhouse(plan, []).parts.find((p) => p.id === "house")!;
    const ground = buildDollhouse(plan, [], { floor: 0 }).parts.find((p) => p.id === "house")!;
    expect(all.walls!.height).toBeGreaterThan(ground.walls!.height + STOREY * 0.9);
  });

  it("stands a pin on its own place's floor where storeys overlap", () => {
    const things = [{ id: "pc", name: "PC", locationId: "study", planX: 330, planY: 200 }];
    const kitchenBelow = { ...kitchen, rect: { x: 300, y: 130, w: 150, h: 120 }, floor: 0 };
    const d = buildDollhouse([house, kitchenBelow, upstairs], things);
    expect(d.pins[0]!.placeId).toBe("study");
  });

  it("lifts off everything above the chosen floor, pins included", () => {
    const things = [{ id: "lamp", name: "Lamp", locationId: "study", planX: 330, planY: 200 }];
    const d = buildDollhouse(plan, things, { floor: 0 });
    expect(d.parts.map((p) => p.id)).not.toContain("study");
    expect(d.parts.map((p) => p.id)).not.toContain("desk");
    expect(d.pins).toHaveLength(0);
    expect(buildDollhouse(plan, things).pins[0]!.placeId).toBe("study");
  });
});

describe("shapeOutline", () => {
  it.each(SHAPES)("%s stays inside its box and contains the box centre", (shape) => {
    const pts = shapeOutline(shape, 4, 3);
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(-1e-9);
      expect(x).toBeLessThanOrEqual(4 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
      expect(y).toBeLessThanOrEqual(3 + 1e-9);
    }
    // The L-shape's notch is top-right, so test a point in its solid lower half.
    expect(insideOutline(pts, shape === "lshape" ? 1 : 2, shape === "triangle" || shape === "lshape" ? 2.5 : 1.5)).toBe(
      true,
    );
  });

  it("an L-shape leaves its top-right quarter empty", () => {
    expect(insideOutline(shapeOutline("lshape", 4, 4), 3.5, 0.5)).toBe(false);
  });
});
