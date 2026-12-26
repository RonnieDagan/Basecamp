"use client";

import { useRef, useState } from "react";
import type { FileRef } from "@/lib/files";
import { formatFileSize, isViewableImage } from "@/lib/format";
import { Icon } from "./icons";
import { Lightbox } from "./lightbox";
import { ConfirmX } from "./sheet";
import { toast } from "./toaster";
import { Spinner } from "./ui";

export function FileGallery({ files, onDelete }: { files: FileRef[]; onDelete: (file: FileRef) => void }) {
  const [open, setOpen] = useState<FileRef | null>(null);
  if (files.length === 0) return null;

  return (
    <div className="gallery">
      {files.map((file) => {
        const isImage = isViewableImage(file.mimeType);
        const isVideo = file.mimeType?.startsWith("video/");
        return (
          <figure key={file.id} className="gallery-item">
            {isImage || isVideo ? (
              <button type="button" onClick={() => setOpen(file)} aria-label={`Preview ${file.filename}`}>
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.url} alt="" loading="lazy" decoding="async" />
                ) : (
                  <>
                    <video src={file.url} muted preload="metadata" />
                    <span className="play">
                      <Icon name="play" />
                    </span>
                  </>
                )}
              </button>
            ) : (
              <a href={file.url} target="_blank" rel="noreferrer" className="file-tile">
                <Icon name="file" size={26} />
              </a>
            )}
            <figcaption>
              <span title={file.filename}>
                {file.filename || "Untitled"} <small>{formatFileSize(file.size)}</small>
              </span>
              <ConfirmX label={`Delete ${file.filename}`} onConfirm={() => onDelete(file)} />
            </figcaption>
          </figure>
        );
      })}
      {open && (
        <Lightbox
          url={open.url}
          alt={open.filename}
          video={open.mimeType?.startsWith("video/")}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

/** Choose, drop or paste files. They upload right away. */
export function FileDrop({
  upload,
  accept,
  multiple = true,
  label = "Add files",
}: {
  upload: (files: File[]) => Promise<void>;
  accept?: string;
  multiple?: boolean;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function send(list: FileList | null) {
    let files = Array.from(list ?? []);
    if (accept) {
      const kinds = accept.split(",").map((a) => a.replace("*", ""));
      files = files.filter((f) => kinds.some((k) => f.type.startsWith(k)));
    }
    if (!multiple) files = files.slice(0, 1);
    if (files.length === 0 || busy) return;
    setBusy(true);
    try {
      await upload(files);
    } catch {
      toast("Upload failed. The file may be too large, or the connection dropped.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div
      className={`drop${over ? " over" : ""}`}
      tabIndex={0}
      role="group"
      aria-label={`${label}: choose, drop or paste`}
      onPaste={(e) => {
        if (e.clipboardData.files.length > 0) {
          e.preventDefault();
          send(e.clipboardData.files);
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        send(e.dataTransfer.files);
      }}
    >
      <button type="button" className="btn ghost small" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? <Spinner /> : <Icon name="plus" size={14} />}
        {busy ? "Uploading…" : label}
      </button>
      <span className="drop-hint">or drop here, or click this box and paste</span>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => send(e.target.files)}
      />
    </div>
  );
}

/** The form every upload action expects. */
export function uploadForm(parentId: string, files: File[]) {
  const formData = new FormData();
  formData.set("parentId", parentId);
  for (const file of files) formData.append("files", file);
  return formData;
}
