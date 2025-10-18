"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

export default function HeroRibbons() {
  const [particles, setParticles] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    // Generate positions only when client-side is available
    const generated = [...Array(20)].map(() => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
    }));
    setParticles(generated);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900" />

      {/* Floating glowing blobs */}
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full mix-blend-screen blur-3xl opacity-40"
          style={{
            background:
              i === 0
                ? "radial-gradient(circle, rgba(148,163,184,0.6), transparent 70%)"
                : i === 1
                ? "radial-gradient(circle, rgba(56,189,248,0.6), transparent 70%)"
                : "radial-gradient(circle, rgba(168,85,247,0.6), transparent 70%)",
            width: "60vw",
            height: "60vw",
          }}
          animate={{
            x: [0, 100, -50, 0],
            y: [0, -50, 100, 0],
            scale: [1, 1.1, 0.9, 1],
          }}
          transition={{
            duration: 20 + i * 5,
            repeat: Infinity,
            repeatType: "mirror",
          }}
        />
      ))}

      {/* Small neon particles */}
      {particles.map((p, i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full bg-cyan-300/50 blur-sm"
          initial={{ x: p.x, y: p.y, opacity: 0.3 }}
          animate={{
            y: [p.y, p.y - 50, p.y],
            opacity: [0.2, 0.7, 0.2],
          }}
          transition={{
            duration: 12 + Math.random() * 10,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        />
      ))}
    </div>
  );
}
