"use client";

import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AsciiHeartCanvas } from "@/components/AsciiHeartCanvas";

function CrimsonRomanceAmbient() {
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

    // Tiny floating crimson hearts, red particles, and slowly drifting rose petals
    const miniHearts = Array.from({ length: 12 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.16 + Math.random() * 0.24),
      vx: (Math.random() - 0.5) * 0.14,
      size: 2.6 + Math.random() * 2.6,
      alpha: 0.18 + Math.random() * 0.28,
    }));

    const redDust = Array.from({ length: 20 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.08 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * 0.16,
      size: 0.9 + Math.random() * 1.2,
      alpha: 0.2 + Math.random() * 0.4,
    }));

    const rosePetals = Array.from({ length: 8 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.18 + Math.random() * 0.22,
      vx: (Math.random() - 0.5) * 0.22,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.012,
      size: 3.4 + Math.random() * 2.8,
      alpha: 0.16 + Math.random() * 0.24,
    }));

    const drawHeart = (x: number, y: number, s: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(210, 10, 58, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.5, -s * 1.15, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.5, -s * 1.15, s, -s * 0.35, 0, s * 0.35);
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (const h of miniHearts) {
        h.x += h.vx;
        h.y += h.vy;
        if (h.y < -16) {
          h.y = height + 16;
          h.x = Math.random() * width;
        }
        drawHeart(h.x, h.y, h.size, h.alpha);
      }

      for (const d of redDust) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -10) {
          d.y = height + 10;
          d.x = Math.random() * width;
        }
        ctx.fillStyle = `rgba(255, 142, 170, ${d.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of rosePetals) {
        p.x += p.vx + Math.sin(p.y * 0.01) * 0.16;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > height + 16) {
          p.y = -16;
          p.x = Math.random() * width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = `rgba(160, 0, 34, ${p.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.48, p.size * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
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

export function HeartSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="heart"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#120006] via-[#380010] to-[#120006] px-4 py-20 text-center"
    >
      {/* Soft crimson atmospheric lighting & delicate reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,0,27,0.34)_0%,rgba(56,0,16,0.22)_42%,rgba(18,0,6,0.94)_80%)]"
      />

      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { opacity: [0.28, 0.46, 0.28], scale: [0.97, 1.04, 0.97] }
        }
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#D20A3A]/25 blur-[115px] sm:h-[30rem] sm:w-[30rem]"
      />

      <CrimsonRomanceAmbient />

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.9 }}
        className="relative z-10 flex max-w-4xl flex-col items-center"
      >
        <span className="mb-4 text-[11px] uppercase tracking-[0.32em] text-[#FF8EAA]/85">
          Chapter III — The Heart
        </span>

        {/* Dark burgundy translucent container with thin crimson border */}
        <div className="relative flex items-center justify-center rounded-3xl border border-[#A00022]/40 bg-[#22000a]/65 p-3 shadow-[0_0_80px_rgba(139,0,27,0.45)] backdrop-blur-sm sm:p-6">
          <AsciiHeartCanvas
            cols={76}
            rows={40}
            fontSize={11}
            showDigitalRain
            bpm={64}
            theme="meltingCrimson"
            className="drop-shadow-[0_0_28px_rgba(210,10,58,0.55)]"
          />
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: 0.2 }}
          className="mt-8 font-serif text-3xl font-semibold tracking-[0.2em] text-[#FFF5F5] drop-shadow-[0_0_22px_rgba(210,10,58,0.55)] sm:text-5xl"
        >
          I LOVE YOU
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, delay: 0.45 }}
          className="mt-3 font-serif text-lg italic text-[#FF8EAA]/90 drop-shadow-[0_0_12px_rgba(139,0,27,0.45)] sm:text-2xl"
        >
          You&apos;re my sweetest obsession.
        </motion.p>
      </motion.div>
    </section>
  );
}
