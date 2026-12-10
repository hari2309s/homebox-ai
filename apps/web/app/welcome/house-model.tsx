"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { boards, bricks, grain, grass, klinkers, planks, tiles } from "./textures";

// The demo family's house in Amsterdam-Noord, cut open at the front and right so every
// room reads from the camera's corner. Built from primitives and painted canvases only.
//
// Layout (metres, ground floor top at y≈0.12):
//   House    x −3…3, z −1.6…1.6, two storeys of H. Kitchen | living (stairs between);
//            study | bedroom | bathroom upstairs.
//   Garage   back-right corner of the plot (see GARAGE_AT), modelled around x = −4.3.
//   Garden   lawn and tulips in front, shed front-left, hedge behind.

type Vec3 = [number, number, number];

export const H = 1.3; // storey height
const T = 0.12; // wall thickness
const FLOOR = 0.12; // top of the ground-floor boards
const WALL_TOP = 2 * H + 0.1;

/* ── Materials ──────────────────────────────────────────────────────────── */

function std(color: string, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
}

function withRepeat(map: THREE.Texture, rx: number, ry: number) {
  const t = map.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

function useKit() {
  return useMemo(() => {
    const oak = planks("#c99a6b");
    const tile = tiles("#a65a42");
    const brick = bricks("#8e4a36");
    const lawn = grass("#9fb886");
    const plaster = grain("#f1ebe0", 23, 0.025, 2500);
    return {
      floor: (rx: number, ry: number) => std("#ffffff", { map: withRepeat(oak, rx, ry), roughness: 0.6 }),
      plaster: std("#ffffff", { map: plaster, roughness: 0.95 }),
      cut: std("#e3d6c2", { roughness: 0.9 }),
      ceiling: std("#f6f2ea", { roughness: 0.95 }),
      roof: (rx: number, ry: number) => std("#ffffff", { map: withRepeat(tile, rx, ry), roughness: 0.75 }),
      roofEdge: std("#7d4434"),
      brick: (rx: number, ry: number) => std("#ffffff", { map: withRepeat(brick, rx, ry), roughness: 0.9 }),
      lawn: (rx: number, ry: number) => std("#ffffff", { map: withRepeat(lawn, rx, ry), roughness: 1 }),
      ground: std("#ffffff", { map: withRepeat(grain("#e6e1d4", 29, 0.05, 6000), 40, 40), roughness: 1 }),
      klinker: (rx: number, ry: number) => std("#ffffff", { map: withRepeat(klinkers(), rx, ry), roughness: 0.95 }),
      concrete: (rx: number, ry: number) =>
        std("#ffffff", { map: withRepeat(grain("#cfcac0", 31, 0.07, 7000), rx, ry), roughness: 0.95 }),
      shedBoards: std("#ffffff", { map: boards("#6f5440"), roughness: 0.9 }),
      frame: std("#f7f5f0", { roughness: 0.5 }),
      darkFrame: std("#3b3a37", { roughness: 0.5 }),
      glass: new THREE.MeshStandardMaterial({
        color: "#cfe3ea",
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
      white: std("#f4f2ec", { roughness: 0.45 }),
      porcelain: std("#fbfaf7", { roughness: 0.2 }),
      steel: std("#b9bcbe", { roughness: 0.3, metalness: 0.8 }),
      black: std("#2a2826", { roughness: 0.4 }),
      worktop: std("#e2ddd4", { roughness: 0.35 }),
      wood: std("#a87a52", { roughness: 0.7 }),
      darkWood: std("#6b4a33", { roughness: 0.7 }),
      sage: std("#8fa08a", { roughness: 1 }),
      linen: std("#ece5d8", { roughness: 1 }),
      ochre: std("#c99a45", { roughness: 1 }),
      rug: std("#e8dcc5", { roughness: 1 }),
      terracotta: std("#b8714f", { roughness: 0.9 }),
      leaf: std("#6f8f5e", { roughness: 0.9 }),
      leafDark: std("#56744a", { roughness: 0.9 }),
      leafLight: std("#8fae75", { roughness: 0.9 }),
      trunk: std("#7a5a43", { roughness: 1 }),
      cardboard: std("#c4a073", { roughness: 1 }),
      soil: std("#5c4636", { roughness: 1 }),
      rubber: std("#262422", { roughness: 0.9 }),
      teal: std("#4f8a8b", { roughness: 0.5 }),
      red: std("#b8473a", { roughness: 0.5 }),
      yellow: std("#d6a73c", { roughness: 0.5 }),
      blue: std("#5b7fa6", { roughness: 0.6 }),
    };
  }, []);
}

type Kit = ReturnType<typeof useKit>;

/* ── Primitives ─────────────────────────────────────────────────────────── */

function Box({ p, s, m, r, shadow = true }: { p: Vec3; s: Vec3; m: THREE.Material; r?: Vec3; shadow?: boolean }) {
  return (
    <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

const roundCache = new Map<string, RoundedBoxGeometry>();
function roundGeo(s: Vec3, radius: number) {
  const key = `${s.join(",")}:${radius}`;
  let g = roundCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(radius, ...s.map((v) => v / 2 - 0.001)));
    roundCache.set(key, g);
  }
  return g;
}

/** Rounded box, for anything soft or moulded: cushions, appliances, furniture. */
function RBox({ p, s, m, radius = 0.04, r }: { p: Vec3; s: Vec3; m: THREE.Material; radius?: number; r?: Vec3 }) {
  return <mesh position={p} rotation={r} geometry={roundGeo(s, radius)} material={m} castShadow receiveShadow />;
}

function Cyl({
  p,
  r,
  h,
  m,
  rot,
  top,
  seg = 24,
}: {
  p: Vec3;
  r: number;
  h: number;
  m: THREE.Material;
  rot?: Vec3;
  top?: number;
  seg?: number;
}) {
  return (
    <mesh position={p} rotation={rot} material={m} castShadow receiveShadow>
      <cylinderGeometry args={[top ?? r, r, h, seg]} />
    </mesh>
  );
}

function Ball({ p, r, m, s }: { p: Vec3; r: number; m: THREE.Material; s?: Vec3 }) {
  return (
    <mesh position={p} scale={s} material={m} castShadow receiveShadow>
      <icosahedronGeometry args={[r, 2]} />
    </mesh>
  );
}

/* ── Walls with real openings ───────────────────────────────────────────── */

interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  window?: boolean;
}

/**
 * A wall drawn as a 2D outline with holes cut out, then extruded to thickness T.
 * Local x runs along the wall, y is up, +z (the extrusion) is the room side.
 */
function Wall({
  length,
  height,
  holes = [],
  position,
  rotY = 0,
  kit,
}: {
  length: number;
  height: number;
  holes?: Hole[];
  position: Vec3;
  rotY?: number;
  kit: Kit;
}) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(length, 0);
    shape.lineTo(length, height);
    shape.lineTo(0, height);
    shape.closePath();
    for (const h of holes) {
      const path = new THREE.Path();
      path.moveTo(h.x0, h.y0);
      path.lineTo(h.x0, h.y1);
      path.lineTo(h.x1, h.y1);
      path.lineTo(h.x1, h.y0);
      path.closePath();
      shape.holes.push(path);
    }
    return new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
  }, [length, height, holes]);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} material={kit.plaster} castShadow receiveShadow />
      {/* Cut top edge, so the section reads like a drawing. */}
      <Box p={[length / 2, height + 0.006, T / 2]} s={[length, 0.012, T]} m={kit.cut} shadow={false} />
      {holes.map((h, i) => {
        const w = h.x1 - h.x0;
        const hh = h.y1 - h.y0;
        const cx = (h.x0 + h.x1) / 2;
        const cy = (h.y0 + h.y1) / 2;
        const f = 0.035;
        if (!h.window) {
          return (
            <group key={i}>
              <Box p={[h.x0 + f / 2, cy, T / 2]} s={[f, hh, T + 0.02]} m={kit.frame} />
              <Box p={[h.x1 - f / 2, cy, T / 2]} s={[f, hh, T + 0.02]} m={kit.frame} />
              <Box p={[cx, h.y1 - f / 2, T / 2]} s={[w, f, T + 0.02]} m={kit.frame} />
            </group>
          );
        }
        return (
          <group key={i}>
            <Box p={[h.x0 + f / 2, cy, T / 2]} s={[f, hh, T + 0.02]} m={kit.darkFrame} />
            <Box p={[h.x1 - f / 2, cy, T / 2]} s={[f, hh, T + 0.02]} m={kit.darkFrame} />
            <Box p={[cx, h.y1 - f / 2, T / 2]} s={[w, f, T + 0.02]} m={kit.darkFrame} />
            <Box p={[cx, h.y0 + f / 2, T / 2]} s={[w, f, T + 0.02]} m={kit.darkFrame} />
            <Box p={[cx, cy, T / 2]} s={[0.02, hh, 0.03]} m={kit.darkFrame} />
            <Box p={[cx, cy, T / 2]} s={[w, hh, 0.008]} m={kit.glass} shadow={false} />
            {/* Sill on the room side */}
            <Box p={[cx, h.y0 - 0.012, T + 0.04]} s={[w + 0.08, 0.025, 0.09]} m={kit.white} />
          </group>
        );
      })}
    </group>
  );
}

