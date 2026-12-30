import fs from "node:fs";
import path from "node:path";
import {
  getDefaultCoverForCategory,
  type StoreCategory,
} from "@/lib/types";

const PIXABAY_CACHE_DIR = path.join(process.cwd(), "public", "images", "pixabay");

/**
 * Pixabay temporary URLs (/get/...) expire after 24 hours.
 * Cache them locally under public/images/pixabay/<id>.jpg so they NEVER expire or break.
 */
async function cachePixabayImageLocally(
  pixabayId: string | number,
  remoteUrl: string
): Promise<string> {
  // On Cloudflare Workers (read-only FS), return remote URL directly
  if (typeof globalThis !== "undefined" && "WebSocketPair" in globalThis) {
    return remoteUrl;
  }
  try {
    if (!fs.existsSync(PIXABAY_CACHE_DIR)) {
      fs.mkdirSync(PIXABAY_CACHE_DIR, { recursive: true });
    }
    const safeId = String(pixabayId).replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = `px-${safeId}.jpg`;
    const filePath = path.join(PIXABAY_CACHE_DIR, fileName);

    if (!fs.existsSync(filePath)) {
      const imgRes = await fetch(remoteUrl, {
        signal: AbortSignal.timeout(6000),
      });
      if (!imgRes.ok) return remoteUrl;
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length > 1000) {
        fs.writeFileSync(filePath, buf);
      } else {
        return remoteUrl;
      }
    }

    return `/images/pixabay/${fileName}`;
  } catch {
    return remoteUrl;
  }
}

const INDUSTRY_KEYWORD_RULES: Array<{ pattern: RegExp; query: string }> = [
  // Korean BBQ & Meat
  {
    pattern: /삼겹살|목살|갈비|고기|구이|바베큐|참나무|숯불|한우|스테이크/i,
    query: "grilled pork meat bbq",
  },
  // Korean Traditional / Dining
  {
    pattern: /한정식|백반|국밥|찌개|비빔밥|전골|연회|한식/i,
    query: "korean food dining table",
  },
  // Japanese / Sushi / Izakaya
  {
    pattern: /초밥|스시|오마카세|일식|라멘|돈까스|이자카야/i,
    query: "sushi japanese restaurant",
  },
  // Western / Pasta / Pizza
  {
    pattern: /파스타|피자|양식|브런치|와인바|레스토랑/i,
    query: "italian pasta restaurant",
  },
  // Chicken / Pub
  {
    pattern: /치킨|통닭|호프|맥주|포차/i,
    query: "fried chicken beer pub",
  },
  // Coffee / Roastery / Cafe
  {
    pattern: /원두|로스터|로스팅|커피|에스프레소|카페|라떼/i,
    query: "coffee roasting espresso beans",
  },
  // Bakery / Dessert
  {
    pattern: /베이커리|빵|케이크|디저트|마카롱|쿠키/i,
    query: "artisan bakery pastry bread",
  },
  // Tax / Accounting / Finance / Legal
  {
    pattern: /세무|세무사|회계|부가세|장부|경리|재무|금융|세금/i,
    query: "accounting finance calculator desk",
  },
  {
    pattern: /변호사|법률|노무|특허|컨설팅|행정사/i,
    query: "business consulting office meeting",
  },
  // Video / Shorts / Creator SaaS
  {
    pattern: /쇼츠|릴스|영상|비디오|편집|유튜브|크리에이터/i,
    query: "video editing studio monitor",
  },
  // Beauty / Hair / Nail
  {
    pattern: /미용실|헤어|네일|속눈썹|피부관리|에스테틱/i,
    query: "hair salon beauty studio",
  },
  // Fitness / Pilates / Yoga
  {
    pattern: /필라테스|요가|헬스|피트니스|PT|운동/i,
    query: "pilates yoga fitness studio",
  },
  // Flower / Craft / Workshop
  {
    pattern: /꽃집|플라워|공방|도자기|캔들|가죽|목공/i,
    query: "flower shop craft workshop",
  },
  // Interior / Cleaning / Home Service
  {
    pattern: /인테리어|리모델링|청소|가구|조명/i,
    query: "modern home interior design",
  },
  // Medical / Dental / Pharmacy
  {
    pattern: /병원|치과|한의원|의원|약국|클리닉|동물병원/i,
    query: "modern medical dental clinic",
  },
  // Education / Academy / Tutoring
  {
    pattern: /학원|과외|영어|수학|코딩|교육|강의|클래스/i,
    query: "modern classroom study desk",
  },
  // Hotel / Pension / Stay
  {
    pattern: /호텔|펜션|숙박|스테이|게스트하우스|풀빌라/i,
    query: "boutique hotel interior room",
  },
  // Software / AI / SaaS generic
  {
    pattern: /saas|소프트웨어|자동화|인공지능|ai|개발|앱|솔루션/i,
    query: "software developer laptop workspace",
  },
];

