import { getCounts } from "@/lib/counts";
import { prisma } from "@/lib/prisma";
import { OverviewView, type AttentionItem } from "./overview-view";

const DAY = 86_400_000;

export async function Overview() {
  // A little wide on purpose: the browser knows the user's real "today" and trims to it.
  const soon = new Date(new Date().getTime() + 9 * DAY);

  const [counts, tasks, shipments, timelines, cases, finance] = await Promise.all([
    getCounts(),
    prisma.task.findMany({
      where: { status: { not: "Done" }, dueDate: { lte: soon } },
      select: { id: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.shipment.findMany({ where: { flagged: true }, select: { id: true, name: true, eta: true } }),
    prisma.timeline.findMany({ where: { flagged: true }, select: { id: true, name: true } }),
    prisma.case.findMany({ where: { status: "Escalated" }, select: { id: true, customer: true } }),
    prisma.financeItem.findMany({
      where: { date: { lte: soon } },
      select: { id: true, name: true, date: true },
      orderBy: { date: "asc" },
    }),
  ]);

  const items: AttentionItem[] = [
    ...tasks.map((t) => ({ id: t.id, kind: "tasks" as const, title: t.title, date: t.dueDate })),
    ...finance.map((f) => ({ id: f.id, kind: "finance" as const, title: f.name, date: f.date })),
    ...cases.map((c) => ({ id: c.id, kind: "cases" as const, title: c.customer, why: "Escalated" })),
    ...shipments.map((s) => ({ id: s.id, kind: "shipments" as const, title: s.name, why: "Flagged" })),
    ...timelines.map((t) => ({ id: t.id, kind: "timelines" as const, title: t.name, why: "Flagged" })),
  ];

  return <OverviewView counts={counts} items={items} />;
}
