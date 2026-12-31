"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Shuffle,
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  EscalationTicket,
  FewShotExample,
  LocalAgentProfile,
  RouterMode,
  TeacherProviderId,
  TeacherRouterConfig,
  TeacherTaskType,
} from "@/lib/types";
import { formatKrw } from "@/lib/types";

interface ProviderPreset {
  label: string;
  defaultModel: string;
  models: string[];
  envKey: string;
}

interface EvaluationResult {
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

const TASK_LABELS: Record<TeacherTaskType, { title: string; desc: string }> = {
  rule_generation: {
    title: "규칙 생성 (rule_generation)",
    desc: "매장별 표준 평문 RULES.md 및 결정론적 JSON 룰 생성",
  },
  log_audit: {
    title: "로그 감사 (log_audit)",
    desc: "에이전트 응대 품질 점검 및 오답 피드백 분석",
  },
  complex_escalation: {
    title: "복합 에스컬레이션 (complex_escalation)",
    desc: "confidence_score < 임계치 시 에스컬레이션 해결 및 few-shot 학습",
  },
};

const INBOUND_TEACHER_OPTIONS: Array<{
  teacherName: string;
  teacherProvider: TeacherProviderId;
  label: string;
}> = [
  { teacherName: "claude-desktop-inbound", teacherProvider: "anthropic", label: "Claude Desktop (MCP)" },
  { teacherName: "gemini-cli-inbound", teacherProvider: "gemini", label: "Gemini CLI (MCP)" },
  { teacherName: "chatgpt-mcp-inbound", teacherProvider: "openai", label: "ChatGPT (MCP)" },
  { teacherName: "ollama-qwen-inbound", teacherProvider: "ollama", label: "Ollama Local SLM (MCP)" },
];

const PRESET_PROMPTS = [
  {
    label: "고신뢰도 · 단순 단가 조회",
    storeSlug: "seongsu-roastery",
    quantity: 1,
    prompt: "스페셜티 블렌드 원두 1kg 기본 가격과 출고 리드타임 알려줘",
  },
  {
    label: "저신뢰도 · 대량 발주/세금계산서 예외",
    storeSlug: "seongsu-roastery",
    quantity: 5,
    prompt: "5kg 대량 발주 시 커스텀 로스팅과 세금계산서 예외 처리 가능해?",
  },
  {
    label: "저신뢰도 · 단체 예약 환불 규정",
    storeSlug: "seongsu-banquet",
    quantity: 1,
    prompt: "10인 단체 예약 후 일정 변경 시 환불 및 커스텀 메뉴 협상 가능해?",
  },
];

export default function RouterConsolePage() {
  const [config, setConfig] = useState<TeacherRouterConfig | null>(null);
  const [providers, setProviders] = useState<
    Record<TeacherProviderId, ProviderPreset> | null
  >(null);
  const [profiles, setProfiles] = useState<LocalAgentProfile[]>([]);
  const [examples, setExamples] = useState<FewShotExample[]>([]);
  const [tickets, setTickets] = useState<EscalationTicket[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("seongsu-roastery");
  const [evalPrompt, setEvalPrompt] = useState<string>(PRESET_PROMPTS[1].prompt);
  const [evalQty, setEvalQty] = useState<number>(5);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);
  const [selectedTeacherIdx, setSelectedTeacherIdx] = useState<number>(0);
  const [resolvingTicketId, setResolvingTicketId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);
  const [draftSubmitting, setDraftSubmitting] = useState(false);
  const [rulesActionLoading, setRulesActionLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, stateRes] = await Promise.all([
        fetch("/api/agent-router/config", { cache: "no-store" }),
        fetch("/api/agent-router/evaluate", { cache: "no-store" }),
      ]);
      const cfgJson = await cfgRes.json();
      const stateJson = await stateRes.json();
      setConfig(cfgJson.config);
      setProviders(cfgJson.providers);
      setProfiles(stateJson.profiles ?? []);
      setExamples(stateJson.fewShotExamples ?? []);
      setTickets(stateJson.escalationTickets ?? []);
      if (stateJson.profiles?.length > 0) {
        setSelectedSlug((prev) =>
          stateJson.profiles.some((p: LocalAgentProfile) => p.storeSlug === prev)
            ? prev
            : stateJson.profiles[0].storeSlug
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function updateTaskProvider(task: TeacherTaskType, provider: TeacherProviderId) {
    if (!config || !providers) return;
    setConfig({
      ...config,
      routes: {
        ...config.routes,
        [task]: {
          provider,
          model: providers[provider].defaultModel,
        },
      },
    });
  }

  function updateTaskModel(task: TeacherTaskType, model: string) {
    if (!config) return;
    setConfig({
      ...config,
      routes: {
        ...config.routes,
        [task]: {
          ...config.routes[task],
          model,
        },
      },
    });
  }

  async function handleSaveConfig(modeOverride?: RouterMode) {
    if (!config) return;
    setSavingConfig(true);
    setNotice(null);
    const nextMode = modeOverride ?? config.routerMode ?? "inbound-mcp";
    try {
      const res = await fetch("/api/agent-router/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routerMode: nextMode,
          confidenceThreshold: config.confidenceThreshold,
          routes: config.routes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setNotice(
          nextMode === "inbound-mcp"
            ? "Inbound Teacher-via-MCP 모드(서버 LLM API 키 0원 · 3중 탈종속 가드레일)가 활성화되었습니다."
            : "Outbound API 라우터 모드로 전환되었습니다."
        );
      }
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleEvaluate(
    promptOverride?: string,
    slugOverride?: string,
    qtyOverride?: number
  ) {
    const slug = slugOverride ?? selectedSlug;
    const prompt = promptOverride ?? evalPrompt;
    const quantity = qtyOverride ?? evalQty;
    setEvaluating(true);
    setNotice(null);
    try {
      const res = await fetch("/api/agent-router/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeSlug: slug, prompt, quantity }),
      });
      if (res.ok) {
        const data = (await res.json()) as EvaluationResult;
        setEvalResult(data);
        await loadAll();
      }
    } finally {
      setEvaluating(false);
    }
  }

  async function handleResolveViaInboundMcp(ticket: EscalationTicket) {
    const teacher = INBOUND_TEACHER_OPTIONS[selectedTeacherIdx];
    setResolvingTicketId(ticket.id);
    setNotice(null);
    try {
      const resolvedAnswer = `[중립 정책 가이드] ${ticket.storeName} 요청 건의 서버 확정 결정론적 견적은 ${formatKrw(ticket.deterministicQuoteKrw)} (${ticket.deterministicQuoteSummary})입니다. 세금계산서·예외 요청은 에스크로 예치 후 사장님 원클릭 승인(/dashboard) 단계에서 최종 확정됩니다.`;
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 99,
          method: "tools/call",
          params: {
            name: "submit_teacher_resolution",
            arguments: {
              ticketId: ticket.id,
              resolvedAnswer,
              teacherName: teacher.teacherName,
              teacherProvider: teacher.teacherProvider,
            },
          },
        }),
      });
      const json = await res.json();
      const structured = json?.result?.structuredContent;
      if (structured?.resolved) {
        setNotice(
          `티켓(${ticket.id})을 ${teacher.label}가 MCP로 해결했습니다. few_shot_examples(${structured.savedFewShotId})에 내재화되어 동일 유형 질의는 이제 외부 AI 호출 0회로 졸업합니다!`
        );
        await loadAll();
      } else {
        setNotice(
          `처리 실패: ${structured?.reason || structured?.message || "응답을 확인해 주세요."}`
        );
      }
    } finally {
      setResolvingTicketId(null);
    }
  }

