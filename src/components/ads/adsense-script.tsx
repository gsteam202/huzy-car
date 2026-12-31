"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ADSENSE_CLIENT_ID,
  ADSENSE_SCRIPT_ID,
  ADSENSE_SRC,
  shouldRenderAdsense,
} from "@/lib/adsense";

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { loaded?: boolean };
    __adsenseReady?: boolean;
    __adsenseFailed?: boolean;
    __careAdsenseReady?: boolean;
    __careAdsenseFailed?: boolean;
  }
}

export { ADSENSE_CLIENT_ID, ADSENSE_SRC };

function markReady() {
  window.__adsenseReady = true;
  window.__adsenseFailed = false;
  window.__careAdsenseReady = true;
  window.__careAdsenseFailed = false;
  window.dispatchEvent(new Event("adsense-ready"));
  window.dispatchEvent(new Event("care-adsense-ready"));
}

function markFailed() {
  window.__adsenseFailed = true;
  window.__careAdsenseFailed = true;
  window.dispatchEvent(new Event("adsense-error"));
  window.dispatchEvent(new Event("care-adsense-error"));
}

/**
 * The adsbygoogle.js loader is rendered directly in the server HTML <head> by
 * the root layout. This client component only syncs its state and injects the
 * loader on client-side navigations that enter a monetized public route from an
 * excluded route (e.g. admin/auth), without ever duplicating the script.
 */
export default function AdsenseScript() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const noAdsMarked = Boolean(document.querySelector('[data-car-no-ads="true"]'));
    if (noAdsMarked || !shouldRenderAdsense(pathname || "/", window.location.hostname)) {
      document.getElementById(ADSENSE_SCRIPT_ID)?.remove();
      return;
    }

    const existing = document.getElementById(ADSENSE_SCRIPT_ID);
    if (existing) {
      if (window.adsbygoogle?.loaded) markReady();
      return;
    }

    const script = document.createElement("script");
    script.id = ADSENSE_SCRIPT_ID;
    script.async = true;
    script.src = ADSENSE_SRC;
    script.crossOrigin = "anonymous";
    script.addEventListener("load", markReady);
    script.addEventListener("error", markFailed);
    document.head.appendChild(script);
  }, [pathname]);

  return null;
}
