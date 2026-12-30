import { z } from "zod";
import { BrandDnaSchema } from "./design/brand-dna";

export const StoreCategorySchema = z.enum([
  "saas",
  "local_dining",
  "wholesale",
]);

export type StoreCategory = z.infer<typeof StoreCategorySchema>;

export const ThemeTemplateSchema = z.enum([
  "saas-dark-tech",
  "local-warm-editorial",
  "b2b-trust-spec",
]);

export type ThemeTemplate = z.infer<typeof ThemeTemplateSchema>;

export const TEMPLATE_META: Record<
  ThemeTemplate,
  {
    name: string;
    subtitle: string;
    recommendedCategory: StoreCategory;
    defaultAccent: string;
    defaultCover: string;
    swatchClasses: string;
  }
> = {
  "saas-dark-tech": {
    name: "다크 모던 테크",
    subtitle: "1인 SaaS·디지털툴 추천 · 라이브 데모 카드 + 크레딧 요금표",
    recommendedCategory: "saas",
    defaultAccent: "#4F46E5",
    defaultCover: "/images/stores/spotreels-saas.svg",
    swatchClasses: "bg-slate-950 text-indigo-300 border-indigo-500/40",
  },
  "local-warm-editorial": {
    name: "따뜻한 에디토리얼",
    subtitle: "로컬 매장·식당·공방 추천 · 공간/메뉴 스펙 + 오시는 길·예약",
    recommendedCategory: "local_dining",
    defaultAccent: "#166534",
    defaultCover: "/images/stores/seongsu-banquet.svg",
    swatchClasses: "bg-[#1c2b22] text-amber-200 border-emerald-700/40",
  },
  "b2b-trust-spec": {
    name: "블루·화이트 B2B 스펙",
    subtitle: "도매·커머스 추천 · 1단위 환산 단가표 + 대량 할인 구간표",
    recommendedCategory: "wholesale",
    defaultAccent: "#1D4ED8",
    defaultCover: "/images/stores/seongsu-roastery.svg",
    swatchClasses: "bg-blue-950 text-sky-200 border-blue-500/40",
  },
};

export function getDefaultTemplateForCategory(
  category: StoreCategory
): ThemeTemplate {
  if (category === "saas") return "saas-dark-tech";
  if (category === "local_dining") return "local-warm-editorial";
  return "b2b-trust-spec";
}

export function getDefaultCoverForCategory(category: StoreCategory): string {
  const tpl = getDefaultTemplateForCategory(category);
  return TEMPLATE_META[tpl].defaultCover;
}

export function getDefaultAccentForCategory(category: StoreCategory): string {
  const tpl = getDefaultTemplateForCategory(category);
  return TEMPLATE_META[tpl].defaultAccent;
}

export const CATEGORY_META: Record<
  StoreCategory,
  {
    label: string;
    shortLabel: string;
    schemaType: "SoftwareApplication" | "LocalBusiness";
    defaultUnitLabel: string;
    defaultNormalizedUnit: string;
    accountCategory: string;
  }
> = {
  saas: {
    label: "1인 소프트웨어·디지털툴",
    shortLabel: "1인 SaaS",
    schemaType: "SoftwareApplication",
    defaultUnitLabel: "1편",
    defaultNormalizedUnit: "1편당",
    accountCategory: "소프트웨어구독료(연구개발비)",
  },
  local_dining: {
    label: "로컬 매장·예약",
    shortLabel: "로컬 매장",
    schemaType: "LocalBusiness",
    defaultUnitLabel: "1인 코스",
    defaultNormalizedUnit: "1인당",
    accountCategory: "복리후생비(회의·접대비)",
  },
  wholesale: {
    label: "B2B·커머스 상품",
    shortLabel: "소규모 도매",
    schemaType: "LocalBusiness",
    defaultUnitLabel: "1kg",
    defaultNormalizedUnit: "100g당",
    accountCategory: "원재료비(소모품비)",
  },
};

export const BulkRuleSchema = z.object({
  minQty: z.number().int().min(2),
  discountRate: z.number().min(0).max(50),
  description: z.string(),
});

export type BulkRule = z.infer<typeof BulkRuleSchema>;

