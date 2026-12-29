import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../../contexts/themeContextDef';

interface DotMatrixShaderProps {
  colors?: Array<[number, number, number]>;
  lightColors?: Array<[number, number, number]>;
  dotSize?: number;
  totalSize?: number;
  speed?: number;
  maxOpacity?: number;
  centerFade?: boolean;
  mouseReactive?: boolean;
  className?: string;
}

const DEFAULT_DARK_COLORS: Array<[number, number, number]> = [
  [232, 162, 59],
  [244, 241, 234],
  [52, 211, 153],
];

const DEFAULT_LIGHT_COLORS: Array<[number, number, number]> = [
  [201, 122, 16],
  [18, 19, 24],
  [5, 150, 105],
];

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_total_size;
uniform float u_dot_size;
uniform float u_max_opacity;
uniform float u_center_fade;
uniform vec2 u_mouse;
uniform float u_mouse_active;
uniform vec3 u_color_0;
uniform vec3 u_color_1;
uniform vec3 u_color_2;

float random2d(vec2 co) {
  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 st = gl_FragCoord.xy;
  st.y = u_resolution.y - st.y;

  vec2 gridIndex = floor(st / u_total_size);
  vec2 cellUv = fract(st / u_total_size) * u_total_size;

  float dotMask = step(cellUv.x, u_dot_size) * step(cellUv.y, u_dot_size);
  if (dotMask < 0.5) {
    discard;
  }

  float seed = random2d(gridIndex);
  float shimmer = 0.35 + 0.65 * sin(u_time * (1.2 + seed * 1.6) + seed * 6.2831);
  float waveDist = length((gridIndex * u_total_size - u_resolution * 0.5) / min(u_resolution.x, u_resolution.y));
  float ripple = 0.5 + 0.5 * sin(waveDist * 5.0 - u_time * 1.8);

  float mouseBoost = 0.0;
  if (u_mouse_active > 0.5) {
    float md = length(st - u_mouse);
    mouseBoost = smoothstep(220.0, 0.0, md) * 0.65;
  }

  vec3 dotColor = u_color_0;
  if (seed > 0.66) {
    dotColor = u_color_2;
  } else if (seed > 0.33) {
    dotColor = u_color_1;
  }

  float opacity = (0.14 + shimmer * 0.45 + ripple * 0.25 + mouseBoost) * u_max_opacity;

  if (u_center_fade > 0.5) {
    vec2 norm = (st - u_resolution * 0.5) / (u_resolution * 0.5);
    float radialFade = clamp(1.0 - dot(norm, norm) * 0.55, 0.0, 1.0);
    opacity *= radialFade;
  }

  gl_FragColor = vec4(dotColor, clamp(opacity, 0.0, 1.0));
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function DotMatrixShader({
  colors = DEFAULT_DARK_COLORS,
  lightColors = DEFAULT_LIGHT_COLORS,
  dotSize = 2.6,
  totalSize = 14,
  speed = 1.0,
  maxOpacity = 0.72,
  centerFade = true,
  mouseReactive = true,
  className = '',
}: DotMatrixShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, active: false });
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uTotal = gl.getUniformLocation(program, 'u_total_size');
    const uDot = gl.getUniformLocation(program, 'u_dot_size');
    const uOpacity = gl.getUniformLocation(program, 'u_max_opacity');
    const uCenterFade = gl.getUniformLocation(program, 'u_center_fade');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uMouseActive = gl.getUniformLocation(program, 'u_mouse_active');
    const uC0 = gl.getUniformLocation(program, 'u_color_0');
    const uC1 = gl.getUniformLocation(program, 'u_color_1');
    const uC2 = gl.getUniformLocation(program, 'u_color_2');

    const activePalette = theme === 'light' ? lightColors : colors;
    const c0 = activePalette[0] ?? DEFAULT_DARK_COLORS[0];
    const c1 = activePalette[1] ?? c0;
    const c2 = activePalette[2] ?? c1;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const elapsed = prefersReduced ? 1.2 : ((now - start) / 1000) * speed;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uTotal, totalSize * dpr);
      gl.uniform1f(uDot, dotSize * dpr);
      gl.uniform1f(uOpacity, theme === 'light' ? maxOpacity * 0.72 : maxOpacity);
      gl.uniform1f(uCenterFade, centerFade ? 1.0 : 0.0);
      gl.uniform2f(uMouse, mouseRef.current.x * dpr, mouseRef.current.y * dpr);
      gl.uniform1f(uMouseActive, mouseReactive && mouseRef.current.active ? 1.0 : 0.0);
      gl.uniform3f(uC0, c0[0] / 255, c0[1] / 255, c0[2] / 255);
      gl.uniform3f(uC1, c1[0] / 255, c1[1] / 255, c1[2] / 255);
      gl.uniform3f(uC2, c2[0] / 255, c2[1] / 255, c2[2] / 255);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, [colors, lightColors, theme, dotSize, totalSize, speed, maxOpacity, centerFade, mouseReactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onMouseMove={(e) => {
        if (!mouseReactive) return;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onMouseLeave={() => {
        mouseRef.current.active = false;
      }}
      className={className}
    />
  );
}

interface CanvasRevealCardProps {
  children: React.ReactNode;
  shaderColors?: Array<[number, number, number]>;
  className?: string;
}

export function CanvasRevealCard({
  children,
  shaderColors = [
    [232, 162, 59],
    [52, 211, 153],
    [244, 241, 234],
  ],
  className = '',
}: CanvasRevealCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`group/canvas relative overflow-hidden rounded-2xl pc-panel transition-colors duration-300 hover:border-[var(--pc-border-strong)] ${className}`}
    >
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 pointer-events-none"
          >
            <DotMatrixShader
              colors={shaderColors}
              dotSize={2.4}
              totalSize={12}
              speed={1.3}
              maxOpacity={0.5}
              centerFade={false}
              mouseReactive={false}
              className="w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--pc-surface-1)] via-[var(--pc-surface-1)]/75 to-transparent" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
