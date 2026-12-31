import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import { evaluateWithConfidenceEscalation } from "@/lib/ai/escalation-engine";

const EvaluateSchema = z.object({
  storeSlug: z.string().min(1),
  prompt: z.string().min(1),
  quantity: z.coerce.number().int().positive().optional().default(1),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storeSlug = searchParams.get("storeSlug") || undefined;

  const [config, profiles, fewShotExamples, escalationTickets] = await Promise.all([
    plazaRepo.getRouterConfig(),
    plazaRepo.getLocalAgentProfiles(),
    plazaRepo.getFewShotExamples(storeSlug),
    plazaRepo.getEscalationTickets(),
  ]);

  return NextResponse.json({
    config,
    profiles,
    fewShotExamples,
    escalationTickets,
  });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "유효한 JSON 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = EvaluateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const store = await plazaRepo.getStoreBySlug(parsed.data.storeSlug);
  if (!store) {
    return NextResponse.json(
      { error: "STORE_NOT_FOUND", message: "입점사를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const result = await evaluateWithConfidenceEscalation({
    store,
    prompt: parsed.data.prompt,
    quantity: parsed.data.quantity,
  });

  return NextResponse.json(result);
}
