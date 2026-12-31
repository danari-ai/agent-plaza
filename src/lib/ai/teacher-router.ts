import {
  CATEGORY_META,
  computeOfferingMetrics,
  formatKrw,
  type Store,
  type TeacherProviderId,
  type TeacherRouterConfig,
  type TeacherTaskType,
  type LocalAgentProfile,
} from "../types";

export const PROVIDER_PRESETS: Record<
  TeacherProviderId,
  {
    label: string;
    defaultModel: string;
    models: string[];
    envKey: string;
  }
> = {
  gemini: {
    label: "Google Gemini",
    defaultModel: "gemini-2.5-pro",
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    envKey: "GEMINI_API_KEY",
  },
  anthropic: {
    label: "Anthropic Claude",
    defaultModel: "claude-3-7-sonnet",
    models: ["claude-3-7-sonnet", "claude-3-5-haiku"],
    envKey: "ANTHROPIC_API_KEY",
  },
  openai: {
    label: "OpenAI GPT",
    defaultModel: "gpt-4.1",
    models: ["gpt-4.1", "gpt-4.1-mini"],
    envKey: "OPENAI_API_KEY",
  },
  ollama: {
    label: "Ollama (Local SLM)",
    defaultModel: "qwen2.5:14b",
    models: ["qwen2.5:14b", "llama3.1:8b"],
    envKey: "OLLAMA_BASE_URL",
  },
};

export function buildDefaultRouterConfig(): TeacherRouterConfig {
  const now = new Date().toISOString();
  return {
    routerMode: "inbound-mcp",
    confidenceThreshold: 0.75,
    routes: {
      rule_generation: { provider: "gemini", model: "gemini-2.5-pro" },
      log_audit: { provider: "anthropic", model: "claude-3-7-sonnet" },
      complex_escalation: { provider: "gemini", model: "gemini-2.5-pro" },
    },
    updatedAt: now,
  };
}

export function buildDeterministicRulesJson(store: Store): Record<string, unknown> {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    storeSlug: store.slug,
    storeName: store.name,
    category: store.category,
    currency: "KRW",
    escrowPolicy: {
      requiresKyaToken: true,
      defaultDemoToken: "kya-demo-trusted",
      initialStatus: "FUNDS_LOCKED",
      settlementTrigger: "MERCHANT_ACCEPT",
    },
    offerings: store.offerings.map((o) => {
      const m = computeOfferingMetrics(o);
      return {
        offeringId: o.id,
        name: o.name,
        listPriceKrw: o.priceKrw,
        unitLabel: o.unitLabel,
        normalizedUnitLabel: o.normalizedUnitLabel,
        normalizedUnitCount: o.normalizedUnitCount,
        agentDiscountRate: o.agentDiscountRate,
        agentFinalPriceKrw: m.agentFinalPriceKrw,
        agentUnitPriceKrw: m.agentUnitPriceKrw,
        bulkRule: o.bulkRule,
        leadTime: o.leadTime,
      };
    }),
  };
}

