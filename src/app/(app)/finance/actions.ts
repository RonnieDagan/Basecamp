"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseFinance, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/finance");
  revalidatePath("/dashboard");
}

export async function createFinanceItem(formData: FormData) {
  const data = parseFinance(formData);
  if (!data) throw new Error("Invalid finance item");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.financeItem.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateFinanceItem(formData: FormData) {
  const data = parseFinance(formData);
  if (!data) throw new Error("Invalid finance item");
  await prisma.financeItem.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteFinanceItem(id: string) {
  await prisma.financeItem.deleteMany({ where: { id } });
  refresh();
}
