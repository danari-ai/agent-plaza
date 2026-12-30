import { NextRequest, NextResponse } from "next/server";
import { discoverNearbyMerchants } from "@/lib/external/local-discovery";

export const dynamic = "force-dynamic";

// Default: Seoul Seongsu-dong (37.5445, 127.0560)
const DEFAULT_LAT = 37.5445;
const DEFAULT_LNG = 127.056;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latParam = Number(searchParams.get("lat"));
  const lngParam = Number(searchParams.get("lng"));
  const radiusParam = Number(searchParams.get("radius"));

  const lat = Number.isFinite(latParam) && latParam !== 0 ? latParam : DEFAULT_LAT;
  const lng = Number.isFinite(lngParam) && lngParam !== 0 ? lngParam : DEFAULT_LNG;
  const radius =
    Number.isFinite(radiusParam) && radiusParam >= 300 && radiusParam <= 10000
      ? radiusParam
      : 1500;

  const result = await discoverNearbyMerchants(lat, lng, radius);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, max-age=120" },
  });
}