/* ── Lamps: off by day, on at night ─────────────────────────────────────── */

function Lamp({
  p,
  kind,
  glow,
  power = 1,
  kit,
}: {
  p: Vec3;
  kind: "pendant" | "floor" | "table" | "post";
  glow: RefObject<number>;
  power?: number;
  kit: Kit;
}) {
  const bulb = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: "#fff4e0", emissive: "#ffc77a", emissiveIntensity: 0, roughness: 0.4 }),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const g = glow.current ?? 0;
    bulb.emissiveIntensity = g * 2.4;
    if (light.current) light.current.intensity = g * 3 * power;
  });

  const shadeAt: Vec3 =
    kind === "pendant" ? [0, -0.05, 0] : kind === "floor" ? [0, 0.78, 0] : kind === "post" ? [0, 0.55, 0] : [0, 0.2, 0];
  return (
    <group position={p}>
      {kind === "pendant" && <Cyl p={[0, 0.25, 0]} r={0.005} h={0.5} m={kit.black} seg={6} />}
      {kind === "floor" && (
        <>
          <Cyl p={[0, 0.01, 0]} r={0.12} h={0.02} m={kit.black} />
          <Cyl p={[0, 0.4, 0]} r={0.012} h={0.78} m={kit.black} seg={8} />
        </>
      )}
      {kind === "table" && <Cyl p={[0, 0.08, 0]} r={0.05} h={0.16} m={kit.terracotta} />}
      {kind === "post" && (
        <>
          <Cyl p={[0, 0.27, 0]} r={0.025} h={0.54} m={kit.black} seg={8} />
          <Cyl p={[0, 0.6, 0]} r={0.05} h={0.02} m={kit.black} />
        </>
      )}
      <mesh position={shadeAt} material={bulb} castShadow>
        {kind === "pendant" ? (
          <cylinderGeometry args={[0.04, 0.16, 0.14, 24, 1, true]} />
        ) : kind === "post" ? (
          <sphereGeometry args={[0.06, 16, 12]} />
        ) : (
          <cylinderGeometry args={[0.07, 0.1, 0.12, 20]} />
        )}
      </mesh>
      <pointLight
        ref={light}
        position={[shadeAt[0], shadeAt[1] - 0.08, shadeAt[2]]}
        intensity={0}
        distance={kind === "post" ? 2.2 : 3.2}
        decay={1.6}
        color="#ffcf8f"
      />
    </group>
  );
}

