"use client";

import type { Techpack, TechpackStatus } from "@prisma/client";
import type { FileRef } from "@/lib/files";
import { isViewableImage, plural } from "@/lib/format";
import { parseTechpack } from "@/lib/records";
import { categoryLabels, statusLabels } from "@/lib/techpack-labels";
import { useRecordList } from "@/hooks/use-record-list";
import { Field, NotesField, SelectField } from "@/components/fields";
import { FileDrop, FileGallery, uploadForm } from "@/components/file-gallery";
import { Cover, MediaCard } from "@/components/media-card";
import { RecordSheet } from "@/components/sheet";
import { Empty, Tag, ViewHeader } from "@/components/ui";
import { createTechpack, deleteTechpack, deleteTechpackFile, updateTechpack, uploadTechpackFiles } from "./actions";

const TONES = { Active: "moss", UnderRevision: "clay", Draft: "dim", Discontinued: "dim" } as const satisfies Record<
  TechpackStatus,
  string
>;

export function TechpacksView({ techpacks }: { techpacks: Array<Techpack & { files: FileRef[] }> }) {
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/techpacks",
    server: techpacks,
    parse: parseTechpack,
    defaults: { files: [] },
    create: createTechpack,
    update: updateTechpack,
    remove: deleteTechpack,
  });
  const files = records.find((t) => t.id === sheet?.id)?.files ?? [];

  return (
    <section>
      <ViewHeader title="Techpacks" addLabel="Add techpack" onAdd={add} />
      {records.length === 0 ? (
        <Empty>No techpacks yet.</Empty>
      ) : (
        <div className="cards">
          {records.map((t) => (
            <MediaCard
              key={t.id}
              title={t.name}
              onOpen={() => edit(t)}
              cover={<Cover url={t.files.find((f) => isViewableImage(f.mimeType))?.url} />}
              meta={[categoryLabels[t.category], t.version, t.files.length > 0 && plural(t.files.length, "file")]}
              tag={<Tag tone={TONES[t.status]}>{statusLabels[t.status]}</Tag>}
              note={t.notes}
            />
          ))}
        </div>
      )}

      {sheet && (
        <RecordSheet
          key={sheet.id}
          title={sheet.isNew ? "New techpack" : "Edit techpack"}
          {...sheet.props}
          before={
            !sheet.isNew && (
              <div className="sheet-files">
                <FileGallery
                  files={files}
                  onDelete={(file) =>
                    run(
                      {
                        type: "update",
                        id: sheet.id,
                        patch: (t) => ({ ...t, files: t.files.filter((f) => f.id !== file.id) }),
                      },
                      () => deleteTechpackFile(file.id)
                    )
                  }
                />
                <FileDrop upload={(list) => uploadTechpackFiles(uploadForm(sheet.id, list))} />
              </div>
            )
          }
        >
          <Field label="Product name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Core thermal"
            />
          </Field>
          <div className="form-grid">
            <SelectField label="Category" name="category" labels={categoryLabels} defaultValue={sheet.draft?.category ?? "Pants"} />
            <Field label="Version">
              <input name="version" defaultValue={sheet.draft?.version} placeholder="v1" />
            </Field>
            <SelectField label="Status" name="status" labels={statusLabels} defaultValue={sheet.draft?.status ?? "Active"} />
          </div>
          <NotesField
            label="Materials and notes"
            defaultValue={sheet.draft?.notes}
            placeholder="Fabric, print method, sizing"
          />
          {sheet.isNew && <p className="field-hint">You can add images and spec files once it&apos;s saved.</p>}
        </RecordSheet>
      )}
    </section>
  );
}
