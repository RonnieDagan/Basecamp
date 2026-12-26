import type { Task } from "@prisma/client";

/** The user's own order. Tasks that were never placed come after the last placed one. */
export function customOrder(tasks: Task[]): Task[] {
  const placed = tasks.filter((t) => t.order !== null).sort((a, b) => a.order! - b.order!);
  return [...placed, ...tasks.filter((t) => t.order === null)];
}

/** Moves `id` directly before `beforeId`, or to the end when that is null. */
export function moveBefore(ids: string[], id: string, beforeId: string | null) {
  if (id === beforeId) return ids;
  const next = ids.filter((x) => x !== id);
  const index = beforeId === null ? next.length : next.indexOf(beforeId);
  next.splice(index < 0 ? next.length : index, 0, id);
  return next;
}
