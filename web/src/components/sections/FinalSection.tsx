"use client";

import React from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { CrimsonCelebrationCanvas } from "@/components/final/CrimsonCelebrationCanvas";
import { CrimsonHeart2027 } from "@/components/final/CrimsonHeart2027";

interface FinalSectionProps {
  onReplay: () => void;
}

export function FinalSection({ onReplay }: FinalSectionProps) {
  return (
    <section
      id="final"
      className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#190009] via-[#3D0013] to-[#190009] px-4 pt-20 pb-20 text-center lg:pb-10"
    >
      {/* Layered crimson/ruby depth illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(181,18,53,0.34)_0%,rgba(139,0,27,0.2)_35%,rgba(25,0,9,0.92)_75%)]"
      />

      {/* Cinematic background fireworks & floating edge balloons */}
      <CrimsonCelebrationCanvas />

      <div />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 1.0 }}
        className="relative z-10 flex max-w-2xl flex-col items-center"
      >
        <CrimsonHeart2027 />

        {/* Subtle light reflection behind main heading */}
        <div className="relative mt-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 mx-auto h-20 w-72 rounded-full bg-[#B51235]/25 blur-2xl"
          />
          <h2 className="font-serif text-3xl font-semibold leading-tight tracking-[0.18em] text-[#FFF5F5] drop-shadow-[0_0_22px_rgba(255,209,138,0.35)] sm:text-5xl">
            FOREVER STARTS
            <br />
            WITH US.
          </h2>
        </div>

        <p className="mt-4 font-serif text-xl italic text-[#FFD18A]/90 drop-shadow-[0_0_12px_rgba(181,18,53,0.45)] sm:text-2xl">
          I&apos;ll always be beside you. ❤️
        </p>

        <motion.button
          type="button"
          onClick={onReplay}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="mt-10 inline-flex items-center gap-2 rounded-full border border-[#FFD18A]/45 bg-gradient-to-r from-[#8B001B]/80 via-[#B51235]/80 to-[#8B001B]/80 px-7 py-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFF5F5] shadow-[0_0_28px_rgba(181,18,53,0.48)] transition hover:border-[#FFD18A] hover:shadow-[0_0_38px_rgba(255,209,138,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD18A]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#FFD18A]" />
          Replay Experience
        </motion.button>
      </motion.div>

      <footer className="relative z-10 mt-12 text-xs tracking-[0.18em] text-[#FFF5F5]/65">
        Created with love — Samapti Sahoo.
      </footer>
    </section>
  );
}
