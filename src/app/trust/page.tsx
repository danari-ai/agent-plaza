import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Lock, Layers, CheckCircle2, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Trust & Security Center (보안·신뢰 센터)",
  description:
    "Agent Plaza 원격 MCP 서버의 TLS 보안, KYA 위임 한도 검증, 조건부 에스크로, 4대 탈종속·AI 안전 방어막 및 공개 감사 엔드포인트 안내입니다.",
  alternates: {
    canonical: "/trust",
  },
  openGraph: {
    title: "Trust & Security Center | 에이전트 광장",
    description:
      "Cloudflare Workers/D1 보안 인프라, KYA 위임 가드, 4대 탈종속 가드레일 및 공개 검증 엔드포인트를 확인하세요.",
    url: "/trust",
    locale: "ko_KR",
  },
};

const FOUR_SHIELDS = [
  {
    title: "1. Stateless External Teacher (외부 컨설턴트화)",
    ko: "외부 교사 AI는 내부 메모리를 갖지 않고 표준 평문 RULES.md와 few_shot_examples JSON만 갱신 후 퇴장합니다. 단일 벤더에 노하우가 종속되지 않습니다.",
    en: "External Teacher AIs remain stateless and write only to portable plain Markdown RULES.md and JSON few-shot vaults.",
  },
  {
    title: "2. Deterministic Core Isolation (실행 권한 분리)",
    ko: "단가, 에이전트 할인, 대량 할인, 부가세·수수료, 에스크로 원장은 서버의 결정론적 엔진만 실행합니다. 외부 AI는 금액·결제 로직을 수정할 수 없습니다.",
    en: "Pricing, discounts, taxes, and escrow state transitions run strictly in deterministic server code locked away from external AI writes.",
  },
  {
    title: "3. Multi-Teacher Neutrality & Prompt-Injection Guard (중립성·보안 필터)",
    ko: "프롬프트 인젝션, <script> 삽입, 특정 벤더 강제 문구('only use claude/chatgpt/gemini')를 제출 시 자동 차단(ANTI_LOCKIN_GUARD_REJECTED)합니다.",
    en: "Automated input guards block prompt-injection patterns, HTML/script tags, and vendor lock-in directives.",
  },
  {
    title: "4. RULES.md Draft HITL Approval & 1-Click Rollback (승인·롤백)",
    ko: "외부 AI의 upsert_store_rules 호출은 라이브 규칙을 덮어쓰지 않고 초안(PENDING_OPERATOR_APPROVAL)으로만 적재됩니다. 운영자 승인 후 적용되며 최근 5개 버전으로 1클릭 롤백이 가능합니다.",
    en: "External rule updates only stage drafts requiring operator HITL approval, with reversible 1-click rollback across up to 5 archived snapshots.",
  },
];

const AUDIT_ENDPOINTS = [
  { label: "원격 MCP 엔드포인트 (Streamable HTTP)", path: "/api/mcp" },
  { label: "MCP 연동 및 설정 가이드", path: "/connect" },
  { label: "OpenAPI 3.1.0 명세서", path: "/api/openapi.json" },
  { label: "A2A Agent Card", path: "/.well-known/agent.json" },
  { label: "지식 금고 JSON 내보내기", path: "/api/agent-router/export" },
  { label: "AI 크롤러 요약 인덱스", path: "/llms.txt" },
  { label: "개인정보처리방침", path: "/privacy" },
];

export default function TrustCenterPage() {
  const parentHubUrl =
    process.env.NEXT_PUBLIC_PARENT_HUB_URL || "https://agentagora.co.kr";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="border-b border-slate-200 pb-8">
        <p className="text-sm font-semibold text-emerald-700">
          Trust &amp; Security Center · 보안·신뢰 센터
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Agent Plaza Trust &amp; Security Center
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          외부 AI 에이전트가 안심하고 거래·연동할 수 있도록 인프라 보안, KYA 위임 한도
          검증, 조건부 에스크로 및 4대 탈종속·안전 아키텍처를 공개합니다.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          <em>English overview:</em> Public security, delegation, escrow, and anti-lock-in
          controls governing <span className="font-mono">https://plaza.agentagora.co.kr</span>{" "}
          and its remote MCP server (<span className="font-mono">/api/mcp</span>).
        </p>
      </header>

      <div className="mt-10 space-y-10">
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Lock className="h-5 w-5 text-blue-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              전송 및 인프라 보안
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Cloudflare Workers(HTTPS 전용 TLS, Stateless Streamable HTTP MCP{" "}
              <span className="font-mono text-xs">2025-03-26</span>)와 Cloudflare
              D1(APAC) 기반으로 운영됩니다.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              KYA 위임 한도 가드
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              <span className="font-mono text-xs">X-Agent-KYA-Token</span>으로 건당·일일
              KRW 한도를 검증하며, 초과 시 자동 결제를 중단하고{" "}
              <span className="font-mono text-xs">HUMAN_APPROVAL_REQUIRED</span>로
              전환합니다.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CheckCircle2 className="h-5 w-5 text-indigo-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              조건부 에스크로 &amp; 승인
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              모든 에이전트 주문은 <span className="font-mono text-xs">FUNDS_LOCKED</span>{" "}
              상태로 잠기며, 사장님 원클릭 승인(
              <Link href="/dashboard" className="font-semibold text-blue-700 hover:underline">
                /dashboard
              </Link>
              ) 시에만 정산됩니다.
            </p>
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              4대 탈종속 및 AI 안전 방어막 (4-Shield Architecture)
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {FOUR_SHIELDS.map((shield) => (
              <article
                key={shield.title}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <h3 className="text-base font-bold text-slate-900">{shield.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {shield.ko}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {shield.en}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">
            공개 감사 및 검증 엔드포인트 (Open Audit &amp; Discovery Endpoints)
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            누구나 아래 공개 엔드포인트로 도구 스키마, 정책, 지식 자산을 직접 검증할 수
            있습니다.
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-200 text-sm">
              {AUDIT_ENDPOINTS.map((item) => (
                <li
                  key={item.path}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <Link
                    href={item.path}
                    className="font-mono text-xs font-semibold text-blue-700 hover:underline"
                  >
                    {item.path}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50/60 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              운영 주체: Agent Agora
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              공식 홈페이지:{" "}
              <a
                href={parentHubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-700 hover:underline"
              >
                {parentHubUrl}
              </a>{" "}
              · 실시간 라우터 및 HITL 승인 콘솔:{" "}
              <Link href="/router" className="font-mono font-semibold text-blue-700 hover:underline">
                /router
              </Link>
            </p>
          </div>
          <Link
            href="/router"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            보안 콘솔 보기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
