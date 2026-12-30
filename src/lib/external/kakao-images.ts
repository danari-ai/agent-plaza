export interface KakaoWebPhoto {
  imageUrl: string;
  thumbnailUrl: string;
  siteName: string;
  docUrl: string;
  width: number;
  height: number;
}

/**
 * 카카오 공식 Daum 이미지 검색 API (dapi.kakao.com/v2/search/image)
 * 실제 매장명 + 지역 키워드로 웹에 공개된 매장 참고 사진과 출처를 합법적으로 조회합니다.
 */
export async function fetchKakaoWebStorePhotos(
  storeName: string,
  districtOrAddress: string,
  maxCount = 4
): Promise<KakaoWebPhoto[]> {
  const restKey = process.env.KAKAO_REST_API_KEY?.trim();
  if (!restKey || !storeName.trim()) return [];

  // Extract short district token (e.g. "성동구", "성수동", "강남구") to boost precision
  const districtTokens = districtOrAddress
    .split(/\s+/)
    .filter((t) => t.endsWith("구") || t.endsWith("동") || t.endsWith("시"))
    .slice(0, 2)
    .join(" ");

  const query = `${districtTokens} ${storeName}`.trim();

  try {
    const url =
      `https://dapi.kakao.com/v2/search/image` +
      `?query=${encodeURIComponent(query)}&size=${Math.min(maxCount + 4, 10)}&sort=accuracy`;

    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${restKey}` },
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 3600 },
    });

    if (!res.ok) return [];

    const json = (await res.json()) as {
      documents?: Array<{
        image_url?: string;
        thumbnail_url?: string;
        display_sitename?: string;
        doc_url?: string;
        width?: number;
        height?: number;
      }>;
    };

    const docs = json.documents ?? [];
    const results: KakaoWebPhoto[] = [];

    for (const d of docs) {
      if (!d.thumbnail_url && !d.image_url) continue;
      // Prefer reliable HTTPS URLs (daumcdn thumbnail is always HTTPS & hotlink-safe)
      const thumb = (d.thumbnail_url || "").replace(/^http:\/\//i, "https://");
      const full = (d.image_url || thumb).replace(/^http:\/\//i, "https://");
      results.push({
        imageUrl: full,
        thumbnailUrl: thumb || full,
        siteName: d.display_sitename || "웹 검색",
        docUrl: d.doc_url || "",
        width: d.width || 640,
        height: d.height || 480,
      });
      if (results.length >= maxCount) break;
    }

    return results;
  } catch {
    return [];
  }
}
