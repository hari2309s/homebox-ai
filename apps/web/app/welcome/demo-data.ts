// Demo household shown on the public landing page. Everything here is illustrative —
// the page labels it "Demo home" — but every *capability* it shows exists in the app.
// Hari and Dora share the home in the app (sharing invites exactly one other person);
// their three kids show up in what they own, not as accounts.

export type SceneId = "ask" | "snap" | "scan" | "remind";

export interface Person {
  initials: string;
  name: string;
  tone: "moss" | "clay";
}

export const PEOPLE: Person[] = [
  { initials: "HA", name: "Hari", tone: "moss" },
  { initials: "DO", name: "Dora", tone: "clay" },
];

export const HOME = { area: "Amsterdam-Noord", places: 4, things: 507 };

export interface Scene {
  id: SceneId;
  label: string;
  icon: string;
  eyebrow: string;
  lead: string;
  follow: string;
  body: string;
  /** Pin in the 3D house that the floating label points at. */
  pin: string;
  pinLabel: string;
  status: { who: string; what: string }[];
}

export const SCENES: Scene[] = [
  {
    id: "ask",
    label: "Ask",
    icon: "forum",
    eyebrow: "Ask · answered from your own list",
    lead: "The washer's warranty ends in March.",
    follow: "Receipt's in the blue folder.",
    body: "Ask in plain words. Homebox looks it up in what you've logged — no guessing — and shows you the shelf.",
    pin: "washer",
    pinLabel: "Washing machine · Garage, warranty to 14 Mar",
    status: [
      { who: "Dora", what: "asked 2 min ago" },
      { who: "Hari", what: "logged the receipt in 2025" },
    ],
  },
  {
    id: "snap",
    label: "Snap",
    icon: "photo_camera",
    eyebrow: "Snap · one photo, one new thing",
    lead: "A new drill in the garage.",
    follow: "Name, maker and place, drafted.",
    body: "Take a photo and a vision model drafts the name, description, label and place. You check it, then it's saved.",
    pin: "drill",
    pinLabel: "Cordless drill · Garage, rack shelf 2",
    status: [
      { who: "Hari", what: "added it just now" },
      { who: "Dora", what: "can see it too" },
    ],
  },
  {
    id: "scan",
    label: "Scan",
    icon: "view_in_ar",
    eyebrow: "Room scan · a whole shelf at once",
    lead: "Eleven things on one rack.",
    follow: "Tick the ones worth keeping.",
    body: "Photograph a shelf, a drawer or a whole room. Every thing it finds gets a box and a confidence; you pick what to add.",
    pin: "rack",
    pinLabel: "Garage rack · 11 things found",
    status: [
      { who: "Hari", what: "scanned the garage" },
      { who: "Dora", what: "picked 9 of 11" },
    ],
  },
  {
    id: "remind",
    label: "Remind",
    icon: "notifications",
    eyebrow: "Warranty · ends in 23 days",
    lead: "The dishwasher's warranty ends soon.",
    follow: "Homebox said so first.",
    body: "A daily check looks for warranties running out and reminders coming up, and mentions them in chat before they slip by.",
    pin: "dishwasher",
    pinLabel: "Dishwasher · warranty to 2 Jan",
    status: [
      { who: "Dora", what: "booked a service" },
      { who: "Hari", what: "reminded on Monday" },
    ],
  },
];

export interface Place {
  name: string;
  where: string;
  count: number;
  note: string;
  /** Share of the place's things per label, summing to 1. */
  mix: { label: string; share: number }[];
  locations: number;
  warranties: number;
  recent: string;
}

export const LABEL_COLORS: Record<string, string> = {
  Tools: "var(--color-clay)",
  Documents: "var(--color-accent)",
  Kitchen: "var(--color-warn)",
  Outdoor: "#6f8fa6",
  Other: "var(--color-border-strong)",
};

export const PLACES: Place[] = [
  {
    name: "House",
    where: "Two floors",
    count: 312,
    note: "Most of it is in the study and kitchen",
    mix: [
      { label: "Kitchen", share: 0.34 },
      { label: "Documents", share: 0.12 },
      { label: "Tools", share: 0.06 },
      { label: "Other", share: 0.48 },
    ],
    locations: 8,
    warranties: 4,
    recent: "Rain boots ×5, by Dora",
  },
  {
    name: "Garage",
    where: "Ground floor",
    count: 96,
    note: "The rack, the bakfiets and three kids' bikes",
    mix: [
      { label: "Tools", share: 0.58 },
      { label: "Outdoor", share: 0.22 },
      { label: "Other", share: 0.2 },
    ],
    locations: 3,
    warranties: 2,
    recent: "Cordless drill, by Hari",
  },
  {
    name: "Shed",
    where: "Back of the garden",
    count: 58,
    note: "Camping kit, boxed for winter",
    mix: [
      { label: "Outdoor", share: 0.62 },
      { label: "Tools", share: 0.28 },
      { label: "Other", share: 0.1 },
    ],
    locations: 2,
    warranties: 0,
    recent: "Family tent, by Hari",
  },
  {
    name: "Garden",
    where: "Front and back",
    count: 41,
    note: "Hoses, pots and the bench",
    mix: [
      { label: "Outdoor", share: 0.7 },
      { label: "Tools", share: 0.3 },
    ],
    locations: 1,
    warranties: 0,
    recent: "Hose reel, by Dora",
  },
];

