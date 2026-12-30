import { NextRequest, NextResponse } from "next/server";
import { plazaRepo } from "@/lib/db/json-store";
import { CreateStoreInputSchema } from "@/lib/types";
import { fetchPixabayCover } from "@/lib/media/pixabay";

export async function GET() {
  const stores = await plazaRepo.getAllStores();
  return NextResponse.json({ total: stores.length, stores });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "유효한 JSON 형식이 아닙니다." },
      { status: 400 }
    );
  }

  const parsed = CreateStoreInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "입력값을 확인해 주세요.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = { ...parsed.data };

  // If merchant didn't upload their own photo, automatically fetch industry-matched Pixabay cover + gallery!
  if (input.coverImageSource !== "upload" && input.coverImageSource !== "pixabay") {
    const offeringNames = input.offerings.map((o) => o.name).join(" ");
    const searchSeed = `${input.name} ${input.summary} ${offeringNames}`;
    const matched = await fetchPixabayCover(searchSeed, input.category);
    input.coverImageUrl = matched.imageUrl;
    input.coverImageSource = matched.source;
    input.galleryImages = matched.candidates.map((c) => c.url);
  }

  const store = await plazaRepo.createStore(input);
  return NextResponse.json(
    {
      created: true,
      store,
      storeUrl: `/stores/${store.slug}`,
    },
    { status: 201 }
  );
}
