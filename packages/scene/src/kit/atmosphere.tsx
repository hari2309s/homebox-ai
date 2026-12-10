"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";

/* ── Day and night ──────────────────────────────────────────────────────── */

const DAY_BG = new THREE.Color("#f4f3ee");
const NIGHT_BG = new THREE.Color("#161b18");

/**
 * Eases the whole scene between day and night: sky and fog colour, sun, sky light and
 * reflections fade down while every lamp in the house (driven by `glow`) fades up.
 */
export function Atmosphere({
  night,
  reduced,
  glow,
  extent = 12,
  fogRange = [34, 72],
}: {
  night: boolean;
  reduced: boolean;
  glow: RefObject<number>;
  /** Half-size of the sun's shadow box, in world units. */
  extent?: number;
  /** Fog start and end distance. */
  fogRange?: [number, number];
}) {
  const { gl, scene, invalidate } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);
  const bg = useMemo(() => DAY_BG.clone(), []);
  const fog = useMemo(() => new THREE.Fog(DAY_BG.clone(), fogRange[0], fogRange[1]), [fogRange]);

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
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-far={50}
      />
    </>
  );
}

/**
 * Ambient occlusion (GTAO): soft contact shading where floors meet walls and furniture
 * meets floors — most of what makes the model read as a real space rather than boxes.
 */
export function Effects() {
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

