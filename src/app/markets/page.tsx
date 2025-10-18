"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// Removed import Navbar from "@/components/Navbar";
// Removed import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronDown, BarChart3, TrendingUp, DollarSign } from "lucide-react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Markets page (light keynote / Blockflow style)
 *
 * FIX: Integrated a simplified Navbar component and replaced useRouter to resolve
 * dependency errors, ensuring the file is self-contained.
 */

/* ------------------------- Types ------------------------- */
type CoinGeckoMarket = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  total_volume: number;
  market_cap: number;
  sparkline_in_7d?: { price: number[] };
};

type AssetRow = {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  price: number;
  change: number;
  volume: number;
  marketCap: number;
  spark: number[];
};

/* ------------------------- Mock Data (MOCK_ASSETS) ------------------------- */
// This definition is required to resolve the "Cannot find name 'MOCK_ASSETS'" type error
const MOCK_ASSETS: ({ id: string; symbol: string; name: string; price: number; change: number; volume: number; liquidity: number; spark: number[] })[] = [
  { id: 'bitcoin', symbol: 'BTCUSDT', name: 'Bitcoin', price: 65000.45, change: 1.5, volume: 35000000000, liquidity: 1280000000000, spark: [58000, 60000, 62000, 64000, 65000] },
  { id: 'ethereum', symbol: 'ETHUSDT', name: 'Ethereum', price: 3400.99, change: 0.8, volume: 15000000000, liquidity: 400000000000, spark: [3100, 3250, 3350, 3400, 3380] },
  { id: 'solana', symbol: 'SOLUSDT', name: 'Solana', price: 155.20, change: -2.3, volume: 2500000000, liquidity: 65000000000, spark: [160, 158, 154, 156, 155] },
  { id: 'cardano', symbol: 'ADAUSDT', name: 'Cardano', price: 0.45, change: 0.1, volume: 500000000, liquidity: 15000000000, spark: [0.44, 0.45, 0.445, 0.45, 0.451] },
  { id: 'dogecoin', symbol: 'DOGEUSDT', name: 'Dogecoin', price: 0.15, change: 3.2, volume: 800000000, liquidity: 20000000000, spark: [0.14, 0.145, 0.15, 0.155, 0.16] },
];

/* ------------------------- Visual tokens (match homepage) ------------------------- */
const PALETTE = {
  bg: "#F7F8FB",
  card: "rgba(255,255,255,0.9)",
  border: "#E6E9F2",
  textPrimary: "#0F1724",
  textMuted: "#64748B",
  indigo: "#6366F1",
  cyan: "#06B6D4",
  shadow: "rgba(6,16,40,0.06)",
};

/* ------------------------- Integrated Navbar Component ------------------------- */
// Replaces the external "@/components/Navbar" import
const Navbar = () => {
    // Placeholder for navigation - in a real app, this would use a router
    const [activeTab, setActiveTab] = useState("Markets");

    const navItems = useMemo(() => [
        { name: "Home", href: "/home" },
        { name: "Trade", href: "/trade" },
        { name: "Markets", href: "/markets" },
        { name: "Futures", href: "/futures" },
    ], []);

    // Placeholder for routing logic
    const handleNavigation = (href: string) => {
        console.log(`Navigating to ${href} (Placeholder: In a real app, this would use useRouter)`);
        setActiveTab(navItems.find(item => item.href === href)?.name || "Markets");
    };

    return (
        <header
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 50,
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(10px)',
                borderBottom: `1px solid ${PALETTE.border}`,
                boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
            }}
            className="h-20 flex items-center"
        >
            <div className="max-w-7xl mx-auto w-full px-6 flex justify-between items-center">
                {/* Logo/Brand */}
                <div className="flex items-center gap-2">
                    <BarChart3 size={24} style={{ color: PALETTE.indigo }} />
                    <span style={{ fontWeight: 700, fontSize: 20, color: PALETTE.textPrimary }}>
                        BlockFlow
                    </span>
                </div>

                {/* Navigation Links */}
                <nav className="hidden md:flex items-center gap-1">
                    {navItems.map((item) => (
                        <button
                            key={item.name}
                            onClick={() => handleNavigation(item.href)}
                            style={{
                                padding: '8px 16px',
                                borderRadius: 8,
                                fontWeight: activeTab === item.name ? 700 : 500,
                                color: activeTab === item.name ? PALETTE.indigo : PALETTE.textMuted,
                                background: activeTab === item.name ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                                transition: 'all 0.2s',
                            }}
                            className="hover:bg-gray-100"
                        >
                            {item.name}
                        </button>
                    ))}
                </nav>

                {/* User/Action Buttons */}
                <div className="flex items-center gap-3">
                    <button
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '8px 16px',
                            borderRadius: 8,
                            border: `1px solid ${PALETTE.border}`,
                            color: PALETTE.textPrimary,
                            background: PALETTE.card,
                        }}
                    >
                        <DollarSign size={16} /> USD
                        <ChevronDown size={14} />
                    </button>
                    <button
                        style={{
                            padding: '8px 16px',
                            borderRadius: 8,
                            fontWeight: 600,
                            color: '#fff',
                            background: PALETTE.indigo,
                            boxShadow: '0 6px 20px rgba(99, 102, 241, 0.25)',
                        }}
                    >
                        Log In
                    </button>
                </div>
            </div>
        </header>
    );
};
// End of Integrated Navbar
/* ------------------------------------------------------------------------- */


