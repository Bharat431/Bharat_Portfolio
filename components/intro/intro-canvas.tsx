"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, Sparkles } from "@react-three/drei";
import * as THREE from "three";

export type IntroPhase = "loading" | "gate" | "reveal" | "done";

type IntroCanvasProps = {
  phase: IntroPhase;
};

const fieldVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fieldFragment = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uIntensity;
  uniform float uWarp;
  uniform vec3 uDark;
  uniform vec3 uSmoke;
  uniform vec3 uRed;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = uv * vec2(1.18, 1.0);

    float horizon = smoothstep(0.0, 1.0, uv.y);
    vec3 col = mix(uDark, uSmoke, horizon * 0.9 + 0.08);

    // Slow drifting smoke bands.
    float smoke = sin(uv.y * 8.0 - uTime * 0.28 + uv.x * 4.0) * 0.5 + 0.5;
    smoke *= sin(uv.x * 5.0 + uTime * 0.18 - uv.y * 2.0) * 0.5 + 0.5;
    col += uSmoke * smoke * 0.12;

    // Cherry ambient bloom, stronger behind the gate copy.
    vec2 glowCenter = vec2(0.62, 0.43 + sin(uTime * 0.16) * 0.025);
    float glow = exp(-length((uv - glowCenter) * vec2(1.35, 1.05)) * 3.2);
    col += uRed * glow * (0.10 + 0.20 * uIntensity);

    // Faint pixel / grid structure, like a shader viewport.
    vec2 gridUv = uv * vec2(34.0, 20.0);
    vec2 gridLine = abs(fract(gridUv) - 0.5);
    float grid = smoothstep(0.46, 0.5, max(gridLine.x, gridLine.y));
    col += uRed * grid * 0.025 * (0.4 + uWarp);

    // Warp band during the reveal.
    float band = smoothstep(0.08, 0.0, abs(uv.y - (0.5 + sin(uTime * 0.9) * 0.035)));
    col += uRed * band * 0.05 * uWarp;

    // Vignette + static grain.
    float vig = smoothstep(0.95, 0.25, length((uv - 0.5) * vec2(1.25, 1.0)));
    col *= mix(0.55, 1.0, vig);
    col += (hash21(uv * 1400.0 + uTime) - 0.5) * 0.018;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

function IntroField({ phase }: { phase: IntroPhase }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const warpRef = useRef(0);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.34 },
      uWarp: { value: 0 },
      uDark: { value: new THREE.Color("#08090c") },
      uSmoke: { value: new THREE.Color("#111319") },
      uRed: { value: new THREE.Color("#e11d48") },
    }),
    [],
  );

  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) return;

    const dt = Math.min(delta, 0.05);
    const target = phase === "reveal" ? 1 : 0;
    warpRef.current += (target - warpRef.current) * Math.min(1, dt * 4.2);

    material.uniforms.uTime.value += dt;
    material.uniforms.uWarp.value = warpRef.current;

    const intensityTarget = phase === "loading" ? 0.3 : 0.6;
    material.uniforms.uIntensity.value +=
      (intensityTarget - material.uniforms.uIntensity.value) *
      Math.min(1, dt * 2.5);
    material.uniformsNeedUpdate = true;
  });

  return (
    <mesh position={[0, 0, -4]} scale={[24, 16, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={fieldVertex}
        fragmentShader={fieldFragment}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

function createRing(radius: number, segments = 144) {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = (index / segments) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as [
      number,
      number,
      number,
    ];
  });
}

function RingRig({ phase }: { phase: IntroPhase }) {
  const groupRef = useRef<THREE.Group>(null);
  const warpRef = useRef(0);
  const rings = useMemo(
    () => ({
      cherry: createRing(2.35, 160),
      ash: createRing(3.05, 180),
      inner: createRing(1.45, 120),
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = phase === "reveal" ? 1 : phase === "gate" ? 0.16 : 0;
    warpRef.current += (target - warpRef.current) * Math.min(1, dt * 3.2);

    const group = groupRef.current;
    if (group) {
      group.rotation.z += dt * (0.08 + warpRef.current * 0.8);
      group.rotation.x = Math.sin(state.clock.elapsedTime * 0.16) * 0.14;
      group.rotation.y = Math.cos(state.clock.elapsedTime * 0.12) * 0.08;
      group.scale.setScalar(1 + warpRef.current * 1.85);
    }
  });

  return (
    <group ref={groupRef}>
      <Line
        points={rings.cherry}
        color="#e11d48"
        lineWidth={1}
        transparent
        opacity={0.42}
      />
      <Line
        points={rings.ash}
        color="#d1d5db"
        lineWidth={1}
        transparent
        opacity={0.16}
      />
      <Line
        points={rings.inner}
        color="#c81d3a"
        lineWidth={1}
        transparent
        opacity={0.22}
      />
      <Sparkles
        count={220}
        scale={[11, 7, 4]}
        size={2.2}
        speed={0.22}
        opacity={0.42}
        color="#d1d5db"
        noise={0.6}
      />
      <Sparkles
        count={90}
        scale={[9, 6, 3]}
        size={3.1}
        speed={0.38}
        opacity={0.58}
        color="#e11d48"
        noise={0.9}
      />
    </group>
  );
}

function IntroScene({ phase }: { phase: IntroPhase }) {
  return (
    <>
      <IntroField phase={phase} />
      <RingRig phase={phase} />
    </>
  );
}

export function IntroCanvas({ phase }: IntroCanvasProps) {
  return (
    <div className="intro-canvas" aria-hidden="true" data-intro-canvas-host>
      <Canvas
        dpr={[1, 1.6]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        camera={{ position: [0, 0, 6], fov: 52, near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          gl.domElement.dataset.introCanvas = "ready";
        }}
      >
        <IntroScene phase={phase} />
      </Canvas>
    </div>
  );
}
