import { NextRequest, NextResponse } from "next/server";
import { StoreCategorySchema, type StoreCategory } from "@/lib/types";
import { fetchPixabayCover } from "@/lib/media/pixabay";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawQuery = searchParams.get("q") || "";
  const categoryParsed = StoreCategorySchema.safeParse(
    searchParams.get("category") || "saas"
  );
  const category: StoreCategory = categoryParsed.success
    ? categoryParsed.data
    : "saas";

  const result = await fetchPixabayCover(rawQuery, category);
  return NextResponse.json(result);
}
