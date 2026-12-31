import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import {
  buildDeterministicRulesJson,
  buildStoreRulesMarkdown,
  teacherRouter,
} from "@/lib/ai/teacher-router";

const GenerateRulesSchema = z.object({
  storeSlug: z.string().min(1),
});

const RulesActionSchema = z.object({
  storeSlug: z.string().min(1),
  action: z.enum(["APPROVE_DRAFT", "REJECT_DRAFT", "ROLLBACK"]),
  versionId: z.string().optional(),
});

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

  const parsed = GenerateRulesSchema.safeParse(body);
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

  const config = await plazaRepo.getRouterConfig();
  const baseRulesMd = buildStoreRulesMarkdown(
    store,
    config.routes.rule_generation.provider
  );
  const rulesJson = buildDeterministicRulesJson(store);

  const teacherResult = await teacherRouter.invoke({
    task: "rule_generation",
    config,
    systemPrompt:
      "Refine this plain Markdown RULES.md for a local store agent. Keep all numeric KRW prices untouched. Output plain Markdown only.",
    userPrompt: baseRulesMd,
    fallbackText: baseRulesMd,
  });

  const savedProfile = await plazaRepo.upsertLocalAgentProfile({
    storeSlug: store.slug,
    storeName: store.name,
    rulesMarkdown: teacherResult.text,
    deterministicRulesJson: rulesJson,
    confidenceThreshold: config.confidenceThreshold,
    generatedByProvider: teacherResult.provider,
    updatedAt: new Date().toISOString(),
  });

  return NextResponse.json({
    updated: true,
    teacherUsed: {
      provider: teacherResult.provider,
      model: teacherResult.model,
      mode: teacherResult.mode,
    },
    profile: savedProfile,
  });
}

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "유효한 JSON 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = RulesActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { storeSlug, action, versionId } = parsed.data;
  let profile = null;

  if (action === "APPROVE_DRAFT") {
    profile = await plazaRepo.approveStoreRulesDraft(storeSlug);
  } else if (action === "REJECT_DRAFT") {
    profile = await plazaRepo.rejectStoreRulesDraft(storeSlug);
  } else if (action === "ROLLBACK") {
    profile = await plazaRepo.rollbackStoreRules(storeSlug, versionId);
  }

  if (!profile) {
    return NextResponse.json(
      {
        error: "NOT_FOUND",
        message: "승인 대기 초안 또는 롤백 가능한 이전 버전이 없습니다.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    updated: true,
    action,
    profile,
  });
}
