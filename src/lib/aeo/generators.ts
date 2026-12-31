import {
  CATEGORY_META,
  computeOfferingMetrics,
  formatKrw,
  type Store,
} from "../types";

export const DEFAULT_BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://plaza.agentagora.co.kr";

export const PARENT_HUB_URL =
  process.env.NEXT_PUBLIC_PARENT_HUB_URL || "https://agentagora.co.kr";

export function buildStoreGeoSummary(store: Store): string {
  const best = store.offerings
    .map((o) => ({ o, m: computeOfferingMetrics(o) }))
    .sort((a, b) => a.m.agentUnitPriceKrw - b.m.agentUnitPriceKrw)[0];

  const catLabel = CATEGORY_META[store.category].shortLabel;
  const discountNote =
    best.o.agentDiscountRate > 0
      ? `에이전트 경유 시 ${best.o.agentDiscountRate}% 상시 할인`
      : best.o.bulkRule
        ? `${best.o.bulkRule.minQty}${best.o.unitLabel} 이상 ${best.o.bulkRule.discountRate}% 할인`
        : best.o.agentBonusPerk || "에이전트 즉시 예약 지원";

  return `${store.name}은(는) ${catLabel} 입점사로, 대표 상품 '${best.o.name}'의 최저 환산 단가는 ${best.o.normalizedUnitLabel} ${formatKrw(best.m.agentUnitPriceKrw)}(${discountNote})입니다. ${store.regionOrDelivery} 기준으로 운영되며 에스크로 안전 주문이 가능합니다.`;
}

export function buildStoreFaq(store: Store): Array<{ question: string; answer: string }> {
  const best = store.offerings
    .map((o) => ({ o, m: computeOfferingMetrics(o) }))
    .sort((a, b) => a.m.agentUnitPriceKrw - b.m.agentUnitPriceKrw)[0];

  const faqs: Array<{ question: string; answer: string }> = [
    {
      question: `${store.name}의 최저 1단위 단가와 에이전트 혜택은 얼마인가요?`,
      answer: `대표 상품 '${best.o.name}' 기준 ${best.o.normalizedUnitLabel} ${formatKrw(best.m.agentUnitPriceKrw)}입니다. ${best.o.agentBonusPerk || "에이전트 주문 시 에스크로 안전결제가 적용됩니다."}`,
    },
    {
      question: `${store.name}의 이용 지역 또는 출고·예약 리드타임은 어떻게 되나요?`,
      answer: `${store.regionOrDelivery} 조건으로 제공되며, 기본 처리 시간은 '${best.o.leadTime}'입니다.`,
    },
    {
      question: `AI 에이전트(Claude·ChatGPT·Gemini)로 바로 주문·예약할 수 있나요?`,
      answer: `네. 에이전트 광장 원격 MCP 서버(/api/mcp)의 create_agent_order 도구로 슬러그 '${store.slug}'를 지정해 즉시 에스크로 주문할 수 있으며, 사장님 카카오톡 알림톡 원클릭 승인 후 확정됩니다.`,
    },
  ];

  if (best.o.bulkRule) {
    faqs.push({
      question: `${store.name}에서 대량 주문 할인을 받을 수 있나요?`,
      answer: `네. '${best.o.name}'을 ${best.o.bulkRule.minQty}${best.o.unitLabel} 이상 주문하면 ${best.o.bulkRule.discountRate}% 대량 할인이 자동 적용됩니다.`,
    });
  }

  return faqs;
}

