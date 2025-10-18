"use client";

import { useEffect, useRef } from "react";

interface Props {
  symbol?: string;   // e.g. "BINANCE:BTCUSDT"
  interval?: string; // e.g. "60" (1h)
}

export default function TradingViewWidget({
  symbol = "BINANCE:BTCUSDT",
  interval = "60",
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // clear previous widget
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/tv.js";
    script.async = true;
    script.onload = () => {
      // @ts-ignore
      if (typeof TradingView !== "undefined") {
        // @ts-ignore
        new TradingView.widget({
          container_id: containerRef.current.id,
          autosize: true,
          symbol: symbol,
          interval: interval,
          timezone: "Etc/UTC",
          theme: "dark",
          style: "1",
          locale: "en",
          toolbar_bg: "#0b0b0b",
          enable_publishing: false,
          hide_legend: false,
          allow_symbol_change: true,
          save_image: false,
        });
      }
    };

    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [symbol, interval]);

  return (
    <div
      id="tradingview_widget"
      ref={containerRef}
      className="w-full h-[500px] rounded-xl border border-gray-800"
    />
  );
}
