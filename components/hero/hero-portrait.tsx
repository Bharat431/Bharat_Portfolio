"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  createPortraitEngine,
  type PortraitEngine,
} from "@/lib/portrait-engine";

// The shader consumes the transparent cutout so the subject composites over
// the frame surface; the static fallback uses the pre-composited smoky plate.
const SHADER_A = "/images/bharat1-cutout.png";
const IMAGE_A = "/images/bharat1.jpg";
const IMAGE_B = "/images/bharat2.png";

type Mode = "pending" | "live" | "fallback";
type FallbackReason = "reduced" | "error" | null;

export function HeroPortrait() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<PortraitEngine | null>(null);
  const interactiveRef = useRef(false);

  const [flipped, setFlipped] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const mode: Mode = reducedMotion
    ? "fallback"
    : failed
      ? "fallback"
      : ready
        ? "live"
        : "pending";
  const reason: FallbackReason = reducedMotion
    ? "reduced"
    : failed
      ? "error"
      : null;

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const coarse =
      window.matchMedia("(pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0;
    interactiveRef.current = !coarse;

    const engine = createPortraitEngine({
      canvas,
      imageA: SHADER_A,
      imageB: IMAGE_B,
      initialFlip: false,
      animated: !coarse,
      onReady: () => setReady(true),
      onError: () => setFailed(true),
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [reducedMotion]);

  const togglePortrait = useCallback(() => {
    setFlipped((previous) => {
      const next = !previous;
      engineRef.current?.setFlip(next);
      return next;
    });
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactiveRef.current || event.pointerType === "touch") return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (rect.bottom - event.clientY) / rect.height;

      engineRef.current?.setPointer(x, y);
      engineRef.current?.setPointerActive(true);
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    engineRef.current?.setPointerActive(false);
  }, []);

  const statusLabel =
    mode === "live"
      ? "GLSL // LIVE"
      : mode === "fallback"
        ? reason === "reduced"
          ? "STATIC // REDUCED"
          : "CSS // FALLBACK"
        : "INIT // SHADER";

  return (
    <div className="portrait-rig" data-hero-aside>
      <div
        className="portrait-frame"
        role="img"
        aria-label={`Interactive pixel portrait of Bharat More, currently showing portrait ${flipped ? "two, dark studio" : "one, blazer"}. Move a cursor over the image to morph between both portraits.`}
        data-portrait-mode={mode}
        data-portrait-index={flipped ? "02" : "01"}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={togglePortrait}
      >
        <div className="portrait-frame__media">
          <canvas
            ref={canvasRef}
            className={`portrait-canvas ${mode === "live" ? "is-live" : ""}`}
            aria-hidden="true"
          />

          <div
            className={`portrait-fallback ${mode === "live" ? "is-hidden" : ""}`}
            aria-hidden="true"
          >
            <div
              className={`portrait-fallback__layer ${flipped ? "is-out" : ""}`}
            >
              <Image
                src={IMAGE_A}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 70vw, 430px"
                className="portrait-fallback__image"
              />
            </div>
            <div
              className={`portrait-fallback__layer ${flipped ? "is-in" : ""}`}
            >
              <Image
                src={IMAGE_B}
                alt=""
                fill
                sizes="(max-width: 1024px) 70vw, 430px"
                className="portrait-fallback__image"
              />
            </div>
            <div className="portrait-fallback__dots" />
            <div className="portrait-fallback__grade" />
          </div>

          <div className="portrait-frame__vignette" aria-hidden="true" />
          <div className="portrait-frame__fade" aria-hidden="true" />
        </div>
      </div>

      <div className="portrait-hud">
        <span className="portrait-hud__status">
          <span
            className={`portrait-hud__dot ${mode === "live" ? "is-live" : ""}`}
            aria-hidden="true"
          />
          <span data-portrait-status>{statusLabel}</span>
        </span>

        <span className="portrait-hud__hint" aria-hidden="true">
          HOVER / TAP TO MORPH
        </span>

        <button
          type="button"
          className="portrait-toggle"
          data-portrait-toggle
          onClick={togglePortrait}
          aria-pressed={flipped}
          aria-label={`Switch portrait to ${flipped ? "portrait one, blazer" : "portrait two, dark studio"}`}
        >
          <span className="portrait-toggle__label">MORPH</span>
          <span className="portrait-toggle__track" aria-hidden="true">
            <span
              className={`portrait-toggle__thumb ${flipped ? "is-right" : ""}`}
            />
          </span>
          <span className="portrait-toggle__value">
            {flipped ? "02" : "01"} / 02
          </span>
          <ArrowLeftRight size={13} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
