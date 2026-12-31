import Link from "next/link";
import { PackageCheck, Phone, ShieldCheck, Truck } from "lucide-react";
import {
  CATEGORY_META,
  calculateOrderQuote,
  computeOfferingMetrics,
  formatKrw,
  type Store,
} from "@/lib/types";
import { StoreOrderPanel } from "@/app/stores/[slug]/StoreOrderPanel";
import { StoreTabsShell } from "./StoreTabsShell";

interface TemplateProps {
  store: Store;
  geoSummary: string;
  faqs: Array<{ question: string; answer: string }>;
}

export function B2bTrustSpecTemplate({
  store,
  geoSummary,
  faqs,
}: TemplateProps) {
  const accent = store.accentColor || "#1D4ED8";
  const coverUrl = store.coverImageUrl || "/images/stores/default-wholesale.jpg";
  const gallery =
    store.galleryImages && store.galleryImages.length > 0
      ? store.galleryImages
      : [coverUrl];
  const leadOffering = store.offerings[0];

  const bulkTiers = leadOffering
    ? [1, 3, leadOffering.bulkRule?.minQty ?? 5, 10].filter(
        (v, i, arr) => arr.indexOf(v) === i
      )
    : [];

  const homeSection = (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-2">
        <PackageCheck className="h-5 w-5" style={{ color: accent }} />
        <h2 className="text-xl font-bold text-slate-900">공급사 소개 및 출고 원칙</h2>
      </div>
      <p className="mt-2 text-base text-slate-600">{store.summary}</p>
      {store.specialPerks.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {store.specialPerks.map((perk, idx) => (
            <li
              key={idx}
              className="rounded-lg border border-blue-100 bg-blue-50/50 p-3.5 text-sm font-medium text-slate-800"
            >
              {perk}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const menuSection = (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-bold text-slate-900">
          메뉴 · 1단위 환산 단가 및 공급 스펙표
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-blue-50/70 text-sm font-semibold text-slate-800">
                <th className="px-4 py-3.5">품목 및 규격</th>
                <th className="px-4 py-3.5 text-right">공급가</th>
                <th className="px-4 py-3.5 text-right">1단위 환산 단가</th>
                <th className="px-4 py-3.5">출고 리드타임</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base">
              {store.offerings.map((o) => {
                const m = computeOfferingMetrics(o);
                return (
                  <tr
                    key={o.id}
                    data-aeo-id={o.id}
                    data-unit-price={m.agentUnitPriceKrw}
                    data-delivery={o.leadTime}
                  >
                    <td className="px-4 py-4 align-top">
                      <div className="font-semibold text-slate-900">{o.name}</div>
                      <p className="mt-1 text-sm text-slate-600">
                        {o.description}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div className="tabular-nums-metric font-bold text-slate-900">
                        {formatKrw(m.agentFinalPriceKrw)}
                      </div>
                      <div className="text-sm text-slate-500">{o.unitLabel}</div>
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div
                        className="tabular-nums-metric font-bold"
                        style={{ color: accent }}
                      >
                        {o.normalizedUnitLabel} {formatKrw(m.agentUnitPriceKrw)}
                      </div>
                      {o.bulkRule && m.bulkUnitPriceKrw && (
                        <div className="mt-1 text-sm font-medium text-emerald-700">
                          {o.bulkRule.minQty}개↑ {formatKrw(m.bulkUnitPriceKrw)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-slate-700">
                      {o.leadTime}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {leadOffering && (
        <section className="rounded-xl border border-blue-200/80 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            수량별 대량 할인 구간표 ({leadOffering.name})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            AI 에이전트 또는 홈페이지에서 수량을 입력하면 아래 대량 할인 단가가 자동 적용됩니다.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                  <th className="px-4 py-3">발주 수량</th>
                  <th className="px-4 py-3 text-right">총 결제액</th>
                  <th className="px-4 py-3 text-right">절감액</th>
                  <th className="px-4 py-3 text-right">
                    {leadOffering.normalizedUnitLabel} 최종 단가
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bulkTiers.map((qty) => {
                  const q = calculateOrderQuote(leadOffering, qty);
                  const saved = q.agentDiscountKrw + q.bulkDiscountKrw;
                  const isBulkActive = q.bulkDiscountKrw > 0;
                  return (
                    <tr
                      key={qty}
                      className={isBulkActive ? "bg-emerald-50/50" : ""}
                    >
                      <td className="tabular-nums-metric px-4 py-3 font-semibold text-slate-900">
                        {qty} × {leadOffering.unitLabel}
                      </td>
                      <td className="tabular-nums-metric px-4 py-3 text-right font-bold text-slate-900">
                        {formatKrw(q.finalAmountKrw)}
                      </td>
                      <td className="tabular-nums-metric px-4 py-3 text-right font-medium text-emerald-700">
                        {saved > 0 ? `-${formatKrw(saved)}` : "-"}
                      </td>
                      <td
                        className="tabular-nums-metric px-4 py-3 text-right font-bold"
                        style={{ color: isBulkActive ? "#047857" : accent }}
                      >
                        {formatKrw(q.effectiveUnitPriceKrw)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );

  const infoSection = (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">사업장 및 배송·정산 정보</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="font-semibold text-slate-500">출고 및 배송 조건</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {store.regionOrDelivery}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="font-semibold text-slate-500">담당자 연락처</dt>
            <dd className="tabular-nums-metric mt-1 font-medium text-slate-900">
              {store.contactPhone}
              {store.contactEmail ? ` · ${store.contactEmail}` : ""}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="text-xl font-bold text-slate-900">자주 묻는 질문</h2>
        <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-5">
              <dt className="text-base font-bold text-slate-900">
                Q. {faq.question}
              </dt>
              <dd className="mt-2 text-base text-slate-600">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );

  return (
    <div className="bg-[#F8FAFC] text-slate-900">
      {/* High-Trust Blue/Slate B2B Hero */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-14 sm:pt-12">
          <nav aria-label="경로" className="mb-6 text-sm text-sky-200/80">
            <Link href="/plaza" className="hover:text-white">
              통합 에이전트 광장
            </Link>{" "}
            / <span className="text-white">{store.name}</span>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                {store.name}
              </h1>
              <p
                data-geo-summary="true"
                className="mt-5 rounded-xl border border-sky-400/30 bg-white/10 px-5 py-4 text-base text-slate-100 backdrop-blur-xs"
                style={{ borderLeftWidth: "4px", borderLeftColor: accent }}
              >
                {geoSummary}
              </p>

              <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-sky-100">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <dd>
                    {CATEGORY_META[store.category].label} · 신뢰도{" "}
                    <strong className="tabular-nums-metric">
                      {store.trustScore}점
                    </strong>
                  </dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-sky-300" />
                  <dd>{store.regionOrDelivery}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-sky-300" />
                  <dd className="tabular-nums-metric">{store.contactPhone}</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
                <img
                  src={coverUrl}
                  alt={`${store.name} 도매 상품 및 출고 현장`}
                  width={1280}
                  height={720}
                  className="aspect-video w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <StoreTabsShell
        variant="light"
        accentColor={accent}
        storeName={store.name}
        galleryImages={gallery}
        homeSection={homeSection}
        menuSection={menuSection}
        infoSection={infoSection}
        sidebar={<StoreOrderPanel store={store} />}
      />
    </div>
  );
}
