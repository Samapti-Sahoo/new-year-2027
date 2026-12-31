"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const HEART_CHARS = [".", "+", "*", "#", "@"];

function evaluateHeart(x: number, y: number): number {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y;
}

export function CrimsonHeart2027() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = 64;
    const rows = 34;
    const fontSize = 10;
    const cellW = 6.6;
    const cellH = 10.6;
    const width = Math.round(cols * cellW);
    const height = Math.round(rows * cellH);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const noise = new Float32Array(rows * cols);
    for (let i = 0; i < noise.length; i++) {
      noise[i] = Math.random() * 0.25;
    }

    let animId = 0;
    const start = performance.now();
    const aspect = width / height;

    const render = (now: number) => {
      const elapsed = shouldReduceMotion ? 3.0 : (now - start) / 1000;
      const revealProg = shouldReduceMotion ? 1.0 : Math.min(1.0, elapsed / 1.8);
      const pulse = shouldReduceMotion
        ? 1.0
        : 1.0 + 0.045 * Math.sin(elapsed * 2.4) + 0.02 * Math.sin(elapsed * 4.8);

      ctx.clearRect(0, 0, width, height);
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        const baseY = -((r - rows * 0.48) / (rows * 0.48)) * 1.32;
        for (let c = 0; c < cols; c++) {
          const baseX = ((c - cols / 2) / (cols / 2)) * aspect * 1.32;
          const hx = baseX / pulse;
          const hy = baseY / pulse;
          const field = evaluateHeart(hx, hy);
          if (field > 0) continue;

          const depth = Math.min(1, Math.max(0, -field / 0.85));
          const rim = Math.exp(-((field / 0.14) ** 2));
          const threshold = 0.55 * (1 - depth) + 0.2 * (1 - (hy + 1.2) / 2.4) + noise[r * cols + c];
          if (threshold > revealProg) continue;

          // Keep center area slightly softer so "HAPPY NEW YEAR 2027" reads crisply
          const centerMask = Math.exp(-((hx * 1.45) ** 2 + ((hy - 0.05) * 1.85) ** 2));
          const wave = 0.5 + 0.5 * Math.sin(depth * 7 - elapsed * 3.2 + hx * 2.0);
          const charIdx = Math.min(
            HEART_CHARS.length - 1,
            Math.max(0, Math.round((0.25 + 0.5 * rim + 0.25 * wave) * (HEART_CHARS.length - 1)))
          );

          const isGoldSpark = rim > 0.65 && (r * 13 + c * 7 + Math.floor(elapsed * 2)) % 17 === 0;
          const alpha = (0.35 + 0.65 * rim + 0.25 * wave) * (1 - 0.62 * centerMask);

          if (isGoldSpark) {
            ctx.fillStyle = `rgba(255, 209, 138, ${Math.min(1, alpha + 0.2).toFixed(2)})`;
          } else {
            const red = Math.round(165 + 75 * rim + 15 * wave);
            const green = Math.round(12 + 34 * rim);
            const blue = Math.round(42 + 35 * rim);
            ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${Math.min(1, alpha).toFixed(2)})`;
          }

          ctx.fillText(HEART_CHARS[charIdx], c * cellW + cellW / 2, r * cellH + cellH / 2);
        }
      }

      if (!shouldReduceMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [shouldReduceMotion]);

  return (
    <div className="relative flex items-center justify-center">
      {/* Soft crimson & gold illumination behind the heart */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#B51235]/30 blur-3xl sm:h-80 sm:w-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-40 w-40 rounded-full bg-[#FFD18A]/10 blur-2xl"
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="max-w-full h-auto select-none drop-shadow-[0_0_24px_rgba(181,18,53,0.65)]"
      />

      {/* Clearly readable centered text inside the glowing heart */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-4 text-center">
        <span className="font-serif text-sm font-semibold tracking-[0.26em] text-[#FFD18A] drop-shadow-[0_0_12px_rgba(255,209,138,0.65)] sm:text-base">
          HAPPY
        </span>
        <span className="mt-0.5 font-serif text-base font-semibold tracking-[0.22em] text-[#FFF5F5] drop-shadow-[0_0_14px_rgba(255,245,245,0.65)] sm:text-xl">
          NEW YEAR
        </span>
        <span className="mt-0.5 font-serif text-2xl font-bold tracking-[0.18em] text-[#FFD18A] drop-shadow-[0_0_18px_rgba(255,209,138,0.75)] sm:text-3xl">
          2027
        </span>
      </div>
    </div>
  );
}
