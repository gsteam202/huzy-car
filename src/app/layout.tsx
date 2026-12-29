import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import AdsenseScript from "@/components/ads/adsense-script";
import { AdBlockDetector } from "@/components/ads/adblock-detector";
import { RSS_ALTERNATE_URL, siteMetadata } from "@/lib/metadata";
import {
  ADSENSE_SCRIPT_ID,
  ADSENSE_SRC,
  ADSENSE_STATE_BINDING,
} from "@/lib/adsense";

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // x-car-ads is set by src/proxy.ts from the request host and path so the
  // adsbygoogle.js loader is part of the server HTML on public pages only.
  const requestHeaders = await headers();
  const renderSsrAdsense = requestHeaders.get("x-car-ads") === "1";

  const jsonLdWebsite = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://car.huzy.net/#organization",
        name: "CAR HUZY",
        alternateName: ["카휴지", "Huzy Car"],
        url: "https://car.huzy.net",
        logo: {
          "@type": "ImageObject",
          url: "https://car.huzy.net/icon-512.png",
        },
      },
      {
        "@type": "WebSite",
        "@id": "https://car.huzy.net/#website",
        url: "https://car.huzy.net",
        name: "CAR HUZY",
        description:
          "내 보유 현금과 월 납입금으로 살 수 있는 자동차를 즉시 계산하고 추천해 드립니다.",
        publisher: {
          "@id": "https://car.huzy.net/#organization",
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: "https://car.huzy.net/new-cars?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
        inLanguage: "ko-KR",
      },
    ],
  };

  return (
    <html lang="ko">
      <head>
        {renderSsrAdsense && <meta name="google-adsense-account" content="ca-pub-7785149213798356" />}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="CAR HUZY RSS"
          href={RSS_ALTERNATE_URL}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebsite) }}
        />
        {renderSsrAdsense && (
          <>
            <script
              id={ADSENSE_SCRIPT_ID}
              async
              src={ADSENSE_SRC}
              crossOrigin="anonymous"
              data-car-adsense="ssr"
            />
            <script
              id="google-adsense-state"
              dangerouslySetInnerHTML={{ __html: ADSENSE_STATE_BINDING }}
            />
          </>
        )}
        {renderSsrAdsense && (
          <Script
            id="google-adsense-ad-blocking-recovery"
            async
            src="https://fundingchoicesmessages.google.com/i/pub-7785149213798356?ers=1"
            strategy="afterInteractive"
          />
        )}
        {/* Google Tag Manager */}
        <Script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-M2JCBBBF"
          strategy="afterInteractive"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-800">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          {renderSsrAdsense && <AdBlockDetector />}
          <AdsenseScript documentAdsense={renderSsrAdsense} />
        </Providers>
      </body>
    </html>
  );
}
