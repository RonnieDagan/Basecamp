import Link from "next/link";
import { groupByParent, stageFiles } from "@/lib/files";
import { prisma } from "@/lib/prisma";
import { TimelinesView } from "./timelines-view";

export async function TimelinesSection({ limit }: { limit?: number }) {
  const [timelines, files, total] = await Promise.all([
    prisma.timeline.findMany({
      orderBy: { createdAt: "desc" },
      include: { stages: { orderBy: { order: "asc" } } },
      take: limit,
    }),
    stageFiles(),
    limit ? prisma.timeline.count() : 0,
  ]);
  const byStage = groupByParent(files);

  return (
    <>
      <TimelinesView
        timelines={timelines.map((t) => ({
          ...t,
          stages: t.stages.map((s) => ({ ...s, files: byStage.get(s.id) ?? [] })),
        }))}
      />
      {limit !== undefined && total > limit && (
        <p className="more-link">
          Showing the newest {limit} of {total}. <Link href="/timelines">View all timelines</Link>
        </p>
      )}
    </>
  );
}
