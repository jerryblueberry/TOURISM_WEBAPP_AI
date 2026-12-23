/**
 * Short phrases that take turns in one place. Pure CSS (see .yh-rotate), so nothing re-renders and the line never
 * changes height. Screen readers get `label` once instead of a changing text.
 * @param {{ phrases: { word: string, rest: string }[], label: string, paused?: boolean }} props
 */
const SECONDS_EACH = 3;

export default function RotatingText({ phrases, label, paused = false }) {
  return (
    <p className="yh-rotate" data-paused={paused || undefined}>
      <span className="sr-only">{label}</span>
      {phrases.map(({ word, rest }, i) => (
        <span key={word} aria-hidden style={{ animationDelay: `${i * SECONDS_EACH}s`, animationDuration: `${phrases.length * SECONDS_EACH}s` }}>
          <strong className="font-bold text-white">{word}</strong> {rest}
        </span>
      ))}
    </p>
  );
}
