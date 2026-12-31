import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { StoreCustomSection, StoreTabLabels } from "@/lib/types";

const AnalyzeUrlSchema = z.object({
  url: z.string().trim().min(3, "참고 웹사이트 URL을 입력해 주세요.").max(500),
});

const NOISE_LABELS = new Set([
  "로그인",
  "회원가입",
  "로그아웃",
  "장바구니",
  "마이페이지",
  "검색",
  "전체메뉴",
  "메뉴열기",
  "닫기",
  "고객센터",
  "더보기",
  "바로가기",
  "이전",
  "다음",
  "en",
  "kr",
  "ko",
  "jp",
  "cn",
  "top",
  "skip",
  "skip to content",
  "menu",
  "login",
  "log in",
  "sign in",
  "sign up",
  "register",
  "cart",
  "bag",
  "search",
  "account",
  "my page",
  "close",
]);

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === "localhost" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "[::1]" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }

  // IPv4 private / link-local / loopback ranges
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  return false;
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    });
}

function cleanLabel(rawHtml: string): string {
  const withoutTags = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodeBasicEntities(withoutTags).replace(/\s+/g, " ").trim();
}

function isUsefulNavLabel(label: string): boolean {
  if (label.length < 2 || label.length > 16) return false;
  if (NOISE_LABELS.has(label.toLowerCase())) return false;
  // Exclude pure digits, punctuation, or symbols
  if (!/[a-zA-Z가-힣]/.test(label)) return false;
  if (/^https?:\/\//i.test(label)) return false;
  return true;
}

function extractNavItems(html: string): string[] {
  const scopedBlocks: string[] = [];
  const headerMatches = html.match(/<header[\s\S]*?<\/header>/gi) ?? [];
  const navMatches = html.match(/<nav[\s\S]*?<\/nav>/gi) ?? [];
  scopedBlocks.push(...headerMatches, ...navMatches);

  const source =
    scopedBlocks.length > 0 ? scopedBlocks.join("\n") : html.slice(0, 60000);

  const results: string[] = [];
  const seen = new Set<string>();
  const anchorRegex = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  let scanned = 0;
  const maxScan = scopedBlocks.length > 0 ? 120 : 40;

  while ((match = anchorRegex.exec(source)) !== null && scanned < maxScan) {
    scanned += 1;
    const text = cleanLabel(match[1]);
    if (!isUsefulNavLabel(text)) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(text);
    if (results.length >= 8) break;
  }

  return results;
}

function mapNavToBlueprint(
  navItems: string[],
  hostname: string
): {
  suggestedTabLabels: StoreTabLabels;
  suggestedCustomSections: StoreCustomSection[];
} {
  const used = new Set<string>();
  const pick = (regex: RegExp): string | null => {
    const found = navItems.find((item) => !used.has(item) && regex.test(item));
    if (found) used.add(found);
    return found ?? null;
  };

  const homeLabel = pick(/^(홈|home|소개|브랜드|brand|about|메인)$/i) ?? "홈";
  const offeringsLabel =
    pick(
      /(메뉴|제품|상품|프로덕트|진료|시술|서비스|요금|가격|플랜|커리큘럼|강좌|클래스|시공|견적|금융|대출|상담|product|menu|service|price|pricing|shop|store|plan)/i
    ) ?? "메뉴·상품";
  const photosLabel =
    pick(
      /(사진|갤러리|포트폴리오|사례|시공사례|스타일|시설|매장|리뷰|후기|gallery|photo|portfolio|case|review)/i
    ) ?? "사진";
  const infoLabel =
    pick(
      /(정보|오시는\s*길|위치|예약|문의|연락|안내|공지|고지|자주\s*묻는|faq|info|contact|location|about|notice)/i
    ) ?? "정보";

  const remaining = navItems.filter((item) => !used.has(item)).slice(0, 3);
  const now = Date.now();
  const suggestedCustomSections: StoreCustomSection[] = remaining.map(
    (label, idx) => ({
      id: `ref-${now}-${idx + 1}`,
      tabLabel: label.slice(0, 20),
      title: label.slice(0, 80),
      content: `${hostname}의 메뉴 구조에서 자동 추출된 '${label}' 카테고리입니다. 매장·기업에 맞는 실제 안내 내용과 사진을 입력해 주세요.`,
    })
  );

  return {
    suggestedTabLabels: {
      home: homeLabel.slice(0, 20),
      offerings: offeringsLabel.slice(0, 20),
      photos: photosLabel.slice(0, 20),
      info: infoLabel.slice(0, 20),
    },
    suggestedCustomSections,
  };
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "유효한 JSON 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = AnalyzeUrlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ||
          "참고 웹사이트 URL을 입력해 주세요.",
      },
      { status: 400 }
    );
  }

  const rawUrl = parsed.data.url.trim();
  const normalizedUrl = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `https://${rawUrl}`;

  let target: URL;
  try {
    target = new URL(normalizedUrl);
  } catch {
    return NextResponse.json(
      { ok: false, message: "올바른 웹사이트 URL 형식이 아닙니다." },
      { status: 400 }
    );
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return NextResponse.json(
      { ok: false, message: "http:// 또는 https:// 주소만 분석할 수 있습니다." },
      { status: 400 }
    );
  }

  if (isBlockedHostname(target.hostname)) {
    return NextResponse.json(
      { ok: false, message: "내부 또는 로컬 네트워크 주소는 분석할 수 없습니다." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(target.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AgentPlazaBlueprintBot/1.0; +https://plaza.agentagora.co.kr)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "해당 사이트에서 접근이 제한되었거나 메뉴를 읽을 수 없습니다. 아래 업종별 표준 블루프린트를 이용해 주세요.",
        },
        { status: 422 }
      );
    }

    const fullHtml = await response.text();
    const html = fullHtml.slice(0, 250000);
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const siteTitle = titleMatch ? cleanLabel(titleMatch[1]).slice(0, 80) : "";

    const extractedNavItems = extractNavItems(html);
    if (extractedNavItems.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "페이지 상단에서 메뉴 구조를 찾지 못했습니다(클라이언트 렌더링 사이트 등). 업종별 표준 블루프린트를 이용해 주세요.",
        },
        { status: 422 }
      );
    }

    const { suggestedTabLabels, suggestedCustomSections } = mapNavToBlueprint(
      extractedNavItems,
      target.hostname
    );

    return NextResponse.json({
      ok: true,
      hostname: target.hostname,
      siteTitle,
      extractedNavItems,
      suggestedTabLabels,
      suggestedCustomSections,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message:
          "해당 사이트에서 접근이 제한되었거나 메뉴를 읽을 수 없습니다. 아래 업종별 표준 블루프린트를 이용해 주세요.",
      },
      { status: 422 }
    );
  }
}
