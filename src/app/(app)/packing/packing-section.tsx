import { prisma } from "@/lib/prisma";
import { CatalogView } from "./catalog-view";
import { HistoryView } from "./history-view";
import { PackingView } from "./packing-view";

/** `full` adds the product catalog and history, which only the packing page itself shows. */
export async function PackingSection({ full = false }: { full?: boolean }) {
  const [batch, catalog, history] = await Promise.all([
    prisma.packingBatch.findFirst({
      where: { status: { in: ["Draft", "Active"] } },
      include: { items: { orderBy: [{ productName: "asc" }, { createdAt: "asc" }, { id: "asc" }] } },
    }),
    prisma.catalogProduct.findMany({ orderBy: { name: "asc" } }),
    full
      ? prisma.packingBatch.findMany({
          where: { status: "Completed" },
          orderBy: { completedAt: "desc" },
          include: { items: { select: { needed: true } } },
        })
      : [],
  ]);

  return (
    <>
      <PackingView batch={batch} catalog={catalog} />
      {full && (
        <>
          <CatalogView products={catalog} />
          <HistoryView
            batches={history.map(({ items, ...b }) => ({
              ...b,
              itemCount: items.length,
              units: items.reduce((sum, i) => sum + i.needed, 0),
            }))}
          />
        </>
      )}
    </>
  );
}
