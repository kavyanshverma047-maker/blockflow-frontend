"use client";
import React from "react";

// ✅ Define the exact props FuturesChart + ChartImpl use
type ChartProps = {
  entry: number;
  tp?: number;
  sl?: number;
  onUpdate: (type: "tp" | "sl", price: number) => void;
};

// ✅ Dummy inner chart component (replace with actual TradingView or impl)
function ChartImpl({ entry, tp, sl, onUpdate }: ChartProps) {
  return (
    <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-700 text-slate-300">
      <h3 className="text-lg font-semibold mb-2">Futures Chart</h3>
      <p>Entry: {entry}</p>
      <p>Take Profit: {tp ?? "Not set"}</p>
      <p>Stop Loss: {sl ?? "Not set"}</p>
      <div className="flex gap-2 mt-2">
        <button
          className="px-3 py-1 bg-emerald-600/40 rounded-lg"
          onClick={() => onUpdate("tp", entry * 1.02)}
        >
          Update TP
        </button>
        <button
          className="px-3 py-1 bg-rose-600/40 rounded-lg"
          onClick={() => onUpdate("sl", entry * 0.98)}
        >
          Update SL
        </button>
      </div>
    </div>
  );
}

// ✅ Correctly typed wrapper component
export default function FuturesChart(props: ChartProps) {
  return <ChartImpl {...props} />;
}
