"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface AsciiHeartCanvasProps {
  cols?: number;
  rows?: number;
  fontSize?: number;
  showDigitalRain?: boolean;
  bpm?: number;
  theme?: "neon" | "meltingCrimson";
  className?: string;
}

interface MeltDroplet {
  x: number;
  startY: number;
  y: number;
  vy: number;
  radius: number;
  stretch: number;
  phase: "forming" | "falling";
  formProgress: number;
  formDuration: number;
  alpha: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const GRADIENT = " .,:;+*?%S#@";

function evaluateHeartField(x: number, y: number): number {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y;
}

function heartbeatScale(tSec: number, bpm: number): number {
  const period = 60 / Math.max(20, bpm);
  const phase = (tSec % period) / period;
  const lub = Math.exp(-((phase - 0.14) ** 2) / (2 * 0.032 ** 2));
  const dub = 0.68 * Math.exp(-((phase - 0.29) ** 2) / (2 * 0.038 ** 2));
  return 1 + 0.095 * (lub + dub);
}

export function AsciiHeartCanvas({
  cols = 66,
  rows = 34,
  fontSize = 11,
  showDigitalRain = false,
  bpm = 68,
  theme = "neon",
  className = "",
}: AsciiHeartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cellW = Math.round(fontSize * 0.64);
    const cellH = Math.round(fontSize * 1.08);
    const width = cols * cellW;
    const height = rows * cellH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Precompute noise per cell for progressive reveal
    const noise = new Float32Array(rows * cols);
    for (let i = 0; i < noise.length; i++) {
      noise[i] = Math.random() * 0.24;
    }

    // Digital rain state
    const rainActive = new Uint8Array(cols);
    const rainHeads = new Float32Array(cols);
    const rainSpeeds = new Float32Array(cols);
    const rainLengths = new Float32Array(cols);
    for (let c = 0; c < cols; c++) {
      rainActive[c] = Math.random() < 0.24 ? 1 : 0;
      rainHeads[c] = Math.random() * rows;
      rainSpeeds[c] = 4.5 + Math.random() * 8;
      rainLengths[c] = 5 + Math.random() * 9;
    }

    // Melting crimson droplets & emerging particles
    const isCrimson = theme === "meltingCrimson";
    const droplets: MeltDroplet[] = [];
    const embers: EmberParticle[] = [];

    const spawnDroplet = (): MeltDroplet => {
      // Spawn along lower contour of the heart
      const offsetNorm = (Math.random() - 0.5) * 0.52;
      const x = width * (0.5 + offsetNorm);
      // Lower heart contour curves up slightly away from center tip
      const tipY = height * (0.83 - Math.abs(offsetNorm) * 0.34);
      return {
        x,
        startY: tipY,
        y: tipY,
        vy: 0.35 + Math.random() * 0.35,
        radius: 1.8 + Math.random() * 1.7,
        stretch: 1,
        phase: "forming",
        formProgress: 0,
        formDuration: 55 + Math.random() * 65,
        alpha: 0.78 + Math.random() * 0.2,
      };
    };

    if (isCrimson && !shouldReduceMotion) {
      for (let i = 0; i < 6; i++) {
        const d = spawnDroplet();
        d.formProgress = Math.random() * d.formDuration;
        droplets.push(d);
      }
    }

    let animId = 0;
    const startTime = performance.now();
    const aspect = width / Math.max(1, height);

    const drawFrame = (now: number) => {
      const elapsed = shouldReduceMotion ? 3.0 : (now - startTime) / 1000;
      const revealProg = shouldReduceMotion ? 1.0 : Math.min(1.0, elapsed / 1.8);
      const scale = shouldReduceMotion ? 1.0 : heartbeatScale(elapsed, bpm);
      const pulseBoost = Math.max(0, (scale - 1) / 0.095);

      ctx.clearRect(0, 0, width, height);
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        const baseY = -((r - rows * 0.48) / (rows * 0.48)) * 1.32;
        for (let c = 0; c < cols; c++) {
          const baseX = ((c - cols / 2) / (cols / 2)) * aspect * 1.32;
          const hx = baseX / scale;
          const hy = baseY / scale;
          const field = evaluateHeartField(hx, hy);
          const inside = field <= 0;

          if (inside) {
            const depth = Math.min(1, Math.max(0, -field / 0.85));
            const rim = Math.exp(-((field / 0.14) ** 2));
            const threshold = 0.52 * (1 - depth) + 0.24 * (1 - (hy + 1.2) / 2.4) + noise[r * cols + c];
            if (threshold <= revealProg) {
              const wave = 0.5 + 0.5 * Math.sin(depth * 8 - elapsed * 4.2 + hx * 2.2);
              const density = Math.min(1, Math.max(0.12, 0.28 + 0.42 * depth + 0.28 * rim + 0.16 * wave));
              const charIdx = Math.min(
                GRADIENT.length - 1,
                Math.max(1, Math.round(density * (GRADIENT.length - 1)))
              );
              const ch = GRADIENT[charIdx];

              if (isCrimson) {
                // Dark burgundy (#380010) -> Deep crimson (#8B001B) -> Ruby red (#D20A3A) -> Rose highlight (#FF8EAA)
                const red = Math.round(139 + 75 * rim + 28 * wave + 25 * pulseBoost);
                const green = Math.round(6 + 26 * rim + 24 * pulseBoost * rim);
                const blue = Math.round(24 + 38 * rim + 32 * depth * 0.4 + 28 * pulseBoost * rim);
                ctx.fillStyle = `rgb(${Math.min(255, red)}, ${Math.min(255, green)}, ${Math.min(255, blue)})`;

                // Subtle liquid sag along the lower contour only
                const lowerRimMelt =
                  hy < -0.2 && rim > 0.45 && !shouldReduceMotion
                    ? Math.max(0, Math.sin(elapsed * 1.4 + hx * 5.0)) * 2.2 * rim
                    : 0;
                ctx.fillText(ch, c * cellW + cellW / 2, r * cellH + cellH / 2 + lowerRimMelt);
              } else {
                const red = 255;
                const green = Math.round(28 + 90 * wave + 125 * rim);
                const blue = Math.round(80 + 110 * depth + 70 * rim);
                ctx.fillStyle = `rgb(${red}, ${Math.min(255, green)}, ${Math.min(255, blue)})`;
                ctx.fillText(ch, c * cellW + cellW / 2, r * cellH + cellH / 2);
              }
              continue;
            }
          }

          if (showDigitalRain && rainActive[c]) {
            const head = (rainHeads[c] + rainSpeeds[c] * elapsed) % (rows + rainLengths[c]);
            const dist = head - r;
            if (dist >= 0 && dist <= rainLengths[c]) {
              const fade = 1 - dist / rainLengths[c];
              const idx = 1 + ((r * 7 + c * 13 + Math.floor(elapsed * 4)) % (GRADIENT.length - 4));
              ctx.fillStyle = isCrimson
                ? `rgba(160, 0, 34, ${(0.1 + 0.28 * fade).toFixed(2)})`
                : `rgba(255, 70, 140, ${(0.12 + 0.35 * fade).toFixed(2)})`;
              ctx.fillText(GRADIENT[idx], c * cellW + cellW / 2, r * cellH + cellH / 2);
            }
          }
        }
      }

      // Melting crimson droplets & emerging glowing particles
      if (isCrimson && !shouldReduceMotion) {
        if (Math.random() < 0.06 && embers.length < 18) {
          const angle = Math.random() * Math.PI * 2;
          embers.push({
            x: width * (0.35 + Math.random() * 0.3),
            y: height * (0.3 + Math.random() * 0.45),
            vx: Math.cos(angle) * (0.15 + Math.random() * 0.25),
            vy: -(0.18 + Math.random() * 0.35),
            life: 0,
            maxLife: 45 + Math.random() * 40,
            size: 1.0 + Math.random() * 1.2,
            color: Math.random() < 0.3 ? "#FF8EAA" : "#D20A3A",
          });
        }

        for (let i = 0; i < droplets.length; i++) {
          const d = droplets[i];
          if (d.phase === "forming") {
            d.formProgress += 1;
            const p = d.formProgress / d.formDuration;
            d.stretch = 1 + p * 1.15;
            d.y = d.startY + p * 5;
            if (p >= 1) {
              d.phase = "falling";
            }
          } else {
            d.vy += 0.025;
            d.y += d.vy;
            d.stretch = Math.min(2.6, d.stretch + 0.015);
            d.alpha -= 0.008;

            if (d.y > height - 6 || d.alpha <= 0.05) {
              // Dissolve into tiny glowing particles
              for (let k = 0; k < 3; k++) {
                embers.push({
                  x: d.x + (Math.random() - 0.5) * 4,
                  y: Math.min(height - 6, d.y),
                  vx: (Math.random() - 0.5) * 0.65,
                  vy: -(0.1 + Math.random() * 0.35),
                  life: 0,
                  maxLife: 28 + Math.random() * 20,
                  size: 1.1 + Math.random() * 0.8,
                  color: k === 0 ? "#FF8EAA" : "#D20A3A",
                });
              }
              droplets[i] = spawnDroplet();
              continue;
            }
          }

          // Draw elongated ruby-crimson liquid teardrop
          ctx.save();
          ctx.globalAlpha = Math.max(0, d.alpha);
          const grad = ctx.createRadialGradient(
            d.x - d.radius * 0.25,
            d.y - d.radius * 0.25,
            0.3,
            d.x,
            d.y,
            d.radius * d.stretch
          );
          grad.addColorStop(0, "#FF8EAA");
          grad.addColorStop(0.35, "#D20A3A");
          grad.addColorStop(1, "#8B001B");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, d.radius, d.radius * d.stretch, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.x += e.vx;
          e.y += e.vy;
          e.life += 1;
          const p = e.life / e.maxLife;
          if (p >= 1) {
            embers.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.75;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (!shouldReduceMotion) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    animId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(animId);
  }, [cols, rows, fontSize, showDigitalRain, bpm, theme, shouldReduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Animated mathematical ASCII heart"
      className={`max-w-full h-auto select-none ${className}`}
    />
  );
}