/* ------------------------- Helpers ------------------------- */
const moneyShort = (n: number) => {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
};

const numberFmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 6 });

/* ------------------------- Mini Sparkline component (recharts) ------------------------- */
function MiniSpark({ data }: { data: number[] }) {
  // Recharts expects array of objects; map to { v, i }
  const series = (data || []).map((v, i) => ({ v, i }));
  if (!series.length) return <div className="w-28 h-7 opacity-40" />;

  // Determine stroke color: cyan if last >= first else indigo
  const stroke = series[series.length - 1].v >= series[0].v ? PALETTE.cyan : PALETTE.indigo;

  return (
    <div style={{ width: 140, height: 48 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series}>
          <XAxis dataKey="i" hide />
          <YAxis domain={["dataMin", "dataMax"]} hide />
          <RechartsTooltip
            contentStyle={{ display: "none" }}
            cursor={false}
            wrapperStyle={{ display: "none" }}
          />
          <Line
            dataKey="v"
            stroke={stroke}
            strokeWidth={2.2}
            dot={false}
            isAnimationActive={true}
            animationDuration={900}
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------- Row component (memo) ------------------------- */
const Row = React.memo(function Row({
  a,
  expanded,
  onToggle,
  onTrade,
}: {
  a: AssetRow;
  expanded: boolean;
  onToggle: (id: string) => void;
  onTrade: (symbol: string) => void;
}) {
  return (
    <>
      <tr
        onClick={() => onToggle(a.id)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onToggle(a.id);
        }}
        className="cursor-pointer hover:bg-white/6 transition-colors duration-200"
      >
        <td className="py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/5 flex items-center justify-center">
              {a.image ? (
                // coin image from API
                // set width/height to 36 so it fits nicely
                <img src={a.image} alt={a.symbol} width={36} height={36} className="object-contain" />
              ) : (
                // fallback: gradient initial
                <svg width={36} height={36} viewBox="0 0 48 48">
                  <defs>
                    <linearGradient id={`g${a.symbol}`} x1="0" x2="1">
                      <stop offset="0" stopColor={PALETTE.indigo} />
                      <stop offset="1" stopColor={PALETTE.cyan} />
                    </linearGradient>
                  </defs>
                  <rect rx="8" width="48" height="48" fill={`url(#g${a.symbol})`} />
                  <text x="50%" y="58%" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">
                    {a.symbol[0]}
                  </text>
                </svg>
              )}
            </div>

            <div>
              <div className="font-semibold" style={{ color: PALETTE.textPrimary }}>
                {a.symbol}
              </div>
              <div className="text-xs" style={{ color: PALETTE.textMuted }}>
                {a.name}
              </div>
            </div>
          </div>
        </td>

        <td className="py-4 font-medium" style={{ color: PALETTE.textPrimary }}>
          {numberFmt(a.price)}
        </td>

        <td className="py-4" style={{ color: a.change >= 0 ? "#059669" : "#DC2626" }}>
          {a.change?.toFixed(2)}%
        </td>

        <td className="py-4" style={{ color: PALETTE.textPrimary }}>
          {moneyShort(a.volume)}
        </td>

        <td className="py-4" style={{ color: PALETTE.textPrimary }}>
          {moneyShort(a.marketCap)}
        </td>
      </tr>

      <AnimatePresence>
        {expanded && (
          <tr>
            <td colSpan={5} className="p-4">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
                className="rounded-2xl p-4"
                style={{
                  background: "rgba(255,255,255,0.92)",
                  border: `1px solid ${PALETTE.border}`,
                  boxShadow: `0 12px 40px ${PALETTE.shadow}`,
                }}
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/5 flex items-center justify-center">
                      {a.image ? (
                        <img src={a.image} alt={a.symbol} width={56} height={56} className="object-contain" />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 flex items-center justify-center text-white font-bold">
                          {a.symbol[0]}
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={{ color: PALETTE.textPrimary }} className="font-bold text-lg">
                        {a.name} <span className="text-sm ml-2" style={{ color: PALETTE.textMuted }}>{a.symbol}</span>
                      </div>
                      <div className="text-sm" style={{ color: PALETTE.textMuted }}>
                        Price: <span className="font-medium">{numberFmt(a.price)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center justify-center md:justify-start gap-6">
                    <div>
                      <div className="text-xs" style={{ color: PALETTE.textMuted }}>
                        7d Sparkline
                      </div>
                      <div className="mt-1">
                        <MiniSpark data={a.spark} />
                      </div>
                    </div>

                    <div className="text-sm" style={{ color: PALETTE.textMuted }}>
                      <div>
                        24H Volume
                        <div className="font-medium" style={{ color: PALETTE.textPrimary }}>{moneyShort(a.volume)}</div>
                      </div>
                    </div>

                    <div className="text-sm" style={{ color: PALETTE.textMuted }}>
                      <div>
                        Market Cap
                        <div className="font-medium" style={{ color: PALETTE.textPrimary }}>{moneyShort(a.marketCap)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onTrade(a.symbol);
                      }}
                      className="px-4 py-2 rounded-lg text-white font-semibold"
                      style={{
                        background: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.cyan})`,
                        boxShadow: "0 8px 30px rgba(99,102,241,0.16)",
                      }}
                    >
                      Trade Now
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggle("");
                      }}
                      className="px-3 py-2 rounded-md border"
                      style={{ borderColor: PALETTE.border, background: "transparent" }}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </>
  );
});

/* ------------------------- Main Page ------------------------- */
export default function MarketsPage() {
  // Replaced useRouter with a console log placeholder for routing
  const router = {
      push: (path: string) => console.log(`Routing to: ${path} (Placeholder for next/navigation)`)
  };

  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [query, setQuery] = useState<string>("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    // fetch top 30 markets from coingecko with sparkline
    const fetchMarkets = async () => {
      try {
        setLoading(true);
        // Note: Using a CoinGecko demo URL for this environment.
        const url =
          "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=30&page=1&sparkline=true&price_change_percentage=24h";
        const res = await fetch(url);
        const data: CoinGeckoMarket[] = await res.json();
        // map to AssetRow
        const mapped = data.map((c) => ({
          id: c.id,
          symbol: (c.symbol ?? "").toUpperCase() + "USDT".replace("USDTUSDT", "USDT"), // best-effort symbol label
          name: c.name,
          image: c.image,
          price: c.current_price,
          change: c.price_change_percentage_24h ?? 0,
          volume: c.total_volume,
          marketCap: c.market_cap,
          spark: c.sparkline_in_7d?.price ?? [],
        }));
        if (mountedRef.current) {
          setAssets(mapped);
        }
      } catch (err) {
        console.error("Failed to fetch markets:", err);
        // fallback to local mock if needed
        if (mountedRef.current) setAssets((prev) => prev.length ? prev : MOCK_ASSETS.map((m) => ({
          id: m.id,
          symbol: m.symbol,
          name: m.name,
          image: undefined,
          price: m.price,
          change: m.change,
          volume: m.volume,
          marketCap: m.liquidity, // NOTE: mapping liquidity to marketCap here for mock
          spark: m.spark,
        })));
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    };

    fetchMarkets();

    // optional: refresh every 60 seconds
    const id = setInterval(() => {
      fetchMarkets();
    }, 60_000);

    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, []);

  // small local live drift for demo effect (keeps sparklines lively if API static)
  useEffect(() => {
    const id = setInterval(() => {
      setAssets((prev) =>
        prev.map((p) => {
          // shift sparkline by small random delta
          const newSpark = [...(p.spark.length ? p.spark : [])];
          if (newSpark.length) {
            const last = newSpark[newSpark.length - 1];
            const delta = last * ((Math.random() - 0.5) * 0.003);
            newSpark.push(Math.max(0, +(last + delta).toFixed(6)));
            if (newSpark.length > 24) newSpark.shift();
          }
          // small price jitter
          const jitter = 1 + (Math.random() - 0.5) * 0.002;
          return { ...p, price: +(p.price * jitter).toFixed(6), spark: newSpark };
        })
      );
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const onToggle = useCallback((id: string) => {
    setExpanded((s) => (s === id ? null : id));
  }, []);

  const onTrade = useCallback(
    (symbol: string) => {
      // open spot page with query param (Placeholder for actual router.push)
      router.push(`/spot?symbol=${symbol}`);
    },
    [router]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q));
  }, [assets, query]);

  const highlights = useMemo(() => {
    const hot = assets.slice(0, 3);
    const newListings = assets.slice(1, 4);
    const topGainers = [...assets].sort((a, b) => b.change - a.change).slice(0, 3);
    return { hot, newListings, topGainers };
  }, [assets]);

  return (
    <div style={{ background: `linear-gradient(180deg, ${PALETTE.bg} 0%, #EEF2F7 100%)` }} className="min-h-screen text-left">
      <Navbar />

      {/* ambient blue glow */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          transform: "translateX(-50%)",
          top: -160,
          width: "70%",
          height: 360,
          borderRadius: 200,
          filter: "blur(80px)",
          opacity: 0.5,
          background: `radial-gradient(circle at center, ${PALETTE.cyan}22, transparent 40%)`,
          pointerEvents: "none",
        }}
      />

      <main className="max-w-7xl mx-auto px-6 pt-28 pb-20">
        {/* header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
          <div>
            <h1 style={{ fontSize: 36, fontWeight: 800, backgroundImage: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.cyan})`, WebkitBackgroundClip: "text", color: "transparent" }}>
              Markets
            </h1>
            <div style={{ marginTop: 8, color: PALETTE.textMuted }}>Track top coins, new listings, and market movers.</div>
            <div style={{ marginTop: 12, height: 6, width: 144, borderRadius: 999, background: `linear-gradient(90deg, ${PALETTE.cyan}77, ${PALETTE.indigo}66)`, boxShadow: "0 6px 24px rgba(6,182,212,0.08)" }} />
          </div>

          <div className="flex items-center gap-3">
            <div style={{ position: "relative" }}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search assets, e.g. BTC"
                className="pl-10 pr-4 py-2 rounded-lg"
                style={{
                  background: "rgba(255,255,255,0.92)",
                  border: `1px solid ${PALETTE.border}`,
                  outline: "none",
                  color: PALETTE.textPrimary,
                }}
              />
              <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: PALETTE.textMuted }}>
                <Search size={16} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button style={{ background: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.cyan})`, color: "#fff", padding: "8px 14px", borderRadius: 999, boxShadow: "0 8px 30px rgba(99,102,241,0.12)" }}>
                Spot
              </button>
              <button style={{ background: "transparent", padding: "8px 14px", borderRadius: 999, border: `1px solid ${PALETTE.border}`, color: PALETTE.textPrimary }}>
                Futures
              </button>
            </div>
          </div>
        </div>

        {/* highlights cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[
            { title: "Hot Coins", list: highlights.hot },
            { title: "New Listings", list: highlights.newListings },
            { title: "Top Gainers", list: highlights.topGainers },
          ].map((card) => (
            <div key={card.title} style={{ padding: 20, borderRadius: 16, background: PALETTE.card, border: `1px solid ${PALETTE.border}`, boxShadow: `0 10px 30px ${PALETTE.shadow}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: PALETTE.textPrimary }}>{card.title}</div>
                <div style={{ fontSize: 12, color: PALETTE.textMuted }}>24h</div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {card.list.map((a) => (
                  <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 12, overflow: "hidden", background: "rgba(255,255,255,0.03)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {a.image ? <img src={a.image} alt={a.symbol} width={28} height={28} className="object-contain" /> : <div style={{ color: "#fff" }}>{a.symbol[0]}</div>}
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: PALETTE.textPrimary }}>{a.symbol}</div>
                        <div style={{ fontSize: 12, color: PALETTE.textMuted }}>{a.name}</div>
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: PALETTE.textPrimary }}>{numberFmt(a.price)}</div>
                      <div style={{ fontSize: 12, color: a.change >= 0 ? "#059669" : "#DC2626" }}>{a.change?.toFixed(2)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* table */}
        <section style={{ borderRadius: 16, padding: 16, background: PALETTE.card, border: `1px solid ${PALETTE.border}`, boxShadow: `0 10px 40px ${PALETTE.shadow}` }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: PALETTE.textMuted }}>Loading markets...</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 880 }}>
                <thead style={{ color: PALETTE.textMuted, fontSize: 14 }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: "14px 8px" }}>Contract</th>
                    <th style={{ textAlign: "left", padding: "14px 8px" }}>Price</th>
                    <th style={{ textAlign: "left", padding: "14px 8px" }}>Change</th>
                    <th style={{ textAlign: "left", padding: "14px 8px" }}>24H Volume</th>
                    <th style={{ textAlign: "left", padding: "14px 8px" }}>Market Cap</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <React.Fragment key={a.id}>
                      <tr
                        onClick={() => onToggle(a.id)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") onToggle(a.id);
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <td style={{ padding: "18px 8px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ width: 40, height: 40, borderRadius: 10, overflow: "hidden", background: "rgba(255,255,255,0.03)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              {a.image ? <img src={a.image} alt={a.symbol} width={32} height={32} /> : <div style={{ color: "#fff" }}>{a.symbol[0]}</div>}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: PALETTE.textPrimary }}>{a.symbol}</div>
                              <div style={{ fontSize: 12, color: PALETTE.textMuted }}>{a.name}</div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: "18px 8px", color: PALETTE.textPrimary, fontWeight: 600 }}>{numberFmt(a.price)}</td>

                        <td style={{ padding: "18px 8px", color: a.change >= 0 ? "#059669" : "#DC2626" }}>{a.change?.toFixed(2)}%</td>

                        <td style={{ padding: "18px 8px", color: PALETTE.textPrimary }}>{moneyShort(a.volume)}</td>

                        <td style={{ padding: "18px 8px", color: PALETTE.textPrimary }}>{moneyShort(a.marketCap)}</td>
                      </tr>

                      {/* Expand row */}
                      <AnimatePresence>
                        {expanded === a.id && (
                          <tr>
                            <td colSpan={5} style={{ padding: 12 }}>
                              <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 6 }}
                                transition={{ type: "spring", stiffness: 120, damping: 20 }}
                                style={{
                                  background: "rgba(255,255,255,0.95)",
                                  border: `1px solid ${PALETTE.border}`,
                                  borderRadius: 12,
                                  padding: 16,
                                  boxShadow: `0 14px 40px ${PALETTE.shadow}`,
                                }}
                              >
                                <div style={{ display: "flex", gap: 20, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                                    <div style={{ width: 64, height: 64, borderRadius: 12, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.02)" }}>
                                      {a.image ? <img src={a.image} alt={a.symbol} width={56} height={56} /> : <div style={{ color: "#fff", fontWeight: 700 }}>{a.symbol[0]}</div>}
                                    </div>

                                    <div>
                                      <div style={{ fontSize: 18, fontWeight: 700, color: PALETTE.textPrimary }}>{a.name} <span style={{ color: PALETTE.textMuted, fontSize: 12, marginLeft: 8 }}>{a.symbol}</span></div>
                                      <div style={{ marginTop: 6, color: PALETTE.textMuted }}>Price: <span style={{ color: PALETTE.textPrimary, fontWeight: 600 }}>{numberFmt(a.price)}</span></div>
                                    </div>
                                  </div>

                                  <div style={{ display: "flex", gap: 24, alignItems: "center", flex: 1 }}>
                                    <div>
                                      <div style={{ color: PALETTE.textMuted, fontSize: 12 }}>7d Sparkline</div>
                                      <div style={{ marginTop: 8 }}>
                                        <MiniSpark data={a.spark} />
                                      </div>
                                    </div>

                                    <div>
                                      <div style={{ color: PALETTE.textMuted, fontSize: 12 }}>24H Volume</div>
                                      <div style={{ marginTop: 6, fontWeight: 600, color: PALETTE.textPrimary }}>{moneyShort(a.volume)}</div>
                                    </div>

                                    <div>
                                      <div style={{ color: PALETTE.textMuted, fontSize: 12 }}>Market Cap</div>
                                      <div style={{ marginTop: 6, fontWeight: 600, color: PALETTE.textPrimary }}>{moneyShort(a.marketCap)}</div>
                                    </div>
                                  </div>

                                  <div style={{ display: "flex", gap: 8 }}>
                                    <button
                                      onClick={() => onTrade(a.symbol)}
                                      style={{
                                        background: `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.cyan})`,
                                        color: "#fff",
                                        padding: "10px 16px",
                                        borderRadius: 10,
                                        fontWeight: 700,
                                        boxShadow: "0 10px 30px rgba(99,102,241,0.12)",
                                      }}
                                    >
                                      Trade Now
                                    </button>

                                    <button
                                      onClick={() => setExpanded(null)}
                                      style={{
                                        border: `1px solid ${PALETTE.border}`,
                                        background: "transparent",
                                        padding: "8px 12px",
                                        borderRadius: 8,
                                      }}
                                    >
                                      Close
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div style={{ marginTop: 12, color: PALETTE.textMuted, fontSize: 12 }}>Live feed from CoinGecko · Data is for demo / testing.</div>
      </main>
    </div>
  );
}
