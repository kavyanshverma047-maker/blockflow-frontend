"use client";

import { useEffect, useState } from "react";

type TickerData = {
  id: string;
  symbol: string;
  price: number;
  change: number;
};

export default function MarketTicker() {
  const [tickers, setTickers] = useState<TickerData[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/ticker");
        const data = await res.json();

        if (!Array.isArray(data)) {
          console.error("Ticker API error:", data);
          return;
        }

        const formatted: TickerData[] = data.map((coin: any) => ({
          id: coin.id,
          symbol: coin.symbol.toUpperCase() + "/USDT",
          price: coin.current_price,
          change: coin.price_change_percentage_24h ?? 0,
        }));

        setTickers(formatted);
      } catch (err) {
        console.error("Error fetching prices", err);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white py-2 shadow-md">
      {/* Subtle animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-pink-500/10 to-yellow-500/10 animate-gradient-move"></div>

      {/* Marquee */}
      <div className="animate-marquee flex items-center space-x-12 whitespace-nowrap text-sm font-medium relative z-10">
        {tickers.length > 0 ? (
          tickers.map((t) => (
            <span
              key={t.id}
              className={`px-2 py-0.5 rounded transition-transform hover:scale-105 ${
                t.change >= 0 ? "text-green-400" : "text-red-400"
              }`}
            >
              {t.symbol} ${t.price.toLocaleString()} ({t.change.toFixed(2)}%)
            </span>
          ))
        ) : (
          <span className="opacity-70">Loading market data...</span>
        )}
      </div>
    </div>
  );
}
