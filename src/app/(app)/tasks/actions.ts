"use server";

import { revalidatePath } from "next/cache";
import type { TaskList, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isOption, parseTask, recordId } from "@/lib/records";
import { listLabels, statusLabels } from "@/lib/task-labels";

function refresh() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createTask(formData: FormData) {
  const data = parseTask(formData);
  if (!data) throw new Error("Invalid task");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.task.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateTask(formData: FormData) {
  const data = parseTask(formData);
  if (!data) throw new Error("Invalid task");
  await prisma.task.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function setTaskStatus(id: string, status: TaskStatus) {
  if (!isOption(statusLabels, status)) throw new Error("Invalid status");
  await prisma.task.update({ where: { id }, data: { status } });
  refresh();
}

export async function deleteTask(id: string) {
  await prisma.task.deleteMany({ where: { id } });
  refresh();
}

/** Saves the full custom order in one round trip, and the list of a task dragged to the other one. */
export async function saveTaskOrder(ids: string[], moved?: { id: string; list: TaskList }) {
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) throw new Error("Invalid order");
  if (moved && !isOption(listLabels, moved.list)) throw new Error("Invalid list");
  await prisma.$transaction([
    prisma.$executeRaw`
      UPDATE "Task" t SET "order" = v.position
      FROM unnest(${ids}::text[]) WITH ORDINALITY AS v(id, position) WHERE t.id = v.id`,
    ...(moved
      ? [prisma.task.update({ where: { id: String(moved.id) }, data: { list: moved.list } })]
      : []),
  ]);
  refresh();
}
