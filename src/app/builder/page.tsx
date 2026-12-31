"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ImageIcon,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  FONT_MOOD_LABELS,
  HERO_LAYOUT_LABELS,
  PALETTES,
  SURFACE_STYLE_LABELS,
  buildDefaultBrandDna,
  remixBrandDna,
  type BrandDna,
} from "@/lib/design/brand-dna";
import {
  CATEGORY_META,
  INDUSTRY_CATALOG,
  STORE_TAB_PRESETS,
  TEMPLATE_META,
  formatKrw,
  getDefaultAccentForCategory,
  getDefaultCoverForCategory,
  getDefaultTabLabelsForCategory,
  getDefaultTemplateForCategory,
  slugifyStoreName,
  type PricingType,
  type StoreCategory,
  type StoreCustomSection,
  type StoreTabLabels,
  type ThemeTemplate,
} from "@/lib/types";

interface OfferingDraft {
  name: string;
  description: string;
  imageUrl: string;
  pricingType: PricingType;
  priceDisplayNote: string;
  priceKrw: string;
  unitLabel: string;
  normalizedUnitLabel: string;
  normalizedUnitCount: string;
  agentDiscountRate: string;
  bulkMinQty: string;
  bulkDiscountRate: string;
  leadTime: string;
  agentBonusPerk: string;
}

function createEmptyOffering(industryId: string): OfferingDraft {
  const entry =
    INDUSTRY_CATALOG.find((i) => i.id === industryId) ??
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];
  const defaultPricingType: PricingType = entry.defaultPricingType ?? "FIXED";
  return {
    name: "",
    description: "",
    imageUrl: "",
    pricingType: defaultPricingType,
    priceDisplayNote: "",
    priceKrw: defaultPricingType === "FIXED" ? "10000" : "0",
    unitLabel: entry.defaultUnitLabel,
    normalizedUnitLabel: entry.defaultNormalizedUnit,
    normalizedUnitCount: "1",
    agentDiscountRate: "5",
    bulkMinQty: "",
    bulkDiscountRate: "",
    leadTime: entry.defaultLeadTime,
    agentBonusPerk: "",
  };
}

function extractDominantColorFromFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum > 30 && lum < 225) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count += 1;
          }
        }
        URL.revokeObjectURL(objectUrl);
        if (count === 0) {
          resolve(null);
          return;
        }
        const toHex = (n: number) =>
          Math.max(20, Math.min(210, Math.round(n / count)))
            .toString(16)
            .padStart(2, "0");
        resolve(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

export default function BuilderPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [subIndustry, setSubIndustry] = useState("");
  const [slugInput, setSlugInput] = useState("");
  const [category, setCategory] = useState<StoreCategory>("saas");
  const [selectedIndustryId, setSelectedIndustryId] = useState<string>("saas");
  const [customIndustryLabel, setCustomIndustryLabel] = useState<string>("");
  const [themeTemplate, setThemeTemplate] =
    useState<ThemeTemplate>("saas-dark-tech");
  const [coverImageUrl, setCoverImageUrl] = useState(
    getDefaultCoverForCategory("saas")
  );
  const [coverImageSource, setCoverImageSource] = useState<
    "upload" | "pixabay" | "preset"
  >("preset");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [coverNote, setCoverNote] = useState(
    "업종에 맞춰 자동 선택된 고화질 커버입니다. 사진을 올리거나 Pixabay 자동 매칭을 누르면 즉시 변경됩니다."
  );
  const [accentColor, setAccentColor] = useState(
    getDefaultAccentForCategory("saas")
  );
  const [brandDna, setBrandDna] = useState<BrandDna>(() =>
    buildDefaultBrandDna({
      slug: "my-store",
      name: "내 가게",
      category: "saas",
      summary: "1분 만에 자동 완성되는 나만의 공식 홈페이지",
    })
  );
  const [regionOrDelivery, setRegionOrDelivery] = useState("");
  const [summary, setSummary] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [businessLicenseNo, setBusinessLicenseNo] = useState("");
  const [legalDisclosure, setLegalDisclosure] = useState("");
  const [perksText, setPerksText] = useState("");
  const [offerings, setOfferings] = useState<OfferingDraft[]>([
    createEmptyOffering("saas"),
  ]);
  const [tabLabels, setTabLabels] = useState<StoreTabLabels>(() =>
    getDefaultTabLabelsForCategory("saas")
  );
  const [tabLabelsCustomized, setTabLabelsCustomized] = useState(false);
  const [uploadingOfferingIdx, setUploadingOfferingIdx] = useState<number | null>(
    null
  );
  const [matchingOfferingIdx, setMatchingOfferingIdx] = useState<number | null>(
    null
  );
  const [customSections, setCustomSections] = useState<StoreCustomSection[]>(
    []
  );
  const [uploadingSectionId, setUploadingSectionId] = useState<string | null>(
    null
  );
  const [matchingSectionId, setMatchingSectionId] = useState<string | null>(
    null
  );
  const [refUrlInput, setRefUrlInput] = useState("");
  const [analyzingRefUrl, setAnalyzingRefUrl] = useState(false);
  const [refAnalysisNotice, setRefAnalysisNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [matchingCover, setMatchingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [claimedNotice, setClaimedNotice] = useState<string | null>(null);
  const lastAutoQueryRef = useRef<string>("");

  // Auto pre-fill when coming from an Under-Construction Claim page (?claimName=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const claimName = params.get("claimName");
    if (!claimName) return;

    const claimSub = params.get("claimSubIndustry") || "로컬 매장";
    const claimAddr = params.get("claimAddress") || "";
    const claimPhone = params.get("claimPhone") || "";
    const claimCover = params.get("claimCover") || "";

    setName(claimName);
    setSubIndustry(claimSub);
    setCategory("local_dining");
    setSelectedIndustryId("dining");
    setThemeTemplate("local-warm-editorial");
    if (!tabLabelsCustomized) {
      setTabLabels(getDefaultTabLabelsForCategory("local_dining"));
    }
    setRegionOrDelivery(claimAddr);
    if (claimPhone) setContactPhone(claimPhone);
    setSummary(
      `${claimAddr}에 위치한 ${claimSub} 전문 '${claimName}'의 공식 홈페이지입니다.`
    );
    if (claimCover) {
      setCoverImageUrl(claimCover);
      setCoverImageSource("pixabay");
      setGalleryImages([claimCover]);
      setCoverNote("공공데이터·카카오맵 연동 이미지가 자동 적용되었습니다.");
    }
    setOfferings([createEmptyOffering("dining")]);
    setClaimedNotice(
      `'${claimName}'의 기본 사업장 정보(업종·주소·연락처·대표 이미지)를 자동으로 불러왔습니다. 메뉴와 가격만 입력하면 10초 만에 정식 오픈됩니다!`
    );
  }, []);

  // Auto-fetch matching Pixabay photo whenever user types 세부 업종 or 상호명 (debounced 600ms)
  useEffect(() => {
    if (coverImageSource === "upload") return;
    const customLabel =
      selectedIndustryId === "custom" ? customIndustryLabel : "";
    const raw = `${customLabel} ${subIndustry} ${name}`.trim();
    if (raw.length < 2) return;
    const cacheKey = `${category}:${raw}`;
    if (lastAutoQueryRef.current === cacheKey) return;

    const timer = setTimeout(async () => {
      lastAutoQueryRef.current = cacheKey;
      setMatchingCover(true);
      try {
        const res = await fetch(
          `/api/cover-image?q=${encodeURIComponent(raw)}&category=${category}`
        );
        const data = await res.json();
        if (res.ok && data.imageUrl) {
          setCoverImageUrl(data.imageUrl);
          setCoverImageSource(data.source === "pixabay" ? "pixabay" : "preset");
          if (Array.isArray(data.candidates)) {
            setGalleryImages(
              data.candidates
                .map((c: { url?: string }) => c.url)
                .filter((u: unknown): u is string => typeof u === "string")
            );
          }
          setCoverNote(
            `${data.attribution} (업종 자동 매칭: "${data.queryUsed}" · 갤러리 ${Array.isArray(data.candidates) ? data.candidates.length : 1}장)`
          );
        }
      } catch {
        // Keep current preview cleanly on transient network error
      } finally {
        setMatchingCover(false);
      }
    }, 600);

    const activeIndustry =
    INDUSTRY_CATALOG.find((i) => i.id === selectedIndustryId) ??
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];

  return () => clearTimeout(timer);
  }, [subIndustry, name, category, coverImageSource, selectedIndustryId, customIndustryLabel]);

  const previewSlug = slugInput.trim()
    ? slugifyStoreName(slugInput)
    : name.trim()
      ? slugifyStoreName(name)
      : "my-store";

  function handleCategoryChange(nextCat: StoreCategory) {
    setCategory(nextCat);
    const nextTpl = getDefaultTemplateForCategory(nextCat);
    setThemeTemplate(nextTpl);
    if (!tabLabelsCustomized) {
      setTabLabels(getDefaultTabLabelsForCategory(nextCat));
    }
    const nextDna = buildDefaultBrandDna({
      slug: previewSlug,
      name: name || "내 가게",
      category: nextCat,
      summary: summary || "공식 직거래 스토어",
    });
    setBrandDna(nextDna);
    if (coverImageSource === "preset") {
      setCoverImageUrl(getDefaultCoverForCategory(nextCat));
      setAccentColor(PALETTES[nextDna.paletteId].accent);
    }
    setOfferings((prev) =>
      prev.map((item) =>
        item.name.trim() === ""
          ? {
              ...item,
              unitLabel: CATEGORY_META[nextCat].defaultUnitLabel,
              normalizedUnitLabel: CATEGORY_META[nextCat].defaultNormalizedUnit,
            }
          : item
      )
    );
  }

  function handleIndustrySelect(industryId: string) {
    const entry = INDUSTRY_CATALOG.find((i) => i.id === industryId);
    if (!entry) return;
    setSelectedIndustryId(entry.id);
    handleCategoryChange(entry.category);
    if (!tabLabelsCustomized) {
      setTabLabels(entry.tabs);
    }
    setOfferings((prev) =>
      prev.map((item) =>
        item.name.trim() === ""
          ? {
              ...item,
              pricingType: entry.defaultPricingType ?? "FIXED",
              priceKrw:
                (entry.defaultPricingType ?? "FIXED") === "FIXED"
                  ? item.priceKrw === "0"
                    ? "10000"
                    : item.priceKrw
                  : "0",
              unitLabel: entry.defaultUnitLabel,
              normalizedUnitLabel: entry.defaultNormalizedUnit,
              leadTime: entry.defaultLeadTime,
            }
          : item
      )
    );
    if (entry.id !== "custom") {
      setSubIndustry((prev) => {
        const isPreset = INDUSTRY_CATALOG.some((i) => i.label === prev);
        return !prev.trim() || isPreset ? entry.label : prev;
      });
    }
    setCustomSections((prev) => {
      const canReplace =
        prev.length === 0 || prev.every((s) => s.id.startsWith("bp-"));
      if (!canReplace) return prev;
      return entry.recommendedCustomSections.map((sec, idx) => ({
        id: `bp-${entry.id}-${idx + 1}`,
        tabLabel: sec.tabLabel,
        title: sec.title,
        content: sec.content,
        imageUrl: "",
      }));
    });
  }

  function applyIndustryBlueprint(industryId: string) {
    const entry = INDUSTRY_CATALOG.find((i) => i.id === industryId);
    if (!entry) return;
    setTabLabels(entry.tabs);
    setTabLabelsCustomized(true);
    setCustomSections(
      entry.recommendedCustomSections.map((sec, idx) => ({
        id: `bp-${entry.id}-${Date.now()}-${idx + 1}`,
        tabLabel: sec.tabLabel,
        title: sec.title,
        content: sec.content,
        imageUrl: "",
      }))
    );
    setRefAnalysisNotice({
      ok: true,
      text: `'${entry.label}' (${entry.benchmarkSource}) 추천 탭 구성이 적용되었습니다.`,
    });
  }

  async function handleAnalyzeReferenceUrl() {
    if (!refUrlInput.trim()) {
      setRefAnalysisNotice({
        ok: false,
        text: "참고할 웹사이트 URL을 입력해 주세요.",
      });
      return;
    }
    setAnalyzingRefUrl(true);
    setRefAnalysisNotice(null);
    try {
      const res = await fetch("/api/analyze-reference-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: refUrlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setRefAnalysisNotice({
          ok: false,
          text:
            data.message ||
            "사이트 메뉴 구조를 읽지 못했습니다. 업종별 표준 블루프린트를 이용해 주세요.",
        });
        return;
      }

      if (data.suggestedTabLabels) {
        setTabLabels(data.suggestedTabLabels);
        setTabLabelsCustomized(true);
      }
      if (
        Array.isArray(data.suggestedCustomSections) &&
        data.suggestedCustomSections.length > 0
      ) {
        setCustomSections((prev) => {
          const nonBp = prev.filter((s) => !s.id.startsWith("bp-"));
          return [...nonBp, ...data.suggestedCustomSections].slice(0, 6);
        });
      }
      const extracted = Array.isArray(data.extractedNavItems)
        ? data.extractedNavItems.join(", ")
        : "";
      setRefAnalysisNotice({
        ok: true,
        text: `${data.hostname} 메뉴(${extracted}) 분석 완료! 추천 탭 구성이 자동 적용되었습니다.`,
      });
    } catch {
      setRefAnalysisNotice({
        ok: false,
        text: "분석 요청 중 네트워크 오류가 발생했습니다.",
      });
    } finally {
      setAnalyzingRefUrl(false);
    }
  }

  function handleTemplateChange(nextTpl: ThemeTemplate) {
    setThemeTemplate(nextTpl);
    if (coverImageSource !== "upload") {
      setAccentColor(TEMPLATE_META[nextTpl].defaultAccent);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const [extractedColor, uploadRes] = await Promise.all([
        extractDominantColorFromFile(file),
        (async () => {
          const form = new FormData();
          form.append("file", file);
          return fetch("/api/upload", { method: "POST", body: form });
        })(),
      ]);

      const data = await uploadRes.json();
      if (!uploadRes.ok) {
        setErrorMsg(data.message || "이미지 업로드에 실패했습니다.");
        return;
      }

      setCoverImageUrl(data.url);
      setCoverImageSource("upload");
      if (extractedColor) {
        setAccentColor(extractedColor);
        setCoverNote(
          `업로드한 사진이 적용되었으며 대표 브랜드 컬러(${extractedColor})가 자동 추출되었습니다.`
        );
      } else {
        setCoverNote("업로드한 사진이 홈페이지 대표 커버로 적용되었습니다.");
      }
    } catch {
      setErrorMsg("사진 업로드 중 네트워크 오류가 발생했습니다.");
    } finally {
      setUploading(false);
    }
  }

  async function handleAutoPixabayCover() {
    setMatchingCover(true);
    setErrorMsg(null);
    try {
      const offeringText = offerings.map((o) => o.name).join(" ");
      const q = encodeURIComponent(
        `${subIndustry} ${name} ${summary} ${offeringText}`.trim() || category
      );
      const res = await fetch(
        `/api/cover-image?q=${q}&category=${category}`
      );
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        setCoverImageUrl(data.imageUrl);
        setCoverImageSource(data.source === "pixabay" ? "pixabay" : "preset");
        if (Array.isArray(data.candidates)) {
          setGalleryImages(
            data.candidates
              .map((c: { url?: string }) => c.url)
              .filter((u: unknown): u is string => typeof u === "string")
          );
        }
        setCoverNote(
          `${data.attribution} (매칭 키워드: "${data.queryUsed}" · 갤러리 ${Array.isArray(data.candidates) ? data.candidates.length : 1}장 자동 확보)`
        );
      }
    } catch {
      setErrorMsg("자동 이미지 매칭 중 오류가 발생했습니다.");
    } finally {
      setMatchingCover(false);
    }
  }

  function updateOffering(index: number, field: keyof OfferingDraft, value: string) {
    setOfferings((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  async function handleOfferingImageUpload(
    index: number,
    file: File | undefined
  ) {
    if (!file) return;
    setUploadingOfferingIdx(index);
    setErrorMsg(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!uploadOk(res, data)) return;
      updateOffering(index, "imageUrl", data.url);
    } catch {
      setErrorMsg("개별 사진 업로드 중 네트워크 오류가 발생했습니다.");
    } finally {
      setUploadingOfferingIdx(null);
    }
  }

  function uploadOk(res: Response, data: { message?: string; url?: string }) {
    if (!res.ok || !data.url) {
      setErrorMsg(data.message || "개별 사진 업로드에 실패했습니다.");
      return false;
    }
    return true;
  }

  async function handleOfferingPixabayMatch(index: number) {
    const target = offerings[index];
    if (!target) return;
    setMatchingOfferingIdx(index);
    setErrorMsg(null);
    try {
      const q = encodeURIComponent(
        `${target.name} ${subIndustry} ${name}`.trim() || category
      );
      const res = await fetch(`/api/cover-image?q=${q}&category=${category}`);
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        updateOffering(index, "imageUrl", data.imageUrl);
      }
    } catch {
      setErrorMsg("개별 사진 자동 매칭 중 오류가 발생했습니다.");
    } finally {
      setMatchingOfferingIdx(null);
    }
  }

  async function handleSectionImageUpload(
    sectionId: string,
    file: File | undefined
  ) {
    if (!file) return;
    setUploadingSectionId(sectionId);
    setErrorMsg(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!uploadOk(res, data)) return;
      setCustomSections((prev) =>
        prev.map((s) => (s.id === sectionId ? { ...s, imageUrl: data.url } : s))
      );
    } catch {
      setErrorMsg("자유 카테고리 사진 업로드 중 네트워크 오류가 발생했습니다.");
    } finally {
      setUploadingSectionId(null);
    }
  }

  async function handleSectionPixabayMatch(
    sectionId: string,
    queryText: string
  ) {
    setMatchingSectionId(sectionId);
    setErrorMsg(null);
    try {
      const q = encodeURIComponent(
        `${queryText} ${subIndustry} ${name}`.trim() || category
      );
      const res = await fetch(`/api/cover-image?q=${q}&category=${category}`);
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        setCustomSections((prev) =>
          prev.map((s) =>
            s.id === sectionId ? { ...s, imageUrl: data.imageUrl } : s
          )
        );
      }
    } catch {
      setErrorMsg("자유 카테고리 사진 자동 매칭 중 오류가 발생했습니다.");
    } finally {
      setMatchingSectionId(null);
    }
  }

  function fillExample() {
    setName("강남 1인 세무자동화 랩");
    setSubIndustry("세무사 · 부가세 자동화");
    setSlugInput("gangnam-tax-lab");
    setCategory("saas");
    setThemeTemplate("saas-dark-tech");
    setCoverImageUrl("/images/stores/default-saas.jpg");
    setCoverImageSource("preset");
    setAccentColor("#4F46E5");
    setRegionOrDelivery("온라인 즉시 연동 (홈택스·카드매출 자동 수집)");
    setSummary(
      "소상공인·프리랜서 부가세 신고 자료를 3분 만에 자동 정리해 주는 1인 세무 자동화 소프트웨어입니다."
    );
    setContactPhone("010-5510-2040");
    setContactEmail("hello@taxlab.kr");
    setPerksText("에이전트 경유 시 12% 상시 할인, 무료 증빙 누락 점검");
    setOfferings([
      {
        name: "월간 부가세 자동 장부 10건 패키지",
        description: "세금계산서·카드 영수증 10건 단위 자동 분류 및 계정과목 매핑",
        imageUrl: "",
        pricingType: "FIXED",
        priceDisplayNote: "",
        priceKrw: "20000",
        unitLabel: "10건 패키지",
        normalizedUnitLabel: "1건당",
        normalizedUnitCount: "10",
        agentDiscountRate: "12",
        bulkMinQty: "3",
        bulkDiscountRate: "5",
        leadTime: "결제 즉시 API 키 발급",
        agentBonusPerk: "에이전트 전용 12% 할인 (1건당 1,760원)",
      },
    ]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const resolvedIndustryLabel =
        selectedIndustryId === "custom"
          ? customIndustryLabel.trim() || "기타"
          : INDUSTRY_CATALOG.find((i) => i.id === selectedIndustryId)?.label;

      const payload = {
        name,
        slug: slugInput.trim() || undefined,
        category,
        industryLabel: resolvedIndustryLabel,
        themeTemplate,
        coverImageUrl,
        coverImageSource,
        galleryImages:
          galleryImages.length > 0 ? galleryImages : [coverImageUrl],
        tabLabels,
        customSections: customSections
          .filter((s) => s.tabLabel.trim() && s.content.trim())
          .map((s) => ({
            id: s.id,
            tabLabel: s.tabLabel.trim(),
            title: (s.title ?? "").trim(),
            content: s.content.trim(),
            ...(s.imageUrl?.trim() ? { imageUrl: s.imageUrl.trim() } : {}),
          })),
        accentColor,
        brandDna: {
          ...brandDna,
          slogan: summary.trim() || brandDna.slogan,
        },
        regionOrDelivery,
        summary,
        contactPhone,
        contactEmail: contactEmail.trim() || "",
        businessLicenseNo: businessLicenseNo.trim() || undefined,
        legalDisclosure: legalDisclosure.trim() || undefined,
        specialPerks: perksText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        offerings: offerings.map((o) => ({
          name: o.name,
          description: o.description,
          imageUrl: o.imageUrl.trim() || undefined,
          pricingType: o.pricingType,
          priceDisplayNote: o.priceDisplayNote.trim() || undefined,
          priceKrw: o.pricingType === "FIXED" ? Number(o.priceKrw) : 0,
          unitLabel: o.unitLabel,
          normalizedUnitLabel: o.normalizedUnitLabel,
          normalizedUnitCount: Number(o.normalizedUnitCount),
          agentDiscountRate: Number(o.agentDiscountRate || 0),
          bulkMinQty: o.bulkMinQty ? Number(o.bulkMinQty) : undefined,
          bulkDiscountRate: o.bulkDiscountRate
            ? Number(o.bulkDiscountRate)
            : undefined,
          leadTime: o.leadTime,
          agentBonusPerk: o.agentBonusPerk,
        })),
      };

      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "생성 중 오류가 발생했습니다. 입력값을 확인해 주세요.");
        setSubmitting(false);
        return;
      }

      router.push(data.storeUrl);
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      setSubmitting(false);
    }
  }

  const activeIndustry =
    INDUSTRY_CATALOG.find((i) => i.id === selectedIndustryId) ??
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            1분 무료 홈페이지 자동 생성기
          </h1>
          <p className="mt-2 text-base text-slate-600">
            업종별 프리미엄 디자인 템플릿 3종과 사진 자동 매칭(직접 업로드·Pixabay)이 적용되어 인간용 홈페이지와 에이전트용 MCP 데이터가 100% 자동 조립됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={fillExample}
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
        >
          예시 데이터 자동 채우기
        </button>
      </div>

      {claimedNotice && (
        <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm font-medium text-blue-900">
          {claimedNotice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-8">
        {/* Section 1: Store Basics */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">기본 사업장 정보</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="store-name"
                className="block text-sm font-semibold text-slate-800"
              >
                상호명 *
              </label>
              <input
                id="store-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 강남 1인 세무자동화 랩"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="store-sub-industry"
                className="block text-sm font-semibold text-slate-800"
              >
                세부 업종 (입력 시 Pixabay 배경 사진 자동 매칭) *
              </label>
              <input
                id="store-sub-industry"
                required
                value={subIndustry}
                onChange={(e) => setSubIndustry(e.target.value)}
                placeholder="예: 삼겹살 고깃집, 세무사, 미용실, 필라테스, 카페"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="store-slug"
                className="block text-sm font-semibold text-slate-800"
              >
                희망 홈페이지 주소 (선택)
              </label>
              <input
                id="store-slug"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder="영문 소문자·하이픈 (자동 생성 가능)"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
              <p className="mt-1 text-sm text-slate-500">
                생성 URL 미리보기:{" "}
                <code className="font-mono text-blue-700">/stores/{previewSlug}</code>
              </p>
            </div>

            <div className="sm:col-span-2">
              <span className="block text-sm font-semibold text-slate-800">
                업종 카테고리 (선택 시 템플릿·탭·사진 자동 매칭) *
              </span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {INDUSTRY_CATALOG.map((item) => (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-[border-color,background-color] duration-150 ease-out ${
                      selectedIndustryId === item.id
                        ? "border-blue-700 bg-blue-50/70 text-blue-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="industry"
                      value={item.id}
                      checked={selectedIndustryId === item.id}
                      onChange={() => handleIndustrySelect(item.id)}
                      className="accent-blue-700"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              {selectedIndustryId === "custom" && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/60 p-3.5">
                  <label
                    htmlFor="custom-industry-input"
                    className="block text-xs font-bold text-blue-900"
                  >
                    업종명 직접 입력 *
                  </label>
                  <input
                    id="custom-industry-input"
                    required
                    maxLength={40}
                    value={customIndustryLabel}
                    onChange={(e) => setCustomIndustryLabel(e.target.value)}
                    placeholder="업종을 자유롭게 입력해 주세요 (예: 반려동물 호텔, 플라워 스튜디오, 자동차 랩핑, 사진관)"
                    className="mt-1.5 w-full rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span className="font-semibold">거래 유형:</span>
                    {(["local_dining", "wholesale", "saas"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategoryChange(cat)}
                        className={`rounded-md border px-2.5 py-1 font-medium transition-[background-color,border-color] duration-150 ease-out ${
                          category === cat
                            ? "border-blue-700 bg-blue-700 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {CATEGORY_META[cat].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="store-region"
                className="block text-sm font-semibold text-slate-800"
              >
                지역 또는 배송·제공 조건 *
              </label>
              <input
                id="store-region"
                required
                value={regionOrDelivery}
                onChange={(e) => setRegionOrDelivery(e.target.value)}
                placeholder="예: 서울 성동구 성수동 / 전국 당일 출고 / 클라우드 즉시 발급"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="store-summary"
                className="block text-sm font-semibold text-slate-800"
              >
                한 줄 핵심 소개 *
              </label>
              <textarea
                id="store-summary"
                required
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="고객과 AI 검색엔진이 바로 이해할 수 있도록 핵심 가치와 수치를 적어 주세요."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="store-phone"
                className="block text-sm font-semibold text-slate-800"
              >
                사장님 연락처 (알림톡 수신) *
              </label>
              <input
                id="store-phone"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="010-0000-0000"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="store-email"
                className="block text-sm font-semibold text-slate-800"
              >
                이메일 (선택)
              </label>
              <input
                id="store-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="owner@example.kr"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="store-perks"
                className="block text-sm font-semibold text-slate-800"
              >
                주요 특전·차별점 (쉼표로 구분)
              </label>
              <input
                id="store-perks"
                value={perksText}
                onChange={(e) => setPerksText(e.target.value)}
                placeholder="예: 콜키지 프리, 당일 로스팅 출고, 에이전트 전용 10% 할인"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  인허가·등록번호 및 법정 고지 (금융·대부·의료·부동산 등 선택)
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  입력하시면 홈페이지 정보 탭에 공식 등록·고지 영역으로 자동 노출됩니다.
                </p>
              </div>
              <div>
                <label
                  htmlFor="store-license"
                  className="block text-xs font-semibold text-slate-700"
                >
                  사업자·인허가 등록번호 (선택)
                </label>
                <input
                  id="store-license"
                  maxLength={80}
                  value={businessLicenseNo}
                  onChange={(e) => setBusinessLicenseNo(e.target.value)}
                  placeholder="예: 2026-서울강남-0123(대부중개업) / 사업자번호 123-45-67890"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="store-disclosure"
                  className="block text-xs font-semibold text-slate-700"
                >
                  법정 고지·유의사항 문구 (선택)
                </label>
                <textarea
                  id="store-disclosure"
                  rows={2}
                  maxLength={600}
                  value={legalDisclosure}
                  onChange={(e) => setLegalDisclosure(e.target.value)}
                  placeholder="예: 과도한 빚은 고통의 시작입니다. 법정 최고금리 연 20% 이내, 중개수수료 없음 등"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 100% Auto Design Template & Cover Photo Engine */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-blue-700" />
            <h2 className="text-xl font-bold text-slate-900">
              디자인 템플릿 & 대표 이미지 (100% 자동 매칭)
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            사진을 올리면 대표 색상이 자동 추출되며, 사진이 없으면 Pixabay 및 업종별 고화질 프리셋이 자동 적용됩니다.
          </p>

          {/* Brand DNA Instant Remix Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-800">
              <strong className="text-indigo-900">현재 조합된 개성 (Brand DNA):</strong>
              <span>{HERO_LAYOUT_LABELS[brandDna.heroLayout]}</span>
              <span>·</span>
              <span>{PALETTES[brandDna.paletteId].label}</span>
              <span>·</span>
              <span>{FONT_MOOD_LABELS[brandDna.fontMood]}</span>
              <span>·</span>
              <span>{SURFACE_STYLE_LABELS[brandDna.surfaceStyle]}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = remixBrandDna(brandDna, 1);
                setBrandDna(next);
                setAccentColor(PALETTES[next.paletteId].accent);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-indigo-700"
            >
              <Shuffle className="h-3.5 w-3.5" />
              다른 개성으로 리믹스
            </button>
          </div>

          {/* 3 Premium Templates */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {(
              [
                "saas-dark-tech",
                "local-warm-editorial",
                "b2b-trust-spec",
              ] as const
            ).map((tpl) => {
              const meta = TEMPLATE_META[tpl];
              const selected = themeTemplate === tpl;
              const activeIndustry =
    INDUSTRY_CATALOG.find((i) => i.id === selectedIndustryId) ??
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];

  return (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => handleTemplateChange(tpl)}
                  className={`rounded-xl border p-4 text-left transition-[border-color,transform] duration-150 ease-out ${
                    selected
                      ? "border-blue-700 ring-2 ring-blue-700/20"
                      : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <div
                    className={`mb-3 h-10 rounded-lg border px-3 py-2 text-xs font-bold ${meta.swatchClasses}`}
                  >
                    {meta.name}
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {meta.name}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {meta.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Photo Upload + Pixabay Auto Match + Live Preview */}
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <img
                  src={coverImageUrl}
                  alt="홈페이지 대표 커버 미리보기"
                  width={1280}
                  height={720}
                  className="aspect-video w-full object-cover"
                />
              </div>
              <p className="mt-2 text-xs text-slate-600">{coverNote}</p>
            </div>

            <div className="flex flex-col justify-between gap-4 lg:col-span-6">
              <div className="space-y-3">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100">
                  <Upload className="h-4 w-4 text-blue-700" />
                  {uploading
                    ? "사진 업로드 및 컬러 추출 중..."
                    : "내 매장·상품 사진 업로드 (자동 배색)"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  disabled={matchingCover}
                  onClick={handleAutoPixabayCover}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-50"
                >
                  <Sparkles className="h-4 w-4 text-blue-700" />
                  {matchingCover
                    ? "이미지 자동 매칭 중..."
                    : "사진 없음 · Pixabay / 업종 맞춤 자동 매칭"}
                </button>

                <div>
                  <label
                    htmlFor="cover-url-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    또는 이미지 URL 직접 입력
                  </label>
                  <input
                    id="cover-url-input"
                    value={coverImageUrl}
                    onChange={(e) => {
                      setCoverImageUrl(e.target.value);
                      setCoverImageSource("upload");
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2.5">
                <label
                  htmlFor="accent-color-picker"
                  className="text-sm font-semibold text-slate-800"
                >
                  브랜드 강조 컬러
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="accent-color-picker"
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white"
                  />
                  <code className="font-mono text-xs text-slate-700">
                    {accentColor}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Offerings */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              {tabLabels.offerings} · 단가표 설정
            </h2>
            <button
              type="button"
              onClick={() =>
                setOfferings((prev) => [
                  ...prev,
                  createEmptyOffering(selectedIndustryId),
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              항목 추가
            </button>
          </div>

          {/* Customizable Storefront Category Tab Labels */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  홈페이지 카테고리(탭) 이름 설정
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {activeIndustry.benchmarkSource} · 업종별 표준 블루프린트를 적용하거나 유명 사이트 URL에서 메뉴를 자동 추출할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => applyIndustryBlueprint(selectedIndustryId)}
                className="shrink-0 rounded-md border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-[background-color] duration-150 ease-out hover:bg-blue-100"
              >
                업종 표준 블루프린트 적용
              </button>
            </div>

            {/* Reference Website URL Auto-Analyzer */}
            <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
              <input
                value={refUrlInput}
                onChange={(e) => setRefUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAnalyzeReferenceUrl();
                  }
                }}
                placeholder="참고할 유명 사이트 URL 입력 (예: https://agentagora.co.kr)"
                className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                disabled={analyzingRefUrl}
                onClick={handleAnalyzeReferenceUrl}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-700 disabled:opacity-60 sm:text-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {analyzingRefUrl ? "분석 중..." : "사이트 구조 분석"}
              </button>
            </div>

            {refAnalysisNotice && (
              <div
                className={`rounded-md border px-3 py-2 text-xs font-medium ${
                  refAnalysisNotice.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {refAnalysisNotice.text}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {STORE_TAB_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTabLabels(preset.tabs);
                    setTabLabelsCustomized(true);
                    if (INDUSTRY_CATALOG.some((i) => i.id === preset.id)) {
                      handleIndustrySelect(preset.id);
                    }
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              {(
                [
                  { key: "home", label: "탭 1 (홈)" },
                  { key: "offerings", label: "탭 2 (메뉴/제품/진료과목)" },
                  { key: "photos", label: "탭 3 (사진)" },
                  { key: "info", label: "탭 4 (정보)" },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold text-slate-700">
                    {field.label}
                  </label>
                  <input
                    required
                    maxLength={20}
                    value={tabLabels[field.key]}
                    onChange={(e) => {
                      setTabLabels((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }));
                      setTabLabelsCustomized(true);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-6">
            {offerings.map((item, idx) => {
              const price = Number(item.priceKrw) || 0;
              const count = Math.max(0.01, Number(item.normalizedUnitCount) || 1);
              const disc = Math.min(50, Math.max(0, Number(item.agentDiscountRate) || 0));
              const finalPrice = Math.round(price * (1 - disc / 100));
              const unitPrice = Math.round(finalPrice / count);

              const activeIndustry =
    INDUSTRY_CATALOG.find((i) => i.id === selectedIndustryId) ??
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];

  return (
                <div
                  key={idx}
                  className="border-t border-slate-200 pt-5 first:border-t-0 first:pt-0"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {tabLabels.offerings} #{idx + 1}
                    </span>
                    {offerings.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setOfferings((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="inline-flex items-center gap-1 text-sm text-red-700 hover:underline"
                      >
                        <Trash2 className="h-4 w-4" />
                        삭제
                      </button>
                    )}
                  </div>

                  {/* Per-Offering Photo Input */}
                  <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center">
                    <div className="h-20 w-32 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-200/70">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name || `${tabLabels.offerings} ${idx + 1}`}
                          width={256}
                          height={160}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center gap-1 text-xs text-slate-500">
                          <ImageIcon className="h-4 w-4" />
                          사진 선택
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100">
                          <Upload className="h-3.5 w-3.5 text-blue-700" />
                          {uploadingOfferingIdx === idx
                            ? "업로드 중..."
                            : "사진 업로드"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) =>
                              handleOfferingImageUpload(idx, e.target.files?.[0])
                            }
                          />
                        </label>
                        <button
                          type="button"
                          disabled={matchingOfferingIdx === idx}
                          onClick={() => handleOfferingPixabayMatch(idx)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100 disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                          {matchingOfferingIdx === idx
                            ? "매칭 중..."
                            : "Pixabay 자동 매칭"}
                        </button>
                      </div>
                      <input
                        value={item.imageUrl}
                        onChange={(e) =>
                          updateOffering(idx, "imageUrl", e.target.value)
                        }
                        placeholder="개별 사진 URL 직접 입력 (선택 사항)"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <span className="block text-sm font-semibold text-slate-800">
                        가격 방식
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {(
                          [
                            { id: "FIXED", label: "정찰가" },
                            { id: "FREE_CONSULTATION", label: "무료 상담 (0원)" },
                            { id: "QUOTE_INQUIRY", label: "별도 견적·협의" },
                          ] as const
                        ).map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => {
                              setOfferings((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        pricingType: mode.id,
                                        priceKrw:
                                          mode.id === "FIXED"
                                            ? it.priceKrw === "0"
                                              ? "10000"
                                              : it.priceKrw
                                            : "0",
                                      }
                                    : it
                                )
                              );
                            }}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-[background-color,border-color] duration-150 ease-out ${
                              item.pricingType === mode.id
                                ? "border-blue-700 bg-blue-700 text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800">
                        {activeIndustry.nameLabel}
                      </label>
                      <input
                        required
                        value={item.name}
                        onChange={(e) => updateOffering(idx, "name", e.target.value)}
                        placeholder={activeIndustry.namePlaceholder}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    {item.pricingType === "FIXED" ? (
                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          판매 정가 (원) *
                        </label>
                        <input
                          required
                          type="number"
                          min={0}
                          value={item.priceKrw}
                          onChange={(e) => updateOffering(idx, "priceKrw", e.target.value)}
                          className="tabular-nums-metric mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          조건·안내 문구 (선택)
                        </label>
                        <input
                          maxLength={60}
                          value={item.priceDisplayNote}
                          onChange={(e) =>
                            updateOffering(idx, "priceDisplayNote", e.target.value)
                          }
                          placeholder={
                            item.pricingType === "FREE_CONSULTATION"
                              ? "예: 초기 상담 30분 무료 / 연 8%~15% 심사"
                              : "예: 규모별 별도 협의 / 방문 견적 무료"
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-slate-800">
                        상세 설명 *
                      </label>
                      <input
                        required
                        value={item.description}
                        onChange={(e) =>
                          updateOffering(idx, "description", e.target.value)
                        }
                        placeholder={activeIndustry.descPlaceholder}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800">
                        {activeIndustry.unitLabelTitle}
                      </label>
                      <input
                        required
                        value={item.unitLabel}
                        onChange={(e) =>
                          updateOffering(idx, "unitLabel", e.target.value)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          비교 기준 단위 *
                        </label>
                        <input
                          required
                          value={item.normalizedUnitLabel}
                          onChange={(e) =>
                            updateOffering(idx, "normalizedUnitLabel", e.target.value)
                          }
                          placeholder={activeIndustry.normalizedPlaceholder}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          포함 기준 수량 *
                        </label>
                        <input
                          required
                          type="number"
                          step="any"
                          min="0.1"
                          value={item.normalizedUnitCount}
                          onChange={(e) =>
                            updateOffering(idx, "normalizedUnitCount", e.target.value)
                          }
                          className="tabular-nums-metric mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800">
                        에이전트 전용 할인율 (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={item.agentDiscountRate}
                        onChange={(e) =>
                          updateOffering(idx, "agentDiscountRate", e.target.value)
                        }
                        className="tabular-nums-metric mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800">
                        {activeIndustry.leadTimeLabel}
                      </label>
                      <input
                        required
                        value={item.leadTime}
                        onChange={(e) => updateOffering(idx, "leadTime", e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
                      {item.pricingType === "FIXED" ? (
                        <>
                          자동 환산 결과: 에이전트 최종가{" "}
                          <strong className="tabular-nums-metric text-slate-900">
                            {formatKrw(finalPrice)}
                          </strong>{" "}
                          /{" "}
                          <strong className="tabular-nums-metric text-emerald-700">
                            {item.normalizedUnitLabel || "1단위당"}{" "}
                            {formatKrw(unitPrice)}
                          </strong>
                        </>
                      ) : (
                        <>
                          자동 설정:{" "}
                          <strong className="text-emerald-700">
                            {item.pricingType === "FREE_CONSULTATION"
                              ? "무료 상담 접수 (0원)"
                              : "별도 견적·협의 접수 (0원)"}
                          </strong>{" "}
                          · 결제 없이 담당자 확인 후 연락됩니다.
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Free-Form Custom Categories / Tabs */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                기타 자유 카테고리·페이지 추가 (선택)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                기본 탭 외에 시공사례, 원장님 소개, 공지·이벤트, 원산지·인증 등 원하는 탭과 내용·사진을 자유롭게 추가할 수 있습니다.
              </p>
            </div>
            {customSections.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  setCustomSections((prev) => [
                    ...prev,
                    {
                      id: `sec-${Date.now()}-${prev.length + 1}`,
                      tabLabel: "",
                      title: "",
                      content: "",
                      imageUrl: "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
                자유 카테고리 추가
              </button>
            )}
          </div>

          {customSections.length > 0 && (
            <div className="mt-5 space-y-5">
              {customSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      자유 카테고리 #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomSections((prev) =>
                          prev.filter((item) => item.id !== sec.id)
                        )
                      }
                      className="inline-flex items-center gap-1 text-sm text-red-700 hover:underline"
                    >
                      <Trash2 className="h-4 w-4" />
                      삭제
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        탭 이름 *
                      </label>
                      <input
                        value={sec.tabLabel}
                        maxLength={20}
                        onChange={(e) =>
                          setCustomSections((prev) =>
                            prev.map((item) =>
                              item.id === sec.id
                                ? { ...item, tabLabel: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="예: 시공사례, 공지·이벤트, 원장님 소개"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        섹션 제목 (선택)
                      </label>
                      <input
                        value={sec.title}
                        maxLength={80}
                        onChange={(e) =>
                          setCustomSections((prev) =>
                            prev.map((item) =>
                              item.id === sec.id
                                ? { ...item, title: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="비우면 탭 이름이 제목으로 표시됩니다"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      자유 내용 *
                    </label>
                    <textarea
                      rows={3}
                      value={sec.content}
                      maxLength={3000}
                      onChange={(e) =>
                        setCustomSections((prev) =>
                          prev.map((item) =>
                            item.id === sec.id
                              ? { ...item, content: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="소개, 이력, 안내사항, 이벤트 내용 등을 자유롭게 입력해 주세요."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="h-16 w-28 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-200/70">
                      {sec.imageUrl ? (
                        <img
                          src={sec.imageUrl}
                          alt={sec.tabLabel || `자유 카테고리 ${idx + 1}`}
                          width={224}
                          height={128}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-slate-500">
                          사진 선택
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100">
                          <Upload className="h-3.5 w-3.5 text-blue-700" />
                          {uploadingSectionId === sec.id
                            ? "업로드 중..."
                            : "사진 업로드"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) =>
                              handleSectionImageUpload(
                                sec.id,
                                e.target.files?.[0]
                              )
                            }
                          />
                        </label>
                        <button
                          type="button"
                          disabled={matchingSectionId === sec.id}
                          onClick={() =>
                            handleSectionPixabayMatch(
                              sec.id,
                              sec.tabLabel || sec.title || name
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100 disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                          {matchingSectionId === sec.id
                            ? "매칭 중..."
                            : "Pixabay 자동 매칭"}
                        </button>
                      </div>
                      <input
                        value={sec.imageUrl ?? ""}
                        onChange={(e) =>
                          setCustomSections((prev) =>
                            prev.map((item) =>
                              item.id === sec.id
                                ? { ...item, imageUrl: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="사진 URL 직접 입력 (선택 사항)"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3.5 text-base font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting ? "홈페이지 생성 중..." : "무료 홈페이지 즉시 생성하기"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
