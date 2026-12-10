"use client";

import { useEffect, useState } from "react";

/** True while the page is showing its dark theme — explicit choice, OS setting or clock. */
export function useNight() {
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
