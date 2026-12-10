"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useImperativeHandle, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import * as THREE from "three";

import { Atmosphere, Effects } from "../kit/atmosphere";
import { std, withRepeat } from "../kit/meshes";
import { grain, grass, klinkers, planks } from "../kit/textures";
import { buildDollhouse, type Dollhouse as Description, type Part, type ScenePlace, type SceneThing } from "./build";
import { shapeOutline, type Point } from "./outline";
import { OrbitRig, type OrbitHandle } from "./orbit-rig";

export type DollhouseSelection = { type: "place"; id: string } | { type: "thing"; id: string } | null;

export interface DollhouseControls {
  focusPlace: (id: string) => void;
  fit: () => void;
  zoom: (factor: number) => void;
  rotate: (dYaw: number, dPitch: number) => void;
}

export interface DollhouseProps {
  places: ScenePlace[];
  things: SceneThing[];
  selection: DollhouseSelection;
  onSelect: (selection: DollhouseSelection) => void;
  night: boolean;
  reduced: boolean;
  /** "light" drops shadows and ambient occlusion and only redraws on change — for phones. */
  quality: "full" | "light";
  /** Show this storey and below; null or undefined shows every floor. */
  floor?: number | null;
  controls?: Ref<DollhouseControls>;
  /** Selection outline and pin colour. */
  accent?: string;
  className?: string;
}

/* ── Materials ─────────────────────────────────────────────────────────── */

const FLOOR_TONES = ["#c99a6b", "#b88a5e", "#d4ad80"];

function useMaterials(accent: string) {
  return useMemo(() => {
    const oak = FLOOR_TONES.map((c) => planks(c));
    const lawn = grass("#9fb886");
    const paving = klinkers();
    const gravel = grain("#d9d2c3", 41, 0.06, 5000);
    const soilMap = grain("#6b5240", 43, 0.08, 4000);
    const tiled = (map: THREE.Texture, every: number) => {
      const t = withRepeat(map, 1 / every, 1 / every);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    return {
      floor: oak.map((m) => std("#ffffff", { map: tiled(m, 1.6), roughness: 0.6 })),
      lawn: std("#ffffff", { map: tiled(lawn, 3), roughness: 1 }),
      drive: std("#ffffff", { map: tiled(paving, 2), roughness: 0.95 }),
      area: std("#ffffff", { map: tiled(gravel, 3), roughness: 1 }),
      soil: std("#ffffff", { map: tiled(soilMap, 1.5), roughness: 1 }),
      slab: std("#e3d6c2", { roughness: 0.9 }),
      wall: std("#f4efe6", { roughness: 0.95 }),
      water: new THREE.MeshStandardMaterial({
        color: "#5f93a8",
        roughness: 0.04,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
        emissive: "#1d4a5c",
        emissiveIntensity: 0.15,
      }),
      stone: std("#a9a397", { roughness: 0.95 }),
      lily: std("#5e8f4e", { roughness: 0.7 }),
      reed: std("#7f9a56", { roughness: 0.9 }),
      bark: std("#8a6a4c", { roughness: 1 }),
      timber: std("#9c7148", { roughness: 0.75 }),
      seat: std("#b8473a", { roughness: 0.6 }),
      rope: std("#d8cba8", { roughness: 1 }),
      trunk: std("#7a5a43"),
      leaf: std("#6f8f5e", { roughness: 0.9 }),
      leafLight: std("#8fae75", { roughness: 0.9 }),
      plant: std("#6f9b5a", { roughness: 0.9 }),
      accent: new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.35 }),
      hover: new THREE.MeshStandardMaterial({ color: accent, transparent: true, opacity: 0.45 }),
      pin: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4 }),
      bulb: new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#ffb85c", emissiveIntensity: 0 }),
    };
  }, [accent]);
}

type Mats = ReturnType<typeof useMaterials>;

function surfaceFor(part: Part, m: Mats): THREE.Material {
  switch (part.kind) {
    case "house":
    case "room":
    case "shed":
      return m.floor[part.tone]!;
    case "garden":
      return m.lawn;
    case "bed":
      return m.soil;
    case "pond":
      return m.water;
    case "drive":
      return m.drive;
    default:
      return m.area;
  }
}

/* ── Geometry ──────────────────────────────────────────────────────────── */

const toShape = (pts: Point[]) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));

