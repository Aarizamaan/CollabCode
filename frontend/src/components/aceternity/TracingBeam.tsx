import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

export function TracingBeam({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [svgHeight, setSvgHeight] = useState(600);

  useEffect(() => {
    if (!contentRef.current) return;
    const updateHeight = () => {
      if (contentRef.current) {
        setSvgHeight(contentRef.current.offsetHeight);
      }
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 65%'],
  });

  const y1 = useSpring(useTransform(scrollYProgress, [0, 0.85], [40, Math.max(80, svgHeight - 80)]), {
    stiffness: 320,
    damping: 42,
  });
  const y2 = useSpring(useTransform(scrollYProgress, [0, 1], [10, Math.max(40, svgHeight - 180)]), {
    stiffness: 320,
    damping: 42,
  });

  return (
    <div ref={containerRef} className={`relative mx-auto w-full ${className}`}>
      <div className="hidden md:block absolute left-2 top-3 bottom-3 w-8 pointer-events-none">
        <div className="ml-[13px] h-3.5 w-3.5 rounded-full border border-[#E8A23B]/60 bg-[#090A0D] flex items-center justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E8A23B]" />
        </div>
        <svg
          viewBox={`0 0 20 ${svgHeight}`}
          width="20"
          height={svgHeight}
          className="ml-2 block"
          aria-hidden="true"
        >
          <path
            d={`M 10 0 V ${svgHeight}`}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.5"
          />
          <motion.path
            d={`M 10 0 V ${svgHeight}`}
            fill="none"
            stroke="url(#pc-tracing-gradient)"
            strokeWidth="2.2"
          />
          <defs>
            <motion.linearGradient
              id="pc-tracing-gradient"
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={y1}
              y2={y2}
            >
              <stop stopColor="#E8A23B" stopOpacity="0" />
              <stop offset="0.35" stopColor="#E8A23B" />
              <stop offset="0.7" stopColor="#34D399" />
              <stop offset="1" stopColor="#34D399" stopOpacity="0" />
            </motion.linearGradient>
          </defs>
        </svg>
      </div>

      <div ref={contentRef} className="md:pl-14">
        {children}
      </div>
    </div>
  );
}
