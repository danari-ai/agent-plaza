import crypto from "node:crypto";
import {
  CATEGORY_META,
  calculateOrderQuote,
  formatKrw,
  type FewShotExample,
  type Store,
  type TeacherProviderId,
} from "../types";
import { plazaRepo } from "../db/json-store";
import { teacherRouter } from "./teacher-router";

const COMPLEX_TRIGGERS = [
  "대량",
  "협상",
  "예외",
  "세금계산서",
  "환불",
  "커스텀",
  "단체",
  "할인 조건",
  "견적",
  "invoice",
  "bulk",
  "refund",
  "custom",
  "discount",
  "exception",
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);
}

function computeConfidenceScore(
  prompt: string,
  existingExamples: FewShotExample[]
): {
  score: number;
  matchedExample: FewShotExample | null;
  graduatedFromFewShot: boolean;
} {
  const lower = prompt.trim().toLowerCase();

  // 1) Exact match against previously learned portable few_shot_examples -> Self-Sufficiency Graduation
  const exactMatch = existingExamples.find(
    (ex) => ex.userPrompt.trim().toLowerCase() === lower
  );
  if (exactMatch) {
    return {
      score: 0.92,
      matchedExample: exactMatch,
      graduatedFromFewShot: true,
    };
  }

  // 2) High-overlap keyword match (>= 50% shared tokens of length >= 2) -> Graduate to 0 external AI calls
  const queryTokens = Array.from(new Set(tokenize(prompt)));
  if (queryTokens.length >= 2) {
    let bestMatch: FewShotExample | null = null;
    let bestOverlap = 0;

    for (const ex of existingExamples) {
      const exSet = new Set(tokenize(ex.userPrompt));
      if (exSet.size === 0) continue;
      let shared = 0;
      for (const t of queryTokens) {
        if (exSet.has(t)) shared += 1;
      }
      const overlap = shared / queryTokens.length;
      if (overlap >= 0.5 && overlap > bestOverlap) {
        bestOverlap = overlap;
        bestMatch = ex;
      }
    }

    if (bestMatch) {
      return {
        score: 0.92,
        matchedExample: bestMatch,
        graduatedFromFewShot: true,
      };
    }
  }

  const isComplex = COMPLEX_TRIGGERS.some((kw) =>
    lower.includes(kw.toLowerCase())
  );
  if (isComplex) {
    return {
      score: 0.58,
      matchedExample: null,
      graduatedFromFewShot: false,
    };
  }

  return {
    score: 0.91,
    matchedExample: null,
    graduatedFromFewShot: false,
  };
}

export interface EscalationEvaluationResult {
  storeSlug: string;
  storeName: string;
  prompt: string;
  quantityEvaluated: number;
  confidenceScore: number;
  threshold: number;
  escalated: boolean;
  escalationMode: "local-deterministic" | "inbound-mcp" | "outbound-api";
  ticketId: string | null;
  graduatedFromFewShot: boolean;
  teacherUsed: {
    provider: TeacherProviderId;
    model: string;
    mode: "live-api" | "deterministic-fallback";
  } | null;
  deterministicQuote: {
    offeringId: string;
    offeringName: string;
    subtotalKrw: number;
    agentDiscountKrw: number;
    bulkDiscountKrw: number;
    finalAmountKrw: number;
    effectiveUnitPriceKrw: number;
    normalizedUnitLabel: string;
  };
  answer: string;
  savedFewShotId: string | null;
}

