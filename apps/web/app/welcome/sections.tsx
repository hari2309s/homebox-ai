"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";

import {
  DETECTIONS,
  LABEL_COLORS,
  PLACES,
  RECEIPT,
  REMINDERS,
  THINGS,
  TIMELINE_YEARS,
  TODAY_MONTH,
  WARRANTIES,
} from "./demo-data";
import { Avatar, Card, Icon, SectionHead, personByName } from "./ui";

const MONO = "font-mono text-[11.5px] tracking-[0.08em] text-muted uppercase";

/* ── 02 Places ─────────────────────────────────────────────────────────── */

export function Places() {
  return (
    <section id="places" data-section="places" className="flex min-h-dvh flex-col justify-center gap-8 py-24">
      <SectionHead
        index="02"
        label="Places"
        title="Four places. The garage holds more than you'd think."
        body="Places hold places: the house holds the study, the study holds the desk, the desk holds drawer 2. Everything you log lands somewhere you can point at."
      />
      <div className="grid max-w-[620px] gap-3 sm:grid-cols-2">
        {PLACES.map((p, i) => (
          <Card key={p.name} delay={i * 0.06} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[16px] font-semibold text-ink">{p.name}</h3>
              <span className="text-[13px] text-muted">{p.where}</span>
            </div>
            <p className="font-serif text-[40px] leading-none text-ink">
              {p.count}
              <span className="ml-1.5 font-sans text-[14px] text-muted">things</span>
            </p>
            <div className="flex h-2 overflow-hidden rounded-full bg-border/60" aria-hidden>
              {p.mix.map((m, j) => (
                <motion.span
                  key={m.label}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${m.share * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: 0.2 + j * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  style={{ background: LABEL_COLORS[m.label] }}
                  className="h-full border-r border-card last:border-0"
                />
              ))}
            </div>
            <p className="text-[14px] text-body">{p.note}</p>
            <dl className="grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
              <div>
                <dt className={MONO}>Spots</dt>
                <dd className="text-[14px] text-ink">{p.locations}</dd>
              </div>
              <div>
                <dt className={MONO}>Warranty</dt>
                <dd className="text-[14px] text-ink">{p.warranties}</dd>
              </div>
              <div>
                <dt className={MONO}>Latest</dt>
                <dd className="truncate text-[14px] text-ink" title={p.recent}>
                  {p.recent.split(",")[0]}
                </dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Label colours">
        {Object.entries(LABEL_COLORS).map(([label, color]) => (
          <li key={label} className="flex items-center gap-1.5 text-[13px] text-muted">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── 03 Capture ────────────────────────────────────────────────────────── */

function ShelfPhoto() {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#cdbfa8]">
      {/* A drawn shelf: three planks, things sat on them. */}
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width="400" height="300" fill="#d9ccb5" />
        {[100, 200, 296].map((y) => (
          <rect key={y} x="0" y={y} width="400" height="8" fill="#9b7653" />
        ))}
        <rect x="34" y="40" width="58" height="58" rx="8" fill="#b0643f" />
        <rect x="112" y="55" width="46" height="44" rx="4" fill="#3a423d" />
        <rect x="186" y="34" width="30" height="64" rx="4" fill="#e9e8e1" />
        <rect x="222" y="34" width="30" height="64" rx="4" fill="#dfe8d6" />
        <rect x="258" y="34" width="30" height="64" rx="4" fill="#e9e8e1" />
        <rect x="306" y="46" width="64" height="52" rx="10" fill="#f6e7c4" />
        <rect x="26" y="134" width="118" height="64" rx="4" fill="#c9a273" />
        <rect x="160" y="126" width="34" height="72" rx="6" fill="#3f6b45" />
        <rect x="212" y="158" width="44" height="40" rx="8" fill="#1f2622" />
        <rect x="268" y="130" width="108" height="68" rx="4" fill="#c9a273" />
        <rect x="32" y="228" width="40" height="66" rx="8" fill="#6f8fa6" />
        <rect x="96" y="232" width="96" height="62" rx="12" fill="#2c4d31" />
        <rect x="224" y="240" width="56" height="54" rx="10" fill="#ecebe4" />
      </svg>
      {DETECTIONS.map((d, i) => {
        const [x, y, w, h] = d.box;
        const tone =
          d.confidence === "High" ? "border-accent" : d.confidence === "Medium" ? "border-warn" : "border-faint";
        return (
          <motion.div
            key={d.name}
            initial={{ opacity: 0, scale: 1.12 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 220, damping: 20 }}
            className={`absolute rounded-[6px] border-2 ${tone} ${d.keep ? "" : "border-dashed"}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
          />
        );
      })}
      <motion.span
        aria-hidden
        className="absolute inset-x-0 h-[3px] bg-accent/80 shadow-[0_0_18px_4px_rgba(63,107,69,0.45)]"
        initial={{ top: "0%", opacity: 0 }}
        whileInView={{ top: ["0%", "100%"], opacity: [0, 1, 1, 0] }}
        viewport={{ once: true }}
        transition={{ duration: 1.8, ease: "easeInOut" }}
      />
    </div>
  );
}

export function Capture() {
  const [picked, setPicked] = useState(() => new Set(DETECTIONS.filter((d) => d.keep).map((d) => d.name)));
  const toggle = (name: string) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <section
      id="capture"
      data-section="capture"
      className="flex min-h-dvh flex-col justify-center gap-8 py-24 lg:items-end"
    >
      <div className="lg:w-[620px]">
        <SectionHead
          index="03"
          label="Capture"
          title="One photo of a shelf. Eleven things, ready to file."
          body="Snap one thing, scan a whole shelf, or import a receipt as a batch. A vision model drafts; nothing is saved until you've had a look."
        />
      </div>
      <div className="grid gap-3 lg:w-[620px]">
        <Card title="Garage rack" aside={`${picked.size} of ${DETECTIONS.length} ticked`}>
          <div className="grid gap-4 sm:grid-cols-[1.15fr_1fr]">
            <ShelfPhoto />
            <ul className="flex max-h-[270px] flex-col overflow-y-auto pr-1">
              {DETECTIONS.map((d) => {
                const on = picked.has(d.name);
                return (
                  <li key={d.name}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(d.name)}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-[10px] px-1.5 text-left text-[14px] hover:bg-surface-soft/70"
                    >
                      <Icon
                        name={on ? "check_box" : "check_box_outline_blank"}
                        className={`text-[19px] ${on ? "text-accent" : "text-faint"}`}
                      />
                      <span className={`flex-1 truncate ${on ? "text-ink" : "text-muted"}`}>{d.name}</span>
                      <span className="font-mono text-[11px] text-muted uppercase">{d.confidence}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card title="Receipt" aside="3 lines found" delay={0.08}>
            <ul className="flex flex-col gap-1.5 font-mono text-[13px]">
              {RECEIPT.map((r, i) => (
                <motion.li
                  key={r.line}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.15 }}
                  className="flex justify-between gap-3 border-b border-dashed border-border pb-1.5 last:border-0"
                >
                  <span className="truncate text-ink">{r.line}</span>
                  <span className="text-muted">{r.price}</span>
                </motion.li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">Each line becomes a draft thing for you to check.</p>
          </Card>
          <Card title="Print a label" aside="QR code" delay={0.16}>
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 21 21" className="h-[76px] w-[76px] shrink-0 rounded-[6px] bg-white p-1" aria-hidden>
                {QR_DOTS.map(([x, y]) => (
                  <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#1f2622" />
                ))}
              </svg>
              <div className="min-w-0">
                <p className="font-mono text-[11.5px] text-muted uppercase">Box C · 000142</p>
                <p className="text-[14px] text-ink">Christmas lights</p>
                <p className="mt-1 text-[13px] text-muted">Scan it to open the item.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

// A fixed, decorative QR-like pattern (finder squares plus a scatter) — not a real code.
const QR_DOTS: [number, number][] = (() => {
  const dots: [number, number][] = [];
  const finder = (ox: number, oy: number) => {
    for (let x = 0; x < 7; x++)
      for (let y = 0; y < 7; y++) {
        const ring = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (ring || core) dots.push([ox + x, oy + y]);
      }
  };
  finder(0, 0);
  finder(14, 0);
  finder(0, 14);
  let seed = 7;
  for (let x = 0; x < 21; x++)
    for (let y = 0; y < 21; y++) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      seed = (seed * 9301 + 49297) % 233280;
      if (!inFinder && seed / 233280 > 0.55) dots.push([x, y]);
    }
  return dots;
})();

/* ── 04 Remind ─────────────────────────────────────────────────────────── */

export function Remind() {
  const months = TIMELINE_YEARS.length * 12;
  const pct = (m: number) => `${(m / months) * 100}%`;
  return (
    <section
      id="remind"
      data-section="remind"
      className="flex min-h-dvh flex-col justify-center gap-8 py-24 lg:items-end"
    >
      <div className="lg:w-[620px]">
        <SectionHead
          index="04"
          label="Remind"
          title="Two warranties end this month. You heard on Monday."
          body="A daily check reads your warranty dates and reminders, and says so in chat before they slip by. Turn a nudge into a reminder and give it to whoever's doing it."
        />
      </div>

      <div className="grid gap-3 lg:w-[620px]">
        <Card>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <p className="font-serif text-[64px] leading-none text-ink">
              6<span className="ml-2 font-sans text-[16px] text-muted">under warranty</span>
            </p>
            <dl className="grid flex-1 grid-cols-3 gap-4">
              {[
                ["Ending soon", "2"],
                ["This week", "3"],
                ["Service logs", "18"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className={MONO}>{k}</dt>
                  <dd className="text-[17px] text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Card>

        <Card title="Warranty cover" aside={`${TIMELINE_YEARS[0]}–${TIMELINE_YEARS.at(-1)}`} delay={0.06}>
          <div className="relative">
            <div className="ml-[130px] grid grid-cols-4 border-b border-border pb-1">
              {TIMELINE_YEARS.map((y) => (
                <span key={y} className="font-mono text-[11.5px] text-muted">
                  {y}
                </span>
              ))}
            </div>
            <ul className="mt-2 mb-6 flex flex-col gap-2.5">
              {WARRANTIES.map((w, i) => (
                <li key={w.item} className="flex items-center gap-3">
                  <span className="w-[118px] shrink-0 truncate text-[14px] text-ink" title={w.place}>
                    {w.item}
                  </span>
                  <div className="relative h-3 flex-1 rounded-full bg-border/50">
                    <motion.span
                      className="absolute inset-y-0 rounded-full"
                      style={{
                        left: pct(w.from),
                        background: w.endsSoon ? "var(--color-clay)" : "var(--color-accent)",
                        opacity: w.endsSoon ? 1 : 0.75,
                      }}
                      initial={{ width: 0 }}
                      whileInView={{ width: pct(w.to - w.from) }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.15 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <div className="pointer-events-none absolute top-0 bottom-6 ml-[130px] w-[calc(100%-130px)]" aria-hidden>
              <div
                className="absolute top-0 bottom-0 border-l border-dashed border-ink/50"
                style={{ left: pct(TODAY_MONTH) }}
              >
                <span className="absolute -bottom-6 -translate-x-1/2 font-mono text-[11px] whitespace-nowrap text-ink">
                  today
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card title="This week" aside="by who's doing it" delay={0.12}>
          <ul className="grid gap-2 sm:grid-cols-3">
            {REMINDERS.map((r) => {
              const person = personByName(r.who);
              return (
                <li
                  key={r.title}
                  className={`rounded-[14px] border-l-[3px] bg-card/70 px-3 py-2.5 ${
                    person.tone === "moss" ? "border-accent" : "border-clay"
                  }`}
                >
                  <p className="font-mono text-[11.5px] text-muted uppercase">
                    {r.day} {r.date}
                  </p>
                  <p className="mt-0.5 text-[14px] leading-snug text-ink">{r.title}</p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
                    <Avatar person={person} size={20} /> {r.who}
                  </p>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </section>
  );
}

/* ── 05 Things ─────────────────────────────────────────────────────────── */

export function Things() {
  const labels = ["All", ...Object.keys(LABEL_COLORS)];
  const [filter, setFilter] = useState("All");
  const rows = filter === "All" ? THINGS : THINGS.filter((t) => t.label === filter);
  return (
    <section id="things" data-section="things" className="flex min-h-dvh flex-col justify-center gap-8 py-24">
      <SectionHead
        index="05"
        label="Things"
        title="Everything, in one list. Serial numbers included."
        body="Model, maker, price, purchase date, insured or not — and things inside things, so the drill lives in its case and the case lives on the rack."
      />
      <div className="max-w-[720px]">
        <div
          className="glass mb-3 inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1"
          role="group"
          aria-label="Filter by label"
        >
          {labels.map((l) => {
            const count = l === "All" ? THINGS.length : THINGS.filter((t) => t.label === l).length;
            const on = l === filter;
            return (
              <button
                key={l}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(l)}
                className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] transition-colors ${
                  on ? "bg-card text-ink shadow-[0_1px_3px_rgba(0,0,0,.1)]" : "text-muted hover:text-ink"
                }`}
              >
                {l}
                <span className="font-mono text-[11px] text-faint">{count}</span>
              </button>
            );
          })}
        </div>
        <Card className="!p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-border">
                  {["Thing", "Where", "Warranty", "Added"].map((h) => (
                    <th key={h} scope="col" className={`px-4 py-3 font-normal ${MONO}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <motion.tr
                    layout
                    key={t.name}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-2.5 text-ink">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: LABEL_COLORS[t.label] }} />
                        {t.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-body">{t.place}</td>
                    <td
                      className={`px-4 py-2.5 font-mono text-[13px] ${t.warranty.startsWith("to ") && !/20\d\d/.test(t.warranty) ? "text-clay" : "text-muted"}`}
                    >
                      {t.warranty}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[13px] text-muted">{t.added}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </section>
  );
}

/* ── 06 Together ───────────────────────────────────────────────────────── */

export function Together() {
  const points: { icon: string; title: string; body: string }[] = [
    {
      icon: "group_add",
      title: "Share with one other person",
      body: "Send a link. They see and edit the whole home, and the database itself keeps everyone else out.",
    },
    {
      icon: "download",
      title: "Take it with you",
      body: "Export as JSON, a CSV spreadsheet, or a ZIP with every photo. Imports only add — they never overwrite.",
    },
    {
      icon: "install_mobile",
      title: "On your home screen",
      body: "Install it like an app on your phone or computer. It opens fast, straight to your home.",
    },
  ];
  return (
    <section id="together" data-section="together" className="flex min-h-dvh flex-col justify-center gap-10 py-24">
      <div className="mx-auto max-w-[640px] text-center">
        <p className="font-mono text-[11.5px] tracking-[0.12em] text-muted uppercase">06 · Together</p>
        <h2 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-[-0.025em] text-balance text-ink sm:text-[56px]">
          Know what you own, and where it is.
        </h2>
        <p className="mx-auto mt-4 max-w-[460px] text-[17px] text-body">
          Start with one drawer. By the weekend the whole house will answer back.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?mode=sign-up"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-[16px] font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            Make your home <Icon name="arrow_forward" className="text-[19px]" />
          </Link>
          <Link
            href="/login"
            className="glass inline-flex min-h-12 items-center rounded-full px-6 text-[16px] text-ink"
          >
            Sign in
          </Link>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-[920px] gap-3 sm:grid-cols-3">
        {points.map((p, i) => (
          <Card key={p.title} delay={i * 0.08}>
            <Icon name={p.icon} className="text-[24px] text-accent" />
            <h3 className="mt-3 text-[16px] font-semibold text-ink">{p.title}</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-body">{p.body}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
