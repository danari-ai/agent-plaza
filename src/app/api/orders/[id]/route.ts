import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import { transitionMerchantDecision } from "@/lib/a2a/escrow";

const DecisionSchema = z.object({
  decision: z.enum(["ACCEPT", "REJECT"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "유효한 JSON 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = DecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await plazaRepo.updateOrder(id, (order) =>
    transitionMerchantDecision(order, parsed.data.decision)
  );

  if (!updated) {
    return NextResponse.json(
      { error: "ORDER_NOT_FOUND", message: "주문을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ updated: true, order: updated });
}