export interface Detection {
  name: string;
  confidence: "High" | "Medium" | "Low";
  /** Box on the shelf drawing, in % of its width/height. */
  box: [x: number, y: number, w: number, h: number];
  keep: boolean;
}

export const DETECTIONS: Detection[] = [
  { name: "Cordless drill", confidence: "High", box: [7, 10, 17, 22], keep: true },
  { name: "Drill bit case", confidence: "High", box: [27, 15, 13, 17], keep: true },
  { name: "Paint tins ×3", confidence: "High", box: [46, 8, 26, 24], keep: true },
  { name: "Extension lead", confidence: "Medium", box: [76, 12, 17, 20], keep: true },
  { name: "Storage box · cables", confidence: "High", box: [6, 44, 30, 22], keep: true },
  { name: "Bike pump", confidence: "Medium", box: [40, 42, 9, 24], keep: true },
  { name: "Head torch", confidence: "Low", box: [53, 52, 11, 14], keep: false },
  { name: "Storage box · Christmas", confidence: "High", box: [67, 43, 27, 23], keep: true },
  { name: "Car shampoo", confidence: "Medium", box: [8, 76, 10, 17], keep: true },
  { name: "Wellies", confidence: "High", box: [24, 76, 24, 17], keep: true },
  { name: "Plastic bag", confidence: "Low", box: [56, 79, 14, 14], keep: false },
];

export interface Receipt {
  line: string;
  price: string;
}

export const RECEIPT: Receipt[] = [
  { line: "Cordless drill 18V", price: "€89.00" },
  { line: "Battery pack 2.0Ah", price: "€34.95" },
  { line: "Drill bit set, 32 pc", price: "€19.50" },
];

export interface Warranty {
  item: string;
  place: string;
  /** Months from Jan 2025 (0) to Dec 2028 (47). */
  from: number;
  to: number;
  endsSoon?: boolean;
}

// Today in the demo: December 2026 → month index 23.
export const TODAY_MONTH = 23;
export const TIMELINE_YEARS = ["2025", "2026", "2027", "2028"];

export const WARRANTIES: Warranty[] = [
  { item: "Dishwasher", place: "Kitchen", from: 0, to: 24, endsSoon: true },
  { item: "Boiler", place: "Garage", from: 4, to: 28 },
  { item: "Laptop", place: "Study", from: 12, to: 24, endsSoon: true },
  { item: "Washing machine", place: "Garage", from: 2, to: 26, endsSoon: true },
  { item: "Cordless drill", place: "Garage", from: 23, to: 47 },
  { item: "Fridge", place: "Kitchen", from: 2, to: 38 },
];

export interface Reminder {
  day: string;
  date: number;
  title: string;
  who: "Hari" | "Dora";
}

export const REMINDERS: Reminder[] = [
  { day: "Mon", date: 14, title: "Service the boiler", who: "Hari" },
  { day: "Wed", date: 16, title: "Book dishwasher check", who: "Dora" },
  { day: "Sat", date: 19, title: "Check the kids' bike lights", who: "Hari" },
];

export interface Thing {
  name: string;
  place: string;
  label: keyof typeof LABEL_COLORS;
  warranty: string;
  added: string;
}

export const THINGS: Thing[] = [
  { name: "Washing machine", place: "Garage · by the boiler", label: "Appliances", warranty: "to 14 Mar", added: "Mar 2025" },
  { name: "Cordless drill", place: "Garage · rack", label: "Tools", warranty: "to Dec 2028", added: "today" },
  { name: "Dishwasher", place: "Kitchen", label: "Kitchen", warranty: "to 2 Jan", added: "2024" },
  { name: "Family tent", place: "Shed · top shelf", label: "Outdoor", warranty: "—", added: "Oct" },
  { name: "Home insurance papers", place: "Study · blue folder", label: "Documents", warranty: "—", added: "Mar" },
  { name: "Stand mixer", place: "Kitchen · corner cupboard", label: "Kitchen", warranty: "to Aug 2027", added: "Aug" },
  { name: "Bakfiets", place: "Garage · by the door", label: "Outdoor", warranty: "to Mar 2028", added: "2024" },
  { name: "Kids' bikes ×3", place: "Garage · wall rack", label: "Outdoor", warranty: "—", added: "Sep" },
  { name: "Hedge trimmer", place: "Shed · hook 3", label: "Tools", warranty: "—", added: "Jun" },
  { name: "Christmas lights", place: "Garage · box C", label: "Other", warranty: "—", added: "Jan" },
  { name: "Laptop", place: "Study · desk", label: "Other", warranty: "to 31 Dec", added: "2025" },
  { name: "Hose reel", place: "Garden · by the tap", label: "Outdoor", warranty: "—", added: "Apr" },
  { name: "Spare house keys", place: "Kitchen · key hook", label: "Other", warranty: "—", added: "Feb" },
  { name: "Boiler manual", place: "Study · blue folder", label: "Documents", warranty: "—", added: "Mar" },
];

export const SECTIONS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "places", label: "Places", icon: "location_on" },
  { id: "capture", label: "Capture", icon: "photo_camera" },
  { id: "remind", label: "Remind", icon: "event" },
  { id: "things", label: "Things", icon: "inventory_2" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"] | "together";
