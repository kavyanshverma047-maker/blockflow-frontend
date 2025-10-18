"use client";

import React, { useState, useMemo } from "react";
import Navbar from "../../components/Navbar";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import {
  Award,
  BookOpen,
  Lock,
  Globe,
  Shield,
  FileText,
  BarChart2
} from "lucide-react";
import Link from "next/link";

/* ------------------  Styles & constants ------------------ */
const CTA_GRAD = "bg-gradient-to-r from-[#06B6D4] to-[#6366F1]";
const BG = "#fbfcfe";
const TEXT = "#0f1724";

function InlineStyles() {
  return (
    <style>{`
      .academy-wave {
        background: linear-gradient(180deg, rgba(255,146,51,0.06), rgba(238,242,255,0.06));
        position: absolute; inset: 0; z-index: -1;
      }
      .academy-wave::after {
        content: ""; position: absolute; left: -10%; top: -30%; width: 140%; height: 140%;
        background: radial-gradient(600px 300px at 20% 10%, rgba(255,146,51,0.06), transparent 12%),
                    radial-gradient(500px 260px at 80% 80%, rgba(99,102,241,0.06), transparent 12%);
        transform: rotate(6deg); animation: waveFloat 12s ease-in-out infinite; opacity: 0.95;
      }
      @keyframes waveFloat {
        0% { transform: translateY(-8px) rotate(6deg); }
        50% { transform: translateY(6px) rotate(6deg); }
        100% { transform: translateY(-8px) rotate(6deg); }
      }
      .chrome-sweep {
        background-image: linear-gradient(90deg,#6366F1,rgba(99,102,241,0.72));
        -webkit-background-clip:text; color:transparent; background-size:240% 100%;
        animation: chromeSweep 8s linear infinite;
      }
      @keyframes chromeSweep {
        0% { background-position: 0% 50%; }
        100% { background-position: 100% 50%; }
      }
      .frost-card {
        background: rgba(255,255,255,0.85);
        border: 1px solid rgba(15,23,42,0.06);
        backdrop-filter: blur(8px) saturate(120%);
      }
    `}</style>
  );
}

function XPBadge({ xp }: { xp: number }) {
  return (
    <div className="px-2 py-0.5 rounded-full text-xs font-semibold bg-white/80 border border-slate-100 shadow-sm inline-flex items-center gap-1">
      <span>⭐</span>
      <span>{xp} XP</span>
    </div>
  );
}

function CircularProgress({ percent = 0, size = 120 }: { percent?: number; size?: number }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (percent / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id="progGrad" x1="0" x2="1">
          <stop offset="0" stopColor="#06B6D4" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#eef2ff" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#progGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          fill="none"
        />
      </g>
    </svg>
  );
}

