"use client";

/*
  /src/app/p2p/page.tsx
  Final investor-grade P2P page (frontend-only):
  - Integrates with your existing FastAPI `main.py` without changing backend
  - Live orderbook via GET /p2p/orders and WebSocket /ws (with polling fallback)
  - 5-step Buy/Sell trade flow (auth-aware; falls back to local demo if backend requires auth)
  - Offer creation modal (POST /p2p/orders with fallback)
  - Trade execution (POST /p2p/trade OR /p2p/trades with fallback)
  - Settlement ledger (GET POST fallback)
  - Sovereign flow SVG animation that pulses on trade completion
  - DevPanel with status, seed, and logs
  - Styling: tailwind classes matching frosted cards, cyan → indigo gradients, bg-slate-950
  - Place this file at: src/app/p2p/page.tsx
  - Requires: framer-motion (npm i framer-motion)
*/

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../../components/Navbar"; // relative import from src/app/p2p -> src/components

/* -------------------------
   Types
   ------------------------- */
type Offer = {
  id: string;
  merchant?: string;
  asset?: string;
  price: number;
  available: number;
  payment_method?: string;
  status?: string;
  created_at?: string;
  bank_name?: string;
  note?: string;
};

type Trade = {
  id: string;
  offer_id?: string;
  buyer?: string;
  seller?: string;
  asset?: string;
  price: number;
  amount: number;
  tds: number;
  net: number;
  timestamp: string;
  status?: string;
};

/* -------------------------
   Helpers & config
   ------------------------- */
const API_BASE =
  (typeof window !== "undefined" && (window as any).__P2P_API_BASE) ||
  "https://blockflow-v5-1.onrender.com"; // default to your hosted backend if present
const OFFERS_ENDPOINT = `${API_BASE}/p2p/orders`;
const TRADE_ENDPOINTS = [`${API_BASE}/p2p/trade`, `${API_BASE}/p2p/trades`]; // try singular then plural
const TRADES_GET = [`${API_BASE}/p2p/trade`, `${API_BASE}/p2p/trades`];
const WS_URL = API_BASE.replace(/^http/, "ws") + "/ws"; // main ws path
const WS_P2P = API_BASE.replace(/^http/, "ws") + "/ws/p2p"; // alternate
const POLL_INTERVAL = 5000;
const LS_OFFERS = "blockflow:offers:v1";
const LS_TRADES = "blockflow:trades:v1";

/* small utilities */
const nowISO = () => new Date().toISOString();
const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
const calcTDS = (price: number, amount: number) => Math.round(price * amount * 0.01);

