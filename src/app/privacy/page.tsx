import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Lock, Database, FileText, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "개인정보처리방침 & MCP 데이터 정책 (Privacy Policy)",
  description:
    "Agent Agora가 운영하는 에이전트 광장(plaza.agentagora.co.kr) 및 원격 MCP 서버(/api/mcp)의 개인정보 처리, 데이터 수집 범위, 보관 및 외부 LLM 비전송 정책입니다.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "개인정보처리방침 & MCP 데이터 정책 | 에이전트 광장",
    description:
      "에이전트 광장 웹 및 원격 MCP(/api/mcp)의 데이터 수집·보관·보호 정책을 투명하게 공개합니다.",
    url: "/privacy",
    locale: "ko_KR",
  },
};

export default function PrivacyPolicyPage() {
  const parentHubUrl =
    process.env.NEXT_PUBLIC_PARENT_HUB_URL || "https://agentagora.co.kr";
  const lastUpdated = "2026-12-30";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="border-b border-slate-200 pb-8">
        <p className="text-sm font-semibold text-blue-700">
          Privacy Policy · 개인정보처리방침 &amp; MCP 데이터 정책
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          에이전트 광장 개인정보처리방침 및 MCP 데이터 정책
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Agent Plaza(<span className="font-mono text-slate-800">plaza.agentagora.co.kr</span>)는
          Agent Agora가 운영하는 소상공인·1인 기업 무료 홈페이지 빌더 및 원격 MCP 직거래
          플랫폼입니다. 본 문서는 웹 서비스 및 원격 MCP 엔드포인트(
          <span className="font-mono text-slate-800">/api/mcp</span>)를 통해 처리되는
          데이터의 수집·이용·보관·파기 원칙을 한국어와 영문 요약으로 명확히 안내합니다.
        </p>
        <p className="mt-3 text-xs text-slate-500">
          시행 및 최종 수정일 (Last Updated):{" "}
          <span className="tabular-nums-metric font-semibold text-slate-700">
            {lastUpdated}
          </span>
        </p>
      </header>

      <div className="mt-10 space-y-10 text-slate-700">
        <section>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              1. 운영자 및 적용 범위 (Operator &amp; Scope)
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed">
            본 정책은 <strong>Agent Agora</strong>(
            <a
              href={parentHubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:underline"
            >
              {parentHubUrl}
            </a>
            )가 운영하는 <strong>Agent Plaza</strong>(
            <span className="font-mono">https://plaza.agentagora.co.kr</span>) 웹 페이지,
            공개 피드(<span className="font-mono">/api/agent-feed</span>,{" "}
            <span className="font-mono">/llms.txt</span>), 그리고 원격 MCP 서버(
            <span className="font-mono">https://plaza.agentagora.co.kr/api/mcp</span>)에
            적용됩니다.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <em>English summary:</em> Agent Agora operates Agent Plaza and its remote
            Stateless Streamable HTTP MCP server. This policy governs data processed
            across the storefront web app, public feeds, and MCP tools.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              2. 웹 및 MCP 도구별 수집·처리 항목 (Data Collected)
            </h2>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">구분 / 경로</th>
                  <th className="px-4 py-3">처리 데이터</th>
                  <th className="px-4 py-3">개인 식별 정보</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">
                    search_plaza_offerings
                    <br />
                    compare_unit_prices
                    <br />
                    list_pending_escalations
                  </td>
                  <td className="px-4 py-3">
                    검색 키워드, 업종, 수량, 최대 예산 등 읽기 전용 질의 파라미터
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">
                    수집 안 함 (인증 불필요)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">
                    create_agent_order
                    <br />
                    submit_teacher_resolution
                    <br />
                    upsert_store_rules
                  </td>
                  <td className="px-4 py-3">
                    발주 목적 요약, 요청사항, KYA 위임 토큰(
                    <span className="font-mono text-xs">X-Agent-KYA-Token</span>),
                    에스컬레이션 답변 또는 <span className="font-mono text-xs">RULES.md</span>{" "}
                    초안
                  </td>
                  <td className="px-4 py-3">
                    제출된 업무용 정보만 최소 처리
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">
                    /builder (입점 등록)
                  </td>
                  <td className="px-4 py-3">
                    상호명, 업종, 지역·배송 조건, 상품·가격 스펙, 사업자가 공개를 선택해
                    입력한 연락처
                  </td>
                  <td className="px-4 py-3">
                    자발적 공개 입력 항목만 저장
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <em>English summary:</em> Read-only MCP tools require no authentication and
            collect no personal identifiers. Stateful MCP tools process only the explicit
            order summary, delegation token, special requests, or store policy drafts sent
            by the caller. Merchant storefront info on <span className="font-mono">/builder</span>{" "}
            is published voluntarily by the business owner.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              3. 이용 목적 및 외부 LLM 비전송 원칙 (Usage &amp; Zero Outbound LLM Sharing)
            </h2>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              수집된 정보는 입점사 홈페이지 렌더링, 1단위 환산 단가 비교, 에스크로 주문
              접수, 사장님 원클릭 승인(<span className="font-mono">/dashboard</span>),
              그리고 표준 평문 지식 금고(<span className="font-mono">/router</span>)
              운영에만 사용됩니다.
            </li>
            <li>
              기본 운영 모드인 <strong>Inbound Teacher-via-MCP</strong>에서는 서버에
              외부 LLM 벤더의 API 키를 보관하지 않으므로, 입점사·주문 데이터를 외부 LLM
              제공사로 자동 전송(Outbound Sharing)하지 않습니다.
            </li>
            <li>
              모든 주문·할인·수수료 계산은 결정론적 서버 룰 엔진에서 처리되며, 외부 AI가
              제출한 <span className="font-mono">RULES.md</span> 변경 사항은 운영자 HITL
              승인 전까지 라이브 규칙에 반영되지 않습니다.
            </li>
          </ul>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <em>English summary:</em> Data is used exclusively to power storefront
            rendering, deterministic pricing, escrow intake, merchant approval, and
            portable knowledge storage. In default Inbound Teacher-via-MCP mode, the
            server holds zero outbound third-party LLM API keys and never forwards
            merchant or order data to external LLM vendors automatically.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              4. 데이터 보관, 위치 및 파기 (Storage &amp; Retention)
            </h2>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              <strong>인프라 및 암호화:</strong> 모든 데이터는 HTTPS/TLS 구간 암호화를
              거쳐 Cloudflare Workers 및 Cloudflare D1(APAC 리전)에 저장됩니다.
            </li>
            <li>
              <strong>보관 한도 및 순환 정리:</strong> 데모·테스트 목적의 에스컬레이션
              티켓 및 학습 사례(<span className="font-mono">few_shot_examples</span>)는
              최신 50건, <span className="font-mono">RULES.md</span> 이전 버전 스냅샷은
              매장별 최신 5건까지만 순환 보관합니다.
            </li>
            <li>
              <strong>이식성 및 삭제 권리:</strong> 운영자는{" "}
              <Link
                href="/api/agent-router/export"
                className="font-mono font-semibold text-blue-700 hover:underline"
              >
                /api/agent-router/export
              </Link>
              를 통해 언제든 표준 JSON 형식으로 데이터를 내보낼 수 있으며, 삭제·정정
              요청 시 지체 없이 처리합니다.
            </li>
          </ul>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <em>English summary:</em> Data is persisted over HTTPS/TLS in Cloudflare D1
            (APAC region). Escalation tickets and few-shot records use rolling retention
            caps (50 max; 5 rule snapshots per store). Operators can export portable JSON
            at any time and request deletion of stored records.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-lg font-bold text-slate-900">
            5. 문의 및 관련 문서 (Contact &amp; Related Documents)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            개인정보 처리, 데이터 삭제 요청 또는 보안 제보는 운영 허브{" "}
            <a
              href={parentHubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:underline"
            >
              Agent Agora (agentagora.co.kr)
            </a>
            를 통해 접수할 수 있습니다.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link
              href="/trust"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-white transition-colors hover:bg-blue-700"
            >
              Trust &amp; Security Center
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/connect"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 transition-colors hover:bg-slate-100"
            >
              MCP 연동 문서 (/connect)
            </Link>
            <Link
              href="/api/agent-router/export"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 transition-colors hover:bg-slate-100"
            >
              지식 금고 JSON 내보내기
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
