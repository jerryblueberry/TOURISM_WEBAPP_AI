/**
 * Short phrases that take turns in one place. Pure CSS (see .yh-rotate), so nothing re-renders and the line never
 * changes height. Decorative: hidden from screen readers, so keep the real message in the text around it.
 * @param {{ phrases: { word: string, rest: string }[] }} props
 */
const SECONDS_EACH = 3;
/** Starts the loop just after the fade-in, so the first phrase is readable from the first frame */
const HEAD_START = 0.5;

export default function RotatingText({ phrases }) {
  return (
    <p className="yh-rotate" aria-hidden>
      {phrases.map(({ word, rest }, i) => (
        <span
          key={word}
          style={{ animationDelay: `${i * SECONDS_EACH - HEAD_START}s`, animationDuration: `${phrases.length * SECONDS_EACH}s` }}
        >
          <strong className="font-semibold text-white">{word}</strong> {rest}
        </span>
      ))}
    </p>
  );
}
