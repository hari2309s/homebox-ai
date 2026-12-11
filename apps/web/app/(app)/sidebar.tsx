"use client";

import { AnimatedHomeboxIcon } from "@homebox-ai/ui";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent } from "react";

import { isActive, PRIMARY_LINKS, TOOL_LINKS, type NavLink } from "./nav-links";
import { LogoutButton } from "./logout-button";

// Loaded on demand so the barcode library stays out of every page's bundle.
const ScanModal = dynamic(() => import("./scan/scan-modal"), { ssr: false });

interface SidebarProps {
  dueCount: number;
  unreadChatCount: number;
}

const ACTIVE_PILL = "absolute inset-0 bg-card shadow-[0_1px_3px_rgba(31,38,34,.12)]";
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

/**
 * Desktop navigation: a floating frosted rail, as on the landing page. The four main
 * sections show an icon and a label; tools are icon-only, named in a hover/focus label.
 * Search, notifications, theme and the household live in the top bar.
 */
export function Sidebar({ dueCount, unreadChatCount }: SidebarProps) {
  const pathname = usePathname();
  const [scanning, setScanning] = useState(false);

  // Things waiting for you get a dot (reminders due, unread nudges in chat).
  const waiting: Record<string, number> = { "/calendar": dueCount, "/chat": unreadChatCount };

  function onScanClick(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setScanning(true);
  }

  function main(link: NavLink) {
    const active = isActive(pathname, link.href);
    const count = waiting[link.href] ?? 0;
    return (
      <li key={link.href}>
        <Link
          href={link.href}
          aria-current={active ? "page" : undefined}
          aria-label={count > 0 ? `${link.label}, ${count} waiting` : undefined}
          className={`relative flex w-[60px] flex-col items-center gap-1 rounded-[16px] py-2 text-[11.5px] [@media(max-height:820px)]:py-1.5 no-underline transition-colors ${
            active ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {active && (
            <motion.span layoutId="rail-active" className={`${ACTIVE_PILL} rounded-[16px]`} transition={SPRING} />
          )}
          <span className="relative">
            <span
              className="material-symbols-rounded text-[22px] leading-none"
              style={{ fontVariationSettings: active ? "'FILL' 1" : undefined }}
            >
              {link.icon}
            </span>
            {count > 0 && <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-clay ring-2 ring-card" />}
          </span>
          <span className="relative">{link.label}</span>
        </Link>
      </li>
    );
  }

  function tool(link: NavLink) {
    const active = isActive(pathname, link.href);
    return (
      <li key={link.href}>
        <Link
          href={link.href}
          aria-label={link.label}
          aria-current={active ? "page" : undefined}
          onClick={link.href === "/scan" ? onScanClick : undefined}
          data-nav-manual={link.href === "/scan" ? "" : undefined}
          className={`group relative flex h-11 w-11 items-center justify-center rounded-[14px] no-underline [@media(max-height:820px)]:h-9 transition-colors ${
            active ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {active && (
            <motion.span layoutId="rail-active" className={`${ACTIVE_PILL} rounded-[14px]`} transition={SPRING} />
          )}
          <span
            className="material-symbols-rounded relative text-[20px] leading-none"
            style={{ fontVariationSettings: active ? "'FILL' 1" : undefined }}
          >
            {link.icon}
          </span>
          <span
            aria-hidden
            className="pointer-events-none absolute left-full z-50 ml-3 rounded-full bg-inverse px-2.5 py-1 text-[14.5px] whitespace-nowrap text-inverse-ink opacity-0 shadow-card transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {link.label}
          </span>
        </Link>
      </li>
    );
  }

  return (
    <nav
      id="app-sidebar"
      aria-label="Main"
      className="glass fixed top-4 bottom-4 left-4 z-30 hidden w-[76px] flex-col items-center rounded-[26px] py-3 lg:flex [@media(max-height:700px)]:overflow-y-auto"
    >
      <Link
        href="/"
        aria-label="Homebox home"
        className="mb-3 flex shrink-0 no-underline [@media(max-height:820px)]:mb-1.5"
      >
        <AnimatedHomeboxIcon size={44} />
      </Link>
      <ul className="flex flex-col gap-1">{PRIMARY_LINKS.map(main)}</ul>
      <span aria-hidden className="my-3 h-px w-8 shrink-0 bg-border" />
      <ul className="flex flex-col items-center gap-0.5 [@media(max-height:820px)]:gap-0">{TOOL_LINKS.map(tool)}</ul>
      <div className="mt-auto flex shrink-0 flex-col items-center pt-3">
        <LogoutButton />
      </div>
      {scanning && <ScanModal onClose={() => setScanning(false)} />}
    </nav>
  );
}