/* ── Furniture ──────────────────────────────────────────────────────────── */

function Plant({ p, kit, scale = 1 }: { p: Vec3; kit: Kit; scale?: number }) {
  return (
    <group position={p} scale={scale}>
      <Cyl p={[0, 0.11, 0]} r={0.1} top={0.13} h={0.22} m={kit.terracotta} />
      <Ball p={[0, 0.34, 0]} r={0.15} m={kit.leaf} />
      <Ball p={[0.08, 0.45, 0.03]} r={0.1} m={kit.leafLight} />
      <Ball p={[-0.07, 0.42, -0.05]} r={0.11} m={kit.leafDark} />
    </group>
  );
}

function Chair({ p, rotY = 0, kit }: { p: Vec3; rotY?: number; kit: Kit }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RBox p={[0, 0.27, 0]} s={[0.26, 0.03, 0.26]} m={kit.wood} radius={0.01} />
      <RBox p={[0, 0.45, -0.12]} s={[0.26, 0.3, 0.025]} m={kit.wood} radius={0.01} />
      {(
        [
          [-0.11, -0.11],
          [0.11, -0.11],
          [-0.11, 0.11],
          [0.11, 0.11],
        ] as const
      ).map(([x, z]) => (
        <Cyl key={`${x}${z}`} p={[x, 0.13, z]} r={0.012} h={0.26} m={kit.darkWood} seg={8} />
      ))}
    </group>
  );
}

function Bike({
  p,
  rotY = 0,
  frame,
  kit,
  size = 1,
}: {
  p: Vec3;
  rotY?: number;
  frame: THREE.Material;
  kit: Kit;
  size?: number;
}) {
  const wr = 0.17 * size;
  const wheelbase = 0.55 * size;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-wheelbase / 2, wheelbase / 2].map((z) => (
        <mesh key={z} position={[0, wr, z]} rotation={[0, Math.PI / 2, 0]} material={kit.rubber} castShadow>
          <torusGeometry args={[wr, 0.018, 8, 32]} />
        </mesh>
      ))}
      <Cyl
        p={[0, wr + 0.12 * size, 0]}
        r={0.012}
        h={wheelbase * 0.95}
        m={frame}
        rot={[Math.PI / 2 - 0.25, 0, 0]}
        seg={8}
      />
      <Cyl p={[0, wr + 0.1 * size, -wheelbase * 0.18]} r={0.012} h={0.3 * size} m={frame} rot={[0.5, 0, 0]} seg={8} />
      <RBox p={[0, wr + 0.28 * size, wheelbase * 0.2]} s={[0.07, 0.025, 0.14]} m={kit.black} radius={0.01} />
      <Cyl
        p={[0, wr + 0.3 * size, -wheelbase * 0.42]}
        r={0.01}
        h={0.3}
        m={kit.black}
        rot={[0, 0, Math.PI / 2]}
        seg={6}
      />
    </group>
  );
}

/** A Dutch cargo bike: wooden box in front, two wheels. */
function Bakfiets({ p, rotY = 0, kit }: { p: Vec3; rotY?: number; kit: Kit }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-0.72, 0.62].map((z, i) => (
        <mesh
          key={z}
          position={[0, i ? 0.24 : 0.17, z]}
          rotation={[0, Math.PI / 2, 0]}
          material={kit.rubber}
          castShadow
        >
          <torusGeometry args={[i ? 0.24 : 0.17, 0.022, 8, 32]} />
        </mesh>
      ))}
      <RBox p={[0, 0.42, -0.3]} s={[0.5, 0.3, 0.6]} m={kit.wood} radius={0.03} />
      <Box p={[0, 0.5, -0.3]} s={[0.42, 0.18, 0.52]} m={kit.darkWood} />
      <Cyl p={[0, 0.32, 0.2]} r={0.016} h={0.7} m={kit.black} rot={[Math.PI / 2, 0, 0]} seg={8} />
      <Cyl p={[0, 0.48, 0.42]} r={0.016} h={0.45} m={kit.black} rot={[-0.35, 0, 0]} seg={8} />
      <RBox p={[0, 0.72, 0.48]} s={[0.1, 0.03, 0.18]} m={kit.black} radius={0.012} />
      <Cyl p={[0, 0.78, 0.05]} r={0.012} h={0.5} m={kit.black} rot={[0, 0, Math.PI / 2]} seg={6} />
    </group>
  );
}

/* ── House ──────────────────────────────────────────────────────────────── */

const BACK_HOLES: Hole[] = [
  { x0: 0.95, x1: 1.55, y0: 0.72, y1: 1.15, window: true }, // kitchen, over the sink
  { x0: 3.9, x1: 5.3, y0: 0.5, y1: 1.15, window: true }, // living room
  { x0: 0.75, x1: 1.35, y0: H + 0.95, y1: H + 1.28, window: true }, // study, over the desk
  { x0: 3.05, x1: 3.75, y0: H + 0.85, y1: H + 1.25, window: true }, // bedroom, over the bed
  { x0: 4.9, x1: 5.4, y0: H + 0.85, y1: H + 1.2, window: true }, // bathroom
];
const LEFT_HOLES: Hole[] = [
  { x0: 0.45, x1: 1.25, y0: 0.45, y1: 1.12, window: true }, // kitchen, by the table
];
const STUDY_DOOR: Hole[] = [{ x0: 0.1, x1: 0.6, y0: 0, y1: 1.0 }];
const BATH_DOOR: Hole[] = [{ x0: 0.9, x1: 1.4, y0: 0, y1: 1.0 }];

