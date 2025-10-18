"use client";

/**
 * useOrders.ts — FINAL
 * Handles order placement, cancellation, and live sync for Spot / Futures / Options
 * Works with Blockflow backend APIs:
 *  - POST /spot/trade
 *  - POST /spot/cancel
 *  - GET  /api/orders
 *  - WS   /ws → { type: "order_update", order: {...} }
 */

import { useEffect, useRef, useState, useCallback } from "react";

export interface Order {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  type: "market" | "limit";
  price?: number;
  amount: number;
  status: "open" | "filled" | "cancelled";
  tp?: number | null;
  sl?: number | null;
  pnl?: number;
  created_at?: string;
}

interface UseOrdersOptions {
  pollInterval?: number;
  wsPath?: string;
  apiBase?: string;
}

export default function useOrders(
  symbol: string,
  market: "spot" | "futures_usdm" | "futures_coinm" = "spot",
  { pollInterval = 5000, wsPath = "/ws", apiBase = "" }: UseOrdersOptions = {}
) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);

  /** 🔁 Fetch orders (REST fallback) */
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/api/orders?symbol=${symbol}&market=${market}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to fetch orders");
      setOrders(data.orders || []);
    } catch (err: any) {
      console.error("fetchOrders error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, symbol, market]);

  /** 🧠 Place order */
  const placeOrder = useCallback(
    async (payload: {
      side: "buy" | "sell";
      type: "market" | "limit";
      price?: number;
      amount: number;
      tp?: number | null;
      sl?: number | null;
    }) => {
      try {
        setError(null);
        setLoading(true);
        const endpoint =
          market === "spot"
            ? "/spot/trade"
            : market.includes("usdm")
            ? "/futures/usdm/trade"
            : "/futures/coinm/trade";

        const res = await fetch(`${apiBase}${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, symbol }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Order failed");

        if (data?.order) {
          setOrders((prev) => [data.order, ...prev]);
        }

        return { ok: true, data };
      } catch (err: any) {
        console.error("placeOrder error:", err);
        setError(err.message);
        return { ok: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [apiBase, market, symbol]
  );

  /** ❌ Cancel order */
  const cancelOrder = useCallback(
    async (orderId: string) => {
      try {
        const endpoint =
          market === "spot"
            ? "/spot/cancel"
            : market.includes("usdm")
            ? "/futures/usdm/cancel"
            : "/futures/coinm/cancel";

        const res = await fetch(`${apiBase}${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: orderId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Cancel failed");

        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: "cancelled" } : o))
        );

        return { ok: true, data };
      } catch (err: any) {
        console.error("cancelOrder error:", err);
        setError(err.message);
        return { ok: false, error: err.message };
      }
    },
    [apiBase, market]
  );

  /** ⚡ WebSocket Sync (live updates) */
  useEffect(() => {
    if (!wsPath) return;

    const origin =
      typeof window !== "undefined" ? window.location.origin.replace(/^http/, "ws") : "";
    const wsUrl = `${origin}${wsPath}`;
    console.log("Connecting WS:", wsUrl);

    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      console.log("✅ WS connected to order stream");
      socket.send(JSON.stringify({ action: "subscribe", channel: "orders", symbol }));
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "order_update" && msg.order) {
          setOrders((prev) => {
            const idx = prev.findIndex((o) => o.id === msg.order.id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = { ...updated[idx], ...msg.order };
              return updated;
            }
            return [msg.order, ...prev];
          });
        }
      } catch (err) {
        console.warn("WS parse error:", err);
      }
    };

    socket.onclose = () => {
      console.warn("❌ WS closed, retrying in 3s...");
      reconnectTimer.current = setTimeout(() => {
        useOrders(symbol, market, { pollInterval, wsPath, apiBase });
      }, 3000);
    };

    socket.onerror = (err) => {
      console.error("WS error:", err);
      socket.close();
    };

    return () => {
      if (socket) socket.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [symbol, wsPath, market]);

  /** 🕒 Poll as fallback */
  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, pollInterval);
    return () => clearInterval(interval);
  }, [fetchOrders, pollInterval]);

  return {
    orders,
    loading,
    error,
    placeOrder,
    cancelOrder,
    refresh: fetchOrders,
  };
}
