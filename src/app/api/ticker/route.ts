import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,binancecoin,ripple",
      { cache: "no-store" }
    );

    if (!res.ok) {
      return NextResponse.json([]);
    }

    const data = await res.json();

    // Ensure it's always an array
    if (!Array.isArray(data)) {
      return NextResponse.json([]);
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json([]); // fallback safe response
  }
}