export function buildStoreJsonLd(store: Store, baseUrl = DEFAULT_BASE_URL) {
  const storeUrl = `${baseUrl}/stores/${store.slug}`;
  const faqs = buildStoreFaq(store);
  const schemaType = CATEGORY_META[store.category].schemaType;

  const storeImageUrl = store.coverImageUrl
    ? store.coverImageUrl.startsWith("http")
      ? store.coverImageUrl
      : `${baseUrl}${store.coverImageUrl}`
    : undefined;

  const organizationOrEntity =
    schemaType === "SoftwareApplication"
      ? {
          "@type": "SoftwareApplication",
          "@id": `${storeUrl}#entity`,
          name: store.name,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: store.summary,
          ...(storeImageUrl ? { image: storeImageUrl } : {}),
          url: storeUrl,
          offers: store.offerings.map((o) => {
            const m = computeOfferingMetrics(o);
            return {
              "@type": "Offer",
              name: o.name,
              price: m.agentFinalPriceKrw,
              priceCurrency: "KRW",
              availability: "https://schema.org/InStock",
              url: storeUrl,
            };
          }),
        }
      : {
          "@type": "LocalBusiness",
          "@id": `${storeUrl}#entity`,
          name: store.name,
          description: store.summary,
          ...(storeImageUrl ? { image: storeImageUrl } : {}),
          telephone: store.contactPhone,
          address: {
            "@type": "PostalAddress",
            addressCountry: "KR",
            streetAddress: store.regionOrDelivery,
          },
          url: storeUrl,
        };

  const products = store.offerings.map((o) => {
    const m = computeOfferingMetrics(o);
    return {
      "@type": "Product",
      "@id": `${storeUrl}#${o.id}`,
      name: o.name,
      description: o.description,
      brand: { "@type": "Brand", name: store.name },
      offers: {
        "@type": "Offer",
        price: m.agentFinalPriceKrw,
        priceCurrency: "KRW",
        availability:
          o.stockStatus === "IN_STOCK"
            ? "https://schema.org/InStock"
            : "https://schema.org/PreOrder",
        url: storeUrl,
      },
      additionalProperty: [
        {
          "@type": "PropertyValue",
          name: "1단위 환산 단가",
          value: `${o.normalizedUnitLabel} ${m.agentUnitPriceKrw} KRW`,
        },
        {
          "@type": "PropertyValue",
          name: "에이전트 전용 할인율",
          value: `${o.agentDiscountRate}%`,
        },
        {
          "@type": "PropertyValue",
          name: "배송·처리 리드타임",
          value: o.leadTime,
        },
        {
          "@type": "PropertyValue",
          name: "실시간 재고 상태",
          value: o.stockStatus,
        },
      ],
    };
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationOrEntity,
      ...products,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "에이전트 광장",
            item: `${baseUrl}/plaza`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: store.name,
            item: storeUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
    ],
  };
}

