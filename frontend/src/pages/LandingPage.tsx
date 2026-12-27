import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  GitMerge,
  History,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { LANGUAGE_CONFIG } from '../types';
import { PlaitLogo } from '../components/PlaitLogo';
import { BraidCanvas } from '../components/BraidCanvas';

type LoopStage = 'edit' | 'error' | 'verified' | 'applied';

interface SpecimenLine {
  n: number;
  text: string;
  strand?: { name: string; color: string };
  kind?: 'error' | 'fixed' | 'normal';
}

const SPECIMEN_STATES: Record<
  LoopStage,
  {
    badge: string;
    badgeClass: string;
    summary: string;
    lines: SpecimenLine[];
    terminalTitle: string;
    terminalBody: string;
  }
> = {
  edit: {
    badge: '2 Peers · Synced',
    badgeClass: 'text-[#34D399] bg-[#34D399]/10 border-[#34D399]/25',
    summary: 'aariz & maya are editing main.cpp concurrently over /ws/yjs.',
    terminalTitle: 'Ready to run in Wandbox (C++20)',
    terminalBody: 'Click "Simulate Debug Loop" to compile & trigger Gemini verification.',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {', strand: { name: 'aariz', color: '#E8A23B' } },
      { n: 3, text: '    int sum = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Sum: " << sum << std::endl',
        strand: { name: 'maya', color: '#4F8BFF' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  error: {
    badge: 'Wandbox · Exit 1',
    badgeClass: 'text-[#F25F5C] bg-[#F25F5C]/10 border-[#F25F5C]/25',
    summary: 'Sandbox caught a real syntax error before AI generated anything.',
    terminalTitle: 'g++ stderr (312 ms)',
    terminalBody: "main.cpp:4:47: error: expected ';' before 'return'\n    5 |     return 0;",
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {' },
      { n: 3, text: '    int sum = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Sum: " << sum << std::endl',
        kind: 'error',
        strand: { name: 'stderr', color: '#F25F5C' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  verified: {
    badge: 'Fix Verified · Round 1/3',
    badgeClass: 'text-[#34D399] bg-[#34D399]/10 border-[#34D399]/25',
    summary: 'Gemini patched line 4 and re-ran Wandbox to prove exit 0.',
    terminalTitle: 'Verified Sandbox Stdout (44 ms)',
    terminalBody: 'Exit Code: 0 (Accepted)\nStdout: Sum: 42',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {' },
      { n: 3, text: '    int sum = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Sum: " << sum << std::endl;',
        kind: 'fixed',
        strand: { name: 'gemini-3.5', color: '#34D399' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  applied: {
    badge: 'Minimal Diff Applied',
    badgeClass: 'text-[#E8A23B] bg-[#E8A23B]/10 border-[#E8A23B]/25',
    summary: 'Only the single ";" insertion was broadcast via Yjs. Concurrent edits stayed intact.',
    terminalTitle: 'CRDT Broadcast · Snapshot #4 Saved',
    terminalBody: 'applyMinimalTextDiff() → 1 character inserted · Maya cursor preserved.',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {', strand: { name: 'aariz', color: '#E8A23B' } },
      { n: 3, text: '    int sum = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Sum: " << sum << std::endl;',
        kind: 'fixed',
        strand: { name: 'maya', color: '#4F8BFF' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
};

const CHAPTERS = [
  {
    id: 'relay',
    num: '01',
    title: 'Single Binary CRDT Relay',
    subtitle: 'Yjs Update Log · Epoch-Locked Compaction · Neon Postgres',
    desc: 'Every keystroke, awareness cursor, language switch, and chat message rides one authenticated binary WebSocket (/ws/yjs/{roomCode}). The server maintains an ordered update log with epoch verification so reconnects never lose offline edits.',
    icon: Users,
    protocolTitle: 'BINARY WIRE FRAME // /ws/yjs/HK92PA',
    rows: [
      { k: '0x00 · SYNC_UPDATE', v: 'Client → Server → Broadcast with monotonic 8-byte seq' },
      { k: '0x01 · AWARENESS', v: 'Live named cursor + selection strand per peer' },
      { k: '0x02 · INIT_STATE', v: 'Epoch ID + CCY1 snapshot base + replay tail on join' },
      { k: '0x04 · COMPACT_STATE', v: 'Ack-gated base state compaction prevents stale overwrites' },
    ],
  },
  {
    id: 'sandbox',
    num: '02',
    title: '14 Sandboxed Compilers via Wandbox',
    subtitle: 'Custom Stdin · Real Compiler Output · Separated Stderr',
    desc: 'Compile and execute Python, C++, Rust, Go, Java, TypeScript, and 8 more runtimes directly from the workbench. Compiler diagnostics and runtime exit codes stream back cleanly structured—never buried in raw terminal noise.',
    icon: Terminal,
    protocolTitle: 'EXECUTION PIPELINE // POST /api/rooms/execute',
    rows: [
      { k: 'Membership Guard', v: 'Verified against active room participants + rate limit' },
      { k: 'Compiler Section', v: 'Separated compile warnings & syntax errors (e.g. g++, rustc)' },
      { k: 'Execution Telemetry', v: 'Exit status badge + millisecond duration + custom stdin' },
      { k: 'Editor-Only Languages', v: 'Kotlin, HTML, CSS, JSON, Markdown, YAML stay synced in Yjs' },
    ],
  },
  {
    id: 'agent',
    num: '03',
    title: 'Closed-Loop AI Debug Agent',
    subtitle: 'Async Job Polling · Up to 3 Verified Rounds · Human Consent',
    desc: 'Instead of blind chatbot guesses, Gemini receives the exact failing stderr, proposes a complete candidate file, and re-runs it in Wandbox up to 3 times. You inspect the Original vs Fix diff and click Approve before a minimal patch merges into the shared doc.',
    icon: Sparkles,
    protocolTitle: 'AGENT STATE MACHINE // POST /api/agent/debug → 202',
    rows: [
      { k: 'Step 1 · Run Baseline', v: 'Captures real compiler failure or runtime stderr' },
      { k: 'Step 2 · Reason & Retry', v: 'gemini-3.5-flash-lite iterates up to 3 sandbox verification rounds' },
      { k: 'Step 3 · Drift Guard', v: 'Detects if teammates edited the file while agent was running' },
      { k: 'Step 4 · Minimal Diff', v: 'applyMinimalTextDiff patches only changed lines on Approve' },
    ],
  },
  {
    id: 'guardrails',
    num: '04',
    title: 'Host Controls & Snapshot History',
    subtitle: 'Server-Enforced Read-Only · 30s WS Tickets · 25 Snapshots',
    desc: 'Built for technical interviews, classrooms, and live debugging. Hosts can lock rooms against new joiners, toggle server-enforced read-only mode, or roll the entire room back to any saved snapshot instantly.',
    icon: Lock,
    protocolTitle: 'SECURITY & PERSISTENCE // FLYWAY + POSTGRES',
    rows: [
      { k: 'WS Ticket Handshake', v: '30-second single-use ticket keeps JWTs out of socket URLs' },
      { k: 'Host-Only Mode', v: 'Rejected at YjsWebSocketHandler before broadcast—not just CSS' },
      { k: 'Version Pruning', v: 'Flushes dirty docs every 60s and retains latest 25 snapshots' },
      { k: 'Pre-Hijack Protection', v: 'Google OAuth refuses linking unverified local password accounts' },
    ],
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [stage, setStage] = useState<LoopStage>('edit');
  const [runningSim, setRunningSim] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);

  const specimen = SPECIMEN_STATES[stage];
  const activeChapter = CHAPTERS[chapterIdx];

  const runnableLanguages = Object.entries(LANGUAGE_CONFIG).filter(([, cfg]) => cfg.runnable);
  const editorLanguages = Object.entries(LANGUAGE_CONFIG).filter(([, cfg]) => !cfg.runnable);

  const runDebugSimulation = () => {
    if (runningSim) return;
    setRunningSim(true);
    setStage('error');
    window.setTimeout(() => {
      setStage('verified');
      setRunningSim(false);
    }, 950);
  };

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F2EFE9] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#090A0D]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="PlaitCode Home">
              <PlaitLogo size="md" />
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono-code px-2.5 py-1 rounded-full bg-[#111318] border border-white/[0.08] text-[#9499A6]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              CRDT · Wandbox · Gemini
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-mono-code uppercase tracking-wider text-[#9499A6]">
            <a href="#specimen" className="hover:text-[#F2EFE9] transition-colors">
              Live Loop
            </a>
            <a href="#architecture" className="hover:text-[#F2EFE9] transition-colors">
              Architecture
            </a>
            <a href="#runtimes" className="hover:text-[#F2EFE9] transition-colors">
              14 Compilers
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                Open Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#9499A6] hover:text-[#F2EFE9] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                >
                  Start Coding
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="specimen" className="relative overflow-hidden border-b border-white/[0.08] pc-grid-bg">
        <BraidCanvas
          active={runningSim || stage === 'verified'}
          className="absolute inset-0 w-full h-full pointer-events-none opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#090A0D]/30 to-[#090A0D] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111318]/90 border border-white/[0.1] text-[11px] font-mono-code uppercase tracking-wider text-[#E8A23B] mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E8A23B] animate-pulse" />
                Multiplayer Code Studio
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-[-0.035em] leading-[1.03] text-[#F2EFE9]">
                Braided together.
                <br />
                <span className="font-editorial italic font-normal text-[#E8A23B] tracking-[-0.01em] text-5xl sm:text-[66px]">
                  Verified
                </span>{' '}
                before you merge.
              </h1>

              <p className="text-base sm:text-lg text-[#9499A6] mt-6 leading-relaxed max-w-xl">
                Chatbots never see your compiler output and never run their own fixes. PlaitCode braids conflict-free Yjs collaboration with real Wandbox execution and a Gemini agent that proves every fix compiles before you click Approve.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="px-5 py-3 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] font-semibold text-sm inline-flex items-center gap-2 transition-colors shadow-[0_12px_32px_-12px_rgba(232,162,59,0.55)]"
                >
                  {user ? 'Go to Rooms' : 'Create Free Room'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#architecture"
                  className="px-5 py-3 rounded-xl bg-[#111318] border border-white/[0.1] hover:border-white/[0.2] text-sm font-medium text-[#F2EFE9] transition-colors"
                >
                  Explore Protocol
                </a>
              </div>

              <div className="grid grid-cols-3 gap-5 mt-11 pt-7 border-t border-white/[0.08]">
                <div>
                  <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#F2EFE9]">14</div>
                  <div className="text-xs text-[#7D8494] mt-1">Compiled Runtimes</div>
                </div>
                <div>
                  <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#34D399]">1× WS</div>
                  <div className="text-xs text-[#7D8494] mt-1">Binary Yjs + Cursors</div>
                </div>
                <div>
                  <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#E8A23B]">≤ 3×</div>
                  <div className="text-xs text-[#7D8494] mt-1">Verified Fix Rounds</div>
                </div>
              </div>
            </motion.div>

            {/* Interactive Workbench Specimen */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="rounded-2xl pc-panel overflow-hidden shadow-[0_28px_90px_-24px_rgba(0,0,0,0.9)]">
                {/* Specimen Header */}
                <div className="px-4 py-3 bg-[#151820] border-b border-white/[0.08] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                    </div>
                    <span className="font-mono-code text-xs text-[#9499A6] truncate">
                      room/HK92PA · main.cpp
                    </span>
                  </div>
                  <span className={`font-mono-code text-[11px] px-2.5 py-0.5 rounded-full border shrink-0 ${specimen.badgeClass}`}>
                    {specimen.badge}
                  </span>
                </div>

                {/* Stage Switcher Pills */}
                <div className="px-3 py-2 bg-[#0D0F14] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['edit', 'Live Edit'],
                        ['error', 'Exit 1'],
                        ['verified', 'Verified'],
                        ['applied', 'Merged'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setStage(key)}
                        className={`relative px-2.5 py-1 rounded-md font-mono-code text-[11px] transition-colors ${
                          stage === key ? 'text-[#F2EFE9]' : 'text-[#5C6270] hover:text-[#9499A6]'
                        }`}
                      >
                        {stage === key && (
                          <motion.span
                            layoutId="hero-specimen-tab"
                            className="absolute inset-0 rounded-md bg-[#191D26] border border-white/[0.1]"
                            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={runDebugSimulation}
                    disabled={runningSim}
                    className="px-2.5 py-1 rounded-md bg-[#E8A23B] hover:bg-[#f0b152] disabled:opacity-60 text-[#090A0D] font-mono-code text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    {runningSim ? 'Running Wandbox...' : 'Simulate Debug Loop'}
                  </button>
                </div>

                {/* Code Viewport */}
                <div className="p-4 sm:p-5 bg-[#07080B] font-mono-code text-xs leading-6 space-y-1">
                  {specimen.lines.map((line) => (
                    <div
                      key={line.n}
                      className={`flex items-center justify-between gap-3 px-2.5 py-0.5 rounded ${
                        line.kind === 'error'
                          ? 'bg-[#F25F5C]/12 border-l-2 border-[#F25F5C] text-[#FECACA]'
                          : line.kind === 'fixed'
                          ? 'bg-[#34D399]/12 border-l-2 border-[#34D399] text-[#A7F3D0]'
                          : 'text-[#D6D3CC]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-4 text-[#5C6270] select-none shrink-0">{line.n}</span>
                        <code className="truncate">{line.text}</code>
                      </div>
                      {line.strand && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-[#090A0D] shrink-0"
                          style={{ backgroundColor: line.strand.color }}
                        >
                          {line.strand.name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Terminal + Approve Bar */}
                <div className="p-4 bg-[#0D0F14] border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#9499A6]">
                      {stage === 'error' ? (
                        <ShieldAlert className="w-4 h-4 text-[#F25F5C] shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                      )}
                      <span>{specimen.summary}</span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#07080B] border border-white/[0.07] p-3">
                    <div className="font-mono-code text-[10px] uppercase tracking-wider text-[#7D8494] mb-1">
                      {specimen.terminalTitle}
                    </div>
                    <pre className="font-mono-code text-xs text-[#D6D3CC] whitespace-pre-wrap leading-relaxed">
                      {specimen.terminalBody}
                    </pre>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    {stage === 'verified' ? (
                      <>
                        <button
                          onClick={() => setStage('applied')}
                          className="flex-1 py-2 rounded-lg bg-[#34D399] hover:bg-[#4ade80] text-[#07150E] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <GitMerge className="w-3.5 h-3.5" />
                          Approve &amp; Apply Minimal Diff
                        </button>
                        <button
                          onClick={() => setStage('edit')}
                          className="px-3.5 py-2 rounded-lg bg-[#171A21] hover:bg-[#1f232c] border border-white/[0.08] text-xs text-[#9499A6] transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <div className="w-full flex items-center justify-between text-[11px] font-mono-code text-[#5C6270]">
                        <span>Human approval required before mutating shared Y.Doc</span>
                        {stage !== 'edit' && (
                          <button
                            onClick={() => setStage('edit')}
                            className="text-[#9499A6] hover:text-[#F2EFE9] inline-flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Architecture Narrative Stage */}
      <section id="architecture" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 pb-6 border-b border-white/[0.08]">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-[0.18em] text-[#E8A23B] mb-2">
              System Design
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
              Engineered for convergence, not demos.
            </h2>
          </div>
          <p className="text-sm text-[#9499A6] max-w-md">
            Select a layer to inspect how PlaitCode guarantees synchronized state, sandbox integrity, and host controls.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            {CHAPTERS.map((chap, idx) => {
              const Icon = chap.icon;
              const selected = idx === chapterIdx;
              return (
                <button
                  key={chap.id}
                  onClick={() => setChapterIdx(idx)}
                  className={`w-full text-left p-5 rounded-xl border transition-all ${
                    selected
                      ? 'bg-[#13161D] border-[#E8A23B]/45 shadow-[0_12px_40px_-16px_rgba(232,162,59,0.28)]'
                      : 'bg-[#0D0F14] border-white/[0.07] hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono-code text-[11px] text-[#E8A23B]">
                      {chap.num} · {chap.subtitle.split(' · ')[0]}
                    </span>
                    <Icon className={`w-4 h-4 ${selected ? 'text-[#E8A23B]' : 'text-[#5C6270]'}`} />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#F2EFE9]">{chap.title}</h3>
                  <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">{chap.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeChapter.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl pc-panel overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-[#151820] border-b border-white/[0.08] flex items-center justify-between">
                  <span className="font-mono-code text-xs text-[#E8A23B]">{activeChapter.protocolTitle}</span>
                  <Cpu className="w-4 h-4 text-[#5C6270]" />
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                      {activeChapter.title}
                    </h3>
                    <p className="text-xs font-mono-code text-[#7D8494] mt-1">{activeChapter.subtitle}</p>
                  </div>

                  <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#07080B]">
                    {activeChapter.rows.map((row) => (
                      <div
                        key={row.k}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <span className="font-mono-code text-xs text-[#F2EFE9]">{row.k}</span>
                        <span className="text-xs text-[#9499A6] sm:text-right">{row.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs text-[#7D8494]">
                    <span className="inline-flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#34D399]" />
                      Verified in unit, integration &amp; cross-stack E2E suites
                    </span>
                    <Link
                      to={user ? '/dashboard' : '/register'}
                      className="text-[#E8A23B] hover:text-[#f0b152] font-medium inline-flex items-center gap-1"
                    >
                      Try in Studio <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Supported Runtimes */}
      <section id="runtimes" className="border-t border-white/[0.08] bg-[#0B0D11]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <div className="font-mono-code text-xs uppercase tracking-[0.18em] text-[#34D399] mb-2">
                Polyglot Execution
              </div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                20 languages in Monaco. 14 executed live.
              </h2>
              <p className="text-sm text-[#9499A6] mt-3 leading-relaxed">
                Switch languages mid-session—room language syncs instantly across connected peers via shared <code className="font-mono-code text-[#F2EFE9]">Y.Map</code> metadata.
              </p>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[#7D8494] mb-2.5">
                  Runnable &amp; AI-Debuggable ({runnableLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {runnableLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[#111318] border border-white/[0.08] text-xs font-mono-code text-[#F2EFE9] inline-flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                      {cfg.label}
                      <span className="text-[#5C6270]">.{cfg.extension}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[#7D8494] mb-2.5">
                  Editor-Only Collaboration ({editorLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {editorLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[#090A0D] border border-white/[0.06] text-xs font-mono-code text-[#9499A6]"
                    >
                      {cfg.label} <span className="text-[#5C6270]">.{cfg.extension}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#090A0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PlaitLogo size="sm" />
            <span className="text-xs text-[#5C6270]">·</span>
            <span className="text-xs text-[#7D8494]">
              Real-Time CRDT Collaboration &amp; Closed-Loop AI Debugging
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#9499A6]">
            <Link to="/login" className="hover:text-[#F2EFE9] transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#F2EFE9] transition-colors">
              Create Account
            </Link>
            <Link to="/dashboard" className="hover:text-[#E8A23B] transition-colors">
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
