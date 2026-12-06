"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { Orbitron } from "next/font/google";

const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["800"],
  display: "swap",
  variable: "--font-orbitron",
});

type Category = "All" | "Frontend" | "Backend" | "AI" | "Data" | "DevOps" | "3D";

interface ToolItem {
  name: string;
  category: Exclude<Category, "All">;
}

const TOOLS: ToolItem[] = [
  { name: "Python", category: "Backend" },
  { name: "FastAPI", category: "Backend" },
  { name: "Flask", category: "Backend" },
  { name: "React", category: "Frontend" },
  { name: "Next.js", category: "Frontend" },
  { name: "TypeScript", category: "Frontend" },
  { name: "Node.js", category: "Backend" },
  { name: "LangGraph", category: "AI" },
  { name: "LangChain", category: "AI" },
  { name: "Pinecone", category: "AI" },
  { name: "n8n", category: "AI" },
  { name: "AI", category: "AI" },
  { name: "GenAI", category: "AI" },
  { name: "ML", category: "AI" },
  { name: "LLM", category: "AI" },
  { name: "Data Analysis", category: "Data" },
  { name: "Google Sheets", category: "Data" },
  { name: "MySQL", category: "Data" },
  { name: "SQLite", category: "Data" },
  { name: "Docker", category: "DevOps" },
  { name: "AWS", category: "DevOps" },
  { name: "Git / GitHub", category: "DevOps" },
  { name: "GSAP", category: "3D" },
  { name: "Three.js / GLSL", category: "3D" },
];

const CATEGORIES: Category[] = ["All", "Frontend", "Backend", "AI", "Data", "DevOps", "3D"];
const PARTICLE_COUNT = 3800;
const HOLD_DURATION = 2.8;

