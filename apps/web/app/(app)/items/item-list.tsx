"use client";

import { EmptyState, SwipeableRow, WalkingDots, type SwipeAction } from "@homebox-ai/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, type MouseEvent } from "react";
import { useCallback, useState, useTransition } from "react";

import { formatCurrency } from "../../../lib/currency";
import { toastItemArchived } from "../notifications/use-notifications";
import { archiveItemAction, unarchiveItemAction } from "./actions";
import { stripeFor } from "./item-summary";
import { startNavProgress } from "../nav-progress";

interface Item {
  id: string;
  name: string;
  locationId: string | null;
  assetId: number | null;
  archived: boolean;
  currency: string;
  purchasePrice: string | null;
}

export interface ZoneGroup {
  zoneId: string | null;
  zoneName: string;
  zoneIndex: number;
  color: string;
  items: Item[];
}

interface ItemListProps {
  groups: ZoneGroup[];
  locationNameById: Map<string, string>;
  selectedId: string | null;
  onSelect: (itemId: string, event: MouseEvent<HTMLAnchorElement>) => void;
}

const ItemRow = memo(function ItemRow({
  item,
  group,
  locationNameById,
  selected,
  onSelect,
  navigating,
}: {
  item: Item;
  group: ZoneGroup;
  locationNameById: Map<string, string>;
  selected: boolean;
  onSelect: ItemListProps["onSelect"];
  navigating?: boolean;
}) {
  const locationName = item.locationId ? locationNameById.get(item.locationId) : null;
  const price = formatCurrency(item.purchasePrice, item.currency);

  return (
    <Link
      href={`/items/${item.id}`}
      // A row per thing/place: prefetching each would render dozens of dynamic pages on every visit.
      prefetch={false}
      onClick={(event) => onSelect(item.id, event)}
      aria-current={selected ? "true" : undefined}
      data-item-id={item.id}
      data-nav-manual
      className={`flex items-center gap-3 border-b border-border/40 py-[10px] no-underline last:border-b-0 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_96px] lg:gap-4 lg:px-4 lg:py-2.5 lg:hover:bg-selected-soft ${
        selected ? "lg:bg-selected-soft lg:shadow-[inset_3px_0_0_var(--color-accent)]" : ""
      } ${navigating ? "opacity-60" : ""}`}
    >
      <div
        className="h-[44px] w-[44px] shrink-0 rounded-[10px] lg:hidden"
        style={{ backgroundImage: stripeFor(group.zoneIndex) }}
      />
      <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-2.5">
        <span className="hidden h-2 w-2 shrink-0 rounded-full lg:inline-block" style={{ background: group.color }} />
        <span className="truncate text-[15px] font-medium text-ink lg:font-normal">
          {item.name}
          {item.archived && <span className="ml-2 text-[12.5px] font-semibold text-muted">archived</span>}
        </span>
        <span className="truncate text-[13.5px] text-muted lg:hidden">
          {locationName ?? (group.zoneId ? "" : "No location")}
        </span>
      </div>
      <span className="hidden truncate text-[15px] text-body lg:block">
        {locationName ?? (group.zoneId ? group.zoneName : "No location")}
      </span>
      {navigating ? (
        <WalkingDots size={5} className="shrink-0" />
      ) : (
        <span className="shrink-0 font-mono text-[13.5px] text-muted lg:text-right">{price ?? ""}</span>
      )}
    </Link>
  );
});

