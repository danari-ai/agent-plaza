import type { StoreCategory } from "@/lib/types";
import { fetchPixabayCover } from "@/lib/media/pixabay";
import { fetchKakaoWebStorePhotos } from "@/lib/external/kakao-images";

export interface DiscoveredLocalMerchant {
  externalId: string;
  name: string;
  category: StoreCategory;
  subIndustry: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  dataSource: "PUBLIC_DATA_API" | "TOUR_API" | "KAKAO_LOCAL_API" | "FALLBACK_SEED";
  imageUrl: string;
  kakaoPlaceUrl?: string;
  phone?: string;
  description: string;
  status: "UNDER_CONSTRUCTION";
}

export interface LocalDiscoveryResponse {
  lat: number;
  lng: number;
  radiusMeters: number;
  sources: {
    publicDataApi: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
    tourApi: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
    kakaoLocalApi: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
  };
  merchants: DiscoveredLocalMerchant[];
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function extractDistrict(address: string): string {
  const parts = address.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].replace(/(특별시|광역시|특별자치시|특별자치도|도)$/, "")} ${parts[1]}`;
  }
  return parts[0] || "내 주변";
}

async function fetchPublicDataMerchants(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<{
  status: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
  items: Omit<DiscoveredLocalMerchant, "imageUrl" | "distanceMeters" | "status">[];
}> {
  const apiKey = process.env.PUBLIC_DATA_API_KEY?.trim();
  if (!apiKey) return { status: "FALLBACK_NO_KEY", items: [] };

  try {
    const cappedRadius = Math.min(Math.max(radiusMeters, 500), 2000);
    const keyParam = apiKey.includes("%") ? apiKey : encodeURIComponent(apiKey);
    const url =
      `https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInRadius` +
      `?serviceKey=${keyParam}&radius=${cappedRadius}&cx=${lng}&cy=${lat}` +
      `&numOfRows=40&pageNo=1&type=json`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return { status: "ERROR", items: [] };

    const json = (await res.json()) as {
      body?: {
        items?: Array<{
          bizesId?: string;
          bizesNm?: string;
          indsLclsNm?: string;
          indsMclsNm?: string;
          indsSclsNm?: string;
          rdnmAdr?: string;
          lnoAdr?: string;
          lat?: number | string;
          lon?: number | string;
        }>;
      };
    };

    const rawItems = json.body?.items ?? [];
    const items = rawItems
      .filter((i) => i.bizesNm && i.lat && i.lon)
      .slice(0, 35)
      .map((i) => {
        const address = i.rdnmAdr || i.lnoAdr || "주소 정보 확인 중";
        const sub = i.indsSclsNm || i.indsMclsNm || i.indsLclsNm || "소상공인 매장";
        return {
          externalId: `sdsc_${i.bizesId ?? Math.random().toString(36).slice(2, 8)}`,
          name: i.bizesNm!,
          category: "local_dining" as const,
          subIndustry: sub,
          district: extractDistrict(address),
          address,
          lat: Number(i.lat),
          lng: Number(i.lon),
          dataSource: "PUBLIC_DATA_API" as const,
          description: `소상공인시장진흥공단 상가정보 공공데이터 실시간 조회 (${sub})`,
        };
      });

    return { status: "LIVE", items };
  } catch {
    return { status: "ERROR", items: [] };
  }
}

async function fetchTourApiMerchants(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<{
  status: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
  items: Array<
    Omit<DiscoveredLocalMerchant, "imageUrl" | "distanceMeters" | "status"> & {
      realImageUrl?: string;
    }
  >;
}> {
  const apiKey = process.env.TOUR_API_KEY?.trim();
  if (!apiKey) return { status: "FALLBACK_NO_KEY", items: [] };

  try {
    const cappedRadius = Math.min(Math.max(radiusMeters, 1000), 10000);
    const keyParam = apiKey.includes("%") ? apiKey : encodeURIComponent(apiKey);
    const url =
      `https://apis.data.go.kr/B551011/KorService2/locationBasedList2` +
      `?serviceKey=${keyParam}&numOfRows=6&pageNo=1&MobileOS=ETC&MobileApp=AgentPlaza&_type=json` +
      `&arrange=E&mapX=${lng}&mapY=${lat}&radius=${cappedRadius}&contentTypeId=39`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return { status: "ERROR", items: [] };

    const json = (await res.json()) as {
      response?: {
        body?: {
          items?:
            | string
            | {
                item?: Array<{
                  contentid?: string;
                  title?: string;
                  addr1?: string;
                  mapx?: string;
                  mapy?: string;
                  tel?: string;
                  firstimage?: string;
                  firstimage2?: string;
                }>;
              };
        };
      };
    };

    const container = json.response?.body?.items;
    const rawItems =
      container && typeof container === "object" && Array.isArray(container.item)
        ? container.item
        : [];

    const items = rawItems
      .filter((i) => i.title && i.mapx && i.mapy)
      .slice(0, 6)
      .map((i) => {
        const address = i.addr1 || "대한민국 로컬";
        const rawImg = i.firstimage || i.firstimage2 || undefined;
        const realImageUrl = rawImg
          ? rawImg.replace(/^http:\/\//i, "https://")
          : undefined;
        return {
          externalId: `tour_${i.contentid ?? Math.random().toString(36).slice(2, 8)}`,
          name: i.title!,
          category: "local_dining" as const,
          subIndustry: i.title!.includes("카페") ? "카페·커피" : "로컬 맛집·식당",
          district: extractDistrict(address),
          address,
          lat: Number(i.mapy),
          lng: Number(i.mapx),
          dataSource: "TOUR_API" as const,
          phone: i.tel || undefined,
          realImageUrl,
          description: "한국관광공사 TourAPI 위치 기반 실시간 추천 소상공인 매장",
        };
      });

    return { status: "LIVE", items };
  } catch {
    return { status: "ERROR", items: [] };
  }
}

