import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://blockflow-v5-1.onrender.com";

export function useLeaderboard() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadLeaders() {
    try {
      const res = await fetch(`${API_BASE}/api/leaderboard`);
      setLeaders(await res.json());
      setLoading(false);
    } catch (err) {
      console.error("Leaderboard fetch failed:", err);
    }
  }

  useEffect(() => {
    loadLeaders();
    const interval = setInterval(loadLeaders, 8000);
    return () => clearInterval(interval);
  }, []);

  return { leaders, loading };
}
