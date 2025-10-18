"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useAnimation, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from "recharts";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar"; // keep if you have this; otherwise replace with your header

/**
 * Blockflow — Full homepage (merged)
 * Theme: Soft Silver + Indigo (Apple keynote realism)
 * Notes:
 * - Install: npm i framer-motion
 * - Tailwind/global CSS expected (globals.css)
 */

/* =========================
   Palette & small helpers
   ========================= */
const PALETTE = {
  bg: "#f6f7f9",
  indigo: "#4F46E5",
  silver: "#EEF2FF",
  muted: "#64748b",
  subtleBorder: "rgba(15,23,42,0.06)",
  slateText: "#0f1724",
  softText: "#475569",
};

function formatCompact(n: number) {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(0) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

function useCountUp(to: number, opts?: { duration?: number; decimals?: number }) {
  const duration = opts?.duration ?? 2000;
  const decimals = opts?.decimals ?? 0;
  const [value, setValue] = useState<number>(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    function step(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      const cur = from + (to - from) * progress;
      setValue(Number(cur.toFixed(decimals)));
      if (progress < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, decimals]);
  return value;
}

/* =========================
   Dev flags default (must be above Page)
   ========================= */
type DevFlags = {
  DEBUG_VISUALS: boolean;
  LOW_POWER_MODE: boolean;
  SHOW_HIRES_ATM: boolean;
  CINEMATIC_INTRO: boolean;
};

const DEFAULT_DEV: DevFlags = {
  DEBUG_VISUALS: false,
  LOW_POWER_MODE: false,
  SHOW_HIRES_ATM: false,
  CINEMATIC_INTRO: true,
};

/* =========================
   Global Styles (scoped)
   ========================= */
function GlobalInlineStyles() {
  return (
    <style>{`
      /* Soft silver + indigo chrome sweep */
      .chrome-sweep {
        background-image: linear-gradient(90deg, ${PALETTE.indigo}, rgba(79,70,229,0.7));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        background-size: 300% 100%;
        animation: chromeSweep 9s linear infinite;
      }
      @keyframes chromeSweep {
        0% { background-position: 200% center; }
        50% { background-position: -20% center; }
        100% { background-position: 200% center; }
      }
      .frosted-card {
        background: linear-gradient(180deg, rgba(255,255,255,0.9), rgba(246,246,248,0.9));
        backdrop-filter: blur(8px) saturate(120%);
        -webkit-backdrop-filter: blur(8px) saturate(120%);
        border: 1px solid rgba(255,255,255,0.6);
      }
      .small-chrome {
        background: linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.18), rgba(255,255,255,0.02));
        mix-blend-mode: overlay;
        pointer-events: none;
        animation: ambientSweep 8s linear infinite;
      }
      @keyframes ambientSweep {
        0% { transform: translateX(-120%); opacity: 0; }
        20% { opacity: 0.06; }
        50% { transform: translateX(0%); opacity: 0.12; }
        100% { transform: translateX(120%); opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .chrome-sweep, .small-chrome { animation: none !important; }
      }
    `}</style>
  );
}

/* =========================
   MiniSpark (deterministic)
   ========================= */
function MiniSpark({ data = [] }: { data?: number[] }) {
  const [animatedData, setAnimatedData] = useState<number[]>(data);

  // Normalize sparkline data for visible depth
  if (!data || data.length < 2)
    return <div className="w-[70px] h-[35px] bg-slate-100 rounded" />;

  const min = Math.min(...animatedData);
  const max = Math.max(...animatedData);
  const range = max - min || 1;
  const normalized = animatedData.map((p, i) => ({
    i,
    p: ((p - min) / range) * 100,
  }));

  const isUp = animatedData[animatedData.length - 1] >= animatedData[0];

  // Animate shimmer movement (simulated live feel)
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimatedData((prev) =>
        prev.map((v, i) =>
          i < prev.length - 1 ? prev[i + 1] : v + (Math.random() - 0.5) * 0.1
        )
      );
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-[70px] h-[35px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={normalized}>
          <defs>
            <linearGradient id={`grad-${isUp ? "up" : "down"}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isUp ? "#22c55e" : "#ef4444"} stopOpacity={0.9} />
              <stop offset="100%" stopColor={isUp ? "#22c55e" : "#ef4444"} stopOpacity={0.2} />
            </linearGradient>
          </defs>

          <YAxis hide domain={[0, 100]} />
            <Tooltip content={() => <div />} />
          <Line
            type="monotone"
            dataKey="p"
            stroke={`url(#grad-${isUp ? "up" : "down"})`}
            strokeWidth={1.6}
            dot={false}
            isAnimationActive={true}
            animationDuration={1000}
            animationEasing="ease-in-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}


/* =========================
   RegulatorCard — cinematic (must be OUTSIDE Page)
   ========================= */
function RegulatorCard({ markets }: { markets?: any[] }) {
  const [verifying, setVerifying] = useState(false);
  const [ratio, setRatio] = useState(1.018);
  const [hash, setHash] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [introPlayed, setIntroPlayed] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    const now = new Date();
    setLastUpdated(now.toLocaleString());
    setHash(`0x${Math.floor(performance.now()).toString(16).slice(-8)}`);
    const t = setTimeout(() => setIntroPlayed(true), 500);
    return () => clearTimeout(t);
  }, []);

  async function refreshSnapshot() {
    if (verifying) return;
    setVerifying(true);
    setHash(null);
    const start = performance.now();
    const duration = 900;
    const target = +(ratio + 0.002).toFixed(3);
    return new Promise<void>((res) => {
      function tick(now: number) {
        const p = Math.min((now - start) / duration, 1);
        const cur = +(ratio + (target - ratio) * p).toFixed(3);
        setRatio(cur);
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          setHash(`0x${Math.floor(performance.now()).toString(16).slice(-8)}`);
          setLastUpdated(new Date().toLocaleString());
          setVerifying(false);
          res();
        }
      }
      requestAnimationFrame(tick);
    });
  }

  function handleRefresh() {
    setRippleKey((k) => k + 1);
    refreshSnapshot();
  }

  const nodes = [
    { id: "n1", x: 18, y: 34, colorFrom: "#BFDBFE", colorTo: "#A78BFA" },
    { id: "n2", x: 62, y: 22, colorFrom: "#C7D2FE", colorTo: "#A5B4FC" },
    { id: "n3", x: 80, y: 62, colorFrom: "#E0E7FF", colorTo: "#C7D2FE" },
    { id: "n4", x: 40, y: 72, colorFrom: "#F0F9FF", colorTo: "#C7D2FE" },
  ];

  return (
    <div className="relative">
      <style>{`
        .reg-card { background: linear-gradient(180deg, rgba(211, 195, 195, 0.95), rgba(203, 203, 228, 0.95)); backdrop-filter: blur(6px) saturate(120%); -webkit-backdrop-filter: blur(6px) saturate(120%); border-radius: 16px; }
        .node-trail { filter: blur(6px); opacity: 0.22; mix-blend-mode: screen; }
        .pulse-dot { box-shadow: 0 8px 24px rgba(79,70,229,0.08); }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.995 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
        whileHover={{ scale: 1.01, y: -2 }}
        className="reg-card p-4 shadow-lg relative overflow-hidden border"
        style={{ borderColor: PALETTE.subtleBorder }}
        role="region"
        aria-label="Regulator node map and proof of reserves"
      >
        {/* chrome overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -left-20 -top-24 w-[240px] h-[240px] rounded-2xl small-chrome" style={{ opacity: 0.08, transform: "rotate(10deg)" }} />
        </div>

        {/* header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold" style={{ color: "#6366F1" }}>Live Regulator Node Map</div>
            <div className="text-[13px]" style={{ color: PALETTE.softText }}>Hybrid compliance feed — demo telemetry</div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="relative inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium shadow-sm"
              style={{ background: "linear-gradient(90deg, #C7D2FE, #EEF2FF)", color: "#0f1724" }}
            >
              <span>{verifying ? "Verifying…" : "Refresh Snapshot"}</span>
              <span key={rippleKey} className="absolute inset-0 flex items-center justify-center">
                <motion.span
                  initial={{ scale: 0.6, opacity: 0.26 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                  className="mini-ripple"
                  style={{ width: 12, height: 12, background: "rgba(255,255,255,0.6)", borderRadius: 999 }}
                />
              </span>
            </button>
            <div className="text-xs" style={{ color: PALETTE.muted }}>● <span className="ml-1">Connected</span></div>
          </div>
        </div>

        {/* content */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          {/* Node map */}
          <div className="relative rounded-lg p-3" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(250,250,252,0.98))", border: `1px solid ${PALETTE.subtleBorder}` }}>
            <div className="relative w-full h-40 rounded-lg overflow-hidden">
              <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 30% 25%, rgba(99,102,241,0.04), transparent 20%), radial-gradient(circle at 80% 75%, rgba(204,211,255,0.03), transparent 22%)" }} />

              {/* central node */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={introPlayed ? { scale: [0.9, 1.06, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
              >
                <div style={{ width: 56, height: 56, borderRadius: 999, background: "radial-gradient(circle at 30% 25%, rgba(99,102,241,0.95), rgba(226,232,255,0.95))", boxShadow: "0 10px 40px rgba(79,70,229,0.06)" }} />
                <div className="absolute" style={{ width: 120, height: 120, borderRadius: 999, background: "radial-gradient(circle, rgba(99,102,241,0.12), rgba(226,232,255,0.02) 40%)", filter: "blur(14px)" }} />
              </motion.div>

              {/* orbiting nodes */}
              {nodes.map((n, idx) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + idx * 0.12, duration: 0.7 }}
                  className="absolute"
                  style={{ left: `${n.x}%`, top: `${n.y}%`, transformOrigin: "center" }}
                >
                  <div className="node-trail absolute -inset-2 rounded-full" style={{ background: `radial-gradient(circle, ${n.colorFrom}, transparent 40%)`, width: 36 + idx * 6, height: 36 + idx * 6 }} />
                  <motion.div animate={{ rotate: [0, 360] }} transition={{ repeat: Infinity, ease: "linear", duration: 12 + idx * 6 }} className="flex items-center justify-center">
                    <div className="pulse-dot" style={{ width: 12, height: 12, borderRadius: 999, background: "linear-gradient(90deg, #E6E9FF, #F8FAFF)" }} />
                  </motion.div>
                </motion.div>
              ))}

              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
                <defs>
                  <linearGradient id="g1" x1="0" x2="1"><stop offset="0" stopColor="#E6E9FF" stopOpacity="0.12"/><stop offset="1" stopColor="#EEF2FF" stopOpacity="0.06" /></linearGradient>
                </defs>
                <ellipse cx="50" cy="50" rx="46" ry="24" stroke="url(#g1)" strokeWidth="0.8" fill="none" />
                <ellipse cx="120" cy="52" rx="30" ry="16" stroke="url(#g1)" strokeWidth="0.6" fill="none" />
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs" style={{ color: PALETTE.softText }}>Node health: <span className="font-medium text-slate-800">Good</span></div>
              <div className="flex items-center gap-2">
                <div className="text-xs" style={{ color: PALETTE.muted }}>Latency</div>
                <div className="text-sm font-medium">12 ms</div>
              </div>
            </div>
          </div>

          {/* Proof-of-reserves & feed */}
          <div className="space-y-3">
            <div className="rounded-lg p-3" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.96), rgba(250,250,252,0.96))", border: `1px solid ${PALETTE.subtleBorder}` }}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold" style={{ color: PALETTE.indigo }}>Auditable Proof-of-Reserves</div>
                  <div className="text-[11px]" style={{ color: PALETTE.softText }}>Live simulated audit feed</div>
                </div>

                <div className="text-xs" style={{ color: PALETTE.muted }}>API</div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div className="text-3xl font-extrabold" style={{ color: PALETTE.slateText }}>{ratio.toFixed(3)}</div>
                <div>
                  <div className="text-sm font-semibold" style={{ color: ratio > 1 ? "#059669" : "#ef4444" }}>{ratio > 1 ? "Compliant (>1.00x)" : "Review"}</div>
                  <div className="text-[11px]" style={{ color: PALETTE.muted }}>Collateral Ratio</div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <button onClick={handleRefresh} className="px-3 py-2 rounded-full text-sm font-medium" style={{ background: "linear-gradient(90deg, #EEF2FF, #E6E9FF)", color: PALETTE.slateText }}>
                  {verifying ? "Verifying…" : "Refresh Snapshot"}
                </button>

                <div className="text-xs font-mono" style={{ color: PALETTE.muted }}>{hash || <em>verifying hash…</em>}</div>
              </div>

              <div className="mt-3 text-xs" style={{ color: PALETTE.muted, borderTop: `1px solid ${PALETTE.subtleBorder}`, paddingTop: 8 }}>
                <div>Exchange Cold: <span className="font-medium">$ 45.2 M</span></div>
                <div>Custodial Reserve: <span className="font-medium">$ 12.6 M</span></div>
                <div>Insured Coverage: <span className="font-medium">$ 2.0 M</span></div>
              </div>
            </div>

            <div className="rounded-lg p-3 flex items-center justify-between" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(250,250,252,0.98))", border: `1px solid ${PALETTE.subtleBorder}` }}>
              <div>
                <div className="text-xs" style={{ color: PALETTE.muted }}>BTC / USD — Live Demo Feed</div>
                <div className="mt-1 text-lg font-semibold">${markets?.[0]?.current_price ? Number(markets[0].current_price).toLocaleString("en-US") : "—"}</div>
                <div className="text-xs" style={{ color: PALETTE.muted }}>Symbol: BTCUSD</div>
              </div>

              <div className="flex flex-col items-end">
                <MiniSpark data={Array(7).fill(0).map((_, i) => Math.sin(i + 2) * 50 + 50)} />

                <div className="text-xs" style={{ color: PALETTE.muted, marginTop: 6 }}>24h</div>
              </div>
            </div>
          </div>
        </div>

        {/* footer */}
        <div className="mt-3 flex items-center justify-between text-xs" style={{ color: PALETTE.muted }}>
          <div>Regulator access • Audited logs • Streaming webhooks</div>
          <div className="flex items-center gap-3">
            <a className="underline" href="#infra">View infra →</a>
            <a className="underline" href="#compliance">Compliance docs</a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* =========================
   Other small components (InfraRail, ATM, Testimonials, MarketsTable)
   Keep concise but functional and deterministic
   ========================= */
// ============================================================
// Blockflow Infrastructure — Sovereign Fiber Rail (Final)
// Cinematic keynote-grade version: ripple, reflection, pulse
// ============================================================
function InfraRailFinal() {
  const [cinematic, setCinematic] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const durMain = cinematic ? 9 : 6;

  // status messages
  const statuses = [
    "Initializing sovereign nodes…",
    "Encrypting transaction layer…",
    "Verifying AML/KYC ledgers…",
    "Streaming Proof-of-Reserves…",
    "Compliant under Regulator Rail ✓",
  ];

  // ensure scroll lock during cinematic
  useEffect(() => {
    if (cinematic) {
      document.body.style.overflow = "hidden";
      const t = setTimeout(() => {
        setCinematic(false);
        document.body.style.overflow = "auto";
      }, 9000);
      return () => {
        clearTimeout(t);
        document.body.style.overflow = "auto";
      };
    }
  }, [cinematic]);

  // cycle status in sync
  useEffect(() => {
    const t = setInterval(() => {
      setStatusIndex((i) => (i + 1) % statuses.length);
    }, 4200);
    return () => clearInterval(t);
  }, []);

  return (
    <section
      id="infra"
      className="relative py-24 overflow-hidden"
      style={{
        background: "linear-gradient(180deg,#ffffff 0%,#f8fafc 40%,#eef3f9 100%)",
      }}
    >
      {/* heading */}
      <div className="text-center mb-10">
        <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900">
          Blockflow Infrastructure{" "}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400">
            — The Sovereign Rail
          </span>
        </h2>
        <p className="text-slate-500 mt-3 text-lg max-w-2xl mx-auto leading-relaxed">
          Real-time compliance & settlement rails — every transaction validated,
          streamed, and auditable for regulators and banks.
        </p>
      </div>

      <div className="relative max-w-6xl mx-auto rounded-3xl border border-slate-200 shadow-[0_18px_80px_rgba(0,0,0,0.05)] p-14 bg-white/80 backdrop-blur-3xl overflow-hidden">
        {/* ambient gradient glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(900px 400px at 40% 40%,rgba(6,182,212,0.06),transparent 70%), radial-gradient(600px 300px at 80% 60%,rgba(99,102,241,0.08),transparent 80%)",
            filter: "blur(50px)",
          }}
        />

        {/* cinematic button */}
        <button
          onClick={() => setCinematic(true)}
          className="absolute right-8 top-8 z-20 px-5 py-2 rounded-full text-white font-medium bg-gradient-to-r from-cyan-500 to-indigo-500 shadow-md hover:shadow-xl hover:scale-105 transition-transform duration-300"
        >
          🎬 Enter Cinematic Mode
        </button>

        {/* SVG rail visualization */}
        <svg
          width="100%"
          height="300"
          viewBox="0 0 1200 260"
          preserveAspectRatio="xMidYMid meet"
          className="relative z-10"
        >
          <defs>
            <linearGradient id="railBase" x1="0" x2="1">
              <stop offset="0" stopColor="#06B6D4" />
              <stop offset="1" stopColor="#6366F1" />
            </linearGradient>
            <filter id="glowBlur">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* rail path (slight wave / left-to-right) */}
          <path
            d="M 80 140 C 320 60, 600 210, 880 110 C 1040 70, 1150 160, 1180 140"
            stroke="url(#railBase)"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            style={{
              filter:
                "drop-shadow(0 2px 8px rgba(6,182,212,0.45)) drop-shadow(0 0 18px rgba(99,102,241,0.28))",
            }}
          />

          {/* forward data packet with sparkle trail */}
          <g filter="url(#glowBlur)">
            {/* core packet */}
            <circle r="7" fill="#06B6D4" opacity="0.98">
              <animateMotion
                dur={`${durMain}s`}
                repeatCount="indefinite"
                path="M 80 140 C 320 60, 600 210, 880 110 C 1040 70, 1150 160, 1180 140"
              />
            </circle>
            {/* soft aura */}
            <circle r="12" fill="#A5B4FC" opacity="0.22">
              <animateMotion
                dur={`${durMain}s`}
                repeatCount="indefinite"
                path="M 80 140 C 320 60, 600 210, 880 110 C 1040 70, 1150 160, 1180 140"
              />
            </circle>

            {/* sparkles trailing */}
            {[...Array(6)].map((_, i) => (
              <circle key={i} r="2" fill="white" opacity="0.9">
                <animateMotion
                  dur={`${durMain}s`}
                  begin={`${i * 0.35}s`}
                  repeatCount="indefinite"
                  path="M 80 140 C 320 60, 600 210, 880 110 C 1040 70, 1150 160, 1180 140"
                />
                <animate
                  attributeName="opacity"
                  values="1;0.05;1"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
              </circle>
            ))}
          </g>

          {/* reverse/backstream packet */}
          <g filter="url(#glowBlur)">
            <circle r="5" fill="#8B5CF6" opacity="0.9">
              <animateMotion
                dur={`${durMain * 1.4}s`}
                repeatCount="indefinite"
                path="M 1180 140 C 1040 70, 880 210, 600 120 C 320 60, 200 180, 80 140"
              />
            </circle>
          </g>

          {/* Nodes (with tiny ripple animations & icons) */}
          {[
            { x: 40, icon: "💳", title: "Retail", sub: "On-Ramps & Wallets" },
            { x: 330, icon: "⚙️", title: "Blockflow Engine", sub: "Matching & Enforcement" },
            { x: 690, icon: "🏦", title: "Banks", sub: "Settlement Rails" },
            { x: 980, icon: "🧾", title: "Regulators", sub: "AML / Proof-of-Reserves" },
          ].map((n, i) => (
            <g key={i} transform={`translate(${n.x}, 50)`}>
              {/* ripple circles */}
              {[...Array(2)].map((_, r) => (
                <circle
                  key={r}
                  cx="120"
                  cy="75"
                  r="0"
                  stroke="url(#railBase)"
                  strokeWidth="1.2"
                  fill="none"
                >
                  <animate
                    attributeName="r"
                    values="0;58"
                    dur={`${3.4 + r * 0.6}s`}
                    begin={`${i * 1.1 + r * 0.35}s`}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.45;0;0"
                    dur={`${3.4 + r * 0.6}s`}
                    begin={`${i * 1.1 + r * 0.35}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              ))}

              {/* node card */}
              <rect
                x="20"
                y="10"
                rx="14"
                width="240"
                height="110"
                fill="rgba(255,255,255,0.98)"
                stroke="rgba(224,231,255,0.95)"
                style={{
                  filter: "drop-shadow(0 10px 25px rgba(0,0,0,0.05))",
                }}
              />
              <text x="48" y="46" fontSize="18" fontWeight="600" fill="#0f172a">
                {n.icon} {n.title}
              </text>
              <text x="48" y="70" fontSize="12" fill="#64748b">
                {n.sub}
              </text>
            </g>
          ))}
        </svg>

        {/* footer glow line */}
        <div className="mt-12 text-center">
          <div
            className="animate-[pulse_3s_ease-in-out_infinite]"
            style={{
              width: "100%",
              height: "3px",
              maxWidth: "820px",
              margin: "0 auto 12px",
              background: "linear-gradient(90deg,#06B6D4,#4F46E5,#06B6D4)",
              boxShadow: "0 0 16px rgba(6,182,212,0.35),0 0 30px rgba(79,70,229,0.25)",
              borderRadius: "9999px",
            }}
          />
          <span
            className="text-sm font-medium"
            style={{
              background: "linear-gradient(90deg,#06B6D4,#4F46E5,#06B6D4)",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            ⚡ Retail → Blockflow Engine → Banks → Regulators — Real-Time Sovereign Sync
          </span>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------
   Simple Hero + Market Stub
   --------------------------- */
function Hero() {
  return (
    <header className="pt-8 pb-6">
      <div className="max-w-6xl mx-auto px-6">
        <nav className="flex items-center justify-between">
          <div className="text-xl font-bold text-indigo-600">Blockflow</div>
          <div className="space-x-4 text-sm text-slate-600">
            <a className="hover:underline">Buy Crypto</a>
            <a className="hover:underline">Markets</a>
            <a className="hover:underline">Docs</a>
            <button className="ml-4 px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-500 text-white rounded-full shadow">
              Get Started
            </button>
          </div>
        </nav>

        <section className="mt-14 text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900">
            India’s <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-cyan-400">Sovereign Crypto Rail</span>
          </h1>
          <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
            Real-time tax enforcement, auditable proof-of-reserves, and bank-grade AML — for regulators and institutions.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white rounded-full shadow-lg">
              Launch Prototype
            </button>
            <button className="px-6 py-3 border border-slate-200 rounded-full">Request Demo</button>
          </div>
        </section>
      </div>
    </header>
  );
}

/* ---------------------------
   Market snapshot placeholder
   --------------------------- */
function MarketSnapshot() {
  return (
    <section className="py-12 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <h3 className="text-xl font-semibold text-slate-800 mb-4">Live Market Snapshot</h3>
        <div className="rounded-xl border border-slate-100 p-6 bg-white shadow-sm text-slate-600">
          {/* Simple placeholder table — replace with your live data */}
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div className="font-medium">Asset</div>
            <div className="font-medium">Price</div>
            <div className="font-medium">24h</div>
            <div className="font-medium">Volume</div>

            {["BTC", "ETH", "USDT", "BNB"].map((t) => (
              <React.Fragment key={t}>
                <div className="py-3">{t}</div>
                <div className="py-3">$ {Math.floor(Math.random() * 100000)}</div>
                <div className="py-3 text-red-500">-0.{Math.floor(Math.random() * 99)}%</div>
                <div className="py-3">$ {Math.floor(Math.random() * 1000)}M</div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------
   Footer
   --------------------------- */
function SiteFooter() {
  return (
    <footer className="py-12 bg-white/60 border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-6 text-sm text-slate-600">
        <div className="flex justify-between">
          <div>© {new Date().getFullYear()} Blockflow Labs Pvt. Ltd.</div>
          <div className="space-x-4">
            <a>Privacy</a>
            <a>Security</a>
            <a>Careers</a>
          </div>
        </div>
      </div>
    </footer>
  );
}





function ATMDisplay({ hires = false }: { hires?: boolean }) {
  return (
    <div className="rounded-2xl p-4 bg-white" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
      <div className="h-64 flex items-center justify-center rounded-md overflow-hidden" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.94), rgba(245,247,250,0.9))" }}>
        {hires ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/assets/atm-hires.png" alt="ATM Render" className="w-64 h-44 object-cover rounded-lg shadow-lg" />
        ) : (
          <div className="w-56 h-40 rounded-lg bg-gradient-to-tr from-white to-indigo-50 border border-slate-100 flex items-center justify-center text-slate-400">
            ATM Concept Render
          </div>
        )}
      </div>

      <ol className="mt-3 text-sm" style={{ color: PALETTE.muted }}>
        <li>1. Bank Auth & KYC</li>
        <li>2. Tax Enforced Cash In/Out</li>
        <li>3. Proof-of-Reserve Update</li>
      </ol>
    </div>
  );
}

function Testimonials() {
  const items = [
    { quote: "Blockflow is the clearest path to legitimate crypto adoption in India. Built for regulators, built for scale.", author: "Anonymous VC Partner", meta: "Seed Round Lead" },
    { quote: "Proof-of-reserves and bank-grade rails set a new standard. Sovereign rails matter.", author: "Ex-Head of Payments", meta: "Regulator Pilot — In Discussion" },
    { quote: "We loved the ATM vision — trusted on-ramps with proper KYC and tax enforcement.", author: "Payments Advisor", meta: "Pilot partner" },
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI(p => (p + 1) % items.length), 5200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="max-w-4xl mx-auto">
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.6 }} className="p-8 rounded-xl bg-white" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
          <blockquote className="text-xl italic" style={{ color: PALETTE.slateText }}>{items[i].quote}</blockquote>
          <div className="mt-6 font-semibold" style={{ color: PALETTE.indigo }}>{items[i].author}</div>
          <div className="text-xs" style={{ color: PALETTE.muted }}>{items[i].meta}</div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex justify-center gap-2">
        {items.map((_, idx) => <button key={idx} onClick={() => setI(idx)} className={`w-2 h-2 rounded-full ${i === idx ? "bg-indigo-400" : "bg-white/30"}`} />)}
      </div>
    </div>
  );
}

function MarketsTable({ markets, loading }: { markets: any[]; loading: boolean }) {
  return (
    <div className="rounded-2xl bg-white p-0" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
      <table className="w-full text-left text-sm">
        <thead className="bg-white/70 border-b">
          <tr>
            <th className="p-4">Asset</th>
            <th className="p-4">Price</th>
            <th className="p-4">24h</th>
            <th className="p-4">Volume</th>
            <th className="p-4">7d</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={5} className="p-8 text-center" style={{ color: PALETTE.muted }}>
                Loading markets…
              </td>
            </tr>
          )}

          {!loading &&
            markets.map((m: any) => (
              <tr key={m.id} className="hover:bg-white/40 transition">
                <td className="p-4 flex items-center gap-3">
                  <img src={m.image} alt={m.symbol} className="w-6 h-6 rounded" />
                  <div>
                    <div className="font-medium">{(m.symbol || "").toUpperCase()}</div>
                    <div className="text-xs" style={{ color: PALETTE.muted }}>
                      {m.name}
                    </div>
                  </div>
                </td>

                <td className="p-4">${Number(m.current_price).toLocaleString("en-US")}</td>
                <td
                  className="p-4"
                  style={{
                    color: (m.price_change_percentage_24h ?? 0) >= 0 ? "#059669" : "#ef4444",
                  }}
                >
                  {(m.price_change_percentage_24h ?? 0).toFixed(2)}%
                </td>
                <td className="p-4">${formatCompact(m.total_volume ?? 0)}</td>

                <td className="p-4">
                  <MiniSpark data={m.sparkline_in_7d?.price || []} />
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}


/* =========================
   Main Page
   ========================= */
export default function Page() {
  const router = useRouter();

  const securedTx = useCountUp(12_400_000_000, { duration: 2200 });
  const demoTrades = useCountUp(9_000_000, { duration: 2200 });
  const marketListings = useCountUp(320, { duration: 2200 });
  const tradingPairs = useCountUp(120, { duration: 2200 });

  const [markets, setMarkets] = useState<any[]>([]);
  const [loadingMarkets, setLoadingMarkets] = useState(true);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [marketsTab, setMarketsTab] = useState<"top" | "gainers" | "losers">("top");

  // Dev flags (persist in session)
  const [dev, setDev] = useState<DevFlags>(() => {
    try {
      const raw = typeof window !== "undefined" ? sessionStorage.getItem("blockflow_dev") : null;
      if (raw) return { ...DEFAULT_DEV, ...(JSON.parse(raw) || {}) };
    } catch { /* ignore */ }
    return DEFAULT_DEV;
  });

  useEffect(() => {
    let cancelled = false;
    (async function fetchMarkets() {
      try {
        const res = await fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=20&page=1&sparkline=true&price_change_percentage=24h");
        if (!res.ok) throw new Error("fetch failed");
        const json = await res.json();
        if (!cancelled) setMarkets(json);
      } catch (e) {
        if (!cancelled) setMarketError("Unable to load markets");
      } finally {
        if (!cancelled) setLoadingMarkets(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const tickerItems = useMemo(() => {
    if (!markets.length) return [{ symbol: "BTC/USDT", price: "$113,500", change: "+1.2%", up: true }];
    return markets.slice(0, 8).map((m: any) => ({
      symbol: (m.symbol || "BTC").toUpperCase() + "/USDT",
      price: `$${Number(m.current_price).toLocaleString("en-US")}`,
      change: `${(m.price_change_percentage_24h ?? 0).toFixed(2)}%`,
      up: (m.price_change_percentage_24h ?? 0) >= 0,
    }));
  }, [markets]);

  useEffect(() => {
    try { if (typeof window !== "undefined") sessionStorage.setItem("blockflow_dev", JSON.stringify(dev)); } catch {}
  }, [dev]);

  // hero intro + scroll replay
  const heroRef = useRef<HTMLElement | null>(null);
  const [heroPlayed, setHeroPlayed] = useState(false);
  useEffect(() => {
    // auto-play on first load if cinematic enabled
    if (dev.CINEMATIC_INTRO) {
      setTimeout(() => setHeroPlayed(true), 180);
    } else {
      setHeroPlayed(true);
    }

    // replay on scroll to top
    const onScroll = () => {
      if (window.scrollY < 120) {
        setHeroPlayed(false);
        setTimeout(() => setHeroPlayed(true), 80);
      }
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [dev.CINEMATIC_INTRO]);

  // parallax for right column (RegulatorCard)
  const rightRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: rightRef, offset: ["start end", "end start"] } as any);
  const liftY = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const rightOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.9, 0.98, 1]);

  function openPrototype() { router.push("/prototype"); }

  return (
    <div className="relative min-h-screen" style={{ background: PALETTE.bg, color: PALETTE.slateText }}>
      <GlobalInlineStyles />

      {/* Header */}
      <header className="relative z-50">
        <Navbar />
        <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-200/60 to-transparent" />
      </header>

      <main className="relative z-20">
        {/* HERO */}
        <section ref={heroRef} className="pt-16 pb-6">
          <div className="container mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
              <div>
                <div className="inline-flex items-center gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold">Sovereign • Regulator-first</span>
                </div>

                <motion.h1 initial={{ opacity: 0, y: -8 }} animate={heroPlayed ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7 }} className="text-4xl md:text-6xl font-extrabold leading-tight tracking-tight">
                  India’s <span className="chrome-sweep">Sovereign Crypto Rail</span>
                  <br />— built for banks, regulators, and 120M users.
                </motion.h1>

                <motion.p initial={{ opacity: 0 }} animate={heroPlayed ? { opacity: 1 } : {}} transition={{ delay: 0.06 }}>
                  <span className="mt-4 text-lg" style={{ color: PALETTE.softText, display: "block", maxWidth: 720 }}>
                    Real-time tax enforcement, auditable proof-of-reserves, and bank-grade AML dashboards. Blockflow is the infrastructure layer governments and banks can trust.
                  </span>
                </motion.p>

                <div className="mt-8 flex flex-wrap gap-3 items-center">
                  <motion.button onClick={openPrototype} whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }} className="px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-slate-300 text-white font-semibold shadow-lg inline-flex items-center gap-2">
                    Launch Prototype
                  </motion.button>

                  <a href="#regulators" className="px-5 py-3 rounded-full border border-slate-200 text-slate-800 bg-white/90 inline-flex items-center gap-2">For Regulators & Institutions →</a>
                </div>

                <div className="mt-6 flex gap-3 flex-wrap">
                  <div className="inline-flex items-center gap-2 bg-white/90 rounded-full px-3 py-1 text-xs shadow-sm" style={{ color: PALETTE.slateText }}>SOC 2 Ready</div>
                  <div className="inline-flex items-center gap-2 bg-white/90 rounded-full px-3 py-1 text-xs shadow-sm" style={{ color: PALETTE.slateText }}>Bank Integrated</div>
                  <div className="inline-flex items-center gap-2 bg-white/90 rounded-full px-3 py-1 text-xs shadow-sm" style={{ color: PALETTE.slateText }}>Zero-Fault Insurance</div>
                </div>

                <div className="mt-6">
                  <div className="text-xs uppercase tracking-wider" style={{ color: PALETTE.muted }}>IN DISCUSSION / BACKED BY</div>
                  <div className="mt-2 flex gap-3 items-center">
                    <div className="h-8 px-3 py-1 rounded bg-white/80 text-xs">Sequoia</div>
                    <div className="h-8 px-3 py-1 rounded bg-white/80 text-xs">a16z</div>
                    <div className="h-8 px-3 py-1 rounded bg-white/80 text-xs">NPCI</div>
                  </div>
                </div>
              </div>

              {/* Right column */}
              <motion.aside ref={rightRef as any} style={{ y: liftY, opacity: rightOpacity }} className="relative">
                <RegulatorCard markets={markets} />
                <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full" style={{ background: `radial-gradient(circle, ${PALETTE.indigo}14, ${PALETTE.silver}10)`, filter: "blur(22px)", opacity: 0.12 }} />
              </motion.aside>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="py-6">
          <div className="container mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {[
                ["Secured Transactions", securedTx],
                ["Demo Trades Processed", demoTrades],
                ["Market Listings Ready", marketListings],
                ["Trading Pairs", tradingPairs],
              ].map(([label, val], i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="p-6 rounded-2xl bg-white backdrop-blur-md shadow-sm text-center" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
                  <div className="text-3xl md:text-4xl font-bold text-slate-800">{typeof val === "number" ? formatCompact(val as number) : val}</div>
                  <div className="text-sm mt-2" style={{ color: PALETTE.softText }}>{label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* MARKETS */}
        <section className="py-8">
          <div className="container mx-auto px-6 lg:px-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Live Market Snapshot</h2>
              <div className="flex gap-2">
                {["top", "gainers", "losers"].map((t) => (
                  <button key={t} onClick={() => setMarketsTab(t as any)} className={`px-3 py-1 rounded-full text-sm ${marketsTab === t ? "bg-indigo-500 text-white" : "bg-gray-100 text-gray-700"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <MarketsTable markets={markets.slice(0,20)} loading={loadingMarkets} />

            <div className="mt-6 text-right">
              <button onClick={() => router.push("/markets")} className="px-6 py-3 rounded-full" style={{ background: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.silver})`, color: "white" }}>
                View All Markets →
              </button>
            </div>
          </div>
        </section>

        {/* INFRA */}
        <section id="infra" className="py-12 bg-[#fbfbfc]">
          <div className="container mx-auto px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-center mb-2">Blockflow Infrastructure — The Sovereign Rail</h2>
            <p className="text-center" style={{ color: PALETTE.softText }}>Each trade enforces TDS, validates AML/KYC, and updates Proof-of-Reserves — streamed to authorized parties in real time.</p>

            <div className="rounded-2xl bg-white p-8 mt-6" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
              <InfraRailFinal />

            </div>
          </div>
        </section>

        {/* ATM */}
        <section className="py-12">
          <div className="container mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div>
              <h3 className="text-2xl font-bold">Crypto ATM Network — Financial inclusion by design</h3>
              <p className="mt-3" style={{ color: PALETTE.softText }}>Bring crypto to offline India via bank-integrated ATMs — secure cash on/off ramps that enforce tax at source and provide auditable settlement streams.</p>

              <ul className="mt-4 space-y-2" style={{ color: PALETTE.softText }}>
                <li>• Co-branded with banks & post offices — leverage trusted physical infrastructure.</li>
                <li>• KYC & gamified literacy before onboarding — educate users before transactions.</li>
                <li>• Fully auditable & insured — end-to-end proof-of-reserve updates after each cash-in/out.</li>
              </ul>

              <div className="mt-6">
                <button onClick={() => router.push("/partners")} className="px-6 py-3 rounded-full bg-indigo-600 text-white mr-3">Join Pilot Program</button>
                <a href="#infra" className="px-4 py-3 rounded-full border border-slate-200">Learn More</a>
              </div>
            </div>

            <div>
              <ATMDisplay hires={dev.SHOW_HIRES_ATM} />
              <div className="text-xs mt-2" style={{ color: PALETTE.muted }}>Dev: show hires ATM <input type="checkbox" checked={dev.SHOW_HIRES_ATM} onChange={(e) => setDev(d => ({ ...d, SHOW_HIRES_ATM: e.target.checked }))} /></div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-8 bg-gradient-to-b from-white to-[#fbfbfc]">
          <div className="container mx-auto px-6 lg:px-8">
            <Testimonials />
            <div className="mt-6 text-center text-sm" style={{ color: PALETTE.muted }}>— Anonymous VC Partner</div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-8">
          <div className="container mx-auto px-6 lg:px-8">
            <div className="rounded-2xl bg-white p-8 flex flex-col md:flex-row items-center justify-between gap-4" style={{ border: `1px solid ${PALETTE.subtleBorder}` }}>
              <div>
                <h3 className="text-xl font-bold">Ready to experience the sovereign rail?</h3>
                <p className="text-slate-600 mt-1">Launch the prototype for a guided walkthrough, or request a private regulator demo.</p>
              </div>
              <div className="flex gap-3">
                <motion.button whileHover={{ scale: 1.02 }} onClick={() => router.push("/prototype")} className="px-6 py-3 rounded-full" style={{ background: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.silver})`, color: "white" }}>
                  Launch Prototype
                </motion.button>
                <motion.button whileHover={{ scale: 1.02 }} className="px-6 py-3 rounded-full border" style={{ borderColor: PALETTE.subtleBorder }}>
                  Request Private Demo
                </motion.button>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="bg-white py-10">
          <div className="container mx-auto px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-xl font-bold">Blockflow</div>
              <div className="mt-2 text-sm">Sovereign-Grade Digital Infrastructure for India.</div>
              <div className="mt-4 text-sm">Phone: +91 8595658351</div>
            </div>

            <div className="flex flex-col space-y-2 text-sm">
              <a href="/privacy" className="hover:underline">Privacy</a>
              <a href="/security" className="hover:underline">Security</a>
              <a href="/compliance" className="hover:underline">Compliance Docs</a>
              <a href="/careers" className="hover:underline">Careers</a>
              <a href="/partners" className="hover:underline">Partnerships</a>
            </div>

            <div className="text-sm">
              <div>© {new Date().getFullYear()} Blockflow Labs Pvt. Ltd.</div>
              <div className="mt-2 text-xs" style={{ color: PALETTE.muted }}>Registered in India • All features subject to RBI/SEBI guidelines</div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
