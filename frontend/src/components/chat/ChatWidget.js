'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import ChatLauncher from './ChatLauncher';

function Launcher(props) {
  return (
    <div className="yh-chat-anchor fixed bottom-4 right-4 z-[60]">
      <ChatLauncher {...props} />
    </div>
  );
}

const loadAssistant = () => import('./ChatAssistant');
const ChatAssistant = dynamic(loadAssistant, { ssr: false, loading: () => <Launcher aria-busy="true" /> });

/** Only the launcher ships with every page. The assistant itself downloads when someone reaches for it. */
export default function ChatWidget() {
  const pathname = usePathname();
  const [started, setStarted] = useState(false);

  if (pathname?.startsWith('/admin')) return null;
  if (started) return <ChatAssistant />;
  return <Launcher onPointerEnter={loadAssistant} onFocus={loadAssistant} onClick={() => setStarted(true)} />;
}
