import { prisma } from "@/lib/prisma";
import { FinanceView } from "./finance-view";

export async function FinanceSection() {
  return <FinanceView items={await prisma.financeItem.findMany()} />;
}
