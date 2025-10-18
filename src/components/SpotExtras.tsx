import React from "react";
import { motion } from "framer-motion";
import useSWR from "swr";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://blockflow-v5-1.onrender.com";
const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function SpotExtras() {
  const { data: leaderboard } = useSWR(`${API_BASE}/api/leaderboard`, fetcher, { refreshInterval: 5000 });

  return (
    <motion.div
      className="rounded-2xl bg-gradient-to-br from-[#101010] to-[#080808] border border-cyan-500/20 backdrop-blur-md p-5 shadow-[0_0_30px_rgba(0,255,255,0.1)] flex flex-col gap-4"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7 }}
    >
      <h3 className="text-cyan-400 font-bold mb-2 text-lg">🏆 Leaderboard</h3>
      <div className="space-y-2 text-sm">
        {leaderboard?.slice(0, 5)?.map((u, i) => (
          <div key={i} className="flex justify-between border-b border-white/10 pb-1">
            <span>{u.username}</span>
            <span className={u.pnl > 0 ? "text-green-400" : "text-red-400"}>
              {u.pnl > 0 ? "+" : ""}
              {u.pnl}%
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-auto">© Blockflow Prototype 2025 – Render Live Sync</p>
    </motion.div>
  );
}
