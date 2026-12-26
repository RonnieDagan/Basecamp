"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";

export function Lightbox({
  url,
  alt,
  video,
  onClose,
}: {
  url: string;
  alt: string;
  video?: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={alt || "Preview"}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <button type="button" className="icon-btn lightbox-close" aria-label="Close preview">
        <Icon name="close" />
      </button>
      {video ? (
        <video src={url} controls autoPlay onClick={(e) => e.stopPropagation()} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} />
      )}
    </dialog>
  );
}
