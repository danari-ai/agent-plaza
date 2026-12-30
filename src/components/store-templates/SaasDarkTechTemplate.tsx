import Link from "next/link";
import { Check, Cpu, Globe, Phone, Sparkles, Terminal } from "lucide-react";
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

export function SaasDarkTechTemplate({
  store,
  geoSummary,
  faqs,
}: TemplateProps) {
  const accent = store.accentColor || "#4F46E5";
  const coverUrl = store.coverImageUrl || "/images/stores/spotreels-saas.svg";
  const gallery =
    store.galleryImages && store.galleryImages.length > 0
      ? store.galleryImages
      : [coverUrl];

  const homeSection = (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
      <div className="flex items-center gap-2 text-white">
        <Sparkles className="h-5 w-5 text-indigo-400" />
        <h2 className="text-xl font-bold">라이브 워크플로우 & 핵심 특전</h2>
      </div>
      <p className="mt-2 text-base text-slate-300">{store.summary}</p>

      {store.specialPerks.length > 0 && (
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {store.specialPerks.map((perk, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-sm text-slate-200"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const menuSection = (
    <section>
      <h2 className="text-xl font-bold text-white">메뉴 · 크레딧 요금표</h2>
      <p className="mt-1 text-base text-slate-400">
        모든 요금은 1단위 환산 단가와 에이전트 상시 할인율이 투명하게 반영됩니다.
      </p>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {store.offerings.map((o, idx) => {
          const m = computeOfferingMetrics(o);
          const isFeatured = idx === store.offerings.length - 1;
          return (
            <article
              key={o.id}
              data-aeo-id={o.id}
              data-unit-price={m.agentUnitPriceKrw}
              data-delivery={o.leadTime}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                isFeatured
                  ? "border-indigo-500/70 bg-slate-900"
                  : "border-slate-800 bg-slate-900/60"
              }`}
            >
              <div>
                <h3 className="text-lg font-bold text-white">{o.name}</h3>
                <p className="mt-2 text-sm text-slate-300">{o.description}</p>

                <div className="mt-5 border-t border-slate-800 pt-4">
                  {o.agentDiscountRate > 0 && (
                    <div className="tabular-nums-metric text-sm text-slate-400 line-through">
                      정가 {formatKrw(o.priceKrw)}
                    </div>
                  )}
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="tabular-nums-metric text-2xl font-bold text-white">
                      {formatKrw(m.agentFinalPriceKrw)}
                    </span>
                    <span className="text-sm text-slate-400">/ {o.unitLabel}</span>
                  </div>
                  <div className="tabular-nums-metric mt-1 text-sm font-semibold text-emerald-400">
                    환산 단가: {o.normalizedUnitLabel}{" "}
                    {formatKrw(m.agentUnitPriceKrw)}
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-3 text-sm text-slate-400">
                <div>{o.leadTime}</div>
                {o.agentBonusPerk && (
                  <div className="mt-1 font-medium text-indigo-300">
                    {o.agentBonusPerk}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  const infoSection = (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="text-xl font-bold text-white">서비스 정보 & MCP 연동 규격</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-slate-950/70 p-4">
            <dt className="text-slate-400">제공 방식</dt>
            <dd className="mt-1 font-medium text-white">{store.regionOrDelivery}</dd>
          </div>
          <div className="rounded-xl bg-slate-950/70 p-4">
            <dt className="text-slate-400">운영자 연락처</dt>
            <dd className="tabular-nums-metric mt-1 font-medium text-white">
              {store.contactPhone}
              {store.contactEmail ? ` · ${store.contactEmail}` : ""}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-sm text-slate-300">
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            MCP Direct Call Spec
          </div>
          <code>
            {`tools/call → create_agent_order({ storeSlug: "${store.slug}", offeringId: "${store.offerings[0]?.id}" })`}
          </code>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">자주 묻는 질문</h2>
        <dl className="mt-4 divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/70">
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-5">
              <dt className="text-base font-bold text-white">
                Q. {faq.question}
              </dt>
              <dd className="mt-2 text-base text-slate-300">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );

  return (
    <div className="bg-[#070B18] text-slate-100">
      {/* Dark Tech Full-Bleed Hero */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at 75% 25%, ${accent}, transparent 58%)`,
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-14 sm:pt-12">
          <nav aria-label="경로" className="mb-6 text-sm text-slate-400">
            <Link href="/plaza" className="hover:text-white">
              통합 에이전트 광장
            </Link>{" "}
            / <span className="text-slate-100">{store.name}</span>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                {store.name}
              </h1>
              <p
                data-geo-summary="true"
                className="mt-5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-5 py-4 text-base text-slate-200"
                style={{ borderLeftWidth: "4px", borderLeftColor: accent }}
              >
                {geoSummary}
              </p>

              <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
                <div className="flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-indigo-400" />
                  <dd>{CATEGORY_META[store.category].label}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-emerald-400" />
                  <dd>{store.regionOrDelivery}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <dd className="tabular-nums-metric">{store.contactPhone}</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
                <img
                  src={coverUrl}
                  alt={`${store.name} 서비스 대표 화면`}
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
        variant="dark"
        accentColor={accent}
        storeName={store.name}
        galleryImages={gallery}
        homeSection={homeSection}
        menuSection={menuSection}
        infoSection={infoSection}
        sidebar={
          <div className="text-slate-900">
            <StoreOrderPanel store={store} />
          </div>
        }
      />
    </div>
  );
}
