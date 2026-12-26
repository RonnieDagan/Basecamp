"use client";

import type { Scratchpad } from "@prisma/client";
import { newId } from "@/hooks/use-editor";
import { useRecords } from "@/hooks/use-records";
import { Icon } from "@/components/icons";
import { ConfirmX } from "@/components/sheet";
import { createScratchpad, deleteScratchpad, renameScratchpad } from "./actions";
import { ScratchpadEditor } from "./scratchpad-editor";

export function ScratchpadsView({ pads }: { pads: Scratchpad[] }) {
  const { records, run } = useRecords(pads);
  const sorted = [...records].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  function add() {
    const now = new Date();
    const record = { id: newId(), label: "Scratchpad", content: "", createdAt: now, updatedAt: now };
    void run({ type: "add", record }, () => createScratchpad(record.id));
  }

  function rename(pad: Scratchpad, input: HTMLInputElement) {
    const label = input.value.trim();
    if (!label) input.value = pad.label;
    else if (label !== pad.label) {
      void run({ type: "update", id: pad.id, patch: { label } }, () => renameScratchpad(pad.id, label));
    }
  }

  return (
    <>
      <div className="pads">
        {sorted.map((pad) => (
          <div className="card pad" key={pad.id}>
            <div className="pad-head">
              <input
                className="pad-label"
                defaultValue={pad.label}
                aria-label="Scratchpad name"
                onBlur={(e) => rename(pad, e.target)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
              <ConfirmX
                label={`Delete ${pad.label}`}
                onConfirm={() => run({ type: "remove", id: pad.id }, () => deleteScratchpad(pad.id))}
              />
            </div>
            <ScratchpadEditor id={pad.id} content={pad.content} updatedAt={pad.updatedAt.getTime()} />
          </div>
        ))}
      </div>
      <button type="button" className="btn ghost small" onClick={add}>
        <Icon name="plus" size={14} /> Add scratchpad
      </button>
    </>
  );
}
