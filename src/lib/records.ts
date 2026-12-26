/**
 * Turns submitted forms into record fields. Shared by the server actions (which save the
 * result) and the client lists (which show it immediately), so both always agree.
 */
import type {
  Case,
  CatalogProduct,
  FinanceItem,
  InspoFolder,
  Post,
  Shipment,
  Task,
  Techpack,
  Timeline,
} from "@prisma/client";
import * as cases from "./case-labels";
import * as content from "./content-labels";
import * as finance from "./finance-labels";
import * as tasks from "./task-labels";
import * as techpacks from "./techpack-labels";

function text(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

function optional(fd: FormData, key: string) {
  return text(fd, key) || null;
}

function date(fd: FormData, key: string) {
  const raw = text(fd, key);
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isOption<K extends string>(labels: Record<K, string>, value: unknown): value is K {
  return typeof value === "string" && Object.hasOwn(labels, value);
}

function choice<K extends string>(fd: FormData, key: string, labels: Record<K, string>, fallback: K): K {
  const value = fd.get(key);
  return isOption(labels, value) ? value : fallback;
}

/** New records get their id in the browser, so they can be shown and edited before the save lands. */
export function recordId(fd: FormData) {
  const id = text(fd, "id");
  if (!/^[\w-]{1,64}$/.test(id)) throw new Error("Missing record id");
  return id;
}

export type TaskFields = Pick<Task, "title" | "description" | "list" | "domain" | "status" | "priority" | "dueDate">;
export function parseTask(fd: FormData): TaskFields | null {
  const title = text(fd, "title");
  if (!title) return null;
  return {
    title,
    description: optional(fd, "description"),
    list: choice(fd, "list", tasks.listLabels, "Wandern"),
    domain: choice(fd, "domain", tasks.domainLabels, "General"),
    status: choice(fd, "status", tasks.statusLabels, "NotStarted"),
    priority: choice(fd, "priority", tasks.priorityLabels, "Medium"),
    dueDate: date(fd, "dueDate"),
  };
}

export type ShipmentFields = Pick<Shipment, "name" | "tracking" | "eta" | "notes" | "flagged">;
export function parseShipment(fd: FormData): ShipmentFields | null {
  const name = text(fd, "name");
  if (!name) return null;
  return {
    name,
    tracking: optional(fd, "tracking"),
    eta: date(fd, "eta"),
    notes: optional(fd, "notes"),
    flagged: fd.get("flagged") === "on",
  };
}

export type TimelineFields = Pick<Timeline, "name" | "notes" | "flagged">;
export function parseTimeline(fd: FormData): TimelineFields | null {
  const name = text(fd, "name");
  if (!name) return null;
  return { name, notes: optional(fd, "notes"), flagged: fd.get("flagged") === "on" };
}

export type TechpackFields = Pick<Techpack, "name" | "category" | "version" | "status" | "notes">;
export function parseTechpack(fd: FormData): TechpackFields | null {
  const name = text(fd, "name");
  if (!name) return null;
  return {
    name,
    category: choice(fd, "category", techpacks.categoryLabels, "Other"),
    version: text(fd, "version") || "v1",
    status: choice(fd, "status", techpacks.statusLabels, "Draft"),
    notes: optional(fd, "notes"),
  };
}

export type CaseFields = Pick<Case, "customer" | "issue" | "resolution" | "status" | "notes">;
export function parseCase(fd: FormData): CaseFields | null {
  const customer = text(fd, "customer");
  if (!customer) return null;
  return {
    customer,
    issue: choice(fd, "issue", cases.issueLabels, "Other"),
    resolution: choice(fd, "resolution", cases.resolutionLabels, "Pending"),
    status: choice(fd, "status", cases.statusLabels, "Open"),
    notes: optional(fd, "notes"),
  };
}

export type PostFields = Pick<Post, "platform" | "type" | "date" | "status" | "product" | "partner" | "notes">;
export function parsePost(fd: FormData): PostFields | null {
  const day = date(fd, "date");
  if (!day) return null;
  return {
    platform: choice(fd, "platform", content.platformLabels, "Instagram"),
    type: choice(fd, "type", content.typeLabels, "Reel"),
    date: day,
    status: choice(fd, "status", content.statusLabels, "Idea"),
    product: optional(fd, "product"),
    partner: optional(fd, "partner"),
    notes: optional(fd, "notes"),
  };
}

export type FinanceFields = Pick<FinanceItem, "type" | "name" | "date" | "amount" | "notes">;
export function parseFinance(fd: FormData): FinanceFields | null {
  const name = text(fd, "name");
  if (!name) return null;
  const amount = text(fd, "amount");
  return {
    type: choice(fd, "type", finance.typeLabels, "Other"),
    name,
    date: date(fd, "date"),
    amount: amount && Number.isFinite(Number(amount)) ? Number(amount) : null,
    notes: optional(fd, "notes"),
  };
}

export type FolderFields = Pick<InspoFolder, "name" | "category" | "description">;
export function parseFolder(fd: FormData): FolderFields | null {
  const name = text(fd, "name");
  const category = text(fd, "category");
  if (!name || !category) return null;
  return { name, category, description: optional(fd, "description") };
}

export type CatalogFields = Pick<CatalogProduct, "name" | "sizes">;
export function parseCatalogProduct(fd: FormData): CatalogFields | null {
  const name = text(fd, "name");
  if (!name) return null;
  const sizes = text(fd, "sizes")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return { name, sizes: [...new Set(sizes)] };
}
