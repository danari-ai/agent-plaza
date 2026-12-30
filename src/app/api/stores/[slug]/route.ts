import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plazaRepo } from "@/lib/db/json-store";
import { BrandDnaSchema } from "@/lib/design/brand-dna";

const PatchStoreDesignSchema = z.object({
  brandDna: BrandDnaSchema.optional(),
  accentColor: z.string().optional(),
  coverImageUrl: z.string().optional(),
  galleryImages: z.array(z.string()).optional(),
  coverImageSource: z.enum(["upload", "pixabay", "preset"]).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const store = await plazaRepo.getStoreBySlug(slug);
  if (!store) {
    return NextResponse.json(
      { error: "STORE_NOT_FOUND", message: "입점사를 찾을 수 없습니다." },
      { status: 404 }
    );
  }
  return NextResponse.json({ store });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "유효한 JSON 요청이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = PatchStoreDesignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await plazaRepo.updateStoreDesign(slug, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "STORE_NOT_FOUND", message: "입점사를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ updated: true, store: updated });
}
