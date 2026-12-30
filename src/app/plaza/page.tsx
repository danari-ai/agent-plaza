import { plazaRepo } from "@/lib/db/json-store";
import { AeoJsonLd } from "@/components/AeoJsonLd";
import { buildPlazaJsonLd } from "@/lib/aeo/generators";
import { PlazaClient } from "./PlazaClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "통합 에이전트 광장",
  description:
    "무료 빌더로 생성된 소상공인·1인 기업 입점사의 상품과 서비스를 업종별·1단위 최저가순으로 비교하는 중앙 허브입니다.",
};

export default async function PlazaPage() {
  const stores = await plazaRepo.getAllStores();
  const jsonLd = buildPlazaJsonLd(stores);

  return (
    <>
      <AeoJsonLd data={jsonLd} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            통합 에이전트 광장
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            에이전트 광장은 무료 빌더로 입점한 소상공인·1인 기업의 상품과 서비스를 1단위(1편당·1인당·100g당) 환산 단가와 에이전트 할인가 기준으로 투명하게 비교하는 중앙 직거래 허브입니다.
          </p>
        </div>

        <PlazaClient initialStores={stores} />
      </div>
    </>
  );
}
