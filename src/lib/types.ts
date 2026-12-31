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
    defaultCover: "/images/stores/default-saas.jpg",
    swatchClasses: "bg-slate-950 text-indigo-300 border-indigo-500/40",
  },
  "local-warm-editorial": {
    name: "따뜻한 에디토리얼",
    subtitle: "로컬 매장·식당·공방 추천 · 공간/메뉴 스펙 + 오시는 길·예약",
    recommendedCategory: "local_dining",
    defaultAccent: "#166534",
    defaultCover: "/images/stores/default-dining.jpg",
    swatchClasses: "bg-[#1c2b22] text-amber-200 border-emerald-700/40",
  },
  "b2b-trust-spec": {
    name: "블루·화이트 B2B 스펙",
    subtitle: "도매·커머스 추천 · 1단위 환산 단가표 + 대량 할인 구간표",
    recommendedCategory: "wholesale",
    defaultAccent: "#1D4ED8",
    defaultCover: "/images/stores/default-wholesale.jpg",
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

export const StoreTabLabelsSchema = z.object({
  home: z.string().trim().min(1).max(20).default("홈"),
  offerings: z.string().trim().min(1).max(20).default("메뉴"),
  photos: z.string().trim().min(1).max(20).default("사진"),
  info: z.string().trim().min(1).max(20).default("정보"),
});

export type StoreTabLabels = z.infer<typeof StoreTabLabelsSchema>;

export const STORE_TAB_PRESETS: Array<{
  id: string;
  label: string;
  tabs: StoreTabLabels;
}> = [
  {
    id: "dining",
    label: "식당·카페 (메뉴)",
    tabs: { home: "홈", offerings: "메뉴", photos: "사진", info: "정보" },
  },
  {
    id: "manufacturing",
    label: "제조·브랜드 (제품)",
    tabs: { home: "홈", offerings: "제품", photos: "갤러리", info: "기업정보" },
  },
  {
    id: "wholesale",
    label: "도매·커머스 (프로덕트)",
    tabs: { home: "홈", offerings: "프로덕트", photos: "사진", info: "공급안내" },
  },
  {
    id: "clinic",
    label: "병원·클리닉 (진료과목)",
    tabs: { home: "홈", offerings: "진료과목", photos: "시설사진", info: "진료안내" },
  },
  {
    id: "saas",
    label: "SaaS·디지털 (서비스·요금)",
    tabs: { home: "홈", offerings: "서비스·요금", photos: "화면미리보기", info: "정보" },
  },
  {
    id: "custom",
    label: "기타 (직접 입력)",
    tabs: { home: "홈", offerings: "주요항목", photos: "사진", info: "정보" },
  },
];

export const StoreCustomSectionSchema = z.object({
  id: z.string().min(1),
  tabLabel: z.string().trim().min(1).max(20),
  title: z.string().trim().max(80).default(""),
  content: z.string().trim().min(1).max(3000),
  imageUrl: z.string().optional(),
});

export type StoreCustomSection = z.infer<typeof StoreCustomSectionSchema>;

export const PricingTypeSchema = z
  .enum(["FIXED", "FREE_CONSULTATION", "QUOTE_INQUIRY"])
  .default("FIXED");

export type PricingType = z.infer<typeof PricingTypeSchema>;

export interface IndustryCatalogItem {
  id: string;
  label: string;
  category: StoreCategory;
  defaultPricingType?: PricingType;
  tabs: StoreTabLabels;
  defaultUnitLabel: string;
  defaultNormalizedUnit: string;
  defaultLeadTime: string;
  nameLabel: string;
  namePlaceholder: string;
  descPlaceholder: string;
  unitLabelTitle: string;
  normalizedPlaceholder: string;
  leadTimeLabel: string;
  benchmarkSource: string;
  recommendedCustomSections: Array<{
    tabLabel: string;
    title: string;
    content: string;
  }>;
}

export const INDUSTRY_CATALOG: IndustryCatalogItem[] = [
  {
    id: "dining",
    label: "식당·카페·베이커리",
    category: "local_dining",
    tabs: { home: "홈", offerings: "메뉴", photos: "사진", info: "정보" },
    defaultUnitLabel: "1인분",
    defaultNormalizedUnit: "1인당",
    defaultLeadTime: "주문 즉시 조리 / 방문 예약 확정",
    nameLabel: "메뉴명 *",
    namePlaceholder: "예: 한우 갈비찜 정찬 / 아메리카노",
    descPlaceholder: "재료, 구성, 인원 기준, 예약 조건을 입력해 주세요.",
    unitLabelTitle: "판매 단위 (예: 1인분, 1그릇, 1코스) *",
    normalizedPlaceholder: "1인당 / 1잔당",
    leadTimeLabel: "조리·예약 안내",
    benchmarkSource: "네이버 플레이스·캐치테이블 기준",
    recommendedCustomSections: [
      {
        tabLabel: "매장·예약",
        title: "좌석·주차 및 예약 안내",
        content: "영업시간, 브레이크타임, 단체석/룸 수용 인원, 주차·콜키지 안내를 입력해 주세요.",
      },
      {
        tabLabel: "원산지·알림",
        title: "원산지 및 공지사항",
        content: "주요 식재료 원산지와 휴무일·시즌 메뉴 안내를 입력해 주세요.",
      },
    ],
  },
  {
    id: "clinic",
    label: "병원·의원·약국",
    category: "local_dining",
    tabs: { home: "홈", offerings: "진료과목", photos: "시설사진", info: "진료안내" },
    defaultUnitLabel: "1회 진료",
    defaultNormalizedUnit: "1회당",
    defaultLeadTime: "예약 후 당일 진료",
    nameLabel: "진료과목·시술명 *",
    namePlaceholder: "예: 임플란트 1차 검진 / 도수치료 50분",
    descPlaceholder: "진료 대상, 검사·치료 포함 내역, 유의사항을 입력해 주세요.",
    unitLabelTitle: "진료 단위 (예: 1회, 1부위, 1패키지) *",
    normalizedPlaceholder: "1회당",
    leadTimeLabel: "진료 소요·예약 안내",
    benchmarkSource: "강남언니·굿닥 병원 템플릿 기준",
    recommendedCustomSections: [
      {
        tabLabel: "의료진",
        title: "의료진 소개 및 약력",
        content: "대표원장 및 진료과별 전문의 학력·경력·진료 철학을 입력해 주세요.",
      },
      {
        tabLabel: "진료시간",
        title: "진료시간 및 오시는 길",
        content: "평일/야간/토요일 진료시간, 점심시간, 주차 안내를 입력해 주세요.",
      },
    ],
  },
  {
    id: "beauty",
    label: "뷰티·헤어·네일·스파",
    category: "local_dining",
    tabs: { home: "홈", offerings: "시술·가격", photos: "스타일사진", info: "예약안내" },
    defaultUnitLabel: "1회 시술",
    defaultNormalizedUnit: "1회당",
    defaultLeadTime: "예약 확정 (소요 약 60분)",
    nameLabel: "시술·프로그램명 *",
    namePlaceholder: "예: 여성 디자인 컷 / 젤네일 원컬러",
    descPlaceholder: "포함 시술, 기장·옵션 안내, 예약 조건을 입력해 주세요.",
    unitLabelTitle: "시술 단위 (예: 1회, 1세트) *",
    normalizedPlaceholder: "1회당",
    leadTimeLabel: "시술 소요시간·예약",
    benchmarkSource: "카카오헤어샵·네이버예약 기준",
    recommendedCustomSections: [
      {
        tabLabel: "디자이너",
        title: "디자이너·원장 소개",
        content: "전문 스타일 분야, 경력, 휴무일을 입력해 주세요.",
      },
      {
        tabLabel: "예약주의",
        title: "노쇼·변경 규정 안내",
        content: "예약 변경·취소 기준 및 첫 방문 할인 혜택을 입력해 주세요.",
      },
    ],
  },
  {
    id: "manufacturing",
    label: "제조·공방·브랜드 제품",
    category: "wholesale",
    tabs: { home: "홈", offerings: "제품", photos: "갤러리", info: "기업정보" },
    defaultUnitLabel: "1개",
    defaultNormalizedUnit: "1개당",
    defaultLeadTime: "오후 2시 이전 주문 시 당일 출고",
    nameLabel: "제품명 *",
    namePlaceholder: "예: 스페셜티 블렌드 원두 1kg / 수제 도자기 컵",
    descPlaceholder: "규격, 소재·원산지, 포장 단위, 보증 조건을 입력해 주세요.",
    unitLabelTitle: "판매 단위 (예: 1개, 500g, 1박스) *",
    normalizedPlaceholder: "1개당 / 100g당",
    leadTimeLabel: "출고·제작 리드타임",
    benchmarkSource: "아임웹 제조·브랜드 템플릿 기준",
    recommendedCustomSections: [
      {
        tabLabel: "기술·인증",
        title: "품질 인증 및 제조 설비",
        content: "보유 특허, KC/HACCP/ISO 인증 현황, 생산 공정 특징을 입력해 주세요.",
      },
      {
        tabLabel: "납품사례",
        title: "주요 납품·OEM 사례",
        content: "주요 거래처, 최소 주문 수량(MOQ), 커스텀 제작 절차를 입력해 주세요.",
      },
    ],
  },
  {
    id: "wholesale",
    label: "도매·유통·커머스",
    category: "wholesale",
    tabs: { home: "홈", offerings: "프로덕트", photos: "사진", info: "공급안내" },
    defaultUnitLabel: "1박스",
    defaultNormalizedUnit: "1단위당",
    defaultLeadTime: "발주 후 1~2일 내 출고",
    nameLabel: "상품·품목명 *",
    namePlaceholder: "예: 친환경 크라프트 박스 100매 / 도매 원두 5kg",
    descPlaceholder: "최소 발주 수량, 규격, 대량 할인 조건을 입력해 주세요.",
    unitLabelTitle: "공급 단위 (예: 1박스, 10kg, 100개) *",
    normalizedPlaceholder: "1개당 / 100g당",
    leadTimeLabel: "출고·배송 리드타임",
    benchmarkSource: "도매꾹·스마트스토어 B2B 기준",
    recommendedCustomSections: [
      {
        tabLabel: "대량단가",
        title: "B2B 대량 납품·MOQ 안내",
        content: "수량별 단가표, 정기 발주 할인율, 세금계산서 발행 기준을 입력해 주세요.",
      },
      {
        tabLabel: "배송·교환",
        title: "배송 및 반품·교환 규정",
        content: "마감 시간, 택배/화물 조건, 불량 교환 절차를 입력해 주세요.",
      },
    ],
  },
  {
    id: "professional",
    label: "세무·법무·컨설팅",
    category: "saas",
    tabs: { home: "홈", offerings: "상담·서비스", photos: "소개사진", info: "오시는길" },
    defaultUnitLabel: "1건 상담",
    defaultNormalizedUnit: "1건당",
    defaultLeadTime: "접수 후 24시간 내 회신",
    nameLabel: "상담·서비스명 *",
    namePlaceholder: "예: 부가세 신고 대행 / 법인 설립 법률 자문",
    descPlaceholder: "지원 범위, 필요 서류, 포함 내역을 입력해 주세요.",
    unitLabelTitle: "서비스 단위 (예: 1건, 1시간, 월정액) *",
    normalizedPlaceholder: "1건당 / 1시간당",
    leadTimeLabel: "처리·회신 소요시간",
    benchmarkSource: "삼쩜삼·로톡·세무통 기준",
    recommendedCustomSections: [
      {
        tabLabel: "대표약력",
        title: "전문가 자격 및 수행 이력",
        content: "세무사/변호사/컨설턴트 자격 정보와 주요 성공 사례를 입력해 주세요.",
      },
      {
        tabLabel: "진행절차",
        title: "상담 및 의뢰 절차",
        content: "1) 무료 초기 접수 → 2) 서류 검토 → 3) 계약 및 업무 수행 순으로 안내합니다.",
      },
    ],
  },
  {
    id: "education",
    label: "교육·학원·클래스·PT",
    category: "local_dining",
    tabs: { home: "홈", offerings: "커리큘럼", photos: "수업사진", info: "수강안내" },
    defaultUnitLabel: "1회 수업",
    defaultNormalizedUnit: "1회당",
    defaultLeadTime: "결제 후 즉시 수강 일정 배정",
    nameLabel: "강좌·수업명 *",
    namePlaceholder: "예: 1:1 필라테스 10회권 / 초등 영어 회화반",
    descPlaceholder: "수업 시간, 정원, 교재·준비물 안내를 입력해 주세요.",
    unitLabelTitle: "수강 단위 (예: 1회, 1개월, 10회권) *",
    normalizedPlaceholder: "1회당 / 1시간당",
    leadTimeLabel: "수강 시작·일정 안내",
    benchmarkSource: "클래스101·탈잉 기준",
    recommendedCustomSections: [
      {
        tabLabel: "강사소개",
        title: "대표 강사 프로필",
        content: "자격증, 경력, 수업 스타일을 입력해 주세요.",
      },
      {
        tabLabel: "시간표",
        title: "수업 시간표 및 환불 규정",
        content: "요일별 시간표, 체험 수업 안내, 학원법 환불 기준을 입력해 주세요.",
      },
    ],
  },
  {
    id: "construction",
    label: "인테리어·시공·수리",
    category: "wholesale",
    tabs: { home: "홈", offerings: "시공·견적", photos: "시공사례", info: "상담안내" },
    defaultUnitLabel: "1평/1건",
    defaultNormalizedUnit: "1건당",
    defaultLeadTime: "문의 후 24시간 내 방문 견적",
    nameLabel: "시공·서비스명 *",
    namePlaceholder: "예: 아파트 30평 전체 도배 / 에어컨 분해 청소",
    descPlaceholder: "시공 범위, 사용 자재, A/S 보증 기간을 입력해 주세요.",
    unitLabelTitle: "견적 단위 (예: 1평, 1건, 1대) *",
    normalizedPlaceholder: "1평당 / 1건당",
    leadTimeLabel: "방문 견적·시공 기간",
    benchmarkSource: "오늘의집·집닥 기준",
    recommendedCustomSections: [
      {
        tabLabel: "시공절차",
        title: "견적부터 시공·A/S까지",
        content: "방문 실측 → 견적 확정 → 시공 → 하자 보증 기간(예: 1년)을 입력해 주세요.",
      },
      {
        tabLabel: "자재·보증",
        title: "사용 자재 및 A/S 보증 안내",
        content: "친환경/정품 자재 여부와 무상 A/S 범위를 입력해 주세요.",
      },
    ],
  },
  {
    id: "saas",
    label: "1인 SaaS·IT·디지털툴",
    category: "saas",
    tabs: { home: "홈", offerings: "서비스·요금", photos: "화면미리보기", info: "정보" },
    defaultUnitLabel: "1편",
    defaultNormalizedUnit: "1편당",
    defaultLeadTime: "결제 즉시 자동 발급",
    nameLabel: "플랜·서비스명 *",
    namePlaceholder: "예: 크레딧 50편 패키지 / 월간 프로 플랜",
    descPlaceholder: "제공 기능, 사용량 한도, 연동 방식을 입력해 주세요.",
    unitLabelTitle: "판매 단위 (예: 1편, 50편 패키지, 월간) *",
    normalizedPlaceholder: "1편당 / 1건당",
    leadTimeLabel: "발급·처리 시간",
    benchmarkSource: "노션·토스페이먼츠 SaaS 기준",
    recommendedCustomSections: [
      {
        tabLabel: "연동·API",
        title: "빠른 시작 및 연동 안내",
        content: "지원 브라우저, API/MCP 연동 방식, 초기 세팅 가이드를 입력해 주세요.",
      },
      {
        tabLabel: "업데이트",
        title: "최근 기능 업데이트 내역",
        content: "버전별 신규 기능과 향후 로드맵을 입력해 주세요.",
      },
    ],
  },
  {
    id: "finance",
    label: "금융·보험·여신(대부)",
    category: "saas",
    defaultPricingType: "FREE_CONSULTATION",
    tabs: { home: "홈", offerings: "금융·상담상품", photos: "안내사진", info: "등록·법정고지" },
    defaultUnitLabel: "1건 상담",
    defaultNormalizedUnit: "1건당",
    defaultLeadTime: "접수 후 당일 심사·상담 연락",
    nameLabel: "금융·상담 상품명 *",
    namePlaceholder: "예: 사업자 운전자금 상담 / 정책자금 매칭",
    descPlaceholder: "대상 조건, 한도·금리 범위, 필요 서류, 유의사항을 입력해 주세요.",
    unitLabelTitle: "상담 단위 (예: 1건, 1회) *",
    normalizedPlaceholder: "1건당",
    leadTimeLabel: "심사·회신 소요시간",
    benchmarkSource: "토스·핀다·법정고시 기준",
    recommendedCustomSections: [
      {
        tabLabel: "한도·금리",
        title: "취급 한도·금리 및 상환 조건",
        content: "법정 최고금리(연 20% 이내), 상환 방식, 중도상환수수료 여부를 명확히 입력해 주세요.",
      },
      {
        tabLabel: "신청절차",
        title: "비대면 상담·심사 절차",
        content: "1) 무료 상담 접수 → 2) 조건 안내 → 3) 서류 확인 → 4) 심사 및 실행 안내",
      },
    ],
  },
  {
    id: "solo_service",
    label: "1인 기업·대행·프리랜서",
    category: "saas",
    defaultPricingType: "QUOTE_INQUIRY",
    tabs: { home: "홈", offerings: "서비스·견적", photos: "포트폴리오", info: "프로필·안내" },
    defaultUnitLabel: "1건 프로젝트",
    defaultNormalizedUnit: "1건당",
    defaultLeadTime: "문의 후 24시간 내 제안서 회신",
    nameLabel: "서비스·프로젝트명 *",
    namePlaceholder: "예: 브랜드 상세페이지 제작 / SNS 운영 대행",
    descPlaceholder: "작업 범위, 산출물, 진행 기간, 협의 조건을 입력해 주세요.",
    unitLabelTitle: "진행 단위 (예: 1건, 월간, 1프로젝트) *",
    normalizedPlaceholder: "1건당 / 월간",
    leadTimeLabel: "제안·작업 소요기간",
    benchmarkSource: "크몽·숨고 전문가 프로필 기준",
    recommendedCustomSections: [
      {
        tabLabel: "진행방식",
        title: "작업 프로세스 및 수정 횟수",
        content: "상담 → 초안 공유 → 수정(횟수 명시) → 최종 납품 절차를 입력해 주세요.",
      },
      {
        tabLabel: "자주묻는질문",
        title: "계약·세금계산서 안내",
        content: "세금계산서 발행 가능 여부, 착수금/잔금 비율, 일정 협의 기준을 입력해 주세요.",
      },
    ],
  },
  {
    id: "custom",
    label: "기타 (직접 입력)",
    category: "local_dining",
    tabs: { home: "홈", offerings: "주요항목", photos: "사진", info: "정보" },
    defaultUnitLabel: "1건",
    defaultNormalizedUnit: "1건당",
    defaultLeadTime: "당일 확인 및 처리",
    nameLabel: "항목명 *",
    namePlaceholder: "예: 대표 상품 또는 서비스명을 입력해 주세요",
    descPlaceholder: "규격, 포함 내역, 이용 조건을 구체적으로 입력해 주세요.",
    unitLabelTitle: "판매 단위 (예: 1건, 1개, 1회) *",
    normalizedPlaceholder: "1건당 / 1개당",
    leadTimeLabel: "처리·예약 소요시간",
    benchmarkSource: "자유 구성 모드",
    recommendedCustomSections: [],
  },
];

export function getDefaultTabLabelsForCategory(
  category: StoreCategory
): StoreTabLabels {
  if (category === "saas") {
    return { home: "홈", offerings: "서비스·요금", photos: "사진", info: "정보" };
  }
  if (category === "wholesale") {
    return { home: "홈", offerings: "제품", photos: "사진", info: "정보" };
  }
  return { home: "홈", offerings: "메뉴", photos: "사진", info: "정보" };
}

export const OfferingSchema = z.object({
  id: z.string(),
  storeId: z.string(),
  name: z.string().min(1),
  description: z.string().min(1),
  imageUrl: z.string().optional(),
  pricingType: PricingTypeSchema.optional().default("FIXED"),
  priceDisplayNote: z.string().trim().max(60).optional(),
  priceKrw: z.number().int().nonnegative(),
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

export function formatOfferingPriceLabel(
  offering: Pick<Offering, "priceKrw" | "pricingType" | "priceDisplayNote">
): string {
  if (offering.pricingType === "FREE_CONSULTATION") {
    return offering.priceDisplayNote?.trim() || "무료 상담 (0원)";
  }
  if (offering.pricingType === "QUOTE_INQUIRY" && offering.priceKrw === 0) {
    return offering.priceDisplayNote?.trim() || "별도 견적·협의";
  }
  return formatKrw(offering.priceKrw);
}

export const StoreSchema = z.object({
  id: z.string(),
  slug: z.string().min(2),
  name: z.string().min(1),
  category: StoreCategorySchema,
  industryLabel: z.string().trim().max(40).optional(),
  themeTemplate: ThemeTemplateSchema.optional(),
  coverImageUrl: z.string().optional(),
  coverImageSource: z.enum(["upload", "pixabay", "preset"]).optional(),
  galleryImages: z.array(z.string()).optional(),
  tabLabels: StoreTabLabelsSchema.optional(),
  customSections: z.array(StoreCustomSectionSchema).max(6).optional().default([]),
  accentColor: z.string().optional(),
  brandDna: BrandDnaSchema.optional(),
  regionOrDelivery: z.string().min(1),
  summary: z.string().min(1),
  contactPhone: z.string().min(1),
  contactEmail: z.string().email().optional().or(z.literal("")),
  businessLicenseNo: z.string().trim().max(80).optional(),
  legalDisclosure: z.string().trim().max(600).optional(),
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
  unitPriceKrw: z.number().int().nonnegative(),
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
  imageUrl: z.string().optional(),
  pricingType: PricingTypeSchema.optional().default("FIXED"),
  priceDisplayNote: z.string().trim().max(60).optional(),
  priceKrw: z.coerce.number().int().nonnegative("가격은 0원 이상이어야 합니다."),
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
  industryLabel: z.string().trim().max(40).optional(),
  themeTemplate: ThemeTemplateSchema.optional(),
  coverImageUrl: z.string().optional(),
  coverImageSource: z.enum(["upload", "pixabay", "preset"]).optional(),
  galleryImages: z.array(z.string()).optional(),
  tabLabels: StoreTabLabelsSchema.optional(),
  customSections: z.array(StoreCustomSectionSchema).max(6).optional().default([]),
  accentColor: z.string().optional(),
  brandDna: BrandDnaSchema.optional(),
  regionOrDelivery: z.string().min(1, "지역 또는 배송 조건을 입력해 주세요."),
  summary: z.string().min(1, "한 줄 핵심 소개를 입력해 주세요."),
  contactPhone: z.string().min(1, "연락처를 입력해 주세요."),
  contactEmail: z.string().email().optional().or(z.literal("")),
  businessLicenseNo: z.string().trim().max(80).optional(),
  legalDisclosure: z.string().trim().max(600).optional(),
  specialPerks: z.array(z.string()).optional().default([]),
  offerings: z.array(CreateOfferingInputSchema).min(1, "최소 1개의 상품·서비스를 등록해 주세요."),
});

export type CreateStoreInput = z.infer<typeof CreateStoreInputSchema>;

export const TeacherProviderIdSchema = z.enum([
  "gemini",
  "anthropic",
  "openai",
  "ollama",
]);

export type TeacherProviderId = z.infer<typeof TeacherProviderIdSchema>;

export const TeacherTaskTypeSchema = z.enum([
  "rule_generation",
  "log_audit",
  "complex_escalation",
]);

export type TeacherTaskType = z.infer<typeof TeacherTaskTypeSchema>;

export const TeacherRouteTargetSchema = z.object({
  provider: TeacherProviderIdSchema,
  model: z.string().min(1),
});

export type TeacherRouteTarget = z.infer<typeof TeacherRouteTargetSchema>;

export const RouterModeSchema = z.enum(["inbound-mcp", "outbound-api"]);

export type RouterMode = z.infer<typeof RouterModeSchema>;

export const TeacherRouterConfigSchema = z.object({
  routerMode: RouterModeSchema.default("inbound-mcp"),
  confidenceThreshold: z.number().min(0.1).max(0.99).default(0.75),
  routes: z.object({
    rule_generation: TeacherRouteTargetSchema,
    log_audit: TeacherRouteTargetSchema,
    complex_escalation: TeacherRouteTargetSchema,
  }),
  updatedAt: z.string(),
});

export type TeacherRouterConfig = z.infer<typeof TeacherRouterConfigSchema>;

export const EscalationTicketSchema = z.object({
  id: z.string(),
  storeSlug: z.string(),
  storeName: z.string(),
  userPrompt: z.string(),
  quantityEvaluated: z.number().int().positive(),
  confidenceScore: z.number(),
  deterministicQuoteKrw: z.number(),
  deterministicQuoteSummary: z.string(),
  status: z.enum(["PENDING_INBOUND_TEACHER", "RESOLVED"]),
  resolvedAnswer: z.string().nullable().default(null),
  resolvedByTeacher: z.string().nullable().default(null),
  createdAt: z.string(),
  resolvedAt: z.string().nullable().default(null),
});

export type EscalationTicket = z.infer<typeof EscalationTicketSchema>;

export const RulesDraftSchema = z.object({
  rulesMarkdown: z.string(),
  submittedByProvider: TeacherProviderIdSchema,
  submittedByTeacher: z.string(),
  validationPassed: z.boolean(),
  validationNotes: z.array(z.string()).default([]),
  createdAt: z.string(),
});

export type RulesDraft = z.infer<typeof RulesDraftSchema>;

export const RulesVersionSnapshotSchema = z.object({
  versionId: z.string(),
  rulesMarkdown: z.string(),
  generatedByProvider: TeacherProviderIdSchema,
  archivedAt: z.string(),
});

export type RulesVersionSnapshot = z.infer<typeof RulesVersionSnapshotSchema>;

export const LocalAgentProfileSchema = z.object({
  storeSlug: z.string(),
  storeName: z.string(),
  rulesMarkdown: z.string(),
  deterministicRulesJson: z.record(z.unknown()),
  confidenceThreshold: z.number().default(0.75),
  generatedByProvider: TeacherProviderIdSchema,
  updatedAt: z.string(),
  pendingDraft: RulesDraftSchema.nullable().optional(),
  previousVersions: z.array(RulesVersionSnapshotSchema).optional(),
});

export type LocalAgentProfile = z.infer<typeof LocalAgentProfileSchema>;

export const FewShotExampleSchema = z.object({
  id: z.string(),
  storeSlug: z.string(),
  userPrompt: z.string(),
  resolvedAnswer: z.string(),
  teacherProvider: TeacherProviderIdSchema,
  teacherModel: z.string(),
  confidenceBefore: z.number(),
  deterministicQuoteKrw: z.number().nullable(),
  createdAt: z.string(),
});

export type FewShotExample = z.infer<typeof FewShotExampleSchema>;

export interface PlazaDatabase {
  version: string;
  updatedAt: string;
  stores: Store[];
  orders: AgentOrder[];
  kyaAgents: KyaAgentProfile[];
  routerConfig?: TeacherRouterConfig;
  localAgentProfiles?: LocalAgentProfile[];
  fewShotExamples?: FewShotExample[];
  escalationTickets?: EscalationTicket[];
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