/** Extruded upward from y = 0: the shape lies on the ground, x right and z towards the viewer. */
function extrude(shape: THREE.Shape, height: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(height, 0.001), bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** The part's outline inset by `t`, centred like the outline itself. */
function inset(part: Part, t: number): Point[] {
  const w = Math.max(0.05, part.w - 2 * t);
  const d = Math.max(0.05, part.d - 2 * t);
  return shapeOutline(part.shape, w, d).map(([x, y]) => [x - w / 2, y - d / 2] as Point);
}

function ring(part: Part, t: number, height: number) {
  const shape = toShape(part.outline);
  shape.holes.push(new THREE.Path(inset(part, t).map(([x, z]) => new THREE.Vector2(x, -z))));
  return extrude(shape, height);
}

function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 10000) / 10000;
}

/* ── Garden models ─────────────────────────────────────────────────────── */

const SWING_NAME = /\b(swing|swings|playground|play ?set|climbing frame)\b/i;
export const isSwing = (part: Part) => part.kind === "area" && SWING_NAME.test(part.name);

/** Stone rim, sunken water that catches the light, drifting lily pads and a few reeds. */
function Pond({ part, m, animate, shadows }: { part: Part; m: Mats; animate: boolean; shadows: boolean }) {
  const pads = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const rimT = Math.min(0.12, part.w / 5, part.d / 5);
    return {
      rim: ring(part, rimT, 0.1),
      water: extrude(toShape(inset(part, rimT * 0.6)), 0.02),
      bed: extrude(toShape(inset(part, rimT * 0.6)), 0.02),
    };
  }, [part]);
  const r = useMemo(() => rand(part.id + "pond"), [part.id]);
  const lilies = useMemo(
    () =>
      Array.from({ length: Math.max(2, Math.round(part.w * part.d * 2)) }, () => ({
        x: (r() - 0.5) * part.w * 0.5,
        z: (r() - 0.5) * part.d * 0.5,
        s: 0.07 + r() * 0.06,
        a: r() * Math.PI * 2,
      })),
    [part, r],
  );
  const reeds = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 1.1 + 2.2;
        return { x: (Math.cos(a) * part.w) / 2.25, z: (Math.sin(a) * part.d) / 2.25, h: 0.25 + r() * 0.2 };
      }),
    [part, r],
  );
  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    if (pads.current) pads.current.rotation.y = Math.sin(t * 0.12) * 0.25;
    if (water.current) water.current.position.y = 0.06 + Math.sin(t * 0.9) * 0.004;
    m.water.emissiveIntensity = 0.12 + Math.sin(t * 0.7) * 0.05;
  });
  return (
    <>
      <mesh geometry={geo.bed} material={m.soil} position={[0, 0.0, 0]} receiveShadow />
      <mesh ref={water} geometry={geo.water} material={m.water} position={[0, 0.06, 0]} receiveShadow />
      <mesh geometry={geo.rim} material={m.stone} castShadow={shadows} receiveShadow />
      <group ref={pads} position={[0, 0.085, 0]}>
        {lilies.map((l, i) => (
          <mesh key={i} position={[l.x, 0, l.z]} rotation={[-Math.PI / 2, 0, l.a]} material={m.lily}>
            <circleGeometry args={[l.s, 14, 0.4, Math.PI * 1.8]} />
          </mesh>
        ))}
      </group>
      {reeds.map((rd, i) => (
        <mesh key={i} position={[rd.x, rd.h / 2 + 0.05, rd.z]} material={m.reed} castShadow={shadows}>
          <cylinderGeometry args={[0.008, 0.014, rd.h, 5]} />
        </mesh>
      ))}
    </>
  );
}

/** Tapered trunk and a three-part canopy that sways a little in the wind. */
function Tree({ part, m, animate, shadows }: { part: Part; m: Mats; animate: boolean; shadows: boolean }) {
  const crown = useRef<THREE.Group>(null);
  const c = Math.max(0.3, Math.min(part.w, part.d) / 2);
  const phase = useMemo(() => rand(part.id)() * 10, [part.id]);
  useFrame(({ clock }) => {
    if (!animate || !crown.current) return;
    const t = clock.elapsedTime + phase;
    crown.current.rotation.z = Math.sin(t * 0.8) * 0.025;
    crown.current.rotation.x = Math.sin(t * 0.55) * 0.018;
  });
  return (
    <>
      <mesh position={[0, c * 0.9, 0]} material={m.trunk} castShadow={shadows}>
        <cylinderGeometry args={[c * 0.09, c * 0.15, c * 1.8, 10]} />
      </mesh>
      <group ref={crown} position={[0, c * 1.7, 0]}>
        <mesh position={[0, c * 0.45, 0]} material={m.leaf} castShadow={shadows}>
          <icosahedronGeometry args={[c * 0.85, 2]} />
        </mesh>
        <mesh position={[c * 0.45, c * 0.75, c * 0.15]} material={m.leafLight} castShadow={shadows}>
          <icosahedronGeometry args={[c * 0.55, 2]} />
        </mesh>
        <mesh position={[-c * 0.4, c * 0.65, -c * 0.25]} material={m.leaf} castShadow={shadows}>
          <icosahedronGeometry args={[c * 0.5, 2]} />
        </mesh>
      </group>
    </>
  );
}

