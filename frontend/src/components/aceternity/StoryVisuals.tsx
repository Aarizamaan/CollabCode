import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, GitMerge, History, Play, ShieldAlert, Sparkles } from 'lucide-react';

export function CopyPasteVsRoomVisual() {
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setResolved((v) => !v), 3200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="rounded-xl bg-[var(--pc-bg)] border border-[var(--pc-border)] p-4 space-y-3 overflow-hidden">
      <div className="flex items-center justify-between text-[11px] font-mono-code">
        <span className="text-[var(--pc-text-muted)]">Workflow comparison</span>
        <button
          type="button"
          onClick={() => setResolved((v) => !v)}
          className="px-2 py-0.5 rounded bg-[var(--pc-surface-2)] text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] transition-colors"
        >
          {resolved ? 'With PlaitCode' : 'Old Copy-Paste Loop'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {!resolved ? (
          <motion.div
            key="old"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="space-y-2"
          >
            {[
              { icon: Copy, text: 'Copy 40 lines into external chat tab', tone: 'text-[var(--pc-text-secondary)]' },
              { icon: ShieldAlert, text: 'AI guesses without seeing compiler stderr', tone: 'text-[var(--pc-danger)]' },
              { icon: Copy, text: 'Paste back → new syntax break', tone: 'text-[var(--pc-danger)]' },
            ].map((item, idx) => (
              <motion.div
                key={item.text}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[var(--pc-surface-1)] border border-[var(--pc-border)] text-xs"
              >
                <item.icon className={`w-3.5 h-3.5 shrink-0 ${item.tone}`} />
                <span className="text-[var(--pc-text)]">{item.text}</span>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="new"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="space-y-2"
          >
            {[
              { icon: Play, text: 'Room captures compiler error directly', tone: 'text-[var(--pc-amber)]' },
              { icon: Sparkles, text: 'Patch verified cleanly in sandbox first', tone: 'text-[var(--pc-sage)]' },
              { icon: CheckCircle2, text: 'One click applies exact fix for everyone', tone: 'text-[var(--pc-sage)]' },
            ].map((item, idx) => (
              <motion.div
                key={item.text}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[var(--pc-surface-1)] border border-[var(--pc-sage)]/30 text-xs"
              >
                <item.icon className={`w-3.5 h-3.5 shrink-0 ${item.tone}`} />
                <span className="text-[var(--pc-text)]">{item.text}</span>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MultiplayerCursorsVisual() {
  return (
    <div className="rounded-xl bg-[var(--pc-bg)] border border-[var(--pc-border)] p-4 font-mono-code text-xs space-y-2 overflow-hidden">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[var(--pc-text-muted)] pb-1 border-b border-[var(--pc-border)]">
        <span>Shared File · Live Strands</span>
        <span className="text-[var(--pc-sage)]">0 conflicts</span>
      </div>

      {/* Animated Line 1 */}
      <div className="relative flex items-center gap-2.5 px-2 py-1.5 rounded bg-[var(--pc-surface-1)]">
        <span className="w-1 h-4 rounded-full bg-[#E8A23B] shrink-0" />
        <span className="text-[var(--pc-text-muted)]">1</span>
        <span className="text-[var(--pc-text)] truncate">const sum = (arr) =&gt; arr.reduce(</span>
        <motion.span
          animate={{ x: [0, 36, 12, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E8A23B] text-[#090A0D] text-[10px] font-semibold shrink-0 shadow"
        >
          <span className="w-0.5 h-2.5 bg-[#090A0D]" />
          Aariz
        </motion.span>
      </div>

      {/* Static Line 2 */}
      <div className="flex items-center gap-2.5 px-2 py-1 text-[var(--pc-text-secondary)]">
        <span className="w-1 h-4 rounded-full bg-[#E8A23B]/40 shrink-0" />
        <span className="text-[var(--pc-text-muted)]">2</span>
        <span>  (acc, n) =&gt; acc + n, 0</span>
      </div>

      {/* Animated Line 3 */}
      <div className="relative flex items-center gap-2.5 px-2 py-1.5 rounded bg-[var(--pc-surface-1)]">
        <span className="w-1 h-4 rounded-full bg-[#60A5FA] shrink-0" />
        <span className="text-[var(--pc-text-muted)]">3</span>
        <span className="text-[var(--pc-text)] truncate">console.log(sum([3, 7, 11]));</span>
        <motion.span
          animate={{ x: [18, -14, 24, 18] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#60A5FA] text-[#090A0D] text-[10px] font-semibold shrink-0 shadow"
        >
          <span className="w-0.5 h-2.5 bg-[#090A0D]" />
          Maya
        </motion.span>
      </div>
    </div>
  );
}

export function ClosedLoopVerifyVisual() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1700);
    return () => window.clearInterval(id);
  }, []);

  const nodes = [
    { label: '01 Run', sub: 'Exit 1 stderr' },
    { label: '02 Patch', sub: 'AI writes fix' },
    { label: '03 Verify', sub: 'Exit 0 passed' },
  ];

  return (
    <div className="rounded-xl bg-[var(--pc-bg)] border border-[var(--pc-border)] p-4 space-y-3">
      <div className="flex items-center justify-between text-[11px] font-mono-code">
        <span className="text-[var(--pc-text-muted)]">Self-verifying loop</span>
        <span className="text-[var(--pc-sage)]">Round 1 / 3</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {nodes.map((node, idx) => {
          const active = idx === step;
          return (
            <motion.div
              key={node.label}
              animate={{
                scale: active ? 1.03 : 1,
                borderColor: active
                  ? idx === 2
                    ? 'rgba(52, 211, 153, 0.7)'
                    : 'rgba(232, 162, 59, 0.7)'
                  : 'rgba(128, 128, 128, 0.16)',
              }}
              className="rounded-lg bg-[var(--pc-surface-1)] border p-2.5 text-center transition-colors"
            >
              <div
                className={`font-mono-code text-[11px] font-semibold ${
                  active
                    ? idx === 2
                      ? 'text-[var(--pc-sage)]'
                      : 'text-[var(--pc-amber)]'
                    : 'text-[var(--pc-text-secondary)]'
                }`}
              >
                {node.label}
              </div>
              <div className="text-[10px] text-[var(--pc-text-muted)] mt-1">{node.sub}</div>
            </motion.div>
          );
        })}
      </div>

      <div className="h-1.5 rounded-full bg-[var(--pc-surface-2)] overflow-hidden">
        <motion.div
          animate={{ width: step === 0 ? '33%' : step === 1 ? '66%' : '100%' }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-[var(--pc-amber)] to-[var(--pc-sage)]"
        />
      </div>
    </div>
  );
}

const CHECKPOINTS = [
  { id: 'draft', label: 'Draft v1', line: 'std::cout << total << endl', ok: false },
  { id: 'fixed', label: 'Verified Fix', line: 'std::cout << total << std::endl;', ok: true },
];

export function DiffAndSnapshotVisual() {
  const [idx, setIdx] = useState(1);
  const current = CHECKPOINTS[idx];

  return (
    <div className="rounded-xl bg-[var(--pc-bg)] border border-[var(--pc-border)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-[var(--pc-text-muted)]">
          <History className="w-3.5 h-3.5 text-[var(--pc-amber)]" /> Click checkpoint
        </span>
        <div className="flex gap-1">
          {CHECKPOINTS.map((cp, i) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`px-2 py-0.5 rounded font-mono-code text-[10px] border transition-colors ${
                idx === i
                  ? 'bg-[var(--pc-amber)] text-[var(--pc-amber-ink)] border-transparent font-semibold'
                  : 'bg-[var(--pc-surface-1)] text-[var(--pc-text-secondary)] border-[var(--pc-border)]'
              }`}
            >
              {cp.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`rounded-lg px-3 py-2.5 font-mono-code text-xs border-l-2 bg-[var(--pc-surface-1)] flex items-center justify-between gap-2 ${
          current.ok ? 'border-[var(--pc-sage)] text-[var(--pc-text)]' : 'border-[var(--pc-danger)] text-[var(--pc-text-secondary)]'
        }`}
      >
        <code className="truncate">{current.line}</code>
        {current.ok ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--pc-sage)] shrink-0">
            <Check className="w-3 h-3" /> Ready
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--pc-amber)] shrink-0">
            <GitMerge className="w-3 h-3" /> Needs review
          </span>
        )}
      </div>
    </div>
  );
}
