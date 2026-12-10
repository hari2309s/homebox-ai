"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

import { applyTheme, getStoredTheme, showTheme, timeOfDayTheme } from "../../lib/theme";
import { softwareGL } from "@homebox-ai/scene/software-gl";
import { useNight } from "@homebox-ai/scene/use-night";

// Three.js loads after the form is on screen, and never on the server.
const HouseScene = dynamic(() => import("../welcome/house-scene"), { ssr: false });

/**
 * With no explicit theme choice, sign-in follows the visitor's clock: day from 07:00, night
 * from 19:00, re-checked every minute so an open tab fades into evening. The choice is shown,
 * not stored, and the user's own setting is put back on the way out.
 */
function useClockTheme() {
  useEffect(() => {
    if (getStoredTheme() !== "system") return;
    const apply = () => showTheme(timeOfDayTheme());
    apply();
    const id = window.setInterval(apply, 60_000);
    return () => {
      window.clearInterval(id);
      applyTheme(getStoredTheme());
    };
  }, []);
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  useClockTheme();
  const night = useNight();
  const reduced = useReducedMotion() ?? false;
  // Without a real GPU the house would be drawn on the CPU and slow the form itself; skip it.
  const [scene, setScene] = useState(false);
  useEffect(() => setScene(!softwareGL()), []);

  return (
    <div className="relative h-dvh overflow-hidden bg-surface">
      {/* The family's house from the landing page, turning slowly — lamps on after dark. */}
      {scene && (
        <div aria-hidden className="fixed inset-0 max-lg:opacity-30">
          <HouseScene scene="ask" night={night} reduced={reduced} framing="auth" />
        </div>
      )}
      <div className="relative z-10 h-full lg:flex lg:items-center lg:justify-end lg:pr-[5vw]">
        <div className="h-full lg:glass lg:h-[calc(100dvh-48px)] lg:max-h-[860px] lg:w-[480px] lg:overflow-hidden lg:rounded-[28px]">
          {children}
        </div>
      </div>
    </div>
  );
}
