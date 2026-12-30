import Link from "next/link";
import {
  ArrowRight,
  Construction,
  ExternalLink,
  ImageIcon,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";
import { fetchKakaoWebStorePhotos } from "@/lib/external/kakao-images";

export const dynamic = "force-dynamic";

export default async function UnderConstructionPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{
    name?: string;
    subIndustry?: string;
    address?: string;
    phone?: string;
    image?: string;
    kakaoUrl?: string;
    source?: string;
  }>;
}) {
  const params = await searchParams;
  const name = params.name || "주변 소상공인 매장";
  const subIndustry = params.subIndustry || "로컬 매장";
  const address = params.address || "대한민국 로컬 상권";
  const phone = params.phone || "";
  const kakaoUrl = params.kakaoUrl || "";
  const webPhotos = await fetchKakaoWebStorePhotos(name, address, 4);
  const image =
    params.image ||
    webPhotos[0]?.thumbnailUrl ||
    "/images/stores/seongsu-banquet.svg";
  const sourceLabel =
    params.source === "KAKAO_LOCAL_API"
      ? "카카오 로컬 API"
      : params.source === "TOUR_API"
        ? "한국관광공사 TourAPI"
        : "소상공인 공공데이터";

  const claimQuery = new URLSearchParams({
    claimName: name,
    claimSubIndustry: subIndustry,
    claimCategory: "local_dining",
    claimAddress: address,
    ...(phone ? { claimPhone: phone } : {}),
    ...(image ? { claimCover: image } : {}),
  }).toString();

  return (
    <div className="bg-[#FAF7F2] text-stone-900">
      {/* Under-Construction Banner Strip */}
      <div className="border-b border-amber-300 bg-amber-100 text-amber-950">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
          <div className="flex items-center gap-2 font-semibold">
            <Construction className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              현재 홈페이지 공사중입니다 · 공공데이터·카카오맵 기반 자동 생성 프리뷰
            </span>
          </div>
          <Link
            href={`/builder?${claimQuery}`}
            className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            사장님 1분 무료 오픈 →
          </Link>
        </div>
      </div>

      {/* Hero with Real Photo */}
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <img
          src={image}
          alt={`${name} 업종 대표 이미지`}
          width={1280}
          height={720}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(18,16,14,0.6) 0%, rgba(18,16,14,0.9) 100%)",
          }}
        />

        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <nav aria-label="경로" className="mb-5 text-sm text-stone-300">
            <Link href="/plaza" className="hover:text-white">
              통합 에이전트 광장
            </Link>{" "}
            / <span className="text-amber-300">{name} (공사중)</span>
          </nav>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {name}
          </h1>
          <p className="mt-3 text-base text-stone-200">
            {subIndustry} · 데이터 출처: {sourceLabel}
          </p>

          <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-200">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-amber-300" />
              <dd>{address}</dd>
            </div>
            {phone && (
              <div className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-amber-300" />
                <dd className="tabular-nums-metric">{phone}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {/* Main Under-Construction Notice + Owner Claim CTA */}
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Under Construction Status + Web Photos + KakaoMap Link */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-amber-200 bg-white p-7">
              <div className="flex items-center gap-2.5 text-amber-800">
                <Construction className="h-6 w-6" />
                <h2 className="text-xl font-bold text-stone-900">
                  홈페이지 공사중 · AI 에이전트 주문 준비중
                </h2>
              </div>
              <p className="mt-3 text-base text-stone-600">
                <strong>{name}</strong>의 기본 매장 정보는 공공데이터와 카카오 로컬 정보로 자동 연결되어 있으나, 아직 공식 메뉴 단가표와 AI 에이전트 에스크로 주문이 개통되지 않았습니다.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {kakaoUrl && (
                  <a
                    href={kakaoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#FEE500] px-5 py-3 text-sm font-bold text-[#191919] transition-[opacity] duration-150 ease-out hover:opacity-90"
                  >
                    카카오맵 실제 사진·리뷰 보러가기
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50"
                  >
                    <Phone className="h-4 w-4" />
                    매장 전화 문의 ({phone})
                  </a>
                )}
              </div>
            </section>

            {/* Real Web Reference Photos fetched via Official Kakao Image Search API */}
            {webPhotos.length > 0 && (
              <section className="rounded-2xl border border-stone-200 bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-stone-700" />
                    <h2 className="text-lg font-bold text-stone-900">
                      웹에서 찾은 매장 참고 사진 ({webPhotos.length}장)
                    </h2>
                  </div>
                  <span className="text-xs text-stone-500">
                    카카오 공식 이미지 검색
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-600">
                  정식 홈페이지 오픈 전까지 공개 웹·블로그 참고 이미지를 미리 보여드립니다.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {webPhotos.map((photo, idx) => (
                    <a
                      key={`${photo.thumbnailUrl}-${idx}`}
                      href={photo.docUrl || kakaoUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
                    >
                      <div className="aspect-square overflow-hidden">
                        <img
                          src={photo.thumbnailUrl}
                          alt={`${name} 웹 참고 사진 ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-[transform] duration-200 ease-out group-hover:scale-105"
                        />
                      </div>
                      <div className="truncate px-2.5 py-1.5 text-xs text-stone-600">
                        출처: {photo.siteName}
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right: 1-Minute Owner Claim Card */}
          <aside className="lg:col-span-5">
            <div className="rounded-2xl border-2 border-blue-700 bg-white p-7 shadow-sm">
              <div className="flex items-center gap-2 text-blue-700">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-bold">사장님 전용 1분 무료 오픈</span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-stone-900">
                {name} 사장님이신가요?
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                상호명·업종·주소·연락처는 이미 모두 입력해 두었습니다. 대표 메뉴와 가격만 10초 만에 적으시면 무료 공식 홈페이지와 Claude·ChatGPT·Gemini AI 주문이 즉시 열립니다.
              </p>
              <Link
                href={`/builder?${claimQuery}`}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3.5 text-base font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-800"
              >
                1분 만에 무료 홈페이지 열기
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
