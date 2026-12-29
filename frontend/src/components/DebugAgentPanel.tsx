import { useState } from 'react';
import { Check, GitMerge, Sparkles, X } from 'lucide-react';
import { executionService } from '../services/executionService';
import { LANGUAGE_CONFIG, type DebugAgentResult, type SupportedLanguage } from '../types';

interface DebugAgentPanelProps {
  roomCode: string;
  language: SupportedLanguage;
  stdin: string;
  getCode: () => string;
  canEdit: boolean;
  onApproveFix: (fixedCode: string) => void;
}

export function DebugAgentPanel({
  roomCode,
  language,
  stdin,
  getCode,
  canEdit,
  onApproveFix,
}: DebugAgentPanelProps) {
  const [mode, setMode] = useState<'debug' | 'ask'>('debug');
  const [issueNote, setIssueNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [debugResult, setDebugResult] = useState<DebugAgentResult | null>(null);
  const [sourceAtStart, setSourceAtStart] = useState('');
  const [viewMode, setViewMode] = useState<'fix' | 'original'>('fix');

  const [question, setQuestion] = useState('');
  const [includeCode, setIncludeCode] = useState(true);
  const [askAnswer, setAskAnswer] = useState('');

  const runnable = LANGUAGE_CONFIG[language].runnable;

  const handleDebug = async () => {
    setError('');
    setDebugResult(null);
    const currentCode = getCode();
    if (!currentCode.trim()) {
      setError('Editor is empty.');
      return;
    }
    setSourceAtStart(currentCode);
    setLoading(true);
    try {
      const res = await executionService.debugWithAgent(
        roomCode,
        language,
        currentCode,
        stdin,
        issueNote
      );
      setDebugResult(res);
      setViewMode('fix');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      setError(e.response?.data?.error || e.message || 'Debug agent failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setError('');
    setLoading(true);
    try {
      const answer = await executionService.askAi(
        roomCode,
        question.trim(),
        language,
        includeCode ? getCode() : undefined
      );
      setAskAnswer(answer);
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } }; message?: string };
      setError(ex.response?.data?.error || ex.message || 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  const docChangedSinceRun =
    debugResult !== null && sourceAtStart !== '' && getCode() !== sourceAtStart;

  return (
    <div className="pc-panel rounded-xl p-3.5 space-y-3">
      <div className="flex gap-1 bg-[var(--pc-bg)] p-1 rounded-lg border border-[var(--pc-border)]">
        <button
          onClick={() => setMode('debug')}
          className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
            mode === 'debug'
              ? 'bg-[var(--pc-amber)] text-[var(--pc-amber-ink)] font-semibold'
              : 'text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
          }`}
        >
          Debug Agent
        </button>
        <button
          onClick={() => setMode('ask')}
          className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
            mode === 'ask'
              ? 'bg-[var(--pc-amber)] text-[var(--pc-amber-ink)] font-semibold'
              : 'text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
          }`}
        >
          Ask AI
        </button>
      </div>

      {error && (
        <div className="bg-[var(--pc-danger)]/10 border border-[var(--pc-danger)]/35 text-[var(--pc-danger-text)] text-xs p-2.5 rounded-lg">
          {error}
        </div>
      )}

      {mode === 'debug' ? (
        <div className="space-y-3">
          {!runnable && (
            <p className="text-xs text-[var(--pc-text)] bg-[var(--pc-amber)]/15 border border-[var(--pc-amber)]/30 rounded-lg p-2.5">
              {LANGUAGE_CONFIG[language].label} is editor-only; switch to a runnable language to run the debug agent.
            </p>
          )}
          <textarea
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            rows={2}
            placeholder="Optional: describe expected behavior or bug..."
            className="w-full bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-xs text-[var(--pc-text)] focus:border-[var(--pc-amber)] focus:outline-none placeholder-[var(--pc-text-muted)]"
          />
          <button
            onClick={handleDebug}
            disabled={!runnable || loading}
            className="w-full py-2 rounded-lg bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] disabled:bg-[var(--pc-surface-2)] disabled:text-[var(--pc-text-muted)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loading ? 'Running & Verifying Fix...' : 'Debug with AI Agent'}
          </button>

          {debugResult && (
            <div className="space-y-2.5 pt-3 border-t border-[var(--pc-border)]">
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`px-2 py-0.5 rounded-md font-mono-code text-[11px] font-medium border inline-flex items-center gap-1 ${
                    debugResult.verified
                      ? 'bg-[var(--pc-sage)]/12 text-[var(--pc-sage)] border-[var(--pc-sage)]/30'
                      : 'bg-[var(--pc-amber)]/12 text-[var(--pc-amber)] border-[var(--pc-amber)]/30'
                  }`}
                >
                  {debugResult.verified && <Check className="w-3 h-3" />}
                  {debugResult.verified ? 'Fix Verified' : 'Best Attempt'}
                </span>
                <span className="font-mono-code text-[11px] text-[var(--pc-text-muted)]">
                  {debugResult.attempts} round(s)
                </span>
              </div>

              <p className="text-xs text-[var(--pc-text)] leading-relaxed">{debugResult.reasoning}</p>

              <div className="flex gap-1 text-xs bg-[var(--pc-bg)] p-1 rounded-lg border border-[var(--pc-border)] w-fit">
                <button
                  onClick={() => setViewMode('fix')}
                  className={`px-2.5 py-1 rounded font-mono-code text-[11px] ${
                    viewMode === 'fix' ? 'bg-[var(--pc-surface-2)] text-[var(--pc-text)]' : 'text-[var(--pc-text-muted)]'
                  }`}
                >
                  Fix
                </button>
                <button
                  onClick={() => setViewMode('original')}
                  className={`px-2.5 py-1 rounded font-mono-code text-[11px] ${
                    viewMode === 'original' ? 'bg-[var(--pc-surface-2)] text-[var(--pc-text)]' : 'text-[var(--pc-text-muted)]'
                  }`}
                >
                  Original
                </button>
              </div>

              <pre className="bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-[11px] text-[var(--pc-text)] font-mono-code whitespace-pre-wrap max-h-52 overflow-y-auto">
                {viewMode === 'fix' ? debugResult.fixedCode : sourceAtStart}
              </pre>

              {docChangedSinceRun && (
                <p className="text-[11px] text-[var(--pc-text)] bg-[var(--pc-amber)]/15 border border-[var(--pc-amber)]/30 rounded-lg p-2.5">
                  The shared document changed while the agent was running. Review carefully before approving.
                </p>
              )}

              {debugResult.fixedCode !== sourceAtStart && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      onApproveFix(debugResult.fixedCode);
                      setDebugResult(null);
                    }}
                    disabled={!canEdit}
                    className="flex-1 py-2 rounded-lg bg-[var(--pc-sage)] hover:brightness-110 disabled:bg-[var(--pc-surface-2)] disabled:text-[var(--pc-text-muted)] text-[var(--pc-sage-ink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    Approve &amp; Apply
                  </button>
                  <button
                    onClick={() => setDebugResult(null)}
                    className="px-3 py-2 rounded-lg bg-[var(--pc-surface-2)] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] text-xs inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleAsk} className="space-y-2.5">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder="Ask AI about your code..."
            className="w-full bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5 text-xs text-[var(--pc-text)] focus:border-[var(--pc-amber)] focus:outline-none placeholder-[var(--pc-text-muted)]"
          />
          <label className="flex items-center gap-2 text-xs text-[var(--pc-text-secondary)]">
            <input
              type="checkbox"
              checked={includeCode}
              onChange={(e) => setIncludeCode(e.target.checked)}
              className="rounded border-[var(--pc-border)] accent-[var(--pc-amber)]"
            />
            Attach current file
          </label>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="w-full py-2 rounded-lg bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] disabled:bg-[var(--pc-surface-2)] disabled:text-[var(--pc-text-muted)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors"
          >
            {loading ? 'Thinking...' : 'Ask AI'}
          </button>

          {askAnswer && (
            <pre className="bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-3 text-xs text-[var(--pc-text)] whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
              {askAnswer}
            </pre>
          )}
        </form>
      )}
    </div>
  );
}
