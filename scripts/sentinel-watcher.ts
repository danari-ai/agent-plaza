import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { plazaRepo } from "../src/lib/db/json-store";
import { StoreSchema } from "../src/lib/types";

const AgentFeedResponseSchema = z.object({
  schemaVersion: z.string(),
  updatedAt: z.string(),
  mcpEndpoint: z.string(),
  totalStores: z.number().int().nonnegative(),
  totalOfferings: z.number().int().nonnegative(),
  items: z.array(
    z.object({
      offeringId: z.string(),
      storeSlug: z.string(),
      storeName: z.string(),
      category: z.enum(["saas", "local_dining", "wholesale"]),
      agentFinalPriceKrw: z.number().nonnegative(),
      agentUnitPriceKrw: z.number().nonnegative(),
    })
  ),
});

interface DriftEntry {
  source: string;
  fieldPath: string;
  expected: string;
  actual: string;
  suspectedCause: string;
}

async function runWatcher() {
  const drifts: DriftEntry[] = [];
  const checkedAt = new Date().toISOString();

  // 1. Validate local DB store schemas strictly via Zod (never passing raw free text to prompts)
  const stores = await plazaRepo.getAllStores();
  for (const store of stores) {
    const res = StoreSchema.safeParse(store);
    if (!res.success) {
      for (const issue of res.error.issues) {
        drifts.push({
          source: `store:${store.slug || store.id}`,
          fieldPath: issue.path.join("."),
          expected: issue.code,
          actual: issue.message,
          suspectedCause: "Store schema mismatch in repository storage",
        });
      }
    }
  }

  // 2. Optional live HTTP check if target base URL is reachable
  const baseUrl = process.env.SENTINEL_BASE_URL || "http://localhost:3000";
  let liveFeedChecked = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const feedRes = await fetch(`${baseUrl}/api/agent-feed`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (feedRes.ok) {
      liveFeedChecked = true;
      const json = await feedRes.json();
      const parsed = AgentFeedResponseSchema.safeParse(json);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          drifts.push({
            source: "GET /api/agent-feed",
            fieldPath: issue.path.join("."),
            expected: issue.code,
            actual: issue.message,
            suspectedCause: "Agent feed response contract drift",
          });
        }
      }
    }
  } catch {
    // Local offline dry-run mode: DB check already completed
  }

  const report = {
    checkedAt,
    driftDetected: drifts.length > 0,
    totalStoresChecked: stores.length,
    liveFeedChecked,
    drifts,
  };

  const reportPath = path.join(process.cwd(), "drift-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf-8");

  console.log(JSON.stringify(report, null, 2));
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `drift_detected=${report.driftDetected}\n`
    );
  }

  if (report.driftDetected) {
    process.exitCode = 1;
  }
}

runWatcher().catch((err) => {
  console.error("Sentinel watcher error:", err);
  process.exit(1);
});
