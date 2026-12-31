import { NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";

export async function GET() {
  const [routerConfig, localAgentProfiles, fewShotExamples, escalationTickets] =
    await Promise.all([
      plazaRepo.getRouterConfig(),
      plazaRepo.getLocalAgentProfiles(),
      plazaRepo.getFewShotExamples(),
      plazaRepo.getEscalationTickets(),
    ]);

  const bundle = {
    schemaVersion: "1.0.0",
    exportedAt: new Date().toISOString(),
    vendorLockIn: false,
    format: "portable-markdown-and-json-schema",
    routerConfig,
    localAgentProfiles,
    fewShotExamples,
    escalationTickets,
  };

  return new NextResponse(JSON.stringify(bundle, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="agent-plaza-knowledge-vault.json"',
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}
