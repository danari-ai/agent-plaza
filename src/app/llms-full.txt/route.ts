import { NextRequest, NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";
import { buildLlmsFullTxt } from "@/lib/aeo/generators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const stores = await plazaRepo.getAllStores();
  const origin = new URL(req.url).origin;
  const content = buildLlmsFullTxt(stores, origin);

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
