import "server-only";
import { cache } from "react";
import { prisma } from "./prisma";

export type Counts = { tasks: number; shipments: number; cases: number };

/** One round trip, shared by the menu badges and the dashboard within a request. */
export const getCounts = cache(async (): Promise<Counts> => {
  const [row] = await prisma.$queryRaw<Counts[]>`
    SELECT (SELECT count(*)::int FROM "Task" WHERE status <> 'Done') AS tasks,
           (SELECT count(*)::int FROM "Shipment") AS shipments,
           (SELECT count(*)::int FROM "Case" WHERE status <> 'Resolved') AS cases`;
  return row;
});
