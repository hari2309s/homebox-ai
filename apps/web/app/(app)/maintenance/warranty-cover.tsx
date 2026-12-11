"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface CoverItem {
  id: string;
  name: string;
  purchaseDate: string | null;
  warrantyExpires: string | null;
}

const DAY = 86_400_000;
const SOON_DAYS = 60;
const MAX_ROWS = 8;
const MONO = "font-mono text-[11.5px] tracking-[0.08em] text-muted uppercase";

const time = (key: string) => new Date(`${key}T00:00:00`).getTime();

/**
 * The landing's "Warranty cover" timeline, from the household's own dates: one bar per thing from
 * purchase (or two years before the end, when the purchase date isn't known) to the warranty's end.
 */
export function WarrantyCover({ items }: { items: CoverItem[] }) {
  const reduced = useReducedMotion() ?? false;
  // Drawn after mount: the bars and the "today" line depend on the visitor's clock, not the server's.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  if (now === null) return null;
  const covered = items
    .filter((i): i is CoverItem & { warrantyExpires: string } => !!i.warrantyExpires)
    .map((i) => {
      const end = time(i.warrantyExpires);
      const start = i.purchaseDate ? Math.min(time(i.purchaseDate), end) : end - 730 * DAY;
      return { ...i, start, end, days: Math.ceil((end - now) / DAY) };
    });
  if (covered.length === 0) return null;

  const active = covered.filter((c) => c.days >= 0);
  const soon = active.filter((c) => c.days <= SOON_DAYS);
  const ended = covered.filter((c) => c.days < 0 && new Date(c.end).getFullYear() === new Date(now).getFullYear());
  // Still-running warranties first, the nearest end first; then the ones that just ended.
  const rows = [
    ...active.sort((a, b) => a.end - b.end),
    ...covered.filter((c) => c.days < 0).sort((a, b) => b.end - a.end),
  ].slice(0, MAX_ROWS);

  const firstYear = Math.max(
    new Date(Math.min(...rows.map((r) => r.start))).getFullYear(),
    new Date(now).getFullYear() - 3,
  );
  const lastYear = Math.min(
    new Date(Math.max(...rows.map((r) => r.end))).getFullYear(),
    new Date(now).getFullYear() + 4,
  );
  const from = new Date(firstYear, 0, 1).getTime();
  const to = new Date(lastYear + 1, 0, 1).getTime();
  const pct = (t: number) => `${((Math.min(Math.max(t, from), to) - from) / (to - from)) * 100}%`;
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);

  return (
    <section aria-labelledby="warranty-cover" className="panel rounded-[22px] flex flex-col gap-5 p-5">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <p className="m-0 font-serif text-[56px] leading-none text-ink">
          {active.length}
          <span className="ml-2 font-sans text-[16px] text-muted">under warranty</span>
        </p>
        <dl className="m-0 grid flex-1 grid-cols-2 gap-4">
          <div>
            <dt className={MONO}>Ending in {SOON_DAYS} days</dt>
            <dd className="m-0 text-[17px] text-ink">{soon.length}</dd>
          </div>
          <div>
            <dt className={MONO}>Ended this year</dt>
            <dd className="m-0 text-[17px] text-ink">{ended.length}</dd>
          </div>
        </dl>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <h2 id="warranty-cover" className="m-0 text-[17px] font-semibold text-ink">
            Warranty cover
          </h2>
          <span className={MONO}>
            {firstYear}–{lastYear}
          </span>
        </div>
        <div className="relative mt-3">
          <div className="ml-[150px] flex border-b border-border pb-1">
            {years.map((y) => (
              <span key={y} className="flex-1 font-mono text-[11.5px] text-muted">
                {y}
              </span>
            ))}
          </div>
          <ul className="m-0 mt-2 mb-6 flex list-none flex-col gap-2.5 p-0">
            {rows.map((r, i) => {
              const tone =
                r.days < 0 ? "var(--color-faint)" : r.days <= SOON_DAYS ? "var(--color-clay)" : "var(--color-accent)";
              const label =
                r.days < 0
                  ? `ended ${new Date(r.end).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
                  : `to ${new Date(r.end).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
              return (
                <li key={r.id} className="flex items-center gap-3">
                  <Link
                    href={`/items/${r.id}`}
                    className="w-[138px] shrink-0 truncate text-[15px] text-ink no-underline hover:underline"
                    title={`${r.name}, ${label}`}
                  >
                    {r.name}
                  </Link>
                  <div
                    className="relative h-3 flex-1 rounded-full bg-border/50"
                    role="img"
                    aria-label={`${r.name}: warranty ${label}`}
                  >
                    <motion.span
                      className="absolute inset-y-0 rounded-full"
                      style={{ left: pct(r.start), background: tone, opacity: r.days > SOON_DAYS ? 0.75 : 1 }}
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `calc(${pct(r.end)} - ${pct(r.start)})` }}
                      transition={{ duration: 1, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="pointer-events-none absolute top-0 bottom-6 ml-[150px] w-[calc(100%-150px)]" aria-hidden>
            <div className="absolute top-0 bottom-0 border-l border-dashed border-ink/50" style={{ left: pct(now) }}>
              <span className="absolute -bottom-6 -translate-x-1/2 font-mono text-[11.5px] whitespace-nowrap text-ink">
                today
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
