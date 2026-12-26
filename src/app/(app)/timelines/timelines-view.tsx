"use client";

import { useState } from "react";
import type { StageStatus, Timeline, TimelineStage } from "@prisma/client";
import type { FileRef } from "@/lib/files";
import { parseTimeline } from "@/lib/records";
import { stageId, stageStatusLabels, STAGE_NAMES } from "@/lib/stages";
import { useRecordList } from "@/hooks/use-record-list";
import { Field, FlagField, LinksIn, NotesField } from "@/components/fields";
import { FileDrop, FileGallery, uploadForm } from "@/components/file-gallery";
import { FlagButton } from "@/components/flag-button";
import { Icon } from "@/components/icons";
import { RecordSheet } from "@/components/sheet";
import { Empty, Tabs, ViewHeader } from "@/components/ui";
import {
  createTimeline,
  deleteAttachment,
  deleteTimeline,
  setStageNotes,
  setStageStatuses,
  setTimelineFlag,
  updateTimeline,
  uploadAttachments,
} from "./actions";

type Stage = TimelineStage & { files: FileRef[] };
type TimelineRecord = Timeline & { stages: Stage[] };
type ChangeStages = (update: (stage: Stage) => Stage, save: () => Promise<void>) => void;

export function TimelinesView({ timelines }: { timelines: TimelineRecord[] }) {
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/timelines",
    server: timelines,
    parse: parseTimeline,
    defaults: { stages: [] },
    create: createTimeline,
    update: updateTimeline,
    remove: deleteTimeline,
  });

  return (
    <section>
      <ViewHeader title="Timelines" addLabel="Add timeline" onAdd={add} />
      {records.length === 0 ? (
        <Empty>No timelines yet. Add one to track a product run or goal from sourcing to delivery.</Empty>
      ) : (
        records.map((t) => (
          <TimelineCard
            key={t.id}
            timeline={t.stages.length > 0 ? t : { ...t, stages: newStages(t.id, t.createdAt) }}
            onEdit={() => edit(t)}
            onToggleFlag={() =>
              run({ type: "update", id: t.id, patch: { flagged: !t.flagged } }, () => setTimelineFlag(t.id, !t.flagged))
            }
            changeStages={(update, save) =>
              void run(
                {
                  type: "update",
                  id: t.id,
                  patch: (r) => ({
                    ...r,
                    stages: (r.stages.length > 0 ? r.stages : newStages(r.id, r.createdAt)).map(update),
                  }),
                },
                save
              )
            }
          />
        ))
      )}

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New timeline" : "Edit timeline"} {...sheet.props}>
          <Field label="Name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Switch-Back Pants, Run 3, or any goal"
            />
          </Field>
          <FlagField defaultChecked={sheet.draft?.flagged} />
          <NotesField defaultValue={sheet.draft?.notes} placeholder="What this run or goal is about" />
        </RecordSheet>
      )}
    </section>
  );
}

/** Matches what the server creates, for a timeline that is still being saved. */
function newStages(timelineId: string, createdAt: Date): Stage[] {
  return STAGE_NAMES.map((name, order) => ({
    id: stageId(timelineId, order),
    timelineId,
    name,
    order,
    status: order === 0 ? "Current" : "Pending",
    notes: null,
    files: [],
    createdAt,
    updatedAt: createdAt,
  }));
}

function TimelineCard({
  timeline,
  onEdit,
  onToggleFlag,
  changeStages,
}: {
  timeline: TimelineRecord;
  onEdit: () => void;
  onToggleFlag: () => void;
  changeStages: ChangeStages;
}) {
  const [openStage, setOpenStage] = useState<string | null>(null);
  const { stages } = timeline;
  const stage = stages.find((s) => s.id === openStage);
  const finished = stages.every((s) => s.status === "Done");

  return (
    <article className={`card timeline${timeline.flagged ? " flagged" : ""}`}>
      <header className="timeline-head">
        <FlagButton flagged={timeline.flagged} name={timeline.name} onToggle={onToggleFlag} />
        <div className="row-main">
          <button type="button" className="row-title" onClick={onEdit}>
            {timeline.name}
          </button>
          {timeline.notes && <span className="row-note">{timeline.notes}</span>}
        </div>
        <span className="row-meta">
          {finished ? "Complete" : `${stages.filter((s) => s.status === "Done").length} of ${stages.length} done`}
        </span>
      </header>

      <div className="trail">
        {stages.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`stage ${s.status.toLowerCase()}`}
            aria-expanded={s.id === openStage}
            aria-label={`${s.name}: ${stageStatusLabels[s.status]}`}
            onClick={() => setOpenStage(s.id === openStage ? null : s.id)}
          >
            <span className="stage-dot">{s.status === "Done" && <Icon name="check" size={11} />}</span>
            <span className="stage-name">{s.name}</span>
            {(s.notes || s.files.length > 0) && <span className="stage-has" title="Has notes or files" />}
          </button>
        ))}
      </div>

      {stage && <StagePanel key={stage.id} stage={stage} next={stages[stages.indexOf(stage) + 1]} change={changeStages} />}
    </article>
  );
}

function StagePanel({ stage, next, change }: { stage: Stage; next?: Stage; change: ChangeStages }) {
  function setStatuses(changes: Array<{ id: string; status: StageStatus }>) {
    const byId = new Map(changes.map((c) => [c.id, c.status]));
    change(
      (s) => ({ ...s, status: byId.get(s.id) ?? s.status }),
      () => setStageStatuses(changes)
    );
  }

  function saveNotes(value: string) {
    const notes = value.trim() || null;
    if (notes === stage.notes) return;
    change((s) => (s.id === stage.id ? { ...s, notes } : s), () => setStageNotes(stage.id, value));
  }

  return (
    <div className="stage-panel">
      <div className="toolbar">
        <h3>{stage.name}</h3>
        <span className="grow" />
        <Tabs
          label={`${stage.name} status`}
          value={stage.status}
          onChange={(status) => setStatuses([{ id: stage.id, status }])}
          options={(Object.keys(stageStatusLabels) as StageStatus[]).map((value) => ({
            value,
            label: stageStatusLabels[value],
          }))}
        />
        {stage.status === "Current" && next?.status === "Pending" && (
          <button
            type="button"
            className="btn small"
            onClick={() =>
              setStatuses([
                { id: stage.id, status: "Done" },
                { id: next.id, status: "Current" },
              ])
            }
          >
            Finish and start {next.name}
          </button>
        )}
      </div>
      <Field label="Notes" hint="Saves when you click away.">
        <textarea
          rows={3}
          defaultValue={stage.notes ?? ""}
          placeholder="What happened, who to follow up with, dates"
          onBlur={(e) => saveNotes(e.target.value)}
        />
      </Field>
      <LinksIn text={stage.notes} />
      <FileGallery
        files={stage.files}
        onDelete={(file) =>
          change(
            (s) => ({ ...s, files: s.files.filter((f) => f.id !== file.id) }),
            () => deleteAttachment(file.id)
          )
        }
      />
      <FileDrop upload={(files) => uploadAttachments(uploadForm(stage.id, files))} />
    </div>
  );
}
