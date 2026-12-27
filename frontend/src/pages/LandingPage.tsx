import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  GitMerge,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { LANGUAGE_CONFIG } from '../types';
import { PlaitLogo } from '../components/PlaitLogo';
import { DotMatrixShader } from '../components/aceternity/DotMatrixShader';
import { Spotlight } from '../components/aceternity/Spotlight';
import { BackgroundBeams } from '../components/aceternity/BackgroundBeams';
import { HoverBorderGradient } from '../components/aceternity/HoverBorderGradient';
import { FlipWords } from '../components/aceternity/FlipWords';
import { AnimatedTooltip } from '../components/aceternity/AnimatedTooltip';
import { TracingBeam } from '../components/aceternity/TracingBeam';
import { BentoFeatureGrid } from '../components/aceternity/BentoFeatureGrid';
import { SiteFooter } from '../components/aceternity/SiteFooter';

type DemoStage = 'edit' | 'error' | 'verified' | 'applied';

interface DemoLine {
  n: number;
  text: string;
  tag?: { name: string; color: string };
  tone?: 'error' | 'fixed';
}

const DEMO_STAGES: Record<
  DemoStage,
  {
    statusText: string;
    statusTone: string;
    summary: string;
    outputTitle: string;
    outputBody: string;
    lines: DemoLine[];
  }
