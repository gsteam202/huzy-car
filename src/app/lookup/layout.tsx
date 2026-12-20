import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildBreadcrumbListJsonLd, buildWebApplicationJsonLd } from "@/lib/seo-jsonld";

export const metadata: Metadata = {
  title: "자동차 차종·등급·예상 시세 간편 조회 | CAR HUZY",
  description:
    "차량 모델명 또는 제원 키워드로 신차 출고가, 예상 중고차 시세, 연비, 배기량 및 주요 유지비 정보를 빠르게 조회하세요.",
  keywords: ["차량 시세 조회", "내 차 시세 조회", "자동차 제원 조회", "중고차 시세표", "CAR HUZY"],
  alternates: { canonical: "/lookup" },
  openGraph: {
    title: "자동차 차종·등급·예상 시세 간편 조회 | CAR HUZY",
    description: "국내·수입 차량 제원, 신차 출고가, 예상 시세 즉시 조회.",
    url: "/lookup",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "자동차 차종·등급·예상 시세 간편 조회 | CAR HUZY",
    description: "차량 모델명이나 번호로 신차 출고가와 예상 중고차 시세를 빠르게 조회하세요.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function LookupLayout({ children }: { children: ReactNode }) {
  const pageUrl = "https://car.huzy.net/lookup";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "차량 간편 조회", url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildWebApplicationJsonLd({
        url: pageUrl,
        name: "CAR HUZY 차량번호 실시간 종합정보 조회",
        description:
          "차량번호 입력 한 번으로 자동차기본정보, 제원정보1(엔진·성능), 제원정보2(차체·연비)를 실시간 확인하는 무료 조회 도구입니다.",
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
