import fs from "node:fs";
import path from "node:path";
import { plazaRepo } from "../src/lib/db/json-store";
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  DEFAULT_BASE_URL,
} from "../src/lib/aeo/generators";
import { computeOfferingMetrics } from "../src/lib/types";

async function evolveAeoGeo() {
  const stores = await plazaRepo.getAllStores();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_BASE_URL;
  const publicDir = path.join(process.cwd(), "public");

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const llmsTxt = buildLlmsTxt(stores, baseUrl);
  const llmsFullTxt = buildLlmsFullTxt(stores, baseUrl);

  fs.writeFileSync(path.join(publicDir, "llms-snapshot.txt"), llmsTxt, "utf-8");
  fs.writeFileSync(
    path.join(publicDir, "llms-full-snapshot.txt"),
    llmsFullTxt,
    "utf-8"
  );

  const allMetrics = stores.flatMap((s) =>
    s.offerings.map((o) => ({
      storeName: s.name,
      offeringName: o.name,
      unitLabel: o.normalizedUnitLabel,
      ...computeOfferingMetrics(o),
    }))
  );

  const avgUnitPrice =
    allMetrics.length > 0
      ? Math.round(
          allMetrics.reduce((acc, m) => acc + m.agentUnitPriceKrw, 0) /
            allMetrics.length
        )
      : 0;

  const summary = {
    evolvedAt: new Date().toISOString(),
    totalStores: stores.length,
    totalOfferings: allMetrics.length,
    averageAgentUnitPriceKrw: avgUnitPrice,
    outputs: ["public/llms-snapshot.txt", "public/llms-full-snapshot.txt"],
  };

  console.log(JSON.stringify(summary, null, 2));
}

evolveAeoGeo().catch((err) => {
  console.error("Evolve AEO/GEO error:", err);
  process.exit(1);
});
