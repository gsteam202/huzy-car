export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-7785149213798356";

export const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;

export const ADSENSE_SCRIPT_ID = "google-adsense";

export function isAllowedAdHost(hostname?: string | null): boolean {
  if (!hostname) return true;
  const h = hostname.toLowerCase().split(":")[0];
  if (h === "127.0.0.1" || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) || h.includes(":")) return false;
  if (h.startsWith("cdn-") || h.startsWith("cdn.") || h.includes(".cdn.")) return false;
  if (h.startsWith("err.") || h === "err.huzy.net") return false;
  return true;
}

const NON_MONETIZED_PATHS = ["/admin", "/mypage", "/auth", "/community/write", "/api", "/privacy", "/terms", "/agreement"];

export function shouldRenderAdsense(pathname: string | null | undefined, hostname?: string | null): boolean {
  if (!isAllowedAdHost(hostname)) return false;
  const path = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (NON_MONETIZED_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return false;
  return true;
}

// Binds the SSR <script id="google-adsense"> load/error state to the globals and
// events the client ad slots listen for (same contract the old next/script
// onReady/onError handlers provided).
export const ADSENSE_STATE_BINDING = `(function(){var s=document.getElementById('google-adsense');if(!s)return;function ready(){window.__adsenseReady=true;window.__adsenseFailed=false;window.__careAdsenseReady=true;window.__careAdsenseFailed=false;window.dispatchEvent(new Event('adsense-ready'));window.dispatchEvent(new Event('care-adsense-ready'));}function failed(){window.__adsenseFailed=true;window.__careAdsenseFailed=true;window.dispatchEvent(new Event('adsense-error'));window.dispatchEvent(new Event('care-adsense-error'));}if(window.__adsenseReady||(window.adsbygoogle&&window.adsbygoogle.loaded))return ready();s.addEventListener('load',ready);s.addEventListener('error',failed);})();`;

// Dedicated fixed-size desktop Display units on canonical car.huzy.net (issued 2027-01-02).
export const CAR_CANONICAL_AD_HOST = "car.huzy.net";

export const CAR_DESKTOP_FIXED_DISPLAY_SLOTS = Object.freeze({
  top: Object.freeze({ slot: "6550820531", width: 728, height: 90 }),
  middle: Object.freeze({ slot: "7576127593", width: 728, height: 90 }),
  bottom: Object.freeze({ slot: "4316227796", width: 728, height: 90 }),
  sidebar: Object.freeze({ slot: "1868448841", width: 300, height: 250 }),
} as const);

function isCanonicalCarAdHost(hostname?: string | null): boolean {
  if (!hostname) return false;
  const h = hostname.trim().toLowerCase().replace(/:443$/, "").replace(/\.$/, "");
  return h === CAR_CANONICAL_AD_HOST;
}

export function resolveCarDesktopFixedDisplaySlot(
  slotKey: string | undefined,
  availableWidth: number,
  hostname?: string | null,
): { isFixed: true; slot: string; width: number; height: number } | { isFixed: false } {
  if (
    ADSENSE_CLIENT_ID !== "ca-pub-7785149213798356" ||
    !isCanonicalCarAdHost(hostname) ||
    !Number.isFinite(availableWidth) ||
    !slotKey
  ) {
    return { isFixed: false };
  }
  const key =
    slotKey === "page-top-slot" || slotKey === "car_lookup_top_banner"
      ? "top"
      : slotKey === "content-mid-slot" || slotKey === "middle-infeed-slot" || slotKey === "car_lookup_middle_banner"
        ? "middle"
        : slotKey === "content-bottom-slot" || slotKey === "car_lookup_bottom_banner"
          ? "bottom"
          : slotKey === "car-calc-sidebar"
            ? "sidebar"
            : null;
  if (!key) return { isFixed: false };
  const unit = CAR_DESKTOP_FIXED_DISPLAY_SLOTS[key];
  if (availableWidth < unit.width) return { isFixed: false };
  return { isFixed: true, slot: unit.slot, width: unit.width, height: unit.height };
}
