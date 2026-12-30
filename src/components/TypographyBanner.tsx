import { useEffect, useRef, useState } from "react";
import contourData from "@/generated/banner-contour.json";

type Tone = 0 | 1 | 2;

interface Particle {
  nx: number | null;
  ny: number | null;
  tone: Tone;
  strength: number;
  scatterX: number;
  scatterY: number;
  flankX: number;
  flankY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speedX: number;
  speedY: number;
  ampX: number;
  ampY: number;
  char: string;
  idleSize: number;
  focusedSize: number;
  focus: number;
  idleVisible: boolean;
}

const LETTER_POOL = "CLARALAUZHIXIAORANGEWRITEBUILDNOTESCODEclarazhixialiferust";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Quantized font strings avoid re-parsing CSS fonts 2,400 times per frame
const FONT_CACHE = new Map<number, string>();
function getThinFont(sizePx: number): string {
  const bucket = Math.round(sizePx * 2) / 2;
  let cached = FONT_CACHE.get(bucket);
  if (!cached) {
    const weight = bucket <= 8.5 ? 400 : 300;
    cached = `${weight} ${bucket.toFixed(1)}px "Cormorant Garamond", "JetBrains Mono", Georgia, serif`;
    FONT_CACHE.set(bucket, cached);
  }
  return cached;
}

