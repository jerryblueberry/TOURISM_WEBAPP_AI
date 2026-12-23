'use client';

import { useEffect } from 'react';

export default function DataLogger({ data, label = 'Data' }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    
    console.groupCollapsed(`%c${label}`, 'color:#2563eb;font-weight:600');
    console.log('Data:', data);
    console.groupEnd();
  }, [data, label]);

  return null; // This component doesn't render anything
}
