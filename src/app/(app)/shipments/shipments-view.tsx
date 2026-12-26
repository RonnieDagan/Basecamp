"use client";

import type { Shipment } from "@prisma/client";
import { daysUntil, formatDue } from "@/lib/format";
import { parseShipment } from "@/lib/records";
import { useRecordList } from "@/hooks/use-record-list";
import { useToday } from "@/hooks/use-stored";
import { DateField, Field, FlagField, NotesField } from "@/components/fields";
import { FlagButton } from "@/components/flag-button";
import { RecordSheet } from "@/components/sheet";
import { Empty, ViewHeader } from "@/components/ui";
import { createShipment, deleteShipment, setShipmentFlag, updateShipment } from "./actions";

export function ShipmentsView({ shipments }: { shipments: Shipment[] }) {
  const today = useToday();
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/shipments",
    server: shipments,
    parse: parseShipment,
    defaults: {},
    create: createShipment,
    update: updateShipment,
    remove: deleteShipment,
  });

  // Soonest arrival first; shipments without a date go last.
  const sorted = [...records].sort((a, b) => (a.eta?.getTime() ?? Infinity) - (b.eta?.getTime() ?? Infinity) || 0);

  return (
    <section>
      <ViewHeader title="Shipments" addLabel="Add shipment" onAdd={add} />

      {sorted.length === 0 ? (
        <Empty>No shipments yet.</Empty>
      ) : (
        <div className="list">
          {sorted.map((s) => (
            <div className="row" key={s.id}>
              <FlagButton
                flagged={s.flagged}
                name={s.name}
                onToggle={() =>
                  run({ type: "update", id: s.id, patch: { flagged: !s.flagged } }, () =>
                    setShipmentFlag(s.id, !s.flagged)
                  )
                }
              />
              <div className="row-main">
                <button type="button" className="row-title" onClick={() => edit(s)}>
                  {s.name}
                </button>
                {s.notes && <span className="row-note">{s.notes}</span>}
              </div>
              <span className="row-meta mono selectable">{s.tracking ?? "No tracking"}</span>
              <span className={`row-date${s.eta && daysUntil(s.eta, today) < 0 ? " late" : ""}`}>
                {s.eta ? formatDue(s.eta, today) : "No ETA"}
              </span>
            </div>
          ))}
        </div>
      )}

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New shipment" : "Edit shipment"} {...sheet.props}>
          <Field label="Name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Switch-Back Pants, Run 3"
            />
          </Field>
          <div className="form-grid">
            <Field label="Tracking number">
              <input name="tracking" defaultValue={sheet.draft?.tracking ?? ""} placeholder="Last-leg carrier" />
            </Field>
            <DateField label="ETA" name="eta" defaultValue={sheet.draft?.eta} />
          </div>
          <FlagField defaultChecked={sheet.draft?.flagged} />
          <NotesField defaultValue={sheet.draft?.notes} placeholder="Freight method, manufacturer, incoterm" />
        </RecordSheet>
      )}
    </section>
  );
}
