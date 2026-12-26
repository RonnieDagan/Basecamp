"use client";

import { toast } from "@/components/toaster";
import { newId, useEditor } from "./use-editor";
import { useRecords } from "./use-records";

type Fields = Record<string, unknown>;

/** Everything a list with an add/edit panel needs: instant updates, saving, and undo on failure. */
export function useRecordList<T extends { id: string; createdAt: Date; updatedAt: Date }, F extends Fields>({
  path,
  server,
  parse,
  defaults,
  invalidMessage,
  create,
  update,
  remove,
}: {
  path: string;
  server: T[];
  parse: (formData: FormData) => F | null;
  /** Fields a new record has that the form doesn't ask for. */
  defaults: Omit<T, keyof F | "id" | "createdAt" | "updatedAt">;
  invalidMessage?: string;
  create: (formData: FormData) => Promise<void>;
  update: (formData: FormData) => Promise<void>;
  remove: (id: string) => Promise<void>;
}) {
  const { records, run } = useRecords(server);
  const editor = useEditor<T>(path);
  const { current } = editor;

  async function save(formData: FormData) {
    if (!current) return;
    const { isNew, draft } = current;
    const id = draft?.id ?? newId();
    formData.set("id", id);
    const fields = parse(formData);
    if (!fields) {
      toast(invalidMessage ?? "Please fill in the name first.");
      return;
    }
    const now = new Date();
    const record = { ...defaults, createdAt: now, ...draft, ...fields, id, updatedAt: now } as unknown as T;
    editor.close();
    const saved = isNew
      ? await run({ type: "add", record }, () => create(formData))
      : await run({ type: "update", id, patch: fields as unknown as Partial<T> }, () => update(formData));
    if (!saved) editor.restore(record, isNew);
  }

  return {
    records,
    run,
    edit: editor.edit,
    add: editor.create,
    /** Props for RecordSheet, or null while the panel is closed. */
    sheet: current && {
      id: current.id,
      isNew: current.isNew,
      draft: current.draft,
      props: {
        onSubmit: (formData: FormData) => void save(formData),
        onClose: editor.close,
        onDelete: current.isNew
          ? undefined
          : () => {
              editor.close();
              void run({ type: "remove", id: current.id }, () => remove(current.id));
            },
      },
    },
  };
}
