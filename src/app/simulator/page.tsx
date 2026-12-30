"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Play, ShieldAlert } from "lucide-react";

interface RpcLogEntry {
  step: number;
  tool: string;
  request: Record<string, unknown>;
  response: Record<string, unknown>;
  durationMs: number;
}

interface Scenario {
  id: string;
  title: string;
  prompt: string;
  kyaToken: string;
  searchArgs: Record<string, unknown>;
  compareArgs: Record<string, unknown>;
  orderOverrides: {
    storeSlug: string;
    offeringId: string;
    quantity: number;
    specialRequest: string;
    paymentMethod: "FIAT_TOKEN" | "USDC_X402";
  };
}

const SCENARIOS: Scenario[] = [
  {
    id: "spotreels-50",
    title: "1인 SaaS · 스팟릴즈 50편 크레딧 발주",
    prompt:
      "쇼핑몰 상세페이지로 쇼츠 자동으로 만들어주는 툴 찾아서 에이전트 할인가로 50편 크레딧 주문해 줘",
    kyaToken: "kya-demo-trusted",
    searchArgs: { keyword: "쇼츠", category: "saas" },
    compareArgs: { category: "saas", quantity: 1 },
    orderOverrides: {
      storeSlug: "spotreels-shorts",
      offeringId: "off-spotreels-pack50",
      quantity: 1,
      specialRequest: "크레딧 50편 패키지 즉시 활성화 요청",
      paymentMethod: "FIAT_TOKEN",
    },
  },
  {
    id: "banquet-room",
    title: "로컬 식당 · 성수연회한정식 10인 룸 예약",
    prompt:
      "성수동에서 콜키지 프리 가능한 프라이빗 룸 식당 찾아서 10인 단체 패키지 예약해 줘",
    kyaToken: "kya-demo-trusted",
    searchArgs: {
      keyword: "성수",
      category: "local_dining",
      specialCondition: "콜키지 프리",
    },
    compareArgs: { category: "local_dining", quantity: 1 },
    orderOverrides: {
      storeSlug: "seongsu-banquet",
      offeringId: "off-banquet-room10",
      quantity: 1,
      specialRequest: "금요일 오후 7시 10인 프라이빗 룸, 무료 음료 혜택 적용 부탁드립니다.",
      paymentMethod: "FIAT_TOKEN",
    },
  },
  {
    id: "roastery-bulk",
    title: "소규모 도매 · 성수로스터리 원두 5kg 대량 발주",
    prompt:
      "당일 로스팅 스페셜티 원두 100g당 최저가 도매처 찾아서 5kg 대량 할인 적용해 USDC로 주문해 줘",
    kyaToken: "kya-demo-trusted",
    searchArgs: {
      keyword: "원두",
      category: "wholesale",
      specialCondition: "당일 로스팅",
    },
    compareArgs: { category: "wholesale", quantity: 5 },
    orderOverrides: {
      storeSlug: "seongsu-roastery",
      offeringId: "off-roastery-blend1kg",
      quantity: 5,
      specialRequest: "에스프레소용 홀빈 1kg x 5봉 당일 로스팅 출고 요청",
      paymentMethod: "USDC_X402",
    },
  },
];

async function callMcp(
  id: number,
  toolName: string,
  args: Record<string, unknown>,
  kyaToken: string
): Promise<RpcLogEntry> {
  const started = performance.now();
  const request = {
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: {
      name: toolName,
      arguments: args,
    },
  };

  const res = await fetch("/api/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Agent-KYA-Token": kyaToken,
    },
    body: JSON.stringify(request),
  });
  const response = (await res.json()) as Record<string, unknown>;
  const durationMs = Math.round(performance.now() - started);

  return { step: id, tool: toolName, request, response, durationMs };
}

