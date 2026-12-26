"use server";

import { revalidatePath } from "next/cache";
import { deleteFile, uploadFile } from "@/lib/file-storage";
import { prisma } from "@/lib/prisma";
import { parseFolder, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/content/inspo");
  revalidatePath("/dashboard");
}

export async function createFolder(formData: FormData) {
  const data = parseFolder(formData);
  if (!data) throw new Error("Invalid folder");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.inspoFolder.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateFolder(formData: FormData) {
  const data = parseFolder(formData);
  if (!data) throw new Error("Invalid folder");
  await prisma.inspoFolder.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteFolder(id: string) {
  const files = await prisma.inspoItem.findMany({
    where: { folderId: id, type: { not: "Link" }, NOT: { url: { startsWith: "data:" } } },
    select: { url: true },
  });
  await prisma.inspoFolder.deleteMany({ where: { id } });
  await Promise.all(files.map((f) => deleteFile(f.url)));
  refresh();
}

export async function uploadInspoMedia(formData: FormData) {
  const folderId = String(formData.get("parentId") ?? "");
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!folderId || files.length === 0) return;

  await Promise.all(
    files.map(async (file) => {
      const uploaded = await uploadFile(file);
      const type = uploaded.mimeType?.startsWith("video/") ? "Video" : "Image";
      await prisma.inspoItem.create({ data: { folderId, type, ...uploaded } });
    })
  );
  refresh();
}

export async function addInspoLink(link: { id: string; folderId: string; url: string; label: string | null }) {
  if (!/^https?:\/\//i.test(link.url)) throw new Error("Invalid link");
  await prisma.inspoItem.create({
    data: { id: link.id, folderId: link.folderId, type: "Link", url: link.url, label: link.label },
  });
  refresh();
}

export async function deleteInspoItem(id: string) {
  const [item] = await prisma.inspoItem.findMany({ where: { id } });
  if (item) {
    await prisma.inspoItem.delete({ where: { id } });
    if (item.type !== "Link") await deleteFile(item.url);
  }
  refresh();
}
