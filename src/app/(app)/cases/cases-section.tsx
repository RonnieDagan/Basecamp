import { prisma } from "@/lib/prisma";
import { CasesView } from "./cases-view";

export async function CasesSection() {
  return <CasesView cases={await prisma.case.findMany({ orderBy: { createdAt: "desc" } })} />;
}
