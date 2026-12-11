export const maxDuration = 60;

import { chatQueries, homeQueries, itemQueries, reminderQueries, sharingQueries } from "@homebox-ai/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { getSessionUser } from "@homebox-ai/supabase/server";

import { InstallPrompt } from "@homebox-ai/ui";

import { BottomNav } from "./bottom-nav";
import { listLocationsCached } from "../../lib/cached-queries";
import { needsOnboarding } from "../../lib/onboarding";
import { JOIN_PATH } from "../../lib/pending-join";
import { getForecast, weatherAlerts } from "../../lib/weather";
import { MobileHeader } from "./mobile-header";
import { NavProgress } from "./nav-progress";
import { NotificationProvider } from "./notifications/notification-provider";
import { PendingInviteBanner } from "./pending-invite-banner";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

const MEMBER_COLORS = ["#3f6b45", "#5b7fa6", "#b0643f", "#8a7a4f"];
const DUE_SOON_DAYS = 7;

function dateKeyInDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [unreadChatCount, itemCounts, reminders, householdUsers, locations, home, expiringWarranties] = await Promise.all([
    chatQueries.countUnreadProactiveMessages(user.id),
    itemQueries.countItemsByLocation(user.id),
    reminderQueries.listReminders(user.id),
    sharingQueries.listHouseholdUsers(user.id),
    listLocationsCached(user.id),
    homeQueries.getHomeLocation(user.id),
    itemQueries.listUpcomingWarrantyExpirations(user.id, 30),
  ]);

  // Brand-new owners set up their place first — but never instead of an invite they're opening.
  const pathname = (await headers()).get("x-pathname") ?? "";
  if (
    !pathname.startsWith("/join/") &&
    needsOnboarding(user.user_metadata, {
      places: locations.length,
      things: itemCounts.reduce((sum, c) => sum + c.count, 0),
      householdSize: householdUsers.length,
    })
  ) {
    redirect("/onboarding");
  }

  const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const userName = fullName || (user.email?.split("@")[0] ?? "You");
  const itemCount = itemCounts.reduce((sum, c) => sum + c.count, 0);
  const dueCutoff = dateKeyInDays(DUE_SOON_DAYS);
  const dueCount = reminders.filter((r) => r.status === "pending" && r.dueDate <= dueCutoff).length;
  const members = householdUsers.map((person, i) => ({
    userId: person.userId,
    name: person.isSelf ? userName : (person.name ?? person.email?.split("@")[0] ?? "?"),
    initial: (person.isSelf ? userName : (person.name ?? person.email ?? "?")).charAt(0).toUpperCase(),
    color: MEMBER_COLORS[i % MEMBER_COLORS.length]!,
  }));
  const householdName =
    typeof user.user_metadata?.household_name === "string" ? user.user_metadata.household_name : null;
  const householdLabel =
    householdUsers.length > 1 && !householdUsers[0]?.isSelf
      ? "Shared household"
      : (householdName ?? `${userName.split(" ")[0]}'s home`);

  // Set at sign-up from an invite link, so the invite can be offered again on any device after confirming.
  const pendingJoin = typeof user.user_metadata?.pending_join === "string" ? user.user_metadata.pending_join : null;
  const pendingInvite =
    pendingJoin && JOIN_PATH.test(pendingJoin)
      ? await sharingQueries.getInviteByToken(pendingJoin.split("/")[2]!)
      : null;
  const showInvite =
    pendingInvite &&
    !pendingInvite.expired &&
    !pendingInvite.alreadyAccepted &&
    pendingInvite.ownerEmail !== user.email;

  // --- Notification seeds (reminders, weather, invite, warranties) ---
  const dueReminders = reminders
    .filter((r) => r.status === "pending" && r.dueDate <= dueCutoff)
    .map((r) => ({ id: r.id, title: r.title, itemName: r.itemName, dueDate: r.dueDate, status: r.status }));

  const forecast = home ? await getForecast(home.latitude, home.longitude) : null;
  const alerts = forecast ? weatherAlerts(forecast.days) : [];

  const inviteSeed =
    showInvite && pendingJoin
      ? {
          from: pendingInvite.ownerName?.split(" ")[0] ?? pendingInvite.ownerEmail ?? "Someone",
          relationship: pendingInvite.relationship,
          href: pendingJoin,
        }
      : null;

  return (
    <div
      id="app-shell"
      className="relative mx-auto flex h-dvh w-full max-w-lg bg-surface md:max-w-[672px] lg:max-w-none lg:pl-[92px]"
    >
      {/* The landing page's soft wash, so the frosted rail and bars have something to frost. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_70%_80%,var(--color-surface-soft),var(--color-surface)_65%)]"
      />
      <Sidebar dueCount={dueCount} unreadChatCount={unreadChatCount} />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopBar householdLabel={householdLabel} itemCount={itemCount} placeCount={locations.length} members={members} />
        <MobileHeader userName={userName} />
        <div className="app-content flex-1 overflow-y-auto lg:px-[max(0px,calc((100%-1048px)/2))] lg:has-[[data-full-bleed]]:px-0">
          {children}
        </div>
        <BottomNav unreadChatCount={unreadChatCount} userName={userName} householdLabel={householdLabel} members={members} />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <NotificationProvider dueReminders={dueReminders} weatherAlerts={alerts} invite={inviteSeed} expiringWarranties={expiringWarranties} />
        <InstallPrompt />
        {showInvite && pendingJoin && (
          <PendingInviteBanner
            href={pendingJoin}
            from={pendingInvite.ownerName?.split(" ")[0] ?? pendingInvite.ownerEmail ?? "Someone"}
            relationship={pendingInvite.relationship}
          />
        )}
      </div>
    </div>
  );
}
