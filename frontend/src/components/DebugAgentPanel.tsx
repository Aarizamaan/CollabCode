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
      <div className="flex gap-1 bg-[#090A0D] p-1 rounded-lg border border-white/[0.08]">
        <button
          onClick={() => setMode('debug')}
          className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
            mode === 'debug'
              ? 'bg-[#E8A23B] text-[#090A0D] font-semibold'
              : 'text-[#9499A6] hover:text-[#F2EFE9]'
          }`}
        >
          Debug Agent
        </button>
        <button
          onClick={() => setMode('ask')}
          className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
            mode === 'ask'
              ? 'bg-[#E8A23B] text-[#090A0D] font-semibold'
              : 'text-[#9499A6] hover:text-[#F2EFE9]'
          }`}
        >
          Ask AI
        </button>
      </div>

      {error && (
        <div className="bg-[#F25F5C]/10 border border-[#F25F5C]/30 text-[#FECACA] text-xs p-2.5 rounded-lg">
          {error}
        </div>
      )}

      {mode === 'debug' ? (
        <div className="space-y-3">
          {!runnable && (
            <p className="text-xs text-[#F5C97B] bg-[#1B150A] border border-[#E8A23B]/25 rounded-lg p-2.5">
              {LANGUAGE_CONFIG[language].label} is editor-only; switch to a runnable language to run the debug agent.
            </p>
          )}
          <textarea
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            rows={2}
            placeholder="Optional: describe expected behavior or bug..."
            className="w-full bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-xs text-[#F2EFE9] focus:border-[#E8A23B] focus:outline-none placeholder-[#5C6270]"
          />
          <button
            onClick={handleDebug}
            disabled={!runnable || loading}
            className="w-full py-2 rounded-lg bg-[#E8A23B] hover:bg-[#f0b152] disabled:bg-[#171A21] disabled:text-[#5C6270] text-[#090A0D] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loading ? 'Running & Verifying Fix...' : 'Debug with AI Agent'}
          </button>

          {debugResult && (
            <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`px-2 py-0.5 rounded-md font-mono-code text-[11px] font-medium border inline-flex items-center gap-1 ${
                    debugResult.verified
                      ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/25'
                      : 'bg-[#E8A23B]/10 text-[#E8A23B] border-[#E8A23B]/25'
                  }`}
                >
                  {debugResult.verified && <Check className="w-3 h-3" />}
                  {debugResult.verified ? 'Fix Verified' : 'Best Attempt'}
                </span>
                <span className="font-mono-code text-[11px] text-[#7D8494]">
                  {debugResult.attempts} round(s)
                </span>
              </div>

              <p className="text-xs text-[#D6D3CC] leading-relaxed">{debugResult.reasoning}</p>

              <div className="flex gap-1 text-xs bg-[#090A0D] p-1 rounded-lg border border-white/[0.06] w-fit">
                <button
                  onClick={() => setViewMode('fix')}
                  className={`px-2.5 py-1 rounded font-mono-code text-[11px] ${
                    viewMode === 'fix' ? 'bg-[#171A21] text-[#F2EFE9]' : 'text-[#7D8494]'
                  }`}
                >
                  Fix
                </button>
                <button
                  onClick={() => setViewMode('original')}
                  className={`px-2.5 py-1 rounded font-mono-code text-[11px] ${
                    viewMode === 'original' ? 'bg-[#171A21] text-[#F2EFE9]' : 'text-[#7D8494]'
                  }`}
                >
                  Original
                </button>
              </div>

              <pre className="bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-[11px] text-[#EFECE6] font-mono-code whitespace-pre-wrap max-h-52 overflow-y-auto">
                {viewMode === 'fix' ? debugResult.fixedCode : sourceAtStart}
              </pre>

              {docChangedSinceRun && (
                <p className="text-[11px] text-[#F5C97B] bg-[#1B150A] border border-[#E8A23B]/30 rounded-lg p-2.5">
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
                    className="flex-1 py-2 rounded-lg bg-[#34D399] hover:bg-[#4ade80] disabled:bg-[#171A21] disabled:text-[#5C6270] text-[#07150E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    Approve &amp; Apply
                  </button>
                  <button
                    onClick={() => setDebugResult(null)}
                    className="px-3 py-2 rounded-lg bg-[#171A21] hover:bg-[#1f242e] border border-white/[0.08] text-[#9499A6] text-xs inline-flex items-center gap-1"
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
            placeholder="Ask Gemini about your code..."
            className="w-full bg-[#07080B] border border-white/[0.08] rounded-lg p-2.5 text-xs text-[#F2EFE9] focus:border-[#E8A23B] focus:outline-none placeholder-[#5C6270]"
          />
          <label className="flex items-center gap-2 text-xs text-[#9499A6]">
            <input
              type="checkbox"
              checked={includeCode}
              onChange={(e) => setIncludeCode(e.target.checked)}
              className="rounded border-white/20 accent-[#E8A23B]"
            />
            Attach current file
          </label>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="w-full py-2 rounded-lg bg-[#E8A23B] hover:bg-[#f0b152] disabled:bg-[#171A21] disabled:text-[#5C6270] text-[#090A0D] text-xs font-semibold transition-colors"
          >
            {loading ? 'Thinking...' : 'Ask Gemini'}
          </button>

          {askAnswer && (
            <pre className="bg-[#07080B] border border-white/[0.08] rounded-lg p-3 text-xs text-[#D6D3CC] whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
              {askAnswer}
            </pre>
          )}
        </form>
      )}
    </div>
  );
}
