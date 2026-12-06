"use client";

import { useEffect, useRef } from "react";

type SeamVariant = "marble" | "craquelure";

type SeamTransitionProps = {
  variant?: SeamVariant;
  topColor?: string;
  bottomColor?: string;
  accentColor?: string;
  height?: string;
  smoothing?: number;
  className?: string;
};

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;

  uniform float u_progress;
  uniform float u_time;
  uniform int u_mode; // 1 = marble, 3 = craquelure
  uniform vec2 u_resolution;
  uniform vec3 u_topColor;
  uniform vec3 u_bottomColor;
  uniform vec3 u_accentColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 hash2(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  // Fine particles belonging to the incoming bottom section cutting across the seam.
  float sectionParticles(vec2 uv, float aspect, float front, float active) {
    vec2 grid = vec2(uv.x * aspect * 28.0, uv.y * 14.0);
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;

    vec2 rnd = hash2(cell);
    vec2 drift = vec2(
      sin(u_time * 0.7 + rnd.x * 6.2831) * 0.16,
      cos(u_time * 0.55 + rnd.y * 6.2831) * 0.16
    );

    float dist = length(local - drift);
    float radius = mix(0.035, 0.095, rnd.x);
    float dotMask = 1.0 - smoothstep(radius * 0.35, radius, dist);

    // Keep particles clustered right at the active cut boundary.
    float nearCut = exp(-pow((uv.y - front) / 0.14, 2.0));
    return dotMask * nearCut * active;
  }

  void main() {
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 uv = v_uv;
    float pEase = easeInOutCubic(clamp(u_progress, 0.0, 1.0));
    float active = sin(pEase * 3.14159265);

    float mask = 0.0;
    float rim = 0.0;

    if (u_mode == 1) {
      // Marble: smooth liquid cut with incoming section particles.
      vec2 p = vec2(uv.x * aspect * 2.1, uv.y * 1.9);
      vec2 q = vec2(fbm(p + u_time * 0.045), fbm(p + vec2(5.2, 1.3)));
      vec2 r = vec2(
        fbm(p + 3.0 * q + vec2(1.7, 9.2)),
        fbm(p + 3.0 * q + vec2(8.3, 2.8))
      );
      float swirl = fbm(p + 2.4 * r);

      float front = mix(-0.15, 1.15, pEase) + (swirl - 0.5) * 0.42;
      // Clean cut edge (0 = top section, 1 = bottom section).
      mask = smoothstep(front - 0.025, front + 0.025, uv.y);
      rim = smoothstep(0.045, 0.0, abs(uv.y - front)) * active * 0.35;

      float particles = sectionParticles(uv, aspect, front, active);
      mask = clamp(mask + particles * 0.85, 0.0, 1.0);
      rim = max(rim, particles * 0.28);
    } else {
      // Craquelure: crisp fracture cut with section-matched shards/dots.
      vec2 p = vec2(uv.x * aspect * 5.2, uv.y * 4.6);
      vec2 n = floor(p);
      vec2 f = fract(p);

      float d1 = 8.0;
      float d2 = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = hash2(n + g);
          vec2 pt = g + (0.5 + 0.32 * sin(u_time * 0.25 + 6.2831 * o)) - f;
          float d = dot(pt, pt);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }

      float edgeDist = sqrt(d2) - sqrt(d1);
      float cellOffset = (hash(n) - 0.5) * 0.24;
      float front = mix(-0.15, 1.15, pEase) + cellOffset;

      // Sharp clean cut along the fractured boundary.
      mask = smoothstep(front - 0.018, front + 0.018, uv.y);

      float crackLine = smoothstep(0.055, 0.0, edgeDist);
      float cutBand = smoothstep(0.18, 0.0, abs(uv.y - front));
      rim = crackLine * cutBand * active * 0.62;

      float particles = sectionParticles(uv, aspect, front, active);
      mask = clamp(mask + particles * 0.9, 0.0, 1.0);
      rim = max(rim, particles * 0.35);
    }

    // Blend cleanly into the incoming section surface (u_bottomColor).
    vec3 color = mix(u_topColor, u_bottomColor, mask);
    color = mix(color, u_accentColor, clamp(rim, 0.0, 1.0));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const MODE_MAP: Record<SeamVariant, number> = {
  marble: 1,
  craquelure: 3,
};

function hexToVec3(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ];
}

export function SeamTransition({
  variant = "marble",
  topColor = "#111216",
  bottomColor = "#0C0D10",
  accentColor = "#E5484D",
  height = "170px",
  smoothing = 0.08,
  className = "",
}: SeamTransitionProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) return;

    let rafId = 0;
    let isVisible = true;
    const startTime = performance.now();

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uProgress = gl.getUniformLocation(program, "u_progress");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMode = gl.getUniformLocation(program, "u_mode");
    const uResolution = gl.getUniformLocation(program, "u_resolution");

    gl.uniform1i(uMode, MODE_MAP[variant] ?? 1);
    gl.uniform3fv(gl.getUniformLocation(program, "u_topColor"), hexToVec3(topColor));
    gl.uniform3fv(gl.getUniformLocation(program, "u_bottomColor"), hexToVec3(bottomColor));
    gl.uniform3fv(gl.getUniformLocation(program, "u_accentColor"), hexToVec3(accentColor));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = wrap.clientWidth || window.innerWidth;
      const heightPx = wrap.clientHeight || 170;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(heightPx * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener("resize", resize);

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { rootMargin: "220px" },
    );
    observer.observe(wrap);

    let currentProgress = 0;

    const draw = (progress: number, timeSec: number) => {
      gl.uniform1f(uProgress, progress);
      gl.uniform1f(uTime, timeSec);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    // Static frame for reduced motion (and first paint): show a settled cut.
    draw(reduced ? 0.5 : 0, 0);

    if (reduced) {
      const onScroll = () => {
        const rect = wrap.getBoundingClientRect();
        const viewH = window.innerHeight || 1;
        const raw = 1 - (rect.top - viewH * 0.12) / (viewH * 0.78);
        draw(Math.min(Math.max(raw, 0), 1), 0);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("scroll", onScroll);
        observer.disconnect();
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
    }

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible) return;

      const rect = wrap.getBoundingClientRect();
      const viewH = window.innerHeight || 1;
      const raw = 1 - (rect.top - viewH * 0.12) / (viewH * 0.78);
      const target = Math.min(Math.max(raw, 0), 1);

      currentProgress += (target - currentProgress) * smoothing;
      draw(currentProgress, (now - startTime) * 0.001);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [variant, topColor, bottomColor, accentColor, smoothing]);

  return (
    <div
      ref={wrapRef}
      style={{ height }}
      className={`relative w-full overflow-hidden pointer-events-none select-none -my-px ${className}`.trim()}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export default SeamTransition;
