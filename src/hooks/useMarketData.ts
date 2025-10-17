"use client";

import { useEffect, useState } from "react";

const API_BASE = "https://blockflow-v5-1.onrender.com"; // ✅ Correct Render backend URL

interface Trade {
  id: number;
  user: string;
  pair: string;
  price: number;
  amount: number;
  leverage?: number;
  type?: string;
  side?: string;
}

interface Orderbook {
  bids: [number, number][];
  asks: [number, number][];
}

interface Summary {
  users: number;
  spot_trades: number;
  margin_trades: number;
  futures_trades: number;
  pnl_sum: number;
  total_assets: number;
}

export function useMarketData(market: "usdm" | "coinm") {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [orderbook, setOrderbook] = useState<Orderbook | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);

  // 🔁 Fetch data from backend REST APIs
  const fetchData = async () => {
    try {
      const [tradesRes, orderRes, summaryRes] = await Promise.all([
        fetch(`${API_BASE}/api/trades`),
        fetch(`${API_BASE}/api/market/orderbook`),
        fetch(`${API_BASE}/api/ledger/summary`),
      ]);

      const tradesData = await tradesRes.json();
      const orderData = await orderRes.json();
      const summaryData = await summaryRes.json();

      setTrades(tradesData[market === "usdm" ? "futures_usdm" : "futures_coinm"] || []);
      setOrderbook(orderData);
      setSummary(summaryData);
      setLoading(false);
    } catch (err) {
      console.error("❌ Error fetching market data:", err);
      setLoading(false);
    }
  };

  // 🧠 WebSocket connection (for live updates)
  useEffect(() => {
    fetchData(); // initial load

    const ws = new WebSocket(`wss://blockflow-v5-1.onrender.com/ws`);
    ws.onopen = () => {
      console.log("✅ WebSocket connected");
      setWsConnected(true);
    };
    ws.onclose = () => {
      console.warn("⚠️ WebSocket disconnected");
      setWsConnected(false);
    };
    ws.onerror = (err) => console.error("❌ WebSocket error:", err);

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        if (data.type === "trade" && data.market?.includes("futures")) {
          setTrades((prev) => [data.trade, ...prev.slice(0, 50)]);
        }
        if (data.type === "orderbook_update") {
          setOrderbook(data.book);
        }
      } catch (e) {
        console.error("⚠️ Error parsing WS message", e);
      }
    };

    // cleanup
    return () => ws.close();
  }, [market]);

  return { trades, orderbook, summary, loading, wsConnected };
}
