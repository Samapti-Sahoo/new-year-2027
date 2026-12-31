"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import type { AsciiPortraitData } from "@/types/ascii";

interface AsciiPortraitCanvasProps {
  data: AsciiPortraitData;
  revealProgress?: number; // 0..1
  scanActive?: boolean;
  flicker?: boolean;
  className?: string;
}

export function AsciiPortraitCanvas({
  data,
  revealProgress = 1,
  scanActive = false,
  flicker = false,
  className = "",
}: AsciiPortraitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  // Pre-parse hex colour strings and radial reveal thresholds once
  const precomputed = useMemo(() => {
    const { cols, rows, colorsHex, brightness } = data;
    const total = rows * cols;
    const colorStrings = new Array<string>(total);
    const thresholds = new Float32Array(total);
    const cy = rows / 2;
    const cx = cols / 2;

    for (let r = 0; r < rows; r++) {
      const hexRow = colorsHex[r] ?? "";
      const bRow = brightness[r] ?? [];
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const offset = c * 6;
        const hex = hexRow.slice(offset, offset + 6);
        colorStrings[idx] = hex.length === 6 ? `#${hex}` : "#ff6ea8";

        const dy = (r - cy) / Math.max(1, cy);
        const dx = (c - cx) / Math.max(1, cx);
        const radial = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 1.42);
        const brightNorm = 1 - Math.min(1, (bRow[c] ?? 0) / 255);
        // Deterministic pseudo-random jitter
        const jitter = ((Math.sin(idx * 12.9898) * 43758.5453) % 1 + 1) % 1;
        thresholds[idx] = Math.min(0.96, 0.52 * radial + 0.28 * brightNorm + 0.16 * jitter);
      }
    }
    return { colorStrings, thresholds };
  }, [data]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Choose a crisp base cell size; CSS scales it smoothly while preserving aspect ratio
    const cellW = 7;
    const cellH = Math.max(8, Math.round(cellW / Math.max(0.35, data.cellAspect)));
    const width = data.cols * cellW;
    const height = data.rows * cellH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let animId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = (now - start) / 1000;
      const effReveal = shouldReduceMotion ? 1 : revealProgress;
      const scanRow = ((elapsed * 0.45) % 1) * data.rows;

      ctx.fillStyle = "#050306";
      ctx.fillRect(0, 0, width, height);

      ctx.font = `600 ${Math.round(cellH * 0.92)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const { colorStrings, thresholds } = precomputed;
      const grad = data.gradient;

      for (let r = 0; r < data.rows; r++) {
        const rowStr = data.chars[r] ?? "";
        const scanDist = Math.abs(r - scanRow);
        const onScan = scanActive && !shouldReduceMotion && scanDist < 1.6;

        for (let c = 0; c < data.cols; c++) {
          const idx = r * data.cols + c;
          const revealed = thresholds[idx] <= effReveal;
          if (!revealed && !onScan) continue;

          let ch = rowStr[c] ?? " ";
          if (ch === " " && !onScan) continue;

          if (flicker && !shouldReduceMotion && Math.random() < 0.008) {
            ch = grad[Math.floor(Math.random() * (grad.length - 1)) + 1] ?? ch;
          }

          ctx.fillStyle = onScan ? "#ffd6e7" : colorStrings[idx];
          ctx.fillText(ch, c * cellW + cellW / 2, r * cellH + cellH / 2);
        }
      }

      if (scanActive && !shouldReduceMotion) {
        const y = scanRow * cellH;
        const gradBar = ctx.createLinearGradient(0, y - 14, 0, y + 14);
        gradBar.addColorStop(0, "rgba(255, 77, 148, 0)");
        gradBar.addColorStop(0.5, "rgba(255, 130, 185, 0.28)");
        gradBar.addColorStop(1, "rgba(255, 77, 148, 0)");
        ctx.fillStyle = gradBar;
        ctx.fillRect(0, y - 14, width, 28);
      }

      if ((scanActive || flicker) && !shouldReduceMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [data, precomputed, revealProgress, scanActive, flicker, shouldReduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Genuine ASCII character reconstruction"
      className={`block w-full h-auto select-none ${className}`}
    />
  );
}
