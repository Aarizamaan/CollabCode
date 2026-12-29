import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { PlaitLogo } from '../PlaitLogo';

interface MacbookScrollStageProps {
  children: ReactNode;
  title?: string;
}

const FN_KEYS = ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];
const NUM_KEYS = ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'delete'];
const ROW_1 = ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'];
const ROW_2 = ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'return'];
const ROW_3 = ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'];

function SpeakerGrille() {
  return (
    <div
      aria-hidden="true"
      className="h-full w-6 sm:w-9 rounded-lg opacity-55"
      style={{
        backgroundImage: 'radial-gradient(#050507 1.1px, transparent 1.1px)',
        backgroundSize: '4px 4px',
      }}
    />
  );
}

function KeyCap({ label, flex = 1 }: { label: string; flex?: number }) {
  return (
    <div
      style={{ flex }}
      className="h-4 sm:h-5 rounded-[3px] bg-[#0B0C10] border border-white/[0.08] shadow-[0_1px_0_0_rgba(255,255,255,0.06)] flex items-center justify-center px-1 text-[6px] sm:text-[7px] font-mono-code text-white/55 select-none overflow-hidden"
    >
      {label}
    </div>
  );
}

function MacbookKeypad() {
  return (
    <div className="mx-auto w-[96%] max-w-[680px] rounded-b-[20px] sm:rounded-b-[26px] bg-gradient-to-b from-[#2A2D35] via-[#22252C] to-[#17191F] border-x border-b border-white/[0.14] pt-2 pb-4 sm:pb-5 px-3 sm:px-6 shadow-[0_32px_70px_-18px_rgba(0,0,0,0.65)] relative">
      {/* Recessed Dark Hinge Channel */}
      <div className="mx-auto w-[72%] h-2 rounded-b-md bg-[#090A0D] border-x border-b border-white/[0.08] mb-2.5 sm:mb-3" />

      {/* Speaker Grilles + Recessed Keyboard Well */}
      <div className="flex items-stretch gap-2 sm:gap-3">
        <SpeakerGrille />

        <div className="flex-1 rounded-lg bg-[#14161B] border border-black/60 p-1.5 sm:p-2 space-y-[3px] shadow-inner">
          <div className="flex gap-[3px]">
            {FN_KEYS.map((k) => (
              <KeyCap key={k} label={k} flex={k === 'esc' ? 1.4 : 1} />
            ))}
            <div className="w-4 sm:w-5 h-4 sm:h-5 rounded-[3px] bg-[#0B0C10] border border-white/[0.12] flex items-center justify-center">
              <span className="w-2 h-2 rounded-full border border-white/30" />
            </div>
          </div>
          <div className="flex gap-[3px]">
            {NUM_KEYS.map((k) => (
              <KeyCap key={k} label={k} flex={k === 'delete' ? 1.55 : 1} />
            ))}
          </div>
          <div className="flex gap-[3px]">
            {ROW_1.map((k) => (
              <KeyCap key={k} label={k} flex={k === 'tab' ? 1.45 : 1} />
            ))}
          </div>
          <div className="flex gap-[3px]">
            {ROW_2.map((k) => (
              <KeyCap key={k} label={k} flex={k === 'caps' || k === 'return' ? 1.7 : 1} />
            ))}
          </div>
          <div className="flex gap-[3px]">
            {ROW_3.map((k, idx) => (
              <KeyCap key={`${k}-${idx}`} label={k} flex={k === 'shift' ? 2.1 : 1} />
            ))}
          </div>
          <div className="flex gap-[3px]">
            <KeyCap label="fn" flex={1} />
            <KeyCap label="ctrl" flex={1} />
            <KeyCap label="opt" flex={1} />
            <KeyCap label="cmd" flex={1.3} />
            <KeyCap label="" flex={5.2} />
            <KeyCap label="cmd" flex={1.3} />
            <KeyCap label="opt" flex={1} />
            <KeyCap label="◀ ▲▼ ▶" flex={2.4} />
          </div>
        </div>

        <SpeakerGrille />
      </div>

      {/* Force Touch Trackpad */}
      <div className="mx-auto mt-3 sm:mt-4 w-[38%] h-16 sm:h-24 rounded-lg bg-[#1A1D24] border border-black/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]" />

      {/* Front Aluminum Thumb Notch */}
      <div className="mx-auto mt-2.5 w-20 sm:w-24 h-1.5 rounded-full bg-[#0C0D12] border border-white/[0.08]" />
    </div>
  );
}