export function TypographyBanner() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = mulberry32(20260715);

    const contourPoints = contourData.points as Array<[number, number, Tone, number]>;
    const particles: Particle[] = [];

    for (let i = 0; i < contourPoints.length; i++) {
      const [nx, ny, tone, strength] = contourPoints[i];
      const angle = rand() * Math.PI * 2;
      // Spread idle letters generously across the banner so idle state feels airy, never clumped
      const dist = 0.22 + rand() * 0.58;
      // Only ~26% of dense contour particles stay visible while idling so the idle field feels clean & legible;
      // the remaining 74% gracefully materialize right as they gather into the crisp contour line!
      const idleVisible = i % 4 === 0;
      particles.push({
        nx,
        ny,
        tone,
        strength,
        scatterX: Math.cos(angle) * dist * 1.45,
        scatterY: Math.sin(angle) * dist * 0.85,
        flankX: 0,
        flankY: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        phase: rand() * Math.PI * 2,
        speedX: 0.24 + rand() * 0.34,
        speedY: 0.22 + rand() * 0.32,
        ampX: 8 + rand() * 14,
        ampY: 6 + rand() * 12,
        char: LETTER_POOL[Math.floor(rand() * LETTER_POOL.length)],
        idleSize: 12.5 + rand() * 4.0,
        focusedSize: tone !== 0 ? 7.2 + rand() * 1.2 : 6.4 + rand() * 1.3,
        focus: 0,
        idleVisible,
      });
    }

    // Extra airy floating letters across the full banner width (left & right flanks)
    const flankCount = 150;
    for (let i = 0; i < flankCount; i++) {
      particles.push({
        nx: null,
        ny: null,
        tone: 0,
        strength: 0.5,
        scatterX: 0,
        scatterY: 0,
        flankX: 0.03 + rand() * 0.94,
        flankY: 0.14 + rand() * 0.78,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        phase: rand() * Math.PI * 2,
        speedX: 0.2 + rand() * 0.28,
        speedY: 0.18 + rand() * 0.26,
        ampX: 10 + rand() * 15,
        ampY: 8 + rand() * 13,
        char: LETTER_POOL[Math.floor(rand() * LETTER_POOL.length)],
        idleSize: 12 + rand() * 4.5,
        focusedSize: 12,
        focus: 0,
        idleVisible: true,
      });
    }

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      active: false,
      targetX: width * 0.5,
      targetY: height * 0.54,
      x: width * 0.5,
      y: height * 0.54,
      intensity: 0,
    };

    const getArtBounds = () => {
      const topSafe = 58;
      const bottomSafe = 20;
      const usableH = Math.max(190, height - topSafe - bottomSafe);
      const artSize = Math.min(usableH * 0.95, width * 0.84, 405);
      const offsetX = (width - artSize) / 2;
      const offsetY = topSafe + (usableH - artSize) / 2;
      return { artSize, offsetX, offsetY };
    };

    const initPositions = () => {
      const { artSize, offsetX, offsetY } = getArtBounds();
      for (const p of particles) {
        if (p.nx !== null && p.ny !== null) {
          const tx = offsetX + p.nx * artSize;
          const ty = offsetY + p.ny * artSize;
          p.x = tx + p.scatterX * artSize;
          p.y = ty + p.scatterY * artSize;
        } else {
          p.x = p.flankX * width;
          p.y = p.flankY * height;
        }
        p.vx = 0;
        p.vy = 0;
      }
    };

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      initPositions();
    };

    resize();

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(container);

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      pointer.targetX = clientX - rect.left;
      pointer.targetY = clientY - rect.top;
      pointer.active = true;
      setHasInteracted(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";

      pointer.x = lerp(pointer.x, pointer.targetX, 0.22);
      pointer.y = lerp(pointer.y, pointer.targetY, 0.22);
      pointer.intensity = lerp(pointer.intensity, pointer.active ? 1 : 0, pointer.active ? 0.16 : 0.07);

      const { artSize, offsetX, offsetY } = getArtBounds();
      // Generous spotlight radius with a broad crisp plateau so facial contour + tangerine pop cleanly
      const spotlightRadius = Math.max(175, Math.min(artSize * 0.68, 255));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Soft warm spotlight halo behind revealed contour
      if (pointer.intensity > 0.02) {
        const glow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          spotlightRadius * 1.15,
        );
        glow.addColorStop(
          0,
          isDark
            ? `rgba(243, 149, 79, ${(0.085 * pointer.intensity).toFixed(3)})`
            : `rgba(238, 130, 52, ${(0.07 * pointer.intensity).toFixed(3)})`,
        );
        glow.addColorStop(1, "rgba(238, 130, 52, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Ambient floating ink RGB (richer presence so banner never feels empty in light or dark mode)
      const ambientR = isDark ? 206 : 112;
      const ambientG = isDark ? 194 : 100;
      const ambientB = isDark ? 182 : 91;

      // Focused high-contrast warm charcoal ink RGB
      const inkR = isDark ? 245 : 36;
      const inkG = isDark ? 238 : 29;
      const inkB = isDark ? 230 : 25;

      // Focused tangerine orange RGB (tone 1)
      const orangeR = 238;
      const orangeG = 118;
      const orangeB = 28;

      // Focused coral blush / heart RGB (tone 2)
      const blushR = 232;
      const blushG = 104;
      const blushB = 86;

      let lastFont = "";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const driftX = Math.sin(t * p.speedX + p.phase) * p.ampX;
        const driftY = Math.cos(t * p.speedY + p.phase * 1.3) * p.ampY;

        if (p.nx !== null && p.ny !== null) {
          const contourX = offsetX + p.nx * artSize;
          const contourY = offsetY + p.ny * artSize;
          const ambientX = contourX + p.scatterX * artSize + driftX;
          const ambientY = contourY + p.scatterY * artSize + driftY;

          let targetFocus = 0;
          if (prefersReducedMotion) {
            targetFocus = 0.85;
          } else if (pointer.intensity > 0.01) {
            const distToCursor = Math.hypot(contourX - pointer.x, contourY - pointer.y);
            // Broad crisp plateau inside 52% of radius, smooth falloff to outer edge
            targetFocus =
              smoothstep(spotlightRadius * 1.05, spotlightRadius * 0.45, distToCursor) *
              pointer.intensity;
          }

          p.focus = lerp(p.focus, targetFocus, targetFocus > p.focus ? 0.22 : 0.09);

          // Skip drawing hidden dense contour particles when completely unfocused
          if (!p.idleVisible && p.focus < 0.03) {
            p.x = ambientX;
            p.y = ambientY;
            p.vx = 0;
            p.vy = 0;
            continue;
          }

          // When crystallized, lock tightly onto the contour with only sub-pixel breathing
          const microX = Math.sin(t * 1.5 + p.phase) * 0.35 * (1 - p.focus * 0.5);
          const microY = Math.cos(t * 1.3 + p.phase) * 0.35 * (1 - p.focus * 0.5);

          const desiredX = lerp(ambientX, contourX + microX, p.focus);
          const desiredY = lerp(ambientY, contourY + microY, p.focus);

          const stiffness = 0.14 + p.focus * 0.14;
          const damping = 0.72;
          p.vx = (p.vx + (desiredX - p.x) * stiffness) * damping;
          p.vy = (p.vy + (desiredY - p.y) * stiffness) * damping;
          p.x += p.vx;
          p.y += p.vy;

          const targetR = p.tone === 1 ? orangeR : p.tone === 2 ? blushR : inkR;
          const targetG = p.tone === 1 ? orangeG : p.tone === 2 ? blushG : inkG;
          const targetB = p.tone === 1 ? orangeB : p.tone === 2 ? blushB : inkB;

          const r = Math.round(lerp(ambientR, targetR, p.focus));
          const g = Math.round(lerp(ambientG, targetG, p.focus));
          const b = Math.round(lerp(ambientB, targetB, p.focus));

          const idleAlpha = p.idleVisible
            ? isDark
              ? 0.26 + (p.strength - 0.55) * 0.14
              : 0.29 + (p.strength - 0.55) * 0.16
            : 0;

          const focusedAlpha =
            p.tone === 1 ? 0.98 : p.tone === 2 ? 0.95 : 0.82 + (p.strength - 0.55) * 0.36;
          const alpha = lerp(idleAlpha, focusedAlpha, p.focus);
          if (alpha < 0.02) continue;

          // Shrink crisply from airy floating letters -> dense calligraphic linework!
          const fontSize = lerp(p.idleSize, p.focusedSize, p.focus);
          const font = getThinFont(fontSize);
          if (font !== lastFont) {
            ctx.font = font;
            lastFont = font;
          }
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.fillText(p.char, p.x, p.y);
        } else {
          // Pure ambient flank letters across the full banner
          const desiredX = p.flankX * width + driftX;
          const desiredY = p.flankY * height + driftY;
          p.x = lerp(p.x, desiredX, 0.08);
          p.y = lerp(p.y, desiredY, 0.08);

          let alpha = isDark ? 0.24 : 0.27;
          if (pointer.intensity > 0.01) {
            const dist = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            const fade = smoothstep(spotlightRadius * 0.4, spotlightRadius * 1.1, dist);
            alpha = lerp(0.05, alpha, fade);
          }

          const font = getThinFont(p.idleSize);
          if (font !== lastFont) {
            ctx.font = font;
            lastFont = font;
          }
          ctx.fillStyle = `rgba(${ambientR}, ${ambientG}, ${ambientB}, ${alpha.toFixed(3)})`;
          ctx.fillText(p.char, p.x, p.y);
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <section
      ref={containerRef}
      aria-label="创意字母轮廓互动横幅"
      className="relative h-[50vh] min-h-[360px] max-h-[520px] w-full overflow-hidden select-none touch-none"
      style={{
        background:
          "radial-gradient(ellipse 72% 82% at 50% 44%, color-mix(in srgb, var(--accent-soft) 55%, var(--bg)) 0%, var(--bg) 78%)",
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Bottom gentle fade into page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background: "linear-gradient(to bottom, transparent, var(--bg))",
        }}
      />

      {/* Subtle discoverability cue that fades away after first hover/touch */}
      <div
        className={`pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 transition-opacity duration-700 ${
          hasInteracted ? "opacity-0" : "opacity-90"
        }`}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/85 px-3.5 py-1.5 text-xs tracking-wide text-[var(--fg-muted)] backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
          轻划此处，浮现字母轮廓
        </span>
      </div>
    </section>
  );
}