function Stairs({ kit }: { kit: Kit }) {
  const steps = 9;
  const rise = (H - FLOOR + 0.1) / steps;
  const run = 1.8 / steps;
  return (
    <group>
      {Array.from({ length: steps }, (_, i) => {
        const top = FLOOR + (i + 1) * rise;
        return (
          <group key={i}>
            <Box p={[-0.5, top / 2, -0.4 + (i + 0.5) * run]} s={[0.52, top, run]} m={kit.white} />
            <Box p={[-0.5, top + 0.012, -0.4 + (i + 0.5) * run]} s={[0.54, 0.025, run + 0.02]} m={kit.wood} />
          </group>
        );
      })}
      {/* Handrail on the open side */}
      <Cyl
        p={[-0.23, FLOOR + H / 2 + 0.35, 0.5]}
        r={0.015}
        h={Math.hypot(1.8, H)}
        m={kit.darkWood}
        rot={[Math.PI / 2 - Math.atan2(H, 1.8), 0, 0]}
        seg={8}
      />
      {[0, 3, 6].map((i) => (
        <Cyl
          key={i}
          p={[-0.23, FLOOR + (i + 1) * rise + 0.2, -0.4 + (i + 0.5) * run]}
          r={0.01}
          h={0.4}
          m={kit.darkWood}
          seg={6}
        />
      ))}
    </group>
  );
}