export default function TechStackParticles() {
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const [currentIndex, setCurrentIndex] = useState<number>(3); // Starts on React
  const [inView, setInView] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<gsap.core.Tween | null>(null);
  const inViewRef = useRef(true);
  const loopControlRef = useRef<{ start: () => void; stop: () => void } | null>(
    null,
  );

  // Physics & Three.js state refs so animation loop runs at 60fps without React re-renders
  const targetsRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const velocitiesRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const visibleBoundsRef = useRef<{ w: number; h: number }>({ w: 15, h: 8.4 });
  const pointerRef = useRef<{ x: number; y: number }>({ x: 999, y: 999 });

  const filteredTools = React.useMemo(
    () => (activeCategory === "All" ? TOOLS : TOOLS.filter((t) => t.category === activeCategory)),
    [activeCategory]
  );

  // Sample 2D canvas text into 3D particle target coordinates
  const sampleTextTargets = useCallback((text: string, burst: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 300;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, 1000, 300);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const orbitronFamily = orbitron.style.fontFamily;
    let fontSize = 210;
    ctx.font = `800 ${fontSize}px ${orbitronFamily}, 'Segoe UI', sans-serif`;
    let measuredWidth = ctx.measureText(text).width;

    if (measuredWidth > 940) {
      fontSize = (fontSize * 940) / measuredWidth;
      ctx.font = `800 ${fontSize}px ${orbitronFamily}, 'Segoe UI', sans-serif`;
      measuredWidth = 940;
    }

    ctx.fillText(text, 500, 150);

    const imgData = ctx.getImageData(0, 0, 1000, 300).data;
    const points: number[] = [];

    for (let y = 0; y < 300; y += 3) {
      for (let x = 0; x < 1000; x += 3) {
        if (imgData[(y * 1000 + x) * 4 + 3] > 128) {
          points.push(x - 500, -(y - 150));
        }
      }
    }

    const totalPoints = points.length / 2;
    if (totalPoints === 0) return;

    const unit = Math.min(
      0.014,
      (visibleBoundsRef.current.w * 0.88) / Math.max(measuredWidth, 300),
      (visibleBoundsRef.current.h * 0.72) / fontSize
    );
    const order = Array.from({ length: totalPoints }, (_, idx) => idx);

    // Fisher-Yates shuffle for organic particle dispersion
    for (let s = totalPoints - 1; s > 0; s--) {
      const j = Math.floor(Math.random() * (s + 1));
      [order[s], order[j]] = [order[j], order[s]];
    }

    const tgt = targetsRef.current;
    const vel = velocitiesRef.current;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const q = order[i % totalPoints];
      tgt[i * 3] = points[q * 2] * unit + (Math.random() - 0.5) * 0.02;
      tgt[i * 3 + 1] = points[q * 2 + 1] * unit + (Math.random() - 0.5) * 0.02;
      tgt[i * 3 + 2] = (Math.random() - 0.5) * 0.3;

      if (burst) {
        vel[i * 3] += (Math.random() - 0.5) * 0.5;
        vel[i * 3 + 1] += (Math.random() - 0.5) * 0.5;
        vel[i * 3 + 2] += (Math.random() - 0.5) * 0.6;
      }
    }
  }, []);

  // Pause rendering and tool cycling whenever the visualiser is off-screen or
  // the tab is hidden so the 3,800-particle loop never runs globally.
  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const holds = new Set<"offscreen" | "hidden">();

    const sync = () => {
      const next = holds.size === 0;
      inViewRef.current = next;
      setInView((previous) => (previous === next ? previous : next));
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) holds.delete("offscreen");
        else holds.add("offscreen");
        sync();
      },
      { rootMargin: "160px 0px" },
    );

    observer.observe(container);

    const onVisibility = () => {
      if (document.hidden) holds.add("hidden");
      else holds.delete("hidden");
      sync();
    };

    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Initialize Three.js WebGL scene
  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = 9;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 3 + Math.random() * 4;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 0.5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pointsMesh = new THREE.Points(geometry, material);
    scene.add(pointsMesh);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;

      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const visW = visH * camera.aspect;
      visibleBoundsRef.current = { w: visW, h: visH };
    };

    handleResize();
    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    let animationFrameId = 0;
    let running = false;

    const animate = () => {
      const tgt = targetsRef.current;
      const vel = velocitiesRef.current;
      const { x: mx, y: my } = pointerRef.current;
      const RAD = 1.3;
      const RAD2 = RAD * RAD;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const o = i * 3;
        const x = positions[o];
        const y = positions[o + 1];
        const z = positions[o + 2];

        let vx = vel[o] + (tgt[o] - x) * 0.03;
        let vy = vel[o + 1] + (tgt[o + 1] - y) * 0.03;
        let vz = vel[o + 2] + (tgt[o + 2] - z) * 0.03;

        // Cursor repulsion force
        const dx = x - mx;
        const dy = y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < RAD2) {
          const d = Math.sqrt(d2) + 0.001;
          const force = (1 - d / RAD) * 0.22;
          vx += (dx / d) * force;
          vy += (dy / d) * force;
          vz += (Math.random() - 0.5) * force;
        }

        vx *= 0.88;
        vy *= 0.88;
        vz *= 0.88;

        positions[o] = x + vx;
        positions[o + 1] = y + vy;
        positions[o + 2] = z + vz;

        vel[o] = vx;
        vel[o + 1] = vy;
        vel[o + 2] = vz;

        // Velocity-reactive crimson -> white-hot shift
        const speed = Math.min((Math.abs(vx) + Math.abs(vy)) * 5, 1);
        colors[o] = 0.85 + 0.15 * speed;
        colors[o + 1] = 0.12 + 0.8 * speed;
        colors[o + 2] = 0.22 + 0.7 * speed;
      }

      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      pointsMesh.rotation.y = Math.sin(performance.now() / 4000) * 0.12;

      renderer.render(scene, camera);

      if (running) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(animate);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(animationFrameId);
    };

    loopControlRef.current = { start, stop };
    if (inViewRef.current) start();

    return () => {
      stop();
      loopControlRef.current = null;
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (inView) loopControlRef.current?.start();
    else loopControlRef.current?.stop();
  }, [inView]);

  // Handle tool cycling & GSAP progress bar
  useEffect(() => {
    if (!inView) return;

    const activeTool = filteredTools[currentIndex] || filteredTools[0];
    if (!activeTool) return;

    const triggerWord = () => sampleTextTargets(activeTool.name, true);
    const progress = progressRef.current;

    if (document.fonts && document.fonts.load) {
      Promise.race([
        document.fonts.load(`800 210px ${orbitron.style.fontFamily}`),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]).then(triggerWord);
    } else {
      triggerWord();
    }

    if (progress) {
      gsap.killTweensOf(progress);
      gsap.fromTo(
        progress,
        { scaleX: 0 },
        { scaleX: 1, duration: HOLD_DURATION, ease: "none" }
      );
    }

    if (timerRef.current) timerRef.current.kill();
    timerRef.current = gsap.delayedCall(HOLD_DURATION, () => {
      setCurrentIndex((prev) => (prev + 1) % filteredTools.length);
    });

    return () => {
      if (timerRef.current) timerRef.current.kill();
      if (progress) gsap.killTweensOf(progress);
    };
  }, [currentIndex, filteredTools, sampleTextTargets, inView]);

  const handleCategoryChange = (cat: Category) => {
    setActiveCategory(cat);
    setCurrentIndex(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * visibleBoundsRef.current.w,
      y: -((e.clientY - rect.top) / rect.height - 0.5) * visibleBoundsRef.current.h,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 999, y: 999 };
  };

  const currentTool = filteredTools[currentIndex] || filteredTools[0];

  return (
    <div
      className={`mx-auto mt-10 max-w-[1200px] overflow-hidden border border-[#2a1218] bg-[#0b0b10] bg-[radial-gradient(120%_80%_at_70%_0%,rgba(155,17,30,0.2),transparent_60%)] p-6 md:p-10 text-[#e8e8ee] ${orbitron.variable}`}
      style={{ fontFamily: "var(--mono), ui-monospace, SFMono-Regular, Menlo, monospace" }}
    >
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2a1218] pb-5">
        <div>
          <span className="text-xs tracking-[0.25em] text-[#ff2d4d]">
            TOOLING <span className="mx-1.5 not-italic">{"//"}</span> CURRENT
          </span>
          <h2 className={`${orbitron.className} mt-2 text-2xl font-extrabold uppercase text-white sm:text-4xl`}>
            Technologies I reach for
          </h2>
        </div>
        <span className="text-[11px] tracking-[0.2em] text-[#7a7a86]">
          {TOOLS.length} / TOOLS
        </span>
      </header>

      {/* Category Filter Buttons */}
      <div className="mt-6 mb-2 flex flex-wrap gap-2.5" role="group" aria-label="Filter tools by category">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`group relative isolate overflow-hidden border px-4 py-2 text-xs uppercase tracking-[0.12em] transition-colors duration-300 ${
                isActive
                  ? "border-[#c81e3a] text-white"
                  : "border-[#2a1218] text-[#b4b4bd] hover:border-[#c81e3a] hover:text-white"
              }`}
            >
              <span
                className={`absolute inset-0 -z-10 bg-gradient-to-br from-[#5e0a14] to-[#c81e3a] transition-transform duration-[400ms] ease-out ${
                  isActive ? "translate-x-0" : "-translate-x-[101%] group-hover:translate-x-0"
                }`}
              />
              {cat}
            </button>
          );
        })}
      </div>

      {/* Interactive Three.js Particle Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative h-[240px] md:h-[320px] w-full cursor-crosshair"
      />

      {/* Counter & GSAP Progress Track */}
      <div className="flex items-center gap-4 text-[11px] tracking-[0.2em] text-[#7a7a86]">
        <span>
          <b className="font-medium text-white">
            {String(currentIndex + 1).padStart(2, "0")} / {String(filteredTools.length).padStart(2, "0")}
          </b>
          {"  "}
          {currentTool.category.toUpperCase()} / {currentTool.name.toUpperCase()}
        </span>
        <div className="relative h-[2px] flex-1 overflow-hidden bg-[#1d1319]">
          <div
            ref={progressRef}
            className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-[#9b111e] to-[#ff2d4d]"
          />
        </div>
      </div>

      <p className="mt-3.5 text-[11px] tracking-[0.2em] text-[#7a7a86]">
        MOVE THE CURSOR THROUGH THE WORD
      </p>

      {/* Footer */}
      <footer className="mt-6 flex flex-wrap justify-between gap-3 text-[11px] tracking-[0.2em] text-[#7a7a86]">
        <span>ALWAYS EXPANDING</span>
        <span>PYTHON / TYPESCRIPT / GLSL</span>
      </footer>
    </div>
  );
}