import { motion } from 'framer-motion';

const BEAM_PATHS = [
  'M-380 -189C-380 -189 -312 216 152 343C616 470 684 875 684 875',
  'M-340 -221C-340 -221 -272 184 192 311C656 438 724 843 724 843',
  'M-260 -285C-260 -285 -192 120 272 247C736 374 804 779 804 779',
  'M-180 -349C-180 -349 -112 56 352 183C816 310 884 715 884 715',
  'M-100 -413C-100 -413 -32 -8 432 119C896 246 964 651 964 651',
  'M-20 -477C-20 -477 48 -72 512 55C976 182 1044 587 1044 587',
  'M60 -541C60 -541 128 -136 592 -9C1056 118 1124 523 1124 523',
  'M140 -605C140 -605 208 -200 672 -73C1136 54 1204 459 1204 459',
];

export function BackgroundBeams({ className = '' }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 1100 680"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {BEAM_PATHS.map((d, index) => (
          <path
            key={`static-${index}`}
            d={d}
            stroke="rgba(255,255,255,0.045)"
            strokeWidth="1"
          />
        ))}
        {BEAM_PATHS.map((d, index) => (
          <motion.path
            key={`pulse-${index}`}
            d={d}
            stroke={`url(#pc-beam-grad-${index % 2})`}
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ pathLength: 0.14, pathOffset: 0 }}
            animate={{ pathOffset: [0, 1] }}
            transition={{
              duration: 7 + (index % 4) * 2.2,
              repeat: Infinity,
              ease: 'linear',
              delay: index * 0.7,
            }}
          />
        ))}
        <defs>
          <linearGradient id="pc-beam-grad-0" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E8A23B" stopOpacity="0" />
            <stop offset="50%" stopColor="#E8A23B" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F4F1EA" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pc-beam-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#E8A23B" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
