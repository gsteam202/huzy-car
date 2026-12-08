"use client";

import { useSyncExternalStore } from "react";
import Script from "next/script";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    __adsenseReady?: boolean;
    __adsenseFailed?: boolean;
    __careAdsenseReady?: boolean;
    __careAdsenseFailed?: boolean;
  }
}

export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-7785149213798356";
export const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;

const subscribeNoop = () => () => {};
function isAllowedAdHost(hostname: string) {
  const h = hostname.toLowerCase();
  if (h === "127.0.0.1" || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) || h.includes(":")) return false;
  if (h.startsWith("cdn-") || h.startsWith("cdn.") || h.includes(".cdn.")) return false;
  if (h.startsWith("err.") || h === "err.huzy.net") return false;
  return true;
}

export default function AdsenseScript() {
  const allowedHost = useSyncExternalStore(
    subscribeNoop,
    () => isAllowedAdHost(window.location.hostname),
    () => false
  );
  if (!allowedHost) return null;
  return (
    <Script
      id="google-adsense"
      src={ADSENSE_SRC}
      strategy="afterInteractive"
      crossOrigin="anonymous"
      onReady={() => {
        window.__adsenseReady = true;
        window.__adsenseFailed = false;
        window.__careAdsenseReady = true;
        window.__careAdsenseFailed = false;
        window.dispatchEvent(new Event("adsense-ready"));
        window.dispatchEvent(new Event("care-adsense-ready"));
      }}
      onError={() => {
        window.__adsenseFailed = true;
        window.__careAdsenseFailed = true;
        window.dispatchEvent(new Event("adsense-error"));
        window.dispatchEvent(new Event("care-adsense-error"));
      }}
    />
  );
}