export const OfferingSchema = z.object({
  id: z.string(),
  storeId: z.string(),
  name: z.string().min(1),
  description: z.string().min(1),
  priceKrw: z.number().int().positive(),
  unitLabel: z.string().min(1),
  normalizedUnitLabel: z.string().min(1),
  normalizedUnitCount: z.number().positive(),
  agentDiscountRate: z.number().min(0).max(50).default(0),
  bulkRule: BulkRuleSchema.nullable().default(null),
  leadTime: z.string().min(1),
  stockStatus: z.enum(["IN_STOCK", "AVAILABLE_FOR_BOOKING"]).default("IN_STOCK"),
  agentBonusPerk: z.string().default(""),
});

export type Offering = z.infer<typeof OfferingSchema>;

export const StoreSchema = z.object({
  id: z.string(),
  slug: z.string().min(2),
  name: z.string().min(1),
  category: StoreCategorySchema,
  themeTemplate: ThemeTemplateSchema.optional(),
  coverImageUrl: z.string().optional(),
  coverImageSource: z.enum(["upload", "pixabay", "preset"]).optional(),
  galleryImages: z.array(z.string()).optional(),
  accentColor: z.string().optional(),
  brandDna: BrandDnaSchema.optional(),
  regionOrDelivery: z.string().min(1),
  summary: z.string().min(1),
  contactPhone: z.string().min(1),
  contactEmail: z.string().email().optional().or(z.literal("")),
  specialPerks: z.array(z.string()).default([]),
  trustScore: z.number().min(0).max(100).default(95),
  createdAt: z.string(),
  updatedAt: z.string(),
  offerings: z.array(OfferingSchema).min(1),
});

export type Store = z.infer<typeof StoreSchema>;

export const TaxReceiptSchema = z.object({
  receiptId: z.string(),
  issuedAt: z.string(),
  transactionRef: z.string(),
  paymentMethod: z.enum(["FIAT_TOKEN", "USDC_X402"]),
  accountCategory: z.string(),
  departmentTag: z.string(),
  buyerPromptSummary: z.string(),
  subtotalKrw: z.number().int(),
  discountTotalKrw: z.number().int(),
  finalAmountKrw: z.number().int(),
  supplyValueKrw: z.number().int(),
  vatKrw: z.number().int(),
  platformFeeKrw: z.number().int(),
  agentRebateKrw: z.number().int(),
  merchantPayoutKrw: z.number().int(),
});

export type TaxReceipt = z.infer<typeof TaxReceiptSchema>;

export const AgentOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  storeId: z.string(),
  storeSlug: z.string(),
  storeName: z.string(),
  storeCategory: StoreCategorySchema,
  offeringId: z.string(),
  offeringName: z.string(),
  quantity: z.number().int().positive(),
  unitPriceKrw: z.number().int().positive(),
  subtotalKrw: z.number().int().nonnegative(),
  agentDiscountKrw: z.number().int().nonnegative(),
  bulkDiscountKrw: z.number().int().nonnegative(),
  finalAmountKrw: z.number().int().nonnegative(),
  escrowStatus: z.enum([
    "FUNDS_LOCKED",
    "SETTLED",
    "REFUNDED",
    "HUMAN_APPROVAL_REQUIRED",
  ]),
  merchantStatus: z.enum(["PENDING_APPROVAL", "ACCEPTED", "REJECTED"]),
  paymentMethod: z.enum(["FIAT_TOKEN", "USDC_X402"]).default("FIAT_TOKEN"),
  agentId: z.string(),
  agentName: z.string(),
  buyerPromptSummary: z.string(),
  specialRequest: z.string().default(""),
  taxReceipt: TaxReceiptSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AgentOrder = z.infer<typeof AgentOrderSchema>;

export const KyaAgentProfileSchema = z.object({
  token: z.string(),
  agentId: z.string(),
  name: z.string(),
  departmentTag: z.string(),
  trustScore: z.number().min(0).max(100),
  maxPerTxKrw: z.number().int().positive(),
  dailyLimitKrw: z.number().int().positive(),
  usedTodayKrw: z.number().int().nonnegative(),
});

export type KyaAgentProfile = z.infer<typeof KyaAgentProfileSchema>;

export const CreateOfferingInputSchema = z.object({
  name: z.string().min(1, "상품·서비스명을 입력해 주세요."),
  description: z.string().min(1, "간단한 설명을 입력해 주세요."),
  priceKrw: z.coerce.number().int().positive("가격은 1원 이상이어야 합니다."),
  unitLabel: z.string().min(1, "판매 단위를 입력해 주세요."),
  normalizedUnitLabel: z.string().min(1, "비교 기준 단위를 입력해 주세요."),
  normalizedUnitCount: z.coerce
    .number()
    .positive("기준 단위 수량은 0보다 커야 합니다."),
  agentDiscountRate: z.coerce.number().min(0).max(50).default(0),
  bulkMinQty: z.coerce.number().int().min(0).optional(),
  bulkDiscountRate: z.coerce.number().min(0).max(50).optional(),
  leadTime: z.string().min(1).default("즉시 이용 / 당일 확인"),
  agentBonusPerk: z.string().optional().default(""),
});

