"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  LineChart,
  TrendingUp,
  Users,
  BarChart2,
  Wallet,
  Coins,
  Shield,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState<number | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navItems = [
    { label: "Buy Crypto", href: "/spot" },
    { label: "Markets", href: "/markets" },
    {
      label: "Trade",
      submenu: {
        basic: [
          {
            label: "Spot",
            desc: "Buy & sell instantly",
            icon: <LineChart size={16} />,
            href: "/spot",
          },
          {
            label: "Margin",
            desc: "Trade with leverage",
            icon: <TrendingUp size={16} />,
            href: "/margin",
          },
          {
            label: "P2P",
            desc: "Bank transfers & UPI",
            icon: <Users size={16} />,
            href: "/p2p",
          },
        ],
        advanced: [
          {
            label: "Trading Bots",
            desc: "Automated smart trading",
            icon: <BarChart2 size={16} />,
            href: "/bots",
          },
          {
            label: "Copy Trading",
            desc: "Follow pro traders",
            icon: <Wallet size={16} />,
            href: "/copytrading",
          },
        ],
      },
    },
    {
      label: "Futures",
      submenu: {
        basic: [
          {
            label: "USDⓈ-M Futures",
            desc: "Contracts in USDT",
            icon: <Coins size={16} />,
            href: "/futures/usdm",
          },
          {
            label: "COIN-M Futures",
            desc: "Contracts in crypto",
            icon: <Coins size={16} />,
            href: "/futures/coinm",
          },
        ],
        advanced: [
          {
            label: "Options",
            desc: "Flexible risk control",
            icon: <Shield size={16} />,
            href: "/options",
          },
        ],
      },
    },
    {
      label: "Earn",
      submenu: {
        basic: [
          {
            label: "Staking",
            desc: "Lock crypto & earn",
            icon: <Coins size={16} />,
            href: "/staking",
          },
          {
            label: "Savings",
            desc: "Flexible earnings",
            icon: <Wallet size={16} />,
            href: "/savings",
          },
        ],
        advanced: [
          {
            label: "Launchpool",
            desc: "Farm new tokens early",
            icon: <TrendingUp size={16} />,
            href: "/launchpool",
          },
        ],
      },
    },
    {
      label: "More",
      submenu: {
        basic: [
          {
            label: "Academy",
            desc: "Learn & earn crypto",
            icon: <BookOpen size={16} />,
            href: "/academy",
          },
        ],
        advanced: [
          {
            label: "Research",
            desc: "Market insights & reports",
            icon: <LineChart size={16} />,
            href: "/research",
          },
        ],
      },
    },
  ];

  const handleMenuEnter = (i: number) => {
    if (hoverTimeout) clearTimeout(hoverTimeout);
    setActiveMenu(i);
  };

  const handleMenuLeave = () => {
    const timeout = setTimeout(() => setActiveMenu(null), 200);
    setHoverTimeout(timeout);
  };

  return (
    <nav
      className={`fixed top-0 left-0 w-full transition-all duration-300 ${
        isScrolled ? "backdrop-blur-md bg-white/70 shadow-sm" : "bg-transparent"
      } z-50`}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* LOGO */}
        <Link
          href="/"
          className="text-2xl font-bold bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] bg-clip-text text-transparent"
        >
          Blockflow
        </Link>

        {/* NAV MENU */}
        <div className="hidden md:flex items-center gap-8 relative">
          {navItems.map((item, index) => (
            <div
              key={index}
              className="relative group"
              onMouseEnter={() => handleMenuEnter(index)}
              onMouseLeave={handleMenuLeave}
            >
              {/* Top-level button */}
              <button
                onClick={() => {
                  if (!item.submenu && item.href) router.push(item.href);
                }}
                className="flex items-center gap-1 text-sm font-medium text-gray-800 hover:text-cyan-600 relative transition"
              >
                {item.label}
                {item.submenu && <ChevronDown size={14} />}
                <span className="absolute left-0 -bottom-1 w-0 h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300 group-hover:w-full"></span>
              </button>

              {/* Animated Dropdown */}
              <AnimatePresence>
                {item.submenu && activeMenu === index && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-0 w-[480px] bg-white/90 backdrop-blur-xl shadow-2xl rounded-2xl border border-gray-100 overflow-hidden pointer-events-auto"
                  >
                    <div className="grid grid-cols-2 divide-x divide-gray-100">
                      <div className="flex flex-col">
                        {item.submenu.basic.map((sub, i) => (
                          <motion.button
                            whileHover={{ scale: 1.02, backgroundColor: "#f9fafb" }}
                            key={i}
                            onClick={() => router.push(sub.href)}
                            className="flex items-start gap-3 px-4 py-3 text-left transition"
                          >
                            <div className="mt-1 text-indigo-600">{sub.icon}</div>
                            <div>
                              <div className="text-sm font-semibold text-gray-800">{sub.label}</div>
                              <div className="text-xs text-gray-500">{sub.desc}</div>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                      <div className="flex flex-col">
                        {item.submenu.advanced.map((sub, i) => (
                          <motion.button
                            whileHover={{ scale: 1.02, backgroundColor: "#f9fafb" }}
                            key={i}
                            onClick={() => router.push(sub.href)}
                            className="flex items-start gap-3 px-4 py-3 text-left transition"
                          >
                            <div className="mt-1 text-cyan-500">{sub.icon}</div>
                            <div>
                              <div className="text-sm font-semibold text-gray-800">{sub.label}</div>
                              <div className="text-xs text-gray-500">{sub.desc}</div>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* RIGHT SIDE BUTTONS */}
        <div className="hidden md:flex items-center gap-4">
          <button
            onClick={() => router.push("/login")}
            className="text-sm font-medium text-gray-800 hover:text-cyan-600 transition"
          >
            Log In
          </button>
          <button
            onClick={() => router.push("/register")}
            className="px-5 py-2 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white font-semibold shadow-md hover:shadow-lg transition"
          >
            Get Started
          </button>
        </div>
      </div>
    </nav>
  );
}
