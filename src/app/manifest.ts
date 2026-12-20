import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CAR HUZY - 신차·중고차 가격 비교 및 예산 추천",
    short_name: "CAR HUZY",
    description:
      "신차 가격표, 중고차 실거래 시세, 취등록세·자동차세·할부 계산기와 예산 맞춤 차량 추천을 한곳에서 확인하세요.",
    lang: "ko",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#2563eb",
    categories: ["shopping", "finance", "lifestyle"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "신차 가격표",
        short_name: "신차",
        description: "브랜드별 신차 가격표와 트림별 옵션 비교",
        url: "/new-cars",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "중고차 시세",
        short_name: "중고차",
        description: "중고차 실거래 시세와 감가율 분석",
        url: "/used-cars",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "예산 추천 계산기",
        short_name: "예산계산",
        description: "내 예산과 소득에 맞는 차량 추천",
        url: "/calculator/budget",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "자동차세·취등록세 계산기",
        short_name: "세금계산",
        description: "취등록세와 연간 자동차세 즉시 계산",
        url: "/calculator/tax",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "할부 계산기",
        short_name: "할부계산",
        description: "금리별 월 납입금과 총이자 계산",
        url: "/calculator/installment",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "구매 가이드",
        short_name: "가이드",
        description: "전기차 보조금·세금·중고차 구매 체크리스트",
        url: "/guide",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
