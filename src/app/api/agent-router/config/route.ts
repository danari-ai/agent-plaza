import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import { PROVIDER_PRESETS } from "@/lib/ai/teacher-router";
import { RouterModeSchema, TeacherRouteTargetSchema } from "@/lib/types";

const PatchRouterConfigSchema = z.object({
  routerMode: RouterModeSchema.optional(),
  confidenceThreshold: z.number().min(0.1).max(0.99).optional(),
  routes: z
    .object({
      rule_generation: TeacherRouteTargetSchema.optional(),
      log_audit: TeacherRouteTargetSchema.optional(),
      complex_escalation: TeacherRouteTargetSchema.optional(),
    })
    .optional(),
});

export async function GET() {
  const config = await plazaRepo.getRouterConfig();
  return NextResponse.json({
    config,
    providers: PROVIDER_PRESETS,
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

  const parsed = PatchRouterConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const current = await plazaRepo.getRouterConfig();
  const updated = await plazaRepo.updateRouterConfig({
    routerMode: parsed.data.routerMode,
    confidenceThreshold: parsed.data.confidenceThreshold,
    routes: parsed.data.routes
      ? {
          rule_generation:
            parsed.data.routes.rule_generation ?? current.routes.rule_generation,
          log_audit: parsed.data.routes.log_audit ?? current.routes.log_audit,
          complex_escalation:
            parsed.data.routes.complex_escalation ??
            current.routes.complex_escalation,
        }
      : undefined,
  });

  return NextResponse.json({ updated: true, config: updated });
}
