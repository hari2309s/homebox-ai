import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  numeric,
  pgEnum,
  pgSchema,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// Supabase manages this table; we only reference its `id` column.
const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const attachmentType = pgEnum("attachment_type", ["photo", "receipt", "manual", "warranty"]);

export const chatMessageRole = pgEnum("chat_message_role", ["user", "assistant"]);

// Sharing without a separate "group" concept: one person (owner_id, the
// value every table below already used before sharing existed) stays the
// anchor identity. Other users get added here as members with full access
// to that owner's data. memberUserId is the primary key — a user can be a
// member of at most one other owner's data at a time (mirrors "one
// household" without needing a synthetic group id) — but can still own
// their own data independently. See packages/db/src/access.ts for how
// query functions resolve "the owner_id I should read/write as."
export const sharedAccess = pgTable("shared_access", {
  memberUserId: uuid("member_user_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  /** How the member is related to the owner (e.g. "Partner", "Child"), free text set by the owner. */
  relationship: text("relationship"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sharedAccessInvites = pgTable("shared_access_invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  /** Relationship chosen when inviting; copied onto shared_access when the invite is accepted. */
  relationship: text("relationship"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedByUserId: uuid("accepted_by_user_id").references(() => authUsers.id, { onDelete: "set null" }),
});

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => locations.id, { onDelete: "set null" }),
    /** How the place is drawn on the site plan (house, garden, garage, room, bed, …); null lets the app infer it from the name. */
    planKind: text("plan_kind"),
    /** Outline on the site plan (rect, oval, pill, lshape, triangle, hexagon); null uses the kind's default. */
    planShape: text("plan_shape"),
    /** Plot-space rectangle on the site plan. All four are null until the place is drawn or moved there. */
    planX: doublePrecision("plan_x"),
    planY: doublePrecision("plan_y"),
    planW: doublePrecision("plan_w"),
    planH: doublePrecision("plan_h"),
    /** Storey inside its building: 0 ground, 1 first, −1 basement. Null follows the parent place (ground at the top level). */
    planFloor: integer("plan_floor"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("locations_owner_id_idx").on(table.ownerId)],
);

export const labels = pgTable(
  "labels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Hex color (e.g. "#fb7369") shown behind the label chip; null falls back to the default chip style.
    color: text("color"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("labels_owner_id_idx").on(table.ownerId)],
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    quantity: integer("quantity").notNull().default(1),
    // Sequential per-owner number (not a global sequence — see itemQueries.createItem),
    // shown zero-padded for printable asset labels. Null on items that predate this field.
    assetId: integer("asset_id"),
    serialNumber: text("serial_number"),
    modelNumber: text("model_number"),
    manufacturer: text("manufacturer"),
    insured: boolean("insured").notNull().default(false),
    archived: boolean("archived").notNull().default(false),
    lifetimeWarranty: boolean("lifetime_warranty").notNull().default(false),
    // ISO 4217 code (see apps/web/lib/currency.ts's SUPPORTED_CURRENCIES) —
    // one currency per item, covering both purchasePrice and salePrice below.
    // A single global "your currency" setting doesn't fit a household that
    // buys things in several countries, so this is chosen per item instead.
    currency: text("currency").notNull().default("USD"),
    purchasePrice: numeric("purchase_price", { precision: 12, scale: 2 }),
    purchaseDate: date("purchase_date"),
    purchaseFrom: text("purchase_from"),
    salePrice: numeric("sale_price", { precision: 12, scale: 2 }),
    saleDate: date("sale_date"),
    soldTo: text("sold_to"),
    soldNotes: text("sold_notes"),
    warrantyExpires: date("warranty_expires"),
    // Set once an AI notifier message has been sent for this item's expiring
    // warranty, so the check doesn't re-notify every time it runs.
    warrantyNotifiedAt: timestamp("warranty_notified_at", { withTimezone: true }),
    locationId: uuid("location_id").references(() => locations.id, { onDelete: "set null" }),
    parentItemId: uuid("parent_item_id").references((): AnyPgColumn => items.id, { onDelete: "set null" }),
    notes: text("notes"),
    /** Pin position on the site plan, in the same plot space as locations.plan_*; null when the item isn't pinned. */
    planX: doublePrecision("plan_x"),
    planY: doublePrecision("plan_y"),
    /** The user who actually created this item — may differ from ownerId when a shared household member adds it. Null on rows predating this column. */
    createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("items_owner_archived_idx").on(table.ownerId, table.archived),
    index("items_owner_location_idx").on(table.ownerId, table.locationId),
  ],
);

export const itemLabels = pgTable(
  "item_labels",
  {
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    labelId: uuid("label_id")
      .notNull()
      .references(() => labels.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.itemId, table.labelId] })],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    type: attachmentType("type").notNull(),
    // Path within the Supabase Storage "attachments" bucket: "{ownerId}/{itemId}/{filename}"
    // (owner-scoped, not the uploading member's own id, so every shared member can see it)
    // — not a local filesystem path.
    storagePath: text("storage_path").notNull(),
    isPrimary: boolean("is_primary").notNull().default(false),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("attachments_item_primary_idx").on(table.itemId, table.isPrimary),
    index("attachments_owner_id_idx").on(table.ownerId),
  ],
);