/* Save/Load local fallback */
const loadLocalOffers = (): Offer[] => {
  try {
    const raw = localStorage.getItem(LS_OFFERS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};
const saveLocalOffers = (arr: Offer[]) => {
  try {
    localStorage.setItem(LS_OFFERS, JSON.stringify(arr));
  } catch {}
};
const seedLocalOffers = (): Offer[] => {
  const s: Offer[] = [
    { id: "seed1", merchant: "AmitCrypto", asset: "USDT", price: 90, available: 5000, payment_method: "UPI", status: "active", created_at: nowISO(), bank_name: "Demo Bank A" },
    { id: "seed2", merchant: "AnanyaFx", asset: "BTC", price: 1000200, available: 0.01, payment_method: "Bank Transfer", status: "active", created_at: nowISO(), bank_name: "Demo Bank B" },
    { id: "seed3", merchant: "SovereignX", asset: "ETH", price: 356522, available: 0.05, payment_method: "UPI", status: "active", created_at: nowISO(), bank_name: "Demo Bank C" },
  ];
  saveLocalOffers(s);
  return s;
};

const loadLocalTrades = (): Trade[] => {
  try {
    const raw = localStorage.getItem(LS_TRADES);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};
const saveLocalTrades = (arr: Trade[]) => {
  try {
    localStorage.setItem(LS_TRADES, JSON.stringify(arr));
  } catch {}
};
const pushLocalTrade = (t: Trade) => {
  const arr = loadLocalTrades();
  arr.unshift(t);
  saveLocalTrades(arr);
};

/* auth helper — optional, put token in localStorage under "bf_token" */
const getAuthHeader = (): HeadersInit => {
  if (typeof window === "undefined") return {};
  const tk = localStorage.getItem("bf_token");
  if (tk) return { Authorization: `Bearer ${tk}` };
  return {};
};

/* -------------------------
   Main Component
   ------------------------- */
export default function P2PPage() {
  // states
  const [offers, setOffers] = useState<Offer[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [usingPolling, setUsingPolling] = useState(false);
  const [devLogs, setDevLogs] = useState<string[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  // refs
  const wsRef = useRef<WebSocket | null>(null);
  const pollRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  // toasts
  const [toasts, setToasts] = useState<{ id: string; text: string; kind?: string }[]>([]);
  function pushToast(text: string, kind?: string) {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }

  // dev log
  function logDev(s: string) {
    const line = `${new Date().toLocaleTimeString()} — ${s}`;
    setDevLogs((d) => [line, ...d].slice(0, 80));
    console.debug("[P2P]", s);
  }

  // merge helper
  function mergeOffers(existing: Offer[], incoming: Offer[]) {
    const map = new Map<string, Offer>();
    existing.forEach((o) => map.set(o.id, o));
    incoming.forEach((o) => map.set(o.id, o));
    return Array.from(map.values()).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  }

  /* -------------------------
     Initial load: offers + trades + try WS
     ------------------------- */
  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      setLoading(true);
      // try GET offers
      try {
        const res = await fetch(OFFERS_ENDPOINT);
        if (res.ok) {
          const body = await res.json();
          const arr: Offer[] = Array.isArray(body) ? body : body.orders ?? [];
          setOffers(arr.map(normalizeOffer));
          logDev("GET /p2p/orders -> OK");
        } else {
          logDev(`GET /p2p/orders -> ${res.status}; using local fallback`);
          const local = loadLocalOffers();
          if (local.length) setOffers(local);
          else setOffers(seedLocalOffers());
        }
      } catch (e) {
        logDev("GET /p2p/orders -> network error; using local fallback");
        const local = loadLocalOffers();
        if (local.length) setOffers(local);
        else setOffers(seedLocalOffers());
      }

      // load trades from backend or local
      let tradesLoaded = false;
      for (const u of TRADES_GET) {
        try {
          const r = await fetch(u);
          if (r.ok) {
            const body = await r.json();
            const arr = Array.isArray(body) ? body : body.trades ?? [];
            setTrades(arr.map(normalizeTrade));
            logDev(`GET ${u} -> OK`);
            tradesLoaded = true;
            break;
          }
        } catch {}
      }
      if (!tradesLoaded) {
        const local = loadLocalTrades();
        setTrades(local);
        logDev("Trades loaded from localStorage");
      }

      setLoading(false);
      tryConnectWs();
    })();

    return () => {
      mountedRef.current = false;
      stopPolling();
      closeWs();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------
     WebSocket connection logic + polling fallback
     ------------------------- */
  function tryConnectWs() {
    // attempt primary WS endpoints in order
    const candidates = [WS_P2P, WS_URL];
    let connected = false;
    for (const url of candidates) {
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;
        ws.onopen = () => {
          connected = true;
          setWsConnected(true);
          setUsingPolling(false);
          logDev(`WS connected ${url}`);
        };
        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data);
            onWsMessage(data);
          } catch (err) {
            // non-json payload
            logDev("WS message non-json");
          }
        };
        ws.onclose = () => {
          setWsConnected(false);
          logDev(`WS closed for ${url}`);
          startPolling();
        };
        ws.onerror = (e) => {
          logDev(`WS error ${url}`);
          try { ws.close(); } catch {}
          // try next candidate
        };
        // break on attempt (we rely on onopen/onerror to determine success)
        break;
      } catch (e) {
        logDev(`WS init failed ${url}`);
      }
    }
    if (!connected) {
      logDev("No WS connected; start polling");
      startPolling();
    }
  }

  function closeWs() {
    try {
      wsRef.current?.close();
    } catch {}
    wsRef.current = null;
    setWsConnected(false);
  }

  function startPolling() {
    if (pollRef.current) return;
    setUsingPolling(true);
    logDev("Starting polling every 5s");
    const id = window.setInterval(async () => {
      try {
        const r = await fetch(OFFERS_ENDPOINT);
        if (r.ok) {
          const body = await r.json();
          const arr = Array.isArray(body) ? body.map(normalizeOffer) : (Array.isArray(body.orders) ? body.orders.map(normalizeOffer) : []);
          setOffers((prev) => mergeOffers(prev, arr));
        } else {
          logDev(`Polling GET offers -> ${r.status}`);
        }
      } catch (e) {
        logDev("Polling fetch error");
      }
    }, POLL_INTERVAL);
    pollRef.current = id;
  }

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
      setUsingPolling(false);
      logDev("Stopped polling");
    }
  }

  function onWsMessage(data: any) {
    if (!data || typeof data !== "object") return;
    // expected shapes:
    // {type: "order_update", order: {...}}
    // {type: "orders", orders: [...]}
    // {type: "trade_executed", trade: {...}}
    // {type: "orders_refresh"}
    // {type: "balance_update", balances: {...}}
    if (data.type === "orders" && Array.isArray(data.orders)) {
      setOffers((prev) => mergeOffers(prev, data.orders.map(normalizeOffer)));
      logDev("WS: orders list received");
    } else if (data.type === "order_update" && data.order) {
      setOffers((prev) => mergeOffers(prev, [normalizeOffer(data.order)]));
      logDev("WS: order update");
    } else if (data.type === "order_removed" && data.order_id) {
      setOffers((prev) => prev.filter((o) => String(o.id) !== String(data.order_id)));
      logDev("WS: order removed");
    } else if (data.type === "trade_executed" && data.trade) {
      const tr = normalizeTrade(data.trade);
      setTrades((t) => [tr, ...t]);
      pushLocalTrade(tr);
      logDev("WS: trade executed -> ledger updated");
      // remove associated order if present
      if (tr.offer_id) setOffers((prev) => prev.filter((o) => String(o.id) !== String(tr.offer_id)));
      // trigger pulse
      triggerPulse();
    } else if (data.type === "orders_refresh") {
      // re-fetch
      (async () => {
        try {
          const r = await fetch(OFFERS_ENDPOINT);
          if (r.ok) {
            const body = await r.json();
            const arr = Array.isArray(body) ? body.map(normalizeOffer) : (Array.isArray(body.orders) ? body.orders.map(normalizeOffer) : []);
            setOffers(arr);
            logDev("WS: orders_refresh -> fetched");
          }
        } catch {}
      })();
    } else if (data.type === "balance_update") {
      logDev("WS: balance_update received (ignored by UI)");
    } else {
      logDev("WS: unknown event");
    }
  }

  /* -------------------------
     Normalizers
     ------------------------- */
  function normalizeOffer(raw: any): Offer {
    return {
      id: String(raw.id ?? raw._id ?? raw.order_id ?? Math.random().toString(36).slice(2, 9)),
      merchant: raw.merchant ?? raw.username ?? raw.user ?? raw.seller ?? "anon",
      asset: raw.asset ?? raw.symbol ?? "USDT",
      price: Number(raw.price ?? raw.rate ?? 0),
      available: Number(raw.available ?? raw.amount ?? 0),
      payment_method: raw.payment_method ?? raw.method ?? "UPI",
      status: raw.status ?? "active",
      created_at: raw.created_at ?? nowISO(),
      bank_name: raw.bank_name ?? raw.bank ?? "Demo Bank",
      note: raw.note ?? "",
    };
  }
  function normalizeTrade(raw: any): Trade {
    const amt = Number(raw.amount ?? raw.size ?? raw.available ?? 0);
    const price = Number(raw.price ?? 0);
    const tds = Number(raw.tds ?? Math.round(price * amt * 0.01));
    const net = Math.round(price * amt) - tds;
    return {
      id: String(raw.id ?? raw._id ?? Math.random().toString(36).slice(2, 9)),
      offer_id: String(raw.offer_id ?? raw.order_id ?? raw.orderId ?? ""),
      buyer: raw.buyer ?? raw.taker ?? "buyer_demo",
      seller: raw.seller ?? raw.merchant ?? "seller_demo",
      asset: raw.asset ?? "USDT",
      price,
      amount: amt,
      tds,
      net,
      timestamp: raw.timestamp ?? raw.created_at ?? nowISO(),
      status: raw.status ?? "settled",
    };
  }

  /* -------------------------
     Create Offer (POST) — auth aware with fallback to local
     ------------------------- */
  async function createOffer(payload: Partial<Offer>) {
    // try backend first
    try {
      const headers: HeadersInit = { "Content-Type": "application/json", ...getAuthHeader() };
      const r = await fetch(OFFERS_ENDPOINT, {
        method: "POST",
        headers,
        body: JSON.stringify({
          merchant: payload.merchant,
          available: payload.available,
          price: payload.price,
          payment_method: payload.payment_method,
          type: "Sell",
          limit_min: 1,
          limit_max: 999999999,
        }),
      });
      if (r.ok) {
        const body = await r.json();
        const o = normalizeOffer(body);
        setOffers((prev) => [o, ...prev]);
        pushToast("Offer created on backend ✅", "success");
        logDev("POST /p2p/orders -> OK");
        return { ok: true, offer: o };
      } else {
        // likely 401 — fallback local
        const txt = await r.text().catch(() => String(r.status));
        logDev(`POST offers failed ${r.status} ${txt}; saving locally`);
        const local: Offer = {
          id: "local_" + Math.random().toString(36).slice(2, 9),
          merchant: payload.merchant ?? "demo_user",
          asset: payload.asset ?? "USDT",
          price: Number(payload.price ?? 0),
          available: Number(payload.available ?? 0),
          payment_method: payload.payment_method ?? "UPI",
          status: "active",
          created_at: nowISO(),
          bank_name: payload.bank_name ?? "Demo Bank",
        };
        const list = loadLocalOffers();
        list.unshift(local);
        saveLocalOffers(list);
        setOffers((prev) => [local, ...prev]);
        pushToast("Backend write locked — created locally (demo)", "info");
        return { ok: false, notice: "saved_local", offer: local };
      }
    } catch (e) {
      logDev("Network error creating offer — saved locally");
      const local: Offer = {
        id: "local_" + Math.random().toString(36).slice(2, 9),
        merchant: payload.merchant ?? "demo_user",
        asset: payload.asset ?? "USDT",
        price: Number(payload.price ?? 0),
        available: Number(payload.available ?? 0),
        payment_method: payload.payment_method ?? "UPI",
        status: "active",
        created_at: nowISO(),
        bank_name: payload.bank_name ?? "Demo Bank",
      };
      const list = loadLocalOffers();
      list.unshift(local);
      saveLocalOffers(list);
      setOffers((prev) => [local, ...prev]);
      pushToast("Network error — created locally (demo)", "info");
      return { ok: false, notice: "saved_local", offer: local };
    }
  }

  /* -------------------------
     Execute Trade (POST to backend) with graceful fallback
     - Tries POST /p2p/trade then /p2p/trades. If backend requires auth, uses local simulation.
     - On success: remove order from list, store trade (backend or local), broadcast handled by backend WS (if available)
     ------------------------- */
  async function executeTrade(offer: Offer, takerId?: string, amountOverride?: number) {
    const amount = typeof amountOverride === "number" ? amountOverride : offer.available;
    const gross = Math.round(offer.price * amount);
    const tds = calcTDS(offer.price, amount);
    const net = gross - tds;

    // Try both endpoints in order
    for (const endpoint of TRADE_ENDPOINTS) {
      try {
        const headers: HeadersInit = { "Content-Type": "application/json", ...getAuthHeader() };
        const body = {
          order_id: offer.id,
          taker_id: takerId ?? "taker_demo",
          amount,
        };
        const r = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(body) });
        if (r.ok) {
          // backend might return the trade object
          try {
            const res = await r.json();
            const tr = normalizeTrade(res.trade ?? res);
            setTrades((t) => [tr, ...t]);
            pushLocalTrade(tr);
            // remove from offers (backend will broadcast too; remove locally now)
            setOffers((prev) => prev.filter((o) => String(o.id) !== String(offer.id)));
            pushToast(`Trade executed — TDS ₹${tds}`, "success");
            logDev(`POST ${endpoint} -> OK`);
            // trigger pulse
            triggerPulse();
            return { ok: true, trade: tr };
          } catch {
            // no JSON, but 200 OK
            const tr: Trade = {
              id: "local_trade_" + Math.random().toString(36).slice(2, 9),
              offer_id: offer.id,
              buyer: takerId ?? "buyer_demo",
              seller: offer.merchant,
              asset: offer.asset,
              price: offer.price,
              amount,
              tds,
              net,
              timestamp: nowISO(),
              status: "settled",
            };
            setTrades((t) => [tr, ...t]);
            pushLocalTrade(tr);
            setOffers((prev) => prev.filter((o) => String(o.id) !== String(offer.id)));
            pushToast(`Trade executed (no body) — TDS ₹${tds}`, "success");
            triggerPulse();
            return { ok: true, trade: tr };
          }
        } else {
          // try next endpoint
          const text = await r.text().catch(() => "");
          logDev(`POST ${endpoint} -> ${r.status} ${text}`);
          if (r.status === 401 || r.status === 403) {
            // backend requires auth; break to fallback simulation
            break;
          }
          continue;
        }
      } catch (e) {
        logDev(`POST ${endpoint} network error`);
        continue;
      }
    }

    // Fallback simulate locally
    const tr: Trade = {
      id: "sim_" + Math.random().toString(36).slice(2, 9),
      offer_id: offer.id,
      buyer: takerId ?? "buyer_demo",
      seller: offer.merchant,
      asset: offer.asset,
      price: offer.price,
      amount,
      tds,
      net,
      timestamp: nowISO(),
      status: "settled",
    };
    setTrades((t) => [tr, ...t]);
    pushLocalTrade(tr);
    setOffers((prev) => prev.filter((o) => String(o.id) !== String(offer.id)));
    pushToast(`Settlement simulated locally — TDS ₹${tds}`, "info");
    logDev("Trade simulated locally due to auth/network constraints");
    triggerPulse();
    return { ok: true, trade: tr, notice: "simulated" };
  }

  /* -------------------------
     UI helpers: pulse animation trigger
     ------------------------- */
  function triggerPulse() {
    setPulseKey((k) => k + 1);
  }

  /* -------------------------
     UI Subcomponents
     ------------------------- */

  function Avatar({ name }: { name?: string }) {
    const initials = (name?.[0] ?? "U").toUpperCase();
    return (
      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 flex items-center justify-center text-black font-bold">
        {initials}
      </div>
    );
  }

  /* Create Offer Modal */
  function CreateOfferModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [asset, setAsset] = useState("USDT");
    const [price, setPrice] = useState("");
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState("UPI");
    const [merchant, setMerchant] = useState("demo_user");
    const [bankName, setBankName] = useState("Demo Bank");

    useEffect(() => {
      if (!open) {
        setAsset("USDT");
        setPrice("");
        setAmount("");
        setMethod("UPI");
        setMerchant("demo_user");
        setBankName("Demo Bank");
      }
    }, [open]);

    async function submit(e?: React.FormEvent) {
      e?.preventDefault?.();
      if (!price || !amount) {
        pushToast("Price and amount required", "error");
        return;
      }
      await createOffer({
        merchant,
        asset,
        price: Number(price),
        available: Number(amount),
        payment_method: method,
        bank_name: bankName,
      });
      onClose();
    }

    return (
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={onClose} className="absolute inset-0 bg-black/50" />
            <motion.form onSubmit={submit} initial={{ y: 20 }} animate={{ y: 0 }} exit={{ y: 20 }} className="relative z-10 w-full max-w-xl rounded-2xl bg-slate-900/70 p-6 border border-slate-700 backdrop-blur-xl">
              <h3 className="text-lg font-semibold">Create New Offer</h3>
              <p className="text-xs text-slate-400 mt-1">Escrow-protected offers — will attempt to write to backend when authenticated.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                <label className="text-xs">Trader handle
                  <input value={merchant} onChange={(e) => setMerchant(e.target.value)} className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full" />
                </label>

                <label className="text-xs">Asset
                  <select value={asset} onChange={(e) => setAsset(e.target.value)} className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full">
                    <option>USDT</option>
                    <option>BTC</option>
                    <option>ETH</option>
                  </select>
                </label>

                <label className="text-xs">Price (INR)
                  <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full" />
                </label>

                <label className="text-xs">Amount
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full" />
                </label>

                <label className="text-xs">Payment method
                  <select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full">
                    <option>UPI</option>
                    <option>Bank Transfer</option>
                  </select>
                </label>

                <label className="text-xs md:col-span-2">Bank display
                  <input value={bankName} onChange={(e) => setBankName(e.target.value)} className="mt-1 p-2 rounded bg-slate-800 border border-slate-700 w-full" />
                </label>
              </div>

              <div className="flex gap-3 justify-end mt-6">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-700">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-black">Create Offer</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  /* Trade modal (5-step, buyer/seller) */
  function TradeModal({ open, offer, onClose }: { open: boolean; offer: Offer | null; onClose: () => void }) {
    const [step, setStep] = useState(1);
    const [perspective, setPerspective] = useState<"buyer" | "seller">("buyer");
    const [markedPaid, setMarkedPaid] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
      if (!open) {
        setStep(1);
        setPerspective("buyer");
        setMarkedPaid(false);
        setBusy(false);
      }
    }, [open]);

    if (!offer) return null;
    const gross = Math.round(offer.price * offer.available);
    const tds = calcTDS(offer.price, offer.available);
    const net = gross - tds;

    async function buyerMarkPaid() {
      setMarkedPaid(true);
      pushToast("Payment marked as paid. Seller will verify.", "info");
      setStep(4);
    }

    async function sellerRelease() {
      setBusy(true);
      pushToast("Releasing escrow — processing...", "info");
      const res = await executeTrade(offer);
      setBusy(false);
      if (res.ok) {
        pushToast("Escrow released — settlement complete", "success");
        setStep(5);
      } else {
        pushToast("Release failed (demo)", "error");
        setStep(5);
      }
    }

    return (
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={onClose} className="absolute inset-0 bg-black/50" />
            <motion.div initial={{ y: 20 }} animate={{ y: 0 }} exit={{ y: 20 }} className="relative z-10 w-[95%] md:w-[740px] bg-slate-900/70 p-5 rounded-2xl border border-slate-700 backdrop-blur-xl">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Trade • {offer.asset} — {offer.merchant}</h3>
                  <div className="text-xs text-slate-400 mt-1">5-step escrow flow (demo & live)</div>
                </div>
                <button onClick={onClose} className="text-slate-400">✕</button>
              </div>

              <div className="mt-4 flex gap-3">
                <button onClick={() => setPerspective("buyer")} className={`px-3 py-1 rounded-full ${perspective === "buyer" ? "bg-gradient-to-r from-cyan-400 to-indigo-500 text-black" : "bg-slate-800/40 text-slate-300"}`}>Buyer</button>
                <button onClick={() => setPerspective("seller")} className={`px-3 py-1 rounded-full ${perspective === "seller" ? "bg-gradient-to-r from-cyan-400 to-indigo-500 text-black" : "bg-slate-800/40 text-slate-300"}`}>Seller</button>
                <div className="ml-auto text-xs text-slate-400">Step {step}/5</div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-800/50 p-3 rounded border border-slate-700">
                  <div className="text-xs text-slate-400">Offer</div>
                  <div className="text-lg font-semibold mt-1">{offer.merchant}</div>
                  <div className="text-xs text-slate-400">{offer.bank_name}</div>
                </div>
                <div className="bg-slate-800/50 p-3 rounded border border-slate-700">
                  <div className="text-xs text-slate-400">Price</div>
                  <div className="text-2xl font-bold mt-1">{formatINR(offer.price)}</div>
                  <div className="text-xs text-slate-400 mt-1">Amount: {offer.available} {offer.asset}</div>
                  <div className="text-xs text-slate-400 mt-2">Gross: <strong>{formatINR(gross)}</strong></div>
                </div>
              </div>

              <div className="mt-6">
                {step === 1 && (
                  <div>
                    <p className="text-sm text-slate-300">Select perspective and continue to confirm trade details.</p>
                    <div className="flex justify-end mt-4">
                      <button onClick={() => setStep(2)} className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-black">Continue</button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-sm text-slate-300">Confirm amount and payment method.</p>
                    <div className="mt-3 rounded p-3 bg-slate-800/40 border border-slate-700">
                      <div className="text-xs text-slate-400">Payment method: {offer.payment_method}</div>
                      <div className="text-xs text-slate-400 mt-2">Proceed to payment step to see instructions.</div>
                    </div>
                    <div className="flex gap-2 justify-end mt-4">
                      <button onClick={() => setStep(1)} className="px-4 py-2 rounded-full border border-slate-700">Back</button>
                      <button onClick={() => setStep(3)} className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-black">Proceed to Payment</button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <p className="text-sm text-slate-300">Payment instructions — copy UPI id or bank details and transfer externally.</p>
                    <div className="mt-3 rounded p-3 bg-slate-800/40 border border-slate-700">
                      <div className="text-xs text-slate-400">UPI</div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="rounded px-3 py-1 bg-slate-800 text-sm">demo@bank</div>
                        <button onClick={() => { navigator.clipboard?.writeText("demo@bank"); pushToast("UPI copied"); }} className="px-2 py-1 border border-slate-700 rounded text-xs">Copy</button>
                      </div>
                      <div className="text-xs text-slate-400 mt-2">Account</div>
                      <div className="mt-1 text-sm">AC 0123456789 • IFSC: DEMO0001</div>
                    </div>
                    <div className="flex gap-2 justify-end mt-4">
                      <button onClick={() => setStep(2)} className="px-4 py-2 rounded-full border border-slate-700">Back</button>
                      {perspective === "buyer" ? (
                        <button onClick={buyerMarkPaid} className="px-4 py-2 rounded-full bg-emerald-500">Mark as Paid</button>
                      ) : (
                        <button onClick={() => { pushToast("Waiting for buyer to mark paid"); setStep(4); }} className="px-4 py-2 rounded-full bg-slate-700">Wait</button>
                      )}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    {perspective === "buyer" ? (
                      <>
                        <p className="text-sm text-slate-300">You have marked payment as made. Seller must verify and release crypto.</p>
                        <div className="flex gap-2 justify-end mt-4">
                          <button onClick={() => { setMarkedPaid(false); setStep(3); }} className="px-4 py-2 rounded-full border border-slate-700">Cancel Paid</button>
                          <button onClick={() => { setStep(5); pushToast("Waiting for seller release..."); }} className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-black">Waiting</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-slate-300">Buyer marked as paid. Verify payment off-chain, then release.</p>
                        <div className="flex gap-2 justify-end mt-4">
                          <button onClick={() => setStep(3)} className="px-4 py-2 rounded-full border border-slate-700">Back</button>
                          <button onClick={sellerRelease} className="px-4 py-2 rounded-full bg-emerald-500">{busy ? "Releasing..." : "Release Crypto"}</button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {step === 5 && (
                  <div>
                    <p className="text-sm text-slate-300">Settlement summary (TDS shown).</p>
                    <div className="mt-3 rounded p-3 bg-slate-800/50 border border-slate-700">
                      <div className="text-xs text-slate-400">Gross</div>
                      <div className="text-lg font-semibold">{formatINR(gross)}</div>
                      <div className="text-xs text-slate-400 mt-2">TDS (1%)</div>
                      <div className="text-lg font-semibold text-rose-400">{formatINR(tds)}</div>
                      <div className="text-xs text-slate-400 mt-2">Net</div>
                      <div className="text-lg font-semibold">{formatINR(net)}</div>
                    </div>
                    <div className="flex gap-2 justify-end mt-4">
                      <button onClick={() => { onClose(); setSelectedOffer(null); }} className="px-4 py-2 rounded-full border border-slate-700">Close</button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  /* Ledger panel */
  function LedgerCard() {
    return (
      <div className="rounded-2xl bg-slate-900/50 border border-slate-700 p-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Settlement Ledger</h4>
          <div className="flex gap-2 items-center">
            <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={() => {
              // export CSV
              const csv = trades.map(t => `${t.id},${t.timestamp},${t.buyer || ""},${t.seller || ""},${t.asset || ""},${t.price},${t.amount},${t.tds},${t.net}`).join("\n");
              const blob = new Blob([`id,timestamp,buyer,seller,asset,price,amount,tds,net\n${csv}`], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `ledger_${new Date().toISOString()}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}>Export CSV</button>
            <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={() => { const r = loadLocalTrades(); setTrades(r); pushToast("Loaded local trades"); }}>Load Local</button>
          </div>
        </div>

        <div className="mt-3 overflow-auto max-h-[340px]">
          <table className="w-full text-sm">
            <thead className="text-slate-400 text-xs">
              <tr>
                <th>Time</th><th>Buyer</th><th>Seller</th><th>Asset</th><th>Gross</th><th>TDS</th><th>Net</th>
              </tr>
            </thead>
            <tbody>
              {trades.length === 0 ? (
                <tr><td colSpan={7} className="py-6 text-center text-slate-400">No settled trades yet.</td></tr>
              ) : trades.map(tr => (
                <tr key={tr.id} className="border-t border-slate-800">
                  <td className="py-2 text-xs">{new Date(tr.timestamp).toLocaleString()}</td>
                  <td>{tr.buyer}</td>
                  <td>{tr.seller}</td>
                  <td>{tr.asset}</td>
                  <td>{formatINR(tr.price * tr.amount)}</td>
                  <td>{formatINR(tr.tds)}</td>
                  <td>{formatINR(tr.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* DevPanel visible in dev */
  function DevPanel() {
    return (
      <div className="fixed bottom-6 right-6 z-50 w-[340px] text-xs">
        <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-3 backdrop-blur-md">
          <div className="flex items-center justify-between mb-2">
            <div className="text-slate-300 font-semibold">Dev Panel</div>
            <div className="text-slate-400">Mode</div>
          </div>
          <div className="text-slate-300 text-[12px]">Backend: <span className="ml-2 text-slate-100">{API_BASE}</span></div>
          <div className="mt-2 text-[12px]">WS: <span className={wsConnected ? "text-emerald-400" : "text-amber-400"}>{wsConnected ? "connected" : "disconnected"}</span></div>
          <div className="mt-1 text-[12px]">Polling: <span className="ml-2 text-slate-100">{usingPolling ? "active" : "off"}</span></div>

          <div className="mt-3 h-[120px] overflow-auto text-[11px] text-slate-400 leading-5">
            {devLogs.length ? devLogs.map((l, i) => <div key={i}>{l}</div>) : <div className="text-slate-500">No logs yet</div>}
          </div>

          <div className="mt-2 flex gap-2">
            <button onClick={() => { const s = seedLocalOffers(); setOffers(s); pushToast("Seeded demo offers"); }} className="flex-1 px-2 py-1 rounded-md border border-slate-700 text-slate-200">Seed</button>
            <button onClick={async () => {
              // try refresh offers
              try {
                const r = await fetch(OFFERS_ENDPOINT);
                const body = await r.json();
                setOffers(Array.isArray(body) ? body.map(normalizeOffer) : (Array.isArray(body.orders) ? body.orders.map(normalizeOffer) : []));
                pushToast("Refreshed offers");
              } catch {
                pushToast("Refresh failed", "error");
              }
            }} className="px-2 py-1 rounded-md border border-slate-700 text-slate-200">Refresh</button>
          </div>
        </div>
      </div>
    );
  }

  /* Sovereign flow visual with pulseKey to re-run animation */
  function SovereignFlow({ keyPulse }: { keyPulse: number }) {
    return (
      <div className="rounded-2xl p-6 bg-slate-900/50 border border-slate-700 backdrop-blur-xl">
        <h4 className="font-semibold mb-2">Sovereign Rail — Transaction Flow</h4>
        <p className="text-xs text-slate-400 mb-3">User → Bank → Blockflow Escrow → Regulator</p>

        <div className="relative w-full h-44">
          <svg viewBox="0 0 1200 160" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id="gradRail" x1="0" x2="1">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>

            {/* base faint path */}
            <path d="M60 80 C 260 10, 460 10, 660 80 S 1060 150, 1140 80" stroke="rgba(100,210,255,0.08)" strokeWidth={8} fill="none" strokeLinecap="round" />

            {/* pulse path re-runs when keyPulse changes */}
            <motion.path
              key={keyPulse}
              d="M60 80 C 260 10, 460 10, 660 80 S 1060 150, 1140 80"
              stroke="url(#gradRail)"
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
              strokeDasharray="0 1 1000"
              initial={{ pathLength: 0, opacity: 0.9 }}
              animate={{ pathLength: [0, 1], opacity: [0.9, 0.6, 0] }}
              transition={{ duration: 1.6, ease: "easeInOut" }}
            />
          </svg>

          <div className="absolute top-4 left-6 w-44">
            <div className="rounded p-2 bg-slate-900/60 border border-slate-700 flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-cyan-400 to-indigo-500 flex items-center justify-center text-black font-bold">U</div>
              <div>
                <div className="font-semibold">User Wallet</div>
                <div className="text-xs text-slate-400">Initiates trade • KYC</div>
              </div>
            </div>
          </div>

          <div className="absolute top-4 left-[320px] w-44">
            <div className="rounded p-2 bg-slate-900/60 border border-slate-700 flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-emerald-400 to-cyan-400 flex items-center justify-center text-black font-bold">B</div>
              <div>
                <div className="font-semibold">Bank Node</div>
                <div className="text-xs text-slate-400">UPI / IMPS verification</div>
              </div>
            </div>
          </div>

          <div className="absolute top-4 left-[560px] w-48">
            <div className="rounded p-2 bg-slate-900/60 border border-slate-700 flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-violet-400 to-indigo-400 flex items-center justify-center text-black font-bold">E</div>
              <div>
                <div className="font-semibold">Blockflow Escrow</div>
                <div className="text-xs text-slate-400">Holds crypto • Enforces TDS</div>
              </div>
            </div>
          </div>

          <div className="absolute top-4 left-[920px] w-48">
            <div className="rounded p-2 bg-slate-900/60 border border-slate-700 flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-rose-400 to-fuchsia-400 flex items-center justify-center text-black font-bold">R</div>
              <div>
                <div className="font-semibold">Regulator Node</div>
                <div className="text-xs text-slate-400">Receives audit & tax logs</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------
     Render page
     ------------------------- */
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* HERO */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <div className="inline px-3 py-1 rounded-full bg-slate-800/60 text-xs text-cyan-300">Sovereign · Regulator-first</div>
            <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 mt-4">
              Blockflow P2P — UPI & Bank Transfers
            </h1>
            <p className="text-slate-400 mt-3 max-w-xl">Escrow-protected peer-to-peer INR ↔ crypto settlements. Tax enforced, KYC-verified, auditable — built for banks and regulators.</p>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowCreate(true)} className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-black font-semibold">+ New Offer</button>
              <button onClick={async () => {
                try {
                  const r = await fetch(OFFERS_ENDPOINT);
                  if (r.ok) {
                    const body = await r.json();
                    const arr = Array.isArray(body) ? body : body.orders ?? [];
                    setOffers(arr.map(normalizeOffer));
                    pushToast("Orderbook refreshed");
                    logDev("Manual refresh -> OK");
                  } else {
                    pushToast("Refresh failed", "error");
                  }
                } catch {
                  pushToast("Refresh failed", "error");
                }
              }} className="px-4 py-2 rounded-full border border-slate-700">Refresh</button>
            </div>

            <div className="flex gap-2 mt-4 items-center text-xs text-slate-400">
              <span className="px-2 py-1 rounded bg-slate-800/40">SOC2</span>
              <span className="px-2 py-1 rounded bg-slate-800/40">NPCI</span>
              <span className="px-2 py-1 rounded bg-slate-800/40">RBI (Sandbox)</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-slate-900/50 border border-slate-700 p-4">
              <div className="text-sm text-slate-300 font-semibold mb-2">Proof-of-Reserves (Demo)</div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-800/60 rounded p-3">
                  <div className="text-xs text-slate-400">Collateral Ratio</div>
                  <div className="text-2xl font-bold text-emerald-300">1.018x</div>
                </div>
                <div className="flex-1">
                  <div className="text-xs text-slate-400">Live P2P Snapshot</div>
                  <div className="text-sm text-slate-300 mt-2">Node health • Live demo feed • Auditable logs</div>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-2xl bg-slate-900/40 border border-slate-700">
              <div className="text-xs text-slate-400">Quick Stats</div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="bg-slate-800/50 p-3 rounded">
                  <div className="text-xs text-slate-400">Active Offers</div>
                  <div className="text-xl font-bold mt-1">{offers.length}</div>
                </div>
                <div className="bg-slate-800/50 p-3 rounded">
                  <div className="text-xs text-slate-400">Demo Volume</div>
                  <div className="text-xl font-bold mt-1">—</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Orderbook */}
        <section className="mt-8">
          <div className="rounded-2xl bg-slate-900/50 border border-slate-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold">Live P2P Order Book</h2>
                <div className="text-xs text-slate-400">Orders are escrow-protected and tax-enforced (demo).</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-xs text-slate-400">{wsConnected ? "WS: connected" : "WS: disconnected"}</div>
                <button onClick={() => { tryConnectWs(); }} className="px-3 py-1 rounded-md border border-slate-700 text-sm">Reconnect WS</button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-slate-400 text-xs">
                  <tr>
                    <th className="py-2 px-2 text-left">Trader</th>
                    <th>Asset</th>
                    <th>Price (INR)</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} className="py-6 text-center text-slate-400">Loading offers…</td></tr>
                  ) : offers.length === 0 ? (
                    <tr><td colSpan={7} className="py-6 text-center text-slate-400">No offers</td></tr>
                  ) : (
                    offers.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-3">
                            <Avatar name={o.merchant} />
                            <div>
                              <div className="text-sm font-semibold">{o.merchant}</div>
                              <div className="text-xs text-slate-400">{o.bank_name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="text-sm">{o.asset}</td>
                        <td className="text-sm">{formatINR(o.price)}</td>
                        <td className="text-sm">{o.available}</td>
                        <td className="text-sm">{o.payment_method}</td>
                        <td className="text-sm text-cyan-300">{o.status}</td>
                        <td className="text-right">
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => { setSelectedOffer(o); setShowTradeModal(true); }} className="px-3 py-1 rounded-md bg-gradient-to-r from-cyan-400 to-indigo-500 text-black text-sm">Trade</button>
                            <button onClick={async () => {
                              if (!confirm("Release & settle this offer? (demo)")) return;
                              await executeTrade(o);
                            }} className="px-3 py-1 rounded-md border border-slate-700 text-sm">Release</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* sovereign flow + ledger */}
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SovereignFlow keyPulse={pulseKey} />
            <div className="mt-6 rounded-2xl p-4 bg-slate-900/50 border border-slate-700">
              <h4 className="font-semibold mb-2">Compliance by Design</h4>
              <ul className="text-sm text-slate-300 space-y-2">
                <li><strong>KYC & Bank Linkage</strong> — Only verified users allowed (demo).</li>
                <li><strong>Smart Escrow Protection</strong> — Funds held until verification.</li>
                <li><strong>TDS Automation</strong> — 1% deduction demo enforced during settlement.</li>
              </ul>
            </div>
          </div>
          <div className="lg:col-span-1">
            <LedgerCard />
          </div>
        </section>
      </main>

      {/* Toasts */}
      <div className="fixed left-6 top-6 z-50">
        <div className="flex flex-col gap-2">
          {toasts.map((t) => <div key={t.id} className={`px-3 py-2 rounded-md ${t.kind === "success" ? "bg-emerald-400 text-black" : "bg-slate-800 text-white"}`}>{t.text}</div>)}
        </div>
      </div>

      <CreateOfferModal open={showCreate} onClose={() => setShowCreate(false)} />
      <TradeModal open={showTradeModal} offer={selectedOffer} onClose={() => setShowTradeModal(false)} />

      {process.env.NODE_ENV !== "production" && <DevPanel />}
    </div>
  );
}

