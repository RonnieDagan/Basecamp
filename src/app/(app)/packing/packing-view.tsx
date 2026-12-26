"use client";

import { useRef, useState } from "react";
import type { CatalogProduct, PackingBatch, PackingItem } from "@prisma/client";
import { newId } from "@/hooks/use-editor";
import { useRecords } from "@/hooks/use-records";
import { Field } from "@/components/fields";
import { Icon } from "@/components/icons";
import { PendingButton } from "@/components/pending-button";
import { ConfirmButton, ConfirmX, Sheet } from "@/components/sheet";
import { toast } from "@/components/toaster";
import { Empty, Spinner, ViewHeader } from "@/components/ui";
import { plural } from "@/lib/format";
import {
  addPackingItems,
  completeBatch,
  importCsv,
  removePackingItem,
  setPackingCounts,
  startBatch,
  startPacking,
} from "./actions";
import { AddItemForm } from "./add-item-form";

export function PackingView({
  batch,
  catalog,
}: {
  batch: (PackingBatch & { items: PackingItem[] }) | null;
  catalog: CatalogProduct[];
}) {
  const step = batch === null ? 0 : batch.status === "Draft" ? 1 : 2;
  return (
    <section>
      <ViewHeader title="Packing List" />
      {batch && (
        <ol className="steps">
          {["Build the list", "Pack it", "Done"].map((label, i) => (
            <li key={label} aria-current={step === i + 1 ? "step" : undefined} className={i + 1 < step ? "past" : ""}>
              {label}
            </li>
          ))}
        </ol>
      )}
      {!batch ? (
        <Empty>
          <p>No packing list right now.</p>
          <PendingButton action={startBatch}>Start a packing list</PendingButton>
        </Empty>
      ) : batch.status === "Draft" ? (
        <BuildList key={batch.id} batchId={batch.id} items={batch.items} catalog={catalog} />
      ) : (
        <PackList key={batch.id} batchId={batch.id} items={batch.items} />
      )}
    </section>
  );
}

function BuildList({
  batchId,
  items: serverItems,
  catalog,
}: {
  batchId: string;
  items: PackingItem[];
  catalog: CatalogProduct[];
}) {
  const { records: items, run } = useRecords(serverItems);
  const [importing, setImporting] = useState(false);

  function add(productName: string, rows: Array<{ size: string; needed: number }>) {
    const added: PackingItem[] = rows.map((r) => ({
      id: newId(),
      batchId,
      productName,
      ...r,
      remaining: r.needed,
      createdAt: new Date(),
    }));
    const saving = addPackingItems(
      batchId,
      added.map(({ id, size, needed }) => ({ id, productName, size, needed }))
    );
    for (const record of added) void run({ type: "add", record }, () => saving);
  }

  return (
    <div className="card">
      <AddItemForm catalog={catalog} onAdd={add} />

      {items.length === 0 ? (
        <Empty>Add products above, or import a CSV.</Empty>
      ) : (
        <div className="list flat">
          {items.map((item) => (
            <div className="row" key={item.id}>
              <span className="row-main">
                {item.productName} <span className="row-meta">{item.size}</span>
              </span>
              <span className="row-num">{item.needed}</span>
              <ConfirmX
                label={`Remove ${item.productName}, ${item.size}`}
                onConfirm={() => run({ type: "remove", id: item.id }, () => removePackingItem(item.id))}
              />
            </div>
          ))}
        </div>
      )}

      <div className="toolbar end">
        <button type="button" className="btn ghost" onClick={() => setImporting(true)}>
          Import CSV
        </button>
        <span className="grow" />
        <PendingButton disabled={items.length === 0} action={() => startPacking(batchId)}>
          Start packing
        </PendingButton>
      </div>

      {importing && <CsvSheet onClose={() => setImporting(false)} />}
    </div>
  );
}