async function fetchKakaoLocalMerchants(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<{
  status: "LIVE" | "FALLBACK_NO_KEY" | "ERROR";
  items: Omit<DiscoveredLocalMerchant, "imageUrl" | "distanceMeters" | "status">[];
}> {
  const restKey = process.env.KAKAO_REST_API_KEY?.trim();
  if (!restKey) return { status: "FALLBACK_NO_KEY", items: [] };

  try {
    const cappedRadius = Math.min(Math.max(radiusMeters, 500), 20000);
    const groups = [
      { code: "FD6", fallback: "음식점", size: 15 },
      { code: "CE7", fallback: "카페", size: 12 },
      { code: "HP8", fallback: "병원·의원", size: 8 },
      { code: "PM9", fallback: "약국", size: 6 },
      { code: "AC5", fallback: "학원·교육", size: 8 },
      { code: "AD5", fallback: "숙박·호텔", size: 6 },
    ];

    const responses = await Promise.all(
      groups.map(async ({ code, fallback, size }) => {
        const url =
          `https://dapi.kakao.com/v2/local/search/category.json` +
          `?category_group_code=${code}&x=${lng}&y=${lat}&radius=${cappedRadius}&size=${size}&sort=distance`;
        const res = await fetch(url, {
          headers: { Authorization: `KakaoAK ${restKey}` },
          signal: AbortSignal.timeout(4500),
          cache: "no-store",
        });
        if (!res.ok) return null;
        const json = (await res.json()) as {
          documents?: Array<{
            id: string;
            place_name: string;
            category_name: string;
            road_address_name: string;
            address_name: string;
            x: string;
            y: string;
            place_url: string;
            phone: string;
          }>;
        };
        return (json.documents ?? []).map((doc) => {
          const address =
            doc.road_address_name || doc.address_name || "주소 정보 확인 중";
          const catTail =
            doc.category_name?.split(">").pop()?.trim() || fallback;
          return {
            externalId: `kakao_${doc.id}`,
            name: doc.place_name,
            category: "local_dining" as const,
            subIndustry: catTail,
            district: extractDistrict(address),
            address,
            lat: Number(doc.y),
            lng: Number(doc.x),
            dataSource: "KAKAO_LOCAL_API" as const,
            kakaoPlaceUrl: doc.place_url || undefined,
            phone: doc.phone || undefined,
            description: `카카오 로컬 실시간 조회 (${doc.category_name || catTail})`,
          };
        });
      })
    );

    if (responses.every((r) => r === null)) {
      return { status: "ERROR", items: [] };
    }

    return {
      status: "LIVE",
      items: responses.flat().filter((x): x is NonNullable<typeof x> => x !== null),
    };
  } catch {
    return { status: "ERROR", items: [] };
  }
}

export async function discoverNearbyMerchants(
  lat: number,
  lng: number,
  radiusMeters = 1500
): Promise<LocalDiscoveryResponse> {
  const [pubRes, tourRes, kakaoRes] = await Promise.all([
    fetchPublicDataMerchants(lat, lng, radiusMeters),
    fetchTourApiMerchants(lat, lng, radiusMeters),
    fetchKakaoLocalMerchants(lat, lng, radiusMeters),
  ]);

  // Merge & deduplicate by normalized name, prioritizing Kakao (has place_url & phone) + TourAPI (has real photo)
  const mergedMap = new Map<
    string,
    Omit<DiscoveredLocalMerchant, "imageUrl" | "distanceMeters" | "status"> & {
      realImageUrl?: string;
    }
  >();

  for (const item of [...kakaoRes.items, ...tourRes.items, ...pubRes.items]) {
    const key = item.name.replace(/\s+/g, "").toLowerCase();
    const existing = mergedMap.get(key);
    if (!existing) {
      mergedMap.set(key, item);
    } else {
      mergedMap.set(key, {
        ...existing,
        kakaoPlaceUrl: existing.kakaoPlaceUrl || item.kakaoPlaceUrl,
        phone: existing.phone || item.phone,
        realImageUrl:
          existing.realImageUrl ||
          ("realImageUrl" in item && typeof item.realImageUrl === "string"
            ? item.realImageUrl
            : undefined),
      });
    }
  }

  // Sort by distance first so closest merchants get priority web-photo enrichment
  const combined = Array.from(mergedMap.values())
    .map((item) => ({
      ...item,
      distanceMeters: haversineMeters(lat, lng, item.lat, item.lng),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 60);

  // Enrich photos: top 12 closest get live Kakao Web Image Search, rest use TourAPI or cached Pixabay industry photo (fast!)
  const photoCache = new Map<string, string>();
  const merchants: DiscoveredLocalMerchant[] = await Promise.all(
    combined.map(async (item, idx) => {
      let imageUrl = item.realImageUrl;
      if (!imageUrl && idx < 12) {
        const webPhotos = await fetchKakaoWebStorePhotos(
          item.name,
          item.address || item.district,
          1
        );
        if (webPhotos.length > 0) {
          imageUrl = webPhotos[0].thumbnailUrl;
        }
      }
      if (!imageUrl) {
        const cacheKey = `${item.category}:${item.subIndustry}`;
        if (!photoCache.has(cacheKey)) {
          const cover = await fetchPixabayCover(
            `${item.subIndustry} ${item.name}`,
            item.category
          );
          photoCache.set(cacheKey, cover.imageUrl);
        }
        imageUrl = photoCache.get(cacheKey)!;
      }

      return {
        externalId: item.externalId,
        name: item.name,
        category: item.category,
        subIndustry: item.subIndustry,
        district: item.district,
        address: item.address,
        lat: item.lat,
        lng: item.lng,
        distanceMeters: item.distanceMeters,
        dataSource: item.dataSource,
        imageUrl,
        kakaoPlaceUrl: item.kakaoPlaceUrl,
        phone: item.phone,
        description: item.description,
        status: "UNDER_CONSTRUCTION",
      };
    })
  );

  return {
    lat,
    lng,
    radiusMeters,
    sources: {
      publicDataApi: pubRes.status,
      tourApi: tourRes.status,
      kakaoLocalApi: kakaoRes.status,
    },
    merchants,
  };
}
