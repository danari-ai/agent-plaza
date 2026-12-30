import { z } from "zod";
import type { StoreCategory } from "../types";

export const HeroLayoutSchema = z.enum([
  "split-showcase",
  "full-bleed-poster",
  "bento-grid",
  "editorial-colorblock",
]);
export type HeroLayout = z.infer<typeof HeroLayoutSchema>;

export const FontMoodSchema = z.enum([
  "modern-sans",
  "editorial-serif",
  "bold-poster",
]);
export type FontMood = z.infer<typeof FontMoodSchema>;

export const SurfaceStyleSchema = z.enum([
  "sharp-editorial",
  "soft-modern",
  "contrast-block",
]);
export type SurfaceStyle = z.infer<typeof SurfaceStyleSchema>;

export const PaletteIdSchema = z.enum([
  "indigo-tech",
  "forest-gold",
  "espresso-terracotta",
  "sunset-coral",
  "monochrome-ink",
  "cobalt-trust",
]);
export type PaletteId = z.infer<typeof PaletteIdSchema>;

export const BrandDnaSchema = z.object({
  heroLayout: HeroLayoutSchema,
  fontMood: FontMoodSchema,
  surfaceStyle: SurfaceStyleSchema,
  paletteId: PaletteIdSchema,
  slogan: z.string().min(1),
  brandStory: z.string().min(1),
});

export type BrandDna = z.infer<typeof BrandDnaSchema>;

export const HERO_LAYOUT_LABELS: Record<HeroLayout, string> = {
  "split-showcase": "좌우 쇼케이스",
  "full-bleed-poster": "풀-블리드 매거진",
  "bento-grid": "모던 벤토 그리드",
  "editorial-colorblock": "컬러블록 포스터",
};

export const FONT_MOOD_LABELS: Record<FontMood, string> = {
  "modern-sans": "모던 산세리프",
  "editorial-serif": "고급 명조(세리프)",
  "bold-poster": "볼드 포스터",
};

export const SURFACE_STYLE_LABELS: Record<SurfaceStyle, string> = {
  "sharp-editorial": "직각 에디토리얼",
  "soft-modern": "소프트 라운드",
  "contrast-block": "고대비 컬러블록",
};

export interface PaletteTokens {
  id: PaletteId;
  label: string;
  isDarkPage: boolean;
  pageBg: string;
  pageText: string;
  mutedText: string;
  cardBg: string;
  cardBorder: string;
  subtleBg: string;
  heroBg: string;
  heroText: string;
  heroMuted: string;
  accent: string;
  accentSoft: string;
  tabVariant: "dark" | "warm" | "light";
}