// Chat stays personal — each member has their own conversation history —
// even though the inventory data it searches over is shared.
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").notNull(),
    role: chatMessageRole("role").notNull(),
    content: text("content").notNull(),
    // True for messages an AI notifier sent unprompted (e.g. a warranty
    // reminder), as opposed to a reply to something the user asked.
    isProactive: boolean("is_proactive").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    // Deterministic per-notification-event key (e.g. "warranty:{ownerId}:{date}")
    // set only on proactive messages — the partial unique index below (see
    // migrations/0004_*.sql) makes re-running a notifier check a no-op
    // instead of a duplicate message, even under concurrent execution.
    nudgeKey: text("nudge_key"),
    /** Item IDs whose cover photos were shown inline with this assistant message — stored so history reload can re-fetch and re-sign the photo URLs. */
    referencedItemIds: text("referenced_item_ids").array(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("chat_messages_owner_id_idx").on(table.ownerId),
    uniqueIndex("chat_messages_nudge_key_unique")
      .on(table.ownerId, table.nudgeKey)
      .where(sql`${table.nudgeKey} is not null`),
  ],
);

export const reminderStatus = pgEnum("reminder_status", ["pending", "done"]);
// Where a reminder came from — "suggestion" ones were accepted from the maintenance assistant.
export const reminderSource = pgEnum("reminder_source", ["manual", "suggestion"]);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    // Nullable — a reminder can be general household upkeep, not just tied to one asset.
    itemId: uuid("item_id").references(() => items.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    dueDate: date("due_date").notNull(),
    // Who should handle it — any member of the household (see shared_access above), or null if unassigned.
    assignedToUserId: uuid("assigned_to_user_id").references(() => authUsers.id, { onDelete: "set null" }),
    status: reminderStatus("status").notNull().default("pending"),
    source: reminderSource("source").notNull().default("manual"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    // Set once the reminder-check notifier has nudged its recipient(s) in chat,
    // so the daily cron doesn't re-notify every run (mirrors items.warrantyNotifiedAt).
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    /** The user who created this reminder — may differ from ownerId for shared household members. */
    createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("reminders_owner_id_idx").on(table.ownerId),
    // The reminder-check cron scans exactly this predicate every run — without
    // a matching partial index it's a full sequential scan of every reminder
    // in the system, cost growing with total rows instead of just pending ones.
    index("reminders_pending_due_idx")
      .on(table.dueDate)
      .where(sql`${table.status} = 'pending' and ${table.notifiedAt} is null`),
  ],
);

export const maintenanceEntries = pgTable(
  "maintenance_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    cost: numeric("cost", { precision: 12, scale: 2 }),
    /** The user who logged this entry — may differ from ownerId for shared household members. Null on rows predating this column. */
    createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("maintenance_entries_owner_id_idx").on(table.ownerId)],
);

export const itemActivityAction = pgEnum("item_activity_action", ["created", "updated", "deleted"]);

// A durable log of item lifecycle events, separate from `items` itself so a
// deletion is still visible in the home page's activity feed after the row
// it describes is gone — everything the feed needs (name, actor) is snapshot
// here at write time rather than joined from `items` live.
export const itemActivity = pgTable(
  "item_activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => authUsers.id, { onDelete: "set null" }),
    itemName: text("item_name").notNull(),
    action: itemActivityAction("action").notNull(),
    // Deliberately no FK/cascade to `items` — a "deleted" row must keep
    // pointing at an id that no longer exists in that table, just so the feed
    // can tell created/updated entries (still linkable) from deleted ones.
    itemId: uuid("item_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("item_activity_owner_id_idx").on(table.ownerId)],
);

// Household-wide settings, one row per owner (members read and edit their owner's row, like every other
// table here). Holds the home's location, which the weather forecast and weather-aware maintenance use.
export const homeSettings = pgTable("home_settings", {
  ownerId: uuid("owner_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  /** Display name of the picked place, e.g. "Leeds, England, United Kingdom". */
  placeName: text("place_name"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  /** IANA zone of the home, so forecast days line up with the household's calendar. */
  timezone: text("timezone"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
