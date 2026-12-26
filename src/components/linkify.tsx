const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<>()]+)/g;

/** Plain text with any URLs turned into links. */
export function Linkify({ text }: { text: string }) {
  return text.split(URL_PATTERN).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part.startsWith("http") ? part : `https://${part}`} target="_blank" rel="noreferrer">
        {part}
      </a>
    ) : (
      part
    )
  );
}
