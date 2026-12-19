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
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-200">Run Code</h3>
        <button
          onClick={onRun}
          disabled={!runnable || running}
          className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-medium transition-colors"
        >
          {running ? 'Running...' : 'Run'}
        </button>
      </div>

      {!runnable && (
        <p className="text-xs text-amber-400">
          {LANGUAGE_CONFIG[language].label} is editor-only. Switch to a runnable language to execute.
        </p>
      )}

      <div>
        <label className="text-xs text-gray-500 block mb-1">Program Input (stdin)</label>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          rows={2}
          placeholder="Optional stdin..."
          className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-xs text-gray-200 font-mono focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-900/50 text-red-400 text-xs p-2 rounded">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`px-2 py-0.5 rounded font-medium ${
                result.exitCode === 0
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                  : 'bg-red-950 text-red-300 border border-red-800/50'
              }`}
            >
              {result.status} (exit {result.exitCode})
            </span>
            <span className="text-gray-500">{result.executionTimeMs} ms</span>
          </div>

          {result.compilerOutput && (
            <div>
              <p className="text-[11px] text-amber-400 mb-1">Compiler</p>
              <pre className="bg-gray-950 border border-gray-800 rounded p-2 text-xs text-amber-200 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                {result.compilerOutput}
              </pre>
            </div>
          )}

          {result.stdout && (
            <div>
              <p className="text-[11px] text-gray-400 mb-1">Stdout</p>
              <pre className="bg-gray-950 border border-gray-800 rounded p-2 text-xs text-gray-100 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                {result.stdout}
              </pre>
            </div>
          )}

          {result.stderr && (
            <div>
              <p className="text-[11px] text-red-400 mb-1">Stderr</p>
              <pre className="bg-gray-950 border border-gray-800 rounded p-2 text-xs text-red-300 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                {result.stderr}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

