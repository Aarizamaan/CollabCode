import { useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

export interface TooltipPerson {
  id: number;
  name: string;
  role: string;
  color: string;
  initials: string;
}

export function AnimatedTooltip({ items }: { items: TooltipPerson[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const x = useMotionValue(0);
  const rotate = useSpring(useTransform(x, [-80, 80], [-18, 18]), { stiffness: 120, damping: 14 });
  const translateX = useSpring(useTransform(x, [-80, 80], [-20, 20]), {
    stiffness: 120,
    damping: 14,
  });

  return (
    <div className="flex items-center">
      {items.map((item) => (
        <div
          key={item.id}
          className="relative -mr-2.5 group"
          onMouseEnter={() => setHoveredIndex(item.id)}
          onMouseLeave={() => setHoveredIndex(null)}
          onMouseMove={(e) => {
            const half = e.currentTarget.offsetWidth / 2;
            x.set(e.nativeEvent.offsetX - half);
          }}
        >
          <AnimatePresence>
            {hoveredIndex === item.id && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { type: 'spring', stiffness: 280, damping: 18 },
                }}
                exit={{ opacity: 0, y: 10, scale: 0.85 }}
                style={{ translateX, rotate }}
                className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center justify-center rounded-lg bg-[var(--pc-surface-1)] border border-[var(--pc-border-strong)] px-3 py-1.5 shadow-xl whitespace-nowrap"
              >
                <span className="text-xs font-semibold text-[var(--pc-text)]">{item.name}</span>
                <span className="text-[10px] font-mono-code text-[var(--pc-text-secondary)]">{item.role}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="relative h-9 w-9 rounded-full border-2 border-[var(--pc-bg)] flex items-center justify-center text-xs font-bold text-[#090A0D] transition-transform duration-200 group-hover:scale-110 group-hover:z-30 cursor-default shadow-md"
            style={{ backgroundColor: item.color }}
          >
            {item.initials}
          </div>
        </div>
      ))}
    </div>
  );
}
