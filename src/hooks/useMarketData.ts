// src/hooks/useMarketData.ts
"use client";

/**
 * Hook: useMarketData
 * ------------------------------------------------
 * ✅ Realtime WebSocket + fallback REST polling
 * ✅ Keeps orderbook, recent trades & 24h summary synced
 * ✅ Auto reconnects on WS close
 * ✅ Used across Spot / Futures / Options pages
 */

import { useEffect, useRef, useState } from "react";

interface Orderbook {
  bids: [number, number][];
  asks: [number, number][];
  price?: number;
}

interface MarketSummary {
  high: number;
  low: number;
  volume: number;
  desc?: string;
}

interface Trade {
  id: string | number;
  side: "buy" | "sell";
  price: number;
  amount: number;
  timestamp: string;
}

interface HookProps {
  apiBase: string;
  wsBase: string;
  symbol: string;
}

interface UseMarketDataResult {
  orderbook: Record<string, Orderbook>;
  trades: Record<string, Trade[]>;
  summary: Record<string, MarketSummary>;
  wsConnected: boolean;
  latestOrderbook?: any;
  refresh: () => Promise<void>;
}

function useMarketData({ apiBase, wsBase, symbol }: HookProps): UseMarketDataResult {
  const [orderbook, setOrderbook] = useState<Record<string, Orderbook>>({});
  const [trades, setTrades] = useState<Record<string, Trade[]>>({});
  const [summary, setSummary] = useState<Record<string, MarketSummary>>({});
  const [wsConnected, setWsConnected] = useState(false);
  const [latestOrderbook, setLatestOrderbook] = useState<any>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<NodeJS.Timeout | null>(null);

  // 🧠 REST fallback fetch
  const refresh = async () => {
    try {
      const [orderRes, tradeRes, summaryRes] = await Promise.all([
        fetch(`${apiBase}/api/market/orderbook?symbol=${symbol}`),
        fetch(`${apiBase}/api/trades?symbol=${symbol}`),
        fetch(`${apiBase}/api/market/summary?symbol=${symbol}`)
      ]);
      const [orderJson, tradeJson, summaryJson] = await Promise.all([
        orderRes.json(),
        tradeRes.json(),
        summaryRes.json()
      ]);
      setOrderbook((prev) => ({ ...prev, [symbol]: orderJson }));
      setTrades((prev) => ({ ...prev, [symbol]: tradeJson }));
      setSummary((prev) => ({ ...prev, [symbol]: summaryJson }));
    } catch (err) {
      console.error("Error refreshing market data", err);
    }
  };

  // ⚡ WebSocket connection
  useEffect(() => {
    if (!symbol || !wsBase) return;

    const wsUrl = `${wsBase.replace(/\/$/, "")}/ws`;
    console.log("Connecting WS:", wsUrl);

    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      console.log("✅ WebSocket connected");
      setWsConnected(true);
      socket.send(JSON.stringify({ action: "subscribe", symbol }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "orderbook") {
          setOrderbook((prev) => ({ ...prev, [data.symbol]: data.data }));
          setLatestOrderbook(data);
        } else if (data.type === "trade") {
          setTrades((prev) => ({
            ...prev,
            [data.symbol]: [data.data, ...(prev[data.symbol] || [])].slice(0, 200)
          }));
        } else if (data.type === "summary") {
          setSummary((prev) => ({ ...prev, [data.symbol]: data.data }));
        }
      } catch (err) {
        console.error("WS message error:", err);
      }
    };

    socket.onclose = () => {
      console.warn("❌ WS closed, retrying...");
      setWsConnected(false);
      reconnectRef.current = setTimeout(() => {
        useMarketData({ apiBase, wsBase, symbol });
      }, 2500);
    };

    socket.onerror = (err) => {
      console.error("WebSocket error:", err);
      socket.close();
    };

    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, [symbol, wsBase]);

  // fallback poll (every 5s if no WS)
  useEffect(() => {
    if (!wsConnected) {
      const poll = setInterval(() => refresh(), 5000);
      return () => clearInterval(poll);
    }
  }, [wsConnected, symbol]);

  useEffect(() => {
    refresh();
  }, [symbol]);

  return { orderbook, trades, summary, wsConnected, latestOrderbook, refresh };
}

export default useMarketData;