/** Wooden A-frame with two seats swinging on their ropes, over a patch of bark chips. */
function SwingSet({ part, m, animate, shadows }: { part: Part; m: Mats; animate: boolean; shadows: boolean }) {
  const seats = useRef<(THREE.Group | null)[]>([]);
  // The beam runs along the longer side.
  const along = part.w >= part.d;
  const span = Math.max(0.6, (along ? part.w : part.d) * 0.85);
  const depth = Math.max(0.35, (along ? part.d : part.w) * 0.55);
  const h = Math.min(1.2, Math.max(0.7, span * 0.75));
  const leg = Math.hypot(h, depth / 2);
  const tilt = Math.atan2(depth / 2, h);
  const base = part.top - part.base;
  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    seats.current.forEach((g, i) => {
      if (g) g.rotation.x = Math.sin(t * 1.7 + i * 1.9) * 0.38;
    });
  });
  return (
    <group position={[0, base, 0]} rotation={[0, along ? 0 : Math.PI / 2, 0]}>
      {[-span / 2, span / 2].map((x) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${x}${side}`}
            position={[x, h / 2, (side * depth) / 4]}
            rotation={[-side * tilt, 0, 0]}
            material={m.timber}
            castShadow={shadows}
          >
            <cylinderGeometry args={[0.03, 0.035, leg, 8]} />
          </mesh>
        )),
      )}
      <mesh position={[0, h, 0]} rotation={[0, 0, Math.PI / 2]} material={m.timber} castShadow={shadows}>
        <cylinderGeometry args={[0.035, 0.035, span + 0.12, 10]} />
      </mesh>
      {[-span / 4, span / 4].map((x, i) => (
        <group
          key={x}
          position={[x, h, 0]}
          ref={(g) => {
            seats.current[i] = g;
          }}
        >
          {[-0.09, 0.09].map((dx) => (
            <mesh key={dx} position={[dx, -(h - 0.25) / 2, 0]} material={m.rope}>
              <cylinderGeometry args={[0.006, 0.006, h - 0.25, 4]} />
            </mesh>
          ))}
          <mesh position={[0, -(h - 0.25), 0]} material={m.seat} castShadow={shadows}>
            <boxGeometry args={[0.24, 0.03, 0.1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ── Parts ─────────────────────────────────────────────────────────────── */

function PartMesh({
  part,
  m,
  selected,
  hovered,
  shadows,
  animate,
  onPick,
  onHover,
}: {
  part: Part;
  m: Mats;
  selected: boolean;
  hovered: boolean;
  shadows: boolean;
  animate: boolean;
  onPick: (e: ThreeEvent<MouseEvent>) => void;
  onHover: (id: string | null) => void;
}) {
  const geo = useMemo(() => {
    const slab = part.kind === "tree" || part.kind === "pond" ? null : extrude(toShape(part.outline), part.top - part.base);
    const walls = part.walls ? ring(part, part.walls.thickness, part.walls.height) : null;
    const mark = ring(part, Math.min(0.06, part.w / 6, part.d / 6), 0.02);
    return { slab, walls, mark };
  }, [part]);

  const plants = useMemo(() => {
    if (part.kind !== "bed") return [];
    const r = rand(part.id);
    const n = Math.min(14, Math.max(3, Math.round(part.w * part.d * 6)));
    return Array.from({ length: n }, () => ({
      x: (r() - 0.5) * part.w * 0.8,
      z: (r() - 0.5) * part.d * 0.8,
      s: 0.06 + r() * 0.06,
    }));
  }, [part]);

  const events = {
    onClick: onPick,
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(part.id);
    },
    onPointerOut: () => onHover(null),
  };

  return (
    <group position={[part.x, part.base, part.z]}>
      {geo.slab && (
        <mesh
          geometry={geo.slab}
          material={isSwing(part) ? m.bark : surfaceFor(part, m)}
          receiveShadow
          castShadow={shadows && part.kind === "bed"}
          {...events}
        />
      )}
      {geo.walls && part.walls && (
        <mesh
          geometry={geo.walls}
          material={m.wall}
          position={[0, part.top - part.base, 0]}
          castShadow={shadows}
          receiveShadow
          {...events}
        />
      )}
      {part.kind === "tree" && (
        <group {...events}>
          <Tree part={part} m={m} animate={animate} shadows={shadows} />
        </group>
      )}
      {part.kind === "pond" && (
        <group {...events}>
          <Pond part={part} m={m} animate={animate} shadows={shadows} />
        </group>
      )}
      {isSwing(part) && <SwingSet part={part} m={m} animate={animate} shadows={shadows} />}
      {plants.map((p, i) => (
        <mesh key={i} position={[p.x, part.top - part.base + p.s * 0.8, p.z]} material={m.plant} castShadow={shadows}>
          <icosahedronGeometry args={[p.s, 1]} />
        </mesh>
      ))}
      {(selected || hovered) && (
        <mesh
          geometry={geo.mark}
          material={selected ? m.accent : m.hover}
          position={[0, part.top - part.base + (part.walls?.height ?? 0) + 0.005, 0]}
        />
      )}
    </group>
  );
}

function Lamps({ d, m, glow, max }: { d: Description; m: Mats; glow: RefObject<number>; max: number }) {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  useFrame(() => {
    const g = glow.current ?? 0;
    m.bulb.emissiveIntensity = g * 2.2;
    for (const l of lights.current) if (l) l.intensity = g * 2.4;
  });
  return (
    <>
      {d.lamps.map((l, i) => (
        <group key={l.placeId} position={[l.x, l.y, l.z]}>
          <mesh material={m.bulb}>
            <sphereGeometry args={[0.07, 16, 12]} />
          </mesh>
          {i < max && (
            <pointLight
              ref={(el) => {
                lights.current[i] = el;
              }}
              color="#ffbe6b"
              intensity={0}
              distance={3.2}
              decay={1.6}
            />
          )}
        </group>
      ))}
    </>
  );
}

function Pins({
  d,
  m,
  selectedId,
  onPick,
}: {
  d: Description;
  m: Mats;
  selectedId: string | null;
  onPick: (id: string, e: ThreeEvent<MouseEvent>) => void;
}) {
  return (
    <>
      {d.pins.map((p) => {
        const s = p.id === selectedId ? 1.5 : 1;
        return (
          <group key={p.id} position={[p.x, p.y, p.z]} scale={s} onClick={(e) => onPick(p.id, e)}>
            <mesh position={[0, 0.16, 0]} material={m.pin}>
              <cylinderGeometry args={[0.012, 0.012, 0.32, 6]} />
            </mesh>
            <mesh position={[0, 0.36, 0]} material={m.pin} castShadow>
              <sphereGeometry args={[0.075, 16, 12]} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

/* ── Labels ────────────────────────────────────────────────────────────── */

/** Writes each label's screen position straight to the DOM every frame (no React re-render). */
function LabelSync({ d, layer }: { d: Description; layer: RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const el = layer.current;
    if (!el) return;
    for (const node of Array.from(el.children) as HTMLElement[]) {
      const part = d.parts.find((p) => p.id === node.dataset.id);
      if (!part) continue;
      v.set(part.x, part.top + (part.walls?.height ?? 0) + 0.15, part.z).project(camera);
      const hidden = v.z > 1;
      node.style.opacity = hidden ? "0" : "1";
      node.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`;
    }
  });
  return null;
}

