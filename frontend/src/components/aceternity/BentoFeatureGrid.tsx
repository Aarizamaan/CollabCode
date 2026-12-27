import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, History, Lock, MessageSquare, Play, Shield, Sparkles, Unlock, Users } from 'lucide-react';
import { CanvasRevealCard } from './DotMatrixShader';

export function BentoFeatureGrid() {
  const [hostOnlyDemo, setHostOnlyDemo] = useState(false);
  const [roomLockedDemo, setRoomLockedDemo] = useState(false);
  const [activeAuthorLine, setActiveAuthorLine] = useState<number>(2);

  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
      {/* Feature 1: Live Cursors & Line Authorship (Dot Shader Reveal Card) */}
      <CanvasRevealCard
        className="md:col-span-3 p-6 flex flex-col justify-between min-h-[300px]"
        shaderColors={[
          [232, 162, 59],
          [96, 165, 250],
          [244, 241, 234],
        ]}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono-code text-[#E8A23B]">
              <Users className="w-3.5 h-3.5" /> Live Multiplayer Editing
            </span>
            <span className="text-[11px] font-mono-code text-[#7D8494]">Hover card to reveal shader</span>
          </div>

          {/* Interactive Author Gutter Specimen */}
          <div className="rounded-xl bg-[#07080B]/95 border border-white/[0.08] p-3.5 font-mono-code text-xs space-y-1.5 backdrop-blur-sm">
            {[
              { line: 1, author: 'Aariz', color: '#E8A23B', code: 'export function binarySearch(arr, target) {' },
              { line: 2, author: 'Maya', color: '#60A5FA', code: '  let lo = 0, hi = arr.length - 1;' },
              { line: 3, author: 'Elena', color: '#34D399', code: '  while (lo <= hi) { const mid = (lo + hi) >> 1;' },
            ].map((row) => (
              <button
                key={row.line}
                type="button"
                onClick={() => setActiveAuthorLine(row.line)}
                className={`w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors ${
                  activeAuthorLine === row.line ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-1 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="text-[#5C6270] w-3 shrink-0">{row.line}</span>
                  <span className="text-[#EFECE6] truncate">{row.code}</span>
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
        </div>

        <div className="pt-5">
          <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
            Conflict-free editing with named cursors
          </h3>
          <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">
            Type side-by-side in the same file without overwriting a single character. Every line carries live authorship indicators and smooth peer cursors.
          </p>
        </div>
      </CanvasRevealCard>

      {/* Feature 2: Self-Verifying AI Debug Agent (Dot Shader Reveal Card) */}
      <CanvasRevealCard
        className="md:col-span-3 p-6 flex flex-col justify-between min-h-[300px]"
        shaderColors={[
          [52, 211, 153],
          [232, 162, 59],
          [244, 241, 234],
        ]}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono-code text-[#34D399]">
              <Sparkles className="w-3.5 h-3.5" /> Self-Verifying Debug Loop
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-code bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25">
              Verified Before Merge
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { step: '01', title: 'Captures Failure', sub: 'Real compiler error', tone: 'text-[#F25F5C]' },
              { step: '02', title: 'Tests Fixes', sub: 'Up to 3 runs', tone: 'text-[#E8A23B]' },
              { step: '03', title: 'Waits for You', sub: 'Approve minimal diff', tone: 'text-[#34D399]' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-[#07080B]/95 border border-white/[0.08] p-3 backdrop-blur-sm"
              >
                <div className={`font-mono-code text-[10px] font-semibold ${item.tone}`}>
                  STEP {item.step}
                </div>
                <div className="text-xs font-medium text-[#F4F1EA] mt-1">{item.title}</div>
                <div className="text-[11px] text-[#7D8494] mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-5">
          <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
            AI that proves its fix passes first
          </h3>
          <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">
            No blind copy-pasting from chatbots. The agent reads your actual failure, tests its patch against the compiler, and never edits shared code until you click Approve.
          </p>
        </div>
      </CanvasRevealCard>

      {/* Feature 3: Instant Polyglot Execution */}
      <div className="md:col-span-2 pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] hover:border-white/[0.16] transition-colors">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[#34D399]">
              <Play className="w-3.5 h-3.5 fill-current" /> Instant Run
            </span>
            <span className="text-[11px] font-mono-code text-[#7D8494]">14 Languages</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['Python', 'C++', 'TypeScript', 'Rust', 'Go', 'Java', 'C#', 'Swift'].map((lang) => (
              <span
                key={lang}
                className="px-2 py-1 rounded-md bg-[#090A0D] border border-white/[0.08] font-mono-code text-[11px] text-[#D6D3CC]"
              >
                {lang}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-5">
          <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
            Compile &amp; test with custom input
          </h3>
          <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">
            Supply program stdin and get cleanly separated compiler diagnostics, stdout, stderr, and runtime speed.
          </p>
        </div>
      </div>

      {/* Feature 4: Interactive Host Guardrails */}
      <div className="md:col-span-2 pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] hover:border-white/[0.16] transition-colors">
        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[#E8A23B]">
            <Shield className="w-3.5 h-3.5" /> Interactive Demo Controls
          </span>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setHostOnlyDemo((v) => !v)}
              className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                hostOnlyDemo
                  ? 'bg-[#1B150A] border-[#E8A23B]/45 text-[#F5C97B]'
                  : 'bg-[#090A0D] border-white/[0.08] text-[#D6D3CC]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Host-only editing
              </span>
              <span className="font-mono-code text-[11px]">{hostOnlyDemo ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setRoomLockedDemo((v) => !v)}
              className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                roomLockedDemo
                  ? 'bg-[#F25F5C]/12 border-[#F25F5C]/35 text-[#FECACA]'
                  : 'bg-[#090A0D] border-white/[0.08] text-[#D6D3CC]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {roomLockedDemo ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                Lock new joiners
              </span>
              <span className="font-mono-code text-[11px]">
                {roomLockedDemo ? 'LOCKED' : 'OPEN'}
              </span>
            </button>
          </div>
        </div>

        <div className="pt-5">
          <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
            Built for interviews &amp; walkthroughs
          </h3>
          <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">
            Freeze editing so viewers can watch cleanly, or lock the room door once everyone has arrived.
          </p>
        </div>
      </div>

      {/* Feature 5: Version Snapshots & Room Chat */}
      <div className="md:col-span-2 pc-panel rounded-2xl p-6 flex flex-col justify-between min-h-[250px] hover:border-white/[0.16] transition-colors">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[#60A5FA]">
              <History className="w-3.5 h-3.5" /> History &amp; Chat
            </span>
            <MessageSquare className="w-3.5 h-3.5 text-[#7D8494]" />
          </div>

          <div className="space-y-1.5 pt-1">
            {[
              { label: 'Before refactor', time: '2m ago', active: false },
              { label: 'Working solution', time: 'Just now', active: true },
            ].map((snap) => (
              <motion.div
                key={snap.label}
                whileHover={{ x: 2 }}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#090A0D] border border-white/[0.07] text-xs"
              >
                <span className="text-[#F4F1EA]">{snap.label}</span>
                <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-[#34D399]">
                  {snap.active && <Check className="w-3 h-3" />}
                  {snap.time}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="pt-5">
          <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
            Checkpoints &amp; live room chat
          </h3>
          <p className="text-xs text-[#9499A6] mt-1.5 leading-relaxed">
            Roll back everyone’s editor to an earlier milestone in one click, with persistent room chat right beside your code.
          </p>
        </div>
      </div>
    </div>
  );
}