export async function evaluateWithConfidenceEscalation(params: {
  store: Store;
  prompt: string;
  quantity?: number;
}): Promise<EscalationEvaluationResult> {
  const quantity = Math.max(1, Math.floor(params.quantity ?? 1));
  const offering = params.store.offerings[0];
  const quote = calculateOrderQuote(offering, quantity);

  const [config, existingExamples] = await Promise.all([
    plazaRepo.getRouterConfig(),
    plazaRepo.getFewShotExamples(params.store.slug),
  ]);

  const {
    score: confidenceScore,
    matchedExample,
    graduatedFromFewShot,
  } = computeConfidenceScore(params.prompt, existingExamples);
  const threshold = config.confidenceThreshold;

  const deterministicQuote = {
    offeringId: offering.id,
    offeringName: offering.name,
    subtotalKrw: quote.subtotalKrw,
    agentDiscountKrw: quote.agentDiscountKrw,
    bulkDiscountKrw: quote.bulkDiscountKrw,
    finalAmountKrw: quote.finalAmountKrw,
    effectiveUnitPriceKrw: quote.effectiveUnitPriceKrw,
    normalizedUnitLabel: offering.normalizedUnitLabel,
  };

  if (confidenceScore >= threshold) {
    const answer = matchedExample
      ? `[학습 자산 졸업·자체 응답 · 신뢰도 ${confidenceScore} · 외부 AI 호출 0회] ${matchedExample.resolvedAnswer}`
      : `[결정론적 로컬 룰 엔진 응답 · 신뢰도 ${confidenceScore}] ${params.store.name} '${offering.name}' × ${quantity} 기준 정가 ${formatKrw(quote.subtotalKrw)}, 할인 적용 최종 결제액 ${formatKrw(quote.finalAmountKrw)} (${offering.normalizedUnitLabel} ${formatKrw(quote.effectiveUnitPriceKrw)})입니다. 리드타임: ${offering.leadTime}.`;

    return {
      storeSlug: params.store.slug,
      storeName: params.store.name,
      prompt: params.prompt,
      quantityEvaluated: quantity,
      confidenceScore,
      threshold,
      escalated: false,
      escalationMode: "local-deterministic",
      ticketId: null,
      graduatedFromFewShot,
      teacherUsed: null,
      deterministicQuote,
      answer,
      savedFewShotId: null,
    };
  }

  const bulkSummary =
    quote.bulkDiscountKrw > 0
      ? `대량 할인 -${formatKrw(quote.bulkDiscountKrw)} 적용`
      : offering.bulkRule
        ? `대량 할인 조건: ${offering.bulkRule.minQty}${offering.unitLabel} 이상 ${offering.bulkRule.discountRate}%`
        : "별도 대량 할인 없음";

  const deterministicQuoteSummary = `${offering.name} × ${quantity} = 최종 ${formatKrw(quote.finalAmountKrw)} (${offering.normalizedUnitLabel} ${formatKrw(quote.effectiveUnitPriceKrw)}, ${bulkSummary})`;
  const routerMode = config.routerMode ?? "inbound-mcp";

  // Default: Inbound Teacher-via-MCP (zero outbound LLM API keys required on server!)
  if (routerMode === "inbound-mcp") {
    const ticketId = `esc-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
    await plazaRepo.createEscalationTicket({
      id: ticketId,
      storeSlug: params.store.slug,
      storeName: params.store.name,
      userPrompt: params.prompt.trim(),
      quantityEvaluated: quantity,
      confidenceScore,
      deterministicQuoteKrw: quote.finalAmountKrw,
      deterministicQuoteSummary,
      status: "PENDING_INBOUND_TEACHER",
      resolvedAnswer: null,
      resolvedByTeacher: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    });

    return {
      storeSlug: params.store.slug,
      storeName: params.store.name,
      prompt: params.prompt,
      quantityEvaluated: quantity,
      confidenceScore,
      threshold,
      escalated: true,
      escalationMode: "inbound-mcp",
      ticketId,
      graduatedFromFewShot: false,
      teacherUsed: null,
      deterministicQuote,
      answer: `[Inbound Teacher-via-MCP 대기 등록] 신뢰도(${confidenceScore}) < 임계치(${threshold})로 인해 에스컬레이션 티켓(${ticketId})이 생성되었습니다. 결정론적 견적은 ${formatKrw(quote.finalAmountKrw)}원이며, 외부 AI(Claude·ChatGPT·Gemini)가 /api/mcp의 list_pending_escalations -> submit_teacher_resolution 도구로 인바운드 해결할 수 있습니다.`,
      savedFewShotId: null,
    };
  }

  // Optional fallback mode: outbound-api
  const fallbackText = `[교사 모델 에스컬레이션 해결] '${params.store.name}' '${offering.name}' × ${quantity} 결정론적 견적은 최종 ${formatKrw(quote.finalAmountKrw)} (${offering.normalizedUnitLabel} ${formatKrw(quote.effectiveUnitPriceKrw)}, ${bulkSummary})입니다. 결제·에스크로 승인 시 계정과목 '${CATEGORY_META[params.store.category].accountCategory}'으로 표준 세무·회계 영수증(JSON/CSV)이 자동 발행되며, 예외 조건은 사장님 원클릭 승인(/dashboard) 단계에서 최종 확정됩니다.`;

  const teacherResult = await teacherRouter.invoke({
    task: "complex_escalation",
    config,
    systemPrompt: `You are a Korean B2B/small-business commerce policy expert for ${params.store.name}. Never alter the deterministic KRW quote provided below; explain policy, tax receipt, and escrow approval cleanly in Korean.`,
    userPrompt: `Store: ${params.store.name}\nOffering: ${offering.name} x ${quantity}\nDeterministic Quote KRW: ${quote.finalAmountKrw}\nUnit Price KRW: ${quote.effectiveUnitPriceKrw} (${offering.normalizedUnitLabel})\nAccount Category: ${CATEGORY_META[params.store.category].accountCategory}\nCustomer Query: ${params.prompt}`,
    fallbackText,
  });

  const exampleId = `fs-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
  const saved = await plazaRepo.addFewShotExample({
    id: exampleId,
    storeSlug: params.store.slug,
    userPrompt: params.prompt.trim(),
    resolvedAnswer: teacherResult.text,
    teacherProvider: teacherResult.provider,
    teacherModel: teacherResult.model,
    confidenceBefore: confidenceScore,
    deterministicQuoteKrw: quote.finalAmountKrw,
    createdAt: new Date().toISOString(),
  });

  return {
    storeSlug: params.store.slug,
    storeName: params.store.name,
    prompt: params.prompt,
    quantityEvaluated: quantity,
    confidenceScore,
    threshold,
    escalated: true,
    escalationMode: "outbound-api",
    ticketId: null,
    graduatedFromFewShot: false,
    teacherUsed: {
      provider: teacherResult.provider,
      model: teacherResult.model,
      mode: teacherResult.mode,
    },
    deterministicQuote,
    answer: teacherResult.text,
    savedFewShotId: saved.id,
  };
}