export const PALETTES: Record<PaletteId, PaletteTokens> = {
  "indigo-tech": {
    id: "indigo-tech",
    label: "딥 인디고 테크",
    isDarkPage: true,
    pageBg: "#070B18",
    pageText: "#F8FAFC",
    mutedText: "#94A3B8",
    cardBg: "#0F172A",
    cardBorder: "#1E293B",
    subtleBg: "#131C33",
    heroBg: "linear-gradient(135deg, #070B18 0%, #172554 55%, #0F172A 100%)",
    heroText: "#FFFFFF",
    heroMuted: "#CBD5E1",
    accent: "#6366F1",
    accentSoft: "#312E81",
    tabVariant: "dark",
  },
  "forest-gold": {
    id: "forest-gold",
    label: "포레스트 · 웜 골드",
    isDarkPage: false,
    pageBg: "#FAF7F2",
    pageText: "#1C1917",
    mutedText: "#57534E",
    cardBg: "#FFFFFF",
    cardBorder: "#E7E5E4",
    subtleBg: "#F5F0E6",
    heroBg: "linear-gradient(135deg, #102419 0%, #1D3C2B 60%, #132A1E 100%)",
    heroText: "#FFFFFF",
    heroMuted: "#E7E5E4",
    accent: "#166534",
    accentSoft: "#DCFCE7",
    tabVariant: "warm",
  },
  "espresso-terracotta": {
    id: "espresso-terracotta",
    label: "에스프레소 · 테라코타",
    isDarkPage: false,
    pageBg: "#FCF8F4",
    pageText: "#231710",
    mutedText: "#6B5344",
    cardBg: "#FFFFFF",
    cardBorder: "#EADFD5",
    subtleBg: "#F6ECE3",
    heroBg: "linear-gradient(135deg, #2B1810 0%, #5C2E18 58%, #3B2014 100%)",
    heroText: "#FFFBF7",
    heroMuted: "#E7D5C7",
    accent: "#B45309",
    accentSoft: "#FEF3C7",
    tabVariant: "warm",
  },
  "sunset-coral": {
    id: "sunset-coral",
    label: "선셋 코랄 · 로열",
    isDarkPage: false,
    pageBg: "#FFF9F8",
    pageText: "#18181B",
    mutedText: "#52525B",
    cardBg: "#FFFFFF",
    cardBorder: "#F3E1DD",
    subtleBg: "#FFF1EE",
    heroBg: "linear-gradient(135deg, #9F1239 0%, #E11D48 52%, #EA580C 100%)",
    heroText: "#FFFFFF",
    heroMuted: "#FFE4E6",
    accent: "#E11D48",
    accentSoft: "#FFE4E6",
    tabVariant: "light",
  },
  "monochrome-ink": {
    id: "monochrome-ink",
    label: "모노크롬 갤러리",
    isDarkPage: false,
    pageBg: "#FFFFFF",
    pageText: "#09090B",
    mutedText: "#52525B",
    cardBg: "#FFFFFF",
    cardBorder: "#E4E4E7",
    subtleBg: "#F4F4F5",
    heroBg: "linear-gradient(135deg, #09090B 0%, #27272A 100%)",
    heroText: "#FFFFFF",
    heroMuted: "#D4D4D8",
    accent: "#18181B",
    accentSoft: "#F4F4F5",
    tabVariant: "light",
  },
  "cobalt-trust": {
    id: "cobalt-trust",
    label: "코발트 블루 스펙",
    isDarkPage: false,
    pageBg: "#F8FAFC",
    pageText: "#0F172A",
    mutedText: "#475569",
    cardBg: "#FFFFFF",
    cardBorder: "#E2E8F0",
    subtleBg: "#EFF6FF",
    heroBg: "linear-gradient(135deg, #0F172A 0%, #1E3A8A 58%, #1D4ED8 100%)",
    heroText: "#FFFFFF",
    heroMuted: "#DBEAFE",
    accent: "#1D4ED8",
    accentSoft: "#DBEAFE",
    tabVariant: "light",
  },
};

