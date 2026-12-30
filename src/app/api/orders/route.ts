import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import { verifyKyaDelegation } from "@/lib/a2a/kya-guard";
import { buildReceiptCsv, createEscrowOrderRecord } from "@/lib/a2a/escrow";
import { calculateOrderQuote } from "@/lib/types";

const DirectOrderSchema = z.object({
  storeSlug: z.string().min(1),
  offeringId: z.string().min(1),
  quantity: z.coerce.number().int().positive().default(1),
  buyerPromptSummary: z.string().min(1).default("홈페이지 직접 주문·예약"),
  specialRequest: z.string().optional().default(""),
  paymentMethod: z.enum(["FIAT_TOKEN", "USDC_X402"]).optional().default("FIAT_TOKEN"),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get("storeId") || undefined;
  const format = searchParams.get("format") || "json";

  const orders = await plazaRepo.getAllOrders(storeId);

  if (format === "csv") {
    const csv = buildReceiptCsv(orders);
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="agent-plaza-receipts.csv"',
      },
    });
  }

  return NextResponse.json({ total: orders.length, orders });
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

  const parsed = DirectOrderSchema.safeParse(body);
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

  const offering = store.offerings.find((o) => o.id === parsed.data.offeringId);
  if (!offering) {
    return NextResponse.json(
      { error: "OFFERING_NOT_FOUND", message: "상품을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const quote = calculateOrderQuote(offering, parsed.data.quantity);
  const kyaToken = req.headers.get("x-agent-kya-token");
  const kya = await verifyKyaDelegation({
    rawToken: kyaToken,
    amountKrw: quote.finalAmountKrw,
    promptSummary: parsed.data.buyerPromptSummary,
  });

  if (kya.decision === "BLOCKED" || !kya.agent) {
    return NextResponse.json(
      { error: "KYA_BLOCKED", reason: kya.reason },
      { status: 403 }
    );
  }

  const requireHumanApproval = kya.decision === "HUMAN_APPROVAL_REQUIRED";
  const order = createEscrowOrderRecord({
    store,
    offering,
    quantity: parsed.data.quantity,
    agent: kya.agent,
    buyerPromptSummary: parsed.data.buyerPromptSummary,
    specialRequest: parsed.data.specialRequest,
    paymentMethod: parsed.data.paymentMethod,
    requireHumanApproval,
  });

  await plazaRepo.createOrder(order);
  if (!requireHumanApproval) {
    await plazaRepo.recordKyaSpend(kya.tokenUsed, order.finalAmountKrw);
  }

  return NextResponse.json({ created: true, order, kya: kya.reason }, { status: 201 });
}