> = {
  edit: {
    statusText: '3 teammates active',
    statusTone: 'text-[#34D399] bg-[#34D399]/10 border-[#34D399]/25',
    summary: 'Aariz and Maya are editing two parts of the same file together.',
    outputTitle: 'Sandbox Ready · C++',
    outputBody: 'Click "Run & Debug" to compile and watch the agent catch and verify the fix.',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {', tag: { name: 'Aariz', color: '#E8A23B' } },
      { n: 3, text: '    int total = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Result: " << total << std::endl',
        tag: { name: 'Maya', color: '#60A5FA' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  error: {
    statusText: 'Compile failed · Exit 1',
    statusTone: 'text-[#F25F5C] bg-[#F25F5C]/10 border-[#F25F5C]/30',
    summary: 'Real compiler diagnostics captured automatically before AI touches a single line.',
    outputTitle: 'Compiler Diagnostics',
    outputBody: "main.cpp:4:50: error: expected ';' before 'return'\n    5 |     return 0;",
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {' },
      { n: 3, text: '    int total = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Result: " << total << std::endl',
        tone: 'error',
        tag: { name: 'Line 4 error', color: '#F25F5C' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  verified: {
    statusText: 'Fix Verified · Round 1',
    statusTone: 'text-[#34D399] bg-[#34D399]/10 border-[#34D399]/25',
    summary: 'The AI tested its proposed semicolon fix in the sandbox and confirmed it compiles cleanly.',
    outputTitle: 'Verified Run Output · Exit 0',
    outputBody: 'Program compiled and exited cleanly in 42 ms\nOutput: Result: 42',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {' },
      { n: 3, text: '    int total = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Result: " << total << std::endl;',
        tone: 'fixed',
        tag: { name: 'Verified patch', color: '#34D399' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
  applied: {
    statusText: 'Merged cleanly',
    statusTone: 'text-[#E8A23B] bg-[#E8A23B]/10 border-[#E8A23B]/25',
    summary: 'Only the single missing semicolon changed. Your teammates’ work elsewhere stayed untouched.',
    outputTitle: 'Shared Document Updated',
    outputBody: 'Checkpoint saved · Every open cursor stays synchronized.',
    lines: [
      { n: 1, text: '#include <iostream>' },
      { n: 2, text: 'int main() {', tag: { name: 'Aariz', color: '#E8A23B' } },
      { n: 3, text: '    int total = 21 + 21;' },
      {
        n: 4,
        text: '    std::cout << "Result: " << total << std::endl;',
        tone: 'fixed',
        tag: { name: 'Maya', color: '#60A5FA' },
      },
      { n: 5, text: '    return 0;' },
      { n: 6, text: '}' },
    ],
  },
};

const COLLABORATOR_PEERS = [
  { id: 1, name: 'Aariz', role: 'Room Host', color: '#E8A23B', initials: 'AA' },
  { id: 2, name: 'Maya', role: 'Pair Engineer', color: '#60A5FA', initials: 'MK' },
  { id: 3, name: 'Elena', role: 'Reviewer', color: '#34D399', initials: 'ER' },
  { id: 4, name: 'Debug AI', role: 'Fix Verifier', color: '#F4F1EA', initials: 'AI' },
];

const STORY_CHAPTERS = [
  {
    step: '01',
    eyebrow: 'End the copy-paste tax',
    title: 'Stop copying broken snippets into blind chatbots.',
    body: 'Normally when pair programming hits a wall, someone screenshots an error, pastes half a file into a chat window, and prays the suggested fix actually compiles. PlaitCode brings execution and debugging straight inside your live shared room.',
    callout: 'Your AI sees the exact compiler failure—not a vague summary.',
  },
  {
    step: '02',
    eyebrow: 'Multiplayer without friction',
    title: 'Code side-by-side with live named cursors and line authorship.',
    body: 'Invite teammates with one 8-character code or link. Every keystroke merges smoothly without stepping on each other, while colored gutter markers make it obvious who wrote which block—even after reloads.',
    callout: 'Plus built-in room chat so discussion never leaves your code.',
  },
  {
    step: '03',
    eyebrow: 'Closed-loop verification',
    title: 'An AI debugger that runs its own patch before you see it.',
    body: 'When you ask for a fix, the agent runs your broken code, reads the real stderr, proposes a candidate fix, and runs it again—retrying up to 3 times if anything still fails. Every suggestion is clearly marked Verified or Best Attempt.',
    callout: 'Zero hallucinated imports. Zero broken syntax.',
  },
  {
    step: '04',
    eyebrow: 'Human consent first',
    title: 'Review the diff, keep concurrent edits, and roll back anytime.',
    body: 'The AI never alters shared code silently. Compare Original vs Fix side-by-side, receive a warning if teammates typed while it ran, and click Approve to apply only the changed region—with instant host controls and snapshots ready if you want to rewind.',
    callout: 'Built for pair programming, live interviews, and team walkthroughs.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [stage, setStage] = useState<DemoStage>('edit');
  const [simRunning, setSimRunning] = useState(false);

  const demo = DEMO_STAGES[stage];
  const runnableLanguages = Object.entries(LANGUAGE_CONFIG).filter(([, cfg]) => cfg.runnable);
  const editorLanguages = Object.entries(LANGUAGE_CONFIG).filter(([, cfg]) => !cfg.runnable);

  const handleRunSimulation = () => {
    if (simRunning) return;
    setSimRunning(true);
    setStage('error');
    window.setTimeout(() => {
      setStage('verified');
      setSimRunning(false);
    }, 950);
  };

  return (
    <div className="min-h-screen bg-[#07080B] text-[#F4F1EA] flex flex-col overflow-x-hidden">
      {/* Floating Sticky Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07080B]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="PlaitCode Home">
            <PlaitLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#9499A6]">
            <a href="#features" className="hover:text-[#F4F1EA] transition-colors">
              Features
            </a>
            <a href="#story" className="hover:text-[#F4F1EA] transition-colors">
              How It Works
            </a>
            <a href="#languages" className="hover:text-[#F4F1EA] transition-colors">
              Languages
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                Open Workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#9499A6] hover:text-[#F4F1EA] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                >
                  Get Started <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Spotlight + Interactive Dot Matrix Shader + 3D Studio Preview */}
      <section className="relative overflow-hidden border-b border-white/[0.08] pt-14 pb-20 sm:pt-20 sm:pb-28">
        <Spotlight className="-top-40 left-0 md:left-48 md:-top-24" fill="#E8A23B" />

        {/* Aceternity WebGL Dot Matrix Shader Background */}
        <DotMatrixShader
          dotSize={2.4}
          totalSize={16}
          speed={0.9}
          maxOpacity={0.62}
          centerFade
          mouseReactive
          className="absolute inset-0 w-full h-full"
        />

        {/* Depth vignette for headline contrast */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,#07080B_88%)]" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex justify-center mb-6"
            >
              <HoverBorderGradient>
                <Sparkles className="w-3.5 h-3.5 text-[#E8A23B]" />
                <span>Multiplayer Code Editor + Verified AI Debugging</span>
              </HoverBorderGradient>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06 }}
              className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.03] text-[#F4F1EA]"
            >
              Code together and{' '}
              <FlipWords
                words={['verify', 'debug', 'compile', 'ship']}
                className="font-editorial italic font-normal text-[#E8A23B] text-5xl sm:text-7xl lg:text-[78px]"
              />
              <br />
              every fix before it lands.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="text-base sm:text-lg text-[#9499A6] mt-6 max-w-2xl mx-auto leading-relaxed"
            >
              Share one room with live cursors, execute across 14 languages right in your browser, and let an AI partner test its fix against the real compiler before asking you to approve.
            </motion.p>

            {/* Primary CTA + Animated Collaborator Avatar Stack */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <div className="flex items-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="group/btn relative px-6 py-3 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] font-semibold text-sm inline-flex items-center gap-2 transition-all shadow-[0_14px_40px_-10px_rgba(232,162,59,0.55)]"
                >
                  {user ? 'Launch Workspace' : 'Create Free Room'}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-0.5" />
                </Link>
                <a
                  href="#features"
                  className="px-5 py-3 rounded-xl bg-[#111318]/90 border border-white/[0.12] hover:border-white/[0.25] text-sm font-medium text-[#F4F1EA] backdrop-blur transition-colors"
                >
                  Explore Features
                </a>
              </div>

              <div className="flex items-center gap-4 sm:pl-4 sm:border-l sm:border-white/[0.1]">
                <AnimatedTooltip items={COLLABORATOR_PEERS} />
                <span className="text-xs text-[#7D8494]">Hover avatars</span>
              </div>
            </motion.div>
          </div>

          {/* Interactive ContainerScroll-Inspired Studio Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 28, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.75, delay: 0.28, ease: 'easeOut' }}
            style={{ perspective: '1200px' }}
            className="mt-14 max-w-4xl mx-auto"
          >
            <div className="rounded-2xl border border-white/[0.12] bg-[#0B0D12]/95 backdrop-blur-xl shadow-[0_32px_100px_-24px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.04)_inset] overflow-hidden">
              {/* Studio Window Header */}
              <div className="px-4 sm:px-5 py-3 bg-[#12151C] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F25F5C]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E8A23B]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#34D399]/70" />
                  </div>
                  <span className="font-mono-code text-xs text-[#9499A6]">
                    interview-room · main.cpp
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`font-mono-code text-[11px] px-2.5 py-0.5 rounded-full border ${demo.statusTone}`}>
                    {demo.statusText}
                  </span>
                  <button
                    type="button"
                    onClick={handleRunSimulation}
                    disabled={simRunning}
                    className="px-3 py-1 rounded-lg bg-[#E8A23B] hover:bg-[#f0b152] disabled:opacity-60 text-[#090A0D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    {simRunning ? 'Verifying...' : 'Run & Debug'}
                  </button>
                </div>
              </div>

              {/* Interactive Stage Selector Bar */}
              <div className="px-4 py-2 bg-[#090A0D] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      ['edit', '1. Live Room'],
                      ['error', '2. Real Error'],
                      ['verified', '3. Verified Fix'],
                      ['applied', '4. Approved'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStage(key)}
                      className={`relative px-2.5 py-1 rounded-md font-mono-code text-[11px] transition-colors ${
                        stage === key ? 'text-[#F4F1EA]' : 'text-[#5C6270] hover:text-[#9499A6]'
                      }`}
                    >
                      {stage === key && (
                        <motion.span
                          layoutId="landing-demo-pill"
                          className="absolute inset-0 rounded-md bg-[#171A22] border border-white/[0.1]"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  ))}
                </div>
                {stage !== 'edit' && (
                  <button
                    type="button"
                    onClick={() => setStage('edit')}
                    className="text-[11px] font-mono-code text-[#7D8494] hover:text-[#F4F1EA] inline-flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset demo
                  </button>
                )}
              </div>

              {/* Split Code + Telemetry Output Preview */}
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-7 p-4 sm:p-5 bg-[#07080B] font-mono-code text-xs leading-6 space-y-1 border-b md:border-b-0 md:border-r border-white/[0.08]">
                  {demo.lines.map((line) => (
                    <div
                      key={line.n}
                      className={`flex items-center justify-between gap-2 px-2.5 py-0.5 rounded ${
                        line.tone === 'error'
                          ? 'bg-[#F25F5C]/12 border-l-2 border-[#F25F5C] text-[#FECACA]'
                          : line.tone === 'fixed'
                          ? 'bg-[#34D399]/12 border-l-2 border-[#34D399] text-[#A7F3D0]'
                          : 'text-[#D6D3CC]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-4 text-[#5C6270] select-none shrink-0">{line.n}</span>
                        <code className="truncate">{line.text}</code>
                      </div>
                      {line.tag && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-[#090A0D] shrink-0"
                          style={{ backgroundColor: line.tag.color }}
                        >
                          {line.tag.name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="md:col-span-5 p-4 sm:p-5 bg-[#0D0F14] flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-2 text-xs text-[#D6D3CC] leading-relaxed">
                      {stage === 'error' ? (
                        <ShieldAlert className="w-4 h-4 text-[#F25F5C] shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                      )}
                      <span>{demo.summary}</span>
                    </div>

                    <div className="rounded-xl bg-[#07080B] border border-white/[0.08] p-3">
                      <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider text-[#7D8494] mb-1.5">
                        <Terminal className="w-3 h-3" /> {demo.outputTitle}
                      </div>
                      <pre className="font-mono-code text-[11px] text-[#EFECE6] whitespace-pre-wrap leading-relaxed">
                        {demo.outputBody}
                      </pre>
                    </div>
                  </div>

                  {stage === 'verified' ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStage('applied')}
                        className="flex-1 py-2 rounded-lg bg-[#34D399] hover:bg-[#4ade80] text-[#07150E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <GitMerge className="w-3.5 h-3.5" /> Approve &amp; Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => setStage('edit')}
                        className="px-3 py-2 rounded-lg bg-[#171A21] border border-white/[0.08] text-xs text-[#9499A6] hover:text-[#F4F1EA]"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono-code text-[#5C6270]">
                      Human approval required before editing shared code.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Section Block (Aceternity Bento + CanvasReveal Dot Shaders) */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 w-full">
        <div className="max-w-2xl mb-12">
          <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[#E8A23B]">
            Features
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] mt-2">
            Everything one room needs to write, run, and ship cleanly.
          </h2>
          <p className="text-sm sm:text-base text-[#9499A6] mt-3 leading-relaxed">
            Hover the interactive showcase cards below to reveal the shader lattice, toggle live host permissions, and inspect how PlaitCode keeps teams aligned.
          </p>
        </div>

        <BentoFeatureGrid />
      </section>

      {/* Visual Storytelling Section (Aceternity TracingBeam) */}
      <section id="story" className="border-t border-white/[0.08] bg-[#090B0F] py-20 lg:py-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-14">
            <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[#34D399]">
              Visual Storytelling
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] mt-2">
              Why blind AI chats break down—and how PlaitCode closes the loop.
            </h2>
          </div>

          <TracingBeam>
            <div className="space-y-12">
              {STORY_CHAPTERS.map((chap) => (
                <motion.article
                  key={chap.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.45 }}
                  className="pc-panel rounded-2xl p-6 sm:p-8"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="font-mono-code text-xs px-2.5 py-0.5 rounded-full bg-[#E8A23B]/15 text-[#E8A23B] border border-[#E8A23B]/25">
                      {chap.step}
                    </span>
                    <span className="font-mono-code text-xs uppercase tracking-wider text-[#7D8494]">
                      {chap.eyebrow}
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F1EA]">
                    {chap.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#9499A6] mt-3 leading-relaxed">
                    {chap.body}
                  </p>
                  <div className="mt-5 pt-4 border-t border-white/[0.07] font-mono-code text-xs text-[#34D399]">
                    → {chap.callout}
                  </div>
                </motion.article>
              ))}
            </div>
          </TracingBeam>
        </div>
      </section>

      {/* Supported Languages Matrix */}
      <section id="languages" className="border-t border-white/[0.08] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[#E8A23B]">
                Languages
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] mt-2">
                20 languages ready. 14 runnable live.
              </h2>
              <p className="text-sm text-[#9499A6] mt-3 leading-relaxed">
                Switch languages anytime inside your room—syntax highlighting, custom input, and AI verification adapt automatically for everyone.
              </p>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[#7D8494] mb-2.5">
                  Run &amp; AI-Verify ({runnableLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {runnableLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[#111318] border border-white/[0.08] text-xs font-mono-code text-[#F4F1EA] inline-flex items-center gap-2"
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
                  Collaborative Editing &amp; Highlighting ({editorLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {editorLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/[0.06] text-xs font-mono-code text-[#9499A6]"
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

      {/* Final Call-To-Action with Aceternity BackgroundBeams */}
      <section className="relative overflow-hidden border-t border-white/[0.08] py-24 sm:py-32">
        <BackgroundBeams />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F4F1EA]">
            Ready to debug in the{' '}
            <span className="font-editorial italic font-normal text-[#E8A23B]">same</span> room?
          </h2>
          <p className="text-sm sm:text-base text-[#9499A6] max-w-xl mx-auto leading-relaxed">
            Create a room in seconds, share the link with your team, and ship fixes you have actually seen pass.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="px-6 py-3 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] font-semibold text-sm inline-flex items-center gap-2 transition-colors shadow-[0_14px_40px_-10px_rgba(232,162,59,0.55)]"
            >
              {user ? 'Go to Workspace' : 'Start Coding Free'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!user && (
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl bg-[#111318] border border-white/[0.12] hover:border-white/[0.24] text-sm font-medium text-[#F4F1EA] transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </section>

      <SiteFooter isAuthenticated={Boolean(user)} />
    </div>
  );
}
