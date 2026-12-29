import { useId, useState, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';

interface LiquidGlassProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function LiquidGlass({
  children,
  className = '',
  interactive = true,
}: LiquidGlassProps) {
  const filterId = useId().replace(/:/g, '');
  const [hovered, setHovered] = useState(false);
  const mouseX = useMotionValue(50);
  const mouseY = useMotionValue(50);

  const sheen = useMotionTemplate`radial-gradient(180px circle at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.28), rgba(232,162,59,0.12) 45%, transparent 75%)`;

  return (
    <div
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={(e) => {
        if (!interactive) return;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(((e.clientX - rect.left) / rect.width) * 100);
        mouseY.set(((e.clientY - rect.top) / rect.height) * 100);
      }}
      className={`relative overflow-hidden backdrop-blur-xl ${className}`}
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 55%, rgba(232,162,59,0.08) 100%)',
        boxShadow:
          'inset 0 1px 1px rgba(255,255,255,0.38), inset 0 -1px 1px rgba(255,255,255,0.08), inset 1px 0 6px rgba(96,165,250,0.12), inset -1px 0 6px rgba(232,162,59,0.14), 0 18px 45px -16px rgba(0,0,0,0.45)',
      }}
    >
      {/* Subtle SVG Refraction Lens Layer */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id={filterId}>
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" />
          </filter>
        </defs>
      </svg>

      {/* Curved Chromatic Specular Highlight */}
      <motion.div
        aria-hidden="true"
        style={{ background: sheen, opacity: hovered ? 1 : 0.45 }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />

      {/* Curved Top Glass Rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent"
      />

      <div className="relative z-10">{children}</div>
    </div>
  );
}
