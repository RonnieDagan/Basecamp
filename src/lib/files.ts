import "server-only";
import { prisma } from "./prisma";

/**
 * Files saved without Blob storage live in the database as base64 text. Sending those with
 * every page made each click re-download every image, so lists only ever get a link:
 * the Blob URL when there is one, or /files/… which streams (and caches) the stored copy.
 */
export type FileRef = {
  id: string;
  parentId: string;
  url: string;
  filename: string;
  mimeType: string | null;
  size: number | null;
};

type RawRef = Omit<FileRef, "url"> & { url: string | null };

function withUrls(kind: string, rows: RawRef[]): FileRef[] {
  return rows.map((r) => ({ ...r, url: r.url ?? `/files/${kind}/${r.id}` }));
}

export async function techpackFiles() {
  return withUrls(
    "techpack",
    await prisma.$queryRaw<RawRef[]>`
      SELECT id, "techpackId" AS "parentId", filename, "mimeType", size,
             CASE WHEN left("blobUrl", 5) = 'data:' THEN NULL ELSE "blobUrl" END AS url
      FROM "TechpackImage" ORDER BY "createdAt", id`
  );
}

export async function stageFiles() {
  return withUrls(
    "attachment",
    await prisma.$queryRaw<RawRef[]>`
      SELECT id, "timelineStageId" AS "parentId", filename, "mimeType", size,
             CASE WHEN left("blobUrl", 5) = 'data:' THEN NULL ELSE "blobUrl" END AS url
      FROM "Attachment" ORDER BY "createdAt", id`
  );
}

export async function inspoFiles() {
  return withUrls(
    "inspo",
    await prisma.$queryRaw<RawRef[]>`
      SELECT id, "folderId" AS "parentId", coalesce(filename, '') AS filename, "mimeType", size,
             CASE WHEN left(url, 5) = 'data:' THEN NULL ELSE url END AS url
      FROM "InspoItem" WHERE type <> 'Link' ORDER BY "createdAt", id`
  );
}

/** Post id → image link. The timestamp changes the link when an image is replaced. */
export async function postImages() {
  const rows = await prisma.$queryRaw<Array<{ id: string; url: string | null; version: Date }>>`
    SELECT id, "updatedAt" AS version,
           CASE WHEN left("imageUrl", 5) = 'data:' THEN NULL ELSE "imageUrl" END AS url
    FROM "Post" WHERE "imageUrl" IS NOT NULL`;
  return new Map(rows.map((r) => [r.id, r.url ?? `/files/post/${r.id}?v=${r.version.getTime()}`]));
}

export function groupByParent(files: FileRef[]) {
  const map = new Map<string, FileRef[]>();
  for (const file of files) {
    const list = map.get(file.parentId);
    if (list) list.push(file);
    else map.set(file.parentId, [file]);
  }
  return map;
}