/* ------------------  Main Page ------------------ */
export default function AcademyPage() {
  const [xp, setXp] = useState(42);
  const [completed, setCompleted] = useState(60);
  const [activeModule, setActiveModule] = useState<any>(null);
  const [currentLesson, setCurrentLesson] = useState<any>(null);
  const [lessonProgress, setLessonProgress] = useState(0);

  const MODULES = useMemo(
    () => [
      { title: "What is Blockchain?", xp: 10, difficulty: "Beginner", locked: false, color: "from-indigo-50 to-cyan-50", icon: <BookOpen /> },
      { title: "Crypto & Indian Tax Rules", xp: 25, difficulty: "Intermediate", locked: false, color: "from-yellow-50 to-orange-50", icon: <FileText /> },
      { title: "Safe Trading Practices", xp: 15, difficulty: "Beginner", locked: false, color: "from-emerald-50 to-teal-50", icon: <Shield /> },
      { title: "Proof-of-Reserves Explained", xp: 20, difficulty: "Advanced", locked: true, color: "from-purple-50 to-indigo-50", icon: <BarChart2 /> },
      { title: "Understanding INR On-Ramps", xp: 10, difficulty: "Beginner", locked: false, color: "from-rose-50 to-pink-50", icon: <Globe /> }
    ],
    []
  );

  const handleStart = (m: any) => {
    if (m.locked) return;
    setActiveModule(m);
    setXp((x) => x + m.xp);
    toast.success(`✅ +${m.xp} XP Added — Compliance Level Up!`, {
      icon: "✨",
      style: { background: "#fff", color: "#0f1724" },
    });
  };

  const Modal = ({ children }: { children: React.ReactNode }) => (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-[999] p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 frost-card"
      >
        {children}
      </motion.div>
    </div>
  );

  /* ------------------  Render ------------------ */
  return (
    <div style={{ background: BG, minHeight: "100vh" }}>
      <InlineStyles />
      <Navbar />
      <Toaster />

      {/* HERO */}
      <section className="relative pt-28 pb-16 px-6">
        <div className="academy-wave" aria-hidden />
        <div className="max-w-6xl mx-auto grid lg:grid-cols-3 gap-12 items-start">
          <div className="lg:col-span-2">
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight" style={{ color: TEXT }}>
              Empowering <span className="chrome-sweep">120 Million Indians</span> to Learn Before They Earn.
            </h1>
            <p className="mt-4 text-slate-600 max-w-2xl">
              Interactive, multilingual crypto literacy — mandatory before trading. Designed in collaboration with banks and regulators.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 items-center">
              <button className={`px-6 py-3 rounded-full text-white font-semibold shadow-lg ${CTA_GRAD}`}>Start Learning</button>
              <Link href="#curriculum" className="px-5 py-3 rounded-full border text-sm">View Curriculum</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-3 text-xs text-slate-500 uppercase">
              <span>Aligned with</span>
              <span className="px-3 py-1 bg-white/90 border rounded-md shadow-sm">NPCI</span>
              <span className="px-3 py-1 bg-white/90 border rounded-md shadow-sm">SEBI</span>
              <span className="px-3 py-1 bg-white/90 border rounded-md shadow-sm">RBI</span>
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Aligned with India’s Financial Literacy Mission and RBI’s FinTech Innovation Roadmap (2025).
            </p>
          </div>

          {/* Progress Panel */}
          <div className="frost-card rounded-2xl p-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold">Your Progress</div>
                <div className="text-lg font-bold" style={{ color: TEXT }}>Blockflow Learner</div>
              </div>
              <CircularProgress percent={completed} />
            </div>
            <div className="mt-4 text-sm text-slate-600 border-t pt-4">
              <div className="flex justify-between">
                <span>XP Earned</span><span className="font-semibold">{xp} XP</span>
              </div>
              <div className="mt-2 flex justify-between">
                <span>Literacy Level</span><span className="font-semibold">Beginner</span>
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button className="px-4 py-2 rounded-full border" onClick={() => setActiveModule({ title: "Transcript" })}>Transcript</button>
              <button className={`px-4 py-2 rounded-full text-white ${CTA_GRAD}`} onClick={() => setActiveModule({ title: "Redeem Rewards" })}>Redeem</button>
            </div>
          </div>
        </div>
      </section>

      {/* MODULE GRID */}
      <section id="curriculum" className="px-6 py-12 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold" style={{ color: TEXT }}>Gamified Learning Modules</h2>
          <div className="text-sm text-slate-500">Complete all modules to access demo markets</div>
        </div>

        {/* Progress Ribbon */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-slate-600">You’ve completed 3 / 5 modules</span>
          <div className="flex-1 mx-3 h-2 rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 w-[60%]"></div>
          </div>
          <span className="text-sm text-indigo-600 font-medium">60%</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULES.map((m) => (
            <motion.article
              key={m.title}
              whileHover={{ translateY: -6 }}
              className="rounded-2xl p-5 frost-card flex flex-col justify-between min-h-[160px] border"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br ${m.color}`}>{m.icon}</div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: TEXT }}>{m.title}</div>
                    <div className="flex gap-1 mt-1 text-[11px] text-slate-500">
                      {m.title.includes("Blockchain") && <span>🧩 Technology</span>}
                      {m.title.includes("Tax") && <span>📜 Regulation</span>}
                      {m.title.includes("Trading") && <span>🛡️ Security</span>}
                      {m.title.includes("Proof") && <span>🔍 Transparency</span>}
                      {m.title.includes("INR") && <span>🏦 Banking</span>}
                    </div>
                  </div>
                </div>
                <XPBadge xp={m.xp} />
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                <div>⏱ {Math.max(5, Math.floor(m.xp / 2))} mins</div>
                <motion.button whileHover={{ scale: 1.02 }} onClick={() => handleStart(m)} className={`px-3 py-1 rounded-full border text-sm ${m.locked ? "opacity-70 cursor-not-allowed" : ""}`}>
                  {m.locked ? "Preview" : "Start"}
                </motion.button>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Micro-grant tile */}
        <div className="mt-8 frost-card rounded-2xl p-6 flex items-start gap-3">
          <div className="text-2xl">💰</div>
          <div>
            <div className="font-semibold" style={{ color: TEXT }}>Micro-grants & Fee Waivers</div>
            <p className="text-sm text-slate-600 mt-1">Complete certification and earn trading fee credits up to ₹500 on demo accounts.</p>
          </div>
        </div>
      </section>

      {/* Modal */}
      {activeModule && (
        <Modal>
          {activeModule.title === "Transcript" ? (
            <>
              <h3 className="text-lg font-bold mb-2">Learning Transcript</h3>
              <ul className="text-sm text-slate-600 space-y-1 mb-3">
                <li>✅ What is Blockchain?</li>
                <li>✅ Crypto & Indian Tax Rules</li>
                <li>🕓 Safe Trading Practices (in progress)</li>
                <li>🔒 Proof-of-Reserves Explained</li>
              </ul>
              <p className="text-sm text-slate-500 mb-4">
                Certification Status: <span className="font-medium text-indigo-600">Beginner</span>
              </p>
              <button className={`px-4 py-2 rounded-full text-white ${CTA_GRAD}`}>Download PDF Certificate</button>
            </>
          ) : (
            <>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-bold">{activeModule.title}</h3>
                <button onClick={() => setActiveModule(null)} className="text-slate-500 hover:text-slate-700">✕</button>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Welcome to <strong>{activeModule.title}</strong>! Explore interactive lessons and quizzes built under India’s 2025 regulatory framework.
              </p>
              <div className="mt-4 text-right">
                {!activeModule.locked && (
                  <button
                    onClick={() => {
                      setCurrentLesson(activeModule);
                      setActiveModule(null);
                      setLessonProgress(0);
                    }}
                    className={`px-4 py-2 rounded-full text-white ${CTA_GRAD}`}
                  >
                    Begin Module
                  </button>
                )}
              </div>
            </>
          )}
        </Modal>
      )}

      {/* LESSON VIEW */}
      {currentLesson && (
        <div className="fixed inset-0 bg-white z-[999] flex flex-col items-center justify-center text-center px-6">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">{currentLesson.title}</h2>
            <p className="text-slate-600 mb-6">
              Interactive simulation — understand {currentLesson.title.toLowerCase()} concepts.
            </p>

            <div className="w-full bg-slate-200 rounded-full h-2 mb-6">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${lessonProgress}%` }}
              ></div>
            </div>

            {lessonProgress < 100 ? (
              <>
                <button onClick={() => setLessonProgress((p) => Math.min(p + 20, 100))} className={`px-6 py-3 rounded-full text-white font-semibold ${CTA_GRAD}`}>
                  Continue Lesson ({lessonProgress}%)
                </button>
                <p className="text-xs text-slate-500 mt-3">Complete steps to unlock next module.</p>
              </>
            ) : (
              <>
                <div className="text-green-600 font-semibold mb-3">🎉 Lesson Complete!</div>
                <button
                  onClick={() => {
                    toast.success(`✅ ${currentLesson.title} completed!`);
                    setCurrentLesson(null);
                  }}
                  className={`px-6 py-3 rounded-full text-white ${CTA_GRAD}`}
                >
                  Return to Dashboard
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* FOOTER CTA */}
      <footer className="py-12 text-center border-t border-slate-100 bg-white/60">
        <div className="inline-flex flex-col items-center gap-4 p-6 frost-card rounded-2xl">
          <div className="text-xl font-bold" style={{ color: TEXT }}>Join the Next Million Learners</div>
          <p className="text-sm text-slate-600">Public-first digital literacy for India.</p>
          <button className={`px-6 py-3 rounded-full text-white ${CTA_GRAD}`}>Sign Up — It’s Free</button>
        </div>
      </footer>
    </div>
  );
}
