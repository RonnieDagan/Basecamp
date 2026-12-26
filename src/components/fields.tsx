import { isoDay } from "@/lib/format";
import { DatePicker } from "./date-picker";
import { Linkify } from "./linkify";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Options({ labels }: { labels: Record<string, string> }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export function SelectField({
  label,
  name,
  labels,
  defaultValue,
}: {
  label: string;
  name: string;
  labels: Record<string, string>;
  defaultValue: string;
}) {
  return (
    <Field label={label}>
      <select name={name} defaultValue={defaultValue}>
        <Options labels={labels} />
      </select>
    </Field>
  );
}

export function NotesField({
  label = "Notes",
  name = "notes",
  defaultValue,
  placeholder,
}: {
  label?: string;
  name?: string;
  defaultValue?: string | null;
  placeholder?: string;
}) {
  return (
    <div>
      <Field label={label}>
        <textarea name={name} rows={5} defaultValue={defaultValue ?? ""} placeholder={placeholder} />
      </Field>
      <LinksIn text={defaultValue} />
    </div>
  );
}

/** Text boxes can't hold clickable links, so any links in the saved text are listed below. */
export function LinksIn({ text }: { text?: string | null }) {
  const urls = text?.match(/(https?:\/\/|www\.)[^\s<>()]+/g);
  if (!urls) return null;
  return (
    <div className="links-in">
      {[...new Set(urls)].map((url) => (
        <Linkify key={url} text={url} />
      ))}
    </div>
  );
}

export function FlagField({ defaultChecked }: { defaultChecked?: boolean }) {
  return (
    <label className="check-field">
      <input type="checkbox" name="flagged" defaultChecked={defaultChecked} />
      Flag for attention
    </label>
  );
}

/** Not a <label>: clicks inside the calendar would be forwarded to its button. */
export function DateField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue?: Date | null;
}) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <DatePicker name={name} defaultValue={defaultValue ? isoDay(defaultValue) : undefined} />
    </div>
  );
}
