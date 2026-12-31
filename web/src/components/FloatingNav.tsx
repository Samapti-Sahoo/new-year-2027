"use client";

import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { SectionId } from "@/types/ascii";

interface FloatingNavProps {
  activeSection: SectionId;
  onNavigate: (id: SectionId) => void;
  isMuted: boolean;
  onToggleAudio: () => void;
  hasStarted: boolean;
}

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "opening", label: "Surprise" },
  { id: "eyes", label: "The Eyes" },
  { id: "memory", label: "Our Memory" },
  { id: "heart", label: "The Heart" },
  { id: "message", label: "2027" },
  { id: "final", label: "Forever" },
];

export function FloatingNav({
  activeSection,
  onNavigate,
  isMuted,
  onToggleAudio,
  hasStarted,
}: FloatingNavProps) {
  return (
    <>
      {/* Persistent Audio Toggle */}
      <button
        type="button"
        onClick={onToggleAudio}
        aria-label={isMuted ? "Unmute background music" : "Mute background music"}
        className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-full border border-pink-500/30 bg-black/70 px-3.5 py-2 text-xs font-medium text-pink-100 backdrop-blur-md transition hover:border-pink-400/60 hover:bg-pink-950/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
      >
        {isMuted ? (
          <VolumeX className="h-4 w-4 text-pink-300" />
        ) : (
          <Volume2 className="h-4 w-4 text-pink-400 animate-pulse" />
        )}
        <span className="hidden sm:inline">{isMuted ? "Sound Off" : "Sound On"}</span>
      </button>

      {/* Desktop Side Rail Navigation */}
      {hasStarted && (
        <nav
          aria-label="Section navigation"
          className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex"
        >
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onNavigate(sec.id)}
                className="group flex items-center gap-2.5 text-right focus:outline-none"
              >
                <span
                  className={`text-[11px] uppercase tracking-[0.2em] transition-all ${
                    active
                      ? "text-pink-300 opacity-100"
                      : "text-zinc-400 opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {sec.label}
                </span>
                <span
                  className={`block rounded-full transition-all ${
                    active
                      ? "h-2.5 w-2.5 bg-pink-400 shadow-[0_0_10px_#ff4d94]"
                      : "h-2 w-2 bg-zinc-600 group-hover:bg-pink-300"
                  }`}
                />
              </button>
            );
          })}
        </nav>
      )}

      {/* Mobile / Tablet Bottom Pill Navigation */}
      {hasStarted && (
        <nav
          aria-label="Mobile section navigation"
          className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-pink-500/25 bg-black/80 px-3 py-1.5 backdrop-blur-md lg:hidden"
        >
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onNavigate(sec.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? "bg-pink-500/25 text-pink-200 shadow-[0_0_12px_rgba(255,77,148,0.35)]"
                    : "text-zinc-400 hover:text-pink-200"
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
