import { useState, useEffect } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://blockflow-v5-1.onrender.com";

export function useAudit() {
  const [ledger, setLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadLedger() {
    try {
      const res = await fetch(`${API_BASE}/api/audit/ledger`);
      setLedger(await res.json());
      setLoading(false);
    } catch (err) {
      console.error("Audit ledger fetch failed:", err);
    }
  }

  useEffect(() => {
    loadLedger();
    const interval = setInterval(loadLedger, 10000);
    return () => clearInterval(interval);
  }, []);

  return { ledger, loading };
}
