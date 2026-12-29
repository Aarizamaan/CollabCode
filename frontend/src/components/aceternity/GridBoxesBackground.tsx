import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';

const PALETTE = [
  'rgba(232, 162, 59, 0.22)',
  'rgba(52, 211, 153, 0.20)',
  'rgba(96, 165, 250, 0.20)',
  'rgba(245, 158, 11, 0.18)',
];

function GridBoxesInner({ className = '' }: { className?: string }) {
  const rows = useMemo(() => new Array(16).fill(0), []);
  const cols = useMemo(() => new Array(22).fill(0), []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,white_35%,transparent_85%)] ${className}`}
    >
      <div
        style={{
          transform: 'translate(-25%, -20%) skewX(-36deg) skewY(12deg) scale(0.9)',
        }}
        className="flex flex-col opacity-70"
      >
        {rows.map((_, r) => (
          <div key={`r-${r}`} className="flex">
            {cols.map((__, c) => {
              const color = PALETTE[(r * 7 + c * 3) % PALETTE.length];
              return (
                <motion.div
                  key={`c-${r}-${c}`}
                  whileHover={{
                    backgroundColor: color,
                    transition: { duration: 0 },
                  }}
                  className="pointer-events-auto h-12 w-16 border-r border-t border-[var(--pc-border)] transition-colors duration-700"
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export const GridBoxesBackground = memo(GridBoxesInner);
