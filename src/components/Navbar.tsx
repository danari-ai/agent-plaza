"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { href: "/plaza", label: "통합 광장" },
  { href: "/builder", label: "무료 빌더" },
  { href: "/connect", label: "MCP 연동" },
  { href: "/router", label: "모델 라우터" },
  { href: "/simulator", label: "AI 시뮬레이터" },
  { href: "/dashboard", label: "사장님 승인" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 transition-[opacity] duration-150 ease-out hover:opacity-85"
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-1 overflow-x-auto sm:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-[background-color,color] duration-150 ease-out ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <a
            href={
              process.env.NEXT_PUBLIC_PARENT_HUB_URL ||
              "https://agentagora.co.kr"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 shrink-0 rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-blue-700 transition-[background-color,border-color] duration-150 ease-out hover:border-blue-300 hover:bg-blue-50"
          >
            Agent Agora ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
