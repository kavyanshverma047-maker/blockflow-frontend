import React from "react";
import { motion } from "framer-motion";
import useSWR from "swr";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://blockflow-v5-1.onrender.com";
const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function SpotTerminal({ chartMode, symbol }) {
  const { data: orderbook } = useSWR(`${API_BASE}/api/market/orderbook`, fetcher, { refreshInterval: 3000 });
  const { data: trades } = useSWR(`${API_BASE}/api/trades`, fetcher, { refreshInterval: 2500 });

  return (
    <motion.div
      className="col-span-2 grid grid-cols-2 gap-4 max-lg:grid-cols-1"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      {/* Chart Section */}
      <div className="rounded-2xl bg-gradient-to-b from-[#101010] to-[#0a0a0a] border border-cyan-500/20 backdrop-blur-md shadow-[0_0_30px_rgba(0,255,255,0.1)] overflow-hidden">
        {chartMode === "tradingview" ? (
          <iframe
            src={`https://s.tradingview.com/widgetembed/?symbol=${symbol}&interval=15&theme=dark&style=1&locale=en`}
            className="w-full h-[500px]"
          ></iframe>
        ) : (
          <div className="h-[500px] flex items-center justify-center text-cyan-400 font-semibold">
            Lightweight chart mode (coming soon)
          </div>
        )}
      </div>

      {/* Orderbook & Trades */}
      <div className="rounded-2xl bg-gradient-to-br from-[#111] to-[#090909] border border-indigo-500/20 backdrop-blur-md p-4">
        <h3 className="text-cyan-400 font-bold mb-3 text-lg">📊 Orderbook</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="text-green-400 text-sm space-y-1 overflow-y-auto max-h-[180px]">
            {orderbook?.bids?.slice(0, 10).map((b, i) => (
              <div key={i} className="flex justify-between">
                <span>{b[0]}</span>
                <span>{b[1]}</span>
              </div>
            ))}
          </div>
          <div className="text-red-400 text-sm space-y-1 overflow-y-auto max-h-[180px]">
            {orderbook?.asks?.slice(0, 10).map((a, i) => (
              <div key={i} className="flex justify-between">
                <span>{a[0]}</span>
                <span>{a[1]}</span>
              </div>
            ))}
          </div>
        </div>

        <h3 className="text-indigo-400 font-bold mt-5 mb-3 text-lg">💸 Recent Trades</h3>
        <div className="space-y-1 overflow-y-auto max-h-[150px] text-sm">
          {trades?.slice(0, 10).map((t, i) => (
            <div key={i} className="flex justify-between">
              <span>{t.symbol}</span>
              <span className={`${t.side === "buy" ? "text-green-400" : "text-red-400"}`}>
                {t.side.toUpperCase()}
              </span>
              <span>{t.price}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
