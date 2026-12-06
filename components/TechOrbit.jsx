"use client";
// TechOrbit.jsx — futuristic 3D tech stack for Next.js + Three.js + GSAP

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";

const TOOLS = [
  { n: "Python", c: "Backend" }, { n: "FastAPI", c: "Backend" },
  { n: "Flask", c: "Backend" }, { n: "React", c: "Frontend" },
  { n: "Next.js", c: "Frontend" }, { n: "TypeScript", c: "Frontend" },
  { n: "Node.js", c: "Backend" }, { n: "LangGraph", c: "AI" },
  { n: "LangChain", c: "AI" }, { n: "Pinecone", c: "AI" },
  { n: "n8n", c: "AI" }, { n: "AI", c: "AI" },
  { n: "GenAI", c: "AI" }, { n: "ML", c: "AI" },
  { n: "LLM", c: "AI" }, { n: "Data Analysis", c: "Data" },
  { n: "Google Sheets", c: "Data" }, { n: "MySQL", c: "Data" },
  { n: "SQLite", c: "Data" }, { n: "Docker", c: "DevOps" },
  { n: "AWS", c: "DevOps" }, { n: "Git / GitHub", c: "DevOps" },
  { n: "GSAP", c: "3D" }, { n: "Three.js / GLSL", c: "3D" },
];

const CATS = ["All", "Frontend", "Backend", "AI", "Data", "DevOps", "3D"];
const COL = { on: "#e11d48", off: "#3a1a22", hover: "#f3f4f6" };

