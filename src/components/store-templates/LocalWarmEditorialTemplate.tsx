import Link from "next/link";
import { CalendarCheck, Clock, MapPin, Phone, Utensils } from "lucide-react";
import {
  CATEGORY_META,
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

export function LocalWarmEditorialTemplate({
  store,
  geoSummary,
  faqs,
}: TemplateProps) {
  const accent = store.accentColor || "#166534";
  const coverUrl = store.coverImageUrl || "/images/stores/seongsu-banquet.svg";
  const gallery =
    store.galleryImages && store.galleryImages.length > 0
      ? store.galleryImages
      : [coverUrl];

  const homeSection = (
    <section className="rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex items-center gap-2 text-stone-900">
        <Utensils className="h-5 w-5" style={{ color: accent }} />
        <h2 className="text-xl font-bold">공간 소개 및 대표 특전</h2>
      </div>
      <p className="mt-2 text-base text-stone-600">{store.summary}</p>

      {store.specialPerks.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {store.specialPerks.map((perk, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-stone-200 bg-[#FAF7F2] p-4 text-sm font-medium text-stone-800"
            >
              {perk}
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const menuSection = (
    <section>
      <h2 className="text-xl font-bold text-stone-900">
        메뉴 · 코스 및 단체 예약 단가
      </h2>
      <div className="mt-4 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
        {store.offerings.map((o) => {
          const m = computeOfferingMetrics(o);
          return (
            <article
              key={o.id}
              data-aeo-id={o.id}
              data-unit-price={m.agentUnitPriceKrw}
              data-delivery={o.leadTime}
              className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-start"
            >
              <div className="max-w-lg">
                <h3 className="text-lg font-bold text-stone-900">{o.name}</h3>
                <p className="mt-1.5 text-base text-stone-600">
                  {o.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {o.leadTime}
                  </span>
                  {o.agentBonusPerk && (
                    <span className="font-semibold" style={{ color: accent }}>
                      {o.agentBonusPerk}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0 sm:text-right">
                <div className="tabular-nums-metric text-xl font-bold text-stone-900">
                  {formatKrw(m.agentFinalPriceKrw)}
                </div>
                <div className="text-sm text-stone-500">{o.unitLabel}</div>
                <div
                  className="tabular-nums-metric mt-1 text-sm font-semibold"
                  style={{ color: accent }}
                >
                  {o.normalizedUnitLabel} {formatKrw(m.agentUnitPriceKrw)}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  const infoSection = (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2 text-stone-900">
          <CalendarCheck className="h-5 w-5" style={{ color: accent }} />
          <h2 className="text-xl font-bold">매장 정보 · 오시는 길 및 예약 안내</h2>
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-base">
          <div className="rounded-xl bg-[#FAF7F2] p-4">
            <dt className="text-sm font-semibold text-stone-500">위치 및 주차</dt>
            <dd className="mt-1 font-medium text-stone-900">
              {store.regionOrDelivery}
            </dd>
          </div>
          <div className="rounded-xl bg-[#FAF7F2] p-4">
            <dt className="text-sm font-semibold text-stone-500">
              예약 문의 · 업종
            </dt>
            <dd className="mt-1 font-medium text-stone-900">
              <span className="tabular-nums-metric">{store.contactPhone}</span> ·{" "}
              {CATEGORY_META[store.category].label}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="text-xl font-bold text-stone-900">자주 묻는 질문</h2>
        <dl className="mt-4 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-5">
              <dt className="text-base font-bold text-stone-900">
                Q. {faq.question}
              </dt>
              <dd className="mt-2 text-base text-stone-600">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );

  return (
    <div className="bg-[#FAF7F2] text-stone-900">
      {/* Full-Bleed Editorial Hospitality Hero */}
      <section className="relative overflow-hidden bg-[#14261C] text-stone-100">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-14 sm:pt-12">
          <nav aria-label="경로" className="mb-6 text-sm text-stone-300">
            <Link href="/plaza" className="hover:text-white">
              통합 에이전트 광장
            </Link>{" "}
            / <span className="text-amber-200">{store.name}</span>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                {store.name}
              </h1>
              <p
                data-geo-summary="true"
                className="mt-5 rounded-xl bg-white/10 px-5 py-4 text-base text-stone-100 backdrop-blur-xs"
                style={{ borderLeft: `4px solid ${accent}` }}
              >
                {geoSummary}
              </p>

              <div className="mt-6 space-y-2 text-sm text-stone-200">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amber-300" />
                  <span>{store.regionOrDelivery}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-amber-300" />
                  <span className="tabular-nums-metric">{store.contactPhone}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-amber-200/20 shadow-2xl">
                <img
                  src={coverUrl}
                  alt={`${store.name} 매장 공간 및 대표 상차림`}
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
        variant="warm"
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
