import { Icon } from "./icons";

export function FlagButton({ flagged, name, onToggle }: { flagged: boolean; name: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`icon-btn flag${flagged ? " on" : ""}`}
      aria-pressed={flagged}
      aria-label={`Flag ${name} for attention`}
      title={flagged ? "Flagged. Click to clear." : "Flag for attention"}
      onClick={onToggle}
    >
      <Icon name="flag" size={16} />
    </button>
  );
}
