import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://blockflow-v5-1.onrender.com";

export function usePositions(userId?: string) {
  const [open, setOpen] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadPositions() {
    try {
      const [o, h] = await Promise.all([
        fetch(`${API_BASE}/api/positions/open?user_id=${userId || 1}`),
        fetch(`${API_BASE}/api/positions/history?user_id=${userId || 1}`),
      ]);
      setOpen(await o.json());
      setHistory(await h.json());
      setLoading(false);
    } catch (err) {
      console.error("Positions fetch failed:", err);
    }
  }

  useEffect(() => {
    loadPositions();
    const interval = setInterval(loadPositions, 4000);
    return () => clearInterval(interval);
  }, [userId]);

  return { open, history, loading };
}
