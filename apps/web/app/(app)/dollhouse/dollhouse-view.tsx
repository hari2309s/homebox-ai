"use client";

import type { DollhouseControls, DollhouseSelection } from "@homebox-ai/scene";
import { useNight } from "@homebox-ai/scene/use-night";
import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

import { floorLabel, insideBuilding, type PlacedPlace } from "../../../lib/plan-layout";
import type { PlanThing } from "../plan-canvas";

// Three.js only loads once the 3D view is actually shown (and, on phones, once it's been asked for).
const Dollhouse = dynamic(() => import("@homebox-ai/scene").then((m) => m.Dollhouse), {
  ssr: false,
  loading: () => <Note icon="view_in_ar" text="Building your home in 3D…" />,
});

const ASKED_KEY = "homebox:3d-ok";

function Note({ icon, text, children }: { icon: string; text: string; children?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
      <span aria-hidden className="material-symbols-rounded text-[32px] text-muted">
        {icon}
      </span>
      <p className="m-0 max-w-xs text-[15px] text-body">{text}</p>
      {children}
    </div>
  );
}

const BUTTON =
  "cursor-pointer rounded-[10px] border-none bg-accent px-4 py-[10px] text-[14.5px] font-semibold text-on-accent";

type Gate = "checking" | "ask" | "no-webgl" | "ready";

function useGate(): [Gate, () => void] {
  const [gate, setGate] = useState<Gate>("checking");
  useEffect(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return setGate("no-webgl");
    const phone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
    setGate(phone && localStorage.getItem(ASKED_KEY) !== "1" ? "ask" : "ready");
  }, []);
  return [
    gate,
    () => {
      localStorage.setItem(ASKED_KEY, "1");
      setGate("ready");
    },
  ];
}

/**
 * The plan as a 3D "look around" view. Shares the plan's places, things and selection; editing
 * stays on the 2D plan. Phones are asked first, since the 3D view costs battery.
 */
