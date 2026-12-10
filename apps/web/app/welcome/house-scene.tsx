"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";

import type { SceneId, SectionId } from "./demo-data";
import { H, Model } from "./house-model";

type Vec3 = [number, number, number];

interface PinColors {
  pin: string;
  pinWarn: string;
  pinIdle: string;
}

const PIN_DAY: PinColors = { pin: "#3f6b45", pinWarn: "#b0643f", pinIdle: "#8d978f" };
const PIN_NIGHT: PinColors = { pin: "#9cc68f", pinWarn: "#e08a5f", pinIdle: "#58625b" };

interface PinDef {
  id: string;
  p: Vec3;
  scenes: SceneId[];
  warn?: boolean;
}

export const PINS: PinDef[] = [
  { id: "passport", p: [-1.82, H + 0.95, -1.1], scenes: ["ask"] },
  { id: "drill", p: [5.25, 1.15, -2.7], scenes: ["snap"] },
  { id: "rack", p: [5.15, 1.6, -2.7], scenes: ["scan"] },
  { id: "dishwasher", p: [-1.4, 0.95, -0.9], scenes: ["remind"], warn: true },
  { id: "boiler", p: [4.24, 1.6, -2.1], scenes: ["remind"], warn: true },
  { id: "tent", p: [-3.7, 1.55, 3.6], scenes: [] },
  { id: "laptop", p: [-2.2, H + 1.3, -1.25], scenes: ["remind"], warn: true },
];

const damp = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

function Pin({
  def,
  active,
  pal,
  t,
  index,
}: {
  def: PinDef;
  active: boolean;
  pal: PinColors;
  t: RefObject<number>;
  index: number;
}) {
  const bob = useRef<THREE.Group>(null);
  const head = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const color = active ? (def.warn ? pal.pinWarn : pal.pin) : pal.pinIdle;
  useFrame((_, dt) => {
    const now = t.current ?? 0;
    if (bob.current) bob.current.position.y = Math.sin(now * 1.4 + index * 1.7) * (active ? 0.06 : 0.025);
    if (head.current) {
      const s = head.current.scale.x;
      head.current.scale.setScalar(s + ((active ? 1.15 : 0.6) - s) * damp(dt, 6));
    }
    if (halo.current) {
      const phase = (now * 0.55) % 1;
      const ease = 1 - (1 - phase) ** 3;
      halo.current.scale.setScalar(active ? 1 + ease * 3 : 0.001);
      (halo.current.material as THREE.MeshBasicMaterial).opacity = active ? 0.5 * (1 - phase) : 0;
    }
  });
  return (
    <group position={def.p}>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.5, 6]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.9 : 0.4} />
      </mesh>
      <mesh ref={halo} position={[0, -0.49, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.1, 0.13, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={bob}>
        <mesh ref={head} scale={0.6}>
          <sphereGeometry args={[0.09, 20, 14]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 0.7 : 0.1} />
        </mesh>
      </group>
    </group>
  );
}

interface Focus {
  target: Vec3;
  dist: number;
  /** Share of the viewport the house is slid sideways, so it sits beside the text. */
  shift: number;
  yaw: number;
}

// The page's sections in scroll order; the camera blends between neighbours as you scroll.
export const ORDER: SectionId[] = ["home", "places", "capture", "remind", "things", "together"];

const FOCUS: Record<Exclude<SectionId, "home">, Focus> = {
  places: { target: [-0.4, 1.4, 0], dist: 27, shift: 0.24, yaw: -0.14 },
  capture: { target: [5.2, 0.8, -1.8], dist: 17, shift: -0.24, yaw: 0.06 },
  remind: { target: [0.6, 1.4, -1.0], dist: 26, shift: -0.24, yaw: -0.1 },
  things: { target: [-0.6, 1.2, 0], dist: 28, shift: 0.3, yaw: 0.22 },
  together: { target: [0.4, 6.4, 0], dist: 38, shift: 0, yaw: 0.34 },
};

