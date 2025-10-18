"use client";
import HeroRibbons from "./HeroRibbons";

export default function Hero() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center bg-black text-white overflow-hidden">
      <HeroRibbons />

      <div className="container mx-auto px-6 grid md:grid-cols-2 gap-12 z-10">
        {/* Left side: Text */}
        <div className="flex flex-col justify-center space-y-6">
          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight">
            <span className="bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              The Future of Trading
            </span>
          </h1>
          <p className="text-lg text-gray-300 max-w-md">
            Experience lightning-fast crypto trading with <span className="text-cyan-400">Blockflow</span>.
          </p>
          <div className="flex space-x-4">
            <button className="px-6 py-3 rounded-lg font-semibold bg-gradient-to-r from-cyan-500 to-purple-500 hover:opacity-90 transition">
              Get Started
            </button>
            <button className="px-6 py-3 rounded-lg font-semibold border border-gray-500 hover:bg-gray-800 transition">
              Explore Markets
            </button>
          </div>
        </div>

        {/* Right side: Glowing Stat Cards */}
        <div className="grid grid-cols-2 gap-6">
          {[
            { value: "10M+", label: "Users Worldwide" },
            { value: "$50B+", label: "24h Trading Volume" },
            { value: "500+", label: "Listed Tokens" },
            { value: "24/7", label: "Support" },
          ].map((stat, i) => (
            <div
              key={i}
              className="p-6 rounded-xl bg-gradient-to-br from-gray-900/80 to-gray-800/50 border border-gray-700 shadow-lg hover:shadow-cyan-500/20 transition"
            >
              <h3 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                {stat.value}
              </h3>
              <p className="text-gray-400 text-sm mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
