import type { IconName } from "@/components/icons";

export const TABS = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "tasks", label: "Tasks" },
  { slug: "timelines", label: "Timelines" },
  { slug: "shipments", label: "Shipments" },
  { slug: "techpacks", label: "Techpacks" },
  { slug: "packing", label: "Packing List" },
  { slug: "cases", label: "Cases" },
  { slug: "content", label: "Content" },
  { slug: "finance", label: "Finance" },
] as const satisfies ReadonlyArray<{ slug: IconName; label: string }>;

export type TabSlug = (typeof TABS)[number]["slug"];

/** Cookies rather than localStorage so the server can render the right thing first time. */
export const TAB_ORDER_COOKIE = "wandern_tabs";
export const OPEN_SECTIONS_COOKIE = "wandern_sections";

export function parseTabOrder(raw: string | undefined): TabSlug[] {
  const all = TABS.map((t) => t.slug);
  const saved = (raw ?? "").split(".").filter((s): s is TabSlug => all.includes(s as TabSlug));
  return [...new Set([...saved, ...all])];
}

export function writeCookie(name: string, values: string[]) {
  document.cookie = `${name}=${values.join(".")}; path=/; max-age=31536000; samesite=lax`;
}
