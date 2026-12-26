"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseShipment, recordId } from "@/lib/records";

function refresh() {
  revalidatePath("/shipments");
  revalidatePath("/dashboard");
}

export async function createShipment(formData: FormData) {
  const data = parseShipment(formData);
  if (!data) throw new Error("Invalid shipment");
  const id = recordId(formData);
  // Upsert, so retrying a save whose reply got lost does not fail or duplicate.
  await prisma.shipment.upsert({ where: { id }, create: { id, ...data }, update: data });
  refresh();
}

export async function updateShipment(formData: FormData) {
  const data = parseShipment(formData);
  if (!data) throw new Error("Invalid shipment");
  await prisma.shipment.update({ where: { id: recordId(formData) }, data });
  refresh();
}

export async function deleteShipment(id: string) {
  await prisma.shipment.deleteMany({ where: { id } });
  refresh();
}

export async function setShipmentFlag(id: string, flagged: boolean) {
  await prisma.shipment.update({ where: { id }, data: { flagged: flagged === true } });
  refresh();
}