export default function TechOrbit() {
  const rootRef = useRef(null);
  const mountRef = useRef(null);
  const nodesRef = useRef([]);
  const ready = useRef(false);
  const [cat, setCat] = useState("All");
  const [hover, setHover] = useState(null);

  /* ---------- THREE SCENE ---------- */
  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let raf = 0;
    let ro;
    let ctx;
    let renderer;
    let onMove;
    const mount = mountRef.current;
    if (!mount) return;

    (async () => {
      const mod = await import("gsap/ScrollTrigger");
      const ScrollTrigger = mod.ScrollTrigger || mod.default;
      if (cancelled || !mountRef.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.z = 7;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      mount.appendChild(renderer.domElement);

      const group = new THREE.Group();
      scene.add(group);

      // core wireframe
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.1, 1),
        new THREE.MeshBasicMaterial({ color: "#9b111e", wireframe: true, transparent: true, opacity: 0.5 })
      );
      group.add(core);

      // outer ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.1, 0.006, 8, 160),
        new THREE.MeshBasicMaterial({ color: "#e11d48", transparent: true, opacity: 0.35 })
      );
      ring.rotation.x = Math.PI / 2.3;
      group.add(ring);

      // nodes on a Fibonacci sphere
      const R = 2.3;
      const targets = TOOLS.map((_, i) => {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / TOOLS.length);
        const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
        return new THREE.Vector3(
          R * Math.cos(theta) * Math.sin(phi),
          R * Math.sin(theta) * Math.sin(phi),
          R * Math.cos(phi)
        );
      });

      const nodes = TOOLS.map(() => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 16, 16),
          new THREE.MeshBasicMaterial({ color: COL.on })
        );
        m.scale.setScalar(0);
        group.add(m);
        return m;
      });
      nodesRef.current = nodes;

      // connecting lines (pairs closer than threshold)
      const pairs = [];
      for (let i = 0; i < targets.length; i++)
        for (let j = i + 1; j < targets.length; j++)
          if (targets[i].distanceTo(targets[j]) < 1.9) pairs.push([i, j]);

      const linePos = new Float32Array(pairs.length * 6);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
      const lines = new THREE.LineSegments(
        lineGeo,
        new THREE.LineBasicMaterial({ color: "#e11d48", transparent: true, opacity: 0.18 })
      );
      group.add(lines);

      // drifting particles
      const pCount = 220;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        const r = 3.5 + Math.random() * 3;
        const a = Math.random() * Math.PI * 2;
        const b = Math.acos(2 * Math.random() - 1);
        pPos.set([r * Math.sin(b) * Math.cos(a), r * Math.sin(b) * Math.sin(a), r * Math.cos(b)], i * 3);
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const particles = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: "#ff5a73", size: 0.02, transparent: true, opacity: 0.6 })
      );
      scene.add(particles);

      // sizing
      const resize = () => {
        const w = mount.clientWidth, h = mount.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      ro = new ResizeObserver(resize);
      ro.observe(mount);

      // mouse parallax
      const mouse = { x: 0, y: 0 };
      onMove = (e) => {
        const r = mount.getBoundingClientRect();
        mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        mouse.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove);

      // render loop
      const tick = () => {
        group.rotation.y += 0.0025;
        core.rotation.y -= 0.004;
        core.rotation.x += 0.002;
        particles.rotation.y -= 0.0007;
        group.rotation.x += (mouse.y * 0.25 - group.rotation.x) * 0.04;
        camera.position.x += (mouse.x * 0.6 - camera.position.x) * 0.04;
        camera.lookAt(0, 0, 0);

        pairs.forEach(([a, b], i) => {
          linePos.set(
            [nodes[a].position.x, nodes[a].position.y, nodes[a].position.z,
             nodes[b].position.x, nodes[b].position.y, nodes[b].position.z],
            i * 6
          );
        });
        lineGeo.attributes.position.needsUpdate = true;

        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();

      // scroll-triggered intro: nodes fly out from the core
      ctx = gsap.context(() => {
        gsap.from(".to-reveal", {
          y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: "power3.out",
          scrollTrigger: { trigger: rootRef.current, start: "top 75%", once: true },
        });
        gsap.from(".to-item", {
          x: 30, opacity: 0, duration: 0.7, stagger: 0.03, ease: "power2.out",
          scrollTrigger: { trigger: rootRef.current, start: "top 70%", once: true },
        });
        ScrollTrigger.create({
          trigger: rootRef.current,
          start: "top 70%",
          once: true,
          onEnter: () => {
            nodes.forEach((n, i) => {
              gsap.to(n.position, {
                x: targets[i].x, y: targets[i].y, z: targets[i].z,
                duration: 1.8, delay: i * 0.05, ease: "expo.out",
              });
              gsap.to(n.scale, {
                x: 1, y: 1, z: 1, duration: 1, delay: i * 0.05, ease: "back.out(3)",
                onComplete: i === nodes.length - 1 ? () => (ready.current = true) : undefined,
              });
            });
          },
        });
      }, rootRef);
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (onMove) window.removeEventListener("pointermove", onMove);
      if (ro) ro.disconnect();
      if (ctx) ctx.revert();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
      }
      ready.current = false;
    };
  }, []);

  /* ---------- FILTER + HOVER STATE → 3D ---------- */
  useEffect(() => {
    if (!ready.current) return;
    nodesRef.current.forEach((node, i) => {
      const on = cat === "All" || TOOLS[i].c === cat;
      const hv = hover === i;
      const s = hv ? 2.4 : on ? 1 : 0.45;
      const color = new THREE.Color(hv ? COL.hover : on ? COL.on : COL.off);
      gsap.to(node.scale, { x: s, y: s, z: s, duration: 0.5, ease: "back.out(2)", overwrite: "auto" });
      gsap.to(node.material.color, { r: color.r, g: color.g, b: color.b, duration: 0.4, overwrite: "auto" });
    });
  }, [cat, hover]);

  return (
    <div ref={rootRef} className="to-root">
      <style>{css}</style>

      <header className="to-head to-reveal">
        <div>
          <span className="to-kicker">TOOLING <i>{"//"}</i> CURRENT</span>
          <h3 className="to-title">Technologies I reach for</h3>
        </div>
        <span className="to-count">{TOOLS.length} / TOOLS</span>
      </header>

      <div className="to-filters to-reveal">
        {CATS.map((c) => (
          <button key={c} className={c === cat ? "is-on" : ""} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="to-body">
        <div ref={mountRef} className="to-canvas to-reveal" />
        <ul className="to-list">
          {TOOLS.map((t, i) => {
            const on = cat === "All" || t.c === cat;
            return (
              <li
                key={t.n}
                className={`to-item ${on ? "" : "is-dim"} ${hover === i ? "is-hover" : ""}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <em>{String(i + 1).padStart(2, "0")}</em>
                <span>{t.n}</span>
                <small>{t.c}</small>
              </li>
            );
          })}
        </ul>
      </div>

      <footer className="to-foot to-reveal">
        <span>ALWAYS EXPANDING</span>
        <span className="to-foot-line" aria-hidden="true" />
        <span>PYTHON / TYPESCRIPT / GLSL</span>
      </footer>
    </div>
  );
}

const css = `
.to-root{position:relative;isolation:isolate;margin-top:clamp(2.5rem,5vw,4rem);padding:clamp(1.1rem,2.6vw,1.8rem);border:1px solid var(--line);background:radial-gradient(ellipse 50% 60% at 100% 100%,rgba(200,29,58,.07),transparent 65%),linear-gradient(160deg,rgba(22,25,34,.52),rgba(8,9,12,.82));color:var(--ash);font-family:var(--mono);overflow:hidden}
.to-head{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;border-bottom:1px solid var(--line);padding-bottom:1rem}
.to-kicker{display:block;color:#6e7682;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase}
.to-kicker i{font-style:normal;color:var(--red-hot);margin:0 .35em}
.to-title{margin:.45rem 0 0;color:var(--text,#f3f4f6);font-family:var(--sans);font-size:clamp(1.2rem,2vw,1.65rem);font-weight:400;letter-spacing:-.01em;line-height:1.2}
.to-count{color:#5f6673;font-size:.74rem;letter-spacing:.1em;white-space:nowrap}
.to-filters{display:flex;flex-wrap:wrap;gap:.6rem;margin:1.15rem 0 0}
.to-filters button{position:relative;overflow:hidden;padding:.5rem .9rem;font:inherit;font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:#9ca3af;background:transparent;border:1px solid var(--line);cursor:pointer;transition:color .3s,border-color .3s}
.to-filters button::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(124,20,43,.9),rgba(200,29,58,.85));transform:translateX(-101%);transition:transform .4s ease;z-index:-1}
.to-filters button:hover,.to-filters button.is-on{color:#f3f4f6;border-color:rgba(225,29,72,.55)}
.to-filters button:hover::before,.to-filters button.is-on::before{transform:translateX(0)}
.to-body{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:1.5rem;align-items:center;margin-top:1.15rem}
.to-canvas{height:520px;width:100%;min-width:0}
.to-canvas canvas{display:block;width:100%!important;height:100%!important}
.to-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.06);min-width:0}
.to-item{display:flex;align-items:baseline;gap:.55rem;padding:.72rem .65rem;background:#0c0e12;font-size:.74rem;cursor:default;position:relative;min-width:0;transition:background .3s,opacity .3s,transform .3s}
.to-item em{font-style:normal;font-size:.7rem;color:#444b56;flex:0 0 auto}
.to-item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a4abb6}
.to-item small{margin-left:auto;font-size:.62rem;letter-spacing:.1em;color:#6b4a52;text-transform:uppercase;flex:0 0 auto}
.to-item::after{content:"";position:absolute;left:0;bottom:0;height:2px;width:0;background:linear-gradient(90deg,var(--red),var(--red-hot));transition:width .4s ease}
.to-item.is-hover,.to-item:hover{background:rgba(200,29,58,.12);transform:translateX(4px)}
.to-item.is-hover span,.to-item:hover span{color:var(--text,#f3f4f6)}
.to-item.is-hover::after,.to-item:hover::after{width:100%}
.to-item.is-dim{opacity:.32}
.to-foot{display:flex;align-items:center;gap:1rem;margin-top:1rem;color:#505762;font-size:.7rem;letter-spacing:.1em}
.to-foot-line{height:1px;flex:1;background:linear-gradient(90deg,rgba(255,255,255,.08),transparent)}
@media(max-width:1024px){.to-body{grid-template-columns:1fr}.to-canvas{height:420px}}
@media(max-width:640px){.to-head{flex-direction:column;align-items:flex-start}.to-canvas{height:320px}.to-list{grid-template-columns:1fr}.to-foot{flex-wrap:wrap}.to-foot-line{display:none}}
`;