export function MacbookScrollStage({ children, title = 'PlaitCode Studio' }: MacbookScrollStageProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: scrollRef,
    offset: ['start 72%', 'end 82%'],
  });

  // 1) Lid hinges upright cleanly as user scrolls into the laptop
  const lidRotateX = useTransform(scrollYProgress, [0, 0.35, 0.75], [-34, -10, 0]);
  const lidScale = useTransform(scrollYProgress, [0, 0.45], [0.94, 1]);

  // 2) Inner Studio Card glides OUT of the MacBook screen & scales forward over the keyboard deck
  const cardTranslateY = useTransform(
    scrollYProgress,
    [0.12, 0.55, 0.95],
    [0, isDesktop ? 130 : 48, isDesktop ? 230 : 88]
  );
  const cardScale = useTransform(
    scrollYProgress,
    [0.12, 0.65, 1],
    [0.98, isDesktop ? 1.07 : 1.02, isDesktop ? 1.12 : 1.04]
  );
  const cardElevation = useTransform(scrollYProgress, [0.15, 0.7], [0, 1]);

  return (
    <div
      ref={scrollRef}
      className="relative max-w-4xl mx-auto pt-4 pb-28 sm:pb-64"
    >
      {/* Hint Caption above Laptop */}
      <div className="text-center mb-3">
        <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[var(--pc-text-muted)]">
          Scroll down to pop the studio out of the display
        </span>
      </div>

      {/* 3D Perspective Stage */}
      <div style={{ perspective: '1100px' }} className="relative flex flex-col items-center">
        {/* MacBook Lid Frame (hinges open cleanly) */}
        <motion.div
          style={{
            rotateX: lidRotateX,
            scale: lidScale,
            transformOrigin: 'bottom center',
            transformStyle: 'preserve-3d',
          }}
          className="relative z-20 w-[94%] max-w-[660px]"
        >
          {/* Back Shell Hint + Space-Black Aluminum Lid */}
          <div className="rounded-t-[20px] sm:rounded-t-[26px] rounded-b-md bg-gradient-to-b from-[#2E313B] via-[#1C1F26] to-[#12141A] border border-white/[0.16] p-2 sm:p-3 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.7)]">
            {/* Notch Camera + Lid Header */}
            <div className="flex items-center justify-between px-2 pb-1.5">
              <div className="opacity-65 scale-75 origin-left">
                <PlaitLogo size="sm" showWordmark={false} />
              </div>
              <div className="w-24 sm:w-28 h-3.5 rounded-b-lg bg-[#090A0D] border-x border-b border-white/[0.1] flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/75" />
                <span className="text-[8px] sm:text-[9px] font-mono-code text-white/45 truncate">
                  {title}
                </span>
              </div>
              <div className="w-6" />
            </div>

            {/* Inner Recessed Screen Slot */}
            <div className="relative rounded-xl bg-[#050608] border border-white/[0.08] min-h-[260px] sm:min-h-[300px]">
              {/* Recessed Wallpaper Backing visible behind the card as it pops out */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-xl flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(232,162,59,0.16),#06070A_72%)] pointer-events-none"
              >
                <PlaitLogo size="md" subtitle="Live Collaborative Display" />
              </div>

              {/* Emerging Showcase Card that translates OUT over the Keypad */}
              <motion.div
                style={{
                  y: cardTranslateY,
                  scale: cardScale,
                }}
                className="relative z-30 rounded-xl overflow-hidden border border-white/[0.16] bg-[#07080B] shadow-[0_40px_110px_-18px_rgba(0,0,0,0.92)]"
              >
                <motion.div
                  style={{ opacity: cardElevation }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E8A23B]/70 to-transparent z-40"
                />
                {children}
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Full Detailed MacBook Aluminum Keypad + Trackpad Below Hinge */}
        <div className="relative z-10 w-full flex justify-center -mt-1">
          <MacbookKeypad />
        </div>
      </div>
    </div>
  );
}
