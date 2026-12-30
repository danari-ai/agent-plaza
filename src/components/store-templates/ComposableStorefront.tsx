"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  ImageIcon,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  CATEGORY_META,
  calculateOrderQuote,
  computeOfferingMetrics,
  formatKrw,
  type Store,
} from "@/lib/types";
import {
  FONT_MOOD_LABELS,
  HERO_LAYOUT_LABELS,
  PALETTES,
  SURFACE_STYLE_LABELS,
  buildDefaultBrandDna,
  remixBrandDna,
  type BrandDna,
} from "@/lib/design/brand-dna";
import { StoreOrderPanel } from "@/app/stores/[slug]/StoreOrderPanel";
import { StoreTabsShell } from "./StoreTabsShell";

interface ComposableStorefrontProps {
  store: Store;
  geoSummary: string;
  faqs: Array<{ question: string; answer: string }>;
}

export function ComposableStorefront({
  store,
  geoSummary,
  faqs,
}: ComposableStorefrontProps) {
  const initialDna: BrandDna =
    store.brandDna ??
    buildDefaultBrandDna({
      slug: store.slug,
      name: store.name,
      category: store.category,
      summary: store.summary,
    });

  const [dna, setDna] = useState<BrandDna>(initialDna);
  const [coverUrl, setCoverUrl] = useState<string>(
    store.coverImageUrl || "/images/stores/spotreels-saas.svg"
  );
  const [gallery, setGallery] = useState<string[]>(
    store.galleryImages && store.galleryImages.length > 0
      ? store.galleryImages
      : [store.coverImageUrl || "/images/stores/spotreels-saas.svg"]
  );
  const [pixabayCandidates, setPixabayCandidates] = useState<string[]>([]);
  const [pixabayIdx, setPixabayIdx] = useState(0);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const palette = PALETTES[dna.paletteId];

  const leadOffering = store.offerings[0];
  const bestOffering = store.offerings
    .map((o) => ({ o, m: computeOfferingMetrics(o) }))
    .sort((a, b) => a.m.agentUnitPriceKrw - b.m.agentUnitPriceKrw)[0];

  const radiusClass =
    dna.surfaceStyle === "sharp-editorial"
      ? "rounded-sm"
      : dna.surfaceStyle === "contrast-block"
        ? "rounded-xl border-2"
        : "rounded-2xl";

  const headingFontStyle =
    dna.fontMood === "editorial-serif"
      ? { fontFamily: "var(--font-noto-serif-kr), serif" }
      : undefined;

  const headingWeightClass =
    dna.fontMood === "bold-poster"
      ? "font-extrabold tracking-[-0.04em]"
      : dna.fontMood === "editorial-serif"
        ? "font-bold tracking-[-0.015em]"
        : "font-bold tracking-[-0.025em]";

  function handleRemix() {
    setDna((prev) => remixBrandDna(prev, 1));
    setIsDirty(true);
    setSavedNotice(false);
  }

  async function handleSwapPixabayPhoto() {
    if (pixabayCandidates.length > 1) {
      const nextIdx = (pixabayIdx + 1) % pixabayCandidates.length;
      setPixabayIdx(nextIdx);
      setCoverUrl(pixabayCandidates[nextIdx]);
      setIsDirty(true);
      setSavedNotice(false);
      return;
    }

    setLoadingPhoto(true);
    try {
      const q = encodeURIComponent(`${store.name} ${store.summary}`);
      const res = await fetch(
        `/api/cover-image?q=${q}&category=${store.category}`
      );
      const data = await res.json();
      const urls: string[] = Array.isArray(data.candidates)
        ? data.candidates
            .map((c: { url?: string }) => c.url)
            .filter((u: unknown): u is string => typeof u === "string")
        : data.imageUrl
          ? [data.imageUrl]
          : [];

      if (urls.length > 0) {
        setPixabayCandidates(urls);
        const startIdx = urls[0] === coverUrl && urls.length > 1 ? 1 : 0;
        setPixabayIdx(startIdx);
        setCoverUrl(urls[startIdx]);
        setGallery(urls);
        setIsDirty(true);
        setSavedNotice(false);
      }
    } finally {
      setLoadingPhoto(false);
    }
  }

  async function handleSaveDesign() {
    setSaving(true);
    try {
      const res = await fetch(`/api/stores/${store.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandDna: dna,
          accentColor: palette.accent,
          coverImageUrl: coverUrl,
          galleryImages: gallery,
          coverImageSource: "pixabay",
        }),
      });
      if (res.ok) {
        setIsDirty(false);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2600);
      }
    } finally {
      setSaving(false);
    }
  }

  const bulkTiers =
    store.category === "wholesale" && leadOffering
      ? [1, 3, leadOffering.bulkRule?.minQty ?? 5, 10].filter(
          (v, i, arr) => arr.indexOf(v) === i
        )
      : [];

  // Shared 4-tab content sections styled dynamically by BrandDna tokens
  const homeSection = (
    <section
      className={`border p-6 ${radiusClass}`}
      style={{
        backgroundColor: palette.cardBg,
        borderColor: palette.cardBorder,
      }}
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5" style={{ color: palette.accent }} />
        <h2
          className={`text-xl ${headingWeightClass}`}
          style={{ ...headingFontStyle, color: palette.pageText }}
        >
          브랜드 스토리 & 핵심 특전
        </h2>
      </div>
      <p className="mt-3 text-base" style={{ color: palette.mutedText }}>
        {dna.brandStory}
      </p>

      {store.specialPerks.length > 0 && (
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {store.specialPerks.map((perk, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2 border p-3.5 text-sm font-medium ${radiusClass}`}
              style={{
                backgroundColor: palette.subtleBg,
                borderColor: palette.cardBorder,
                color: palette.pageText,
              }}
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: palette.accent }}
              />
              <span>{perk}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const menuSection = (
    <div className="space-y-8">
      <section>
        <h2
          className={`text-xl ${headingWeightClass}`}
          style={{ ...headingFontStyle, color: palette.pageText }}
        >
          {store.category === "saas"
            ? "메뉴 · 크레딧 및 플랜 요금표"
            : store.category === "local_dining"
              ? "메뉴 · 코스 및 단체 예약 단가"
              : "메뉴 · 1단위 환산 단가 및 공급 스펙표"}
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {store.offerings.map((o) => {
            const m = computeOfferingMetrics(o);
            return (
              <article
                key={o.id}
                data-aeo-id={o.id}
                data-unit-price={m.agentUnitPriceKrw}
                data-delivery={o.leadTime}
                className={`flex flex-col justify-between border p-5 ${radiusClass}`}
                style={{
                  backgroundColor: palette.cardBg,
                  borderColor: palette.cardBorder,
                }}
              >
                <div>
                  <h3
                    className="text-lg font-bold"
                    style={{ ...headingFontStyle, color: palette.pageText }}
                  >
                    {o.name}
                  </h3>
                  <p
                    className="mt-1.5 text-sm"
                    style={{ color: palette.mutedText }}
                  >
                    {o.description}
                  </p>
                </div>

                <div
                  className="mt-4 border-t pt-4"
                  style={{ borderColor: palette.cardBorder }}
                >
                  {o.agentDiscountRate > 0 && (
                    <div
                      className="tabular-nums-metric text-sm line-through"
                      style={{ color: palette.mutedText }}
                    >
                      정가 {formatKrw(o.priceKrw)}
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className="tabular-nums-metric text-xl font-bold"
                      style={{ color: palette.pageText }}
                    >
                      {formatKrw(m.agentFinalPriceKrw)}
                    </span>
                    <span
                      className="tabular-nums-metric text-sm font-bold"
                      style={{ color: palette.accent }}
                    >
                      {o.normalizedUnitLabel} {formatKrw(m.agentUnitPriceKrw)}
                    </span>
                  </div>
                  <div
                    className="mt-2 flex items-center gap-1.5 text-xs"
                    style={{ color: palette.mutedText }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>{o.leadTime}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {bulkTiers.length > 0 && leadOffering && (
        <section
          className={`border p-6 ${radiusClass}`}
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
          }}
        >
          <h3
            className={`text-lg ${headingWeightClass}`}
            style={{ ...headingFontStyle, color: palette.pageText }}
          >
            수량별 대량 할인 구간표 ({leadOffering.name})
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b font-semibold"
                  style={{
                    borderColor: palette.cardBorder,
                    color: palette.mutedText,
                  }}
                >
                  <th className="py-2.5 pr-4">발주 수량</th>
                  <th className="py-2.5 px-4 text-right">총 결제액</th>
                  <th className="py-2.5 pl-4 text-right">
                    {leadOffering.normalizedUnitLabel} 최종 단가
                  </th>
                </tr>
              </thead>
              <tbody
                className="divide-y"
                style={{ borderColor: palette.cardBorder }}
              >
                {bulkTiers.map((qty) => {
                  const q = calculateOrderQuote(leadOffering, qty);
                  return (
                    <tr key={qty}>
                      <td
                        className="tabular-nums-metric py-2.5 pr-4 font-semibold"
                        style={{ color: palette.pageText }}
                      >
                        {qty} × {leadOffering.unitLabel}
                      </td>
                      <td
                        className="tabular-nums-metric py-2.5 px-4 text-right font-bold"
                        style={{ color: palette.pageText }}
                      >
                        {formatKrw(q.finalAmountKrw)}
                      </td>
                      <td
                        className="tabular-nums-metric py-2.5 pl-4 text-right font-bold"
                        style={{ color: palette.accent }}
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
      <section
        className={`border p-6 ${radiusClass}`}
        style={{
          backgroundColor: palette.cardBg,
          borderColor: palette.cardBorder,
        }}
      >
        <h2
          className={`text-xl ${headingWeightClass}`}
          style={{ ...headingFontStyle, color: palette.pageText }}
        >
          사업장 정보 · 이용 안내 및 MCP 규격
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div
            className={`p-4 ${radiusClass}`}
            style={{ backgroundColor: palette.subtleBg }}
          >
            <dt style={{ color: palette.mutedText }}>위치 · 제공 조건</dt>
            <dd
              className="mt-1 font-semibold"
              style={{ color: palette.pageText }}
            >
              {store.regionOrDelivery}
            </dd>
          </div>
          <div
            className={`p-4 ${radiusClass}`}
            style={{ backgroundColor: palette.subtleBg }}
          >
            <dt style={{ color: palette.mutedText }}>연락처 · 업종</dt>
            <dd
              className="mt-1 font-semibold"
              style={{ color: palette.pageText }}
            >
              <span className="tabular-nums-metric">{store.contactPhone}</span> ·{" "}
              {CATEGORY_META[store.category].label}
            </dd>
          </div>
        </dl>

        <div
          className={`mt-4 border p-4 font-mono text-xs ${radiusClass}`}
          style={{
            backgroundColor: palette.isDarkPage ? "#020617" : "#0F172A",
            borderColor: palette.cardBorder,
            color: "#E2E8F0",
          }}
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-emerald-400">
            <Terminal className="h-3.5 w-3.5" />
            Remote MCP Order Target
          </div>
          <code>
            {`create_agent_order({ storeSlug: "${store.slug}", offeringId: "${leadOffering?.id}" })`}
          </code>
        </div>
      </section>

      <section>
        <h2
          className={`text-xl ${headingWeightClass}`}
          style={{ ...headingFontStyle, color: palette.pageText }}
        >
          자주 묻는 질문
        </h2>
        <dl
          className={`mt-4 divide-y border ${radiusClass}`}
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
          }}
        >
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-5">
              <dt
                className="text-base font-bold"
                style={{ color: palette.pageText }}
              >
                Q. {faq.question}
              </dt>
              <dd className="mt-2 text-base" style={{ color: palette.mutedText }}>
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );

  return (
    <div
      style={{
        backgroundColor: palette.pageBg,
        color: palette.pageText,
      }}
    >
      {/* Compact AI Brand DNA Remix Studio Bar */}
      <div className="border-b border-slate-800 bg-slate-950 text-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-white">Brand DNA:</span>
            <span>{HERO_LAYOUT_LABELS[dna.heroLayout]}</span>
            <span className="text-slate-600">·</span>
            <span>{palette.label}</span>
            <span className="text-slate-600">·</span>
            <span>{FONT_MOOD_LABELS[dna.fontMood]}</span>
            <span className="text-slate-600">·</span>
            <span>{SURFACE_STYLE_LABELS[dna.surfaceStyle]}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loadingPhoto}
              onClick={handleSwapPixabayPhoto}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-white/20 disabled:opacity-60 sm:text-sm"
            >
              <ImageIcon className="h-3.5 w-3.5 text-sky-300" />
              {loadingPhoto ? "사진 검색 중..." : "Pixabay 배경 교체"}
            </button>
            <button
              type="button"
              onClick={handleRemix}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-white/20 sm:text-sm"
            >
              <Shuffle className="h-3.5 w-3.5" />
              다른 개성으로 리믹스
            </button>
            {isDirty && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDesign}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-emerald-500 disabled:opacity-60 sm:text-sm"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "저장 중..." : "이 디자인 저장"}
              </button>
            )}
            {savedNotice && (
              <span className="font-semibold text-emerald-400">
                저장 완료!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* HERO ARCHITECTURE 1: Full-Bleed Magazine Poster */}
      {dna.heroLayout === "full-bleed-poster" && (
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <img
            src={coverUrl}
            alt={`${store.name} 대표 배경`}
            width={1280}
            height={720}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(10,15,25,0.65) 0%, rgba(10,15,25,0.88) 100%)",
            }}
          />
          <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
            <nav aria-label="경로" className="mb-5 text-sm text-white/75">
              <Link href="/plaza" className="hover:text-white">
                통합 에이전트 광장
              </Link>{" "}
              / <span className="text-white">{store.name}</span>
            </nav>
            <h1
              className={`text-4xl leading-tight sm:text-6xl ${headingWeightClass}`}
              style={headingFontStyle}
            >
              {store.name}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
              {dna.slogan}
            </p>
            <p
              data-geo-summary="true"
              className={`mx-auto mt-6 max-w-3xl bg-white/10 px-5 py-4 text-left text-sm text-white/95 backdrop-blur-sm sm:text-base ${radiusClass}`}
              style={{ borderLeft: `4px solid ${palette.accent}` }}
            >
              {geoSummary}
            </p>
          </div>
        </section>
      )}

      {/* HERO ARCHITECTURE 2: Modern Bento Grid */}
      {dna.heroLayout === "bento-grid" && (
        <section style={{ background: palette.heroBg, color: palette.heroText }}>
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <nav aria-label="경로" className="mb-5 text-sm opacity-75">
              <Link href="/plaza" className="hover:opacity-100">
                통합 에이전트 광장
              </Link>{" "}
              / <span>{store.name}</span>
            </nav>
            <div className="grid gap-4 lg:grid-cols-12">
              <div
                className={`flex flex-col justify-between border border-white/15 bg-white/5 p-7 backdrop-blur-xs lg:col-span-7 ${radiusClass}`}
              >
                <div>
                  <h1
                    className={`text-3xl leading-tight sm:text-5xl ${headingWeightClass}`}
                    style={headingFontStyle}
                  >
                    {store.name}
                  </h1>
                  <p
                    className="mt-3 text-base sm:text-lg"
                    style={{ color: palette.heroMuted }}
                  >
                    {dna.slogan}
                  </p>
                </div>
                <p
                  data-geo-summary="true"
                  className={`mt-6 bg-black/25 p-4 text-sm sm:text-base ${radiusClass}`}
                  style={{ borderLeft: `4px solid ${palette.accent}` }}
                >
                  {geoSummary}
                </p>
              </div>

              <div className="grid gap-4 lg:col-span-5">
                <div
                  className={`overflow-hidden border border-white/15 bg-black/20 ${radiusClass}`}
                >
                  <img
                    src={coverUrl}
                    alt={`${store.name} 대표 비주얼`}
                    width={1280}
                    height={720}
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div
                    className={`border border-white/15 bg-white/10 p-4 ${radiusClass}`}
                  >
                    <div className="text-xs opacity-75">최저 1단위 단가</div>
                    <div className="tabular-nums-metric mt-1 text-lg font-bold">
                      {bestOffering.o.normalizedUnitLabel}{" "}
                      {formatKrw(bestOffering.m.agentUnitPriceKrw)}
                    </div>
                  </div>
                  <div
                    className={`border border-white/15 bg-white/10 p-4 ${radiusClass}`}
                  >
                    <div className="text-xs opacity-75">신뢰도 · 에스크로</div>
                    <div className="tabular-nums-metric mt-1 text-lg font-bold">
                      {store.trustScore}점 인증
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* HERO ARCHITECTURE 3: Bold Editorial Colorblock Poster */}
      {dna.heroLayout === "editorial-colorblock" && (
        <section style={{ background: palette.heroBg, color: palette.heroText }}>
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14">
            <nav aria-label="경로" className="mb-6 text-sm opacity-80">
              <Link href="/plaza" className="hover:opacity-100">
                통합 에이전트 광장
              </Link>{" "}
              / <span>{store.name}</span>
            </nav>

            <h1
              className={`max-w-4xl text-4xl leading-[1.08] sm:text-6xl ${headingWeightClass}`}
              style={headingFontStyle}
            >
              {store.name}
            </h1>
            <p
              className="mt-4 max-w-3xl text-lg sm:text-xl"
              style={{ color: palette.heroMuted }}
            >
              {dna.slogan}
            </p>

            <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
              <div
                className={`overflow-hidden border border-white/20 lg:col-span-7 ${radiusClass}`}
              >
                <img
                  src={coverUrl}
                  alt={`${store.name} 대표 사진`}
                  width={1280}
                  height={720}
                  className="aspect-video h-full w-full object-cover"
                />
              </div>
              <div
                className={`flex flex-col justify-between border border-white/20 bg-black/20 p-6 lg:col-span-5 ${radiusClass}`}
              >
                <p data-geo-summary="true" className="text-base leading-relaxed">
                  {geoSummary}
                </p>
                <dl className="mt-6 space-y-2 border-t border-white/15 pt-4 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 opacity-80" />
                    <dd>{store.regionOrDelivery}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 opacity-80" />
                    <dd className="tabular-nums-metric">{store.contactPhone}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* HERO ARCHITECTURE 4: Split Showcase */}
      {dna.heroLayout === "split-showcase" && (
        <section style={{ background: palette.heroBg, color: palette.heroText }}>
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-14 sm:pt-12">
            <nav aria-label="경로" className="mb-6 text-sm opacity-75">
              <Link href="/plaza" className="hover:opacity-100">
                통합 에이전트 광장
              </Link>{" "}
              / <span>{store.name}</span>
            </nav>

            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h1
                  className={`text-3xl leading-tight sm:text-5xl ${headingWeightClass}`}
                  style={headingFontStyle}
                >
                  {store.name}
                </h1>
                <p
                  className="mt-3 text-base"
                  style={{ color: palette.heroMuted }}
                >
                  {dna.slogan}
                </p>
                <p
                  data-geo-summary="true"
                  className={`mt-5 bg-white/10 px-5 py-4 text-base backdrop-blur-xs ${radiusClass}`}
                  style={{ borderLeft: `4px solid ${palette.accent}` }}
                >
                  {geoSummary}
                </p>
                <dl className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm opacity-90">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    <dd>{CATEGORY_META[store.category].label}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-4 w-4" />
                    <dd className="tabular-nums-metric">{store.contactPhone}</dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6">
                <div
                  className={`overflow-hidden border border-white/20 shadow-2xl ${radiusClass}`}
                >
                  <img
                    src={coverUrl}
                    alt={`${store.name} 공식 대표 이미지`}
                    width={1280}
                    height={720}
                    className="aspect-video w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Naver Place Style 4-Tab Bar + Photo Gallery Lightbox + Order Panel */}
      <StoreTabsShell
        variant={palette.tabVariant}
        accentColor={palette.accent}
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
