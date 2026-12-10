"use client";

import { AnimatedHomeboxIcon } from "@homebox-ai/ui";
import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { memo, useCallback, useEffect, useRef, useState } from "react";

import { HOME, PEOPLE, SCENES, SECTIONS, type SceneId, type SectionId } from "./demo-data";
import { ThemeSwitcher } from "../(app)/theme-switcher";
import { Hero } from "./hero";
import { Capture, Places, Remind, Things, Together } from "./sections";
import { Avatar, Icon } from "./ui";

// Three.js only loads on this page, after first paint, and never on the server.
const HouseScene = dynamic(() => import("./house-scene"), { ssr: false });

function useNight() {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const t = root.getAttribute("data-theme");
      setNight(t === "dark" || (t !== "light" && mq.matches));
    };
    read();
    mq.addEventListener("change", read);
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      mq.removeEventListener("change", read);
      mo.disconnect();
    };
  }, []);
  return night;
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return "";
  const day = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

function useActiveSection() {
  const [active, setActive] = useState<SectionId>("home");
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive(hit.target.getAttribute("data-section") as SectionId);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

function Rail({ active }: { active: SectionId }) {
  return (
    <nav
      aria-label="Sections"
      className="glass fixed top-4 bottom-4 left-4 z-30 hidden w-[68px] flex-col items-center rounded-[24px] py-3 lg:flex"
    >
      <a
        href="#home"
        aria-label="Homebox, back to top"
        className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-ink"
      >
        <Icon name="home" className="text-[22px] text-surface" />
      </a>
      <ul className="mt-5 flex flex-col gap-1.5">
        {SECTIONS.map((s) => {
          const on = active === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={on ? "location" : undefined}
                className={`flex w-[56px] flex-col items-center gap-1 rounded-[14px] py-2 text-[11px] transition-colors ${
                  on ? "bg-card text-ink shadow-[0_1px_3px_rgba(0,0,0,.1)]" : "text-muted hover:text-ink"
                }`}
              >
                <Icon name={s.icon} className="text-[20px]" />
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
      <Link
        href="/login"
        className="mt-auto flex w-[56px] flex-col items-center gap-1 rounded-[14px] py-2 text-[11px] text-muted hover:text-ink"
      >
        <Icon name="login" className="text-[20px]" />
        Sign in
      </Link>
    </nav>
  );
}

function TopBar() {
  const clock = useClock();
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 bg-gradient-to-b from-surface via-surface/85 to-transparent px-4 pt-4 pb-6 lg:pl-[104px] lg:pr-6">
      <div className="pointer-events-auto flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <span className="lg:hidden">
            <AnimatedHomeboxIcon size={36} />
          </span>
          <div>
            <p className="font-serif text-[20px] leading-none text-ink">Homebox</p>
            <p className="mt-1 font-mono text-[11px] text-muted">
              Demo home
              <span className="max-sm:hidden">
                {" "}
                · {HOME.area} · {HOME.places} places · {HOME.things} things
              </span>
            </p>
          </div>
        </div>
        <p className="ml-auto hidden font-mono text-[12px] text-muted md:block xl:absolute xl:left-1/2 xl:ml-0 xl:-translate-x-1/2">
          {clock}
        </p>
        <div className="ml-auto flex items-center gap-2 xl:ml-auto">
          <div className="hidden w-[118px] sm:block" title="Day or night: light, dark or follow your system">
            <ThemeSwitcher variant="compact" />
          </div>
          <div className="glass flex h-11 w-11 items-center justify-center rounded-full sm:hidden">
            <ThemeSwitcher variant="icon" />
          </div>
          <span className="mr-1 hidden -space-x-1.5 sm:flex" aria-label="Hari and Dora share this home">
            {PEOPLE.map((p) => (
              <span key={p.name} className="rounded-full ring-2 ring-surface">
                <Avatar person={p} size={28} />
              </span>
            ))}
          </span>
          <Link
            href="/login"
            className="glass hidden min-h-11 items-center rounded-full px-4 text-[14px] text-ink sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/login?mode=sign-up"
            className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-[14px] font-medium whitespace-nowrap text-on-accent transition-colors hover:bg-accent-hover"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

// These sections take no props; memo keeps them from re-rendering whenever the active
// section or hero scene changes while you scroll.
const StaticSections = memo(function StaticSections() {
  return (
    <>
      <Places />
      <Capture />
      <Remind />
      <Things />
      <Together />
    </>
  );
});

export function Landing() {
  const reduced = useReducedMotion() ?? false;
  const night = useNight();
  const section = useActiveSection();
  const [sceneId, setSceneId] = useState<SceneId>("ask");
  const [touched, setTouched] = useState(false);
  const labelRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0]!;

  // Walk through the four scenes on its own until someone picks one.
  useEffect(() => {
    if (touched || reduced || section !== "home") return;
    const id = window.setTimeout(() => {
      const i = SCENES.findIndex((s) => s.id === sceneId);
      setSceneId(SCENES[(i + 1) % SCENES.length]!.id);
    }, 9000);
    return () => window.clearTimeout(id);
  }, [sceneId, touched, reduced, section]);

  // Arrow keys, Page Down and Space scroll the focused element, and <body> can't scroll here.
  useEffect(() => scrollerRef.current?.focus({ preventScroll: true }), []);

  const pick = useCallback((id: SceneId) => {
    setTouched(true);
    setSceneId(id);
  }, []);

  return (
    // The app locks <html>/<body> scrolling (its screens scroll inside their own panes),
    // so this page is its own full-height scroll container.
    <div
      ref={scrollerRef}
      tabIndex={-1}
      className="relative h-dvh overflow-x-hidden overflow-y-auto overscroll-y-contain bg-surface text-ink outline-none motion-safe:scroll-smooth"
    >
      {/* Soft wash behind the model so the cards have something to frost. */}
      <div
        aria-hidden
        className="fixed inset-0 bg-[radial-gradient(ellipse_at_60%_70%,var(--color-surface-soft),var(--color-surface)_65%)]"
      />
      <div aria-hidden className="fixed inset-0 max-lg:opacity-60">
        <HouseScene
          scene={sceneId}
          scrollerRef={scrollerRef}
          night={night}
          reduced={reduced}
          labelRef={labelRef}
          pinId={scene.pin}
        />
        <div
          ref={labelRef}
          className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity max-lg:hidden duration-300 will-change-transform"
        >
          <span className="glass ml-3 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {scene.pinLabel}
          </span>
        </div>
      </div>

      <Rail active={section} />
      <TopBar />

      <main className="relative z-10 px-5 sm:px-8 lg:pr-8 lg:pl-[124px]">
        <Hero scene={scene} onPick={pick} />
        <StaticSections />
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-6 text-[13px] text-muted sm:px-8 lg:pl-[124px]">
        <p>Homebox AI · the household on this page is a demo.</p>
        <p className="flex gap-4">
          <Link href="/login" className="hover:text-ink">
            Sign in
          </Link>
          <Link href="/login?mode=sign-up" className="hover:text-ink">
            Create an account
          </Link>
        </p>
      </footer>
    </div>
  );
}
