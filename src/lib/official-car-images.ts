import { CATALOG_BRANDS, CATALOG_MODELS } from "./car-catalog-data";

export interface OfficialCarAsset {
  brandSlug: string;
  brandNameKo: string;
  modelSlug: string;
  modelNameKo: string;
  officialSiteUrl: string;
  officialImageUrl: string;
  localMirrorUrl: string;
  sourceAttribution: string;
}

export const OFFICIAL_BRAND_LOGOS: Record<string, string> = Object.fromEntries(
  CATALOG_BRANDS.map((b) => [b.slug, b.logoUrl])
);

export const OFFICIAL_CAR_ASSETS: Record<string, OfficialCarAsset> = Object.fromEntries(
  CATALOG_MODELS.map((m) => {
    const brand = CATALOG_BRANDS.find((b) => b.slug === m.brandSlug);
    return [
      m.slug,
      {
        brandSlug: m.brandSlug,
        brandNameKo: brand ? brand.nameKo : m.brandSlug,
        modelSlug: m.slug,
        modelNameKo: m.nameKo,
        officialSiteUrl: m.officialSiteUrl,
        officialImageUrl: m.officialImageUrl,
        localMirrorUrl: m.localMirrorUrl,
        sourceAttribution: m.sourceAttribution,
      },
    ];
  })
);

/**
 * public/images/cars 아래에 실제로 포함된 로컬 미러 파일 목록.
 * 제조사 이미지 요청이 실패했을 때 존재하지 않는 경로(/images/cars/<slug>.png)를
 * 요청해 404를 남기지 않도록, 실제 파일이 있는 미러만 폴백에 사용한다.
 * (tests/official-car-images.test.ts가 디렉터리 내용과 이 목록의 일치를 검증한다.)
 */
export const LOCAL_CAR_IMAGE_FILES: readonly string[] = [
  "avante.jpg",
  "avante.png",
  "bmw-5-series.jpg",
  "bmw-5-series.png",
  "carnival.jpg",
  "carnival.png",
  "casper.jpg",
  "casper.png",
  "e-class.jpeg",
  "genesis-g80.jpg",
  "genesis-g80.png",
  "grandeur.jpg",
  "grandeur.png",
  "model-y.jpg",
  "ray.jpg",
  "ray.png",
  "santafe.jpg",
  "santafe.png",
  "sonata-the-edge.jpg",
  "sonata-the-edge.png",
  "sorento.jpg",
  "sorento.png",
  "sportage.jpg",
  "sportage.png",
  "torres.jpg",
];

const LOCAL_CAR_IMAGE_FILE_SET = new Set<string>(LOCAL_CAR_IMAGE_FILES);

/**
 * 모델의 로컬 미러 URL이 public/images/cars에 실제로 존재할 때만 반환합니다.
 * 존재하지 않으면 undefined (호출부는 다음 폴백으로 넘어간다).
 */
export function getLocalCarMirror(modelSlug: string): string | undefined {
  const asset = OFFICIAL_CAR_ASSETS[modelSlug.toLowerCase()];
  const mirror = asset?.localMirrorUrl;
  if (!mirror) return undefined;
  const fileName = mirror.split("/").pop() || "";
  return LOCAL_CAR_IMAGE_FILE_SET.has(fileName) ? mirror : undefined;
}

/**
 * 모델 슬러그 또는 식별자로 제조사 공식 홈페이지 이미지 URL을 조회합니다.
 */
export function getOfficialCarImage(modelSlug: string, fallback?: string): string {
  const asset = OFFICIAL_CAR_ASSETS[modelSlug.toLowerCase()];
  if (asset && asset.officialImageUrl) {
    return asset.officialImageUrl;
  }
  return fallback || "/images/cars/avante.png";
}

/**
 * 브랜드 슬러그로 제조사 공식 로고 URL을 조회합니다.
 */
export function getOfficialBrandLogo(brandSlug: string): string | undefined {
  return OFFICIAL_BRAND_LOGOS[brandSlug.toLowerCase()];
}

/**
 * 특정 모델의 공식 출처 표기 정보를 조회합니다.
 */
export function getOfficialAttribution(modelSlug: string): string {
  const asset = OFFICIAL_CAR_ASSETS[modelSlug.toLowerCase()];
  return asset ? asset.sourceAttribution : "제조사 공식 홈페이지";
}