const ALL_HERO_LAYOUTS: HeroLayout[] = [
  "split-showcase",
  "full-bleed-poster",
  "bento-grid",
  "editorial-colorblock",
];
const ALL_FONT_MOODS: FontMood[] = [
  "modern-sans",
  "editorial-serif",
  "bold-poster",
];
const ALL_SURFACE_STYLES: SurfaceStyle[] = [
  "sharp-editorial",
  "soft-modern",
  "contrast-block",
];
const ALL_PALETTE_IDS: PaletteId[] = [
  "indigo-tech",
  "forest-gold",
  "espresso-terracotta",
  "sunset-coral",
  "monochrome-ink",
  "cobalt-trust",
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildDefaultBrandDna(params: {
  slug: string;
  name: string;
  category: StoreCategory;
  summary: string;
}): BrandDna {
  // Hand-curated signature combinations for our 3 seeded flagship stores
  if (params.slug === "spotreels-shorts") {
    return {
      heroLayout: "bento-grid",
      fontMood: "modern-sans",
      surfaceStyle: "soft-modern",
      paletteId: "indigo-tech",
      slogan: "상세페이지 URL 하나로 60초 만에 끝내는 쇼핑 쇼츠 자동화",
      brandStory:
        "스팟릴즈는 촬영·편집 인력이 없는 1인 셀러와 소상공인을 위해 태어난 초고속 쇼츠 제작 엔진입니다. AI 에이전트 경유 시 10% 상시 할인으로 1편당 450원에 즉시 제작할 수 있습니다.",
    };
  }
  if (params.slug === "seongsu-banquet") {
    return {
      heroLayout: "full-bleed-poster",
      fontMood: "editorial-serif",
      surfaceStyle: "sharp-editorial",
      paletteId: "forest-gold",
      slogan: "성수동의 고요한 프라이빗 룸, 제철 정찬과 콜키지 프리의 여유",
      brandStory:
        "성수연회한정식은 최대 16인이 오롯이 머물 수 있는 3개의 단독 룸에서 정성스러운 8첩 솥밥 정찬을 선보입니다. 소중한 모임과 비즈니스 회식을 위해 콜키지 프리와 에이전트 예약 음료 혜택을 제공합니다.",
    };
  }
  if (params.slug === "seongsu-roastery") {
    return {
      heroLayout: "editorial-colorblock",
      fontMood: "bold-poster",
      surfaceStyle: "contrast-block",
      paletteId: "espresso-terracotta",
      slogan: "오후 2시 전 주문 당일 배전, 100g당 2,024원 스페셜티 직거래",
      brandStory:
        "성수로스터리 원두공방은 중간 유통 마진 없이 1인 로스터가 매일 직접 배전해 당일 출고합니다. 투명한 100g 환산 단가와 5kg 이상 8% 자동 대량 할인으로 카페·오피스 원가 부담을 낮춥니다.",
    };
  }

  // Deterministic unique Brand DNA for any newly created store based on its name/slug!
  const h = hashString(`${params.slug}:${params.name}`);
  const categoryPalettes: Record<StoreCategory, PaletteId[]> = {
    saas: ["indigo-tech", "cobalt-trust", "monochrome-ink"],
    local_dining: ["forest-gold", "sunset-coral", "espresso-terracotta"],
    wholesale: ["cobalt-trust", "espresso-terracotta", "monochrome-ink"],
  };
  const palettes = categoryPalettes[params.category];
  const heroLayout = ALL_HERO_LAYOUTS[h % ALL_HERO_LAYOUTS.length];
  const fontMood = ALL_FONT_MOODS[(h >> 2) % ALL_FONT_MOODS.length];
  const surfaceStyle = ALL_SURFACE_STYLES[(h >> 4) % ALL_SURFACE_STYLES.length];
  const paletteId = palettes[(h >> 6) % palettes.length];

  return {
    heroLayout,
    fontMood,
    surfaceStyle,
    paletteId,
    slogan: params.summary.length > 52 ? `${params.name} 공식 직거래 스토어` : params.summary,
    brandStory: `${params.name}은(는) 투명한 1단위 환산 단가와 에스크로 안전 정산을 통해 고객과 AI 에이전트 모두가 신뢰하고 바로 주문할 수 있는 공식 홈페이지를 운영합니다.`,
  };
}

export function remixBrandDna(current: BrandDna, stepOffset = 1): BrandDna {
  const nextHero =
    ALL_HERO_LAYOUTS[
      (ALL_HERO_LAYOUTS.indexOf(current.heroLayout) + stepOffset) %
        ALL_HERO_LAYOUTS.length
    ];
  const nextPalette =
    ALL_PALETTE_IDS[
      (ALL_PALETTE_IDS.indexOf(current.paletteId) + stepOffset) %
        ALL_PALETTE_IDS.length
    ];
  const nextFont =
    ALL_FONT_MOODS[
      (ALL_FONT_MOODS.indexOf(current.fontMood) + stepOffset) %
        ALL_FONT_MOODS.length
    ];
  const nextSurface =
    ALL_SURFACE_STYLES[
      (ALL_SURFACE_STYLES.indexOf(current.surfaceStyle) + stepOffset) %
        ALL_SURFACE_STYLES.length
    ];

  return {
    ...current,
    heroLayout: nextHero,
    paletteId: nextPalette,
    fontMood: nextFont,
    surfaceStyle: nextSurface,
  };
}
