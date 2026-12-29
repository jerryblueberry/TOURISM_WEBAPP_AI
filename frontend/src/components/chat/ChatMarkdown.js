import Link from 'next/link';

const BULLET = /^[-*•]\s+/;
const NUMBER = /^\d+[.)]\s+/;
const HEADING = /^#{1,6}\s+/;
const DIVIDER = /^(-{3,}|\*{3,}|_{3,})$/;

// **bold** | [label](href) | email | phone number with a country code
const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|[\w.%+-]+@[\w-]+(?:\.[\w-]+)+|\+\d[\d \t().\-\u00a0\u2010\u2011\u202f]{7,}\d)/g;

const linkClass = 'font-medium underline decoration-1 underline-offset-2 [overflow-wrap:anywhere]';

function Inline({ text, whatsapp = false }) {
  return String(text)
    .split(INLINE)
    .map((part, i) => {
      if (!part) return null;
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        return (
          <strong key={i} className="font-semibold">
            <Inline text={part.slice(2, -2)} whatsapp={whatsapp} />
          </strong>
        );
      }
      const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (link) {
        const [, label, href] = link;
        if (/^\/(?!\/)/.test(href)) return <Link key={i} href={href} className={linkClass}>{label}</Link>;
        if (/^https?:\/\//.test(href)) return <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>;
        return <span key={i}>{label}</span>;
      }
      if (/^[^\s@]+@[^\s@]+$/.test(part)) return <a key={i} href={`mailto:${part}`} className={linkClass}>{part}</a>;
      if (/^\+\d/.test(part)) {
        const number = part.replace(/\D/g, '');
        const target = whatsapp ? { href: `https://wa.me/${number}`, target: '_blank', rel: 'noopener noreferrer' } : { href: `tel:+${number}` };
        return <a key={i} {...target} className={`${linkClass} whitespace-nowrap`}>{part}</a>;
      }
      return <span key={i}>{part}</span>;
    });
}

/** Groups lines into paragraphs and lists, so a list right under a sentence is still shown as a list. */
export function toBlocks(text) {
  const blocks = [];
  let open = null;
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line || DIVIDER.test(line)) {
      // A blank line between two list items keeps the list together.
      if (open?.type === 'text') open = null;
      continue;
    }
    const type = BULLET.test(line) ? 'bullets' : NUMBER.test(line) ? 'numbers' : 'text';
    if (open?.type !== type) {
      open = { type, lines: [] };
      blocks.push(open);
    }
    if (type === 'text') open.lines.push(HEADING.test(line) ? `**${line.replace(HEADING, '').replace(/\*\*/g, '')}**` : line);
    else open.lines.push(line.replace(type === 'bullets' ? BULLET : NUMBER, ''));
  }
  return blocks;
}

/** The assistant's light markdown (paragraphs, lists, bold, links), as travellers see it. */
export default function ChatMarkdown({ text, className = '' }) {
  return (
    <div className={`space-y-2.5 break-words ${className}`}>
      {toBlocks(text).map((block, bi) => {
        if (block.type === 'text') {
          return (
            <p key={bi}>
              {block.lines.map((line, li) => (
                <span key={li}>
                  {li > 0 && <br />}
                  <Inline text={line} />
                </span>
              ))}
            </p>
          );
        }
        const List = block.type === 'numbers' ? 'ol' : 'ul';
        return (
          <List key={bi} className="space-y-1.5">
            {block.lines.map((line, li) => (
              <li key={li} className="flex gap-2">
                {block.type === 'numbers' ? (
                  <span className="shrink-0 font-medium tabular-nums opacity-70">{li + 1}.</span>
                ) : (
                  <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-current opacity-50" aria-hidden />
                )}
                <span className="min-w-0">
                  <Inline text={line} whatsapp={/^\**whats ?app/i.test(line)} />
                </span>
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
