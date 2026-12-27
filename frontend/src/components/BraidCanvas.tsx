import { useEffect, useRef } from 'react';

interface BraidCanvasProps {
  className?: string;
  active?: boolean;
}

export function BraidCanvas({ className = '', active = false }: BraidCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.6, y: 0.45, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const strands = [
      { color: 'rgba(232, 162, 59, 0.34)', amp: 32, freq: 0.0042, phase: 0.0, offset: -14, width: 1.5 },
      { color: 'rgba(242, 239, 233, 0.18)', amp: 26, freq: 0.0036, phase: 2.1, offset: 0, width: 1.2 },
      { color: 'rgba(52, 211, 153, 0.28)', amp: 36, freq: 0.0048, phase: 4.1, offset: 16, width: 1.4 },
      { color: 'rgba(79, 139, 255, 0.22)', amp: 22, freq: 0.0031, phase: 5.4, offset: -28, width: 1.1 },
    ];

    const renderFrame = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      ctx.clearRect(0, 0, w, h);
      if (!prefersReduced) t += active ? 0.028 : 0.012;

      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;

      for (const strand of strands) {
        ctx.beginPath();
        ctx.strokeStyle = strand.color;
        ctx.lineWidth = strand.width;
        for (let x = 0; x <= w; x += 10) {
          const proximity = pointerRef.current.active ? Math.max(0, 1 - Math.abs(x - px) / 260) : 0;
          const pull = proximity * (py - h * 0.5) * 0.22;
          const envelope = Math.sin((x / w) * Math.PI);
          const y =
            h * 0.5 +
            strand.offset +
            Math.sin(x * strand.freq + t + strand.phase) * strand.amp * (0.45 + 0.55 * envelope) +
            pull;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
          active: true,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current.active = false;
      }}
      className={className}
    />
  );
}
