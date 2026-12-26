"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseCatalogProduct, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/packing");
  revalidatePath("/dashboard");
}

type ImportRow = { productName: string; size: string; needed: number };

async function upsertCatalogFromRows(rows: ImportRow[]) {
  const sizesByProduct = new Map<string, Set<string>>();
  for (const r of rows) {
    if (!r.productName || !r.size) continue;
    if (!sizesByProduct.has(r.productName)) sizesByProduct.set(r.productName, new Set());
    sizesByProduct.get(r.productName)!.add(r.size);
  }
  const names = Array.from(sizesByProduct.keys());
  if (names.length === 0) return;

  const existing = await prisma.catalogProduct.findMany({ where: { name: { in: names } } });
  const existingByName = new Map(existing.map((c) => [c.name, c]));

  await Promise.all(
    names.map(async (name) => {
      const sizes = Array.from(sizesByProduct.get(name)!);
      const existingProduct = existingByName.get(name);
      if (!existingProduct) {
        await prisma.catalogProduct.create({ data: { name, sizes } });
      } else {
        const merged = Array.from(new Set([...existingProduct.sizes, ...sizes]));
        if (merged.length !== existingProduct.sizes.length) {
          await prisma.catalogProduct.update({ where: { id: existingProduct.id }, data: { sizes: merged } });
        }
      }
    })
  );
}

export async function createCatalogProduct(formData: FormData) {
  const data = parseCatalogProduct(formData);
  if (!data) throw new Error("Invalid product");
  const id = recordId(formData);
  await prisma.catalogProduct.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateCatalogProduct(formData: FormData) {
  const data = parseCatalogProduct(formData);
  if (!data) throw new Error("Invalid product");
  await prisma.catalogProduct.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteCatalogProduct(id: string) {
  await prisma.catalogProduct.deleteMany({ where: { id } });
  refresh();
}

export async function startBatch() {
  const existing = await prisma.packingBatch.findFirst({
    where: { status: { in: ["Draft", "Active"] } },
  });
  if (!existing) await prisma.packingBatch.create({ data: {} });
  refresh();
}

export type NewPackingItem = { id: string; productName: string; size: string; needed: number };

export async function addPackingItems(batchId: string, items: NewPackingItem[]) {
  const batch = await prisma.packingBatch.findUnique({ where: { id: batchId } });
  if (batch?.status !== "Draft") throw new Error("This list is no longer being built");
  const valid = items.every((i) => i.productName && i.size && Number.isInteger(i.needed) && i.needed > 0);
  if (!valid) throw new Error("Invalid items");

  await prisma.packingItem.createMany({
    data: items.map(({ id, productName, size, needed }) => ({
      id,
      batchId,
      productName,
      size,
      needed,
      remaining: needed,
    })),
    skipDuplicates: true,
  });
  refresh();
}

/** Returns how many rows were added. */
export async function importCsv(formData: FormData): Promise<number> {
  const file = formData.get("file");
  let text = "";
  if (file instanceof File && file.size > 0) {
    text = await file.text();
  } else {
    text = String(formData.get("csvText") ?? "");
  }
  text = text.trim();
  if (!text) return 0;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return 0;

  const firstCols = lines[0].split(",");
  const startIdx = Number.isFinite(Number(firstCols[2]?.trim())) ? 0 : 1;

  const rows: ImportRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length < 3) continue;
    const productName = cols[0].trim();
    const size = cols[1].trim();
    const needed = Math.round(Number(cols[2].trim()));
    if (!productName || !size || !Number.isFinite(needed) || needed <= 0) continue;
    rows.push({ productName, size, needed });
  }
  if (rows.length === 0) return 0;

  let batch = await prisma.packingBatch.findFirst({ where: { status: { in: ["Draft", "Active"] } } });
  if (!batch) {
    batch = await prisma.packingBatch.create({ data: {} });
  } else if (batch.status !== "Draft") {
    return 0;
  }

  const batchId = batch.id;
  await prisma.packingItem.createMany({
    data: rows.map((r) => ({ batchId, ...r, remaining: r.needed })),
  });
  await upsertCatalogFromRows(rows);
  refresh();
  return rows.length;
}

export async function removePackingItem(id: string) {
  await prisma.packingItem.deleteMany({ where: { id, batch: { status: "Draft" } } });
  refresh();
}

export async function startPacking(batchId: string) {
  const { count } = await prisma.packingBatch.updateMany({
    where: { id: batchId, status: "Draft", items: { some: {} } },
    data: { status: "Active" },
  });
  if (count === 0) throw new Error("Nothing to pack");
  refresh();
}

/** Saves the latest count of every item touched since the last save, in one statement. */
export async function setPackingCounts(counts: Array<{ id: string; remaining: number }>) {
  if (!counts.every((c) => typeof c.id === "string" && Number.isInteger(c.remaining))) {
    throw new Error("Invalid count");
  }
  const ids = counts.map((c) => c.id);
  const remaining = counts.map((c) => c.remaining);
  await prisma.$executeRaw`
    UPDATE "PackingItem" i SET remaining = greatest(0, least(i.needed, v.remaining))
    FROM unnest(${ids}::text[], ${remaining}::int[]) AS v(id, remaining), "PackingBatch" b
    WHERE i.id = v.id AND b.id = i."batchId" AND b.status = 'Active'`;
  refresh();
}

export async function completeBatch(batchId: string) {
  const { count } = await prisma.packingBatch.updateMany({
    where: { id: batchId, status: "Active", items: { some: {}, every: { remaining: 0 } } },
    data: { status: "Completed", completedAt: new Date() },
  });
  if (count === 0) throw new Error("Not everything is packed");
  refresh();
}

export async function deletePackingBatch(id: string) {
  await prisma.packingBatch.deleteMany({ where: { id, status: "Completed" } });
  refresh();
}