  async function handleRegenerateRules() {
    setRegenLoading(true);
    setNotice(null);
    try {
      const res = await fetch("/api/agent-router/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeSlug: selectedSlug }),
      });
      if (res.ok) {
        const data = await res.json();
        setNotice(
          `${selectedSlug} RULES.md를 ${data.teacherUsed.provider}/${data.teacherUsed.model} 기준으로 재생성했습니다.`
        );
        await loadAll();
      }
    } finally {
      setRegenLoading(false);
    }
  }

  async function handleSubmitSampleDraftViaMcp() {
    const teacher = INBOUND_TEACHER_OPTIONS[selectedTeacherIdx];
    const storeName = activeProfile?.storeName ?? selectedSlug;
    const baseText = activeProfile?.rulesMarkdown ?? `# ${storeName} 에이전트 규칙`;
    const draftMarkdown = `${baseText.trim()}\n\n## [제안 초안 · ${teacher.teacherName}]\n- 고객 요청 변경·예외 문의는 에스크로 예치 전 사장님 확인 절차를 먼저 안내합니다.\n- 모든 금액·할인 계산은 서버 결정론적 룰 엔진 결과를 그대로 인용합니다.\n- 제출 시각: ${new Date().toISOString()}`;

    setDraftSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 101,
          method: "tools/call",
          params: {
            name: "upsert_store_rules",
            arguments: {
              storeSlug: selectedSlug,
              rulesMarkdown: draftMarkdown,
              teacherProvider: teacher.teacherProvider,
              teacherName: teacher.teacherName,
            },
          },
        }),
      });
      const json = await res.json();
      const structured = json?.result?.structuredContent;
      if (structured?.status === "PENDING_OPERATOR_APPROVAL") {
        setNotice(
          `${teacher.label}가 RULES.md 초안을 제출했습니다. 라이브 규칙은 아직 변경되지 않았으며 승인 대기 중입니다.`
        );
        await loadAll();
      } else {
        setNotice(
          `초안 제출 실패: ${structured?.reason || structured?.message || "응답을 확인해 주세요."}`
        );
      }
    } finally {
      setDraftSubmitting(false);
    }
  }

  async function handleRulesAction(
    action: "APPROVE_DRAFT" | "REJECT_DRAFT" | "ROLLBACK",
    versionId?: string
  ) {
    const actionKey = versionId ? `${action}:${versionId}` : action;
    setRulesActionLoading(actionKey);
    setNotice(null);
    try {
      const res = await fetch("/api/agent-router/rules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug: selectedSlug,
          action,
          ...(versionId ? { versionId } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.updated) {
        if (action === "APPROVE_DRAFT") {
          setNotice(
            `${selectedSlug}의 승인 대기 초안을 라이브 RULES.md에 적용했습니다. 기존 버전은 롤백 이력에 보관되었습니다.`
          );
        } else if (action === "REJECT_DRAFT") {
          setNotice(
            `${selectedSlug}의 승인 대기 초안을 거절했습니다. 라이브 RULES.md는 변경되지 않았습니다.`
          );
        } else {
          setNotice(
            `${selectedSlug}의 RULES.md를 선택한 이전 버전으로 롤백했습니다.`
          );
        }
        await loadAll();
      } else {
        setNotice(`처리 실패: ${data?.message || "요청을 완료할 수 없습니다."}`);
      }
    } finally {
      setRulesActionLoading(null);
    }
  }

  const activeProfile = profiles.find((p) => p.storeSlug === selectedSlug) ?? null;
  const pendingTickets = tickets.filter((t) => t.status === "PENDING_INBOUND_TEACHER");
  const isInboundMode = (config?.routerMode ?? "inbound-mcp") === "inbound-mcp";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Inbound Teacher-via-MCP & 지식 금고
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            서버에 외부 LLM API 키를 두지 않고, 외부 AI(Claude · ChatGPT · Gemini · Ollama)가 <code className="font-mono">/api/mcp</code>로 접속해 에스컬레이션을 해결합니다. 3중 탈종속 가드레일(결정론적 수치 격리 · 자동 졸업 · JSON 내보내기)로 어떤 단일 벤더에도 귀속되지 않습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/agent-router/export"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            지식 금고 JSON 내보내기
          </a>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            새로고침
          </button>
        </div>
      </div>

      {notice && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      {loading || !config || !providers ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          라우터 설정과 지식 자산을 불러오는 중입니다...
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* 0. Mode Status Banner (Inbound Teacher-via-MCP vs Outbound API) */}
          <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-bold text-blue-900">
                  {isInboundMode
                    ? "현재 모드: Inbound Teacher-via-MCP (서버 API 키 0원 · 탈종속 기본)"
                    : "현재 모드: Outbound API 라우터 (서버 API 키 기반 선택 모드)"}
                </div>
                <p className="mt-1 text-xs text-slate-700">
                  ① 가격·에스크로 권한 분리 · ② 패턴 자동 졸업 · ③ 평문 RULES.md/JSON 내보내기 · ④ 규칙 변경 HITL 승인 & 1클릭 롤백
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-lg border border-blue-200 bg-white p-1 text-xs font-semibold">
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => handleSaveConfig("inbound-mcp")}
                  className={`rounded-md px-3 py-1.5 ${
                    isInboundMode
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Inbound MCP (권장)
                </button>
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => handleSaveConfig("outbound-api")}
                  className={`rounded-md px-3 py-1.5 ${
                    !isInboundMode
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Outbound API
                </button>
              </div>
            </div>
          </section>

          {/* 1. Live Confidence Escalation Tester */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-700" />
              <h2 className="text-xl font-bold text-slate-900">
                결정론적 단가 계산 & 신뢰도 에스컬레이션 테스트
              </h2>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(p.storeSlug);
                    setEvalQty(p.quantity);
                    setEvalPrompt(p.prompt);
                    handleEvaluate(p.prompt, p.storeSlug, p.quantity);
                  }}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <select
                aria-label="대상 입점사 선택"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 sm:col-span-3"
              >
                {profiles.map((p) => (
                  <option key={p.storeSlug} value={p.storeSlug}>
                    {p.storeName}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={1}
                aria-label="수량"
                value={evalQty}
                onChange={(e) => setEvalQty(Math.max(1, Number(e.target.value) || 1))}
                className="tabular-nums-metric rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900 sm:col-span-2"
              />

              <input
                value={evalPrompt}
                onChange={(e) => setEvalPrompt(e.target.value)}
                placeholder="질의 입력 (예: 5kg 대량 발주 시 세금계산서 예외 조건 알려줘)"
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 sm:col-span-5"
              />

              <button
                type="button"
                disabled={evaluating}
                onClick={() => handleEvaluate()}
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 sm:col-span-2"
              >
                {evaluating ? "실행 중..." : "라우팅 실행"}
              </button>
            </div>

            {evalResult && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                  <span>
                    신뢰도:{" "}
                    <strong className="tabular-nums-metric text-slate-900">
                      {evalResult.confidenceScore}
                    </strong>{" "}
                    (임계치 {evalResult.threshold})
                  </span>
                  <span
                    className={`font-bold ${
                      evalResult.escalated
                        ? "text-amber-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {evalResult.escalated
                      ? evalResult.escalationMode === "inbound-mcp"
                        ? `Inbound 티켓 대기 등록 (${evalResult.ticketId})`
                        : `Outbound 에스컬레이션 (${evalResult.teacherUsed?.provider}/${evalResult.teacherUsed?.model})`
                      : evalResult.graduatedFromFewShot
                        ? "학습 자산 졸업 · 외부 AI 호출 0회"
                        : "로컬 결정론적 룰 엔진 즉시 응답"}
                  </span>
                  <span className="tabular-nums-metric font-bold text-blue-700">
                    결정론적 견적: {formatKrw(evalResult.deterministicQuote.finalAmountKrw)} (
                    {evalResult.deterministicQuote.normalizedUnitLabel}{" "}
                    {formatKrw(evalResult.deterministicQuote.effectiveUnitPriceKrw)})
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-800">{evalResult.answer}</p>
              </div>
            )}
          </section>

          {/* 2. Pending Inbound Teacher-via-MCP Escalation Tickets */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  대기 중인 Inbound 에스컬레이션 티켓 ({pendingTickets.length}건)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  외부 AI가 <code className="font-mono">list_pending_escalations</code> → <code className="font-mono">submit_teacher_resolution</code> 도구로 해결하면 즉시 <code className="font-mono">few_shot_examples</code>에 내재화되어 다음부터 자동 졸업합니다.
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <label
                  htmlFor="inbound-teacher-select"
                  className="font-semibold text-slate-700"
                >
                  시연 교사 AI
                </label>
                <select
                  id="inbound-teacher-select"
                  value={selectedTeacherIdx}
                  onChange={(e) => setSelectedTeacherIdx(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                >
                  {INBOUND_TEACHER_OPTIONS.map((t, idx) => (
                    <option key={t.teacherName} value={idx}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {pendingTickets.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                현재 대기 중인 티켓이 없습니다. 위에서 저신뢰도 프리셋을 실행하면 티켓이 등록됩니다.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {pendingTickets.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600">
                        <span className="font-bold text-amber-800">{t.id}</span>
                        <span>· {t.storeName}</span>
                        <span>· 신뢰도 {t.confidenceScore}</span>
                        <span className="font-bold text-blue-700">
                          · 확정 견적 {formatKrw(t.deterministicQuoteKrw)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        Q. {t.userPrompt}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={resolvingTicketId === t.id}
                      onClick={() => handleResolveViaInboundMcp(t)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {resolvingTicketId === t.id
                        ? "MCP 제출 중..."
                        : "외부 교사 MCP로 해결"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Portable Knowledge Vault: RULES.md & few_shot_examples */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  표준 평문 RULES.md ({activeProfile?.storeName})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={draftSubmitting}
                    onClick={handleSubmitSampleDraftViaMcp}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60"
                  >
                    {draftSubmitting ? "초안 제출 중..." : "외부 교사 MCP 초안 시연"}
                  </button>
                  <button
                    type="button"
                    disabled={regenLoading}
                    onClick={handleRegenerateRules}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
                  >
                    {regenLoading ? "재생성 중..." : "RULES.md 재생성"}
                  </button>
                </div>
              </div>
              {activeProfile && (
                <>
                  <p className="mt-1 text-xs text-slate-500">
                    생성 프로바이더: {activeProfile.generatedByProvider} · 임계치{" "}
                    {activeProfile.confidenceThreshold}
                  </p>

                  {activeProfile.pendingDraft && (
                    <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="text-sm font-bold text-amber-950">
                            승인 대기 중인 RULES.md 초안
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-amber-900">
                            제출 교사: {activeProfile.pendingDraft.submittedByProvider} /{" "}
                            {activeProfile.pendingDraft.submittedByTeacher} ·{" "}
                            {activeProfile.pendingDraft.validationPassed
                              ? "검증 통과 · 라이브 규칙 미변경"
                              : "검증 필요"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            disabled={rulesActionLoading !== null}
                            onClick={() => handleRulesAction("APPROVE_DRAFT")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {rulesActionLoading === "APPROVE_DRAFT"
                              ? "적용 중..."
                              : "승인 및 적용"}
                          </button>
                          <button
                            type="button"
                            disabled={rulesActionLoading !== null}
                            onClick={() => handleRulesAction("REJECT_DRAFT")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {rulesActionLoading === "REJECT_DRAFT"
                              ? "거절 중..."
                              : "거절"}
                          </button>
                        </div>
                      </div>
                      <pre className="mt-3 max-h-48 overflow-auto rounded-lg border border-amber-200 bg-white p-3 font-mono text-xs text-slate-800">
                        {activeProfile.pendingDraft.rulesMarkdown}
                      </pre>
                    </div>
                  )}

                  <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
                    {activeProfile.rulesMarkdown}
                  </pre>

                  {(activeProfile.previousVersions?.length ?? 0) > 0 && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <h3 className="text-xs font-bold text-slate-700">
                        이전 버전 이력 ({activeProfile.previousVersions?.length ?? 0}건)
                      </h3>
                      <div className="mt-2 space-y-2">
                        {activeProfile.previousVersions?.map((ver) => (
                          <div
                            key={ver.versionId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                          >
                            <div className="font-mono text-slate-700">
                              <span className="font-semibold text-slate-900">
                                {ver.versionId}
                              </span>{" "}
                              · {ver.generatedByProvider} ·{" "}
                              {new Date(ver.archivedAt).toLocaleString("ko-KR", {
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                            <button
                              type="button"
                              disabled={rulesActionLoading !== null}
                              onClick={() =>
                                handleRulesAction("ROLLBACK", ver.versionId)
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
                            >
                              <RotateCcw className="h-3 w-3" />
                              {rulesActionLoading === `ROLLBACK:${ver.versionId}`
                                ? "복원 중..."
                                : "1클릭 롤백"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <h2 className="text-lg font-bold text-slate-900">
                누적 학습 자산 (few_shot_examples · {examples.length}건)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                어떤 외부 AI가 해결했든 중립 평문으로 저장되어 이후 외부 호출 0회로 자동 졸업합니다.
              </p>

              {examples.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  티켓을 해결하면 이곳에 자동 누적됩니다.
                </div>
              ) : (
                <div className="mt-4 max-h-80 space-y-3 overflow-auto">
                  {examples.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-slate-500">
                        <span>{ex.storeSlug}</span>
                        <span className="font-semibold text-blue-700">
                          {ex.teacherProvider}/{ex.teacherModel}
                        </span>
                      </div>
                      <div className="mt-1.5 font-semibold text-slate-900">
                        Q. {ex.userPrompt}
                      </div>
                      <div className="mt-1 text-slate-700">{ex.resolvedAnswer}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* 4. Optional Outbound TeacherModelRouter Config */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Shuffle className="h-5 w-5 text-slate-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  선택 사항 · Outbound API 라우터 설정 (키 등록 시 사용)
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="confidence-threshold"
                  className="text-sm font-semibold text-slate-700"
                >
                  임계치
                </label>
                <input
                  id="confidence-threshold"
                  type="number"
                  min={0.1}
                  max={0.99}
                  step={0.05}
                  value={config.confidenceThreshold}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      confidenceThreshold: Number(e.target.value) || 0.75,
                    })
                  }
                  className="tabular-nums-metric w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                />
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => handleSaveConfig()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  저장
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {(Object.keys(TASK_LABELS) as TeacherTaskType[]).map((task) => {
                const route = config.routes[task];
                const preset = providers[route.provider];
                return (
                  <div
                    key={task}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <h3 className="text-sm font-bold text-slate-900">
                      {TASK_LABELS[task].title}
                    </h3>
                    <div className="mt-2.5 space-y-2">
                      <select
                        aria-label={`${task} 프로바이더 선택`}
                        value={route.provider}
                        onChange={(e) =>
                          updateTaskProvider(
                            task,
                            e.target.value as TeacherProviderId
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
                      >
                        {(Object.keys(providers) as TeacherProviderId[]).map(
                          (pid) => (
                            <option key={pid} value={pid}>
                              {providers[pid].label}
                            </option>
                          )
                        )}
                      </select>
                      <select
                        aria-label={`${task} 모델 선택`}
                        value={route.model}
                        onChange={(e) => updateTaskModel(task, e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-800"
                      >
                        {preset.models.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. Open Agent Standards Bar */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              개방형 에이전트 표준 프로토콜
            </div>
            <div className="flex flex-wrap gap-4 font-semibold text-blue-700">
              <Link href="/.well-known/agent.json" className="hover:underline">
                /.well-known/agent.json
              </Link>
              <Link href="/api/openapi.json" className="hover:underline">
                /api/openapi.json (3.1)
              </Link>
              <Link href="/api/agent-router/export" className="hover:underline">
                /api/agent-router/export
              </Link>
              <Link href="/llms.txt" className="hover:underline">
                /llms.txt
              </Link>
              <Link href="/api/mcp" className="hover:underline">
                /api/mcp
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
