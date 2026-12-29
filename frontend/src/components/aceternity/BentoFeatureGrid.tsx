import { Component, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  History,
  Lock,
  MessageSquare,
  Play,
  Shield,
  Sparkles,
  Unlock,
  Users,
} from 'lucide-react';
import { CanvasRevealEffect } from './CanvasRevealEffect';
import { CardBody, CardContainer, CardItem } from './Card3D';
import { GlowingEffect } from './GlowingEffect';
import { LiquidGlass } from './LiquidGlass';

class ShaderSafeBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

function RevealShaderCard({
  colors,
  containerClassName,
  children,
}: {
  colors: number[][];
  containerClassName: string;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group/canvas-card relative pc-panel rounded-2xl overflow-hidden h-full p-6 flex flex-col justify-between min-h-[330px] hover:border-[var(--pc-border-strong)] transition-colors"
    >
      <GlowingEffect
        spread={40}
        glow={true}
        disabled={false}
        proximity={64}
        inactiveZone={0.01}
      />

      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-0"
          >
            <ShaderSafeBoundary>
              <CanvasRevealEffect
                animationSpeed={3.2}
                containerClassName={containerClassName}
                colors={colors}
                dotSize={2.4}
                showGradient={true}
              />
            </ShaderSafeBoundary>
            <div className="pointer-events-none absolute inset-0 bg-[var(--pc-surface-1)]/65" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex flex-col justify-between h-full">
        {children}
      </div>
    </div>
  );
}