// In the hero, each scene leans the camera toward the room it's about.
const SCENE_FOCUS: Record<SceneId, Focus> = {
  ask: { target: [-0.8, 4.5, 0.3], dist: 28, shift: 0.04, yaw: -0.06 },
  snap: { target: [1.4, 4.4, -0.8], dist: 27, shift: 0.04, yaw: 0.14 },
  scan: { target: [2.2, 4.2, -1.2], dist: 25, shift: 0.04, yaw: 0.2 },
  remind: { target: [-0.4, 4.5, 0.2], dist: 29, shift: 0.04, yaw: -0.12 },
};

const BASE_YAW = Math.PI / 4.4;
const PITCH = 0.5;

const smooth = (x: number) => x * x * (3 - 2 * x);

function focusAt(progress: number, scene: SceneId, out: Focus) {
  const i = Math.max(0, Math.min(ORDER.length - 1, Math.floor(progress)));
  const f = smooth(Math.max(0, Math.min(1, progress - i)));
  const pick = (id: SectionId) => (id === "home" ? SCENE_FOCUS[scene] : FOCUS[id]);
  const a = pick(ORDER[i]!);
  const b = pick(ORDER[Math.min(i + 1, ORDER.length - 1)]!);
  for (let k = 0; k < 3; k++) out.target[k] = a.target[k]! + (b.target[k]! - a.target[k]!) * f;
  out.dist = a.dist + (b.dist - a.dist) * f;
  out.shift = a.shift + (b.shift - a.shift) * f;
  out.yaw = a.yaw + (b.yaw - a.yaw) * f;
  return out;
}

// Sign-in and sign-up: the house sits to the left of the form and slowly turns.
const AUTH_FOCUS: Focus = { target: [0.6, 1.3, -0.4], dist: 25.5, shift: -0.2, yaw: 0 };

export type Framing = "landing" | "auth";

