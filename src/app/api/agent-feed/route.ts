import { NextRequest, NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";
import {
  CATEGORY_META,
  StoreCategorySchema,
  computeOfferingMetrics,
} from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryParam = searchParams.get("category");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const sort = searchParams.get("sort") ?? "unit_price";

  const parsedCategory = categoryParam
    ? StoreCategorySchema.safeParse(categoryParam)
    : null;

  const stores = await plazaRepo.getAllStores();
  const updatedAt = await plazaRepo.getDatabaseUpdatedAt();

  let items = stores.flatMap((store) =>
    store.offerings.map((offering) => {
      const metrics = computeOfferingMetrics(offering);
      return {
        offeringId: offering.id,
        storeId: store.id,
        storeSlug: store.slug,
        storeName: store.name,
        category: store.category,
        categoryLabel: store.industryLabel || CATEGORY_META[store.category].label,
        regionOrDelivery: store.regionOrDelivery,
        trustScore: store.trustScore,
        name: offering.name,
        description: offering.description,
        listPriceKrw: offering.priceKrw,
        agentDiscountRate: offering.agentDiscountRate,
        agentFinalPriceKrw: metrics.agentFinalPriceKrw,
        unitLabel: offering.unitLabel,
        normalizedUnitLabel: offering.normalizedUnitLabel,
        normalizedUnitCount: offering.normalizedUnitCount,
        baseUnitPriceKrw: metrics.baseUnitPriceKrw,
        agentUnitPriceKrw: metrics.agentUnitPriceKrw,
        bulkRule: offering.bulkRule,
        leadTime: offering.leadTime,
        stockStatus: offering.stockStatus,
        agentBonusPerk: offering.agentBonusPerk,
        storeUrl: `/stores/${store.slug}`,
      };
    })
  );

  if (parsedCategory?.success) {
    items = items.filter((item) => item.category === parsedCategory.data);
  }

  if (q) {
    items = items.filter((item) => {
      const haystack = `${item.storeName} ${item.name} ${item.description} ${item.regionOrDelivery} ${item.agentBonusPerk}`.toLowerCase();
      return q.split(/\s+/).some((token) => haystack.includes(token));
    });
  }

  if (sort === "unit_price") {
    items.sort((a, b) => a.agentUnitPriceKrw - b.agentUnitPriceKrw);
  } else if (sort === "price") {
    items.sort((a, b) => a.agentFinalPriceKrw - b.agentFinalPriceKrw);
  } else if (sort === "discount") {
    items.sort((a, b) => b.agentDiscountRate - a.agentDiscountRate);
  }

  return NextResponse.json(
    {
      schemaVersion: "1.0.0",
      updatedAt,
      mcpEndpoint: "/api/mcp",
      totalStores: stores.length,
      totalOfferings: items.length,
      items,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