export function BentoFeatureGrid() {
  const [hostOnlyDemo, setHostOnlyDemo] = useState(false);
  const [roomLockedDemo, setRoomLockedDemo] = useState(false);
  const [activeAuthorLine, setActiveAuthorLine] = useState<number>(2);

  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
      {/* Feature 1: Official Aceternity 3D Card + CanvasRevealEffect */}
      <CardContainer containerClassName="py-0 md:col-span-3 items-stretch" className="w-full h-full">
        <CardBody className="w-full h-full">
          <RevealShaderCard
            containerClassName="bg-amber-950/60 dark:bg-amber-950/70"
            colors={[
              [232, 162, 59],
              [96, 165, 250],
              [244, 241, 234],
            ]}
          >
            <div className="space-y-4">
              <CardItem translateZ={26} className="w-full flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--pc-amber)]">
                  <Users className="w-3.5 h-3.5" /> Live Multiplayer Editing
                </span>
                <LiquidGlass className="rounded-full px-3 py-0.5 border border-[var(--pc-border-strong)]" scale={24} bevelDepth={8}>
                  <span className="text-[10px] font-mono-code text-[var(--pc-text)]">
                    3 peers active
                  </span>
                </LiquidGlass>
              </CardItem>

              <CardItem translateZ={52} className="w-full">
                <div className="rounded-xl bg-[var(--pc-surface-code)] border border-[var(--pc-border)] p-3.5 font-mono-code text-xs space-y-1.5">
                  {[
                    {
                      line: 1,
                      author: 'Aariz',
                      color: '#E8A23B',
                      code: 'export function binarySearch(arr, target) {',
                    },
                    {
                      line: 2,
                      author: 'Maya',
                      color: '#60A5FA',
                      code: '  let lo = 0, hi = arr.length - 1;',
                    },
                    {
                      line: 3,
                      author: 'Elena',
                      color: '#34D399',
                      code: '  while (lo <= hi) { const mid = (lo + hi) >> 1;',
                    },
                  ].map((row) => (
                    <button
                      key={row.line}
                      type="button"
                      onClick={() => setActiveAuthorLine(row.line)}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors ${
                        activeAuthorLine === row.line
                          ? 'bg-[var(--pc-surface-2)]'
                          : 'hover:bg-[var(--pc-surface-2)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-1 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="text-[var(--pc-text-muted)] w-3 shrink-0">
                          {row.line}
                        </span>
                        <span className="text-[var(--pc-text)] truncate">{row.code}</span>
                      </div>
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-[#090A0D] shrink-0"
                        style={{ backgroundColor: row.color }}
                      >
                        {row.author}
                      </span>
                    </button>
                  ))}
                </div>
              </CardItem>
            </div>

            <CardItem translateZ={24} className="w-full pt-5">
              <h3 className="font-display text-lg font-semibold text-[var(--pc-text)]">
                Conflict-free editing with named cursors
              </h3>
              <p className="text-xs text-[var(--pc-text-secondary)] mt-1.5 leading-relaxed">
                Type side-by-side in the same file without overwriting a single character. Every line tracks authorship bars and smooth teammate cursors.
              </p>
            </CardItem>
          </RevealShaderCard>
        </CardBody>
      </CardContainer>

      {/* Feature 2: Official Aceternity 3D Card + CanvasRevealEffect */}
      <CardContainer containerClassName="py-0 md:col-span-3 items-stretch" className="w-full h-full">
        <CardBody className="w-full h-full">
          <RevealShaderCard
            containerClassName="bg-emerald-950/60 dark:bg-emerald-950/70"
            colors={[
              [52, 211, 153],
              [232, 162, 59],
              [244, 241, 234],
            ]}
          >
            <div className="space-y-4">
              <CardItem translateZ={26} className="w-full flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--pc-sage)]">
                  <Sparkles className="w-3.5 h-3.5" /> Self-Verifying Debug Loop
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code bg-[var(--pc-sage)]/12 text-[var(--pc-sage)] border border-[var(--pc-sage)]/30">
                  Verified Before Merge
                </span>
              </CardItem>

              <CardItem translateZ={52} className="w-full">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      step: '01',
                      title: 'Captures Failure',
                      sub: 'Real compiler error',
                      tone: 'text-[var(--pc-danger)]',
                    },
                    {
                      step: '02',
                      title: 'Tests Fixes',
                      sub: 'Up to 3 runs',
                      tone: 'text-[var(--pc-amber)]',
                    },
                    {
                      step: '03',
                      title: 'Waits for You',
                      sub: 'Approve minimal diff',
                      tone: 'text-[var(--pc-sage)]',
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-xl bg-[var(--pc-surface-code)] border border-[var(--pc-border)] p-3"
                    >
                      <div className={`font-mono-code text-[10px] font-semibold ${item.tone}`}>
                        STEP {item.step}
                      </div>
                      <div className="text-xs font-medium text-[var(--pc-text)] mt-1">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[var(--pc-text-muted)] mt-0.5">
                        {item.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </CardItem>
            </div>

            <CardItem translateZ={24} className="w-full pt-5">
              <h3 className="font-display text-lg font-semibold text-[var(--pc-text)]">
                AI that proves its fix passes first
              </h3>
              <p className="text-xs text-[var(--pc-text-secondary)] mt-1.5 leading-relaxed">
                No blind copy-pasting from chatbots. The agent reads your real failure, tests its patch against the compiler, and never edits shared code until you click Approve.
              </p>
            </CardItem>
          </RevealShaderCard>
        </CardBody>
      </CardContainer>

      {/* Feature 3: Instant Execution (Official 3D Card + GlowingEffect) */}
      <CardContainer containerClassName="py-0 md:col-span-2 items-stretch" className="w-full h-full">
        <CardBody className="w-full h-full">
          <div className="relative pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] h-full hover:border-[var(--pc-border-strong)] transition-colors">
            <GlowingEffect
              spread={36}
              glow={true}
              disabled={false}
              proximity={56}
              inactiveZone={0.02}
            />
            <div className="space-y-3 relative z-10">
              <CardItem translateZ={22} className="w-full flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[var(--pc-sage)]">
                  <Play className="w-3.5 h-3.5 fill-current" /> Instant Run
                </span>
                <span className="text-[11px] font-mono-code text-[var(--pc-text-muted)]">
                  14 Languages
                </span>
              </CardItem>

              <CardItem translateZ={38} className="w-full flex flex-wrap gap-1.5">
                {['Python', 'C++', 'TypeScript', 'Rust', 'Go', 'Java', 'C#', 'Swift'].map(
                  (lang) => (
                    <span
                      key={lang}
                      className="px-2 py-1 rounded-md bg-[var(--pc-bg)] border border-[var(--pc-border)] font-mono-code text-[11px] text-[var(--pc-text)]"
                    >
                      {lang}
                    </span>
                  ),
                )}
              </CardItem>
            </div>

            <CardItem translateZ={22} className="w-full pt-5 relative z-10">
              <h3 className="font-display text-base font-semibold text-[var(--pc-text)]">
                Compile &amp; test with custom input
              </h3>
              <p className="text-xs text-[var(--pc-text-secondary)] mt-1.5 leading-relaxed">
                Supply program input and inspect cleanly separated compiler warnings, stdout, stderr, and execution speed.
              </p>
            </CardItem>
          </div>
        </CardBody>
      </CardContainer>

      {/* Feature 4: Interactive Host Guardrails */}
      <CardContainer containerClassName="py-0 md:col-span-2 items-stretch" className="w-full h-full">
        <CardBody className="w-full h-full">
          <div className="relative pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] h-full hover:border-[var(--pc-border-strong)] transition-colors">
            <GlowingEffect
              spread={36}
              glow={true}
              disabled={false}
              proximity={56}
              inactiveZone={0.02}
            />
            <div className="space-y-2.5 relative z-10">
              <CardItem translateZ={22} className="w-full">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[var(--pc-amber)]">
                  <Shield className="w-3.5 h-3.5" /> Interactive Room Controls
                </span>
              </CardItem>

              <CardItem translateZ={40} className="w-full space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setHostOnlyDemo((v) => !v)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                    hostOnlyDemo
                      ? 'bg-[var(--pc-amber)]/15 border-[var(--pc-amber)]/50 text-[var(--pc-text)]'
                      : 'bg-[var(--pc-bg)] border-[var(--pc-border)] text-[var(--pc-text-secondary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[var(--pc-amber)]" /> Host-only editing
                  </span>
                  <span className="font-mono-code text-[11px] font-semibold">
                    {hostOnlyDemo ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoomLockedDemo((v) => !v)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                    roomLockedDemo
                      ? 'bg-[var(--pc-danger)]/12 border-[var(--pc-danger)]/40 text-[var(--pc-text)]'
                      : 'bg-[var(--pc-bg)] border-[var(--pc-border)] text-[var(--pc-text-secondary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {roomLockedDemo ? (
                      <Lock className="w-3.5 h-3.5 text-[var(--pc-danger)]" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                    Lock new joiners
                  </span>
                  <span className="font-mono-code text-[11px] font-semibold">
                    {roomLockedDemo ? 'LOCKED' : 'OPEN'}
                  </span>
                </button>
              </CardItem>
            </div>

            <CardItem translateZ={22} className="w-full pt-5 relative z-10">
              <h3 className="font-display text-base font-semibold text-[var(--pc-text)]">
                Built for interviews &amp; walkthroughs
              </h3>
              <p className="text-xs text-[var(--pc-text-secondary)] mt-1.5 leading-relaxed">
                Freeze editing so viewers can follow cleanly, or lock the room once everyone has arrived.
              </p>
            </CardItem>
          </div>
        </CardBody>
      </CardContainer>

      {/* Feature 5: Version Snapshots & Room Chat */}
      <CardContainer containerClassName="py-0 md:col-span-2 items-stretch" className="w-full h-full">
        <CardBody className="w-full h-full">
          <div className="relative pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] h-full hover:border-[var(--pc-border-strong)] transition-colors">
            <GlowingEffect
              spread={36}
              glow={true}
              disabled={false}
              proximity={56}
              inactiveZone={0.02}
            />
            <div className="space-y-2.5 relative z-10">
              <CardItem translateZ={22} className="w-full flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[var(--pc-cobalt)]">
                  <History className="w-3.5 h-3.5" /> History &amp; Chat
                </span>
                <MessageSquare className="w-3.5 h-3.5 text-[var(--pc-text-muted)]" />
              </CardItem>

              <CardItem translateZ={40} className="w-full space-y-1.5 pt-1">
                {[
                  { label: 'Before refactor', time: '2m ago', active: false },
                  { label: 'Working solution', time: 'Just now', active: true },
                ].map((snap) => (
                  <motion.div
                    key={snap.label}
                    whileHover={{ x: 2 }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--pc-bg)] border border-[var(--pc-border)] text-xs"
                  >
                    <span className="text-[var(--pc-text)]">{snap.label}</span>
                    <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-[var(--pc-sage)]">
                      {snap.active && <Check className="w-3 h-3" />}
                      {snap.time}
                    </span>
                  </motion.div>
                ))}
              </CardItem>
            </div>

            <CardItem translateZ={22} className="w-full pt-5 relative z-10">
              <h3 className="font-display text-base font-semibold text-[var(--pc-text)]">
                Checkpoints &amp; live room chat
              </h3>
              <p className="text-xs text-[var(--pc-text-secondary)] mt-1.5 leading-relaxed">
                Roll back everyone’s editor to an earlier milestone in one click, with persistent room chat right beside your code.
              </p>
            </CardItem>
          </div>
        </CardBody>
      </CardContainer>
    </div>
  );
}
