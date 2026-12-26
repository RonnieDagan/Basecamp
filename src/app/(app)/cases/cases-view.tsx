"use client";

import { useState } from "react";
import type { Case, CaseStatus } from "@prisma/client";
import { issueLabels, resolutionLabels, statusLabels } from "@/lib/case-labels";
import { parseCase } from "@/lib/records";
import { useRecordList } from "@/hooks/use-record-list";
import { Field, NotesField, Options, SelectField } from "@/components/fields";
import { RecordSheet } from "@/components/sheet";
import { Empty, Tabs, ViewHeader } from "@/components/ui";
import { createCase, deleteCase, setCaseStatus, updateCase } from "./actions";

const TONES: Record<CaseStatus, string> = { Open: "clay", Escalated: "amber", Resolved: "moss" };
type Filter = "active" | "resolved" | "all";

export function CasesView({ cases }: { cases: Case[] }) {
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/cases",
    server: cases,
    parse: parseCase,
    defaults: {},
    create: createCase,
    update: updateCase,
    remove: deleteCase,
  });
  const [filter, setFilter] = useState<Filter>("active");

  const active = records.filter((c) => c.status !== "Resolved");
  const resolved = records.filter((c) => c.status === "Resolved");
  const visible = { active, resolved, all: records }[filter];

  return (
    <section>
      <ViewHeader title="Cases" addLabel="Add case" onAdd={add} />
      <Tabs
        label="Show cases"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "active", label: "Active", count: active.length },
          { value: "resolved", label: "Resolved", count: resolved.length },
          { value: "all", label: "All" },
        ]}
      />

      {visible.length === 0 ? (
        <Empty>{records.length === 0 ? "No cases yet." : `No ${filter} cases.`}</Empty>
      ) : (
        <div className="list">
          {visible.map((c) => (
            <div className="row" key={c.id}>
              <div className="row-main">
                <button type="button" className="row-title" onClick={() => edit(c)}>
                  {c.customer}
                </button>
                {c.notes && <span className="row-note">{c.notes}</span>}
              </div>
              <span className="row-meta">
                {issueLabels[c.issue]}
                {c.resolution !== "Pending" && ` · ${resolutionLabels[c.resolution]}`}
              </span>
              <select
                className={`pill pill-${TONES[c.status]}`}
                aria-label={`Status of ${c.customer}`}
                value={c.status}
                onChange={(e) => {
                  const status = e.target.value as CaseStatus;
                  run({ type: "update", id: c.id, patch: { status } }, () => setCaseStatus(c.id, status));
                }}
              >
                <Options labels={statusLabels} />
              </select>
            </div>
          ))}
        </div>
      )}

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New case" : "Edit case"} {...sheet.props}>
          <Field label="Customer">
            <input
              name="customer"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.customer}
              placeholder="Name, or a batch like “Instagram DMs, pants delay”"
            />
          </Field>
          <div className="form-grid">
            <SelectField label="Issue" name="issue" labels={issueLabels} defaultValue={sheet.draft?.issue ?? "DelayedShipment"} />
            <SelectField label="Status" name="status" labels={statusLabels} defaultValue={sheet.draft?.status ?? "Open"} />
            <SelectField label="Resolution" name="resolution" labels={resolutionLabels} defaultValue={sheet.draft?.resolution ?? "Pending"} />
          </div>
          <NotesField defaultValue={sheet.draft?.notes} />
        </RecordSheet>
      )}
    </section>
  );
}
