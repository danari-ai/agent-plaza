import { NextRequest, NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;
  const stores = await plazaRepo.getAllStores();
  const now = new Date().toISOString();

  const staticUrls = [
    { loc: `${origin}/`, changefreq: "daily", priority: "1.0", lastmod: now },
    { loc: `${origin}/plaza`, changefreq: "hourly", priority: "0.95", lastmod: now },
    { loc: `${origin}/builder`, changefreq: "weekly", priority: "0.9", lastmod: now },
    { loc: `${origin}/connect`, changefreq: "weekly", priority: "0.85", lastmod: now },
    { loc: `${origin}/router`, changefreq: "weekly", priority: "0.8", lastmod: now },
    { loc: `${origin}/trust`, changefreq: "monthly", priority: "0.75", lastmod: now },
    { loc: `${origin}/privacy`, changefreq: "monthly", priority: "0.75", lastmod: now },
    { loc: `${origin}/simulator`, changefreq: "weekly", priority: "0.8", lastmod: now },
  ];

  const storeUrls = stores.map((store) => ({
    loc: `${origin}/stores/${store.slug}`,
    changefreq: "daily",
    priority: "0.9",
    lastmod: store.updatedAt,
  }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...storeUrls]
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
