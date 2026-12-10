"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

import { DETECTIONS, SCENES, type Scene, type SceneId } from "./demo-data";
import { Avatar, Card, Eyebrow, Icon, personByName } from "./ui";

const ANSWER =
  "On 14 March — about three months left. The receipt is in the blue folder in the study. Want a reminder two weeks before?";

function useTyped(text: string, run: boolean) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (reduced) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          window.clearInterval(id);
          return v;
        }
        return v + 2;
      });
    }, 28);
    return () => window.clearInterval(id);
  }, [text, run, reduced]);
  return text.slice(0, n);
}

function AskCard() {
  const typed = useTyped(ANSWER, true);
  const done = typed.length >= ANSWER.length;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <p className="rounded-[16px] rounded-br-[6px] bg-inverse px-3.5 py-2 text-[15px] text-inverse-ink">
          when does the washer&rsquo;s warranty end?
        </p>
      </div>
      <div className="flex gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-selected">
          <Icon name="home" className="text-[16px] text-moss-ink" />
        </span>
        <p className="min-h-[72px] text-[15px] leading-relaxed text-body">
          {typed}
          {!done && (
            <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-ink [animation:welcome-caret_1s_steps(1)_infinite]" />
          )}
        </p>
      </div>
      <motion.div
        initial={false}
        animate={{ opacity: done ? 1 : 0, y: done ? 0 : 6 }}
        className="flex flex-wrap gap-2 pl-9.5"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[13px] text-ink">
          <Icon name="local_laundry_service" className="text-[15px] text-accent" /> Washing machine
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[13px] text-muted">
          <Icon name="verified" className="text-[15px]" /> Warranty to 14 Mar
        </span>
      </motion.div>
    </div>
  );
}

function SnapCard() {
  const fields: [string, string][] = [
    ["Name", "Cordless drill, 18V"],
    ["Label", "Tools"],
    ["Place", "Garage › Rack › Shelf 2"],
    ["Note", "Battery and charger in the case"],
  ];
  return (
    <div className="flex gap-4">
      <div className="relative flex h-[120px] w-[96px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface-soft">
        <Icon name="handyman" className="text-[44px] text-clay" />
        <motion.span
          className="absolute inset-x-0 h-[2px] bg-accent/70"
          initial={{ top: "0%" }}
          animate={{ top: ["0%", "100%", "0%"] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <dl className="grid min-w-0 flex-1 grid-cols-[52px_1fr] gap-x-3 gap-y-1.5 text-[14px]">
        {fields.map(([k, v], i) => (
          <motion.div
            key={k}
            className="contents"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.18 }}
          >
            <dt className="font-mono text-[11.5px] tracking-wide text-muted uppercase">{k}</dt>
            <dd className="truncate text-ink">{v}</dd>
          </motion.div>
        ))}
        <dd className="col-span-2 mt-1.5 flex items-center gap-2 text-[13px] text-muted">
          <Icon name="check_circle" className="text-[16px] text-accent" />
          Drafted by a vision model · saved when you confirm
        </dd>
      </dl>
    </div>
  );
}

function ScanCard() {
  const kept = DETECTIONS.filter((d) => d.keep).length;
  return (
    <div>
      <ul className="flex flex-col">
        {DETECTIONS.slice(0, 5).map((d, i) => (
          <motion.li
            key={d.name}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.1 }}
            className="flex items-center gap-2.5 border-b border-border/70 py-1.5 text-[14px] last:border-0"
          >
            <Icon
              name={d.keep ? "check_box" : "check_box_outline_blank"}
              className={`text-[18px] ${d.keep ? "text-accent" : "text-faint"}`}
            />
            <span className="flex-1 truncate text-ink">{d.name}</span>
            <span className="font-mono text-[11.5px] text-muted uppercase">{d.confidence}</span>
          </motion.li>
        ))}
      </ul>
      <p className="mt-2 text-[13px] text-muted">
        {kept} of {DETECTIONS.length} ticked · {DETECTIONS.length - 5} more below
      </p>
    </div>
  );
}

function RemindCard() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-soft">
          <Icon name="notifications" className="text-[16px] text-danger-ink" />
        </span>
        <div>
          <p className="font-mono text-[11.5px] tracking-wide text-muted uppercase">Homebox · Mon 09:00</p>
          <p className="mt-1 text-[15px] leading-relaxed text-body">
            The dishwasher&apos;s warranty ends on 2 January. Shall I set a reminder to book a check before then?
          </p>
        </div>
      </div>
      <div className="flex gap-2 pl-9.5">
        <span className="rounded-full bg-accent px-3 py-1 text-[13px] text-on-accent">Remind Dora</span>
        <span className="rounded-full border border-border px-3 py-1 text-[13px] text-muted">Not now</span>
      </div>
    </div>
  );
}