/* ── Scene ─────────────────────────────────────────────────────────────── */

function Scene({
  d,
  props,
  rig,
  surface,
  dragged,
  layer,
  hoverId,
  setHoverId,
}: {
  d: Description;
  props: DollhouseProps;
  rig: RefObject<OrbitHandle | null>;
  surface: RefObject<HTMLDivElement | null>;
  dragged: RefObject<boolean>;
  layer: RefObject<HTMLDivElement | null>;
  hoverId: string | null;
  setHoverId: (id: string | null) => void;
}) {
  const m = useMaterials(props.accent ?? "#3f6b45");
  const glow = useRef(props.night ? 1 : 0);
  const full = props.quality === "full";
  const { size } = useThree();
  const selPlace = props.selection?.type === "place" ? props.selection.id : null;
  const selThing = props.selection?.type === "thing" ? props.selection.id : null;

  const pickPlace = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragged.current) return;
    props.onSelect({ type: "place", id });
  };

  return (
    <>
      <Atmosphere
        night={props.night}
        reduced={props.reduced || !full}
        glow={glow}
        extent={d.radius + 2}
        fogRange={[d.radius * 4, d.radius * 9]}
      />
      {d.parts.map((part) => (
        <PartMesh
          key={part.id}
          part={part}
          m={m}
          selected={part.id === selPlace}
          hovered={part.id === hoverId}
          shadows={full}
          animate={full && !props.reduced}
          onPick={pickPlace(part.id)}
          onHover={setHoverId}
        />
      ))}
      <Pins
        d={d}
        m={m}
        selectedId={selThing}
        onPick={(id, e) => {
          e.stopPropagation();
          if (!dragged.current) props.onSelect({ type: "thing", id });
        }}
      />
      <Lamps d={d} m={m} glow={glow} max={full ? 8 : 4} />
      <OrbitRig handle={rig} surface={surface} radius={d.radius} reduced={props.reduced} dragged={dragged} />
      <LabelSync d={d} layer={layer} />
      {full && size.width >= 900 && <Effects />}
    </>
  );
}

