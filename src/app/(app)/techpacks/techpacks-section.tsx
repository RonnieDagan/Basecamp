import { groupByParent, techpackFiles } from "@/lib/files";
import { prisma } from "@/lib/prisma";
import { TechpacksView } from "./techpacks-view";

export async function TechpacksSection() {
  const [techpacks, files] = await Promise.all([
    prisma.techpack.findMany({ orderBy: { createdAt: "desc" } }),
    techpackFiles(),
  ]);
  const byTechpack = groupByParent(files);
  return <TechpacksView techpacks={techpacks.map((t) => ({ ...t, files: byTechpack.get(t.id) ?? [] }))} />;
}
