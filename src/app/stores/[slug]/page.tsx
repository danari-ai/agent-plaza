import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { plazaRepo } from "@/lib/db/json-store";
import {
  buildStoreFaq,
  buildStoreGeoSummary,
  buildStoreJsonLd,
} from "@/lib/aeo/generators";
import { AeoJsonLd } from "@/components/AeoJsonLd";
import { ComposableStorefront } from "@/components/store-templates/ComposableStorefront";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await plazaRepo.getStoreBySlug(slug);
  if (!store) {
    return { title: "입점사를 찾을 수 없습니다" };
  }
  const geoSummary = buildStoreGeoSummary(store);
  return {
    title: `${store.name} — 공식 홈페이지`,
    description: geoSummary,
    alternates: { canonical: `/stores/${store.slug}` },
    openGraph: {
      title: `${store.name} | 에이전트 광장`,
      description: geoSummary,
      locale: "ko_KR",
      ...(store.coverImageUrl ? { images: [store.coverImageUrl] } : {}),
    },
  };
}

export default async function StorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await plazaRepo.getStoreBySlug(slug);
  if (!store) {
    notFound();
  }

  const geoSummary = buildStoreGeoSummary(store);
  const faqs = buildStoreFaq(store);
  const jsonLd = buildStoreJsonLd(store);

  return (
    <>
      <AeoJsonLd data={jsonLd} />
      <ComposableStorefront
        store={store}
        geoSummary={geoSummary}
        faqs={faqs}
      />
    </>
  );
}