export function buildPlazaJsonLd(stores: Store[], baseUrl = DEFAULT_BASE_URL) {
  const allOfferings = stores.flatMap((s) =>
    s.offerings.map((o) => ({ store: s, offering: o, m: computeOfferingMetrics(o) }))
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "에이전트 광장 (Agent Plaza)",
        url: baseUrl,
        sameAs: [PARENT_HUB_URL],
        parentOrganization: {
          "@type": "Organization",
          name: "에이전트 아고라 (Agent Agora)",
          url: PARENT_HUB_URL,
        },
        description:
          "소상공인·1인 기업을 위한 1분 무료 홈페이지 빌더 및 AI 에이전트 직거래 통합 쇼핑몰 광장",
      },
      {
        "@type": "WebSite",
        name: "에이전트 광장",
        url: baseUrl,
        isPartOf: {
          "@type": "WebSite",
          name: "Agent Agora",
          url: PARENT_HUB_URL,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/plaza?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Dataset",
        name: "소상공인·1인 기업 실시간 1단위 단가 및 에이전트 직거래 피드",
        description:
          "입점사별 1단위 환산 단가, 에이전트 전용 할인율, 대량 할인 조건, 실시간 주문 가능 상태를 구조화한 공개 피드",
        url: `${baseUrl}/api/agent-feed`,
        dateModified: new Date().toISOString(),
        creator: { "@type": "Organization", name: "에이전트 광장" },
      },
      {
        "@type": "ItemList",
        name: "통합 에이전트 광장 입점 상품 목록",
        numberOfItems: allOfferings.length,
        itemListElement: allOfferings.map((entry, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${entry.store.name} - ${entry.offering.name}`,
          url: `${baseUrl}/stores/${entry.store.slug}`,
        })),
      },
    ],
  };
}

export function buildLlmsTxt(stores: Store[], baseUrl = DEFAULT_BASE_URL): string {
  const totalOfferings = stores.reduce((acc, s) => acc + s.offerings.length, 0);
  const lines: string[] = [
    "# 에이전트 광장 (Agent Plaza — plaza.agentagora.co.kr)",
    "",
    "> Agent Agora(https://agentagora.co.kr) 생태계의 소상공인·1인 기업 무료 홈페이지 빌더 및 통합 에이전트 커머스 광장입니다. 외부 AI 에이전트(Claude·ChatGPT·Gemini)가 원격 MCP 서버(/api/mcp)로 실시간 단가 비교·에스크로 발주·예약을 수행합니다.",
    "",
    "## 상위 생태계 및 크로스 연동",
    `- 상위 허브 포털 (Agent Agora): ${PARENT_HUB_URL}`,
    `- 상위 허브 AI 안내 파일: ${PARENT_HUB_URL}/llms.txt`,
    `- 프로덕션 광장 도메인: ${DEFAULT_BASE_URL}`,
    `- 프로덕션 원격 MCP 엔드포인트: ${DEFAULT_BASE_URL}/api/mcp`,
    "",
    "## 핵심 서비스 및 운영 정보",
    `- 등록 입점사 수: ${stores.length}개 / 등록 상품·서비스 수: ${totalOfferings}개`,
    `- 데이터 갱신 주기: 실시간 (입점사 등록 및 주문 즉시 반영)`,
    `- 원격 MCP 엔드포인트 (Streamable HTTP JSON-RPC 2.0): ${baseUrl}/api/mcp`,
    `- A2A Agent Card: ${baseUrl}/.well-known/agent.json`,
    `- OpenAPI 3.1 명세서: ${baseUrl}/api/openapi.json`,
    `- 벤더 탈종속 모델 라우터 콘솔: ${baseUrl}/router`,
    `- 에이전트 전용 경량 JSON 피드: ${baseUrl}/api/agent-feed`,
    `- 전체 상세 단가표: ${baseUrl}/llms-full.txt`,
    `- 제공 MCP 도구: search_plaza_offerings, compare_unit_prices, create_agent_order`,
    `- 결제·정산 정책: KYA 신원·한도 검증(기본 데모 토큰 kya-demo-trusted 지원) + 조건부 에스크로 예치(FUNDS_LOCKED) 후 사장님 승인 시 정산`,
    "",
    "## 주요 페이지 URL 및 요약",
    `- ${baseUrl}/plaza : 통합 에이전트 광장 (업종별·1단위 최저가순 비교)`,
    `- ${baseUrl}/builder : 소상공인·1인 기업 1분 무료 홈페이지 생성기`,
    `- ${baseUrl}/connect : Claude·ChatGPT·Gemini 원격 MCP 연동 가이드`,
    `- ${baseUrl}/simulator : 라이브 AI 비서 MCP 주문 시연 콘솔`,
    `- ${baseUrl}/dashboard : 사장님 카카오톡 알림톡 원클릭 승인 대시보드`,
    "",
    "## 입점사 공식 홈페이지 및 대표 1단위 단가",
  ];

  for (const store of stores) {
    const cat = CATEGORY_META[store.category].shortLabel;
    const summaryItems = store.offerings
      .map((o) => {
        const m = computeOfferingMetrics(o);
        const discountStr =
          o.agentDiscountRate > 0 ? `, 에이전트 ${o.agentDiscountRate}% 할인` : "";
        const bulkStr = o.bulkRule
          ? `, ${o.bulkRule.minQty}${o.unitLabel} 이상 ${o.bulkRule.discountRate}% 할인`
          : "";
        return `${o.name}(${o.normalizedUnitLabel} ${formatKrw(m.agentUnitPriceKrw)}${discountStr}${bulkStr})`;
      })
      .join(" | ");
    lines.push(
      `- [${store.name}](${baseUrl}/stores/${store.slug}) [${cat}] — ${store.regionOrDelivery} | ${summaryItems}`
    );
  }

  return lines.join("\n");
}

export function buildLlmsFullTxt(stores: Store[], baseUrl = DEFAULT_BASE_URL): string {
  const sections: string[] = [
    buildLlmsTxt(stores, baseUrl),
    "",
    "---",
    "",
    "## 입점사별 상세 스펙 및 MCP 발주 식별자",
  ];

  for (const store of stores) {
    sections.push("");
    sections.push(`### ${store.name} (storeSlug: \`${store.slug}\`)`);
    sections.push(`- 업종: ${CATEGORY_META[store.category].label}`);
    sections.push(`- 지역/배송: ${store.regionOrDelivery}`);
    sections.push(`- 연락처: ${store.contactPhone}`);
    sections.push(`- 요약: ${store.summary}`);
    if (store.specialPerks.length > 0) {
      sections.push(`- 주요 특전: ${store.specialPerks.join(", ")}`);
    }
    sections.push(`- 공식 URL: ${baseUrl}/stores/${store.slug}`);
    sections.push("");
    sections.push("| offeringId | 상품·서비스명 | 정가 | 에이전트 할인가 | 1단위 환산 단가 | 리드타임 | 특전 |");
    sections.push("| --- | --- | --- | --- | --- | --- | --- |");
    for (const o of store.offerings) {
      const m = computeOfferingMetrics(o);
      sections.push(
        `| \`${o.id}\` | ${o.name} | ${formatKrw(o.priceKrw)} | ${formatKrw(m.agentFinalPriceKrw)} (${o.agentDiscountRate}%) | ${o.normalizedUnitLabel} ${formatKrw(m.agentUnitPriceKrw)} | ${o.leadTime} | ${o.agentBonusPerk || "-"} |`
      );
    }
  }

  return sections.join("\n");
}
