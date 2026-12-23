'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';

function Launcher(props) {
  return (
    <div className="fixed bottom-4 right-4 z-[60]">
      <button
        type="button"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--yh-slate,#0B1220)] text-white shadow-[0_12px_28px_-10px_rgba(11,18,32,0.55)] transition hover:scale-[1.03] hover:bg-[color:var(--yh-slate-mid,#152033)] aria-busy:animate-pulse"
        aria-label="Open trek assistant"
        {...props}
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    </div>
  );
}

const loadAssistant = () => import('./ChatAssistant');
const ChatAssistant = dynamic(loadAssistant, { ssr: false, loading: () => <Launcher aria-busy="true" /> });

/** Only the round button ships with every page. The assistant itself downloads when someone reaches for it. */
export default function ChatWidget() {
  const pathname = usePathname();
  const [started, setStarted] = useState(false);

  if (pathname?.startsWith('/admin')) return null;
  if (started) return <ChatAssistant />;
  return <Launcher onPointerEnter={loadAssistant} onFocus={loadAssistant} onClick={() => setStarted(true)} />;
}
