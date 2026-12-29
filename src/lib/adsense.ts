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

// Cross the ad policy boundary with a new document, so a loaded SDK never
// survives a supported public-to-private navigation in the shared layout.
export function requiresAdDocumentNavigation(from: string | null, to: string): boolean {
  if (!to.startsWith("/") || to.startsWith("//")) return false;
  return from === null || shouldRenderAdsense(from) !== shouldRenderAdsense(to);
}

export function safeDocumentCallback(value: string | null | undefined, origin: string): string {
  try {
    const target = new URL(value || "/", origin);
    if (target.origin !== origin || !["http:", "https:"].includes(target.protocol)) return "/";
    // A path beginning with // must not become a network-path reference when assigned.
    if (target.pathname.startsWith("//")) return "/";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/";
  }
}

// Binds the SSR <script id="google-adsense"> load/error state to the globals and
// events the client ad slots listen for (same contract the old next/script
// onReady/onError handlers provided).
export const ADSENSE_STATE_BINDING = `(function(){var s=document.getElementById('google-adsense');if(!s)return;function ready(){window.__adsenseReady=true;window.__adsenseFailed=false;window.__careAdsenseReady=true;window.__careAdsenseFailed=false;window.dispatchEvent(new Event('adsense-ready'));window.dispatchEvent(new Event('care-adsense-ready'));}function failed(){window.__adsenseFailed=true;window.__careAdsenseFailed=true;window.dispatchEvent(new Event('adsense-error'));window.dispatchEvent(new Event('care-adsense-error'));}if(window.__adsenseReady||(window.adsbygoogle&&window.adsbygoogle.loaded))return ready();s.addEventListener('load',ready);s.addEventListener('error',failed);})();`;


/** A manual slot may initialize only while its real reserved wrapper is visible.
 * Responsive auto units can have zero intrinsic ins height before the SDK fills
 * them; their reserved wrapper, rather than the pre-fill ins, must have height.
 */
export function isAdSlotRequestable(
  node: HTMLElement,
  minimumWidth: number,
  horizontal: boolean,
  readStyle: (element: Element) => Pick<CSSStyleDeclaration, "display" | "visibility" | "opacity" | "contentVisibility"> = (element) => getComputedStyle(element),
): boolean {
  if (!node.isConnected) return false;
  const wrapper = node.closest<HTMLElement>("aside[data-ad-placement]");
  if (!wrapper || wrapper.dataset.adActive !== "true" || wrapper.classList.contains("ad-slot-collapsed")) return false;
  const reservation = wrapper.getBoundingClientRect();
  const unit = node.getBoundingClientRect();
  if (!(reservation.width >= minimumWidth && reservation.height > 0 && unit.width >= minimumWidth)) return false;
  if (horizontal && !(unit.height > 0)) return false;
  for (let element: Element | null = node; element; element = element.parentElement) {
    const style = readStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" ||
        style.contentVisibility === "hidden" || Number(style.opacity) === 0) return false;
  }
  return true;
}
