"use client";

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Vec3 = [number, number, number];

/* ── Materials ──────────────────────────────────────────────────────────── */

export function std(color: string, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
}

export function withRepeat(map: THREE.Texture, rx: number, ry: number) {
  const t = map.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

/* ── Primitives ─────────────────────────────────────────────────────────── */

export function Box({ p, s, m, r, shadow = true }: { p: Vec3; s: Vec3; m: THREE.Material; r?: Vec3; shadow?: boolean }) {
  return (
    <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

const roundCache = new Map<string, RoundedBoxGeometry>();
export function roundGeo(s: Vec3, radius: number) {
  const key = `${s.join(",")}:${radius}`;
  let g = roundCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(radius, ...s.map((v) => v / 2 - 0.001)));
    roundCache.set(key, g);
  }
  return g;
}

/** Rounded box, for anything soft or moulded: cushions, appliances, furniture. */
export function RBox({ p, s, m, radius = 0.04, r }: { p: Vec3; s: Vec3; m: THREE.Material; radius?: number; r?: Vec3 }) {
  return <mesh position={p} rotation={r} geometry={roundGeo(s, radius)} material={m} castShadow receiveShadow />;
}

export function Cyl({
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

export function Ball({ p, r, m, s }: { p: Vec3; r: number; m: THREE.Material; s?: Vec3 }) {
  return (
    <mesh position={p} scale={s} material={m} castShadow receiveShadow>
      <icosahedronGeometry args={[r, 2]} />
    </mesh>
  );
}

