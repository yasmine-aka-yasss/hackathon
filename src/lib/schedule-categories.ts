import type { ScheduleCategory } from "./types";

export const SCHEDULE_CATEGORIES: ScheduleCategory[] = [
  "activity",
  "workshop",
  "break",
  "ceremony",
  "other",
  "lunch",
  "dinner",
  "coffee_break",
];

export const SCHEDULE_CATEGORY_LABELS: Record<ScheduleCategory, string> = {
  activity: "Activity",
  workshop: "Workshop",
  break: "Break",
  ceremony: "Ceremony",
  other: "Other",
  lunch: "Lunch",
  dinner: "Dinner",
  coffee_break: "Coffee break",
};