const SwipeableItemRow = memo(function SwipeableItemRow({
  item,
  group,
  locationNameById,
  selected,
  onSelect,
  onArchive,
  navigatingId,
  onNavigate,
}: {
  item: Item;
  group: ZoneGroup;
  locationNameById: Map<string, string>;
  selected: boolean;
  onSelect: ItemListProps["onSelect"];
  onArchive: (itemId: string, name: string) => void;
  navigatingId: string | null;
  onNavigate: (itemId: string, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const router = useRouter();

  const handleSelect = useCallback(
    (id: string, e: MouseEvent<HTMLAnchorElement>) => { onSelect(id, e); onNavigate(id, e); },
    [onSelect, onNavigate],
  );

  const actions: SwipeAction[] = [
    {
      icon: "move_item",
      label: "Move",
      bg: "#3a423d",
      color: "#fbfaf6",
      onAction: () => router.push(`/items/${item.id}?action=move`),
    },
    {
      icon: "archive",
      label: "Archive",
      bg: "#d9a43a",
      color: "#3a2a06",
      onAction: () => onArchive(item.id, item.name),
    },
    {
      icon: "delete",
      label: "Delete",
      bg: "#b0643f",
      color: "#fff",
      onAction: () => router.push(`/items/${item.id}?action=delete`),
    },
  ];

  const fullSwipeAction: SwipeAction = {
    icon: "archive",
    label: "Archive",
    bg: "#d9a43a",
    color: "#3a2a06",
    onAction: () => onArchive(item.id, item.name),
  };

  return (
    <SwipeableRow actions={actions} fullSwipeAction={fullSwipeAction} fullSwipeLabel="Release to archive">
      <div className="px-3">
        <ItemRow
          item={item}
          group={group}
          locationNameById={locationNameById}
          selected={selected}
          onSelect={handleSelect}
          navigating={navigatingId === item.id}
        />
      </div>
    </SwipeableRow>
  );
});

export function ItemList({ groups, locationNameById, selectedId, onSelect }: ItemListProps) {
  const router = useRouter();
  const [undoItem, setUndoItem] = useState<{ id: string; name: string } | null>(null);
  const [navigatingId, setNavigatingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const handleArchive = useCallback(async (itemId: string, name: string) => {
    setUndoItem({ id: itemId, name });
    await archiveItemAction(itemId);
    toastItemArchived(name);
    setTimeout(() => setUndoItem((prev) => (prev?.id === itemId ? null : prev)), 4000);
  }, []);

  const handleNavigate = useCallback(
    (itemId: string, event: MouseEvent<HTMLAnchorElement>) => {
      // On desktop, onSelect prevents default — don't show loader
      if (event.defaultPrevented) return;
      event.preventDefault();
      startNavProgress();
      setNavigatingId(itemId);
      startTransition(() => {
        router.push(`/items/${itemId}`);
      });
    },
    [router],
  );

  if (groups.length === 0) {
    return <EmptyState>No items match — try a different search.</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-[6px] pb-4 lg:gap-0 lg:overflow-hidden lg:panel lg:rounded-[22px]">
      <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_96px] gap-4 border-b border-border px-4 py-3 font-mono text-[11.5px] tracking-[0.08em] text-muted uppercase lg:grid">
        <span>Thing</span>
        <span>Where</span>
        <span className="text-right">Price</span>
      </div>
      {groups.map((group) => (
        <div key={group.zoneId ?? "unassigned"} className="flex flex-col gap-[6px] lg:gap-0">
          <div className="flex items-center gap-2 px-1 lg:hidden">
            <span className="h-[10px] w-[10px] rounded-[3px]" style={{ background: group.color }} />
            <span className="flex-1 text-sm font-semibold text-ink">{group.zoneName}</span>
            <span className="font-mono text-[12.5px] text-muted">{group.items.length}</span>
          </div>

          {/* Desktop: simple rows in a card */}
          <div className="hidden lg:block lg:border-b lg:border-border/40 lg:last:border-b-0">
            {group.items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                group={group}
                locationNameById={locationNameById}
                selected={item.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </div>

          {/* Mobile: swipeable rows */}
          <div className="panel rounded-[22px] overflow-hidden lg:hidden">
            {group.items.map((item) => (
              <SwipeableItemRow
                key={item.id}
                item={item}
                group={group}
                locationNameById={locationNameById}
                selected={item.id === selectedId}
                onSelect={onSelect}
                onArchive={handleArchive}
                navigatingId={navigatingId}
                onNavigate={handleNavigate}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Undo snackbar */}
      {undoItem && (
        <div className="flex items-center gap-[10px] rounded-[14px] bg-inverse px-[14px] py-[14px] lg:hidden">
          <span className="flex-1 text-[15px] text-inverse-ink">
            &ldquo;{undoItem.name}&rdquo; archived
          </span>
          <button
            type="button"
            className="cursor-pointer border-none bg-transparent text-[15px] font-semibold text-accent"
            onClick={async () => {
              const id = undoItem.id;
              setUndoItem(null);
              await unarchiveItemAction(id);
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
