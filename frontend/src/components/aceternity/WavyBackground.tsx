import { useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/themeContextDef';

export function WavyBackground({
  className = '',
  waveOpacity = 0.42,
}: {
  className?: string;
  waveOpacity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let nt = 0;

    const colors =
      theme === 'light'
        ? ['#C97A10', '#059669', '#2563EB', '#D97706']
        : ['#E8A23B', '#34D399', '#60A5FA', '#F59E0B'];

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : 600;
      canvas.width = w;
      canvas.height = h;
      ctx.filter = 'blur(38px)';
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) return;

      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = waveOpacity;
      if (!prefersReduced) nt += 0.0045;

      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.lineWidth = 42;
        ctx.strokeStyle = colors[i % colors.length];
        for (let x = 0; x <= w; x += 24) {
          const y =
            Math.sin(x / 320 + nt + i * 1.15) * 90 +
            Math.cos(x / 520 - nt * 0.7) * 55 +
            h * (0.3 + i * 0.14);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.closePath();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, waveOpacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
