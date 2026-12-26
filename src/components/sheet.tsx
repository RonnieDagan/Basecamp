"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";

/** Side panel on desktop, full-height panel on a phone. */
export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  /** Return false to keep the panel open. */
  onClose: () => boolean | void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(e) => {
        // File inputs fire a bubbling "cancel" too; only react to the panel's own.
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-body">
        <header className="sheet-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" onClick={() => onClose()} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>
        <div className="sheet-content">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

function serialize(form: HTMLFormElement) {
  return JSON.stringify([...new FormData(form)]);
}

/** The one panel used to add and edit every kind of record. */
export function RecordSheet({
  title,
  submitLabel = "Save",
  onSubmit,
  onDelete,
  onClose,
  before,
  children,
}: {
  title: string;
  submitLabel?: string;
  onSubmit: (formData: FormData) => void;
  onDelete?: () => void;
  onClose: () => void;
  /** Parts that save on their own, such as images. */
  before?: React.ReactNode;
  children: React.ReactNode;
}) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const initial = useRef("");

  useEffect(() => {
    if (formRef.current) initial.current = serialize(formRef.current);
  }, []);

  function requestClose() {
    const changed = formRef.current && serialize(formRef.current) !== initial.current;
    if (changed && !window.confirm("Close without saving your changes?")) return false;
    onClose();
  }

  return (
    <Sheet
      title={title}
      onClose={requestClose}
      footer={
        <>
          {onDelete && <ConfirmButton label="Delete" onConfirm={onDelete} />}
          <span className="grow" />
          <button type="button" className="btn ghost" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn">
            {submitLabel}
          </button>
        </>
      }
    >
      {before}
      <form
        ref={formRef}
        id={formId}
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(new FormData(e.currentTarget));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            e.currentTarget.requestSubmit();
          }
        }}
      >
        {children}
      </form>
    </Sheet>
  );
}

/** Asks once, in place, before doing something that can't be undone. */
export function ConfirmButton({
  label,
  confirmLabel = `${label}?`,
  onConfirm,
  className = "btn ghost",
}: {
  label: string;
  confirmLabel?: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      className={armed ? "btn danger" : className}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

/** Small ✕ that turns into "Delete?" on the first click. */
export function ConfirmX({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      className={armed ? "btn danger small" : "icon-btn small"}
      aria-label={armed ? `Confirm: ${label}` : label}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? "Delete?" : <Icon name="close" size={14} />}
    </button>
  );
}
