"use client";

import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { StoreTabLabels } from "@/lib/types";

export type StoreTabId = string;

export interface CustomStoreTab {
  id: string;
  label: string;
  node: ReactNode;
}

interface StoreTabsShellProps {
  variant: "dark" | "warm" | "light";
  accentColor?: string;
  storeName: string;
  tabLabels?: StoreTabLabels;
  customTabs?: CustomStoreTab[];
  galleryImages: string[];
  homeSection: ReactNode;
  menuSection: ReactNode;
  infoSection: ReactNode;
  sidebar: ReactNode;
}

const VARIANT_STYLES = {
  dark: {
    barBg: "border-slate-800 bg-[#0B1026]/95",
    activeText: "text-white",
    inactiveText: "text-slate-400 hover:text-slate-200",
    underlineFallback: "#6366F1",
    galleryHeading: "text-white",
    gallerySub: "text-slate-400",
    galleryCard: "border-slate-800 bg-slate-900",
  },
  warm: {
    barBg: "border-stone-200 bg-white/95",
    activeText: "text-stone-950",
    inactiveText: "text-stone-500 hover:text-stone-900",
    underlineFallback: "#166534",
    galleryHeading: "text-stone-900",
    gallerySub: "text-stone-600",
    galleryCard: "border-stone-200 bg-white",
  },
  light: {
    barBg: "border-slate-200 bg-white/95",
    activeText: "text-slate-950",
    inactiveText: "text-slate-500 hover:text-slate-900",
    underlineFallback: "#1D4ED8",
    galleryHeading: "text-slate-900",
    gallerySub: "text-slate-600",
    galleryCard: "border-slate-200 bg-white",
  },
} as const;

export function StoreTabsShell({
  variant,
  accentColor,
  storeName,
  tabLabels,
  customTabs = [],
  galleryImages,
  homeSection,
  menuSection,
  infoSection,
  sidebar,
}: StoreTabsShellProps) {
  const [activeTab, setActiveTab] = useState<StoreTabId>("home");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const style = VARIANT_STYLES[variant];
  const underlineColor = accentColor || style.underlineFallback;
  const resolvedLabels: StoreTabLabels = {
    home: tabLabels?.home?.trim() || "홈",
    offerings: tabLabels?.offerings?.trim() || "메뉴",
    photos: tabLabels?.photos?.trim() || "사진",
    info: tabLabels?.info?.trim() || "정보",
  };

  const tabs: Array<{ id: StoreTabId; label: string }> = [
    { id: "home", label: resolvedLabels.home },
    { id: "menu", label: resolvedLabels.offerings },
    { id: "photos", label: `${resolvedLabels.photos} ${galleryImages.length}` },
    { id: "info", label: resolvedLabels.info },
    ...customTabs.map((t) => ({ id: t.id, label: t.label })),
  ];

  const activeCustomTab = customTabs.find((t) => t.id === activeTab);

  const photoGalleryNode = (
    <section id="photos" aria-label={`${storeName} ${resolvedLabels.photos} 갤러리`}>
      <div className="flex items-end justify-between">
        <div>
          <h2 className={`text-xl font-bold ${style.galleryHeading}`}>
            {resolvedLabels.photos} 갤러리
          </h2>
          <p className={`mt-1 text-sm ${style.gallerySub}`}>
            이미지를 클릭하면 큰 화면으로 확인할 수 있습니다.
          </p>
        </div>
        {activeTab === "home" && (
          <button
            type="button"
            onClick={() => setActiveTab("photos")}
            className="text-sm font-semibold underline-offset-4 hover:underline"
            style={{ color: underlineColor }}
          >
            {resolvedLabels.photos} 전체 보기 →
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {galleryImages.map((imgUrl, idx) => (
          <button
            key={`${imgUrl}-${idx}`}
            type="button"
            onClick={() => setLightboxUrl(imgUrl)}
            className={`group overflow-hidden rounded-xl border text-left transition-[transform,border-color] duration-150 ease-out hover:-translate-y-0.5 ${style.galleryCard}`}
          >
            <img
              src={imgUrl}
              alt={`${storeName} 갤러리 사진 ${idx + 1}`}
              width={1280}
              height={720}
              className="aspect-video w-full object-cover transition-[transform] duration-200 ease-out group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <>
      {/* Sticky Naver-Place Style Storefront Category Bar */}
      <div
        className={`sticky top-16 z-30 border-b backdrop-blur-sm ${style.barBg}`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            role="tablist"
            aria-label={`${storeName} 페이지 카테고리`}
            className="flex items-center gap-6 overflow-x-auto sm:gap-10"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 py-3.5 text-base transition-[color] duration-150 ease-out ${
                    isActive
                      ? `font-bold ${style.activeText}`
                      : `font-medium ${style.inactiveText}`
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full"
                      style={{ backgroundColor: underlineColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Storefront Content + Order Sidebar */}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            {activeTab === "home" && (
              <>
                <div id="home">{homeSection}</div>
                <div id="menu">{menuSection}</div>
                {customTabs.map((t) => (
                  <div key={t.id} id={t.id}>
                    {t.node}
                  </div>
                ))}
                {photoGalleryNode}
                <div id="info">{infoSection}</div>
              </>
            )}

            {activeTab === "menu" && <div id="menu">{menuSection}</div>}
            {activeTab === "photos" && photoGalleryNode}
            {activeTab === "info" && <div id="info">{infoSection}</div>}
            {activeCustomTab && <div id={activeCustomTab.id}>{activeCustomTab.node}</div>}
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-32">{sidebar}</div>
          </div>
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="사진 크게 보기"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-slate-950 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="닫기"
              className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white transition-[background-color] duration-150 ease-out hover:bg-black/85"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxUrl}
              alt={`${storeName} 확대 사진`}
              className="max-h-[85vh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