function House({ kit, glow }: { kit: Kit; glow: RefObject<number> }) {
  const floors = useMemo(
    () => ({
      ground: kit.floor(3, 1.6),
      upA: kit.floor(1.1, 1.6),
      upB: kit.floor(1.6, 1.6),
      upC: kit.floor(0.3, 0.6),
      upD: kit.floor(0.3, 0.1),
      roof: kit.roof(7, 2.4),
      brick: kit.brick(10, 0.4),
      chimney: kit.brick(0.7, 1.6),
    }),
    [kit],
  );
  const slabY = H + 0.05;
  const boardY = H + 0.1 + 0.006;

  return (
    <group>
      {/* Brick plinth and the ground floor */}
      <Box p={[0, 0.05, 0]} s={[6.1, 0.1, 3.3]} m={floors.brick} />
      <Box p={[0, FLOOR - 0.01, 0]} s={[6, 0.02, 3.2]} m={floors.ground} />

      {/* First-floor slab, split around the stairwell (x −0.8…−0.2, z −0.4…1.4) */}
      <Box p={[-1.9, slabY, 0]} s={[2.2, 0.1, 3.2]} m={kit.ceiling} />
      <Box p={[1.4, slabY, 0]} s={[3.2, 0.1, 3.2]} m={kit.ceiling} />
      <Box p={[-0.5, slabY, -1.0]} s={[0.6, 0.1, 1.2]} m={kit.ceiling} />
      <Box p={[-0.5, slabY, 1.5]} s={[0.6, 0.1, 0.2]} m={kit.ceiling} />
      <Box p={[-1.9, boardY, 0]} s={[2.2, 0.012, 3.2]} m={floors.upA} />
      <Box p={[1.4, boardY, 0]} s={[3.2, 0.012, 3.2]} m={floors.upB} />
      <Box p={[-0.5, boardY, -1.0]} s={[0.6, 0.012, 1.2]} m={floors.upC} />
      <Box p={[-0.5, boardY, 1.5]} s={[0.6, 0.012, 0.2]} m={floors.upD} />

      {/* Outer walls: back and left, both storeys, with windows */}
      <Wall length={6} height={WALL_TOP} holes={BACK_HOLES} position={[-3, 0.1, -1.6]} kit={kit} />
      <Wall length={3.2} height={WALL_TOP} holes={LEFT_HOLES} position={[-3, 0.1, 1.6]} rotY={Math.PI / 2} kit={kit} />

      {/* Partitions: a short kitchen wall below (open plan), full walls above */}
      <Wall length={1.15} height={H - 0.02} position={[-0.8 - T / 2, FLOOR, -0.45]} rotY={Math.PI / 2} kit={kit} />
      <Wall
        length={3.2 - T}
        height={H - 0.12}
        holes={STUDY_DOOR}
        position={[-0.8 - T / 2, H + 0.11, 1.6]}
        rotY={Math.PI / 2}
        kit={kit}
      />
      <Wall
        length={2.4}
        height={H - 0.12}
        holes={BATH_DOOR}
        position={[1.4 - T / 2, H + 0.11, 0.8]}
        rotY={Math.PI / 2}
        kit={kit}
      />

      {/* Stairwell railing on the bedroom side */}
      {[-0.4, 0.2, 0.8, 1.4].map((z) => (
        <Cyl key={z} p={[-0.18, H + 0.35, z]} r={0.012} h={0.5} m={kit.darkWood} seg={6} />
      ))}
      <Box p={[-0.18, H + 0.6, 0.5]} s={[0.04, 0.03, 1.84]} m={kit.darkWood} />
      <Box p={[-0.5, H + 0.6, -0.4]} s={[0.64, 0.03, 0.04]} m={kit.darkWood} />
      <Stairs kit={kit} />

      {/* Roof: the back slope with an eave and overhang, the left gable, ridge and chimney */}
      <Box p={[0, 3.27, -0.98]} s={[6.6, 0.1, 2.3]} r={[-0.581, 0, 0]} m={floors.roof} />
      <Box p={[0, 2.6, -1.93]} s={[6.6, 0.12, 0.04]} r={[-0.581, 0, 0]} m={kit.roofEdge} />
      <Cyl p={[0, 3.9, -0.02]} r={0.07} h={6.62} m={kit.roofEdge} rot={[0, 0, Math.PI / 2]} />
      <mesh
        position={[-3, WALL_TOP + 0.1, 0]}
        rotation={[0, Math.PI / 2, 0]}
        material={kit.plaster}
        castShadow
        receiveShadow
      >
        <extrudeGeometry
          args={[
            new THREE.Shape([new THREE.Vector2(-1.6, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(0, 1.05)]),
            { depth: T, bevelEnabled: false },
          ]}
        />
      </mesh>
      <Box p={[1.9, 3.55, -0.95]} s={[0.36, 1.0, 0.36]} m={floors.chimney} />
      <Box p={[1.9, 4.07, -0.95]} s={[0.44, 0.05, 0.44]} m={kit.cut} />

      {/* ── Kitchen (ground, x −3…−0.8) ── */}
      <RBox p={[-2.66, FLOOR + 0.58, -1.18]} s={[0.56, 1.16, 0.58]} m={kit.white} radius={0.03} />
      <Box p={[-2.4, FLOOR + 0.75, -0.88]} s={[0.015, 0.4, 0.015]} m={kit.steel} />
      <Box p={[-1.72, FLOOR + 0.42, -1.25]} s={[1.4, 0.84, 0.56]} m={kit.white} />
      <Box p={[-1.72, FLOOR + 0.86, -1.24]} s={[1.44, 0.04, 0.6]} m={kit.worktop} />
      {[-2.25, -1.85, -1.4].map((x) => (
        <Box key={x} p={[x, FLOOR + 0.76, -0.96]} s={[0.18, 0.012, 0.012]} m={kit.steel} />
      ))}
      <Box p={[-1.4, FLOOR + 0.42, -0.965]} s={[0.42, 0.66, 0.01]} m={kit.steel} />
      <Box p={[-1.95, FLOOR + 0.87, -1.3]} s={[0.4, 0.03, 0.3]} m={kit.steel} />
      <Cyl p={[-1.95, FLOOR + 1.0, -1.48]} r={0.012} h={0.24} m={kit.steel} seg={8} />
      <Box p={[-1.95, FLOOR + 1.1, -1.42]} s={[0.012, 0.012, 0.12]} m={kit.steel} />
      <Box p={[-1.3, FLOOR + 0.885, -1.25]} s={[0.4, 0.01, 0.36]} m={kit.black} />
      <Box p={[-1.22, FLOOR + 1.25, -1.42]} s={[0.52, 0.32, 0.32]} m={kit.white} />
      <Cyl p={[-1.72, FLOOR + 0.93, -1.15]} r={0.05} h={0.1} m={kit.terracotta} />
      <Plant p={[-2.32, FLOOR + 0.88, -1.4]} kit={kit} scale={0.6} />
      {/* Table, chairs, pendant */}
      <Cyl p={[-1.85, FLOOR + 0.5, 0.45]} r={0.42} h={0.035} m={kit.wood} seg={40} />
      <Cyl p={[-1.85, FLOOR + 0.25, 0.45]} r={0.05} top={0.04} h={0.48} m={kit.darkWood} />
      <Cyl p={[-1.85, FLOOR + 0.02, 0.45]} r={0.2} h={0.03} m={kit.darkWood} />
      <Chair p={[-1.85, FLOOR, -0.1]} kit={kit} />
      <Chair p={[-1.85, FLOOR, 1.0]} rotY={Math.PI} kit={kit} />
      <Chair p={[-2.42, FLOOR, 0.45]} rotY={Math.PI / 2} kit={kit} />
      <Chair p={[-1.28, FLOOR, 0.45]} rotY={-Math.PI / 2} kit={kit} />
      <Lamp p={[-1.85, H - 0.05, 0.45]} kind="pendant" glow={glow} kit={kit} />

      {/* ── Living room (ground, x −0.8…3) ── */}
      <RBox p={[1.15, FLOOR + 0.006, 0.05]} s={[2.0, 0.012, 1.5]} m={kit.rug} radius={0.006} />
      <RBox p={[1.2, FLOOR + 0.17, -1.18]} s={[1.9, 0.26, 0.66]} m={kit.sage} radius={0.06} />
      <RBox p={[1.2, FLOOR + 0.43, -1.43]} s={[1.9, 0.42, 0.18]} m={kit.sage} radius={0.07} />
      {[0.75, 1.65].map((x) => (
        <RBox key={x} p={[x, FLOOR + 0.34, -1.1]} s={[0.84, 0.1, 0.5]} m={kit.sage} radius={0.045} />
      ))}
      {[0.2, 2.2].map((x) => (
        <RBox key={x} p={[x, FLOOR + 0.3, -1.18]} s={[0.14, 0.38, 0.66]} m={kit.sage} radius={0.06} />
      ))}
      <RBox p={[0.62, FLOOR + 0.45, -1.28]} s={[0.3, 0.26, 0.09]} m={kit.ochre} radius={0.05} r={[-0.2, 0.15, 0]} />
      <RBox p={[1.82, FLOOR + 0.45, -1.28]} s={[0.3, 0.26, 0.09]} m={kit.linen} radius={0.05} r={[-0.2, -0.1, 0]} />
      <mesh position={[1.2, FLOOR + 0.2, 0.05]} scale={[1, 1, 0.6]} material={kit.wood} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.04, 40]} />
      </mesh>
      <Cyl p={[1.2, FLOOR + 0.09, 0.05]} r={0.04} h={0.18} m={kit.darkWood} />
      <Box p={[1.0, FLOOR + 0.24, 0.0]} s={[0.2, 0.04, 0.14]} m={kit.blue} r={[0, 0.3, 0]} />
      {/* Armchair facing the sofa */}
      <group position={[2.45, FLOOR, 0.75]} rotation={[0, -2.5, 0]}>
        <RBox p={[0, 0.2, 0]} s={[0.62, 0.3, 0.62]} m={kit.ochre} radius={0.08} />
        <RBox p={[0, 0.45, -0.24]} s={[0.62, 0.36, 0.14]} m={kit.ochre} radius={0.07} />
      </group>
      <Lamp p={[2.65, FLOOR, -1.3]} kind="floor" glow={glow} kit={kit} power={1.2} />
      <Lamp p={[1.2, H - 0.05, 0.05]} kind="pendant" glow={glow} kit={kit} />
      <Plant p={[-0.05, FLOOR, -1.32]} kit={kit} scale={1.3} />
      {/* Low cabinet with TV along the partition */}
      <Box p={[-0.55, FLOOR + 0.18, -1.05]} s={[0.4, 0.36, 0.95]} m={kit.wood} />
      <Box p={[-0.6, FLOOR + 0.55, -1.05]} s={[0.04, 0.4, 0.7]} m={kit.black} />

      {/* ── Study (first floor, x −3…−0.8) ── */}
      <Box p={[-2.1, H + 0.84, -1.3]} s={[1.0, 0.035, 0.5]} m={kit.wood} />
      {[-2.55, -1.65].map((x) => (
        <Box key={x} p={[x, H + 0.47, -1.3]} s={[0.03, 0.72, 0.46]} m={kit.darkWood} />
      ))}
      <RBox p={[-1.82, H + 0.45, -1.3]} s={[0.36, 0.62, 0.44]} m={kit.white} radius={0.015} />
      {[0.3, 0.52, 0.72].map((y) => (
        <Box key={y} p={[-1.82, H + y, -1.075]} s={[0.12, 0.012, 0.012]} m={kit.steel} />
      ))}
      {/* Laptop, open */}
      <Box p={[-2.2, H + 0.865, -1.22]} s={[0.34, 0.015, 0.24]} m={kit.steel} />
      <Box p={[-2.2, H + 0.98, -1.35]} s={[0.34, 0.22, 0.012]} m={kit.black} r={[-0.25, 0, 0]} />
      <Lamp p={[-2.5, H + 0.86, -1.38]} kind="table" glow={glow} kit={kit} power={0.7} />
      {/* Office chair */}
      <group position={[-2.1, H + 0.1, -0.78]}>
        <RBox p={[0, 0.44, 0]} s={[0.44, 0.08, 0.42]} m={kit.black} radius={0.035} />
        <RBox p={[0, 0.72, 0.18]} s={[0.42, 0.46, 0.06]} m={kit.black} radius={0.03} r={[0.12, 0, 0]} />
        <Cyl p={[0, 0.22, 0]} r={0.025} h={0.4} m={kit.steel} seg={10} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Box
            key={i}
            p={[Math.cos((i * 2 * Math.PI) / 5) * 0.14, 0.03, Math.sin((i * 2 * Math.PI) / 5) * 0.14]}
            s={[0.28, 0.025, 0.04]}
            r={[0, -(i * 2 * Math.PI) / 5, 0]}
            m={kit.black}
          />
        ))}
      </group>
      {/* Bookcase on the left wall, full of books */}
      <group position={[-2.76, H + 0.1, 0.3]}>
        <Box p={[0, 0.55, 0]} s={[0.32, 1.1, 1.3]} m={kit.wood} />
        {[0.08, 0.36, 0.64, 0.92].map((y, row) => (
          <group key={y}>
            <Box p={[0.03, y + 0.11, 0]} s={[0.28, 0.24, 1.22]} m={kit.darkWood} />
            {Array.from({ length: 11 }, (_, i) => {
              const hgt = 0.14 + ((i * 7 + row * 3) % 5) * 0.018;
              const mats = [kit.red, kit.blue, kit.ochre, kit.sage, kit.linen, kit.teal];
              return (
                <Box
                  key={i}
                  p={[0.06, y + hgt / 2, -0.55 + i * 0.1 + (row % 2) * 0.02]}
                  s={[0.2, hgt, 0.07]}
                  m={mats[(i + row * 2) % mats.length]!}
                />
              );
            })}
          </group>
        ))}
      </group>
      <RBox p={[-2.05, H + 0.11, 0.35]} s={[1.1, 0.012, 0.9]} m={kit.blue} radius={0.006} />
      <Plant p={[-1.05, H + 0.1, 1.3]} kit={kit} scale={1.1} />

      {/* ── Bedroom (first floor, x −0.8…1.4) ── */}
      <group position={[0.45, H + 0.1, -0.8]}>
        <Box p={[0, 0.12, 0]} s={[1.24, 0.2, 1.52]} m={kit.wood} />
        <RBox p={[0, 0.3, 0.02]} s={[1.18, 0.18, 1.46]} m={kit.porcelain} radius={0.05} />
        <RBox p={[0, 0.41, 0.22]} s={[1.22, 0.08, 1.1]} m={kit.linen} radius={0.04} />
        <RBox p={[0, 0.43, 0.5]} s={[1.24, 0.06, 0.3]} m={kit.sage} radius={0.03} />
        <RBox p={[-0.28, 0.43, -0.55]} s={[0.46, 0.1, 0.26]} m={kit.porcelain} radius={0.05} />
        <RBox p={[0.28, 0.43, -0.55]} s={[0.46, 0.1, 0.26]} m={kit.porcelain} radius={0.05} />
        <RBox p={[0, 0.45, -0.73]} s={[1.3, 0.7, 0.08]} m={kit.ochre} radius={0.035} />
      </group>
      <RBox p={[1.2, H + 0.36, -1.35]} s={[0.3, 0.5, 0.32]} m={kit.wood} radius={0.02} />
      <Lamp p={[1.2, H + 0.61, -1.35]} kind="table" glow={glow} kit={kit} power={0.8} />
      <RBox p={[1.1, H + 0.68, 1.05]} s={[0.5, 1.15, 0.62]} m={kit.white} radius={0.02} />
      <Box p={[0.86, H + 0.75, 1.05]} s={[0.012, 0.3, 0.012]} m={kit.steel} />
      <RBox p={[0.45, H + 0.11, 0.5]} s={[1.0, 0.012, 0.7]} m={kit.rug} radius={0.006} />

      {/* ── Bathroom (first floor, x 1.4…3) ── */}
      <RBox p={[2.35, H + 0.33, -1.2]} s={[1.2, 0.46, 0.66]} m={kit.porcelain} radius={0.1} />
      <RBox p={[2.35, H + 0.5, -1.2]} s={[1.08, 0.12, 0.54]} m={kit.glass} radius={0.08} />
      <Cyl p={[2.85, H + 0.75, -1.45]} r={0.015} h={0.3} m={kit.steel} seg={8} />
      <RBox p={[2.7, H + 0.55, 0.7]} s={[0.52, 0.1, 0.4]} m={kit.porcelain} radius={0.04} />
      <RBox p={[2.7, H + 0.32, 0.7]} s={[0.5, 0.36, 0.38]} m={kit.wood} radius={0.02} />
      <RBox p={[2.2, H + 0.3, 0.25]} s={[0.34, 0.38, 0.5]} m={kit.porcelain} radius={0.12} />
      <Box p={[1.48, H + 0.75, -0.3]} s={[0.02, 0.5, 0.4]} m={kit.steel} />
      <Plant p={[2.85, H + 0.1, -0.35]} kit={kit} scale={0.8} />
      <Lamp p={[2.2, H * 2 - 0.05, -0.3]} kind="pendant" glow={glow} kit={kit} power={0.7} />
      <Lamp p={[0.45, H * 2 - 0.05, -0.4]} kind="pendant" glow={glow} kit={kit} power={0.7} />
    </group>
  );
}

