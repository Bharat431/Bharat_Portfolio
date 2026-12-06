/**
 * Custom WebGL portrait renderer.
 *
 * A full-screen fragment shader composes two portraits with:
 *  - a pixel / halftone mosaic grade
 *  - per-cell pixel dissolve between portraits
 *  - a cell-quantized pointer field that lights, displaces and morphs cells
 *  - a slower trailing pointer for the Razorpay-style afterglow
 *
 * The renderer is intentionally framework-free so it can be disposed cleanly
 * from React StrictMode effects.
 */

export type PortraitEngineOptions = {
  canvas: HTMLCanvasElement;
  imageA: string;
  imageB: string;
  initialFlip?: boolean;
  /** Freeze ambient motion (used for touch devices). */
  animated?: boolean;
  onReady?: () => void;
  onError?: (message: string) => void;
};

export type PortraitEngine = {
  setPointer: (x: number, y: number) => void;
  setPointerActive: (active: boolean) => void;
  setFlip: (flipped: boolean) => void;
  dispose: () => void;
};

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aPosition;
  varying vec2 vUv;

  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform vec2 uRes;
  uniform vec2 uTexARes;
  uniform vec2 uTexBRes;
  uniform vec2 uPointer;
  uniform vec2 uTrail;
  uniform float uCell;
  uniform float uRadius;
  uniform float uHover;
  uniform float uFlip;
  uniform float uTime;
  uniform float uReveal;

  // Vertical focal point matched to the 4:5 portrait framing so hair stays clear.
  const vec2 FOCUS = vec2(0.5, 0.48);

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec2 coverScale(vec2 res, vec2 tex) {
    float ca = res.x / max(res.y, 1.0);
    float ta = tex.x / max(tex.y, 1.0);
    return vec2(min(1.0, ca / ta), min(1.0, ta / ca));
  }

  vec2 coverUv(vec2 uv, vec2 res, vec2 tex) {
    vec2 s = coverScale(res, tex);
    return (uv - FOCUS) * s + FOCUS;
  }

  // Gentle, natural grade: balanced saturation, clean skin tones, subtle studio contrast.
  vec3 grade(vec3 c) {
    float l = luma(c);
    c = mix(vec3(l), c, 1.04);
    c = (c - 0.5) * 1.03 + 0.5;
    c += vec3(0.008, 0.006, 0.005);
    c += vec3(0.008, 0.003, 0.0) * smoothstep(0.45, 1.0, l);
    c -= vec3(0.0, 0.004, 0.008) * smoothstep(0.45, 0.0, l);
    return clamp(c, 0.0, 1.0);
  }

  void main() {
    vec2 res = max(uRes, vec2(1.0));
    vec2 frag = gl_FragCoord.xy;
    vec2 cellId = floor(frag / uCell);
    vec2 cellCenter = (cellId + 0.5) * uCell / res;
    vec2 fCell = fract(frag / uCell) - 0.5;

    // Pointer fields, quantized to the same pixel cells as the portrait.
    vec2 pCell = floor(uPointer / uCell);
    vec2 tCell = floor(uTrail / uCell);
    float dHover = length(cellId - pCell) * uCell;
    float dTrail = length(cellId - tCell) * uCell;
    float hoverMask = smoothstep(uRadius, uRadius * 0.22, dHover) * uHover;
    float trailMask = smoothstep(uRadius * 1.2, uRadius * 0.08, dTrail) * uHover * 0.6;
    float field = max(hoverMask, trailMask);

    // Block scatter, active only around the cursor.
    vec2 rand = vec2(hash21(cellId + 4.3), hash21(cellId + 19.1));
    float scatter = field * (0.3 + 0.7 * hash21(cellId + 71.0));
    vec2 disp = (rand - 0.5) * (uCell / res) * 0.9 * scatter;

    // Clean full-resolution sample for the resting portrait.
    vec2 uvAf = coverUv(vUv, res, uTexARes) + disp * 0.5;
    vec2 uvBf = coverUv(vUv, res, uTexBRes) + disp * 0.5;
    // One sample per cell for the pixel-mosaic treatment.
    vec2 uvAc = coverUv(cellCenter, res, uTexARes) + disp;
    vec2 uvBc = coverUv(cellCenter, res, uTexBRes) + disp;

    vec4 aFull = texture2D(uTexA, clamp(uvAf, 0.001, 0.999));
    vec4 bFull = texture2D(uTexB, clamp(uvBf, 0.001, 0.999));
    vec4 aCell = texture2D(uTexA, clamp(uvAc, 0.001, 0.999));
    vec4 bCell = texture2D(uTexB, clamp(uvBc, 0.001, 0.999));

    // Crisp studio resolution at rest; pixel-mosaic engages only under pointer hover.
    float pixMix = 0.92 * smoothstep(0.0, 0.85, field);
    vec4 A = mix(aFull, aCell, pixMix);
    vec4 B = mix(bFull, bCell, pixMix);

    // Feather the opaque studio portrait into the dark stage so its
    // rectangular edges never read as a sticker when the wipe reveals it.
    float edgeFeather =
      smoothstep(0.0, 0.11, vUv.x) *
      (1.0 - smoothstep(0.89, 1.0, vUv.x)) *
      smoothstep(0.0, 0.10, vUv.y) *
      (1.0 - smoothstep(0.84, 1.0, vUv.y));
    float edgeLoss = 1.0 - edgeFeather;
    B.a *= edgeFeather;
    B.rgb = mix(vec3(0.035, 0.040, 0.052), B.rgb, edgeFeather);
    B.rgb += vec3(0.882, 0.114, 0.282) * edgeLoss * 0.08;

    vec3 compA = grade(A.rgb);
    vec3 compB = grade(B.rgb);

    // Remap uFlip across [-0.14, 1.14] so wipe is cleanly 0.0 at rest and 1.0 when flipped.
    float noise = hash21(cellId + 11.7);
    float flipEdge = mix(-0.14, 1.14, uFlip);
    float wipe = smoothstep(1.0 - flipEdge - 0.12, 1.0 - flipEdge + 0.12, noise);
    vec3 baseImg = mix(compA, compB, wipe);
    float baseAlpha = mix(clamp(A.a, 0.0, 1.0), clamp(B.a, 0.0, 1.0), wipe);

    // Hovering reveals the alternate portrait inside the cursor pixel radius.
    vec3 altImg = mix(compB, compA, wipe);
    float altAlpha = mix(clamp(B.a, 0.0, 1.0), clamp(A.a, 0.0, 1.0), wipe);
    vec3 col = mix(baseImg, altImg, field * 0.94);
    float alpha = mix(baseAlpha, altAlpha, field * 0.94);

    // Halftone dot matrix & posterization active only inside the pointer field.
    float lum = clamp(luma(col), 0.0, 1.0);
    vec2 dotUV = fract(frag / uCell) - 0.5;
    float dotR = mix(0.10, 0.46, 1.0 - lum);
    float dots = smoothstep(dotR, max(dotR - 0.08, 0.0), length(dotUV));
    col = mix(col, col * 1.14, dots * 0.45 * field);

    col = mix(col, floor(col * 16.0 + 0.5) / 16.0, 0.34 * field);

    // Cherry accent lighting + lit cell borders inside the hover field.
    vec3 red = vec3(0.882, 0.114, 0.282);
    vec3 ash = vec3(0.82, 0.85, 0.88);
    col = mix(col, col * 0.76 + red * 0.48, hoverMask * 0.46);
    col = mix(col, col * 0.92 + ash * 0.16, trailMask * 0.28);

    vec2 edgeVec = abs(fract(frag / uCell) - 0.5);
    float blockLine = smoothstep(0.44, 0.49, max(edgeVec.x, edgeVec.y));
    col += red * blockLine * field * 0.46;
    col += ash * smoothstep(0.18, 0.06, length(fCell)) * field * 0.10;

    // Subtle soft studio rim sheen along the silhouette (no harsh sticker outline).
    vec2 texel = 1.0 / max(uTexARes, vec2(1.0));
    float aC = texture2D(uTexA, clamp(uvAf, 0.001, 0.999)).a;
    float aL = texture2D(uTexA, clamp(uvAf - vec2(texel.x * 2.0, 0.0), 0.0, 1.0)).a;
    float aR = texture2D(uTexA, clamp(uvAf + vec2(texel.x * 2.0, 0.0), 0.0, 1.0)).a;
    float aU = texture2D(uTexA, clamp(uvAf + vec2(0.0, texel.y * 2.0), 0.0, 1.0)).a;
    float aD = texture2D(uTexA, clamp(uvAf - vec2(0.0, texel.y * 2.0), 0.0, 1.0)).a;
    float rim = clamp(abs(aC - aL) + abs(aC - aR) + abs(aC - aU) + abs(aC - aD), 0.0, 1.0);
    rim *= (1.0 - wipe) * step(0.08, aC) * step(aC, 0.94);
    rim = smoothstep(0.05, 0.75, rim);
    col += red * rim * 0.18;
    col += ash * rim * 0.08;

    // Subtle atmospheric edge warmth + gentle bottom fade.
    float side = smoothstep(0.65, 0.0, distance(vUv, vec2(1.0, 0.55)));
    col += red * side * 0.08;
    float vig = smoothstep(1.2, 0.35, length((vUv - 0.5) * vec2(1.08, 1.0)));
    col *= mix(0.90, 1.0, vig);

    // Fine static grain — stable per pixel, no per-frame shimmer.
    col += (hash21(frag) - 0.5) * 0.008;

    // Block-by-block intro reveal fades the subject in, not a backdrop.
    float revealNoise = hash21(cellId * 0.37 + 9.0);
    float revealMask = 1.0 - smoothstep(uReveal, uReveal + 0.3, revealNoise);
    alpha *= revealMask;

    // Premultiplied output so the transparent frame surface shows through.
    gl_FragColor = vec4(max(col, 0.0) * alpha, alpha);
  }