export default function SimulatorPage() {
  const [selectedToken, setSelectedToken] = useState("kya-demo-trusted");
  const [running, setRunning] = useState(false);
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [logs, setLogs] = useState<RpcLogEntry[]>([]);
  const [createdOrderSummary, setCreatedOrderSummary] = useState<{
    orderNumber: string;
    storeName: string;
    offeringName: string;
    finalAmountKrw: number;
    escrowStatus: string;
  } | null>(null);

  async function runScenario(scenario: Scenario) {
    setRunning(true);
    setActivePrompt(scenario.prompt);
    setLogs([]);
    setCreatedOrderSummary(null);

    try {
      const log1 = await callMcp(
        1,
        "search_plaza_offerings",
        scenario.searchArgs,
        selectedToken
      );
      setLogs([log1]);

      const log2 = await callMcp(
        2,
        "compare_unit_prices",
        scenario.compareArgs,
        selectedToken
      );
      setLogs([log1, log2]);

      const log3 = await callMcp(
        3,
        "create_agent_order",
        {
          ...scenario.orderOverrides,
          buyerPromptSummary: scenario.prompt,
        },
        selectedToken
      );
      setLogs([log1, log2, log3]);

      const structured = (
        log3.response.result as { structuredContent?: Record<string, unknown> } | undefined
      )?.structuredContent;

      if (structured && typeof structured.orderNumber === "string") {
        setCreatedOrderSummary({
          orderNumber: structured.orderNumber,
          storeName: String(structured.storeName ?? ""),
          offeringName: String(structured.offeringName ?? ""),
          finalAmountKrw: Number(structured.finalAmountKrw ?? 0),
          escrowStatus: String(structured.escrowStatus ?? ""),
        });
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            라이브 AI 비서 MCP 시연 콘솔
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            자연어 시나리오를 실행하면 실제 <code className="font-mono">/api/mcp</code> 서버의 3단계 도구(검색 → 1단위 단가 비교 → 에스크로 주문 생성)가 순차 호출되며 사장님 대시보드에 즉시 반영됩니다.
          </p>
        </div>

        <div className="shrink-0">
          <label
            htmlFor="kya-token-select"
            className="block text-sm font-semibold text-slate-800"
          >
            KYA 에이전트 토큰 선택
          </label>
          <select
            id="kya-token-select"
            value={selectedToken}
            onChange={(e) => setSelectedToken(e.target.value)}
            className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-700 focus:outline-none"
          >
            <option value="kya-demo-trusted">
              kya-demo-trusted (1회 한도 50만원 — 자동 에스크로)
            </option>
            <option value="kya-demo-limited">
              kya-demo-limited (1회 한도 3만원 — 초과 시 인간 승인 강제)
            </option>
          </select>
        </div>
      </div>

      {/* Scenario Cards */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {SCENARIOS.map((sc) => (
          <div
            key={sc.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="text-sm font-bold text-blue-700">{sc.title}</div>
              <p className="mt-2 text-base font-medium text-slate-900">
                &ldquo;{sc.prompt}&rdquo;
              </p>
            </div>
            <button
              type="button"
              disabled={running}
              onClick={() => runScenario(sc)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {running ? "MCP 호출 실행 중..." : "시나리오 실행"}
            </button>
          </div>
        ))}
      </div>

      {/* Execution Result Banner */}
      {createdOrderSummary && (
        <div
          className={`mt-6 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
            createdOrderSummary.escrowStatus === "HUMAN_APPROVAL_REQUIRED"
              ? "border-amber-300 bg-amber-50"
              : "border-emerald-300 bg-emerald-50"
          }`}
        >
          <div className="flex items-start gap-3">
            {createdOrderSummary.escrowStatus === "HUMAN_APPROVAL_REQUIRED" ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            )}
            <div>
              <div className="text-base font-bold text-slate-900">
                주문번호 {createdOrderSummary.orderNumber} 접수 완료 (
                {createdOrderSummary.escrowStatus})
              </div>
              <p className="mt-0.5 text-sm text-slate-700">
                {createdOrderSummary.storeName} · {createdOrderSummary.offeringName} ·
                최종 결제액{" "}
                <strong className="tabular-nums-metric">
                  {createdOrderSummary.finalAmountKrw.toLocaleString("ko-KR")}원
                </strong>
              </p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            사장님 대시보드에서 카톡 승인하기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* JSON-RPC Timeline Logs */}
      <section className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">
          실시간 JSON-RPC 2.0 호출 타임라인
        </h2>
        {activePrompt && (
          <p className="mt-1 text-sm text-slate-600">
            실행 프롬프트: &ldquo;{activePrompt}&rdquo;
          </p>
        )}

        {logs.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-base text-slate-500">
            위 시나리오 버튼 중 하나를 클릭하면 실제 원격 MCP 서버(/api/mcp) 호출 로그가 여기에 실시간 표시됩니다.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {logs.map((entry) => (
              <div
                key={entry.step}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                  <div className="font-mono font-bold text-slate-900">
                    Step {entry.step}. tools/call → {entry.tool}
                  </div>
                  <div className="tabular-nums-metric text-slate-500">
                    {entry.durationMs}ms
                  </div>
                </div>
                <div className="grid divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                  <div className="p-4">
                    <div className="mb-2 text-sm font-semibold text-slate-700">
                      Request (JSON-RPC 2.0)
                    </div>
                    <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
                      {JSON.stringify(entry.request, null, 2)}
                    </pre>
                  </div>
                  <div className="p-4">
                    <div className="mb-2 text-sm font-semibold text-slate-700">
                      Response (Structured Output)
                    </div>
                    <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-200">
                      {JSON.stringify(entry.response, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
