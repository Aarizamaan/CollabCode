import { useState, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';

export function GlowingInputContainer({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const radius = 120;
  const [visible, setVisible] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const background = useMotionTemplate`radial-gradient(${visible ? `${radius}px` : '0px'} circle at ${mouseX}px ${mouseY}px, rgba(232, 162, 59, 0.55), transparent 80%)`;

  return (
    <motion.div
      onMouseMove={(e) => {
        const { left, top } = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - left);
        mouseY.set(e.clientY - top);
      }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      style={{ background }}
      className={`p-[1.5px] rounded-xl transition duration-300 ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function BottomGradient({ accent = 'amber' }: { accent?: 'amber' | 'emerald' }) {
  const via = accent === 'emerald' ? 'via-[#34D399]' : 'via-[#E8A23B]';
  return (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 -bottom-px block h-px w-full bg-gradient-to-r from-transparent ${via} to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100`}
      />
      <span
        aria-hidden="true"
        className={`absolute inset-x-10 -bottom-px mx-auto block h-2.5 w-1/2 bg-gradient-to-r from-transparent ${via} to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-80`}
      />
    </>
  );
}