`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load image: ${src}`));
    image.src = src;
  });
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to allocate WebGL shader.");

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "Unknown shader compile error.";
    gl.deleteShader(shader);
    throw new Error(log);
  }

  return shader;
}

function makeTexture(
  gl: WebGLRenderingContext,
  image: HTMLImageElement,
  mipmaps: boolean,
) {
  const texture = gl.createTexture();
  if (!texture) throw new Error("Unable to allocate WebGL texture.");

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  // Straight (un-premultiplied) alpha, premultiplied in the shader output.
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  if (mipmaps) {
    // WebGL2 permits mipmaps on non-power-of-two textures; WebGL1 does not.
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }

  return texture;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function createPortraitEngine({
  canvas,
  imageA,
  imageB,
  initialFlip = false,
  animated = true,
  onReady,
  onError,
}: PortraitEngineOptions): PortraitEngine {
  let disposed = false;
  let raf = 0;
  let ready = false;

  const gl =
    canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    }) ??
    canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

  if (!gl) {
    onError?.("WebGL is not available.");
    return {
      setPointer: () => undefined,
      setPointerActive: () => undefined,
      setFlip: () => undefined,
      dispose: () => undefined,
    };
  }

  const isWebGL2 =
    typeof WebGL2RenderingContext !== "undefined" &&
    gl instanceof WebGL2RenderingContext;

  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let textureA: WebGLTexture | null = null;
  let textureB: WebGLTexture | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let curveObserver: ResizeObserver | null = null;

  let uniform: Record<string, WebGLUniformLocation | null> = {};
  let attribute = -1;

  let time = 0;
  let hover = 0;
  let hoverTarget = 0;
  const flipDuration = 720;
  let flip = initialFlip ? 1 : 0;
  let flipTarget = flip;
  let flipFrom = flip;
  let flipStartedAt = 0;
  let reveal = 0;
  const revealTarget = 1.15;

  const pointer = [0.5, 0.5];
  const pointerTarget = [0.5, 0.5];
  const trail = [0.5, 0.5];
  const imageSizeA = [1, 1];
  const imageSizeB = [1, 1];

  let last = 0;
  let frameCount = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    // Render at the device pixel ratio (capped at 2x) for a crisp portrait.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  const draw = (now: number) => {
    const delta = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;

    if (ready && !disposed) {
      if (animated) time += delta;

      const ease = 1 - Math.exp(-delta * 13);
      hover += (hoverTarget - hover) * ease;
      if (flip !== flipTarget) {
        const progress = clamp01((now - flipStartedAt) / flipDuration);
        const eased = progress * progress * (3 - 2 * progress);
        flip = flipFrom + (flipTarget - flipFrom) * eased;
        if (progress >= 1) flip = flipTarget;
      }
      reveal += (revealTarget - reveal) * (1 - Math.exp(-delta * 3.4));

      pointer[0] += (pointerTarget[0] - pointer[0]) * ease;
      pointer[1] += (pointerTarget[1] - pointer[1]) * ease;
      const trailEase = 1 - Math.exp(-delta * 4.2);
      trail[0] += (pointer[0] - trail[0]) * trailEase;
      trail[1] += (pointer[1] - trail[1]) * trailEase;

      gl.useProgram(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform.uRes, canvas.width, canvas.height);
      gl.uniform2f(uniform.uTexARes, imageSizeA[0], imageSizeA[1]);
      gl.uniform2f(uniform.uTexBRes, imageSizeB[0], imageSizeB[1]);
      gl.uniform2f(
        uniform.uPointer,
        pointer[0] * canvas.width,
        pointer[1] * canvas.height,
      );
      gl.uniform2f(
        uniform.uTrail,
        trail[0] * canvas.width,
        trail[1] * canvas.height,
      );
      gl.uniform1f(
        uniform.uCell,
        Math.max(7, Math.min(16, Math.min(canvas.width, canvas.height) / 54)),
      );
      gl.uniform1f(
        uniform.uRadius,
        Math.max(64, Math.min(canvas.width, canvas.height) * 0.34),
      );
      gl.uniform1f(uniform.uHover, hover);
      gl.uniform1f(uniform.uFlip, flip);
      gl.uniform1f(uniform.uTime, time);
      gl.uniform1f(uniform.uReveal, reveal);

      // Runtime inspection hook used by automated verification.
      frameCount += 1;
      canvas.dataset.frame = String(frameCount);
      canvas.dataset.hover = hover.toFixed(3);
      canvas.dataset.flip = flip.toFixed(3);
      canvas.dataset.pointer = `${pointer[0].toFixed(3)},${pointer[1].toFixed(3)}`;

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textureA);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textureB);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (!disposed) raf = window.requestAnimationFrame(draw);
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    onError?.("WebGL context lost.");
  };

  canvas.addEventListener("webglcontextlost", handleContextLost);

  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  Promise.all([loadImage(imageA), loadImage(imageB)])
    .then(([portraitA, portraitB]) => {
      if (disposed) return;

      const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

      program = gl.createProgram();
      if (!program) throw new Error("Unable to allocate WebGL program.");
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "Shader link failed.");
      }

      gl.useProgram(program);

      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([
          -1, -1, 1, -1, -1, 1,
          -1, 1, 1, -1, 1, 1,
        ]),
        gl.STATIC_DRAW,
      );

      attribute = gl.getAttribLocation(program, "aPosition");
      if (attribute < 0) throw new Error("Missing aPosition attribute.");

      uniform = {
        uTexA: gl.getUniformLocation(program, "uTexA"),
        uTexB: gl.getUniformLocation(program, "uTexB"),
        uRes: gl.getUniformLocation(program, "uRes"),
        uTexARes: gl.getUniformLocation(program, "uTexARes"),
        uTexBRes: gl.getUniformLocation(program, "uTexBRes"),
        uPointer: gl.getUniformLocation(program, "uPointer"),
        uTrail: gl.getUniformLocation(program, "uTrail"),
        uCell: gl.getUniformLocation(program, "uCell"),
        uRadius: gl.getUniformLocation(program, "uRadius"),
        uHover: gl.getUniformLocation(program, "uHover"),
        uFlip: gl.getUniformLocation(program, "uFlip"),
        uTime: gl.getUniformLocation(program, "uTime"),
        uReveal: gl.getUniformLocation(program, "uReveal"),
      };

      textureA = makeTexture(gl, portraitA, isWebGL2);
      textureB = makeTexture(gl, portraitB, isWebGL2);
      imageSizeA[0] = portraitA.naturalWidth;
      imageSizeA[1] = portraitA.naturalHeight;
      imageSizeB[0] = portraitB.naturalWidth;
      imageSizeB[1] = portraitB.naturalHeight;

      gl.uniform1i(uniform.uTexA, 0);
      gl.uniform1i(uniform.uTexB, 1);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);

      resize();
      ready = true;
      last = performance.now();
      draw(last);

      canvas.dataset.shader = "compiled";
      canvas.dataset.webgl =
        typeof WebGL2RenderingContext !== "undefined" &&
        gl instanceof WebGL2RenderingContext
          ? "webgl2"
          : "webgl1";
      canvas.dataset.glError = String(gl.getError());
      canvas.dataset.ready = "1";

      onReady?.();
    })
    .catch((error: unknown) => {
      if (disposed) return;
      const message =
        error instanceof Error ? error.message : "Unknown WebGL error.";
      canvas.dataset.shader = "error";
      console.warn("[bharat-portrait]", message);
      onError?.(message);
    });

  // Re-run resize when fonts/layout shift the panel after mount.
  if (typeof window !== "undefined") {
    curveObserver = new ResizeObserver(resize);
    if (canvas.parentElement) curveObserver.observe(canvas.parentElement);
  }

  return {
    setPointer(x, y) {
      pointerTarget[0] = clamp01(x);
      pointerTarget[1] = clamp01(y);
    },
    setPointerActive(active) {
      hoverTarget = active ? 1 : 0;
    },
    setFlip(next) {
      const nextTarget = next ? 1 : 0;
      if (nextTarget === flipTarget) return;
      flipFrom = flip;
      flipTarget = nextTarget;
      flipStartedAt = performance.now();
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      curveObserver?.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      if (program) gl.deleteProgram(program);
      if (buffer) gl.deleteBuffer(buffer);
      if (textureA) gl.deleteTexture(textureA);
      if (textureB) gl.deleteTexture(textureB);
    },
  };
}
