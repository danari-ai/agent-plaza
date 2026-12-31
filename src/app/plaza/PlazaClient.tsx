"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Construction, ExternalLink, MapPin, Navigation, Search } from "lucide-react";
import type {
  DiscoveredLocalMerchant,
  LocalDiscoveryResponse,
} from "@/lib/external/local-discovery";
import {
  CATEGORY_META,
  TEMPLATE_META,
  computeOfferingMetrics,
  formatKrw,
  getDefaultCoverForCategory,
  getDefaultTemplateForCategory,
  type Store,
  type StoreCategory,
} from "@/lib/types";

interface PlazaClientProps {
  initialStores: Store[];
}

const PRESET_LOCATIONS = [
  { id: "seongsu", label: "서울 성수동", lat: 37.5445, lng: 127.056 },
  { id: "gangnam", label: "서울 강남역", lat: 37.4979, lng: 127.0276 },
  { id: "hongdae", label: "서울 홍대입구", lat: 37.5572, lng: 126.9245 },
  { id: "haeundae", label: "부산 해운대", lat: 35.1587, lng: 129.1604 },
];

export function PlazaClient({ initialStores }: PlazaClientProps) {
  const [category, setCategory] = useState<"all" | StoreCategory>("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"unit_price" | "total_price" | "discount">(
    "unit_price"
  );
  const [nearbyData, setNearbyData] = useState<LocalDiscoveryResponse | null>(null);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [locationLabel, setLocationLabel] = useState("서울 성수동");
  const [coords, setCoords] = useState({ lat: 37.5445, lng: 127.056 });
  const [radiusMeters, setRadiusMeters] = useState(1500);
  const [visibleNearbyCount, setVisibleNearbyCount] = useState(18);

  const loadNearby = useCallback(
    async (lat: number, lng: number, label: string, radius = 1500) => {
      setLoadingNearby(true);
      setLocationLabel(label);
      setCoords({ lat, lng });
      setVisibleNearbyCount(18);
      try {
        const res = await fetch(
          `/api/local-discover?lat=${lat}&lng=${lng}&radius=${radius}`
        );
        if (res.ok) {
          const json = (await res.json()) as LocalDiscoveryResponse;
          setNearbyData(json);
        }
      } finally {
        setLoadingNearby(false);
      }
    },
    []
  );

  useEffect(() => {
    loadNearby(37.5445, 127.056, "서울 성수동", 1500);
  }, [loadNearby]);

  function handleAutoLocate() {
    if (!navigator.geolocation) {
      loadNearby(37.5445, 127.056, "서울 성수동 (기본 위치)", radiusMeters);
      return;
    }
    setLoadingNearby(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadNearby(
          pos.coords.latitude,
          pos.coords.longitude,
          "내 현재 위치 (GPS)",
          radiusMeters
        );
      },
      () => {
        loadNearby(
          37.5445,
          127.056,
          "서울 성수동 (위치 권한 미허용 기본값)",
          radiusMeters
        );
      },
      { timeout: 6000 }
    );
  }

  function buildPreviewHref(m: DiscoveredLocalMerchant): string {
    const qs = new URLSearchParams({
      name: m.name,
      subIndustry: m.subIndustry,
      address: m.address,
      image: m.imageUrl,
      source: m.dataSource,
      ...(m.phone ? { phone: m.phone } : {}),
      ...(m.kakaoPlaceUrl ? { kakaoUrl: m.kakaoPlaceUrl } : {}),
    });
    return `/stores/preview?${qs.toString()}`;
  }

  const flattened = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = initialStores.flatMap((store) =>
      store.offerings.map((offering) => ({
        store,
        offering,
        metrics: computeOfferingMetrics(offering),
      }))
    );

    return rows
      .filter(({ store, offering }) => {
        if (category !== "all" && store.category !== category) return false;
        if (q) {
          const text =
            `${store.name} ${store.summary} ${store.regionOrDelivery} ${offering.name} ${offering.description} ${offering.agentBonusPerk}`.toLowerCase();
          if (!q.split(/\s+/).some((tok) => text.includes(tok))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "unit_price") {
          return a.metrics.agentUnitPriceKrw - b.metrics.agentUnitPriceKrw;
        }
        if (sortBy === "total_price") {
          return a.metrics.agentFinalPriceKrw - b.metrics.agentFinalPriceKrw;
        }
        return b.offering.agentDiscountRate - a.offering.agentDiscountRate;
      });
  }, [initialStores, category, query, sortBy]);

  return (
    <div className="mt-6">
      {/* Controls bar: segmented tabs + search + sort select */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="업종 필터"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
        >
          {(
            [
              { id: "all", label: "전체 업종" },
              { id: "saas", label: "1인 SaaS" },
              { id: "local_dining", label: "로컬 매장" },
              { id: "wholesale", label: "소규모 도매" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              onClick={() => setCategory(tab.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-[background-color,color] duration-150 ease-out ${
                category === tab.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-col gap-3 sm:flex-row lg:max-w-lg">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="쇼츠, 원두, 콜키지 프리, 성수동 검색..."
              aria-label="상품 및 입점사 검색"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "unit_price" | "total_price" | "discount"
              )
            }
            aria-label="정렬 기준"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="unit_price">1단위 최저가순</option>
            <option value="total_price">총액 낮은순</option>
            <option value="discount">에이전트 할인율순</option>
          </select>
        </div>
      </div>

      {/* Official Onboarded Stores Section */}
      <div className="mt-8 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            공식 입점 업체 (홈페이지 개통 · AI 에이전트 즉시 주문 가능)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            무료 빌더로 단가표를 등록해 Claude·ChatGPT·Gemini가 바로 에스크로 주문할 수 있는 정식 입점사입니다.
          </p>
        </div>
        <span className="tabular-nums-metric shrink-0 text-sm font-semibold text-blue-700">
          {
            initialStores.filter(
              (s) => category === "all" || s.category === category
            ).length
          }
          개 입점사
        </span>
      </div>

      {/* Visual Storefront Cards */}
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {initialStores
          .filter((s) => category === "all" || s.category === category)
          .map((store) => {
            const lead = store.offerings[0];
            const m = computeOfferingMetrics(lead);
            const cover =
              store.coverImageUrl || getDefaultCoverForCategory(store.category);
            const tpl =
              store.themeTemplate ?? getDefaultTemplateForCategory(store.category);

            return (
              <Link
                key={store.id}
                href={`/stores/${store.slug}`}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-400"
              >
                <div className="aspect-video overflow-hidden bg-slate-900">
                  <img
                    src={cover}
                    alt={`${store.name} 대표 이미지`}
                    width={1280}
                    height={720}
                    className="h-full w-full object-cover transition-[transform] duration-200 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{store.industryLabel || CATEGORY_META[store.category].shortLabel}</span>
                    <span>{TEMPLATE_META[tpl].name}</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-slate-900 group-hover:text-blue-700">
                    {store.name}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between text-sm">
                    <span className="truncate pr-2 text-slate-600">{lead.name}</span>
                    <span className="tabular-nums-metric shrink-0 font-bold text-emerald-700">
                      {lead.normalizedUnitLabel} {formatKrw(m.agentUnitPriceKrw)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
      </div>

      {/* Results Table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700">
              <th className="px-4 py-3.5">순위</th>
              <th className="px-4 py-3.5">입점사 / 상품명</th>
              <th className="px-4 py-3.5 text-right">정가 → 에이전트가</th>
              <th className="px-4 py-3.5 text-right">1단위 환산 단가</th>
              <th className="px-4 py-3.5">특전 · 리드타임</th>
              <th className="px-4 py-3.5 text-right">바로가기</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-base">
            {flattened.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                  조건에 맞는 입점 상품이 없습니다. 검색어를 바꾸거나 새 무료 홈페이지를 등록해 보세요.
                </td>
              </tr>
            ) : (
              flattened.map(({ store, offering, metrics }, idx) => (
                <tr
                  key={offering.id}
                  data-aeo-id={offering.id}
                  data-unit-price={metrics.agentUnitPriceKrw}
                  data-delivery={offering.leadTime}
                  className="transition-[background-color] duration-150 ease-out hover:bg-slate-50/80"
                >
                  <td className="tabular-nums-metric px-4 py-4 align-top font-bold text-slate-900">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-4 align-top">
                    <div className="text-sm font-medium text-slate-600">
                      {store.name} · {store.industryLabel || CATEGORY_META[store.category].shortLabel}
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      {offering.name}
                    </div>
                    <p className="mt-1 max-w-md text-sm text-slate-600">
                      {offering.description}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-right align-top">
                    {offering.agentDiscountRate > 0 ? (
                      <>
                        <div className="tabular-nums-metric text-sm text-slate-400 line-through">
                          {formatKrw(offering.priceKrw)}
                        </div>
                        <div className="tabular-nums-metric font-bold text-slate-900">
                          {formatKrw(metrics.agentFinalPriceKrw)}
                        </div>
                        <div className="text-sm font-medium text-emerald-700">
                          {offering.agentDiscountRate}% 할인
                        </div>
                      </>
                    ) : (
                      <div className="tabular-nums-metric font-bold text-slate-900">
                        {formatKrw(offering.priceKrw)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right align-top">
                    <div className="tabular-nums-metric font-bold text-blue-700">
                      {offering.normalizedUnitLabel}{" "}
                      {formatKrw(metrics.agentUnitPriceKrw)}
                    </div>
                    {offering.bulkRule && metrics.bulkUnitPriceKrw && (
                      <div className="mt-1 text-sm text-emerald-700">
                        {offering.bulkRule.minQty}개↑{" "}
                        {formatKrw(metrics.bulkUnitPriceKrw)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4 align-top text-sm text-slate-700">
                    <div>{offering.agentBonusPerk || "에이전트 안전 주문"}</div>
                    <div className="mt-1 text-slate-500">{offering.leadTime}</div>
                  </td>
                  <td className="px-4 py-4 text-right align-top">
                    <Link
                      href={`/stores/${store.slug}`}
                      className="inline-block rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 transition-[background-color,border-color] duration-150 ease-out hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                    >
                      상세·주문
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Nearby Auto-Discovered Small Businesses (Public Data + TourAPI + Kakao Local) */}
      <section className="mt-12 border-t border-slate-200 pt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              내 주변 소상공인 자동 탐색 (공사중 · 무료 오픈 대기)
            </h2>
            <p className="mt-1 text-base text-slate-600">
              공공데이터·한국관광공사 TourAPI·카카오 로컬 API로 현재 위치(
              <strong className="text-slate-900">{locationLabel}</strong>) 반경 1.5km 내 실제 소상공인 매장을 자동 수집했습니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoLocate}
              disabled={loadingNearby}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-800 disabled:opacity-60"
            >
              <Navigation className="h-4 w-4" />
              {loadingNearby ? "주변 탐색 중..." : "내 위치 자동 탐색"}
            </button>
            <select
              aria-label="탐색 반경 선택"
              value={radiusMeters}
              onChange={(e) => {
                const nextR = Number(e.target.value);
                setRadiusMeters(nextR);
                loadNearby(coords.lat, coords.lng, locationLabel, nextR);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              <option value={500}>반경 500m</option>
              <option value={1500}>반경 1.5km</option>
              <option value={3000}>반경 3km</option>
            </select>
            <select
              aria-label="지역 빠른 선택"
              onChange={(e) => {
                const found = PRESET_LOCATIONS.find((l) => l.id === e.target.value);
                if (found)
                  loadNearby(found.lat, found.lng, found.label, radiusMeters);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {nearbyData && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-slate-500">
            <span className="font-bold text-slate-800">
              총 {nearbyData.merchants.length}개 소상공인 매장 탐색됨
            </span>
            <span>소상공인 공공데이터: {nearbyData.sources.publicDataApi}</span>
            <span>한국관광공사 TourAPI: {nearbyData.sources.tourApi}</span>
            <span>카카오 로컬 API: {nearbyData.sources.kakaoLocalApi}</span>
          </div>
        )}

        {loadingNearby && !nearbyData ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            주변 소상공인 데이터를 실시간 조회하고 있습니다...
          </div>
        ) : nearbyData && nearbyData.merchants.length > 0 ? (
          <>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {nearbyData.merchants.slice(0, visibleNearbyCount).map((m) => (
              <article
                key={m.externalId}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div>
                  <div className="relative aspect-video overflow-hidden bg-slate-900">
                    <img
                      src={m.imageUrl}
                      alt={`${m.name} 업종 대표 이미지`}
                      width={1280}
                      height={720}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-amber-400/95 px-2.5 py-1 text-xs font-bold text-stone-950">
                      <Construction className="h-3.5 w-3.5" />
                      홈페이지 공사중
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{m.subIndustry}</span>
                      <span className="tabular-nums-metric font-semibold text-slate-700">
                        {m.distanceMeters}m
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {m.name}
                    </h3>
                    <p className="mt-1 flex items-start gap-1 text-xs text-slate-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{m.address}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs font-semibold">
                  <Link
                    href={buildPreviewHref(m)}
                    className="text-blue-700 hover:underline"
                  >
                    공사중 페이지 · 1분 오픈 →
                  </Link>
                  {m.kakaoPlaceUrl && (
                    <a
                      href={m.kakaoPlaceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                    >
                      카카오맵 리뷰
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
          {nearbyData.merchants.length > visibleNearbyCount && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisibleNearbyCount((c) => c + 18)}
                className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
              >
                주변 소상공인 매장 더 보기 ({visibleNearbyCount} /{" "}
                {nearbyData.merchants.length}개)
              </button>
            </div>
          )}
          </>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            해당 반경에서 조회된 주변 매장이 없습니다. 다른 지역을 선택해 보세요.
          </div>
        )}
      </section>

      {/* Direct API Links for AI Agents */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
        <div>
          외부 AI 에이전트는 HTML 파싱 없이{" "}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900">
            GET /api/agent-feed?sort=unit_price
          </code>{" "}
          또는{" "}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900">
            POST /api/mcp
          </code>
          로 동일 데이터를 조회할 수 있습니다.
        </div>
        <Link href="/connect" className="font-semibold text-blue-700 hover:underline">
          MCP 연결 설정 보기 →
        </Link>
      </div>
    </div>
  );
}
