import React from "react";
import { motion } from "framer-motion";

export default function SpotHeader({ chartMode, setChartMode, symbol, setSymbol }) {
  const symbols = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "BNBUSDT"];

  return (
    <motion.div
      className="flex flex-wrap justify-between items-center p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 border border-cyan-500/20 backdrop-blur-lg shadow-[0_0_25px_rgba(0,255,255,0.1)]"
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="flex items-center gap-4">
        <select
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          className="bg-black/40 border border-cyan-500/30 text-white px-4 py-2 rounded-lg backdrop-blur-sm hover:border-cyan-400 focus:outline-none"
        >
          {symbols.map((sym) => (
            <option key={sym} value={sym} className="bg-[#0a0a0a]">
              {sym}
            </option>
          ))}
        </select>
        <div className="text-cyan-300 font-bold text-lg tracking-wide drop-shadow-[0_0_5px_#00ffff80]">
          {symbol} Market
        </div>
      </div>

      <div className="flex gap-2">
        {["tradingview", "lightweight"].map((mode) => (
          <button
            key={mode}
            onClick={() => setChartMode(mode)}
            className={`px-4 py-2 rounded-xl transition-all duration-200 ${
              chartMode === mode
                ? "bg-gradient-to-r from-cyan-400 to-indigo-500 text-black font-bold shadow-lg"
                : "bg-black/30 border border-white/20 hover:border-cyan-400 text-gray-300"
            }`}
          >
            {mode === "tradingview" ? "TradingView Pro" : "Lite Mode"}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
