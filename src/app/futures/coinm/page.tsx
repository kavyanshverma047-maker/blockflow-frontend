"use client";

// --- Mock Hook to resolve ERROR: Could not resolve "@hooks/useMarketData" ---
// In a real Next.js application, you would ensure that the path alias for @hooks 
// is correctly configured in tsconfig.json and that the useMarketData file exists.
// For this single-file environment, we define the hook here.
const useMarketData = ({ symbol }: { symbol: string }) => {
    // Mock data structures to match expected usage below
    const mockTrades = Array.from({ length: 5 }).map((_, i) => ({
        id: i,
        price: 35000 + i * 10,
        qty: 0.5 + i * 0.1,
        time: Date.now() - i * 1000,
    }));
    const mockOrderbook = {
        bids: Array.from({ length: 5 }).map((_, i) => [35000 - i * 5, 10 - i]),
        asks: Array.from({ length: 5 }).map((_, i) => [35001 + i * 5, 10 + i]),
    };
    const mockSummary = {
        symbol: symbol.toUpperCase(),
        lastPrice: mockTrades[0].price,
        volume24h: 150000,
        fundingRate: 0.0001,
    };

    return {
        trades: mockTrades,
        orderbook: mockOrderbook,
        summary: mockSummary,
        wsConnected: true, // Always connected in mock
    };
};
// -------------------------------------------------------------------------

export default function CoinmFuturesPage() {
    // We now call the locally defined mock hook
    const { trades, orderbook, summary, wsConnected } = useMarketData({
        symbol: "coinm",
    });

    // Safe loading placeholder
    // Logic: We are loading if trades are missing OR orderbook bids are missing.
    const isLoading = !trades?.length || !orderbook?.bids?.length;

    if (isLoading) {
        return (
            <div className="text-center text-gray-400 mt-20 font-inter">
                Loading live COIN-M futures data...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900 p-4 sm:p-6 lg:p-8 font-inter">
            <h1 className="text-3xl font-bold text-amber-400 mb-6 flex items-center justify-between">
                COIN-M Futures Market
                <span
                    className={`text-sm px-3 py-1 rounded-full transition-all duration-300 ${
                        wsConnected
                            ? "bg-emerald-600/20 text-emerald-300"
                            : "bg-red-600/20 text-red-300 animate-pulse"
                    }`}
                >
                    {wsConnected ? "Connected" : "Disconnected"}
                </span>
            </h1>

            {/* Placeholder for the rest of your components */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl h-96">
                        <h2 className="text-xl font-semibold text-gray-100 mb-4">
                            Trade Feed ({trades.length} entries)
                        </h2>
                        {/* Render Trades component here */}
                        <p className="text-gray-400">Trade data rendering placeholder...</p>
                    </div>
                </div>
                <div className="lg:col-span-1">
                    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl h-96 overflow-y-auto">
                        <h2 className="text-xl font-semibold text-gray-100 mb-4">
                            Order Book (Bids: {orderbook?.bids?.length ?? 0}, Asks: {orderbook?.asks?.length ?? 0})
                        </h2>
                        {/* Render OrderBook component here */}
                        <p className="text-gray-400">Order book data rendering placeholder...</p>
                    </div>
                </div>
            </div>
            
            {/* Display summary data at the bottom */}
            <div className="mt-6 bg-gray-800 p-4 rounded-xl shadow-2xl">
                <h2 className="text-lg font-semibold text-gray-100">Market Summary</h2>
                <pre className="text-sm text-gray-400 mt-2 whitespace-pre-wrap">
                    {JSON.stringify(summary, null, 2)}
                </pre>
            </div>
        </div>
    );
}
