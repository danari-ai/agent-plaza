import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Store as StoreIcon, Terminal } from "lucide-react";
import { plazaRepo } from "@/lib/db/json-store";
import {
  CATEGORY_META,
  TEMPLATE_META,
  computeOfferingMetrics,
  formatKrw,
  getDefaultCoverForCategory,
  getDefaultTemplateForCategory,
} from "@/lib/types";
import { AeoJsonLd } from "@/components/AeoJsonLd";
import { buildPlazaJsonLd } from "@/lib/aeo/generators";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const stores = await plazaRepo.getAllStores();
  const orders = await plazaRepo.getAllOrders();
  const totalOfferings = stores.reduce((acc, s) => acc + s.offerings.length, 0);
  const jsonLd = buildPlazaJsonLd(stores);

  return (
    <>
      <AeoJsonLd data={jsonLd} />

      {/* Full-width centered architectural hero — no 50/50 split, no bottom KPI strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pb-20 sm:pt-24">
          <h1 className="mx-auto max-w-4xl text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-slate-900 sm:text-6xl">
            1분 무료 홈페이지로 AI 비서가 직접 주문하는 가게를 만드세요
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base text-slate-600">
            상호명과 단가표만 입력하면 공식 홈페이지, Schema.org 구조화 데이터, 원격 MCP 서버가 즉시 연결되어 Claude·ChatGPT·Gemini가 실시간 비교 후 에스크로 주문을 접수합니다.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/builder"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3.5 text-base font-semibold text-white transition-[background-color,transform] duration-150 ease-out hover:bg-blue-800 active:scale-[0.99]"
            >
              1분 만에 무료 홈페이지 만들기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Live Visual Storefront Showcase + Unit Price Table */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              업종별 자동 완성된 입점사 홈페이지 & 실시간 단가표
            </h2>
            <p className="mt-1 text-base text-slate-600">
              현재 {stores.length}개 입점사의 {totalOfferings}개 상품이 프리미엄 홈페이지와 원격 MCP에 실시간 동기화되어 있습니다.
            </p>
          </div>
          <Link
            href="/plaza"
            className="text-sm font-semibold text-blue-700 transition-[color] duration-150 ease-out hover:text-blue-900"
          >
            통합 광장 전체 비교하기 →
          </Link>
        </div>

        {/* Visual Storefront Cards */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {stores.slice(0, 3).map((store) => {
            const best = store.offerings
              .map((o) => ({ o, m: computeOfferingMetrics(o) }))
              .sort((a, b) => a.m.agentUnitPriceKrw - b.m.agentUnitPriceKrw)[0];
            const tpl =
              store.themeTemplate ?? getDefaultTemplateForCategory(store.category);
            const cover =
              store.coverImageUrl || getDefaultCoverForCategory(store.category);

            return (
              <Link
                key={store.id}
                href={`/stores/${store.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-400"
              >
                <div className="aspect-video overflow-hidden bg-slate-900">
                  <img
                    src={cover}
                    alt={`${store.name} 공식 홈페이지 대표 이미지`}
                    width={1280}
                    height={720}
                    className="h-full w-full object-cover transition-[transform] duration-200 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
                    <span>{store.industryLabel || CATEGORY_META[store.category].shortLabel}</span>
                    <span>{TEMPLATE_META[tpl].name}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900 group-hover:text-blue-700">
                    {store.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {store.summary}
                  </p>
                  <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                    <span className="text-sm text-slate-600">{best.o.name}</span>
                    <span className="tabular-nums-metric text-base font-bold text-emerald-700">
                      {best.o.normalizedUnitLabel}{" "}
                      {formatKrw(best.m.agentUnitPriceKrw)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700">
                <th className="px-4 py-3.5">입점사 및 업종</th>
                <th className="px-4 py-3.5">대표 상품·서비스</th>
                <th className="px-4 py-3.5 text-right">1단위 환산 단가</th>
                <th className="px-4 py-3.5">에이전트 혜택 및 조건</th>
                <th className="px-4 py-3.5 text-right">공식 페이지</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base">
              {stores.map((store) => {
                const best = store.offerings
                  .map((o) => ({ o, m: computeOfferingMetrics(o) }))
                  .sort((a, b) => a.m.agentUnitPriceKrw - b.m.agentUnitPriceKrw)[0];

                return (
                  <tr
                    key={store.id}
                    data-aeo-id={best.o.id}
                    data-unit-price={best.m.agentUnitPriceKrw}
                    data-delivery={best.o.leadTime}
                    className="transition-[background-color] duration-150 ease-out hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-4 align-top">
                      <div className="font-semibold text-slate-900">{store.name}</div>
                      <div className="mt-0.5 text-sm text-slate-600">
                        {store.industryLabel || CATEGORY_META[store.category].shortLabel} · {store.regionOrDelivery}
                      </div>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <div className="font-medium text-slate-900">{best.o.name}</div>
                      <div className="mt-0.5 text-sm text-slate-600">
                        정가 <span className="tabular-nums-metric">{formatKrw(best.o.priceKrw)}</span> / {best.o.unitLabel}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div className="tabular-nums-metric font-bold text-emerald-700">
                        {best.o.normalizedUnitLabel} {formatKrw(best.m.agentUnitPriceKrw)}
                      </div>
                      {best.o.agentDiscountRate > 0 && (
                        <div className="mt-0.5 text-sm text-slate-600">
                          에이전트 {best.o.agentDiscountRate}% 할인 적용
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-slate-700">
                      {best.o.agentBonusPerk || best.o.leadTime}
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <Link
                        href={`/stores/${store.slug}`}
                        className="text-sm font-semibold text-blue-700 hover:underline"
                      >
                        홈페이지 보기
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Operational Flow — 3 crisp pillars separated by hairlines */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            무료 입점부터 AI 발주·사장님 승인까지 한 번에 연결됩니다
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <div className="border-t-2 border-slate-900 pt-5">
              <div className="flex items-center gap-2 text-slate-900">
                <StoreIcon className="h-5 w-5 text-blue-700" />
                <h3 className="text-base font-bold">1분 무료 공식 홈페이지 생성</h3>
              </div>
              <p className="mt-2 text-base text-slate-600">
                개발자 없이 단가와 조건만 입력하면 고유 주소, GEO 핵심 요약, JSON-LD 구조화 데이터가 즉시 배포됩니다.
              </p>
              <Link
                href="/builder"
                className="mt-4 inline-block text-sm font-semibold text-blue-700 hover:underline"
              >
                무료 빌더 열기 →
              </Link>
            </div>

            <div className="border-t-2 border-slate-900 pt-5">
              <div className="flex items-center gap-2 text-slate-900">
                <Terminal className="h-5 w-5 text-blue-700" />
                <h3 className="text-base font-bold">외부 AI 비서 원격 MCP 직결</h3>
              </div>
              <p className="mt-2 text-base text-slate-600">
                Claude·ChatGPT·Gemini에 URL 하나만 등록하면 전 입점사 1단위 최저가 비교와 KYA 한도 검증 주문을 자동 실행합니다.
              </p>
              <Link
                href="/simulator"
                className="mt-4 inline-block text-sm font-semibold text-blue-700 hover:underline"
              >
                라이브 AI 시뮬레이터 실행 →
              </Link>
            </div>

            <div className="border-t-2 border-slate-900 pt-5">
              <div className="flex items-center gap-2 text-slate-900">
                <ShieldCheck className="h-5 w-5 text-blue-700" />
                <h3 className="text-base font-bold">에스크로 예치 & 카톡 원클릭 승인</h3>
              </div>
              <p className="mt-2 text-base text-slate-600">
                결제 대금은 에스크로에 안전 예치되며 사장님이 알림톡 화면에서 수락을 누르는 즉시 정산과 회계 영수증이 발행됩니다.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-block text-sm font-semibold text-blue-700 hover:underline"
              >
                사장님 승인 대시보드 ({orders.length}건) →
              </Link>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-slate-200 pt-6 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              월 고정비 0원 무료 홈페이지
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              KYA 위임 한도 자동 검증 (초과 시 인간 승인 강제)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              세무·회계 영수증 JSON/CSV 자동 발행
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
