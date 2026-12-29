import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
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
import { useTheme } from '../contexts/themeContextDef';
import { LANGUAGE_CONFIG } from '../types';
import { PlaitLogo } from '../components/PlaitLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { DotMatrixShader } from '../components/aceternity/DotMatrixShader';
import { Spotlight } from '../components/aceternity/Spotlight';
import { BackgroundBeams } from '../components/aceternity/BackgroundBeams';
import { HoverBorderGradient } from '../components/aceternity/HoverBorderGradient';
import { FlipWords } from '../components/aceternity/FlipWords';
import {
  AnimatedTooltip,
  type AnimatedTooltipItem,
} from '../components/aceternity/AnimatedTooltip';
import { TracingBeam } from '../components/aceternity/TracingBeam';
import { BentoFeatureGrid } from '../components/aceternity/BentoFeatureGrid';
import { MacbookScroll } from '../components/aceternity/MacbookScroll';
import { Boxes } from '../components/aceternity/GridBoxesBackground';
import { WavyBackground } from '../components/aceternity/WavyBackground';
import { LiquidGlass } from '../components/aceternity/LiquidGlass';
import { GlowingEffect } from '../components/aceternity/GlowingEffect';
import {
  ClosedLoopVerifyVisual,
  CopyPasteVsRoomVisual,
  DiffAndSnapshotVisual,
  MultiplayerCursorsVisual,
} from '../components/aceternity/StoryVisuals';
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

function makeAvatarSvg(initials: string, bg: string, fg = '#090A0D') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-size="34" font-weight="700" fill="${fg}">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const COLLABORATOR_PEERS: AnimatedTooltipItem[] = [
  {
    id: 1,
    name: 'Aariz',
    designation: 'Room Host',
    image: makeAvatarSvg('AA', '#E8A23B'),
  },
  {
    id: 2,
    name: 'Maya',
    designation: 'Pair Engineer',
    image: makeAvatarSvg('MK', '#60A5FA'),
  },
  {
    id: 3,
    name: 'Elena',
    designation: 'Reviewer',
    image: makeAvatarSvg('ER', '#34D399'),
  },
  {
    id: 4,
    name: 'Debug AI',
    designation: 'Fix Verifier',
    image: makeAvatarSvg('AI', '#ECEAE4'),
  },
];

const STORY_CHAPTERS = [
  {
    step: '01',
    eyebrow: 'End the copy-paste tax',
    title: 'Stop copying broken snippets into blind chatbots.',
    body: 'Normally when pair programming hits a wall, someone pastes half a file into a separate chat window and hopes the reply compiles. PlaitCode brings execution and debugging straight inside your shared room.',
    callout: 'Your AI sees the exact compiler failure—not a vague summary.',
    Visual: CopyPasteVsRoomVisual,
  },
  {
    step: '02',
    eyebrow: 'Multiplayer without friction',
    title: 'Code side-by-side with live named cursors and line authorship.',
    body: 'Invite teammates with one 8-character code or link. Every keystroke merges smoothly without stepping on anyone, while gutter markers show who wrote each block.',
    callout: 'Built-in room chat keeps every conversation beside your code.',
    Visual: MultiplayerCursorsVisual,
  },
  {
    step: '03',
    eyebrow: 'Closed-loop verification',
    title: 'An AI debugger that runs its own patch before you see it.',
    body: 'When you trigger Debug, the agent runs your code, reads real errors, proposes a candidate fix, and tests it again—iterating up to 3 times until it executes cleanly.',
    callout: 'Every proposal is clearly marked Verified or Best Attempt.',
    Visual: ClosedLoopVerifyVisual,
  },
  {
    step: '04',
    eyebrow: 'Human consent first',
    title: 'Review the diff, preserve concurrent edits, and roll back anytime.',
    body: 'Nothing touches shared code silently. Compare Original vs Fix side-by-side, click Approve to apply only the changed region, or restore any saved checkpoint for the whole room.',
    callout: 'Host-only locks make technical interviews and demos effortless.',
    Visual: DiffAndSnapshotVisual,
  },
];

