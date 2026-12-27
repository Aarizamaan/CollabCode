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
    <div className="bg-[#1B150A] border-b border-[#E8A23B]/30 px-4 py-1.5 text-xs font-mono-code text-[#F5C97B] flex items-center justify-center gap-2">
      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E8A23B]" />
      <span>Backend server is waking up from idle (cold start can take up to 2 minutes)...</span>
    </div>
  );
}
