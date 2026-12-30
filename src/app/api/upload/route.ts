import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "NO_FILE", message: "업로드할 이미지 파일을 선택해 주세요." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        {
          error: "INVALID_TYPE",
          message: "JPG, PNG, WEBP 이미지 형식만 업로드할 수 있습니다.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        {
          error: "FILE_TOO_LARGE",
          message: "이미지 크기는 최대 5MB까지 지원합니다.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // On Cloudflare Workers (no writable local disk), return compact Data URL cleanly
    const isWorkers =
      typeof globalThis !== "undefined" && "WebSocketPair" in globalThis;
    if (isWorkers) {
      if (file.size > 1_500_000) {
        return NextResponse.json(
          {
            error: "FILE_TOO_LARGE",
            message: "엣지 배포 환경에서는 1.5MB 이하의 이미지를 업로드해 주세요.",
          },
          { status: 400 }
        );
      }
      const base64 = buffer.toString("base64");
      return NextResponse.json(
        {
          uploaded: true,
          url: `data:${file.type};base64,${base64}`,
        },
        { status: 201 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const fileName = `store-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const filePath = path.join(uploadsDir, fileName);
    fs.writeFileSync(filePath, buffer);

    return NextResponse.json(
      {
        uploaded: true,
        url: `/uploads/${fileName}`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "UPLOAD_FAILED", message: "이미지 업로드 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