function LayeredDeck({
  id,
  zClass,
  bgClass,
  children,
}: {
  id?: string;
  zClass: string;
  bgClass: string;
  children: ReactNode;
}) {
  const deckRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ['start end', 'start 22%'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [54, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [44, 28]);

  return (
    <motion.section
      ref={deckRef}
      id={id}
      style={{ y, scale, borderTopLeftRadius: radius, borderTopRightRadius: radius }}
      className={`relative -mt-8 sm:-mt-12 ${zClass} ${bgClass} border-t border-[var(--pc-border-strong)] shadow-[var(--pc-deck-shadow)] overflow-hidden`}
    >
      {/* Top optical edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[var(--pc-amber)]/50 to-transparent z-30"
      />
      {children}
    </motion.section>
  );
}

export function LandingPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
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
    <div className="min-h-screen bg-[var(--pc-bg)] text-[var(--pc-text)] flex flex-col overflow-x-clip">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-50 border-b border-[var(--pc-border)] bg-[var(--pc-bg)]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="PlaitCode Home">
            <PlaitLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[var(--pc-text-secondary)]">
            <a href="#features" className="hover:text-[var(--pc-text)] transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-[var(--pc-text)] transition-colors">
              How It Works
            </a>
            <a href="#languages" className="hover:text-[var(--pc-text)] transition-colors">
              Languages
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                Open Workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                >
                  Get Started <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* LAYER 1: Hero Deck (Spotlight + Dot Matrix Shader + MacbookScroll Showcase + Liquid Glass) */}
      <section className="relative z-10 overflow-x-clip pt-12 pb-20 sm:pt-16 sm:pb-24 bg-[var(--pc-bg)]">
        <Spotlight className="-top-40 left-0 md:left-48 md:-top-24" fill="var(--pc-amber)" />

        <DotMatrixShader
          dotSize={2.4}
          totalSize={16}
          speed={0.9}
          maxOpacity={0.62}
          centerFade
          mouseReactive
          className="absolute inset-0 w-full h-full"
        />

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,var(--pc-bg)_90%)]" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex justify-center mb-6"
            >
              <HoverBorderGradient as="div">
                <Sparkles className="w-3.5 h-3.5 text-[var(--pc-amber)]" />
                <span>Multiplayer Code Studio + Self-Verifying AI</span>
              </HoverBorderGradient>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06 }}
              className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.03] text-[var(--pc-text)]"
            >
              Code together and{' '}
              <FlipWords
                words={['verify', 'debug', 'compile', 'ship']}
                className="font-editorial italic font-normal text-[var(--pc-amber)] text-5xl sm:text-7xl lg:text-[78px]"
              />
              <br />
              every fix before it lands.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="text-base sm:text-lg text-[var(--pc-text-secondary)] mt-6 max-w-2xl mx-auto leading-relaxed"
            >
              Share one room with live cursors, execute across 14 languages right in your browser, and let an AI partner test its fix against the real compiler before asking you to approve.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <div className="flex items-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="group/btn relative px-6 py-3 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] font-semibold text-sm inline-flex items-center gap-2 transition-all shadow-[0_14px_40px_-10px_rgba(232,162,59,0.45)]"
                >
                  {user ? 'Launch Workspace' : 'Create Free Room'}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-0.5" />
                </Link>
                <a
                  href="#features"
                  className="px-5 py-3 rounded-xl bg-[var(--pc-surface-1)] border border-[var(--pc-border-strong)] hover:border-[var(--pc-amber)]/50 text-sm font-medium text-[var(--pc-text)] transition-colors"
                >
                  Explore Features
                </a>
              </div>

              <div className="flex items-center gap-4 sm:pl-4 sm:border-l sm:border-[var(--pc-border)]">
                <AnimatedTooltip items={COLLABORATOR_PEERS} />
                <span className="text-xs text-[var(--pc-text-muted)]">Hover avatars</span>
              </div>
            </motion.div>

            {/* Official Aceternity Liquid Glass Interactive Lens */}
            <div className="mt-8 relative flex justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-10 rounded-full bg-gradient-to-r from-[var(--pc-amber)]/35 via-[var(--pc-cobalt)]/30 to-[var(--pc-sage)]/35 blur-md"
              />
              <LiquidGlass
                className="px-5 py-2 border border-white/25 dark:border-white/20"
                bevelDepth={12}
                scale={36}
                aberration={4}
                tint={theme === 'light' ? 0.35 : 0.14}
              >
                <div className="flex items-center gap-2.5 text-[11px] font-mono-code text-[var(--pc-text)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--pc-sage)] animate-pulse" />
                  <span>Scroll to unfold studio &amp; glide between layers</span>
                </div>
              </LiquidGlass>
            </div>
          </div>

          {/* Official Aceternity MacBook Scroll Display wrapping Interactive Live Studio */}
          <div className="mt-6">
            <MacbookScroll
              title="Scroll to reveal PlaitCode Studio"
              showGradient={false}
              screen={
                <div className="h-full w-full flex flex-col justify-between bg-[#07080B]">
                  {/* Studio Window Header */}
                  <div className="px-3.5 py-2 bg-[#12151C] border-b border-white/[0.08] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#F25F5C]/80" />
                        <span className="w-2 h-2 rounded-full bg-[#E8A23B]/80" />
                        <span className="w-2 h-2 rounded-full bg-[#34D399]/80" />
                      </div>
                      <span className="font-mono-code text-[11px] text-[#9499A6]">
                        interview-room · main.cpp
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`font-mono-code text-[10px] px-2 py-0.5 rounded-full border ${demo.statusTone}`}>
                        {demo.statusText}
                      </span>
                      <button
                        type="button"
                        onClick={handleRunSimulation}
                        disabled={simRunning}
                        className="px-2.5 py-1 rounded-md bg-[#E8A23B] hover:bg-[#f0b152] disabled:opacity-60 text-[#090A0D] text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        {simRunning ? 'Verifying...' : 'Run & Debug'}
                      </button>
                    </div>
                  </div>

                  {/* Interactive Stage Selector Bar */}
                  <div className="px-3 py-1.5 bg-[#090A0D] border-b border-white/[0.06] flex items-center justify-between gap-2">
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
                          className={`relative px-2 py-0.5 rounded font-mono-code text-[10px] transition-colors ${
                            stage === key ? 'text-[#F4F1EA]' : 'text-[#5C6270] hover:text-[#9499A6]'
                          }`}
                        >
                          {stage === key && (
                            <motion.span
                              layoutId="landing-demo-pill"
                              className="absolute inset-0 rounded bg-[#171A22] border border-white/[0.1]"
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
                        className="text-[10px] font-mono-code text-[#7D8494] hover:text-[#F4F1EA] inline-flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-2.5 h-2.5" /> Reset
                      </button>
                    )}
                  </div>

                  {/* Split Code + Telemetry Output Preview */}
                  <div className="flex-1 grid grid-cols-12 text-left min-h-0">
                    <div className="col-span-7 p-3 bg-[#07080B] font-mono-code text-[10px] leading-5 space-y-0.5 border-r border-white/[0.08]">
                      {demo.lines.map((line) => (
                        <div
                          key={line.n}
                          className={`flex items-center justify-between gap-1.5 px-2 py-0.5 rounded ${
                            line.tone === 'error'
                              ? 'bg-[#F25F5C]/12 border-l-2 border-[#F25F5C] text-[#FECACA]'
                              : line.tone === 'fixed'
                              ? 'bg-[#34D399]/12 border-l-2 border-[#34D399] text-[#A7F3D0]'
                              : 'text-[#D6D3CC]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3 text-[#5C6270] select-none shrink-0">{line.n}</span>
                            <code className="truncate">{line.text}</code>
                          </div>
                          {line.tag && (
                            <span
                              className="text-[8px] font-semibold px-1 py-0.5 rounded text-[#090A0D] shrink-0"
                              style={{ backgroundColor: line.tag.color }}
                            >
                              {line.tag.name}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="col-span-5 p-3 bg-[#0D0F14] flex flex-col justify-between gap-2">
                      <div className="space-y-2">
                        <div className="flex items-start gap-1.5 text-[10px] text-[#D6D3CC] leading-snug">
                          {stage === 'error' ? (
                            <ShieldAlert className="w-3.5 h-3.5 text-[#F25F5C] shrink-0 mt-0.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
                          )}
                          <span>{demo.summary}</span>
                        </div>

                        <div className="rounded-lg bg-[#07080B] border border-white/[0.08] p-2">
                          <div className="flex items-center gap-1 font-mono-code text-[9px] uppercase tracking-wider text-[#7D8494] mb-1">
                            <Terminal className="w-2.5 h-2.5" /> {demo.outputTitle}
                          </div>
                          <pre className="font-mono-code text-[9px] text-[#EFECE6] whitespace-pre-wrap leading-relaxed">
                            {demo.outputBody}
                          </pre>
                        </div>
                      </div>

                      {stage === 'verified' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setStage('applied')}
                            className="flex-1 py-1.5 rounded bg-[#34D399] hover:bg-[#4ade80] text-[#07150E] text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                          >
                            <GitMerge className="w-3 h-3" /> Approve &amp; Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => setStage('edit')}
                            className="px-2 py-1.5 rounded bg-[#171A21] border border-white/[0.08] text-[10px] text-[#9499A6]"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <div className="text-[9px] font-mono-code text-[#5C6270]">
                          Human approval required before editing shared code.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </section>

      {/* LAYER 2: Features Deck (Official Aceternity BackgroundBoxes + 3D Cards + CanvasRevealEffect + LiquidGlass) */}
      <LayeredDeck id="features" zClass="z-20" bgClass="bg-[var(--pc-bg-elevated)]">
        <div className="absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,white_30%,transparent_86%)]">
          <Boxes className="opacity-45 dark:opacity-55" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[var(--pc-amber)]">
                Workspace Capabilities
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] mt-2 text-[var(--pc-text)]">
                Everything one room needs to write, run, and ship cleanly.
              </h2>
            </div>

            <LiquidGlass
              radius={18}
              bevelDepth={12}
              scale={32}
              aberration={3}
              tint={theme === 'light' ? 0.42 : 0.1}
              className="px-4 py-3 border border-[var(--pc-border-strong)] self-start md:self-auto"
            >
              <p className="text-xs text-[var(--pc-text)] max-w-xs leading-relaxed">
                Hover over cards below to tilt in 3D, trigger interactive shader previews, and test live room guardrails.
              </p>
            </LiquidGlass>
          </div>

          <BentoFeatureGrid />
        </div>
      </LayeredDeck>

      {/* LAYER 3: Kinetic Workflow Narrative Deck (Official Aceternity WavyBackground + TracingBeam + GlowingEffect) */}
      <LayeredDeck id="workflow" zClass="z-30" bgClass="bg-[var(--pc-bg)]">
        <WavyBackground
          containerClassName="w-full py-20 lg:py-28"
          backgroundFill={theme === 'light' ? '#F4F0E7' : '#07080B'}
          colors={
            theme === 'light'
              ? ['#C97A10', '#059669', '#2563EB', '#F59E0B', '#10B981']
              : ['#E8A23B', '#34D399', '#60A5FA', '#F59E0B', '#38BDF8']
          }
          waveOpacity={theme === 'light' ? 0.18 : 0.28}
          blur={16}
          speed="slow"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-14">
              <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[var(--pc-sage)]">
                The Workflow
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] mt-2 text-[var(--pc-text)]">
                Why blind AI chats break down—and how PlaitCode closes the loop.
              </h2>
            </div>

            <TracingBeam>
              <div className="space-y-10">
                {STORY_CHAPTERS.map((chap) => {
                  const VisualComponent = chap.Visual;
                  return (
                    <motion.article
                      key={chap.step}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-60px' }}
                      transition={{ duration: 0.45 }}
                      className="relative pc-panel rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center backdrop-blur-md"
                    >
                      <GlowingEffect
                        spread={40}
                        glow={true}
                        disabled={false}
                        proximity={64}
                        inactiveZone={0.01}
                      />
                      <div className="relative z-10 lg:col-span-6 space-y-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono-code text-xs px-2.5 py-0.5 rounded-full bg-[var(--pc-amber)]/15 text-[var(--pc-amber)] border border-[var(--pc-amber)]/30">
                            {chap.step}
                          </span>
                          <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--pc-text-muted)]">
                            {chap.eyebrow}
                          </span>
                        </div>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--pc-text)]">
                          {chap.title}
                        </h3>
                        <p className="text-sm text-[var(--pc-text-secondary)] leading-relaxed">
                          {chap.body}
                        </p>
                        <div className="pt-2 font-mono-code text-xs text-[var(--pc-sage)]">
                          → {chap.callout}
                        </div>
                      </div>

                      <div className="relative z-10 lg:col-span-6">
                        <VisualComponent />
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </TracingBeam>
          </div>
        </WavyBackground>
      </LayeredDeck>

      {/* LAYER 4: Languages + BackgroundBeams CTA + Watermark Footer */}
      <LayeredDeck id="languages" zClass="z-40" bgClass="bg-[var(--pc-bg-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <span className="font-mono-code text-xs uppercase tracking-[0.18em] text-[var(--pc-amber)]">
                Languages
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] mt-2 text-[var(--pc-text)]">
                20 languages ready. 14 runnable live.
              </h2>
              <p className="text-sm text-[var(--pc-text-secondary)] mt-3 leading-relaxed">
                Switch languages anytime inside your room—highlighting, custom input, and AI verification update together for every member.
              </p>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--pc-text-muted)] mb-2.5">
                  Run &amp; AI-Verify ({runnableLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {runnableLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[var(--pc-surface-1)] border border-[var(--pc-border)] text-xs font-mono-code text-[var(--pc-text)] inline-flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--pc-sage)]" />
                      {cfg.label}
                      <span className="text-[var(--pc-text-muted)]">.{cfg.extension}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--pc-text-muted)] mb-2.5">
                  Collaborative Editing &amp; Highlighting ({editorLanguages.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {editorLanguages.map(([key, cfg]) => (
                    <span
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-[var(--pc-bg)] border border-[var(--pc-border)] text-xs font-mono-code text-[var(--pc-text-secondary)]"
                    >
                      {cfg.label} <span className="text-[var(--pc-text-muted)]">.{cfg.extension}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden border-t border-[var(--pc-border)] py-24 sm:py-28">
          <BackgroundBeams />
          <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[var(--pc-text)]">
              Ready to debug in the{' '}
              <span className="font-editorial italic font-normal text-[var(--pc-amber)]">same</span> room?
            </h2>
            <p className="text-sm sm:text-base text-[var(--pc-text-secondary)] max-w-xl mx-auto leading-relaxed">
              Create a room in seconds, share the link with your team, and ship fixes you have actually seen pass.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="px-6 py-3 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] font-semibold text-sm inline-flex items-center gap-2 transition-colors shadow-[0_14px_40px_-10px_rgba(232,162,59,0.45)]"
              >
                {user ? 'Go to Workspace' : 'Start Coding Free'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-xl bg-[var(--pc-surface-1)] border border-[var(--pc-border-strong)] hover:border-[var(--pc-amber)]/50 text-sm font-medium text-[var(--pc-text)] transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>

        <SiteFooter isAuthenticated={Boolean(user)} />
      </LayeredDeck>
    </div>
  );
}