/* ── Garage ─────────────────────────────────────────────────────────────── */

export const GARAGE_AT: Vec3 = [9.6, 0, -1.6];

const RACK_BOXES: { p: Vec3; s: Vec3 }[] = [
  { p: [-5.15, 0.34, -1.33], s: [0.45, 0.3, 0.32] },
  { p: [-4.55, 0.32, -1.33], s: [0.4, 0.26, 0.32] },
  { p: [-3.85, 0.34, -1.33], s: [0.45, 0.3, 0.32] },
  { p: [-5.1, 0.8, -1.33], s: [0.3, 0.22, 0.28] },
  { p: [-3.75, 0.82, -1.33], s: [0.25, 0.26, 0.25] },
  { p: [-4.9, 1.24, -1.33], s: [0.5, 0.2, 0.3] },
  { p: [-4.0, 1.24, -1.33], s: [0.35, 0.2, 0.3] },
];

function Garage({ kit, scan, glow, t }: { kit: Kit; scan: boolean; glow: RefObject<number>; t: RefObject<number> }) {
  const glowBox = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#c4a073", roughness: 1, emissive: "#3f6b45", emissiveIntensity: 0 }),
    [],
  );
  const mats = useMemo(() => ({ floor: kit.concrete(2.5, 3.2), outside: kit.brick(4, 0.6) }), [kit]);
  useFrame(() => {
    glowBox.emissiveIntensity = scan ? 0.25 + 0.2 * Math.sin((t.current ?? 0) * 3) : 0;
  });
  return (
    <group position={GARAGE_AT}>
      <Box p={[-4.3, 0.05, 0]} s={[2.6, 0.1, 3.3]} m={mats.outside} />
      <Box p={[-4.3, 0.105, 0]} s={[2.5, 0.01, 3.2]} m={mats.floor} />
      <Wall length={2.5} height={1.6} position={[-5.55, 0.1, -1.6]} kit={kit} />
      <Wall length={3.2} height={1.6} position={[-5.55, 0.1, 1.6]} rotY={Math.PI / 2} kit={kit} />
      {/* Door header with the roller door half up */}
      <Box p={[-4.3, 1.62, 1.55]} s={[2.5, 0.16, 0.1]} m={kit.plaster} />
      <Box p={[-4.3, 1.5, 1.45]} s={[2.4, 0.08, 0.08]} m={kit.darkFrame} />
      {/* Metal rack, wooden shelves */}
      {[0.18, 0.64, 1.1].map((y) => (
        <Box key={y} p={[-4.45, y, -1.33]} s={[1.9, 0.03, 0.42]} m={kit.wood} />
      ))}
      {[-5.38, -3.52].flatMap((x) =>
        [-1.52, -1.14].map((z) => <Box key={`${x}${z}`} p={[x, 0.7, z]} s={[0.035, 1.3, 0.035]} m={kit.darkFrame} />),
      )}
      <group>
        {RACK_BOXES.map((b, i) => (
          <group key={i}>
            <mesh position={b.p} material={glowBox} castShadow receiveShadow>
              <boxGeometry args={b.s} />
            </mesh>
            <Box p={[b.p[0], b.p[1] + b.s[1] / 2 + 0.002, b.p[2]]} s={[b.s[0] + 0.005, 0.004, 0.05]} m={kit.linen} />
          </group>
        ))}
      </group>
      {/* Drill case and paint tins on the middle shelf */}
      <RBox p={[-4.35, 0.75, -1.3]} s={[0.36, 0.2, 0.26]} m={kit.red} radius={0.03} />
      {[-4.0, -4.12].map((x) => (
        <Cyl key={x} p={[x, 0.73, -1.3]} r={0.06} h={0.14} m={kit.steel} />
      ))}
      {/* Washer and the boiler above it */}
      <RBox p={[-5.2, 0.42, -0.75]} s={[0.55, 0.62, 0.55]} m={kit.white} radius={0.03} />
      <mesh position={[-4.92, 0.45, -0.75]} rotation={[0, Math.PI / 2, 0]} material={kit.glass}>
        <circleGeometry args={[0.16, 32]} />
      </mesh>
      <RBox p={[-5.36, 1.0, -0.5]} s={[0.3, 0.6, 0.4]} m={kit.white} radius={0.04} />
      <Cyl p={[-5.36, 0.62, -0.42]} r={0.012} h={0.2} m={kit.steel} seg={8} />
      {/* Bakfiets and the three kids' bikes */}
      <Bakfiets p={[-3.85, 0.1, 0.45]} rotY={0.08} kit={kit} />
      <Bike p={[-5.35, 0.1, 0.45]} frame={kit.red} kit={kit} size={0.8} />
      <Bike p={[-5.12, 0.1, 0.85]} frame={kit.teal} kit={kit} size={0.72} />
      <Bike p={[-4.89, 0.1, 1.2]} frame={kit.yellow} kit={kit} size={0.62} />
      <Lamp p={[-4.4, 1.6, -0.2]} kind="pendant" glow={glow} kit={kit} power={1.1} />
    </group>
  );
}