export function resolveIndustryPixabayQuery(
  rawText: string,
  category: StoreCategory
): string {
  for (const rule of INDUSTRY_KEYWORD_RULES) {
    if (rule.pattern.test(rawText)) {
      return rule.query;
    }
  }
  if (category === "saas") return "software laptop tech office";
  if (category === "local_dining") return "cozy restaurant food table";
  return "coffee craft wholesale studio";
}

export interface PixabayCoverResult {
  source: "pixabay" | "preset";
  queryUsed: string;
  imageUrl: string;
  attribution: string;
  candidates: Array<{ id: string; url: string; tags: string }>;
}

export async function fetchPixabayCover(
  rawText: string,
  category: StoreCategory
): Promise<PixabayCoverResult> {
  const searchQuery = resolveIndustryPixabayQuery(rawText, category);
  const apiKey = process.env.PIXABAY_API_KEY?.trim();

  if (apiKey) {
    try {
      const url = new URL("https://pixabay.com/api/");
      url.searchParams.set("key", apiKey);
      url.searchParams.set("q", searchQuery);
      url.searchParams.set("image_type", "photo");
      url.searchParams.set("orientation", "horizontal");
      url.searchParams.set("safesearch", "true");
      url.searchParams.set("per_page", "6");

      const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = (await res.json()) as {
          hits?: Array<{
            id: number;
            webformatURL: string;
            largeImageURL: string;
            tags: string;
            user: string;
          }>;
        };

        if (data.hits && data.hits.length > 0) {
          const topHits = data.hits.slice(0, 4);
          const cachedCandidates = await Promise.all(
            topHits.map(async (h) => {
              const remote = h.webformatURL || h.largeImageURL;
              const localUrl = await cachePixabayImageLocally(h.id, remote);
              return {
                id: String(h.id),
                url: localUrl,
                tags: h.tags,
              };
            })
          );
          const best = topHits[0];
          return {
            source: "pixabay",
            queryUsed: searchQuery,
            imageUrl: cachedCandidates[0].url,
            attribution: `Pixabay · ${best.user}`,
            candidates: cachedCandidates,
          };
        }
      }
    } catch {
      // Fall through cleanly to built-in presets
    }
  }

  const presetUrl = getDefaultCoverForCategory(category);
  return {
    source: "preset",
    queryUsed: searchQuery,
    imageUrl: presetUrl,
    attribution:
      "에이전트 광장 내장 고화질 업종 프리셋 (PIXABAY_API_KEY 설정 시 실시간 Pixabay 검색 자동 활성화)",
    candidates: [
      { id: "preset-saas", url: "/images/stores/spotreels-saas.svg", tags: "SaaS · 다크 테크" },
      { id: "preset-dining", url: "/images/stores/seongsu-banquet.svg", tags: "로컬 식당 · 에디토리얼" },
      { id: "preset-roastery", url: "/images/stores/seongsu-roastery.svg", tags: "도매 · 공방 스튜디오" },
    ],
  };
}
