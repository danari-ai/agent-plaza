import crypto from "node:crypto";
import {
  CATEGORY_META,
  calculateOrderQuote,
  type AgentOrder,
  type KyaAgentProfile,
  type Offering,
  type Store,
  type TaxReceipt,
} from "../types";

const PLATFORM_FEE_RATE = 0.05; // 5% platform escrow fee
const AGENT_REBATE_SHARE = 0.25; // 25% of platform fee rebated to agent developer

export function buildTaxReceipt(params: {
  orderNumber: string;
  store: Store;
  subtotalKrw: number;
  discountTotalKrw: number;
  finalAmountKrw: number;
  paymentMethod: "FIAT_TOKEN" | "USDC_X402";
  departmentTag: string;
  buyerPromptSummary: string;
  issuedAt: string;
}): TaxReceipt {
  const supplyValueKrw = Math.round(params.finalAmountKrw / 1.1);
  const vatKrw = params.finalAmountKrw - supplyValueKrw;
  const platformFeeKrw = Math.round(params.finalAmountKrw * PLATFORM_FEE_RATE);
  const agentRebateKrw = Math.round(platformFeeKrw * AGENT_REBATE_SHARE);
  const merchantPayoutKrw = Math.max(0, params.finalAmountKrw - platformFeeKrw);

  const txPrefix = params.paymentMethod === "USDC_X402" ? "TX-X402-USDC" : "TX-FIAT";

  return {
    receiptId: `RCPT-${params.orderNumber.replace("ORD-", "")}`,
    issuedAt: params.issuedAt,
    transactionRef: `${txPrefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    paymentMethod: params.paymentMethod,
    accountCategory: CATEGORY_META[params.store.category].accountCategory,
    departmentTag: params.departmentTag,
    buyerPromptSummary: params.buyerPromptSummary,
    subtotalKrw: params.subtotalKrw,
    discountTotalKrw: params.discountTotalKrw,
    finalAmountKrw: params.finalAmountKrw,
    supplyValueKrw,
    vatKrw,
    platformFeeKrw,
    agentRebateKrw,
    merchantPayoutKrw,
  };
}

export function createEscrowOrderRecord(params: {
  store: Store;
  offering: Offering;
  quantity: number;
  agent: KyaAgentProfile;
  buyerPromptSummary: string;
  specialRequest?: string;
  paymentMethod?: "FIAT_TOKEN" | "USDC_X402";
  requireHumanApproval?: boolean;
}): AgentOrder {
  const now = new Date().toISOString();
  const datePart = now.slice(0, 10).replace(/-/g, "");
  const randSuffix = crypto.randomInt(100, 999);
  const orderNumber = `ORD-${datePart}-${randSuffix}`;

  const quote = calculateOrderQuote(params.offering, params.quantity);
  const paymentMethod = params.paymentMethod ?? "FIAT_TOKEN";

  const taxReceipt = buildTaxReceipt({
    orderNumber,
    store: params.store,
    subtotalKrw: quote.subtotalKrw,
    discountTotalKrw: quote.agentDiscountKrw + quote.bulkDiscountKrw,
    finalAmountKrw: quote.finalAmountKrw,
    paymentMethod,
    departmentTag: params.agent.departmentTag,
    buyerPromptSummary: params.buyerPromptSummary,
    issuedAt: now,
  });

  return {
    id: `ord-${crypto.randomBytes(4).toString("hex")}`,
    orderNumber,
    storeId: params.store.id,
    storeSlug: params.store.slug,
    storeName: params.store.name,
    storeCategory: params.store.category,
    offeringId: params.offering.id,
    offeringName: params.offering.name,
    quantity: params.quantity,
    unitPriceKrw: quote.effectiveUnitPriceKrw,
    subtotalKrw: quote.subtotalKrw,
    agentDiscountKrw: quote.agentDiscountKrw,
    bulkDiscountKrw: quote.bulkDiscountKrw,
    finalAmountKrw: quote.finalAmountKrw,
    escrowStatus: params.requireHumanApproval
      ? "HUMAN_APPROVAL_REQUIRED"
      : "FUNDS_LOCKED",
    merchantStatus: "PENDING_APPROVAL",
    paymentMethod,
    agentId: params.agent.agentId,
    agentName: params.agent.name,
    buyerPromptSummary: params.buyerPromptSummary,
    specialRequest: params.specialRequest?.trim() || "",
    taxReceipt,
    createdAt: now,
    updatedAt: now,
  };
}

export function transitionMerchantDecision(
  order: AgentOrder,
  decision: "ACCEPT" | "REJECT"
): AgentOrder {
  const now = new Date().toISOString();
  if (decision === "ACCEPT") {
    return {
      ...order,
      merchantStatus: "ACCEPTED",
      escrowStatus: "SETTLED",
      updatedAt: now,
    };
  }
  return {
    ...order,
    merchantStatus: "REJECTED",
    escrowStatus: "REFUNDED",
    updatedAt: now,
  };
}

export function buildReceiptCsv(orders: AgentOrder[]): string {
  const headers = [
    "영수증번호",
    "주문번호",
    "입점사",
    "상품명",
    "수량",
    "계정과목",
    "결제수단",
    "트랜잭션ID",
    "최종결제액(KRW)",
    "공급가액",
    "부가세",
    "에스크로상태",
    "발주목적",
    "발행일시",
  ];

  const rows = orders.map((o) => [
    o.taxReceipt.receiptId,
    o.orderNumber,
    o.storeName,
    o.offeringName,
    String(o.quantity),
    o.taxReceipt.accountCategory,
    o.paymentMethod,
    o.taxReceipt.transactionRef,
    String(o.finalAmountKrw),
    String(o.taxReceipt.supplyValueKrw),
    String(o.taxReceipt.vatKrw),
    o.escrowStatus,
    o.buyerPromptSummary.replace(/,/g, " "),
    o.taxReceipt.issuedAt,
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
