import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const parentHubUrl =
    process.env.NEXT_PUBLIC_PARENT_HUB_URL || "https://agentagora.co.kr";

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <BrandLogo compact />
          <p className="mt-2 text-sm text-slate-600">
            <a
              href={parentHubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:underline"
            >
              Agent Agora (agentagora.co.kr)
            </a>{" "}
            생태계 · 소상공인 무료 홈페이지 자동 생성 및 원격 MCP 직거래 플랫폼
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          <a
            href={parentHubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Agent Agora ↗
          </a>
          <Link href="/llms.txt" className="hover:text-slate-900">
            llms.txt
          </Link>
          <Link href="/llms-full.txt" className="hover:text-slate-900">
            llms-full.txt
          </Link>
          <Link href="/.well-known/agent.json" className="hover:text-slate-900">
            agent.json
          </Link>
          <Link href="/api/openapi.json" className="hover:text-slate-900">
            OpenAPI 3.1
          </Link>
          <Link href="/api/agent-feed" className="hover:text-slate-900">
            JSON 피드
          </Link>
          <Link href="/api/mcp" className="hover:text-slate-900">
            원격 MCP
          </Link>
          <Link href="/sitemap.xml" className="hover:text-slate-900">
            사이트맵
          </Link>
          <Link href="/rss.xml" className="hover:text-slate-900">
            RSS 2.0
          </Link>
          <Link href="/trust" className="hover:text-slate-900">
            Trust Center
          </Link>
          <Link href="/privacy" className="hover:text-slate-900">
            개인정보처리방침
          </Link>
        </div>
      </div>
    </footer>
  );
}