export function DollhouseView({
  places,
  things,
  selection,
  onSelect,
  onBack,
  controls,
  viewSwitch,
}: {
  places: PlacedPlace[];
  things: PlanThing[];
  selection: DollhouseSelection;
  onSelect: (selection: DollhouseSelection) => void;
  onBack: () => void;
  controls: RefObject<DollhouseControls | null>;
  viewSwitch: ReactNode;
}) {
  const [gate, allow] = useGate();
  const night = useNight();
  const reduced = useReducedMotion() ?? false;
  const [listOpen, setListOpen] = useState(false);
  const [floor, setFloor] = useState<number | null>(null);
  const floors = [...new Set(places.filter((p) => insideBuilding(places, p)).map((p) => p.floor).concat(0))].sort(
    (a, b) => a - b,
  );
  const [accent, setAccent] = useState("#3f6b45");
  const [phone, setPhone] = useState(false);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccent(getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#3f6b45");
    setPhone(window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024);
  }, [night]);

  // Choosing a place from anywhere (list, side panel, the 3D view itself) brings the camera to it.
  const selectedPlaceId = selection?.type === "place" ? selection.id : null;
  useEffect(() => {
    if (selectedPlaceId) controls.current?.focusPlace(selectedPlaceId);
  }, [selectedPlaceId, controls]);

  const ordered = [...places].sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name));
  const tree: PlacedPlace[] = [];
  const visit = (parentId: string | null) => {
    for (const p of ordered.filter((x) => x.parentId === parentId)) {
      tree.push(p);
      visit(p.id);
    }
  };
  visit(null);
  for (const p of ordered) if (!tree.includes(p)) tree.push(p);

  return (
    <div
      ref={surface}
      tabIndex={0}
      role="application"
      aria-label="3D view of your plan. Drag to turn, scroll to zoom, arrow keys turn, plus and minus zoom. Choose a place from the Places list."
      onKeyDown={(e) => {
        const c = controls.current;
        if (!c) return;
        if (e.key === "ArrowLeft") c.rotate(-0.15, 0);
        else if (e.key === "ArrowRight") c.rotate(0.15, 0);
        else if (e.key === "ArrowUp") c.rotate(0, 0.1);
        else if (e.key === "ArrowDown") c.rotate(0, -0.1);
        else if (e.key === "+" || e.key === "=") c.zoom(1.25);
        else if (e.key === "-") c.zoom(0.8);
        else if (e.key === "0") c.fit();
        else return;
        e.preventDefault();
      }}
      className="relative h-full w-full select-none overflow-hidden rounded-[18px] bg-(--plan-ground) outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {gate === "ready" && places.length > 0 && (
        <Dollhouse
          className="absolute inset-0"
          places={places}
          things={things}
          selection={selection}
          onSelect={onSelect}
          night={night}
          reduced={reduced}
          quality={phone ? "light" : "full"}
          floor={floor}
          controls={controls}
          accent={accent}
        />
      )}

      {gate === "ready" && places.length === 0 && (
        <Note icon="map" text="Draw your first place on the plan, and it appears here in 3D.">
          <button type="button" onClick={onBack} className={BUTTON}>
            Draw on the plan
          </button>
        </Note>
      )}
      {gate === "ask" && (
        <Note icon="view_in_ar" text="See your home in 3D. It uses more battery than the plan.">
          <button type="button" onClick={allow} className={BUTTON}>
            View in 3D
          </button>
        </Note>
      )}
      {gate === "no-webgl" && (
        <Note icon="view_in_ar" text="This browser can't show 3D. The plan has everything the 3D view would.">
          <button type="button" onClick={onBack} className={BUTTON}>
            Back to plan
          </button>
        </Note>
      )}

      {/* Places list: choose a place without pointing at it */}
      {gate === "ready" && places.length > 0 && (
        <div data-scene-ui className="absolute left-3 top-3 z-[80] flex max-h-[calc(100%-24px)] flex-col">
          <button
            type="button"
            aria-expanded={listOpen}
            onClick={() => setListOpen(!listOpen)}
            className="flex cursor-pointer items-center gap-1 self-start rounded-[10px] border border-border bg-card px-[10px] py-[7px] text-[13.5px] font-semibold text-ink shadow-[0_1px_3px_rgba(31,38,34,.12)]"
          >
            <span aria-hidden className="material-symbols-rounded text-[18px]">
              list
            </span>
            Places
          </button>
          {listOpen && (
            <ul
              aria-label="Places"
              className="m-0 mt-2 w-[220px] list-none overflow-y-auto rounded-[12px] border border-border bg-card p-1 shadow-[0_4px_14px_rgba(31,38,34,.12)]"
            >
              {tree.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-current={selectedPlaceId === p.id}
                    onClick={() => onSelect({ type: "place", id: p.id })}
                    style={{ paddingLeft: 10 + p.depth * 14 }}
                    className={`w-full cursor-pointer truncate rounded-[8px] border-none py-[7px] pr-2 text-left text-[14.5px] ${
                      selectedPlaceId === p.id ? "bg-selected font-semibold text-ink" : "bg-transparent text-body hover:bg-surface-soft"
                    }`}
                  >
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div data-scene-ui className="absolute right-3 top-3 z-[80]">
        {viewSwitch}
      </div>

      {/* Floors: lift off the storeys above the one you want to look into */}
      {gate === "ready" && floors.length > 1 && (
        <div
          data-scene-ui
          role="radiogroup"
          aria-label="Floors shown"
          className="absolute bottom-3 left-3 z-[80] flex rounded-[10px] border border-border bg-card p-[3px] shadow-[0_1px_3px_rgba(31,38,34,.12)]"
        >
          {[null, ...[...floors].reverse()].map((f) => (
            <button
              key={f ?? "all"}
              type="button"
              role="radio"
              aria-checked={floor === f}
              onClick={() => setFloor(f)}
              className={`cursor-pointer rounded-[8px] border-none px-[9px] py-[5px] text-[13.5px] font-semibold ${
                floor === f ? "bg-selected text-ink" : "bg-transparent text-muted hover:text-ink"
              }`}
            >
              {f === null ? "All" : floorLabel(f)}
            </button>
          ))}
        </div>
      )}

      {gate === "ready" && places.length > 0 && (
        <div
          data-scene-ui
          className="absolute bottom-3 right-3 z-[80] flex flex-col overflow-hidden rounded-[10px] border border-border bg-card"
        >
          {(
            [
              ["add", "Zoom in", () => controls.current?.zoom(1.25)],
              ["remove", "Zoom out", () => controls.current?.zoom(0.8)],
              ["fit_screen", "Fit home", () => controls.current?.fit()],
            ] as const
          ).map(([icon, label, action], i) => (
            <button
              key={icon}
              type="button"
              onClick={action}
              aria-label={label}
              title={label}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center border-none bg-transparent text-ink hover:bg-surface-soft ${i > 0 ? "border-t border-solid border-border/60" : ""}`}
            >
              <span aria-hidden className="material-symbols-rounded text-[20px]">
                {icon}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
