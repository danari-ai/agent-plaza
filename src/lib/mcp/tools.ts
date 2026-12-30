import { z } from "zod";
import {
  CATEGORY_META,
  StoreCategorySchema,
  calculateOrderQuote,
  computeOfferingMetrics,
  type Offering,
  type Store,
} from "../types";
import { plazaRepo } from "../db/json-store";
import { verifyKyaDelegation } from "../a2a/kya-guard";
import { createEscrowOrderRecord } from "../a2a/escrow";

export const SearchPlazaOfferingsSchema = z.object({
  keyword: z.string().optional().describe("검색 키워드 (예: 쇼츠, 원두, 성수동, 한정식)"),
  category: StoreCategorySchema.optional().describe(
    "업종 카테고리: saas | local_dining | wholesale"
  ),
  maxBudgetKrw: z.number().positive().optional().describe("최대 예산 (원화)"),
  specialCondition: z
    .string()
    .optional()
    .describe("특수 조건 (예: 콜키지 프리, 당일 로스팅, 에이전트 할인)"),
});

export const CompareUnitPricesSchema = z.object({
  category: StoreCategorySchema.optional().describe(
    "비교할 업종 카테고리 (생략 시 전체 입점사 비교)"
  ),
  quantity: z
    .number()
    .int()
    .positive()
    .optional()
    .default(1)
    .describe("주문 예정 수량 (대량 할인 자동 반영)"),
  keyword: z.string().optional().describe("추가 필터 키워드"),
});

export const CreateAgentOrderSchema = z.object({
  storeSlug: z.string().min(1).describe("입점사 고유 슬러그 (예: spotreels-shorts)"),
  offeringId: z.string().min(1).describe("상품·서비스 ID (예: off-spotreels-pack50)"),
  quantity: z.number().int().positive().default(1).describe("주문 또는 예약 수량"),
  buyerPromptSummary: z
    .string()
    .min(1)
    .describe("사용자 발주 목적 요약 (회계 영수증 및 사장님 알림톡 표시용)"),
  specialRequest: z.string().optional().describe("사장님께 전달할 요청사항"),
  paymentMethod: z
    .enum(["FIAT_TOKEN", "USDC_X402"])
    .optional()
    .default("FIAT_TOKEN")
    .describe("결제 수단 (FIAT_TOKEN 또는 USDC_X402)"),
});

export const MCP_TOOL_DEFINITIONS = [
  {
    name: "search_plaza_offerings",
    description:
      "통합 에이전트 광장에 입점된 모든 소상공인·1인 기업의 상품과 서비스를 키워드, 업종, 최대 예산, 특수 조건으로 검색합니다.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: {
          type: "string",
          description: "검색 키워드 (예: 쇼츠, 원두, 성수동, 한정식)",
        },
        category: {
          type: "string",
          enum: ["saas", "local_dining", "wholesale"],
          description: "업종 카테고리 (saas | local_dining | wholesale)",
        },
        maxBudgetKrw: {
          type: "number",
          description: "최대 예산 (KRW)",
        },
        specialCondition: {
          type: "string",
          description: "특수 조건 (예: 콜키지 프리, 당일 로스팅, 에이전트 할인)",
        },
      },
    },
  },
  {
    name: "compare_unit_prices",
    description:
      "동일 카테고리 상품·서비스를 1단위(1편당/1인당/100g당) 환산 단가와 에이전트 할인·대량 할인이 반영된 최종가 기준으로 수학적 정렬해 반환합니다.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["saas", "local_dining", "wholesale"],
          description: "비교할 카테고리 (미입력 시 전체)",
        },
        quantity: {
          type: "number",
          description: "주문 예정 수량 (대량 할인 계산에 반영, 기본값 1)",
          default: 1,
        },
        keyword: {
          type: "string",
          description: "추가 필터 키워드",
        },
      },
    },
  },
  {
    name: "create_agent_order",
    description:
      "KYA 위임 한도(X-Agent-KYA-Token)를 검증한 뒤 에스크로 예치(FUNDS_LOCKED) 상태로 주문·예약 접수 번호를 생성하고 사장님 승인 대시보드에 등록합니다.",
    inputSchema: {
      type: "object",
      required: ["storeSlug", "offeringId", "buyerPromptSummary"],
      properties: {
        storeSlug: {
          type: "string",
          description: "입점사 슬러그 (예: spotreels-shorts)",
        },
        offeringId: {
          type: "string",
          description: "상품·서비스 ID (예: off-spotreels-pack50)",
        },
        quantity: {
          type: "number",
          description: "주문 수량 (기본값 1)",
          default: 1,
        },
        buyerPromptSummary: {
          type: "string",
          description: "발주 목적 요약",
        },
        specialRequest: {
          type: "string",
          description: "사장님께 전달할 요청사항",
        },
        paymentMethod: {
          type: "string",
          enum: ["FIAT_TOKEN", "USDC_X402"],
          description: "결제 수단 (기본값 FIAT_TOKEN)",
          default: "FIAT_TOKEN",
        },
      },
    },
  },
] as const;

