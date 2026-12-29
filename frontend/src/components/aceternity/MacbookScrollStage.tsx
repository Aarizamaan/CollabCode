import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface MacbookScrollStageProps {
  children: ReactNode;
  title?: string;
}

export function MacbookScrollStage({ children, title = 'PlaitCode Studio' }: MacbookScrollStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center'],
  });

  const rotateX = useTransform(scrollYProgress, [0, 0.7, 1], [-18, -4, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.85, 1], [0.92, 0.99, 1]);
  const translateY = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const baseOpacity = useTransform(scrollYProgress, [0.1, 0.75], [0.55, 1]);

  return (
    <div
      ref={containerRef}
      style={{ perspective: '1400px' }}
      className="relative max-w-4xl mx-auto pt-4"
    >
      {/* MacBook Lid / Display Bezel */}
      <motion.div
        style={{
          rotateX,
          scale,
          y: translateY,
          transformOrigin: 'bottom center',
        }}
        className="rounded-2xl sm:rounded-[26px] border border-white/[0.14] bg-[#16181F] p-2 sm:p-3 shadow-[0_36px_110px_-24px_rgba(0,0,0,0.72)]"
      >
        {/* Camera Notch & Bezel Strip */}
        <div className="flex items-center justify-center pb-2 relative">
          <div className="w-24 sm:w-28 h-3.5 rounded-b-lg bg-[#0A0B0E] border-x border-b border-white/[0.08] flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
            <span className="text-[9px] font-mono-code text-white/40 truncate">{title}</span>
          </div>
        </div>

        {/* Display Viewport */}
        <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#07080B]">
          {children}
        </div>
      </motion.div>

      {/* Precision Anodized Base / Hinge Lip */}
      <motion.div
        style={{ opacity: baseOpacity }}
        className="mx-auto w-[96%] h-4 sm:h-5 rounded-b-2xl bg-gradient-to-b from-[#2A2D37] via-[#1C1E26] to-[#111318] border-x border-b border-white/[0.1] relative shadow-xl"
      >
        <div className="mx-auto w-24 sm:w-32 h-1.5 rounded-b-md bg-[#0E1015] border-x border-b border-white/[0.08]" />
      </motion.div>
    </div>
  );
}
