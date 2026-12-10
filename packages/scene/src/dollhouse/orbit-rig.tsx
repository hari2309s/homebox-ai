"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import * as THREE from "three";

export interface OrbitHandle {
  /** Fly to a spot (world centre and size of what to frame). */
  focus: (x: number, y: number, z: number, size: number) => void;
  fit: () => void;
  zoom: (factor: number) => void;
  rotate: (dYaw: number, dPitch: number) => void;
}

interface Orbit {
  yaw: number;
  pitch: number;
  dist: number;
  target: THREE.Vector3;
}

const MIN_PITCH = 0.32;
const MAX_PITCH = 1.38;

/**
 * Small orbit camera: drag to turn, wheel or pinch to zoom, damped. Never dips under the ground.
 * Pointer input is read from `surface` (the element wrapping the canvas) so the app keeps its own
 * click handling; `dragged` tells picking to ignore the click that ends a drag.
 */
export function OrbitRig({
  handle,
  surface,
  radius,
  reduced,
  dragged,
}: {
  handle: Ref<OrbitHandle>;
  surface: RefObject<HTMLElement | null>;
  radius: number;
  reduced: boolean;
  dragged: RefObject<boolean>;
}) {
  const { camera, invalidate } = useThree();
  const fitDist = Math.max(8, radius * 2.7);
  const home = (): Orbit => ({ yaw: Math.PI / 4.2, pitch: 0.82, dist: fitDist, target: new THREE.Vector3(0, 0.3, 0) });
  const goal = useRef<Orbit>(home());
  const now = useRef<Orbit>(home());

  const clamp = () => {
    const g = goal.current;
    g.pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, g.pitch));
    g.dist = Math.min(fitDist * 2.2, Math.max(2.5, g.dist));
    invalidate();
  };

  useImperativeHandle(handle, () => ({
    focus: (x, y, z, size) => {
      goal.current.target.set(x, y, z);
      goal.current.dist = Math.max(4, size * 2.4 + 2.5);
      clamp();
    },
    fit: () => {
      const h = home();
      goal.current.target.copy(h.target);
      goal.current.dist = h.dist;
      goal.current.pitch = h.pitch;
      clamp();
    },
    zoom: (f) => {
      goal.current.dist /= f;
      clamp();
    },
    rotate: (dy, dp) => {
      goal.current.yaw += dy;
      goal.current.pitch += dp;
      clamp();
    },
  }));

  // A new plan size re-frames the whole drawing.
  useEffect(() => {
    goal.current.dist = fitDist;
    clamp();
  }, [fitDist]);

  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const pts = new Map<number, { x: number; y: number }>();
    let travel = 0;
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-scene-ui]")) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      travel = 0;
      dragged.current = false;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      }
    };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      travel += Math.abs(dx) + Math.abs(dy);
      if (travel > 5) dragged.current = true;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinch > 0) goal.current.dist *= pinch / d;
        pinch = d;
      } else {
        goal.current.yaw -= dx * 0.006;
        goal.current.pitch += dy * 0.005;
      }
      clamp();
    };
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      goal.current.dist *= Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0012));
      clamp();
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [surface]);

  useFrame((_, dt) => {
    const g = goal.current;
    const c = now.current;
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 7);
    c.yaw += (g.yaw - c.yaw) * k;
    c.pitch += (g.pitch - c.pitch) * k;
    c.dist += (g.dist - c.dist) * k;
    c.target.lerp(g.target, k);
    const cp = Math.cos(c.pitch);
    camera.position.set(
      c.target.x + Math.sin(c.yaw) * cp * c.dist,
      c.target.y + Math.sin(c.pitch) * c.dist,
      c.target.z + Math.cos(c.yaw) * cp * c.dist,
    );
    camera.lookAt(c.target);
    const moving =
      Math.abs(g.yaw - c.yaw) + Math.abs(g.pitch - c.pitch) + Math.abs(g.dist - c.dist) + g.target.distanceTo(c.target);
    if (moving > 1e-3) invalidate();
  });

  return null;
}
