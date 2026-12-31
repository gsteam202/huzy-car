import type { Metadata } from "next";

export const SITE_URL = "https://car.huzy.net";

export const SITE_KEYWORDS = [
  "신차 가격표",
  "중고차 시세",
  "자동차 할부 계산기",
  "예산별 자동차 추천",
  "현대차 가격표",
  "기아차 견적",
  "제네시스 견적",
  "수입차 프로모션",
  "자동차 감가율",
  "카휴지",
  "CAR HUZY",
];

export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/icon-512.png`,
  width: 512,
  height: 512,
  alt: "CAR HUZY 로고",
};

/** "볼보 볼보 XC40"처럼 모델명에 브랜드가 이미 포함된 경우 중복을 제거한 표시명 */
export function carDisplayName(brandNameKo: string, modelNameKo: string): string {
  const brand = brandNameKo.trim();
  const model = modelNameKo.trim();
  if (!brand) return model;
  if (model === brand || model.startsWith(`${brand} `)) return model;
  return `${brand} ${model}`;
}

export const RSS_ALTERNATE_URL = `${SITE_URL}/rss.xml`;

export const siteMetadata: Metadata = {
  title: "CAR HUZY - 대한민국 신차·중고차 가격 비교 및 예산 맞춤 추천",
  description:
    "내 보유 현금과 월 납입금으로 살 수 있는 자동차를 즉시 계산하고 추천해 드립니다. 현대, 기아, 제네시스, 수입차 신차 가격표 및 감가율 분석 중고차 실거래 시세 비교.",
  applicationName: "CAR HUZY",
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "./",
  },
  appleWebApp: {
    capable: true,
    title: "CAR HUZY",
    statusBarStyle: "default",
  },
  keywords: SITE_KEYWORDS,
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  verification: {
    other: {
      "naver-site-verification": "356ee301e0e87d7b038ae3033a166e9a994dbd51",
      "google-site-verification": "XPkg0dTNT-GqQHpv36nb23ZSu2ZsN8NNQ-RhqTf531Q",
      "msvalidate.01": "BE791BD749DEB6457FC7C93C8090B556",
    },
  },
  openGraph: {
    title: "CAR HUZY - 대한민국 자동차 가격 비교 & 구매 예산 추천",
    description: "보유 자금과 월 한도액을 입력하면 구매 가능한 신차·중고차를 실시간으로 자동 추천해 드립니다.",
    url: SITE_URL,
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "CAR HUZY - 대한민국 신차·중고차 가격 비교 및 예산 맞춤 추천",
    description: "내 보유 현금과 월 납입금으로 살 수 있는 자동차를 즉시 계산하고 추천해 드립니다.",
    images: [`${SITE_URL}/icon-512.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

const DEFAULT_NOT_FOUND_TITLE = "페이지를 찾을 수 없습니다 | CAR HUZY";
const DEFAULT_NOT_FOUND_DESCRIPTION =
  "요청하신 차량 정보나 페이지를 찾을 수 없습니다. CAR HUZY에서 신차 가격표, 중고차 시세, 예산별 추천 차량을 찾아보세요.";

export function buildNotFoundMetadata(customTitle?: string): Metadata {
  const title = customTitle || DEFAULT_NOT_FOUND_TITLE;
  return {
    title,
    description: DEFAULT_NOT_FOUND_DESCRIPTION,
    alternates: { canonical: null },
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: {
      title,
      description: DEFAULT_NOT_FOUND_DESCRIPTION,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary", title, description: DEFAULT_NOT_FOUND_DESCRIPTION },
  };
}

export const NOT_FOUND_METADATA: Metadata = buildNotFoundMetadata();
