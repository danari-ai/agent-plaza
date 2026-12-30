import { NextRequest, NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";
import { CATEGORY_META, computeOfferingMetrics, formatKrw } from "@/lib/types";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;
  const stores = await plazaRepo.getAllStores();

  const itemsXml = stores
    .map((store) => {
      const lead = store.offerings[0];
      const metrics = computeOfferingMetrics(lead);
      const title = `[${CATEGORY_META[store.category].shortLabel}] ${store.name} - ${lead.name} (${lead.normalizedUnitLabel} ${formatKrw(metrics.agentUnitPriceKrw)})`;
      return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${origin}/stores/${store.slug}</link>
      <guid isPermaLink="true">${origin}/stores/${store.slug}</guid>
      <description>${escapeXml(`${store.summary} 지역·배송: ${store.regionOrDelivery}`)}</description>
      <pubDate>${new Date(store.updatedAt).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>에이전트 광장 — 소상공인·1인 기업 AI 직거래 피드</title>
    <link>${origin}/plaza</link>
    <description>1분 무료 홈페이지로 입점한 소상공인·1인 기업의 최신 1단위 단가 및 에이전트 직거래 정보</description>
    <language>ko-KR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
