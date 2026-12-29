import { Play, Terminal } from 'lucide-react';
import { LANGUAGE_CONFIG, type ExecutionResult, type SupportedLanguage } from '../types';

interface OutputPanelProps {
  language: SupportedLanguage;
  stdin: string;
  onStdinChange: (value: string) => void;
  running: boolean;
  result: ExecutionResult | null;
  error: string;
  onRun: () => void;
}

export function OutputPanel({
  language,
  stdin,
  onStdinChange,
  running,
  result,
  error,
  onRun,
}: OutputPanelProps) {
  const runnable = LANGUAGE_CONFIG[language].runnable;

  return (
    <div className="pc-panel rounded-xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-mono-code text-xs uppercase tracking-wider text-[var(--pc-text-secondary)] inline-flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-[var(--pc-sage)]" /> Run Output
        </h3>
        <button
          onClick={onRun}
          disabled={!runnable || running}
          className="px-3 py-1.5 rounded-lg bg-[var(--pc-sage)] hover:brightness-110 disabled:bg-[var(--pc-surface-2)] disabled:text-[var(--pc-text-muted)] text-[var(--pc-sage-ink)] text-xs font-semibold transition-all inline-flex items-center gap-1"
        >
          <Play className="w-3 h-3 fill-current" />
          {running ? 'Running...' : 'Run'}
        </button>
      </div>

      {!runnable && (
        <p className="text-xs text-[var(--pc-text)] bg-[var(--pc-amber)]/15 border border-[var(--pc-amber)]/30 rounded-lg p-2.5">
          {LANGUAGE_CONFIG[language].label} is editor-only. Switch to a runnable language to execute.
        </p>
      )}

      <div>
        <label className="text-[11px] font-mono-code text-[var(--pc-text-muted)] block mb-1">
          Program Input (stdin)
        </label>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          rows={2}
          placeholder="Optional stdin..."
          className="w-full bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-xs text-[var(--pc-text)] font-mono-code focus:border-[var(--pc-amber)] focus:outline-none placeholder-[var(--pc-text-muted)]"
        />
      </div>

      {error && (
        <div className="bg-[var(--pc-danger)]/10 border border-[var(--pc-danger)]/35 text-[var(--pc-danger-text)] text-xs p-2.5 rounded-lg">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`px-2 py-0.5 rounded-md font-mono-code text-[11px] font-medium border ${
                result.exitCode === 0
                  ? 'bg-[var(--pc-sage)]/12 text-[var(--pc-sage)] border-[var(--pc-sage)]/30'
                  : 'bg-[var(--pc-danger)]/10 text-[var(--pc-danger-text)] border-[var(--pc-danger)]/30'
              }`}
            >
              {result.status} (exit {result.exitCode})
            </span>
            <span className="font-mono-code text-[11px] text-[var(--pc-text-muted)]">
              {result.executionTimeMs} ms
            </span>
          </div>

          {result.compilerOutput && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--pc-amber)] mb-1">
                Compiler
              </p>
              <pre className="bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-xs text-[var(--pc-amber)] font-mono-code whitespace-pre-wrap max-h-36 overflow-y-auto">
                {result.compilerOutput}
              </pre>
            </div>
          )}

          {result.stdout && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--pc-text-secondary)] mb-1">
                Stdout
              </p>
              <pre className="bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-xs text-[var(--pc-text)] font-mono-code whitespace-pre-wrap max-h-44 overflow-y-auto">
                {result.stdout}
              </pre>
            </div>
          )}

          {result.stderr && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--pc-danger)] mb-1">
                Stderr
              </p>
              <pre className="bg-[var(--pc-surface-code)] border border-[var(--pc-danger)]/30 rounded-lg p-2.5 text-xs text-[var(--pc-danger-text)] font-mono-code whitespace-pre-wrap max-h-36 overflow-y-auto">
                {result.stderr}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