function flattenOfferings(stores: Store[]): Array<{ store: Store; offering: Offering }> {
  const rows: Array<{ store: Store; offering: Offering }> = [];
  for (const store of stores) {
    for (const offering of store.offerings) {
      rows.push({ store, offering });
    }
  }
  return rows;
}

export async function executeMcpTool(
  toolName: string,
  rawArgs: unknown,
  kyaToken?: string | null
): Promise<{ isError?: boolean; data: unknown }> {
  if (toolName === "search_plaza_offerings") {
    const parsed = SearchPlazaOfferingsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const { keyword, category, maxBudgetKrw, specialCondition } = parsed.data;
    const stores = await plazaRepo.getAllStores();
    const flattened = flattenOfferings(stores);

    const kw = keyword?.trim().toLowerCase();
    const cond = specialCondition?.trim().toLowerCase();

    const matched = flattened
      .filter(({ store, offering }) => {
        if (category && store.category !== category) return false;
        const metrics = computeOfferingMetrics(offering);
        if (maxBudgetKrw && metrics.agentFinalPriceKrw > maxBudgetKrw) return false;

        const searchable = [
          store.name,
          store.summary,
          store.regionOrDelivery,
          store.specialPerks.join(" "),
          offering.name,
          offering.description,
          offering.agentBonusPerk,
          offering.leadTime,
        ]
          .join(" ")
          .toLowerCase();

        if (kw && !kw.split(/\s+/).some((token) => searchable.includes(token))) {
          return false;
        }
        if (cond && !searchable.includes(cond)) {
          return false;
        }
        return true;
      })
      .map(({ store, offering }) => {
        const metrics = computeOfferingMetrics(offering);
        return {
          storeSlug: store.slug,
          storeName: store.name,
          category: store.category,
          categoryLabel: CATEGORY_META[store.category].label,
          regionOrDelivery: store.regionOrDelivery,
          trustScore: store.trustScore,
          offeringId: offering.id,
          offeringName: offering.name,
          description: offering.description,
          listPriceKrw: offering.priceKrw,
          agentDiscountRate: offering.agentDiscountRate,
          agentFinalPriceKrw: metrics.agentFinalPriceKrw,
          normalizedUnitLabel: offering.normalizedUnitLabel,
          agentUnitPriceKrw: metrics.agentUnitPriceKrw,
          bulkRule: offering.bulkRule,
          agentBonusPerk: offering.agentBonusPerk,
          leadTime: offering.leadTime,
          storeUrl: `/stores/${store.slug}`,
        };
      });

    return {
      data: {
        totalMatched: matched.length,
        results: matched,
      },
    };
  }

  if (toolName === "compare_unit_prices") {
    const parsed = CompareUnitPricesSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const { category, quantity, keyword } = parsed.data;
    const stores = await plazaRepo.getAllStores();
    const flattened = flattenOfferings(stores);
    const kw = keyword?.trim().toLowerCase();

    const ranked = flattened
      .filter(({ store, offering }) => {
        if (category && store.category !== category) return false;
        if (kw) {
          const text = `${store.name} ${offering.name} ${offering.description} ${store.summary}`.toLowerCase();
          if (!kw.split(/\s+/).some((token) => text.includes(token))) return false;
        }
        return true;
      })
      .map(({ store, offering }) => {
        const quote = calculateOrderQuote(offering, quantity);
        const baseUnitPrice = Math.round(
          offering.priceKrw / offering.normalizedUnitCount
        );
        const savingsRate =
          baseUnitPrice > 0
            ? Number(
                (
                  ((baseUnitPrice - quote.effectiveUnitPriceKrw) / baseUnitPrice) *
                  100
                ).toFixed(1)
              )
            : 0;

        return {
          storeSlug: store.slug,
          storeName: store.name,
          category: store.category,
          offeringId: offering.id,
          offeringName: offering.name,
          quantityEvaluated: quantity,
          normalizedUnitLabel: offering.normalizedUnitLabel,
          baseUnitPriceKrw: baseUnitPrice,
          effectiveUnitPriceKrw: quote.effectiveUnitPriceKrw,
          finalOrderTotalKrw: quote.finalAmountKrw,
          agentDiscountKrw: quote.agentDiscountKrw,
          bulkDiscountKrw: quote.bulkDiscountKrw,
          savingsRatePercent: savingsRate,
          agentBonusPerk: offering.agentBonusPerk,
        };
      })
      .sort((a, b) => a.effectiveUnitPriceKrw - b.effectiveUnitPriceKrw)
      .map((item, idx) => ({ rank: idx + 1, ...item }));

    return {
      data: {
        comparedCount: ranked.length,
        quantityEvaluated: quantity,
        bestChoice: ranked[0] ?? null,
        ranking: ranked,
      },
    };
  }

  if (toolName === "create_agent_order") {
    const parsed = CreateAgentOrderSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const {
      storeSlug,
      offeringId,
      quantity,
      buyerPromptSummary,
      specialRequest,
      paymentMethod,
    } = parsed.data;

    const store = await plazaRepo.getStoreBySlug(storeSlug);
    if (!store) {
      return {
        isError: true,
        data: {
          error: "STORE_NOT_FOUND",
          message: `슬러그 '${storeSlug}'에 해당하는 입점사를 찾을 수 없습니다.`,
        },
      };
    }

    const offering = store.offerings.find((o) => o.id === offeringId);
    if (!offering) {
      return {
        isError: true,
        data: {
          error: "OFFERING_NOT_FOUND",
          message: `상품 ID '${offeringId}'를 '${store.name}'에서 찾을 수 없습니다.`,
        },
      };
    }

    const quote = calculateOrderQuote(offering, quantity);
    const kya = await verifyKyaDelegation({
      rawToken: kyaToken,
      amountKrw: quote.finalAmountKrw,
      promptSummary: buyerPromptSummary,
    });

    if (kya.decision === "BLOCKED" || !kya.agent) {
      return {
        isError: true,
        data: {
          error: "KYA_BLOCKED",
          reason: kya.reason,
          tokenUsed: kya.tokenUsed,
        },
      };
    }

    const requireHumanApproval = kya.decision === "HUMAN_APPROVAL_REQUIRED";
    const order = createEscrowOrderRecord({
      store,
      offering,
      quantity,
      agent: kya.agent,
      buyerPromptSummary,
      specialRequest,
      paymentMethod,
      requireHumanApproval,
    });

    await plazaRepo.createOrder(order);
    if (!requireHumanApproval) {
      await plazaRepo.recordKyaSpend(kya.tokenUsed, order.finalAmountKrw);
    }

    return {
      data: {
        status: requireHumanApproval
          ? "HUMAN_APPROVAL_REQUIRED"
          : "FUNDS_LOCKED",
        kyaVerification: kya.reason,
        orderNumber: order.orderNumber,
        orderId: order.id,
        storeName: order.storeName,
        offeringName: order.offeringName,
        quantity: order.quantity,
        subtotalKrw: order.subtotalKrw,
        agentDiscountKrw: order.agentDiscountKrw,
        bulkDiscountKrw: order.bulkDiscountKrw,
        finalAmountKrw: order.finalAmountKrw,
        escrowStatus: order.escrowStatus,
        merchantStatus: order.merchantStatus,
        taxReceipt: order.taxReceipt,
        dashboardUrl: "/dashboard",
      },
    };
  }

  return {
    isError: true,
    data: { error: "UNKNOWN_TOOL", message: `알 수 없는 도구: ${toolName}` },
  };
}
