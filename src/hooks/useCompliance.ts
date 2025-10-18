import { useState, useEffect } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://blockflow-v5-1.onrender.com";

export function useCompliance() {
  const [flags, setFlags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function scan() {
    try {
      const res = await fetch(`${API_BASE}/api/compliance/scan`);
      setFlags(await res.json());
      setLoading(false);
    } catch (err) {
      console.error("Compliance scan failed:", err);
    }
  }

  useEffect(() => {
    scan();
    const interval = setInterval(scan, 12000);
    return () => clearInterval(interval);
  }, []);

  return { flags, loading };
}