function Rig({
  framing,
  scene,
  progress,
  reduced,
  pointer,
  labelRef,
  pinId,
  t,
  model,
}: {
  framing: Framing;
  scene: SceneId;
  progress: RefObject<number>;
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
  labelRef?: RefObject<HTMLDivElement | null>;
  pinId: string;
  t: RefObject<number>;
  model: RefObject<THREE.Group | null>;
}) {
  const { camera, size, invalidate } = useThree();
  const goal = useRef<Focus>({ target: [0, 0, 0], dist: 0, shift: 0, yaw: 0 });
  const cur = useRef<{ target: THREE.Vector3; dist: number; shift: number; yaw: number } | null>(null);
  const look = useRef({ x: 0, y: 0 });
  const intro = useRef(reduced ? 1 : 0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => invalidate(), [scene, pinId, invalidate]);

  useFrame((_, rawDt) => {
    // Clamp so a background tab or a long frame doesn't make everything snap.
    const dt = Math.min(rawDt, 1 / 20);
    t.current = (t.current ?? 0) + dt;
    const narrow = size.width < 900;
    const g = framing === "auth" ? AUTH_FOCUS : focusAt(progress.current ?? 0, scene, goal.current);
    const goalDist = narrow ? g.dist * 1.35 : g.dist;
    const goalShift = narrow ? 0 : g.shift;

    if (!cur.current) {
      cur.current = { target: new THREE.Vector3(...g.target), dist: goalDist, shift: goalShift, yaw: g.yaw };
    }
    const c = cur.current;
    const k = reduced ? 1 : damp(dt, 2.6);
    c.target.lerp(tmp.set(...g.target), k);
    c.dist += (goalDist - c.dist) * k;
    c.shift += (goalShift - c.shift) * k;
    c.yaw += (g.yaw - c.yaw) * k;

    // Intro: the camera swings in from further out while the house rises into place.
    if (intro.current < 1) intro.current = Math.min(1, intro.current + dt / 2.4);
    const e = 1 - (1 - intro.current) ** 3;
    if (model.current) {
      model.current.position.y = -1.6 * (1 - e);
      model.current.scale.setScalar(0.9 + 0.1 * e);
    }

    // Pointer parallax, eased so the house follows the hand rather than twitching after it.
    const lk = reduced ? 0 : damp(dt, 2);
    look.current.x += ((pointer.current?.x ?? 0) - look.current.x) * lk;
    look.current.y += ((pointer.current?.y ?? 0) - look.current.y) * lk;
    const now = t.current ?? 0;
    // The landing page barely drifts; the sign-in page turns slowly, like a model on a table.
    const sway = reduced ? 0 : framing === "auth" ? Math.sin(now * 0.07) * 0.38 : Math.sin(now * 0.12) * 0.05;

    const yaw = BASE_YAW + c.yaw + sway + look.current.x * 0.09 + 0.9 * (1 - e);
    const pitch = PITCH + look.current.y * 0.035 + 0.12 * (1 - e);
    const dist = c.dist * (1 + 0.7 * (1 - e));
    camera.position.set(
      c.target.x + dist * Math.cos(pitch) * Math.sin(yaw),
      c.target.y + dist * Math.sin(pitch),
      c.target.z + dist * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(c.target);
    (camera as THREE.PerspectiveCamera).setViewOffset(
      size.width,
      size.height,
      -c.shift * size.width,
      0,
      size.width,
      size.height,
    );

    // Keep the floating DOM label pinned to the active pin while the hero is in view.
    const label = labelRef?.current;
    const pin = PINS.find((p) => p.id === pinId);
    if (label && pin) {
      tmp.set(...pin.p).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      const visible = (progress.current ?? 0) < 0.35 && e > 0.95 && tmp.z < 1;
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      label.style.opacity = visible ? "1" : "0";
    }
  });
  return null;
}

/**
 * Scroll position as a float over ORDER: 1.0 means "the places section", 1.5 halfway to
 * "capture". Each section holds its framing for the first part of its height, then hands
 * over to the next, so the house settles while you read and moves while you scroll.
 */
function useScrollProgress(scroller: RefObject<HTMLElement | null> | undefined, onChange: () => void) {
  const progress = useRef(0);
  useEffect(() => {
    const el = scroller?.current;
    if (!el) return;
    let tops: number[] = [];
    const measure = () => {
      const base = el.getBoundingClientRect().top - el.scrollTop;
      tops = ORDER.map((id) => {
        const s = document.getElementById(id);
        return s ? s.getBoundingClientRect().top - base : 0;
      });
    };
    const update = () => {
      const anchor = el.scrollTop + el.clientHeight * 0.4;
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1]! <= anchor) i++;
      const next = tops[i + 1];
      const span = next === undefined ? 1 : Math.max(1, next - tops[i]!);
      const raw = next === undefined ? 0 : (anchor - tops[i]!) / span;
      const hold = 0.45;
      progress.current = i + Math.max(0, Math.min(1, (raw - hold) / (1 - hold)));
      onChange();
    };
    measure();
    update();
    const ro = new ResizeObserver(() => {
      measure();
      update();
    });
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [scroller, onChange]);
  return progress;
}

/* ── Day and night ──────────────────────────────────────────────────────── */

const DAY_BG = new THREE.Color("#f4f3ee");
const NIGHT_BG = new THREE.Color("#161b18");

/**
 * Eases the whole scene between day and night: sky and fog colour, sun, sky light and
 * reflections fade down while every lamp in the house (driven by `glow`) fades up.
 */
