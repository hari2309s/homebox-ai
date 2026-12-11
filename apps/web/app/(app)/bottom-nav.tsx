"use client";

import { createPortal } from "react-dom";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { CHAT_LINK, HOME_LINK, isActive, ITEMS_LINK, PRIMARY_LINKS, SEASONS_LINK, TOOL_LINKS, type NavLink } from "./nav-links";

const TILE_STYLE: Record<string, { bg: string; color: string }> = {
  "/calendar": { bg: "#dfe8d6", color: "#3f6b45" },
  "/locations": { bg: "#dfe8d6", color: "#3f6b45" },
  "/labels": { bg: "#f6dde5", color: "#7a2f47" },
  "/capture": { bg: "#dfe8d6", color: "#3f6b45" },
  "/room-scan": { bg: "#dfe8d6", color: "#3f6b45" },
  "/receipts": { bg: "#ecdccd", color: "#b0643f" },
  "/scan": { bg: "#e7e1d0", color: "#5a4f33" },
  "/maintenance": { bg: "#f6e7c4", color: "#6b4e10" },
  "/settings": { bg: "#e9e8e1", color: "#1f2622" },
};

function NavIcon({ name, filled, className }: { name: string; filled?: boolean; className?: string }) {
  return (
    <span
      className={className}
      style={{ fontFamily: "'Material Symbols Rounded'", fontSize: 24, fontVariationSettings: filled ? "'FILL' 1" : undefined }}
    >
      {name}
    </span>
  );
}

export interface BottomNavMember {
  userId: string;
  name: string;
  initial: string;
  color: string;
}

interface BottomNavProps {
  unreadChatCount?: number;
  userName?: string;
  householdLabel?: string;
  members?: BottomNavMember[];
}

export function BottomNav({ unreadChatCount = 0, userName, householdLabel, members = [] }: BottomNavProps) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

  const activeToolLink = TOOL_LINKS.find((link) => isActive(pathname, link.href));
  const primaryLinks = activeToolLink ? [HOME_LINK, ITEMS_LINK, CHAT_LINK, activeToolLink] : PRIMARY_LINKS;
  const moreLinks = activeToolLink
    ? [SEASONS_LINK, ...TOOL_LINKS.filter((l) => l.href !== activeToolLink.href)]
    : TOOL_LINKS;

  function renderLink({ href, label, icon }: NavLink) {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className="relative flex min-w-16 flex-1 flex-col items-center gap-[3px] pt-[9px] pb-[9px]"
      >
        {active && (
          <motion.span
            layoutId="bottom-nav-pill"
            className="absolute inset-x-1 inset-y-1.5 rounded-[18px] bg-card shadow-[0_1px_3px_rgba(31,38,34,.12)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        <motion.span
          className="relative"
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 400, damping: 17 }}
        >
          <NavIcon name={icon} filled={active} className={active ? "text-ink" : "text-muted"} />
          {href === "/chat" && unreadChatCount > 0 && (
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-accent" />
          )}
        </motion.span>
        <span
          className={`relative text-[11.5px] font-semibold transition-colors duration-150 ${active ? "text-ink" : "text-muted"}`}
        >
          {label}
        </span>
      </Link>
    );
  }

  return (
    <nav
      id="app-bottom-nav"
      aria-label="Main"
      className="glass relative z-30 mx-3 mt-1 mb-[max(12px,env(safe-area-inset-bottom))] shrink-0 rounded-[26px] lg:hidden"
    >
      <AnimatePresence>
        {expanded && (
          <>
            {/* Into <body>: inside this frosted bar a "fixed" backdrop would only cover the bar. It sits
                just under the bar (z-30), so the sheet above the bar stays on top. */}
            {createPortal(
              <motion.div
                key="backdrop"
                className="fixed inset-0 z-[29] bg-black/40 lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setExpanded(false)}
              />,
              document.body,
            )}
            <motion.div
              key="more-sheet"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="absolute inset-x-0 bottom-full z-50 mb-2 flex flex-col gap-[14px] rounded-[26px] bg-surface p-4 pb-[18px] shadow-[0_18px_40px_-22px_rgba(31,38,34,.45)]"
            >
              {/* Household card */}
              {userName && (
                <Link
                  href="/settings/household"
                  onClick={() => setExpanded(false)}
                  className="panel rounded-[22px] flex items-center gap-3 p-[10px_12px] no-underline"
                >
                  <span
                    className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[16px] font-semibold text-[#2c4d31] tracking-[-0.02em]"
                    style={{ background: members[0]?.color ? `${members[0].color}30` : "#dfe8d6" }}
                  >
                    {members[0]?.initial ?? userName.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-ink">{householdLabel}</span>
                    <span className="block truncate text-[13.5px] text-muted">
                      {members.length > 1
                        ? members.map((m) => m.name.split(" ")[0]).join(", ")
                        : "Invite someone"}
                    </span>
                  </span>
                  <span className="material-symbols-rounded text-[20px] text-faint">chevron_right</span>
                </Link>
              )}

              {/* Tool tiles */}
              <div className="grid grid-cols-3 gap-2">
                {moreLinks.map((link) => {
                  const style = TILE_STYLE[link.href];
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setExpanded(false)}
                      className="panel rounded-[22px] flex min-h-[72px] flex-col items-center gap-[6px] px-2 py-3 no-underline"
                    >
                      <span
                        className="material-symbols-rounded flex h-[38px] w-[38px] items-center justify-center rounded-[10px]"
                        style={{ background: style?.bg, color: style?.color, fontSize: 20 }}
                      >
                        {link.icon}
                      </span>
                      <span className="text-[14.5px] font-semibold text-ink">{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="no-scrollbar flex">
        {primaryLinks.map((link) => renderLink(link))}
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-label={expanded ? "Close menu" : "Show more tabs"}
          aria-expanded={expanded}
          className="relative flex min-w-16 flex-1 cursor-pointer flex-col items-center gap-[3px] border-none bg-transparent pt-[9px] pb-[9px]"
        >
          <motion.span
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
          >
            <NavIcon name={expanded ? "close" : "more_horiz"} className={expanded ? "text-ink" : "text-muted"} />
          </motion.span>
          <span
            className={`text-[11.5px] font-semibold transition-colors duration-150 ${expanded ? "text-ink" : "text-muted"}`}
          >
            {expanded ? "Close" : "More"}
          </span>
        </button>
      </div>
    </nav>
  );
}
