"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { AmbientParticles } from "@/components/AmbientParticles";
import { FloatingNav } from "@/components/FloatingNav";
import { OpeningSection } from "@/components/sections/OpeningSection";
import { romanticAudio } from "@/lib/audioEngine";
import type { SectionId } from "@/types/ascii";

const EyesSection = dynamic(
  () => import("@/components/sections/EyesSection").then((m) => m.EyesSection),
  { ssr: false }
);
const MemorySection = dynamic(
  () => import("@/components/sections/MemorySection").then((m) => m.MemorySection),
  { ssr: false }
);
const HeartSection = dynamic(
  () => import("@/components/sections/HeartSection").then((m) => m.HeartSection),
  { ssr: false }
);
const MessageSection = dynamic(
  () => import("@/components/sections/MessageSection").then((m) => m.MessageSection),
  { ssr: false }
);
const FinalSection = dynamic(
  () => import("@/components/sections/FinalSection").then((m) => m.FinalSection),
  { ssr: false }
);

const SECTION_IDS: SectionId[] = [
  "opening",
  "eyes",
  "memory",
  "heart",
  "message",
  "final",
];

export default function HomePage() {
  const [hasStarted, setHasStarted] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("opening");
  const [isMuted, setIsMuted] = useState(true);
  const [experienceKey, setExperienceKey] = useState(0);

  useEffect(() => {
    return () => {
      romanticAudio.dispose();
    };
  }, []);

  useEffect(() => {
    if (!hasStarted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SectionId);
          }
        }
      },
      { threshold: 0.4 }
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [hasStarted, experienceKey]);

  const scrollToSection = useCallback((id: SectionId) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleOpenSurprise = useCallback(() => {
    setHasStarted(true);
    romanticAudio.setMuted(false);
    romanticAudio.start();
    setIsMuted(false);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const muted = romanticAudio.toggleMute();
    setIsMuted(muted);
  }, []);

  const handleReplay = useCallback(() => {
    setExperienceKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setActiveSection("opening");
  }, []);

  return (
    <main className="relative min-h-screen w-full bg-[#050306] text-pink-50">
      <AmbientParticles density={34} />

      <FloatingNav
        activeSection={activeSection}
        onNavigate={scrollToSection}
        isMuted={isMuted}
        onToggleAudio={handleToggleAudio}
        hasStarted={hasStarted}
      />

      <div key={experienceKey} className="relative z-10">
        <OpeningSection
          onOpenSurprise={handleOpenSurprise}
          onContinue={() => scrollToSection("eyes")}
        />

        <AnimatePresence>
          {hasStarted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9 }}
            >
              <EyesSection />
              <MemorySection />
              <HeartSection />
              <MessageSection />
              <FinalSection onReplay={handleReplay} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
