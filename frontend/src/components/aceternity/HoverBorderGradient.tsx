import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface HoverBorderGradientProps {
  children: ReactNode;
  className?: string;
  containerClassName?: string;
  onClick?: () => void;
}

export function HoverBorderGradient({
  children,
  className = '',
  containerClassName = '',
  onClick,
}: HoverBorderGradientProps) {
  return (
    <div
      onClick={onClick}
      className={`group relative inline-flex rounded-full p-[1.5px] overflow-hidden ${containerClassName}`}
    >
      <motion.span
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_0deg,var(--pc-amber)_60deg,transparent_120deg,var(--pc-sage)_220deg,transparent_300deg)] opacity-75 group-hover:opacity-100 transition-opacity"
      />
      <span
        className={`relative z-10 inline-flex items-center gap-2 rounded-full bg-[var(--pc-surface-1)] px-4 py-1.5 text-xs font-medium text-[var(--pc-text)] ${className}`}
      >
        {children}
      </span>
    </div>
  );
}
