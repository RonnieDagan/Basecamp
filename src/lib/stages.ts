import type { StageStatus } from "@prisma/client";

export const STAGE_NAMES = [
  "Sourcing",
  "Production",
  "Booked",
  "In transit",
  "Customs",
  "Delivered",
] as const;

export const stageStatusLabels: Record<StageStatus, string> = {
  Pending: "Pending",
  Current: "Current",
  Done: "Done",
};

/** Predictable, so a timeline's stages can be edited before the server confirms it. */
export function stageId(timelineId: string, order: number) {
  return `${timelineId}-${order}`;
}
