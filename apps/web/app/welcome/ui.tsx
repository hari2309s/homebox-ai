"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

import { PEOPLE, type Person } from "./demo-data";

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`material-symbols-rounded leading-none ${className}`}>
      {name}
    </span>
  );
}

export function Card({
  title,
  aside,
  children,
  className = "",
  delay = 0,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 140, damping: 22, delay }}
      className={`glass rounded-[22px] p-5 ${className}`}
    >
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {aside && <div className="text-[13px] text-muted">{aside}</div>}
        </div>
      )}
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children, dot = false }: { children: ReactNode; dot?: boolean }) {
  return (
    <p className="flex items-center gap-2 font-mono text-[11.5px] tracking-[0.12em] text-muted uppercase">
      {dot && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-50 motion-reduce:hidden" />
          <span className="relative h-2 w-2 rounded-full bg-accent" />
        </span>
      )}
      {children}
    </p>
  );
}

export function Avatar({ person, size = 26 }: { person: Person; size?: number }) {
  const tone = person.tone === "moss" ? "bg-selected text-moss-ink" : "bg-danger-soft text-danger-ink";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-medium ${tone}`}
      style={{ width: size, height: size }}
    >
      {person.initials}
    </span>
  );
}

export function personByName(name: string) {
  return PEOPLE.find((p) => p.name === name) ?? PEOPLE[0]!;
}

/** Section opener: numbered eyebrow, two-sentence headline, short body. */
export function SectionHead({
  index,
  label,
  title,
  body,
}: {
  index: string;
  label: string;
  title: string;
  body: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", stiffness: 120, damping: 22 }}
      className="max-w-[560px]"
    >
      <Eyebrow>
        {index} · {label}
      </Eyebrow>
      <h2 className="mt-3 text-[34px] leading-[1.08] font-semibold tracking-[-0.02em] text-balance text-ink sm:text-[44px]">
        {title}
      </h2>
      <p className="mt-4 max-w-[480px] text-[16px] leading-relaxed text-body">{body}</p>
    </motion.div>
  );
}