export function buildStoreRulesMarkdown(
  store: Store,
  providerNote: TeacherProviderId = "gemini"
): string {
  const lines = [
    `# RULES.md — ${store.name} (\`${store.slug}\`)`,
    "",
    `> Vendor-agnostic plain Markdown rulebook (last generated via \`${providerNote}\`). Compatible across Gemini, Claude, OpenAI, and Ollama.`,
    "",
    "## 1. 사업장 기본 정보",
    `- 업종: ${CATEGORY_META[store.category].label}`,
    `- 지역/제공 조건: ${store.regionOrDelivery}`,
    `- 연락처: ${store.contactPhone}`,
    `- 신뢰도 점수: ${store.trustScore}/100`,
    "",
    "## 2. 결정론적 가격·할인 규칙 (LLM 암산 금지)",
  ];

  for (const o of store.offerings) {
    const m = computeOfferingMetrics(o);
    const bulkText = o.bulkRule
      ? ` / 대량 할인: ${o.bulkRule.minQty}${o.unitLabel} 이상 ${o.bulkRule.discountRate}% 추가 할인`
      : "";
    lines.push(
      `- **${o.name}** (\`${o.id}\`): 정가 ${formatKrw(o.priceKrw)}, 에이전트 할인 ${o.agentDiscountRate}% → 최종 ${formatKrw(m.agentFinalPriceKrw)} (${o.normalizedUnitLabel} ${formatKrw(m.agentUnitPriceKrw)})${bulkText}`
    );
  }

  lines.push("");
  lines.push("## 3. 에스컬레이션 및 안전 가드레일");
  lines.push("- 단순 가격·재고·리드타임 조회는 결정론적 JSON 룰 엔진이 즉시 응답한다.");
  lines.push("- 로컬 에이전트 신뢰도 `confidence_score < 0.75` 또는 대량 협상·세금계산서·환불 예외 문의 시 중앙 교사 라우터(`TeacherModelRouter`)로 에스컬레이션한다.");
  lines.push("- KYA 한도 초과 주문은 자동 결제를 중단하고 `HUMAN_APPROVAL_REQUIRED`로 전환한다.");
  lines.push("- 해결된 에스컬레이션 Q&A는 `few_shot_examples`에 표준 평문으로 누적 저장해 벤더 교체 후에도 100% 재사용한다.");

  if (store.specialPerks.length > 0) {
    lines.push("");
    lines.push("## 4. 매장 특전");
    for (const perk of store.specialPerks) {
      lines.push(`- ${perk}`);
    }
  }

  return lines.join("\n");
}

export function buildDefaultStoreProfile(
  store: Store,
  provider: TeacherProviderId = "gemini"
): LocalAgentProfile {
  return {
    storeSlug: store.slug,
    storeName: store.name,
    rulesMarkdown: buildStoreRulesMarkdown(store, provider),
    deterministicRulesJson: buildDeterministicRulesJson(store),
    confidenceThreshold: 0.75,
    generatedByProvider: provider,
    updatedAt: new Date().toISOString(),
  };
}

export interface TeacherInvokeRequest {
  task: TeacherTaskType;
  systemPrompt: string;
  userPrompt: string;
  config: TeacherRouterConfig;
  fallbackText: string;
}

export interface TeacherInvokeResult {
  provider: TeacherProviderId;
  model: string;
  mode: "live-api" | "deterministic-fallback";
  text: string;
}

function getEnvValue(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env) {
    const val = process.env[name];
    return typeof val === "string" && val.trim().length > 0
      ? val.trim()
      : undefined;
  }
  return undefined;
}

async function callGeminiAdapter(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const apiKey = getEnvValue("GEMINI_API_KEY");
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

async function callAnthropicAdapter(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const apiKey = getEnvValue("ANTHROPIC_API_KEY");
  if (!apiKey) return null;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      model,
      max_tokens: 768,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  return json.content?.find((c) => c.type === "text")?.text?.trim() || null;
}

async function callOpenAiAdapter(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const apiKey = getEnvValue("OPENAI_API_KEY");
  if (!apiKey) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content?.trim() || null;
}

async function callOllamaAdapter(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const baseUrl = getEnvValue("OLLAMA_BASE_URL");
  if (!baseUrl) return null;

  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    message?: { content?: string };
  };
  return json.message?.content?.trim() || null;
}

export const teacherRouter = {
  async invoke(req: TeacherInvokeRequest): Promise<TeacherInvokeResult> {
    const target = req.config.routes[req.task];
    let liveText: string | null = null;

    try {
      if (target.provider === "gemini") {
        liveText = await callGeminiAdapter(
          target.model,
          req.systemPrompt,
          req.userPrompt
        );
      } else if (target.provider === "anthropic") {
        liveText = await callAnthropicAdapter(
          target.model,
          req.systemPrompt,
          req.userPrompt
        );
      } else if (target.provider === "openai") {
        liveText = await callOpenAiAdapter(
          target.model,
          req.systemPrompt,
          req.userPrompt
        );
      } else if (target.provider === "ollama") {
        liveText = await callOllamaAdapter(
          target.model,
          req.systemPrompt,
          req.userPrompt
        );
      }
    } catch {
      liveText = null;
    }

    if (liveText) {
      return {
        provider: target.provider,
        model: target.model,
        mode: "live-api",
        text: liveText,
      };
    }

    return {
      provider: target.provider,
      model: target.model,
      mode: "deterministic-fallback",
      text: req.fallbackText,
    };
  },
};