const SCENE_CARD: Record<SceneId, { title: string; aside: string; body: () => React.ReactElement }> = {
  ask: { title: "Ask", aside: "from your list", body: AskCard },
  snap: { title: "New thing", aside: "from one photo", body: SnapCard },
  scan: { title: "Room scan", aside: "Garage rack", body: ScanCard },
  remind: { title: "Chat", aside: "1 new", body: RemindCard },
};

function WarrantyRing() {
  const days = 23;
  const frac = days / 365;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <Card title="Coming up" aside="Warranties" delay={0.1}>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 128 128" className="h-[112px] w-[112px] shrink-0 -rotate-90" aria-hidden>
          <circle cx="64" cy="64" r={r} fill="none" stroke="var(--color-border)" strokeWidth="9" />
          <motion.circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke="var(--color-clay)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            whileInView={{ strokeDashoffset: c * (1 - Math.max(frac, 0.06)) }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="min-w-0">
          <p className="font-mono text-[11.5px] tracking-wide text-muted uppercase">Dishwasher</p>
          <p className="font-serif text-[40px] leading-none text-ink">
            {days}
            <span className="ml-1 font-sans text-[15px] text-muted">days</span>
          </p>
          <p className="mt-1.5 text-[13px] text-muted">Then the laptop on 31 Dec</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {["Kitchen", "Study", "Garage", "Shed"].map((p, i) => (
          <span
            key={p}
            className={`rounded-full px-2.5 py-0.5 text-[12.5px] ${i === 0 ? "bg-ink text-surface" : "text-muted"}`}
          >
            {p}
          </span>
        ))}
      </div>
    </Card>
  );
}

function RecentCard() {
  const rows: { icon: string; name: string; where: string; who: string; when: string }[] = [
    { icon: "handyman", name: "Cordless drill", where: "Garage", who: "Hari", when: "now" },
    { icon: "camping", name: "Family tent", where: "Shed", who: "Hari", when: "Sun" },
    { icon: "steps", name: "Rain boots ×5", where: "Hall", who: "Dora", when: "Sat" },
  ];
  return (
    <Card title="Recently added" aside="507 things" delay={0.2}>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 text-[14px]">
            <Icon name={r.icon} className="text-[18px] text-muted" />
            <span className="flex-1 truncate text-ink">
              {r.name} <span className="text-muted">· {r.where}</span>
            </span>
            <Avatar person={personByName(r.who)} size={22} />
            <span className="w-8 text-right font-mono text-[12px] text-muted">{r.when}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function SceneSwitcher({ scene, onPick }: { scene: SceneId; onPick: (id: SceneId) => void }) {
  return (
    <div
      role="group"
      aria-label="Show what Homebox does"
      className="glass flex gap-1 rounded-full p-1.5 shadow-[0_12px_30px_-16px_rgba(31,38,34,0.45)]"
    >
      {SCENES.map((s) => {
        const on = s.id === scene;
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(s.id)}
            className={`relative flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors sm:px-4 ${
              on ? "text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {on && (
              <motion.span
                layoutId="scene-pill"
                className="absolute inset-0 rounded-full bg-card shadow-[0_1px_3px_rgba(0,0,0,.12)]"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <Icon name={s.icon} className="relative text-[18px]" />
            <span className="relative">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Hero({ scene, onPick }: { scene: Scene; onPick: (id: SceneId) => void }) {
  const Body = SCENE_CARD[scene.id].body;
  return (
    <section id="home" data-section="home" className="relative flex min-h-dvh flex-col pt-24 pb-8 lg:pt-28">
      <div className="grid flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="max-w-[720px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={scene.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <Eyebrow dot>{scene.eyebrow}</Eyebrow>
              <h1 className="mt-4 text-[38px] leading-[1.03] font-semibold tracking-[-0.03em] text-balance sm:text-[54px] lg:text-[60px]">
                <span className="text-ink">{scene.lead}</span>
                <br />
                <span className="text-faint">{scene.follow}</span>
              </h1>
              <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-body">{scene.body}</p>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                {scene.status.map((s) => (
                  <li key={s.who} className="flex items-center gap-2 text-[14px] text-muted">
                    <Avatar person={personByName(s.who)} />
                    <span>
                      <span className="text-ink">{s.who}</span> · {s.what}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-[34vh] flex flex-col gap-3 lg:mt-0">
          <motion.div layout className="glass overflow-hidden rounded-[22px] p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-[15px] font-semibold text-ink">{SCENE_CARD[scene.id].title}</h3>
              <span className="text-[13px] text-muted">{SCENE_CARD[scene.id].aside}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={scene.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
              >
                <Body />
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <div className="hidden lg:contents">
            <WarrantyRing />
            <RecentCard />
          </div>
        </div>
      </div>

      <div className="sticky bottom-5 z-20 mt-8 flex justify-center lg:justify-start lg:pl-[calc(50%-220px)]">
        <SceneSwitcher scene={scene.id} onPick={onPick} />
      </div>
    </section>
  );
}
