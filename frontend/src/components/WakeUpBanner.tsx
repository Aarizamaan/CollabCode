import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
    <div className="bg-[var(--pc-amber)]/15 border-b border-[var(--pc-amber)]/35 px-4 py-1.5 text-xs font-mono-code text-[var(--pc-text)] flex items-center justify-center gap-2">
      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--pc-amber)]" />
      <span>Backend server is waking up from idle (cold start can take up to 2 minutes)...</span>
    </div>
  );
}
