const KEYS: Array<[string, string]> = [
  ["Space", "Play or pause"],
  ["← / →", "Seek 5 seconds (Shift: 15)"],
  ["[ / ]", "Previous or next track"],
  ["↑ / ↓", "Room volume up or down"],
  ["M", "Mute this device"],
  ["1 · 2 · 3", "Open Room, Effects or Chat"],
  ["\\", "Hide or show the side panel"],
  [",", "Settings"],
  ["?", "This list"],
];

export const SHORTCUTS = KEYS;

export function ShortcutsPanel() {
  return (
    <ul className="border border-[var(--nd-line)]">
      {KEYS.map(([k, d]) => (
        <li
          key={k}
          className="flex items-center justify-between border-b border-[var(--nd-line)] px-3 py-2.5 text-xs last:border-b-0"
        >
          <span className="text-[var(--nd-text-dim)]">{d}</span>
          <span className="nd-kbd">{k}</span>
        </li>
      ))}
    </ul>
  );
}
