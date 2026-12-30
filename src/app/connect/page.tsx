"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Play } from "lucide-react";

type ClientTab = "claude" | "chatgpt" | "gemini";

export default function ConnectPage() {
  const prodOrigin =
    process.env.NEXT_PUBLIC_SITE_URL || "https://plaza.agentagora.co.kr";
  const [origin, setOrigin] = useState(prodOrigin);
  const [useProdDomain, setUseProdDomain] = useState(true);
  const [activeTab, setActiveTab] = useState<ClientTab>("claude");
  const [copied, setCopied] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  useEffect(() => {
    setOrigin(useProdDomain ? prodOrigin : window.location.origin);
  }, [useProdDomain, prodOrigin]);

  const mcpUrl = `${origin}/api/mcp`;

  const configs: Record<ClientTab, string> = {
    claude: JSON.stringify(
      {
        mcpServers: {
          "agent-plaza": {
            type: "http",
            url: mcpUrl,
            headers: {
              "X-Agent-KYA-Token": "kya-demo-trusted",
            },
          },
        },
      },
      null,
      2
    ),
    chatgpt: JSON.stringify(
      {
        name: "Agent Plaza Remote MCP",
        transport: "streamable-http",
        endpoint: mcpUrl,
        auth: {
          type: "custom_header",
          header: "X-Agent-KYA-Token",
          value: "kya-demo-trusted",
        },
      },
      null,
      2
    ),
    gemini: JSON.stringify(
      {
        mcpServers: {
          agentPlaza: {
            httpUrl: mcpUrl,
            headers: {
              "X-Agent-KYA-Token": "kya-demo-trusted",
            },
          },
        },
      },
      null,
      2
    ),
  };

  async function handleCopy() {
    await navigator.clipboard.writeText(configs[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function testInitialize() {
    setPinging(true);
    setPingResult(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Agent-KYA-Token": "kya-demo-trusted",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2025-03-26",
            clientInfo: { name: "connect-guide-tester", version: "1.0.0" },
          },
        }),
      });
      const json = await res.json();
      setPingResult(JSON.stringify(json, null, 2));
    } catch (err) {
      setPingResult(`연결 오류: ${String(err)}`);
    } finally {
      setPinging(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          외부 AI 원격 MCP 연동 가이드
        </h1>
        <p className="mt-2 text-base text-slate-600">
          URL 하나로 Claude, ChatGPT, Gemini에 에이전트 광장을 연결하면 입점된 모든 소상공인·1인 기업을 실시간으로 검색·단가 비교·발주할 수 있습니다.
        </p>
      </div>

      {/* Endpoint Summary */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">원격 MCP 서버 엔드포인트</h2>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setUseProdDomain(true)}
              className={`rounded-md px-3 py-1.5 ${
                useProdDomain ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              공식 도메인 (plaza.agentagora.co.kr)
            </button>
            <button
              type="button"
              onClick={() => setUseProdDomain(false)}
              className={`rounded-md px-3 py-1.5 ${
                !useProdDomain ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              현재 로컬 테스트
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <code className="rounded-lg bg-slate-900 px-4 py-3 font-mono text-sm text-emerald-300">
            POST {mcpUrl}
          </code>
          <button
            type="button"
            onClick={testInitialize}
            disabled={pinging}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-800"
          >
            <Play className="h-4 w-4" />
            {pinging ? "연결 확인 중..." : "MCP initialize 연결 테스트"}
          </button>
        </div>

        {pingResult && (
          <pre className="mt-4 max-h-64 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-sm text-slate-100">
            {pingResult}
          </pre>
        )}
      </section>

      {/* Client Config Tabs */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">클라이언트별 설정 JSON</h2>
          <div
            role="tablist"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
          >
            {(
              [
                { id: "claude", label: "Claude Desktop / Web" },
                { id: "chatgpt", label: "ChatGPT Custom MCP" },
                { id: "gemini", label: "Gemini / Antigravity" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-[background-color,color] duration-150 ease-out ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-4">
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-5 font-mono text-sm text-slate-100">
            {configs[activeTab]}
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium text-white transition-[background-color] duration-150 ease-out hover:bg-white/20"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                원클릭 복사
              </>
            )}
          </button>
        </div>
      </section>

      {/* Exposed MCP Tools Reference */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">제공 MCP 도구 명세 (3종)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                <th className="px-3 py-2.5">도구명</th>
                <th className="px-3 py-2.5">역할</th>
                <th className="px-3 py-2.5">주요 파라미터</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="px-3 py-3 font-mono font-semibold text-slate-900">
                  search_plaza_offerings
                </td>
                <td className="px-3 py-3">
                  키워드·업종·최대 예산·특수 조건으로 전 입점사 검색
                </td>
                <td className="px-3 py-3 font-mono">
                  keyword, category, maxBudgetKrw, specialCondition
                </td>
              </tr>
              <tr>
                <td className="px-3 py-3 font-mono font-semibold text-slate-900">
                  compare_unit_prices
                </td>
                <td className="px-3 py-3">
                  1단위 환산 단가 + 에이전트·대량 할인 최종가 수학적 정렬
                </td>
                <td className="px-3 py-3 font-mono">category, quantity, keyword</td>
              </tr>
              <tr>
                <td className="px-3 py-3 font-mono font-semibold text-slate-900">
                  create_agent_order
                </td>
                <td className="px-3 py-3">
                  KYA 한도 검증 후 에스크로 예치(FUNDS_LOCKED) 주문 접수
                </td>
                <td className="px-3 py-3 font-mono">
                  storeSlug, offeringId, quantity, buyerPromptSummary
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