/* ── Garden ─────────────────────────────────────────────────────────────── */

function Tree({ p, kit, r = 0.6 }: { p: Vec3; kit: Kit; r?: number }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.6, 0]} r={0.06} top={0.045} h={1.2} m={kit.trunk} seg={10} />
      <Ball p={[0, 1.25 + r * 0.4, 0]} r={r} m={kit.leaf} />
      <Ball p={[r * 0.55, 1.15 + r * 0.3, r * 0.2]} r={r * 0.7} m={kit.leafLight} />
      <Ball p={[-r * 0.5, 1.2 + r * 0.25, -r * 0.25]} r={r * 0.72} m={kit.leafDark} />
      <Ball p={[r * 0.1, 1.5 + r * 0.6, -r * 0.3]} r={r * 0.6} m={kit.leaf} />
    </group>
  );
}

function Tulips({ x0, x1, z, kit }: { x0: number; x1: number; z: number; kit: Kit }) {
  const n = Math.round((x1 - x0) / 0.12);
  const colors = [kit.red, kit.yellow, kit.porcelain, kit.terracotta];
  return (
    <group>
      <Box p={[(x0 + x1) / 2, 0.03, z]} s={[x1 - x0 + 0.1, 0.06, 0.34]} m={kit.soil} />
      {Array.from({ length: n * 2 }, (_, i) => {
        const x = x0 + (i % n) * 0.12 + (i >= n ? 0.06 : 0);
        const zz = z + (i >= n ? 0.08 : -0.08);
        const h = 0.16 + ((i * 7) % 5) * 0.015;
        return (
          <group key={i}>
            <Cyl p={[x, 0.06 + h / 2, zz]} r={0.006} h={h} m={kit.leaf} seg={5} />
            <Ball p={[x, 0.06 + h + 0.025, zz]} r={0.03} s={[1, 1.4, 1]} m={colors[i % colors.length]!} />
          </group>
        );
      })}
    </group>
  );
}