/**
 * The household's site plan as a cut-away 3D dollhouse: places become floors, rooms and gardens,
 * pinned things become pins, and lamps come on at night. Read-only — selection only.
 */
export function Dollhouse(props: DollhouseProps) {
  const d = useMemo(
    () => buildDollhouse(props.places, props.things, { floor: props.floor ?? null }),
    [props.places, props.things, props.floor],
  );
  const rig = useRef<OrbitHandle>(null);
  const surface = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [hoverId, setHoverId] = useState<string | null>(null);

  useImperativeHandle(props.controls, () => ({
    focusPlace: (id) => {
      const p = d.parts.find((x) => x.id === id);
      if (!p) return;
      // Trees and swing sets stand tall on a small footprint: aim at their middle and frame them looser.
      const tall = p.kind === "tree" || isSwing(p);
      const size = Math.max(p.w, p.d);
      rig.current?.focus(p.x, tall ? p.base + size * 0.9 : p.top, p.z, tall ? size * 1.8 : size);
    },
    fit: () => rig.current?.fit(),
    zoom: (f) => rig.current?.zoom(f),
    rotate: (dy, dp) => rig.current?.rotate(dy, dp),
  }));

  // Few places: label them all. Many: only the top level, plus whatever is selected or hovered.
  const selPlace = props.selection?.type === "place" ? props.selection.id : null;
  const labelled = d.parts.filter(
    (p) => d.parts.length <= 14 || p.depth === 0 || p.id === selPlace || p.id === hoverId,
  );

  return (
    <div ref={surface} className={props.className} style={{ position: "absolute", inset: 0, touchAction: "none" }}>
      <Canvas
        shadows={props.quality === "full" ? "soft" : false}
        dpr={props.quality === "full" ? [1, 1.5] : 1}
        frameloop={props.quality === "full" && !props.reduced ? "always" : "demand"}
        camera={{ fov: 30, near: 0.1, far: 400, position: [12, 12, 12] }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onPointerMissed={() => {
          if (!dragged.current) props.onSelect(null);
        }}
      >
        <Scene
          d={d}
          props={props}
          rig={rig}
          surface={surface}
          dragged={dragged}
          layer={layer}
          hoverId={hoverId}
          setHoverId={setHoverId}
        />
      </Canvas>
      <div ref={layer} aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {labelled.map((p) => (
          <span
            key={p.id}
            data-id={p.id}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              whiteSpace: "nowrap",
              font: "600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              padding: "4px 7px",
              borderRadius: 7,
              color: p.id === selPlace ? "#fff" : "var(--color-ink, #1f2622)",
              background: p.id === selPlace ? (props.accent ?? "#3f6b45") : "var(--color-card, #fbfaf6)",
              boxShadow: "0 1px 3px rgba(0,0,0,.15)",
              opacity: 0,
              transition: "background .2s",
            }}
          >
            {p.name}
          </span>
        ))}
      </div>
    </div>
  );
}
