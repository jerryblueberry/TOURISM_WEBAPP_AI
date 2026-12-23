"use client";
import { useEffect, useState } from 'react';

/**
 * Returns the id of the section currently under the sticky nav.
 * `ids` is a stable comma-joined key so the effect only re-runs when sections change.
 */
export default function useScrollSpy(ids, offset = 160) {
  const idsKey = ids.join(',');
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    const list = idsKey ? idsKey.split(',') : [];
    if (list.length === 0) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= offset) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [idsKey, offset]);

  return active;
}
