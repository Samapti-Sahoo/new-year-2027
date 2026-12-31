"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  glitter: boolean;
}

interface SmokePuff {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Balloon {
  xRatio: number;
  y: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotAmp: number;
  radiusX: number;
  radiusY: number;
  fill: string;
  highlight: string;
  alpha: number;
}

export function CrimsonCelebrationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || shouldReduceMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Floating Balloons positioned along outer edges so center text/heart stay clear
    const balloonStyles = [
      { fill: "#8B001B", highlight: "rgba(255, 160, 180, 0.45)" }, // Deep crimson
      { fill: "#B51235", highlight: "rgba(255, 190, 205, 0.5)" },  // Ruby red
      { fill: "#3D0013", highlight: "rgba(220, 110, 140, 0.35)" }, // Dark burgundy
      { fill: "#C9933B", highlight: "rgba(255, 235, 185, 0.6)" },  // Subtle gold
    ];

    const pickEdgeXRatio = () => {
      // Left 4%-20% or Right 80%-96%
      return Math.random() < 0.5
        ? 0.04 + Math.random() * 0.16
        : 0.8 + Math.random() * 0.16;
    };

    const balloons: Balloon[] = Array.from({ length: 11 }, (_, i) => {
      const style = balloonStyles[i % balloonStyles.length];
      const scale = 0.72 + Math.random() * 0.52;
      return {
        xRatio: pickEdgeXRatio(),
        y: height + Math.random() * height * 0.9,
        speed: 0.28 + Math.random() * 0.32,
        swayAmp: 10 + Math.random() * 14,
        swayFreq: 0.0007 + Math.random() * 0.0007,
        phase: Math.random() * Math.PI * 2,
        rotAmp: 0.06 + Math.random() * 0.06,
        radiusX: 16 * scale,
        radiusY: 20 * scale,
        fill: style.fill,
        highlight: style.highlight,
        alpha: 0.58 + Math.random() * 0.28,
      };
    });

    const sparks: Spark[] = [];
    const smokes: SmokePuff[] = [];

    const fireworkPalettes = [
      ["#B51235", "#FF4D6D", "#FFD18A"], // Ruby + crimson + gold accent
      ["#8B001B", "#E11D48", "#FFF5F5"], // Deep crimson + warm white
      ["#FFD18A", "#F59E0B", "#FFF5F5"], // Golden celebration burst
    ];

    let nextBurst = performance.now() + 400;

    const spawnFirework = (distant: boolean) => {
      const cx = width * (0.1 + Math.random() * 0.8);
      const cy = height * (0.08 + Math.random() * 0.42);
      const palette = fireworkPalettes[Math.floor(Math.random() * fireworkPalettes.length)];
      const count = distant ? 24 : 38;
      const maxSpeed = distant ? 1.55 : 2.55;

      // Soft red atmospheric smoke/illumination
      smokes.push({
        x: cx,
        y: cy,
        radius: 12,
        maxRadius: distant ? 85 : 135,
        life: 0,
        maxLife: 95,
        color: palette[0],
      });

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = (0.35 + Math.random() * 0.65) * maxSpeed;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: (distant ? 55 : 75) + Math.random() * 30,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: (distant ? 1.1 : 1.6) + Math.random() * 1.1,
          glitter: Math.random() < 0.35,
        });
      }
    };

    const drawBalloon = (b: Balloon, now: number) => {
      const bx = b.xRatio * width + Math.sin(now * b.swayFreq + b.phase) * b.swayAmp;
      const rot = Math.sin(now * b.swayFreq * 1.3 + b.phase) * b.rotAmp;

      // Smooth fade out near top and bottom edges
      const topFade = Math.min(1, Math.max(0, b.y / (height * 0.18)));
      const alpha = b.alpha * topFade;
      if (alpha <= 0.02) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bx, b.y);
      ctx.rotate(rot);

      // Balloon string
      ctx.strokeStyle = "rgba(255, 209, 138, 0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, b.radiusY);
      ctx.quadraticCurveTo(4, b.radiusY + 18, -2, b.radiusY + 38);
      ctx.stroke();

      // Balloon body
      ctx.fillStyle = b.fill;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.radiusX, b.radiusY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft rim & specular highlight
      ctx.strokeStyle = "rgba(255, 209, 138, 0.2)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = b.highlight;
      ctx.beginPath();
      ctx.ellipse(
        -b.radiusX * 0.32,
        -b.radiusY * 0.32,
        b.radiusX * 0.22,
        b.radiusY * 0.34,
        -0.35,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Spawn staggered fireworks
      if (now >= nextBurst) {
        spawnFirework(Math.random() < 0.45);
        nextBurst = now + 1150 + Math.random() * 1400;
      }

      // 1. Soft atmospheric smoke & red illumination
      for (let i = smokes.length - 1; i >= 0; i--) {
        const sm = smokes[i];
        sm.life += 1;
        const p = sm.life / sm.maxLife;
        if (p >= 1) {
          smokes.splice(i, 1);
          continue;
        }
        sm.radius = 12 + (sm.maxRadius - 12) * (1 - (1 - p) * (1 - p));
        const grad = ctx.createRadialGradient(sm.x, sm.y, 0, sm.x, sm.y, sm.radius);
        grad.addColorStop(0, `rgba(181, 18, 53, ${(0.18 * (1 - p)).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(139, 0, 27, ${(0.08 * (1 - p)).toFixed(3)})`);
        grad.addColorStop(1, "rgba(25, 0, 9, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Firework sparks & falling glitter
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.022; // gentle gravity
        s.vx *= 0.982;
        s.vy *= 0.985;
        s.life += 1;

        const p = s.life / s.maxLife;
        if (p >= 1) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.glitter && Math.random() < 0.35 ? 0.35 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.85 * flicker);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Floating balloons
      for (const b of balloons) {
        b.y -= b.speed;
        if (b.y < -b.radiusY * 3) {
          b.y = height + b.radiusY * 2 + Math.random() * 80;
          b.xRatio = pickEdgeXRatio();
        }
        drawBalloon(b, now);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [shouldReduceMotion]);

  if (shouldReduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
