"use client";

import type { PackingBatch } from "@prisma/client";
import { formatDay, plural } from "@/lib/format";
import { useRecords } from "@/hooks/use-records";
import { useToday } from "@/hooks/use-stored";
import { Icon } from "@/components/icons";
import { ConfirmX } from "@/components/sheet";
import { Empty } from "@/components/ui";
import { deletePackingBatch } from "./actions";

type CompletedBatch = PackingBatch & { itemCount: number; units: number };

export function HistoryView({ batches }: { batches: CompletedBatch[] }) {
  const today = useToday();
  const { records, run } = useRecords(batches);

  return (
    <details className="card disclosure">
      <summary>
        <Icon name="chevron" size={14} /> History <span className="count">{records.length}</span>
      </summary>
      {records.length === 0 ? (
        <Empty>Finished packing lists show up here.</Empty>
      ) : (
        <div className="list flat">
          {records.map((b) => (
            <div className="row" key={b.id}>
              <span className="row-main">{b.completedAt ? formatDay(b.completedAt, today) : "No date"}</span>
              <span className="row-meta">
                {plural(b.itemCount, "item")} · {plural(b.units, "unit")}
              </span>
              <ConfirmX
                label="Delete this list from history"
                onConfirm={() => run({ type: "remove", id: b.id }, () => deletePackingBatch(b.id))}
              />
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
