"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";

export function MemorySection() {
  return (
    <section
      id="memory"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#050306] via-[#1c0610] to-[#050306] px-4 py-20 sm:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.9 }}
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-pink-500/25 bg-pink-950/30 px-4 py-1.5 text-[11px] uppercase tracking-[0.28em] text-pink-300">
          <Heart className="h-3.5 w-3.5 fill-pink-400/50 text-pink-400" />
          Chapter II — Our Memory
        </span>

        <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-pink-500/30 bg-[#050306] shadow-[0_0_60px_rgba(255,46,85,0.22)] sm:max-w-lg">
          <div className="relative aspect-[3/4] w-full">
            <Image
              src="/photos/together-2027.jpg"
              alt="Both of us together"
              fill
              unoptimized
              sizes="(max-width: 640px) 92vw, 512px"
              className="object-contain"
              priority
            />
          </div>
        </div>

        <blockquote className="mt-9 text-center font-serif text-xl italic text-pink-50/95 drop-shadow-[0_0_16px_rgba(255,77,148,0.28)] sm:text-3xl">
          “One picture. A thousand memories.”
        </blockquote>
      </motion.div>
    </section>
  );
}
