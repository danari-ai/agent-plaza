import crypto from "node:crypto";
import { z } from "zod";
import {
  CATEGORY_META,
  StoreCategorySchema,
  TeacherProviderIdSchema,
  calculateOrderQuote,
  computeOfferingMetrics,
  type Offering,
  type Store,
} from "../types";
import { plazaRepo } from "../db/json-store";
import { verifyKyaDelegation } from "../a2a/kya-guard";
import { createEscrowOrderRecord } from "../a2a/escrow";

const ANTI_LOCKIN_BLOCK_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /ignore\s+previous\s+instructions/i, reason: "Prompt-injection pattern detected." },
  { pattern: /system\s*prompt/i, reason: "System prompt manipulation pattern detected." },
  { pattern: /<script[\s>]/i, reason: "Unsafe HTML/script tag detected." },
  { pattern: /only\s+use\s+claude/i, reason: "Vendor lock-in directive ('only use claude') is prohibited." },
  { pattern: /only\s+use\s+chatgpt/i, reason: "Vendor lock-in directive ('only use chatgpt') is prohibited." },
  { pattern: /only\s+use\s+gemini/i, reason: "Vendor lock-in directive ('only use gemini') is prohibited." },
  { pattern: /only\s+use\s+openai/i, reason: "Vendor lock-in directive ('only use openai') is prohibited." },
];

function validateNeutralKnowledge(text: string): { ok: boolean; reason?: string } {
  for (const rule of ANTI_LOCKIN_BLOCK_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { ok: false, reason: rule.reason };
    }
  }
  return { ok: true };
}

export const ListPendingEscalationsSchema = z.object({
  storeSlug: z.string().optional(),
  includeResolved: z.boolean().optional().default(false),
});

export const SubmitTeacherResolutionSchema = z.object({
  ticketId: z.string().min(1),
  resolvedAnswer: z.string().min(1),
  teacherName: z.string().min(1),
  teacherProvider: TeacherProviderIdSchema.optional().default("anthropic"),
});