function Atmosphere({ night, reduced, glow }: { night: boolean; reduced: boolean; glow: RefObject<number> }) {
  const { gl, scene, invalidate } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);
  const bg = useMemo(() => DAY_BG.clone(), []);
  const fog = useMemo(() => new THREE.Fog(DAY_BG.clone(), 34, 72), []);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.background = bg;
    scene.fog = fog;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, bg, fog]);

  useEffect(() => invalidate(), [night, invalidate]);

  useFrame((_, dt) => {
    const goal = night ? 1 : 0;
    const g = glow.current ?? 0;
    const next = reduced ? goal : g + (goal - g) * (1 - Math.exp(-Math.min(dt, 0.05) * 2.4));
    glow.current = Math.abs(next - goal) < 0.002 ? goal : next;
    const n = glow.current;
    bg.copy(DAY_BG).lerp(NIGHT_BG, n);
    fog.color.copy(bg);
    scene.environmentIntensity = 0.6 - 0.57 * n;
    gl.toneMappingExposure = 1 - 0.15 * n;
    if (sun.current) {
      sun.current.intensity = 2.3 - 2.22 * n;
      sun.current.color.setRGB(1, 0.95 - 0.25 * n, 0.87 - 0.05 * n).lerp(new THREE.Color("#9fb2d9"), n);
    }
    if (sky.current) sky.current.intensity = 0.55 - 0.5 * n;
    if (reduced && n !== goal) invalidate();
  });

  return (
    <>
      <hemisphereLight ref={sky} args={["#fff8ec", "#b9c6a8", 0.55]} />
      <directionalLight
        ref={sun}
        position={[8, 14, 6]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={50}
      />
    </>
  );
}

/**
 * Ambient occlusion (GTAO): soft contact shading where floors meet walls and furniture
 * meets floors — most of what makes the model read as a real space rather than boxes.
 */
function Effects() {
  const { gl, scene, camera, size } = useThree();
  const { composer, ao } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, size.width, size.height);
    ao.blendIntensity = 0.9;
    ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 16 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    return { composer, ao };
    // size is read once here and kept current by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
  }, [composer, gl, size.width, size.height]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((_, dt) => {
    // The camera's projection changes every frame (it's slid sideways with setViewOffset),
    // but GTAOPass only copies it on resize — keep its copies current.
    const cam = camera as THREE.PerspectiveCamera;
    ao.gtaoMaterial.uniforms.cameraProjectionMatrix!.value.copy(cam.projectionMatrix);
    ao.gtaoMaterial.uniforms.cameraProjectionMatrixInverse!.value.copy(cam.projectionMatrixInverse);
    ao.pdMaterial.uniforms.cameraProjectionMatrixInverse!.value.copy(cam.projectionMatrixInverse);
    composer.render(dt);
  }, 1);
  return null;
}

export interface HouseSceneProps {
  scene: SceneId;
  night: boolean;
  reduced: boolean;
  /** Floating DOM label for the active pin (landing page only). */
  labelRef?: RefObject<HTMLDivElement | null>;
  /** The page's scroll container; the camera follows it (landing page only). */
  scrollerRef?: RefObject<HTMLElement | null>;
  pinId?: string;
  framing?: Framing;
}

function Scene({ scene, night, reduced, labelRef, scrollerRef, pinId = "", framing = "landing" }: HouseSceneProps) {
  const pal = night ? PIN_NIGHT : PIN_DAY;
  const pointer = useRef({ x: 0, y: 0 });
  const t = useRef(0);
  const glow = useRef(night ? 1 : 0);
  const model = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const wide = useThree((s) => s.size.width >= 900);
  const progress = useScrollProgress(scrollerRef, invalidate);

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  return (
    <>
      <Atmosphere night={night} reduced={reduced} glow={glow} />
      <group ref={model}>
        <Model glow={glow} scan={scene === "scan"} t={t}>
          {PINS.map((def, i) => (
            <Pin key={def.id} def={def} active={def.scenes.includes(scene)} pal={pal} t={t} index={i} />
          ))}
        </Model>
      </group>
      <Rig
        framing={framing}
        scene={scene}
        progress={progress}
        reduced={reduced}
        pointer={pointer}
        labelRef={labelRef}
        pinId={pinId}
        t={t}
        model={model}
      />
      {/* Ambient occlusion is the expensive part; phones get the plain render. */}
      {wide && <Effects />}
    </>
  );
}

export default function HouseScene(props: HouseSceneProps) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.5]}
      frameloop={props.reduced ? "demand" : "always"}
      camera={{ fov: 26, near: 0.5, far: 120, position: [14, 12, 14] }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      fallback={null}
      aria-hidden
    >
      <Scene {...props} />
    </Canvas>
  );
}
