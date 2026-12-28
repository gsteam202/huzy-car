import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildBreadcrumbListJsonLd, buildWebApplicationJsonLd } from "@/lib/seo-jsonld";

const title = "차량번호로 자동차 제원 조회 | 배기량·연료·연비 - CAR HUZY";
const description =
  "차량번호를 입력하면 자동차 기본정보와 제원을 조회할 수 있습니다. 배기량, 연료 종류, 차체 크기와 복합연비를 한눈에 확인하세요.";

export const metadata: Metadata = {
  title,
  description,
  keywords: ["차량번호 조회", "자동차 기본정보", "자동차 제원 조회", "배기량", "연비", "CAR HUZY"],
  alternates: { canonical: "/lookup" },
  openGraph: {
    title,
    description,
    url: "/lookup",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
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
