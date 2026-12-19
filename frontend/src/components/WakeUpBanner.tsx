import { useEffect, useState } from 'react';
import { executionService } from '../services/executionService';

export function WakeUpBanner() {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    let settled = false;
    const slowTimer = setTimeout(() => {
      if (!settled) setWaking(true);
    }, 1500);

    executionService
      .checkHealth()
      .catch(() => {
        // Ignore transient network errors during cold start
      })
      .finally(() => {
        settled = true;
        clearTimeout(slowTimer);
        setWaking(false);
      });

    return () => {
      settled = true;
      clearTimeout(slowTimer);
    };
  }, []);

  if (!waking) return null;

  return (
    <div className="bg-amber-950/90 border-b border-amber-800/60 px-4 py-1.5 text-xs text-amber-200 text-center">
      Backend server is waking up (cold start may take up to 60 seconds)...
    </div>
  );
}

