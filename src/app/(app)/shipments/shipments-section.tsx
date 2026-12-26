import { prisma } from "@/lib/prisma";
import { ShipmentsView } from "./shipments-view";

export async function ShipmentsSection() {
  return <ShipmentsView shipments={await prisma.shipment.findMany({ orderBy: { createdAt: "desc" } })} />;
}
