import { useState } from 'react';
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
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 space-y-3">
      <div className="flex gap-1 bg-gray-950 p-1 rounded border border-gray-800">
        <button
          onClick={() => setMode('debug')}
          className={`flex-1 py-1 text-xs rounded transition-colors ${
            mode === 'debug' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          Debug Agent
        </button>
        <button
          onClick={() => setMode('ask')}
          className={`flex-1 py-1 text-xs rounded transition-colors ${
            mode === 'ask' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          Ask AI
        </button>
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-900/50 text-red-400 text-xs p-2 rounded">
          {error}
        </div>
      )}

      {mode === 'debug' ? (
        <div className="space-y-3">
          {!runnable && (
            <p className="text-xs text-amber-400">
              {LANGUAGE_CONFIG[language].label} is editor-only; switch to a runnable language to run the debug agent.
            </p>
          )}
          <textarea
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            rows={2}
            placeholder="Optional: describe expected behavior or bug..."
            className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-xs text-gray-200 focus:border-indigo-500 focus:outline-none"
          />
          <button
            onClick={handleDebug}
            disabled={!runnable || loading}
            className="w-full py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-medium transition-colors"
          >
            {loading ? 'Running & Verifying Fix...' : 'Debug with AI Agent'}
          </button>

          {debugResult && (
            <div className="space-y-2.5 pt-2 border-t border-gray-800">
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`px-2 py-0.5 rounded font-medium ${
                    debugResult.verified
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                      : 'bg-amber-950 text-amber-300 border border-amber-800/50'
                  }`}
                >
                  {debugResult.verified ? 'Fix Verified' : 'Best Attempt'}
                </span>
                <span className="text-gray-500">{debugResult.attempts} round(s)</span>
              </div>

              <p className="text-xs text-gray-300 leading-relaxed">{debugResult.reasoning}</p>

              <div className="flex gap-1 text-xs">
                <button
                  onClick={() => setViewMode('fix')}
                  className={`px-2 py-1 rounded ${
                    viewMode === 'fix' ? 'bg-gray-800 text-white' : 'text-gray-400'
                  }`}
                >
                  Fix
                </button>
                <button
                  onClick={() => setViewMode('original')}
                  className={`px-2 py-1 rounded ${
                    viewMode === 'original' ? 'bg-gray-800 text-white' : 'text-gray-400'
                  }`}
                >
                  Original
                </button>
              </div>

              <pre className="bg-gray-950 border border-gray-800 rounded p-2 text-[11px] text-gray-200 font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                {viewMode === 'fix' ? debugResult.fixedCode : sourceAtStart}
              </pre>

              {docChangedSinceRun && (
                <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/50 rounded p-2">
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
                    className="flex-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-medium"
                  >
                    Approve & Apply
                  </button>
                  <button
                    onClick={() => setDebugResult(null)}
                    className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs"
                  >
                    Reject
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
            placeholder="Ask Gemini about your code..."
            className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-xs text-gray-200 focus:border-indigo-500 focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <input
              type="checkbox"
              checked={includeCode}
              onChange={(e) => setIncludeCode(e.target.checked)}
              className="rounded border-gray-700"
            />
            Attach current file
          </label>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="w-full py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-medium"
          >
            {loading ? 'Thinking...' : 'Ask Gemini'}
          </button>

          {askAnswer && (
            <pre className="bg-gray-950 border border-gray-800 rounded p-2.5 text-xs text-gray-200 whitespace-pre-wrap max-h-60 overflow-y-auto font-sans leading-relaxed">
              {askAnswer}
            </pre>
          )}
        </form>
      )}
    </div>
  );
}

