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
        <h3 className="font-mono-code text-xs uppercase tracking-wider text-[#9499A6] inline-flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-[#34D399]" /> Run Output
        </h3>
        <button
          onClick={onRun}
          disabled={!runnable || running}
          className="px-3 py-1.5 rounded-lg bg-[#34D399] hover:bg-[#4ade80] disabled:bg-[#171A21] disabled:text-[#5C6270] text-[#07150E] text-xs font-semibold transition-colors inline-flex items-center gap-1"
        >
          <Play className="w-3 h-3 fill-current" />
          {running ? 'Running...' : 'Run'}
        </button>
      </div>

      {!runnable && (
        <p className="text-xs text-[#F5C97B] bg-[#1B150A] border border-[#E8A23B]/25 rounded-lg p-2.5">
          {LANGUAGE_CONFIG[language].label} is editor-only. Switch to a runnable language to execute.
        </p>
      )}

      <div>
        <label className="text-[11px] font-mono-code text-[#7D8494] block mb-1">
          Program Input (stdin)
        </label>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          rows={2}
          placeholder="Optional stdin..."
          className="w-full bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-xs text-[#F2EFE9] font-mono-code focus:border-[#E8A23B] focus:outline-none placeholder-[#5C6270]"
        />
      </div>

      {error && (
        <div className="bg-[#F25F5C]/10 border border-[#F25F5C]/30 text-[#FECACA] text-xs p-2.5 rounded-lg">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`px-2 py-0.5 rounded-md font-mono-code text-[11px] font-medium border ${
                result.exitCode === 0
                  ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/25'
                  : 'bg-[#F25F5C]/10 text-[#FECACA] border-[#F25F5C]/30'
              }`}
            >
              {result.status} (exit {result.exitCode})
            </span>
            <span className="font-mono-code text-[11px] text-[#7D8494]">
              {result.executionTimeMs} ms
            </span>
          </div>

          {result.compilerOutput && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#E8A23B] mb-1">
                Compiler
              </p>
              <pre className="bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-xs text-[#F5C97B] font-mono-code whitespace-pre-wrap max-h-36 overflow-y-auto">
                {result.compilerOutput}
              </pre>
            </div>
          )}

          {result.stdout && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#9499A6] mb-1">
                Stdout
              </p>
              <pre className="bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-xs text-[#F2EFE9] font-mono-code whitespace-pre-wrap max-h-44 overflow-y-auto">
                {result.stdout}
              </pre>
            </div>
          )}

          {result.stderr && (
            <div>
              <p className="font-mono-code text-[10px] uppercase tracking-wider text-[#F25F5C] mb-1">
                Stderr
              </p>
              <pre className="bg-[#07080B] border border-[#F25F5C]/25 rounded-lg p-2.5 text-xs text-[#FECACA] font-mono-code whitespace-pre-wrap max-h-36 overflow-y-auto">
                {result.stderr}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
