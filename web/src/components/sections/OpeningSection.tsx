"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Gift, Play, RotateCcw, Sparkles } from "lucide-react";
import { AsciiHeartCanvas } from "@/components/AsciiHeartCanvas";

interface OpeningSectionProps {
  onOpenSurprise: () => void;
  onContinue?: () => void;
}

export function OpeningSection({ onOpenSurprise, onContinue }: OpeningSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsManualPlay, setNeedsManualPlay] = useState(false);

  const startVideoPlayback = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setNeedsManualPlay(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setNeedsManualPlay(true);
        });
    }
  };

  const handleOpenClick = () => {
    if (isOpening || isOpened) return;
    setIsOpening(true);
    onOpenSurprise();

    // Trigger gift-opening animation, then reveal & play the supplied video
    window.setTimeout(() => {
      setIsOpened(true);
      setIsOpening(false);
      window.setTimeout(() => {
        startVideoPlayback();
      }, 120);
    }, 650);
  };

  const handlePlayOrReplay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.ended) {
      vid.currentTime = 0;
    }
    const p = vid.play();
    if (p !== undefined) {
      p.then(() => {
        setIsPlaying(true);
        setNeedsManualPlay(false);
      }).catch(() => {
        setNeedsManualPlay(true);
      });
    }
  };

  return (
    <section
      id="opening"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#050306] px-4 py-12 text-center"
    >
      {/* Subtle radial burgundy-pink aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(130,18,58,0.24)_0%,rgba(5,3,6,0.96)_65%)]"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        <p className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.35em] text-pink-300/85 sm:text-sm">
          <Sparkles className="h-3.5 w-3.5 text-pink-400" />
          A Little Surprise For You
          <Sparkles className="h-3.5 w-3.5 text-pink-400" />
        </p>

        <AnimatePresence mode="wait">
          {!isOpened ? (
            <motion.div
              key="gift-closed"
              initial={{ opacity: 0, y: 20 }}
              animate={
                isOpening
                  ? { opacity: 0, scale: 1.12, filter: "brightness(1.4)" }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="flex flex-col items-center"
            >
              <div className="relative my-2 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute h-56 w-56 rounded-full bg-pink-600/20 blur-3xl sm:h-72 sm:w-72"
                />
                <AsciiHeartCanvas
                  cols={58}
                  rows={28}
                  fontSize={10}
                  bpm={66}
                  className="drop-shadow-[0_0_24px_rgba(255,77,148,0.45)]"
                />
              </div>

              <h1 className="mt-4 font-serif text-3xl font-semibold tracking-[0.14em] text-white drop-shadow-[0_0_20px_rgba(255,220,235,0.35)] sm:text-5xl">
                HAPPY NEW YEAR 2027
              </h1>

              <motion.button
                type="button"
                onClick={handleOpenClick}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="mt-9 inline-flex items-center gap-2.5 rounded-full border border-pink-400/55 bg-gradient-to-r from-[#4a0e23] via-[#7a163b] to-[#4a0e23] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.24em] text-pink-50 shadow-[0_0_32px_rgba(255,77,148,0.42)] transition hover:border-pink-300 hover:shadow-[0_0_46px_rgba(255,77,148,0.68)] focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 sm:text-sm"
              >
                <Gift className="h-4 w-4 text-pink-200" />
                Open Your Gift ♡
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="gift-revealed"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
              className="flex w-full flex-col items-center"
            >
              <h1 className="mb-5 font-serif text-2xl font-semibold tracking-[0.14em] text-white drop-shadow-[0_0_20px_rgba(255,220,235,0.35)] sm:text-4xl">
                HAPPY NEW YEAR 2027
              </h1>

              {/* Responsive, uncropped HTML5 video revealed after gift opens */}
              <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-pink-500/35 bg-black/90 p-2 shadow-[0_0_55px_rgba(255,77,148,0.28)] sm:p-3">
                <video
                  ref={videoRef}
                  src="/videos/new-year-2027.mp4"
                  playsInline
                  controls
                  preload="metadata"
                  onPlay={() => {
                    setIsPlaying(true);
                    setNeedsManualPlay(false);
                  }}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  className="mx-auto max-h-[65vh] w-full rounded-xl bg-black object-contain"
                />

                {needsManualPlay && !isPlaying && (
                  <div className="mt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={handlePlayOrReplay}
                      className="inline-flex items-center gap-2 rounded-full border border-pink-400/50 bg-pink-950/60 px-5 py-2 text-xs font-medium uppercase tracking-[0.2em] text-pink-100 transition hover:bg-pink-900/70"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Play Surprise Video
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayOrReplay}
                  className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-black/60 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-pink-200 transition hover:border-pink-400/60 hover:bg-pink-950/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay Video
                </button>

                {onContinue && (
                  <button
                    type="button"
                    onClick={onContinue}
                    className="inline-flex items-center gap-2 rounded-full border border-pink-400/50 bg-gradient-to-r from-[#4a0e23] to-[#7a163b] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-pink-50 shadow-[0_0_24px_rgba(255,77,148,0.32)] transition hover:border-pink-300"
                  >
                    Continue
                    <ChevronDown className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
