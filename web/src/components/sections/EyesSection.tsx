"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Eye } from "lucide-react";

export function EyesSection() {
  return (
    <section
      id="eyes"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#050306] via-[#12040a] to-[#050306] px-4 py-20 sm:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.9 }}
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-pink-500/25 bg-pink-950/30 px-4 py-1.5 text-[11px] uppercase tracking-[0.28em] text-pink-300">
          <Eye className="h-3.5 w-3.5" />
          Chapter I — The Eyes
        </span>

        <div className="relative w-full overflow-hidden rounded-2xl border border-pink-500/25 bg-[#050306]/90 p-3 shadow-[0_0_55px_rgba(180,25,85,0.24)] sm:p-5">
          <div className="relative mx-auto aspect-[510/180] w-full overflow-hidden rounded-xl bg-black">
            <Image
              src="/photos/eye-2027.jpg"
              alt="The eyes"
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 896px"
              className="object-contain"
              priority
            />
          </div>
        </div>

        <blockquote className="mt-9 max-w-2xl text-center font-serif text-xl italic leading-relaxed text-pink-50/95 drop-shadow-[0_0_16px_rgba(255,77,148,0.28)] sm:text-3xl">
          “Sometimes, eyes say everything that words cannot.”
        </blockquote>
      </motion.div>
    </section>
  );
}
