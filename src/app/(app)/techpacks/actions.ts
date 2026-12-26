"use server";

import { revalidatePath } from "next/cache";
import { deleteFile, uploadFile } from "@/lib/file-storage";
import { prisma } from "@/lib/prisma";
import { parseTechpack, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/techpacks");
  revalidatePath("/dashboard");
}

export async function createTechpack(formData: FormData) {
  const data = parseTechpack(formData);
  if (!data) throw new Error("Invalid techpack");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.techpack.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateTechpack(formData: FormData) {
  const data = parseTechpack(formData);
  if (!data) throw new Error("Invalid techpack");
  await prisma.techpack.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteTechpack(id: string) {
  const files = await prisma.techpackImage.findMany({
    where: { techpackId: id, NOT: { blobUrl: { startsWith: "data:" } } },
    select: { blobUrl: true },
  });
  await prisma.techpack.deleteMany({ where: { id } });
  await Promise.all(files.map((f) => deleteFile(f.blobUrl)));
  refresh();
}

export async function uploadTechpackFiles(formData: FormData) {
  const techpackId = String(formData.get("parentId") ?? "");
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!techpackId || files.length === 0) return;

  await Promise.all(
    files.map(async (file) => {
      const { url, ...rest } = await uploadFile(file);
      await prisma.techpackImage.create({ data: { techpackId, blobUrl: url, ...rest } });
    })
  );
  refresh();
}

export async function deleteTechpackFile(id: string) {
  const [file] = await prisma.techpackImage.findMany({ where: { id } });
  if (file) {
    await prisma.techpackImage.delete({ where: { id } });
    await deleteFile(file.blobUrl);
  }
  refresh();
}
