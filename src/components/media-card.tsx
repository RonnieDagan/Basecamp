import { Icon } from "./icons";

export function Cover({ url }: { url?: string }) {
  return (
    <div className="cover">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" decoding="async" />
      ) : (
        <Icon name="image" size={24} />
      )}
    </div>
  );
}

export function MediaCard({
  title,
  onOpen,
  cover,
  meta,
  tag,
  note,
}: {
  title: string;
  onOpen: () => void;
  cover: React.ReactNode;
  meta: Array<string | false>;
  tag: React.ReactNode;
  note?: string | null;
}) {
  return (
    <article className="media-card">
      {cover}
      <div className="media-body">
        <button type="button" className="row-title" onClick={onOpen}>
          {title}
        </button>
        <span className="media-meta">{meta.filter(Boolean).join(" · ")}</span>
        {note && <p className="media-note">{note}</p>}
        <div>{tag}</div>
      </div>
    </article>
  );
}
