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
