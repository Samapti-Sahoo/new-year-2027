"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface HeartParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  hue: string;
}

interface PetalParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  angle: number;
  spin: number;
  size: number;
  alpha: number;
  isBlossom: boolean;
  color: string;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function AmbientParticles({ density = 26 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || shouldReduceMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // A. Floating Hearts (bottom to top, soft pink & red)
    const heartPalette = [
      "rgba(255, 77, 148, ",
      "rgba(255, 46, 85, ",
      "rgba(255, 160, 195, ",
    ];
    const hearts: HeartParticle[] = Array.from({ length: Math.max(12, Math.floor(density * 0.65)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.22 + Math.random() * 0.38),
      vx: (Math.random() - 0.5) * 0.2,
      size: 3.2 + Math.random() * 3.5,
      alpha: 0.16 + Math.random() * 0.34,
      hue: heartPalette[Math.floor(Math.random() * heartPalette.length)],
    }));

    // C. Flowers and Petals (gentle falling/drifting in pink & white)
    const petalPalette = [
      "rgba(255, 192, 218, ",
      "rgba(255, 240, 246, ",
      "rgba(255, 130, 180, ",
    ];
    const petals: PetalParticle[] = Array.from({ length: Math.max(10, Math.floor(density * 0.5)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.24 + Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.35,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      size: 3 + Math.random() * 3.5,
      alpha: 0.14 + Math.random() * 0.28,
      isBlossom: Math.random() < 0.28,
      color: petalPalette[Math.floor(Math.random() * petalPalette.length)],
    }));

    // B. Subtle Fireworks (occasional small bursts of pink, gold, and red)
    const fireworkColors = [
      "rgba(255, 215, 120, ", // soft gold
      "rgba(255, 105, 165, ", // pink
      "rgba(255, 70, 95, ",   // red
    ];
    const sparks: FireworkSpark[] = [];
    let nextBurstTime = performance.now() + 1200;

    const spawnFirework = () => {
      // Keep bursts near edges/upper sky so center content stays clear
      const cx = width * (0.12 + Math.random() * 0.76);
      const cy = height * (0.1 + Math.random() * 0.38);
      const baseColor = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];
      const count = 14 + Math.floor(Math.random() * 8);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 0.6 + Math.random() * 1.15;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 48 + Math.random() * 26,
          color: baseColor,
          size: 1.1 + Math.random() * 1.1,
        });
      }
    };

    const drawMiniHeart = (x: number, y: number, s: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.5, -s * 1.15, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.5, -s * 1.15, s, -s * 0.35, 0, s * 0.35);
      ctx.fill();
      ctx.restore();
    };

    const drawPetalOrFlower = (p: PetalParticle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = `${p.color}${p.alpha})`;
      if (p.isBlossom) {
        for (let i = 0; i < 5; i++) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, p.size * 0.65, p.size * 0.32, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.45, p.size * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Update & draw floating hearts
      for (const h of hearts) {
        h.x += h.vx;
        h.y += h.vy;
        if (h.y < -20) {
          h.y = height + 20;
          h.x = Math.random() * width;
        }
        if (h.x < -20) h.x = width + 20;
        if (h.x > width + 20) h.x = -20;
        drawMiniHeart(h.x, h.y, h.size, `${h.hue}${h.alpha})`);
      }

      // Update & draw drifting flowers and petals
      for (const p of petals) {
        p.x += p.vx + Math.sin(p.y * 0.012) * 0.18;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        drawPetalOrFlower(p);
      }

      // Occasional subtle fireworks
      if (now >= nextBurstTime) {
        spawnFirework();
        nextBurstTime = now + 2400 + Math.random() * 2400;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.012; // gentle gravity
        s.vx *= 0.985;
        s.life += 1;
        const progress = s.life / s.maxLife;
        if (progress >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const alpha = (1 - progress) * 0.55;
        ctx.fillStyle = `${s.color}${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [density, shouldReduceMotion]);

  if (shouldReduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-80"
    />
  );
}
