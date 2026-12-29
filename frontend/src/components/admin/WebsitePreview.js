'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';

const SCREENS = [
  { id: 'desktop', label: 'Desktop', width: 1080, icon: Monitor },
  { id: 'phone', label: 'Phone', width: 358, icon: Smartphone },
];

/**
 * Shows a piece of the public website inside the admin, laid out at real desktop or phone width and scaled
 * down to fit. Works for any component that adapts to its container.
 */
export default function WebsitePreview({ children }) {
  const [screen, setScreen] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 640 ? 'phone' : 'desktop'));
  const [box, setBox] = useState({ scale: 1, height: 0 });
  const outer = useRef(null);
  const inner = useRef(null);
  const { width } = SCREENS.find((s) => s.id === screen);

  useLayoutEffect(() => {
    const measure = () => {
      if (!outer.current?.clientWidth || !inner.current) return;
      const scale = Math.min(1, outer.current.clientWidth / width);
      setBox({ scale, height: Math.ceil(inner.current.offsetHeight * scale) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer.current);
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div className="overflow-hidden rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-border)]">
      <div className="flex items-center justify-between gap-3 border-b border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] py-1.5 pl-3 pr-1.5">
        <p className="font-semibold text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          Live preview
        </p>
        <div role="group" aria-label="Preview size" className="flex gap-1">
          {SCREENS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={screen === id}
              onClick={() => setScreen(id)}
              className={`flex min-h-9 items-center gap-1.5 rounded-[var(--admin-radius)] px-2.5 font-semibold transition-colors ${
                screen === id
                  ? 'bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]'
                  : 'text-[color:var(--admin-fg-muted)] hover:bg-[color:var(--admin-bg-muted)]'
              }`}
              style={{ fontSize: 'var(--admin-text-xs)' }}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>
      <div className="max-h-[24rem] overflow-y-auto overflow-x-hidden bg-[var(--yh-snow)] p-3 sm:p-4 xl:max-h-[34rem]">
        <div ref={outer} style={{ height: box.height || undefined }}>
          <div
            ref={inner}
            style={{ width, transform: `scale(${box.scale})`, transformOrigin: 'top left', marginInline: screen === 'phone' && box.scale === 1 ? 'auto' : undefined }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
