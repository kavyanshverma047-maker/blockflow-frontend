"use client";

import React, { useEffect } from "react";
import Navbar from "../../components/Navbar";
import { motion, useAnimation, AnimatePresence } from "framer-motion";

/**
 * /src/app/bots/page.tsx
 * Sexy, high-fidelity "Trading Bots — Coming Soon"
 * - Hybrid: Apple-keynote elegance + tasteful cinematic accents
 * - Optimized for smooth motion (transform & opacity only -> GPU compositing)
 * - Uses Navbar from src/components/Navbar.tsx
 *
 * Notes:
 * - Tailwind CSS + Framer Motion only
 * - Animations use `will-change: transform, opacity` to hint GPU
 * - Avoids heavy continuous CSS blur/box-shadow updates to keep 60fps feel
 *
 * Paste into: /src/app/bots/page.tsx
 */

export default function Page() {
  const overlay = useAnimation();
  const hero = useAnimation();
  const aurora = useAnimation();
  const floatAnim = useAnimation();
  const shimmer = useAnimation();
  const headingPulse = useAnimation();

  useEffect(() => {
    (async () => {
      // initial cinematic overlay fade
      await overlay.start({
        opacity: [1, 0],
        transition: { duration: 0.7, ease: "easeInOut" },
      });

      // hero entry: subtle lift + fade
      hero.start({
        opacity: [0, 1],
        y: [26, 0],
        transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
      });

      // aurora: slow, continuous linear drift (no ease to feel fluid)
      aurora.start({
        x: [0, 28, 0],
        y: [0, -8, 0],
        transition: { repeat: Infinity, duration: 18, ease: "linear" },
      });

      // floating card: gentle loop using transform only
      floatAnim.start({
        y: [0, -10, 0],
        transition: { repeat: Infinity, duration: 7.5, ease: "easeInOut" },
      });

      // shimmer sweep for heading: linear, subtle
      shimmer.start({
        x: [-360, 880],
        transition: { repeat: Infinity, duration: 9.6, ease: "linear", delay: 0.9 },
      });

      // heading pulse (tiny scale) to create life
      headingPulse.start({
        scale: [1, 1.005, 1],
        transition: { repeat: Infinity, duration: 6.8, ease: "easeInOut" },
      });
    })();
  }, []);

  // small reusable style objects to enforce GPU compositing
  const gpuStyle: React.CSSProperties = { willChange: "transform, opacity" };

  return (
    <div className="min-h-screen w-full bg-[#F9FAFB] text-gray-900 relative overflow-hidden">
      {/* Navbar */}
      <Navbar />

      {/* BACKGROUND: daylight gradient + subtle auroras */}
      <div aria-hidden className="absolute inset-0 -z-20 pointer-events-none">
        {/* base soft gradient */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#F9FAFB] via-[#EEF2FF] to-white -z-20" />

        {/* left aurora blob — optimized: small blur, higher opacity, transform-only animation */}
        <motion.div
          animate={aurora}
          initial={{ x: 0, y: 0 }}
          style={{
            ...gpuStyle,
          }}
          className="absolute -left-64 -top-64 w-[760px] h-[760px] rounded-full"
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 9999,
              background:
                "radial-gradient(closest-side, rgba(99,102,241,0.16) 0%, rgba(79,70,229,0.06) 30%, rgba(255,255,255,0) 72%)",
              filter: "blur(56px)",
              transform: "translateZ(0)",
              opacity: 0.94,
            }}
          />
        </motion.div>

        {/* right aurora blob */}
        <motion.div
          animate={aurora}
          initial={{ x: 0, y: 0 }}
          style={{
            ...gpuStyle,
          }}
          className="absolute -right-64 -bottom-64 w-[720px] h-[720px] rounded-full"
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 9999,
              background:
                "radial-gradient(closest-side, rgba(6,182,212,0.14) 0%, rgba(34,211,238,0.04) 30%, rgba(255,255,255,0) 72%)",
              filter: "blur(48px)",
              transform: "translateZ(0)",
              opacity: 0.9,
            }}
          />
        </motion.div>

        {/* faint reflective frosts — small blur so GPU handles it better */}
        <motion.div
          animate={{ opacity: [0.7, 1, 0.7], y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 14, ease: "easeInOut" }}
          className="absolute inset-0 -z-20 pointer-events-none"
          style={{ transform: "translateZ(0)" }}
        >
          <div className="absolute top-28 left-20 w-56 h-56 rounded-2xl" style={{ filter: "blur(30px)", background: "rgba(255,255,255,0.22)" }} />
          <div className="absolute top-80 right-20 w-44 h-44 rounded-2xl" style={{ filter: "blur(22px)", background: "rgba(255,255,255,0.18)" }} />
        </motion.div>
      </div>

      {/* MAIN HERO */}
      <main className="relative z-10 flex items-center justify-center min-h-screen px-6">
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          animate={hero}
          className="w-full max-w-6xl text-center py-24 md:py-32 lg:py-36"
        >
          {/* frosted card container: transform-only float and subtle hover */}
          <motion.div
            animate={floatAnim}
            whileHover={{ scale: 1.008, translateY: -6 }}
            style={{ ...gpuStyle }}
            className="mx-auto rounded-3xl backdrop-blur-xl bg-white/76 border border-gray-100 p-8 md:p-12 lg:p-14 shadow-[0_28px_56px_rgba(16,24,40,0.06)] relative overflow-hidden"
          >
            {/* subtle glass flare (static element; rendered once) */}
            <div
              className="absolute -top-10 -left-10 w-72 h-72 rounded-2xl pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 28% 28%, rgba(255,255,255,0.95), rgba(255,255,255,0.12) 36%, rgba(255,255,255,0) 72%)",
                filter: "blur(34px)",
                mixBlendMode: "overlay",
                transform: "translateZ(0)",
              }}
            />

            {/* delicate internal border for depth */}
            <div
              className="absolute inset-6 rounded-2xl pointer-events-none"
              style={{
                border: "1px solid rgba(255,255,255,0.5)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6)",
              }}
            />

            {/* shallow rotating ring behind content (low-impact blur) */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 32, ease: "linear" }}
              className="absolute -top-28 -left-28 w-[420px] h-[420px] rounded-full pointer-events-none"
              style={{
                transform: "translateZ(0)",
                opacity: 0.42,
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 9999,
                  background:
                    "conic-gradient(from 140deg, rgba(79,70,229,0.04), rgba(6,182,212,0.03), rgba(255,255,255,0.01))",
                  filter: "blur(12px)",
                }}
              />
            </motion.div>

            {/* CONTENT: safety padding prevents letter clipping */}
            <div className="relative z-10 px-4 md:px-8 lg:px-12 py-8 md:py-10 lg:py-12">
              <div className="mx-auto max-w-3xl">
                {/* HEADING area */}
                <div className="relative inline-block">
                  <motion.h1
                    animate={headingPulse}
                    style={{ ...gpuStyle }}
                    className="text-4xl md:text-6xl lg:text-7xl font-extrabold leading-tight tracking-tight"
                  >
                    {/* Gradient text with clipping-safe spacing */}
                    <span
                      style={{
                        background:
                          "linear-gradient(90deg, #4F46E5 0%, #7C3AED 26%, #06B6D4 100%)",
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        color: "transparent",
                        display: "inline-block",
                        paddingRight: 8,
                        transform: "translateZ(0)",
                      }}
                    >
                      Trading Bots —
                    </span>
                    <span
                      style={{
                        background:
                          "linear-gradient(90deg, #06B6D4 0%, #4F46E5 60%, #7C3AED 100%)",
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        color: "transparent",
                        display: "inline-block",
                        transform: "translateZ(0)",
                      }}
                    >
                      {" "}
                      Coming Soon
                    </span>
                  </motion.h1>

                  {/* shimmer sweep — transform-only movement */}
                  <motion.div
                    animate={shimmer}
                    initial={{ x: -360 }}
                    style={{ ...gpuStyle }}
                    className="absolute inset-0 pointer-events-none"
                  >
                    <div
                      style={{
                        width: 360,
                        height: "160%",
                        transform: "rotate(6deg)",
                        background:
                          "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.28) 44%, rgba(255,255,255,0) 72%)",
                        filter: "blur(8px)",
                        mixBlendMode: "overlay",
                        opacity: 0.8,
                        transformStyle: "preserve-3d",
                      }}
                    />
                  </motion.div>
                </div>

                {/* subtitle */}
                <p className="mt-6 text-gray-600 text-base md:text-lg leading-relaxed">
                  AI-driven automation meets precision trading. Deploy adaptive strategies, autoscale
                  positions, and monitor performance — all from a single elegant interface.
                </p>
              </div>

              {/* ACTIONS */}
              <div className="mt-8 flex flex-col md:flex-row items-center justify-center gap-4">
                {/* Primary: Join Waitlist */}
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ ...gpuStyle, minWidth: 160 }}
                  className="relative inline-flex items-center justify-center px-6 py-3 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white font-semibold shadow-md transition"
                >
                  <span style={{ position: "relative", zIndex: 2 }}>Join Waitlist</span>

                  {/* subtle radial trail (low-impact visual) */}
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 9999,
                      boxShadow: "0 12px 36px rgba(6,182,212,0.09)",
                      opacity: 1,
                      zIndex: 1,
                      pointerEvents: "none",
                    }}
                  />
                </motion.button>

                {/* Secondary: Learn More */}
                <motion.button
                  whileHover={{ scale: 1.04, translateY: -2 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ ...gpuStyle, minWidth: 140 }}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-full border border-gray-200 text-gray-700 font-medium bg-white/60 hover:bg-white/70 transition"
                >
                  Learn More
                </motion.button>
              </div>

              {/* FEATURE CHIPS */}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {["Backtest Engine", "Paper & Live Modes", "Risk Controls", "Strategy Marketplace"].map((t) => (
                  <motion.div
                    key={t}
                    whileHover={{ scale: 1.04 }}
                    style={{ ...gpuStyle, minWidth: 110 }}
                    className="px-3 py-2 rounded-lg bg-white/88 border border-gray-200 shadow-sm text-gray-700 text-xs text-center"
                  >
                    {t}
                  </motion.div>
                ))}
              </div>

              {/* divider & CTA note */}
              <div className="mt-8 max-w-2xl mx-auto">
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-gray-200/30 to-transparent rounded-sm" />
                <div className="mt-4 text-sm text-gray-600 flex items-center justify-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full" style={{ background: "#4F46E5", opacity: 0.6 }} />
                  <span>Beta sign-ups opening soon — priority for early testers.</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.section>
      </main>

      {/* OVERLAY (initial cinematic fade) */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 1 }}
          animate={overlay}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-white pointer-events-none"
          style={{ willChange: "opacity" }}
        />
      </AnimatePresence>
    </div>
  );
}

