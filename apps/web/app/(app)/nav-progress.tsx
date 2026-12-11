"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const START_EVENT = "homebox:nav-start";
/** Gives up after this long, so a navigation that never lands can't leave the bar up. */
const GIVE_UP_MS = 20_000;

/** For navigations started in code (router.push/replace) rather than by clicking a link. */
export function startNavProgress() {
  window.dispatchEvent(new Event(START_EVENT));
}

function isInternalNavigation(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  // Links whose own handler decides whether to navigate start the bar themselves.
  if (anchor.hasAttribute("data-nav-manual")) return false;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin) return false;
  // Same page (or just a #hash on it): nothing will load.
  return url.pathname !== location.pathname || url.search !== location.search;
}

/**
 * A thin bar across the top from the moment a link is clicked until the next screen is in,
 * with the page dimmed underneath once it takes longer than a moment. Server pages can take a
 * while to render, and changing only the query string (picking a thing on the list) never shows
 * a loading.tsx, so without this a click looked like it did nothing.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const start = () => setActive(true);
    const onClick = (event: MouseEvent) => {
      if (isInternalNavigation(event)) start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
    };
  }, []);

  // The new screen is in.
  useEffect(() => setActive(false), [pathname, search]);

  useEffect(() => {
    const root = document.documentElement;
    if (!active) {
      delete root.dataset.navigating;
      return;
    }
    root.dataset.navigating = "";
    const id = window.setTimeout(() => setActive(false), GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, [active]);

  return (
    <div
      aria-hidden
      className="nav-progress pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]"
      data-active={active ? "" : undefined}
    >
      <span className="block h-full bg-accent" />
    </div>
  );
}