function CsvSheet({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    try {
      const count = await importCsv(formData);
      if (count === 0) {
        toast("No rows found. Each line needs a product, a size and a quantity.");
        return;
      }
      toast(`Added ${plural(count, "row")}.`);
      onClose();
    } catch {
      toast("Import failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title="Import CSV" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
      >
        <Field label="Choose a file">
          <input type="file" name="file" accept=".csv,text/csv" />
        </Field>
        <Field label="Or paste rows" hint="One per line: product, size, quantity. A header row is fine.">
          <textarea
            name="csvText"
            rows={8}
            placeholder={"product,size,qty_needed\nBear Family Thermal - White,M,14\nForager Beanie - Navy,One Size,3"}
          />
        </Field>
        <div>
          <button type="submit" className="btn" disabled={busy}>
            {busy && <Spinner />} Import
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function PackList({ batchId, items: serverItems }: { batchId: string; items: PackingItem[] }) {
  const { records: items, run } = useRecords(serverItems);
  const waiting = useRef(new Map<string, number>());
  const saving = useRef<Promise<void> | null>(null);

  /** Sends the first tap right away; taps made while it is in flight go out together next. */
  function saveCount(id: string, remaining: number) {
    waiting.current.set(id, remaining);
    saving.current ??= (async () => {
      try {
        while (waiting.current.size > 0) {
          const counts = Array.from(waiting.current, ([id, remaining]) => ({ id, remaining }));
          waiting.current.clear();
          await setPackingCounts(counts);
        }
      } finally {
        waiting.current.clear();
        saving.current = null;
      }
    })();
    return saving.current;
  }

  function setRemaining(item: PackingItem, value: number) {
    const remaining = Math.max(0, Math.min(item.needed, value));
    void run({ type: "update", id: item.id, patch: { remaining } }, () => saveCount(item.id, remaining));
  }

  const needed = items.reduce((sum, i) => sum + i.needed, 0);
  const packed = items.reduce((sum, i) => sum + i.needed - i.remaining, 0);
  const allDone = items.length > 0 && packed === needed;

  return (
    <div className="card">
      <div className="toolbar">
        <strong>
          {packed} of {needed} packed
        </strong>
        <span className="grow" />
        <ConfirmButton
          label="Reset all"
          className="btn ghost small"
          onConfirm={() => items.forEach((i) => i.remaining < i.needed && setRemaining(i, i.needed))}
        />
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Packed"
        aria-valuenow={packed}
        aria-valuemin={0}
        aria-valuemax={needed}
      >
        <div style={{ transform: `scaleX(${needed ? packed / needed : 0})` }} />
      </div>

      <div className="list flat">
        {items.map((item) => {
          const name = `${item.productName}, ${item.size}`;
          const done = item.remaining === 0;
          return (
            <div className={`row packing-row${done ? " done" : ""}`} key={item.id}>
              <div className="row-main stacked">
                <span className="row-name">{item.productName}</span>
                <span className="row-note">
                  {item.size} · {item.needed} needed
                </span>
              </div>
              <div className="qty">
                <button
                  type="button"
                  disabled={item.remaining >= item.needed}
                  onClick={() => setRemaining(item, item.remaining + 1)}
                  aria-label={`Put one back: ${name}`}
                >
                  +
                </button>
                <span className="qty-n" aria-label={`${item.remaining} left`}>
                  {done ? <Icon name="check" size={20} /> : item.remaining}
                  {!done && <small>left</small>}
                </span>
                <button
                  type="button"
                  className="primary"
                  disabled={done}
                  onClick={() => setRemaining(item, item.remaining - 1)}
                  aria-label={`Pack one: ${name}`}
                >
                  −
                </button>
              </div>
              <button
                type="button"
                className="btn ghost small qty-all"
                onClick={() => setRemaining(item, done ? item.needed : 0)}
              >
                {done ? "Reset" : "Pack all"}
              </button>
            </div>
          );
        })}
      </div>

      <div className="toolbar end">
        <span className="grow" />
        <PendingButton
          disabled={!allDone}
          action={async () => {
            await saving.current;
            await completeBatch(batchId);
          }}
        >
          Mark list complete
        </PendingButton>
      </div>
    </div>
  );
}
