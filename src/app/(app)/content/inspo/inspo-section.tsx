import { groupByParent, inspoFiles } from "@/lib/files";
import { prisma } from "@/lib/prisma";
import { InspoView } from "./inspo-view";

export async function InspoSection() {
  const [folders, files] = await Promise.all([
    prisma.inspoFolder.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          where: { type: "Link" },
          orderBy: { createdAt: "asc" },
          select: { id: true, url: true, label: true },
        },
      },
    }),
    inspoFiles(),
  ]);
  const byFolder = groupByParent(files);
  return (
    <InspoView
      folders={folders.map(({ items, ...f }) => ({ ...f, links: items, files: byFolder.get(f.id) ?? [] }))}
    />
  );
}
