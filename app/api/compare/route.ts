import { NextRequest, NextResponse } from "next/server";
import { searchPrices } from "@/lib/price-search";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    const result = searchPrices(q);
    return NextResponse.json(result, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, fresh: false }, { status: 500, headers: { "cache-control": "no-store" } });
  }
}
