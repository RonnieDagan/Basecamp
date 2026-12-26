"use server";

import { revalidatePath } from "next/cache";
import type { PostStatus } from "@prisma/client";
import { statusLabels } from "@/lib/content-labels";
import { deleteFile, uploadFile } from "@/lib/file-storage";
import { prisma } from "@/lib/prisma";
import { isOption, parsePost, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/content");
  revalidatePath("/dashboard");
}

/** The post's image in Blob storage, if it has one (images kept in the database need no cleanup). */
async function storedImage(id: string) {
  const post = await prisma.post.findFirst({
    where: { id, imageUrl: { not: null }, NOT: { imageUrl: { startsWith: "data:" } } },
    select: { imageUrl: true },
  });
  return post?.imageUrl ?? null;
}

export async function createPost(formData: FormData) {
  const data = parsePost(formData);
  if (!data) throw new Error("Invalid post");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.post.upsert({ where: { id }, create: { id, ...data }, update: data, select: { id: true } });
  refresh();
}

export async function updatePost(formData: FormData) {
  const data = parsePost(formData);
  if (!data) throw new Error("Invalid post");
  await prisma.post.update({ where: { id: recordId(formData) }, data, select: { id: true } });
  refresh();
}

export async function setPostStatus(id: string, status: PostStatus) {
  if (!isOption(statusLabels, status)) throw new Error("Invalid status");
  await prisma.post.update({ where: { id }, data: { status }, select: { id: true } });
  refresh();
}

export async function deletePost(id: string) {
  const image = await storedImage(id);
  await prisma.post.deleteMany({ where: { id } });
  if (image) await deleteFile(image);
  refresh();
}

export async function uploadPostImage(formData: FormData) {
  const id = String(formData.get("parentId") ?? "");
  const file = formData.get("files");
  if (!id || !(file instanceof File) || file.size === 0) return;

  const previous = await storedImage(id);
  const { url, filename } = await uploadFile(file);
  await prisma.post.update({
    where: { id },
    data: { imageUrl: url, imageFilename: filename },
    select: { id: true },
  });
  if (previous) await deleteFile(previous);
  refresh();
}

export async function deletePostImage(id: string) {
  const image = await storedImage(id);
  await prisma.post.update({
    where: { id },
    data: { imageUrl: null, imageFilename: null },
    select: { id: true },
  });
  if (image) await deleteFile(image);
  refresh();
}
