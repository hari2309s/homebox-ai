"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { NotificationBell } from "./notifications/notification-center";
import { ThemeSwitcher } from "./theme-switcher";

export interface TopBarMember {
  userId: string;
  name: string;
  initial: string;
  color: string;
}

interface TopBarProps {
  householdLabel: string;
  itemCount: number;
  placeCount: number;
  members: TopBarMember[];
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return "";
  const day = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

/**
 * Desktop top bar, matching the landing page: the household on the left, today's date in
 * the middle, and search, notifications, day/night and the people sharing the home on the right.
 */
export function TopBar({ householdLabel, itemCount, placeCount, members }: TopBarProps) {
  const clock = useClock();
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K jumps to search from anywhere.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const names = members.map((m) => m.name.split(" ")[0]).join(" and ");

  return (
    <header id="app-topbar" className="relative z-20 hidden shrink-0 items-center gap-4 px-6 pt-4 pb-3 lg:flex">
      <div className="min-w-0">
        <p className="truncate font-serif text-[20px] leading-none text-ink">{householdLabel}</p>
        <p className="mt-1.5 font-mono text-[11.5px] text-muted">
          {itemCount} {itemCount === 1 ? "thing" : "things"} · {placeCount} {placeCount === 1 ? "place" : "places"}
        </p>
      </div>

      <p className="ml-auto hidden font-mono text-[13.5px] whitespace-nowrap text-muted xl:block">{clock}</p>

      <div className="ml-auto flex items-center gap-2 xl:ml-4">
        <form action="/items" method="GET" role="search">
          <label className="glass flex h-11 w-[240px] items-center gap-2 rounded-full px-4 text-[15px] text-muted focus-within:ring-2 focus-within:ring-accent/40">
            <span className="material-symbols-rounded text-[19px]">search</span>
            <input
              ref={searchRef}
              name="q"
              type="search"
              placeholder="Search"
              aria-label="Search things"
              className="min-w-0 flex-1 border-none bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
            />
            <kbd className="rounded-[6px] bg-surface-soft px-1.5 py-0.5 font-mono text-[12.5px]">⌘K</kbd>
          </label>
        </form>

        <div className="glass flex h-11 w-11 items-center justify-center rounded-full">
          <NotificationBell placement="down" />
        </div>

        <div className="w-[118px]" title="Day or night: light, dark or follow your system">
          <ThemeSwitcher variant="compact" />
        </div>

        <Link
          href="/settings/household"
          aria-label={members.length > 1 ? `Household: ${names}` : "Invite someone to your household"}
          className="glass flex h-11 items-center gap-2 rounded-full pr-4 pl-1.5 text-[15px] text-ink no-underline"
        >
          <span className="flex">
            {members.slice(0, 3).map((member, i) => (
              <span
                key={member.userId}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[13.5px] font-bold text-white ring-2 ring-card"
                style={{ background: member.color, marginLeft: i === 0 ? 0 : -8 }}
              >
                {member.initial}
              </span>
            ))}
          </span>
          {members.length > 1 ? "Household" : "Invite"}
        </Link>
      </div>
    </header>
  );
}
