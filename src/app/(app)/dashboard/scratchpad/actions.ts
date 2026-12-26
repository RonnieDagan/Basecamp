"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function createScratchpad(id: string) {
  await prisma.scratchpad.create({ data: { id, content: "", label: "Scratchpad" } });
  revalidatePath("/dashboard");
}

export async function renameScratchpad(id: string, label: string) {
  const text = String(label).trim();
  if (!text) throw new Error("Invalid name");
  await prisma.scratchpad.update({ where: { id }, data: { label: text } });
  revalidatePath("/dashboard");
}

export async function deleteScratchpad(id: string) {
  await prisma.scratchpad.deleteMany({ where: { id } });
  revalidatePath("/dashboard");
}
