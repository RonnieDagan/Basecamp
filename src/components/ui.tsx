import { Icon } from "./icons";

export function ViewHeader({
  title,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  addLabel?: string;
  onAdd?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="view-head">
      <h1>{title}</h1>
      <div className="view-actions">
        {children}
        {onAdd && (
          <button type="button" className="btn" onClick={onAdd}>
            <Icon name="plus" size={15} />
            {addLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function Tabs<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: K; label: string; count?: number }>;
  value: K;
  onChange: (value: K) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className="count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Tag({ tone = "dim", children }: { tone?: "moss" | "clay" | "amber" | "dim"; children: React.ReactNode }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton skeleton-title" />
      <div className="list">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="row">
            <div className="skeleton" style={{ width: `${70 - i * 8}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
