"use server";

import { revalidatePath } from "next/cache";
import type { StageStatus } from "@prisma/client";
import { deleteFile, uploadFile } from "@/lib/file-storage";
import { prisma } from "@/lib/prisma";
import { isOption, parseTimeline, recordId } from "@/lib/records";
import { stageId, stageStatusLabels, STAGE_NAMES } from "@/lib/stages";

function refresh() {
  revalidatePath("/timelines");
  revalidatePath("/dashboard");
}

export async function createTimeline(formData: FormData) {
  const data = parseTimeline(formData);
  if (!data) throw new Error("Invalid timeline");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.timeline.upsert({
    where: { id },
    update: data,
    create: {
      id,
      ...data,
      stages: {
        create: STAGE_NAMES.map((name, order) => ({
          id: stageId(id, order),
          name,
          order,
          status: order === 0 ? "Current" : "Pending",
        })),
      },
    },
  });
  refresh();
}

export async function updateTimeline(formData: FormData) {
  const data = parseTimeline(formData);
  if (!data) throw new Error("Invalid timeline");
  await prisma.timeline.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function setTimelineFlag(id: string, flagged: boolean) {
  await prisma.timeline.update({ where: { id }, data: { flagged: flagged === true } });
  refresh();
}

export async function deleteTimeline(id: string) {
  const files = await prisma.attachment.findMany({
    where: { timelineStage: { timelineId: id }, NOT: { blobUrl: { startsWith: "data:" } } },
    select: { blobUrl: true },
  });
  await prisma.timeline.deleteMany({ where: { id } });
  await Promise.all(files.map((f) => deleteFile(f.blobUrl)));
  refresh();
}

/** Saves one or more stage statuses together (finishing a stage also starts the next). */
export async function setStageStatuses(changes: Array<{ id: string; status: StageStatus }>) {
  if (!changes.every((c) => typeof c.id === "string" && isOption(stageStatusLabels, c.status))) {
    throw new Error("Invalid status");
  }
  await prisma.$transaction(
    changes.map(({ id, status }) => prisma.timelineStage.update({ where: { id }, data: { status } }))
  );
  refresh();
}

export async function setStageNotes(id: string, notes: string) {
  await prisma.timelineStage.update({ where: { id }, data: { notes: String(notes).trim() || null } });
  refresh();
}

export async function uploadAttachments(formData: FormData) {
  const timelineStageId = String(formData.get("parentId") ?? "");
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!timelineStageId || files.length === 0) return;

  await Promise.all(
    files.map(async (file) => {
      const { url, ...rest } = await uploadFile(file);
      await prisma.attachment.create({ data: { timelineStageId, blobUrl: url, ...rest } });
    })
  );
  refresh();
}

export async function deleteAttachment(id: string) {
  const [file] = await prisma.attachment.findMany({ where: { id } });
  if (file) {
    await prisma.attachment.delete({ where: { id } });
    await deleteFile(file.blobUrl);
  }
  refresh();
}