function Grounds({ kit, glow }: { kit: Kit; glow: RefObject<number> }) {
  const m = useMemo(
    () => ({
      lawn: kit.lawn(5, 1.8),
      drive: kit.klinker(2, 2.4),
      path: kit.concrete(0.4, 0.3),
      shedRoof: kit.roof(1, 0.8),
    }),
    [kit],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={kit.ground} receiveShadow>
        <planeGeometry args={[200, 200]} />
      </mesh>
      <Box p={[0.6, 0.005, 3.7]} s={[10, 0.01, 3.6]} m={m.lawn} />
      <Box p={[5.3, 0.012, 1.4]} s={[2.4, 0.02, 2.8]} m={m.drive} />
      {[0, 1, 2, 3].map((i) => (
        <RBox
          key={i}
          p={[-0.2 + (i % 2) * 0.06, 0.02, 2.0 + i * 0.65]}
          s={[0.55, 0.03, 0.42]}
          m={m.path}
          radius={0.012}
        />
      ))}
      <Tulips x0={0.5} x1={2.8} z={1.98} kit={kit} />
      <Tulips x0={-2.8} x1={-0.75} z={1.98} kit={kit} />
      {/* Hedge along the back */}
      {[-4.5, -2.5, -0.5, 1.5, 3.2].map((x) => (
        <RBox key={x} p={[x, 0.35, -3.6]} s={[1.95, 0.7, 0.6]} m={kit.leafDark} radius={0.18} />
      ))}
      <Tree p={[8.8, 0, -3.8]} kit={kit} r={0.62} />
      <Tree p={[-5.4, 0, 1.4]} kit={kit} r={0.68} />
      <Tree p={[3.2, 0, 4.9]} kit={kit} r={0.52} />
      {/* Shed */}
      <group position={[-3.7, 0, 3.6]}>
        <Box p={[0, 0.5, 0]} s={[1.3, 1.0, 1.0]} m={kit.shedBoards} />
        <Box p={[0, 1.1, 0]} s={[1.48, 0.08, 1.18]} r={[0, 0, 0.12]} m={m.shedRoof} />
        <Box p={[0.2, 0.44, 0.505]} s={[0.42, 0.78, 0.012]} m={kit.darkWood} />
        <Box p={[-0.35, 0.65, 0.505]} s={[0.3, 0.22, 0.012]} m={kit.glass} shadow={false} />
      </group>
      {/* Bench and garden lamps */}
      <group position={[3.9, 0, 2.8]}>
        {[0, 0.09, 0.18].map((z) => (
          <Box key={z} p={[0, 0.24, z - 0.09]} s={[1.0, 0.025, 0.07]} m={kit.wood} />
        ))}
        {[-0.42, 0.42].map((x) => (
          <Box key={x} p={[x, 0.12, 0]} s={[0.05, 0.24, 0.3]} m={kit.darkFrame} />
        ))}
      </group>
      <Lamp p={[0.35, 0, 2.3]} kind="post" glow={glow} kit={kit} power={1.2} />
      <Lamp p={[4.1, 0, 0.2]} kind="post" glow={glow} kit={kit} power={1.2} />
      <Bike p={[-1.2, 0, 2.45]} rotY={Math.PI / 2} frame={kit.black} kit={kit} />
    </group>
  );
}

export function Model({
  glow,
  scan,
  t,
  children,
}: {
  glow: RefObject<number>;
  scan: boolean;
  t: RefObject<number>;
  children?: ReactNode;
}) {
  const kit = useKit();
  return (
    <group>
      <Grounds kit={kit} glow={glow} />
      <House kit={kit} glow={glow} />
      <Garage kit={kit} scan={scan} glow={glow} t={t} />
      {children}
    </group>
  );
}