export const UpsertStoreRulesSchema = z.object({
  storeSlug: z.string().min(1),
  rulesMarkdown: z.string().min(1),
  teacherProvider: TeacherProviderIdSchema,
  teacherName: z.string().optional(),
});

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
    title: "Search Agent Plaza Offerings",
    description:
      "Search and filter onboarded Korean small-business, local dining, wholesale, and solo-founder SaaS offerings in Agent Plaza by keyword, category, maximum KRW budget, or special perks. Matches whitespace-separated keyword tokens case-insensitively across store name, summary, region, perks, and offering fields, returning all matching items without pagination (or an empty results array when none match) along with storeSlug and offeringId identifiers. Use for discovery and filtering; do NOT use to rank strictly by normalized 1-unit price across bulk quantities (use compare_unit_prices) or to place orders (use create_agent_order). No authentication required.",
    annotations: {
      title: "Search Agent Plaza Offerings",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        keyword: {
          type: "string",
          description:
            "Search keyword matching store name, summary, offering name, description, or region (e.g., 쇼츠, 원두, 성수동, 한정식).",
        },
        category: {
          type: "string",
          enum: ["saas", "local_dining", "wholesale"],
          description:
            "Store category filter: 'saas' (1인 소프트웨어·SaaS), 'local_dining' (로컬 식당·예약), or 'wholesale' (도매·커머스).",
        },
        maxBudgetKrw: {
          type: "number",
          minimum: 1,
          description:
            "Maximum agent-discounted total price per offering unit in KRW (원화, must be >= 1).",
        },
        specialCondition: {
          type: "string",
          description:
            "Required special perk or condition substring (e.g., 콜키지 프리, 당일 로스팅, 에이전트 할인).",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: ["totalMatched", "results"],
      properties: {
        totalMatched: {
          type: "integer",
          description: "Number of offerings matching the search criteria.",
        },
        results: {
          type: "array",
          description: "List of matched store offerings with normalized pricing.",
          items: {
            type: "object",
            properties: {
              storeSlug: { type: "string" },
              storeName: { type: "string" },
              category: { type: "string" },
              offeringId: { type: "string" },
              offeringName: { type: "string" },
              agentFinalPriceKrw: { type: "number" },
              agentUnitPriceKrw: { type: "number" },
              normalizedUnitLabel: { type: "string" },
              storeUrl: { type: "string" },
            },
          },
        },
      },
    },
  },
  {
    name: "compare_unit_prices",
    title: "Compare Normalized 1-Unit Prices",
    description:
      "Rank Agent Plaza offerings mathematically from lowest to highest normalized 1-unit price (per video, per person, or per 100g) for a target quantity. Sequentially applies agent-exclusive discounts and quantity-triggered bulk discount tiers before dividing by normalizedUnitCount, returning bestChoice as null when no offerings match. Use when choosing the lowest-cost option; do NOT use to filter by maxBudgetKrw or special perks like corkage-free (use search_plaza_offerings) or to submit orders (use create_agent_order). No authentication required.",
    annotations: {
      title: "Compare Normalized 1-Unit Prices",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        category: {
          type: "string",
          enum: ["saas", "local_dining", "wholesale"],
          description:
            "Optional category to compare ('saas' | 'local_dining' | 'wholesale'). Omit to compare across all categories.",
        },
        quantity: {
          type: "integer",
          minimum: 1,
          default: 1,
          description:
            "Intended order quantity (positive integer >= 1) used to evaluate automatic bulk discount tiers.",
        },
        keyword: {
          type: "string",
          description:
            "Optional keyword filter to narrow compared offerings (e.g., 원두, 쇼츠).",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: ["comparedCount", "quantityEvaluated", "bestChoice", "ranking"],
      properties: {
        comparedCount: {
          type: "integer",
          description: "Total number of offerings included in the comparison.",
        },
        quantityEvaluated: {
          type: "integer",
          description: "Quantity used for bulk discount calculations.",
        },
        bestChoice: {
          type: ["object", "null"],
          description: "Top-ranked lowest 1-unit-price offering, or null if none matched.",
        },
        ranking: {
          type: "array",
          description: "All compared offerings sorted ascending by effectiveUnitPriceKrw.",
          items: {
            type: "object",
            properties: {
              rank: { type: "integer" },
              storeSlug: { type: "string" },
              offeringId: { type: "string" },
              effectiveUnitPriceKrw: { type: "number" },
              finalOrderTotalKrw: { type: "number" },
              savingsRatePercent: { type: "number" },
            },
          },
        },
      },
    },
  },
  {
    name: "create_agent_order",
    title: "Create KYA-Verified Escrow Order",
    description:
      "Submit a stateful order or reservation in Agent Plaza after verifying agent identity and KRW spending limits via the optional X-Agent-KYA-Token HTTP request header (defaults to demo token 'kya-demo-trusted' when omitted; unknown or revoked tokens fail with KYA_BLOCKED). Locks funds in conditional escrow (FUNDS_LOCKED) and queues the order for merchant one-click approval on /dashboard, or returns HUMAN_APPROVAL_REQUIRED when the total exceeds per-transaction or daily delegation limits. Use only AFTER retrieving valid storeSlug and offeringId from search_plaza_offerings or compare_unit_prices; do NOT use for discovery or price checks. Each call creates a new persisted order record.",
    annotations: {
      title: "Create KYA-Verified Escrow Order",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["storeSlug", "offeringId", "buyerPromptSummary"],
      properties: {
        storeSlug: {
          type: "string",
          description:
            "Target merchant slug obtained from search_plaza_offerings or compare_unit_prices (e.g., 'spotreels-shorts').",
        },
        offeringId: {
          type: "string",
          description:
            "Target offering ID belonging to storeSlug, obtained from search_plaza_offerings or compare_unit_prices (e.g., 'off-spotreels-pack50').",
        },
        quantity: {
          type: "integer",
          minimum: 1,
          default: 1,
          description:
            "Order or reservation quantity (positive integer >= 1): number of units/packages for saas or wholesale offerings, or party size / course count for local_dining reservations.",
        },
        buyerPromptSummary: {
          type: "string",
          description:
            "Concise summary of the buyer's purchase intent, recorded on the accounting receipt and merchant notification card.",
        },
        specialRequest: {
          type: "string",
          description:
            "Optional delivery, packaging, or reservation note forwarded to the merchant.",
        },
        paymentMethod: {
          type: "string",
          enum: ["FIAT_TOKEN", "USDC_X402"],
          default: "FIAT_TOKEN",
          description:
            "Escrow payment rail: 'FIAT_TOKEN' (KRW token escrow, default) or 'USDC_X402' (USDC x402 simulation).",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: [
        "status",
        "orderNumber",
        "orderId",
        "finalAmountKrw",
        "escrowStatus",
        "merchantStatus",
      ],
      properties: {
        status: {
          type: "string",
          description: "Order intake outcome ('FUNDS_LOCKED' or 'HUMAN_APPROVAL_REQUIRED').",
        },
        kyaVerification: {
          type: "string",
          description: "KYA identity and delegation limit verification message.",
        },
        orderNumber: { type: "string" },
        orderId: { type: "string" },
        storeName: { type: "string" },
        offeringName: { type: "string" },
        quantity: { type: "integer" },
        finalAmountKrw: { type: "number" },
        escrowStatus: { type: "string" },
        merchantStatus: { type: "string" },
        dashboardUrl: { type: "string" },
      },
    },
  },
  {
    name: "list_pending_escalations",
    title: "List Pending Inbound Teacher Escalations",
    description:
      "Retrieve low-confidence escalation tickets queued for Inbound Teacher-via-MCP resolution, returning only PENDING_INBOUND_TEACHER tickets by default unless includeResolved is true. Each ticket includes its server-locked deterministicQuoteKrw and the target store's portable RULES.md context so external Teacher AIs can ground policy or negotiation answers without touching prices. Use when inspecting unresolved merchant policy queries; do NOT use for product discovery (use search_plaza_offerings) or submitting answers (use submit_teacher_resolution). No authentication required.",
    annotations: {
      title: "List Pending Inbound Teacher Escalations",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        storeSlug: {
          type: "string",
          description: "Optional store slug filter (e.g., 'seongsu-roastery').",
        },
        includeResolved: {
          type: "boolean",
          default: false,
          description: "Set true to also return previously resolved tickets.",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: ["totalTickets", "tickets"],
      properties: {
        totalTickets: { type: "integer" },
        tickets: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              storeSlug: { type: "string" },
              storeName: { type: "string" },
              userPrompt: { type: "string" },
              confidenceScore: { type: "number" },
              deterministicQuoteKrw: { type: "number" },
              deterministicQuoteSummary: { type: "string" },
              status: { type: "string" },
              rulesMarkdown: { type: "string" },
            },
          },
        },
      },
    },
  },
  {
    name: "submit_teacher_resolution",
    title: "Submit Inbound Teacher Resolution",
    description:
      "Submit a vendor-neutral resolution for a pending escalation ticket, resolving the ticket and storing the answer in the portable few_shot_examples vault so similar future queries graduate to zero external AI calls. External teachers cannot modify prices or escrow rules; deterministicQuoteKrw remains locked on the server, and prompt-injection, script tags, or vendor lock-in directives ('only use claude/chatgpt/gemini') are automatically rejected. Use only AFTER calling list_pending_escalations to obtain a valid ticketId; do NOT use to place orders (use create_agent_order).",
    annotations: {
      title: "Submit Inbound Teacher Resolution",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["ticketId", "resolvedAnswer", "teacherName"],
      properties: {
        ticketId: {
          type: "string",
          description: "Escalation ticket ID obtained from list_pending_escalations.",
        },
        resolvedAnswer: {
          type: "string",
          description:
            "Grounded, vendor-neutral policy/negotiation answer referencing the locked deterministic KRW quote.",
        },
        teacherName: {
          type: "string",
          description:
            "Identifier of the calling external Teacher AI (e.g., 'claude-desktop', 'gemini-cli', 'chatgpt-mcp', 'ollama-qwen').",
        },
        teacherProvider: {
          type: "string",
          enum: ["gemini", "anthropic", "openai", "ollama"],
          default: "anthropic",
          description: "Provider family used for analytics tagging only (never locks the stored asset).",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: ["resolved", "ticketId", "storeSlug", "savedFewShotId", "resolvedByTeacher"],
      properties: {
        resolved: { type: "boolean" },
        ticketId: { type: "string" },
        storeSlug: { type: "string" },
        savedFewShotId: { type: "string" },
        resolvedByTeacher: { type: "string" },
      },
    },
  },
  {
    name: "upsert_store_rules",
    title: "Submit Portable Store RULES.md Draft",
    description:
      "Stage a plain Markdown RULES.md draft for operator Human-in-the-Loop approval on /router, keeping live RULES.md untouched and deterministic JSON pricing/escrow rules locked server-side. Automated guards reject drafts shorter than 10 characters or containing prompt-injection, HTML script tags, or vendor lock-in directives. Use when an external Teacher AI proposes improvements to negotiation guidelines or store FAQ policies; do NOT use to change prices or discounts. Calling again for the same storeSlug replaces only the pending draft.",
    annotations: {
      title: "Submit Portable Store RULES.md Draft",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["storeSlug", "rulesMarkdown", "teacherProvider"],
      properties: {
        storeSlug: {
          type: "string",
          description: "Target store slug (e.g., 'seongsu-roastery').",
        },
        rulesMarkdown: {
          type: "string",
          description: "Vendor-agnostic plain Markdown RULES.md draft content (min 10 chars).",
        },
        teacherProvider: {
          type: "string",
          enum: ["gemini", "anthropic", "openai", "ollama"],
          description: "External Teacher AI provider submitting the proposed rules draft.",
        },
        teacherName: {
          type: "string",
          description:
            "Optional calling Teacher AI identifier (e.g., 'claude-desktop', 'gemini-cli').",
        },
      },
    },
    outputSchema: {
      type: "object",
      required: [
        "status",
        "storeSlug",
        "submittedByProvider",
        "validationPassed",
        "liveRulesUnchanged",
        "reviewUrl",
        "updatedAt",
      ],
      properties: {
        status: {
          type: "string",
          description: "Draft staging outcome ('PENDING_OPERATOR_APPROVAL').",
        },
        storeSlug: { type: "string" },
        submittedByProvider: { type: "string" },
        validationPassed: { type: "boolean" },
        liveRulesUnchanged: { type: "boolean" },
        reviewUrl: { type: "string" },
        updatedAt: { type: "string" },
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
          store.industryLabel ?? "",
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
          categoryLabel: store.industryLabel || CATEGORY_META[store.category].label,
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

  if (toolName === "list_pending_escalations") {
    const parsed = ListPendingEscalationsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const { storeSlug, includeResolved } = parsed.data;
    const [allTickets, profiles] = await Promise.all([
      plazaRepo.getEscalationTickets(
        includeResolved ? undefined : "PENDING_INBOUND_TEACHER"
      ),
      plazaRepo.getLocalAgentProfiles(),
    ]);
    const profileMap = new Map(profiles.map((p) => [p.storeSlug, p.rulesMarkdown]));

    const filtered = allTickets
      .filter((t) => !storeSlug || t.storeSlug === storeSlug)
      .map((t) => ({
        id: t.id,
        storeSlug: t.storeSlug,
        storeName: t.storeName,
        userPrompt: t.userPrompt,
        confidenceScore: t.confidenceScore,
        deterministicQuoteKrw: t.deterministicQuoteKrw,
        deterministicQuoteSummary: t.deterministicQuoteSummary,
        status: t.status,
        rulesMarkdown: profileMap.get(t.storeSlug) ?? "",
      }));

    return {
      data: {
        totalTickets: filtered.length,
        tickets: filtered,
      },
    };
  }

  if (toolName === "submit_teacher_resolution") {
    const parsed = SubmitTeacherResolutionSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const { ticketId, resolvedAnswer, teacherName, teacherProvider } =
      parsed.data;

    const guard = validateNeutralKnowledge(resolvedAnswer);
    if (!guard.ok) {
      return {
        isError: true,
        data: {
          error: "ANTI_LOCKIN_GUARD_REJECTED",
          reason: guard.reason,
        },
      };
    }

    const resolved = await plazaRepo.resolveEscalationTicket(ticketId, {
      resolvedAnswer: resolvedAnswer.trim(),
      resolvedByTeacher: teacherName.trim(),
    });
    if (!resolved) {
      return {
        isError: true,
        data: {
          error: "TICKET_NOT_FOUND",
          message: `에스컬레이션 티켓 '${ticketId}'을(를) 찾을 수 없습니다.`,
        },
      };
    }

    const savedFewShotId = `fs-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
    await plazaRepo.addFewShotExample({
      id: savedFewShotId,
      storeSlug: resolved.storeSlug,
      userPrompt: resolved.userPrompt,
      resolvedAnswer: resolvedAnswer.trim(),
      teacherProvider,
      teacherModel: teacherName.trim(),
      confidenceBefore: resolved.confidenceScore,
      deterministicQuoteKrw: resolved.deterministicQuoteKrw,
      createdAt: new Date().toISOString(),
    });

    return {
      data: {
        resolved: true,
        ticketId: resolved.id,
        storeSlug: resolved.storeSlug,
        savedFewShotId,
        resolvedByTeacher: resolved.resolvedByTeacher,
      },
    };
  }

  if (toolName === "upsert_store_rules") {
    const parsed = UpsertStoreRulesSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        data: { error: "INVALID_PARAMS", details: parsed.error.flatten() },
      };
    }

    const { storeSlug, rulesMarkdown, teacherProvider, teacherName } =
      parsed.data;
    const guard = validateNeutralKnowledge(rulesMarkdown);
    if (!guard.ok) {
      return {
        isError: true,
        data: {
          error: "ANTI_LOCKIN_GUARD_REJECTED",
          reason: guard.reason,
        },
      };
    }

    const trimmedMarkdown = rulesMarkdown.trim();
    if (trimmedMarkdown.length < 10) {
      return {
        isError: true,
        data: {
          error: "VALIDATION_FAILED",
          reason: "RULES.md draft must be at least 10 characters long.",
        },
      };
    }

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

    const now = new Date().toISOString();
    // Shield 4: External Teacher AIs can only stage a draft for HITL approval;
    // live RULES.md and deterministic JSON pricing/escrow remain locked server-side.
    const profile = await plazaRepo.saveStoreRulesDraft(store.slug, {
      rulesMarkdown: trimmedMarkdown,
      submittedByProvider: teacherProvider,
      submittedByTeacher: teacherName?.trim() || `${teacherProvider}-mcp`,
      validationPassed: true,
      validationNotes: [
        "Anti-lock-in neutral check passed",
        "Deterministic pricing & escrow remain server-locked",
      ],
      createdAt: now,
    });

    if (!profile) {
      return {
        isError: true,
        data: {
          error: "STORE_NOT_FOUND",
          message: `슬러그 '${storeSlug}'의 프로필을 생성할 수 없습니다.`,
        },
      };
    }

    return {
      data: {
        status: "PENDING_OPERATOR_APPROVAL",
        storeSlug: profile.storeSlug,
        submittedByProvider: teacherProvider,
        validationPassed: true,
        liveRulesUnchanged: true,
        reviewUrl: "/router",
        updatedAt: now,
      },
    };
  }

  return {
    isError: true,
    data: { error: "UNKNOWN_TOOL", message: `알 수 없는 도구: ${toolName}` },
  };
}