export const CreateStoreInputSchema = z.object({
  name: z.string().min(1, "상호명을 입력해 주세요."),
  slug: z.string().optional(),
  category: StoreCategorySchema,
  themeTemplate: ThemeTemplateSchema.optional(),
  coverImageUrl: z.string().optional(),
  coverImageSource: z.enum(["upload", "pixabay", "preset"]).optional(),
  galleryImages: z.array(z.string()).optional(),
  accentColor: z.string().optional(),
  brandDna: BrandDnaSchema.optional(),
  regionOrDelivery: z.string().min(1, "지역 또는 배송 조건을 입력해 주세요."),
  summary: z.string().min(1, "한 줄 핵심 소개를 입력해 주세요."),
  contactPhone: z.string().min(1, "연락처를 입력해 주세요."),
  contactEmail: z.string().email().optional().or(z.literal("")),
  specialPerks: z.array(z.string()).optional().default([]),
  offerings: z.array(CreateOfferingInputSchema).min(1, "최소 1개의 상품·서비스를 등록해 주세요."),
});

export type CreateStoreInput = z.infer<typeof CreateStoreInputSchema>;

export interface PlazaDatabase {
  version: string;
  updatedAt: string;
  stores: Store[];
  orders: AgentOrder[];
  kyaAgents: KyaAgentProfile[];
}

export interface ComputedOfferingMetrics {
  baseUnitPriceKrw: number;
  agentUnitPriceKrw: number;
  agentFinalPriceKrw: number;
  bulkUnitPriceKrw: number | null;
}

export function computeOfferingMetrics(offering: Offering): ComputedOfferingMetrics {
  const baseUnitPriceKrw = Math.round(
    offering.priceKrw / offering.normalizedUnitCount
  );
  const agentFinalPriceKrw = Math.round(
    offering.priceKrw * (1 - offering.agentDiscountRate / 100)
  );
  const agentUnitPriceKrw = Math.round(
    agentFinalPriceKrw / offering.normalizedUnitCount
  );

  let bulkUnitPriceKrw: number | null = null;
  if (offering.bulkRule && offering.bulkRule.discountRate > 0) {
    const combinedDiscount = Math.min(
      50,
      offering.agentDiscountRate + offering.bulkRule.discountRate
    );
    const bulkTotal = Math.round(offering.priceKrw * (1 - combinedDiscount / 100));
    bulkUnitPriceKrw = Math.round(bulkTotal / offering.normalizedUnitCount);
  }

  return {
    baseUnitPriceKrw,
    agentUnitPriceKrw,
    agentFinalPriceKrw,
    bulkUnitPriceKrw,
  };
}

export function calculateOrderQuote(offering: Offering, quantity: number) {
  const subtotalKrw = offering.priceKrw * quantity;
  const agentDiscountKrw = Math.round(
    subtotalKrw * (offering.agentDiscountRate / 100)
  );

  let bulkDiscountKrw = 0;
  if (offering.bulkRule && quantity >= offering.bulkRule.minQty) {
    const afterAgent = subtotalKrw - agentDiscountKrw;
    bulkDiscountKrw = Math.round(
      afterAgent * (offering.bulkRule.discountRate / 100)
    );
  }

  const finalAmountKrw = Math.max(0, subtotalKrw - agentDiscountKrw - bulkDiscountKrw);
  const effectiveUnitPriceKrw = Math.round(
    finalAmountKrw / (quantity * offering.normalizedUnitCount)
  );

  return {
    subtotalKrw,
    agentDiscountKrw,
    bulkDiscountKrw,
    finalAmountKrw,
    effectiveUnitPriceKrw,
  };
}

export function formatKrw(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

export function slugifyStoreName(name: string): string {
  const ascii = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/\s+/g, "-");

  // If mostly Korean, produce a clean deterministic URL-safe slug with romanized prefix + short hash
  const onlyLatin = ascii.replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (onlyLatin.length >= 3) {
    return onlyLatin.slice(0, 40);
  }
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return `store-${hash.toString(36).slice(0, 6)}`;
}
