"use client";

import type { FinanceItem } from "@prisma/client";
import { typeLabels } from "@/lib/finance-labels";
import { daysUntil, formatDue, formatMoney } from "@/lib/format";
import { parseFinance } from "@/lib/records";
import { useRecordList } from "@/hooks/use-record-list";
import { useToday } from "@/hooks/use-stored";
import { DateField, Field, NotesField, SelectField } from "@/components/fields";
import { RecordSheet } from "@/components/sheet";
import { Empty, ViewHeader } from "@/components/ui";
import { createFinanceItem, deleteFinanceItem, updateFinanceItem } from "./actions";

export function FinanceView({ items }: { items: FinanceItem[] }) {
  const today = useToday();
  const { records, edit, add, sheet } = useRecordList({
    path: "/finance",
    server: items,
    parse: parseFinance,
    defaults: {},
    create: createFinanceItem,
    update: updateFinanceItem,
    remove: deleteFinanceItem,
  });

  const sorted = [...records].sort(
    (a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity) || a.name.localeCompare(b.name)
  );
  const groups = [
    { title: "Past due", late: true, items: sorted.filter((f) => f.date && daysUntil(f.date, today) < 0) },
    { title: "Coming up", late: false, items: sorted.filter((f) => f.date && daysUntil(f.date, today) >= 0) },
    { title: "No date", late: false, items: sorted.filter((f) => !f.date) },
  ].filter((g) => g.items.length > 0);

  return (
    <section>
      <ViewHeader title="Finance" addLabel="Add item" onAdd={add} />

      {groups.length === 0 && <Empty>No finance items yet.</Empty>}
      {groups.map((group) => (
        <div key={group.title} className="group">
          <h2 className={`group-title${group.late ? " late" : ""}`}>
            {group.title} <span className="count">{group.items.length}</span>
          </h2>
          <div className="list">
            {group.items.map((f) => (
              <div className="row" key={f.id}>
                <div className="row-main">
                  <button type="button" className="row-title" onClick={() => edit(f)}>
                    {f.name}
                  </button>
                  {f.notes && <span className="row-note">{f.notes}</span>}
                </div>
                <span className="row-meta">{typeLabels[f.type]}</span>
                {f.amount !== null && <span className="row-num">{formatMoney(f.amount)}</span>}
                {f.date && <span className={`row-date${group.late ? " late" : ""}`}>{formatDue(f.date, today)}</span>}
              </div>
            ))}
          </div>
        </div>
      ))}

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New finance item" : "Edit finance item"} {...sheet.props}>
          <Field label="Name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Q3 2026 CDTFA return"
            />
          </Field>
          <div className="form-grid">
            <SelectField label="Type" name="type" labels={typeLabels} defaultValue={sheet.draft?.type ?? "CreditCard"} />
            <DateField label="Due / key date" name="date" defaultValue={sheet.draft?.date} />
            <Field label="Amount ($)">
              <input name="amount" type="number" step="0.01" inputMode="decimal" defaultValue={sheet.draft?.amount ?? ""} />
            </Field>
          </div>
          <NotesField defaultValue={sheet.draft?.notes} />
        </RecordSheet>
      )}
    </section>
  );
}
