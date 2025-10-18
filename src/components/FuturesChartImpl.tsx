"use client";

import { useEffect, useRef } from "react";
import { createChart } from "lightweight-charts";

export default function FuturesChartImpl() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;

    try {
      const chart: any = createChart(ref.current, { width: 600, height: 400 });
      console.log("Chart created:", chart);

      if (chart.addLineSeries) {
        const series = chart.addLineSeries();
        series.setData([
          { time: "2024-01-01", value: 100 },
          { time: "2024-01-02", value: 105 },
          { time: "2024-01-03", value: 102 },
        ]);
      } else {
        console.error("addLineSeries not found on chart:", chart);
      }
    } catch (err) {
      console.error("createChart error:", err);
    }
  }, []);

  return <div ref={ref} className="w-full h-[400px] bg-black text-white">Chart goes here</div>;
}
