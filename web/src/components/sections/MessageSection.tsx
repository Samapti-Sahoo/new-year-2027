"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";

const PARAGRAPHS = [
  "Another year begins, and I wish you nothing but happiness, success, and endless opportunities.",
  "Keep chasing your dreams. Keep believing in yourself.",
  "No matter how difficult life becomes, remember that I'll always be there for you.",
  "I'll stand beside you, support you, and cheer for every little achievement of yours.",
  "Be successful in life, follow your dreams, and never stop smiling.",
  "You deserve all the beautiful things this world has to offer.",
];

export function MessageSection() {
  const [videoReady, setVideoReady] = useState(false);

  return (
    <section
      id="message"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#050306] px-5 py-24 text-center sm:px-8"
    >
      {/* Wish & memory video playing softly behind the New Year 2027 message */}
      <video
        src="/videos/wish.mp4"
        autoPlay
        loop
        muted
        playsInline
        onCanPlay={() => setVideoReady(true)}
        onError={() => setVideoReady(false)}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          videoReady ? "opacity-30" : "opacity-0"
        }`}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050306]/90 via-[#260714]/75 to-[#050306]/95"
      />

      <div className="relative z-10 mx-auto max-w-3xl">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="mb-4 inline-block text-[11px] uppercase tracking-[0.34em] text-pink-300/80"
        >
          Chapter IV — A Wish For You
        </motion.span>

        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9 }}
          className="mb-12 font-serif text-3xl font-semibold tracking-[0.16em] text-white drop-shadow-[0_0_25px_rgba(255,150,200,0.45)] sm:text-5xl"
        >
          HAPPY NEW YEAR 2027
        </motion.h2>

        <div className="space-y-6 rounded-3xl border border-pink-500/20 bg-black/50 p-6 shadow-[0_0_60px_rgba(90,10,40,0.35)] backdrop-blur-md sm:p-10">
          {PARAGRAPHS.map((line, index) => (
            <motion.p
              key={line}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.8, delay: index * 0.14 }}
              className="font-serif text-lg leading-relaxed text-pink-50/90 sm:text-2xl sm:leading-relaxed"
            >
              {line}
            </motion.p>
          ))}
        </div>
      </div>
    </section>
  );
}
