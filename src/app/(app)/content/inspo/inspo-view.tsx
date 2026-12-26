"use client";

import { useState } from "react";
import type { InspoFolder } from "@prisma/client";
import { categoryColor } from "@/lib/category-color";
import type { FileRef } from "@/lib/files";
import { isViewableImage, plural } from "@/lib/format";
import { parseFolder } from "@/lib/records";
import { newId } from "@/hooks/use-editor";
import { useRecordList } from "@/hooks/use-record-list";
import { Field, NotesField } from "@/components/fields";
import { FileDrop, FileGallery, uploadForm } from "@/components/file-gallery";
import { Icon } from "@/components/icons";
import { Cover, MediaCard } from "@/components/media-card";
import { ConfirmX, RecordSheet } from "@/components/sheet";
import { Empty, Tabs, ViewHeader } from "@/components/ui";
import {
  addInspoLink,
  createFolder,
  deleteFolder,
  deleteInspoItem,
  updateFolder,
  uploadInspoMedia,
} from "./actions";
import { CategoryPicker } from "./category-picker";

type InspoLink = { id: string; url: string; label: string | null };
type Folder = InspoFolder & { files: FileRef[]; links: InspoLink[] };

export function InspoView({ folders }: { folders: Folder[] }) {
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/content/inspo",
    server: folders,
    parse: parseFolder,
    defaults: { files: [], links: [] },
    create: createFolder,
    update: updateFolder,
    remove: deleteFolder,
  });
  const [category, setCategory] = useState("");

  const categories = [...new Set(records.map((f) => f.category))].sort();
  const filter = categories.includes(category) ? category : "";
  const visible = records.filter((f) => !filter || f.category === filter);
  const open = records.find((f) => f.id === sheet?.id);

  const removeItem = (itemId: string) =>
    run(
      {
        type: "update",
        id: open!.id,
        patch: (f) => ({
          ...f,
          files: f.files.filter((x) => x.id !== itemId),
          links: f.links.filter((x) => x.id !== itemId),
        }),
      },
      () => deleteInspoItem(itemId)
    );

  return (
    <section>
      <ViewHeader title="Ideas & Photo Inspo" addLabel="Add folder" onAdd={add} />

      {categories.length > 1 && (
        <Tabs
          label="Filter by category"
          value={filter}
          onChange={setCategory}
          options={[{ value: "", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]}
        />
      )}

      {visible.length === 0 ? (
        <Empty>No inspo folders yet. Make one to collect photos, videos and links for a shoot or idea.</Empty>
      ) : (
        <div className="cards">
          {visible.map((f) => {
            const color = categoryColor(f.category);
            return (
              <MediaCard
                key={f.id}
                title={f.name}
                onOpen={() => edit(f)}
                cover={<Cover url={f.files.find((x) => isViewableImage(x.mimeType))?.url} />}
                meta={[plural(f.files.length, "file"), f.links.length > 0 && plural(f.links.length, "link")]}
                tag={
                  <span className="tag" style={{ background: `${color}2e`, color }}>
                    {f.category}
                  </span>
                }
                note={f.description}
              />
            );
          })}
        </div>
      )}

      {sheet && (
        <RecordSheet
          key={sheet.id}
          title={sheet.isNew ? "New folder" : (sheet.draft?.name ?? "Folder")}
          {...sheet.props}
          before={
            open && (
              <div className="sheet-files">
                <FileGallery files={open.files} onDelete={(file) => removeItem(file.id)} />
                <FileDrop
                  accept="image/*,video/*"
                  label="Add photos or videos"
                  upload={(list) => uploadInspoMedia(uploadForm(open.id, list))}
                />
                <Links
                  links={open.links}
                  onDelete={removeItem}
                  onAdd={(link) =>
                    run(
                      {
                        type: "update",
                        id: open.id,
                        patch: (f) =>
                          f.links.some((x) => x.id === link.id) ? f : { ...f, links: [...f.links, link] },
                      },
                      () => addInspoLink({ ...link, folderId: open.id })
                    )
                  }
                />
              </div>
            )
          }
        >
          <Field label="Folder name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Fall lookbook shoot"
            />
          </Field>
          <CategoryPicker categories={categories} defaultValue={sheet.draft?.category} />
          <NotesField
            label="Description"
            name="description"
            defaultValue={sheet.draft?.description}
            placeholder="What this shoot or idea is about"
          />
          {sheet.isNew && <p className="field-hint">You can add photos, videos and links once it&apos;s saved.</p>}
        </RecordSheet>
      )}
    </section>
  );
}

function Links({
  links,
  onAdd,
  onDelete,
}: {
  links: InspoLink[];
  onAdd: (link: InspoLink) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      {links.map((link) => (
        <div className="link-row" key={link.id}>
          <Icon name="link" size={15} />
          <a href={link.url} target="_blank" rel="noreferrer">
            {link.label || link.url}
          </a>
          <ConfirmX label={`Remove link ${link.label || link.url}`} onConfirm={() => onDelete(link.id)} />
        </div>
      ))}
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const url = String(fd.get("url")).trim();
          if (!url) return;
          onAdd({
            id: newId(),
            url: /^https?:\/\//i.test(url) ? url : `https://${url}`,
            label: String(fd.get("label")).trim() || null,
          });
          e.currentTarget.reset();
        }}
      >
        <input name="url" required aria-label="Link address" placeholder="Paste a link" />
        <input name="label" aria-label="Link label" placeholder="Label (optional)" />
        <button type="submit" className="btn ghost small">
          Add link
        </button>
      </form>
    </div>
  );
}
