"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isOption, parseCase, recordId } from "@/lib/records";
import { statusLabels } from "@/lib/case-labels";
import type { CaseStatus } from "@prisma/client";

function refresh() {
  revalidatePath("/cases");
  revalidatePath("/dashboard");
}

export async function createCase(formData: FormData) {
  const data = parseCase(formData);
  if (!data) throw new Error("Invalid case");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.case.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateCase(formData: FormData) {
  const data = parseCase(formData);
  if (!data) throw new Error("Invalid case");
  await prisma.case.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteCase(id: string) {
  await prisma.case.deleteMany({ where: { id } });
  refresh();
}

export async function setCaseStatus(id: string, status: CaseStatus) {
  if (!isOption(statusLabels, status)) throw new Error("Invalid status");
  await prisma.case.update({ where: { id }, data: { status } });
  refresh();
}
