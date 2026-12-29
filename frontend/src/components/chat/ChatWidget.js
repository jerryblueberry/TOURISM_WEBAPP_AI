'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import ChatLauncher from './ChatLauncher';

/** Same value as in TeamChat.js, which only loads with the assistant. */
const TEAM_KEY = 'yh_chat_team';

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
  const [started, setStarted] = useState(null); // 'open' after a click, 'closed' to wait for a reply from the team

  useEffect(() => {
    try {
      if (localStorage.getItem(TEAM_KEY)) setStarted((s) => s || 'closed');
    } catch {
      /* private mode */
    }
  }, []);

  if (pathname?.startsWith('/admin')) return null;
  if (started) return <ChatAssistant startOpen={started === 'open'} />;
  return <Launcher onPointerEnter={loadAssistant} onFocus={loadAssistant} onClick={() => setStarted('open')} />;
}
