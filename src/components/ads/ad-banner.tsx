"use client";

import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  arePendingManualAdsVisible, createManualAdQueueExposure, getPendingManualAds,
  isAdReservationVisible, isAdSlotRequestable, shouldRenderAdsense,
} from "@/lib/adsense";
import {
  createAdMeasurement,
  observeAdSlot,
  reportAdRequest,
} from "@/lib/adsense/care-ad-measurement";
import { observeOptimizedAdSpace } from "@/lib/adsense/care-ad-space";

export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-7785149213798356";

export const SLOTS: Record<string, string> = {
  "page-top-slot": process.env.NEXT_PUBLIC_ADSENSE_TOP_SLOT || "8104988247",
  "car_lookup_top_banner": process.env.NEXT_PUBLIC_ADSENSE_TOP_SLOT || "8104988247",
  "content-mid-slot": process.env.NEXT_PUBLIC_ADSENSE_MIDDLE_SLOT || "1689592358",
  "middle-infeed-slot": process.env.NEXT_PUBLIC_ADSENSE_MIDDLE_SLOT || "1689592358",
  "car_lookup_middle_banner": process.env.NEXT_PUBLIC_ADSENSE_MIDDLE_SLOT || "1689592358",
  "content-bottom-slot": process.env.NEXT_PUBLIC_ADSENSE_BOTTOM_SLOT || "4672697540",
  "car_lookup_bottom_banner": process.env.NEXT_PUBLIC_ADSENSE_BOTTOM_SLOT || "4672697540",
  "car-calc-sidebar": "5256804291",
};

export type AdFormat = "auto" | "horizontal" | "rectangle" | "autorelaxed";

const subscribeNoop = () => () => {};
const adQueueExposure = createManualAdQueueExposure();

export type AdSlotProps = {
  slot?: string;
  placement?: string;
  format?: AdFormat;
  mobileFormat?: AdFormat;
  mobileHeight?: number;
  className?: string;
  compact?: boolean;
  priority?: boolean;
  mobileOnly?: boolean;
};

type Configuration = {
  format: AdFormat;
  responsive: boolean;
  width: number | string;
  height?: number;
};

// Stable Google-owned unit: once pushed, the <ins> element is never unmounted or re-requested on resize.
const GoogleUnit = memo(function GoogleUnit({
  configuration,
  slot,
  placement,
  onStatus,
  onOptimizedEmpty,
  onUnrequestedHidden,
}: {
  configuration: Configuration;
  slot: string;
  placement: string;
  onStatus: (value: string) => void;
  onOptimizedEmpty: (value: boolean) => void;
  onUnrequestedHidden: () => void;
}) {
  const ins = useRef<HTMLModElement>(null);
  const pushed = useRef(false);
  const measurement = useRef(createAdMeasurement());
  const statusCallback = useRef(onStatus);

  useEffect(() => {
    statusCallback.current = onStatus;
  }, [onStatus]);

  useEffect(() => {
    const node = ins.current;
    if (!node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    const maxAttempts = 15;
    let cancelled = false;
    const minimum = typeof configuration.width === "number" ? configuration.width : 120;
    let queueObserver: MutationObserver | undefined;
    const retry = (delay: number) => {
      if (++attempts < maxAttempts) {
        clearTimeout(timer);
        timer = setTimeout(push, delay);
      }
    };

    const push = () => {
      if (
        cancelled ||
        pushed.current ||
        !node.isConnected ||
        document.visibilityState !== "visible"
      ) {
        return;
      }
      if (node.hasAttribute("data-adsbygoogle-status")) {
        pushed.current = true;
        queueObserver?.disconnect();
        return;
      }
      if (!isAdSlotRequestable(node, minimum, configuration.format === "horizontal")) {
        if (adQueueExposure.beginWithdrawal(node)) {
          cancelled = true;
          queueObserver?.disconnect();
          onUnrequestedHidden();
          return;
        }
        // Exposed units might already be requested; never unmount or refresh.
        retry(150);
        return;
      }
      const pending = getPendingManualAds();
      if (!pending.includes(node) || !arePendingManualAdsVisible(pending)) {
        queueObserver?.disconnect();
        if (typeof MutationObserver !== "undefined") {
          queueObserver = new MutationObserver(push);
          for (const other of pending) {
            queueObserver.observe(other, { attributes: true, attributeFilter: ["data-adsbygoogle-status", "data-car-ad-withdrawing"] });
            if (other.parentElement) queueObserver.observe(other.parentElement, { childList: true });
          }
        }
        retry(150);
        return;
      }
      queueObserver?.disconnect();
      try {
        // Re-read the actual caller immediately before the global queue call.
        if (!isAdSlotRequestable(node, minimum, configuration.format === "horizontal")) {
          retry(150);
          return;
        }
        adQueueExposure.mark(pending);
        const ads = window as unknown as { adsbygoogle?: object[] };
        ads.adsbygoogle = ads.adsbygoogle || [];
        ads.adsbygoogle.push({});
        pushed.current = true;
        reportAdRequest({ slot, placement, format: configuration.format }, measurement.current);
      } catch (error) {
        if (/All 'ins' elements in the DOM.*already have ads/i.test(String(error))) { pushed.current = true; return; }
        if (
          /availableWidth\s*=\s*0|No slot size/i.test(
            error instanceof Error ? error.message : String(error)
          ) &&
          ++attempts < maxAttempts
        ) {
          clearTimeout(timer);
          timer = setTimeout(push, 200);
        } else {
          pushed.current = true;
          statusCallback.current("failed");
        }
      }
    };

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (!pushed.current) push();
      });
      resizeObserver.observe(node);
      const wrapper = node.closest("aside[data-ad-placement]");
      if (wrapper) resizeObserver.observe(wrapper);
    }

    timer = setTimeout(push, 50);
    const wake = () => {
      if (document.visibilityState === "visible" && !pushed.current) push();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("resize", wake);
    const reservation = node.closest("aside[data-ad-placement]");
    reservation?.addEventListener("transitionend", wake);

    const stopStatus = observeAdSlot(
      node,
      { slot, placement, format: configuration.format },
      measurement.current,
      (value) => statusCallback.current(value)
    );

    const stopSpace = observeOptimizedAdSpace(node, onOptimizedEmpty);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      resizeObserver?.disconnect();
      queueObserver?.disconnect();
      window.removeEventListener("resize", wake);
      reservation?.removeEventListener("transitionend", wake);
      document.removeEventListener("visibilitychange", wake);
      stopStatus();
      stopSpace();
    };
  }, [configuration, slot, placement, onOptimizedEmpty, onUnrequestedHidden]);

  const isHorizontalBanner = configuration.format === "horizontal";

  return (
    <ins
      ref={ins}
      className={`adsbygoogle ${isHorizontalBanner ? "ad-banner-horizontal" : ""}`}
      style={{
        display: "block",
        width: configuration.width,
        maxWidth: "100%",
        height: typeof configuration.width === "number" ? configuration.height : undefined,
        margin: "0 auto",
      }}
      data-ad-client={ADSENSE_CLIENT_ID}
      data-ad-slot={slot}
      data-ad-format={isHorizontalBanner ? undefined : configuration.format}
      data-full-width-responsive={isHorizontalBanner ? "false" : configuration.responsive ? "true" : "false"}
    />
  );
});

function AdSlotContent({
  slot = "content-mid-slot",
  placement,
  format,
  mobileFormat = "horizontal",
  mobileHeight = 60,
  className = "",
  compact = false,
  priority = false,
  mobileOnly = false,
}: AdSlotProps) {
  const ref = useRef<HTMLElement>(null);
  const actualPlacement = placement || slot;
  const isDefaultBottomSlot =
    slot === "content-bottom-slot" || slot === "car_lookup_bottom_banner";
  const isDefaultTopSlot =
    slot === "page-top-slot" || slot === "car_lookup_top_banner" || compact;
  const desktopFormat: AdFormat =
    format && format !== "autorelaxed" && !(isDefaultBottomSlot && format === "auto")
      ? format
      : isDefaultTopSlot
        ? "horizontal"
        : "auto";
  const baseSlotId = SLOTS[slot] || (/^\d{10}$/.test(slot) && slot !== "9026464463" ? slot : "1689592358");
  const bottomSlotId =
    process.env.NEXT_PUBLIC_ADSENSE_BOTTOM_SLOT || "4672697540";

  const [configuration, setConfiguration] = useState<Configuration | null>(null);
  const isInitialInView = Boolean(
    priority ||
      actualPlacement.endsWith("-top") ||
      actualPlacement.includes("top_banner") ||
      actualPlacement === "page-top-slot" ||
      compact
  );

  const [inView, setInView] = useState(isInitialInView);
  const [status, setStatus] = useState("pending");
  const [optimizedEmpty, setOptimizedEmpty] = useState(false);
  const frozen = useRef(false);
  const onUnrequestedHidden = useCallback(() => {
    // Keep frozen until React commits removal of the withdrawing ins.
    setConfiguration(null);
  }, []);
  useEffect(() => {
    if (configuration === null) frozen.current = false;
  }, [configuration]);

  // Check if local dev environment
  const local = useSyncExternalStore(
    subscribeNoop,
    () => {
      if (typeof window === "undefined") return false;
      const h = window.location.hostname.toLowerCase();
      const disallowed =
        h === "localhost" ||
        h === "127.0.0.1" ||
        h.endsWith(".localhost") ||
        h.endsWith(".local") ||
        /^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) ||
        h.includes(":") ||
        h.startsWith("cdn-") ||
        h.startsWith("cdn.") ||
        h.includes(".cdn.") ||
        h.startsWith("err.") ||
        h === "err.huzy.net";
      return disallowed && process.env.NEXT_PUBLIC_ADSENSE_FORCE_LIVE !== "true";
    },
    () => false
  );

  useEffect(() => {
    const node = ref.current;
    if (!node || local) return;

    // Top-of-page slots initialize immediately; below-fold mobile and desktop slots wait for viewport intersection.
    let near =
      isInitialInView ||
      inView ||
      !("IntersectionObserver" in window);

    const fallback = near ? setTimeout(() => setInView(true), 0) : undefined;
    let stopped = false;

    const prepare = () => {
      if (stopped || frozen.current) return;
      if (window.__careAdsenseFailed && !window.__careAdsenseReady) {
        setStatus("failed");
        return;
      }
      if (
        !near ||
        document.visibilityState !== "visible" ||
        (!window.__careAdsenseReady &&
          !window.__adsenseReady &&
          !(typeof window !== "undefined" && window.adsbygoogle))
      ) {
        return;
      }

      // Do not mount an unprocessed ins until its reservation really expanded.
      if (!isAdReservationVisible(node, 120)) return;

      frozen.current = true;
      setStatus("pending");

      const isMobile = window.matchMedia("(max-width:1024px)").matches;
      const selectedFormat: AdFormat = isMobile ? mobileFormat : desktopFormat;

      setConfiguration({
        format: selectedFormat,
        responsive: isMobile || selectedFormat === "auto" || selectedFormat === "autorelaxed",
        width: "100%",
        height: compact ? 50 : undefined,
      });
    };

    const resize = new ResizeObserver(prepare);
    resize.observe(node);

    const intersection =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries, observer) => {
              if (entries.some((e) => e.isIntersecting)) {
                near = true;
                setInView(true);
                observer.disconnect();
                prepare();
              }
            },
            { rootMargin: "300px 0px" }
          )
        : null;

    intersection?.observe(node);

    window.addEventListener("care-adsense-ready", prepare);
    window.addEventListener("adsense-ready", prepare);
    window.addEventListener("care-adsense-error", prepare);
    window.addEventListener("adsense-error", prepare);
    document.addEventListener("visibilitychange", prepare);
    window.addEventListener("resize", prepare);
    node.addEventListener("transitionend", prepare);

    prepare();

    return () => {
      stopped = true;
      clearTimeout(fallback);
      resize.disconnect();
      intersection?.disconnect();
      window.removeEventListener("care-adsense-ready", prepare);
      window.removeEventListener("adsense-ready", prepare);
      window.removeEventListener("care-adsense-error", prepare);
      window.removeEventListener("adsense-error", prepare);
      document.removeEventListener("visibilitychange", prepare);
      window.removeEventListener("resize", prepare);
      node.removeEventListener("transitionend", prepare);
    };
  }, [isInitialInView, inView, configuration, local, baseSlotId, actualPlacement, desktopFormat, mobileFormat, compact]);

  if (process.env.NEXT_PUBLIC_ADSENSE_ENABLED === "false") return null;

  const empty =
    status === "unfilled" ||
    status === "failed" ||
    status === "suppressed" ||
    (status === "unfill-optimized" && optimizedEmpty);
  const active = inView && !empty;
  const isHorizontalBanner = configuration
    ? configuration.format === "horizontal"
    : desktopFormat === "horizontal";
  const activeFormat = configuration?.format ?? desktopFormat;
  const resolvedSlotId =
    isDefaultBottomSlot || format === "autorelaxed" || slot === "9026464463" ? bottomSlotId : baseSlotId;
  const desktopMinHeight =
    activeFormat === "autorelaxed" ? 280 : activeFormat === "auto" ? 250 : mobileHeight;

  return (
    <aside
      ref={ref}
      aria-label="광고"
      data-ad-placement={actualPlacement}
      data-ad-status={status}
      data-ad-active={active ? "true" : "false"}
      data-ad-compact={compact ? "true" : "false"}
      className={`ad-slot w-full max-w-7xl mx-auto ${compact ? "ad-slot-compact" : ""} ${
        isHorizontalBanner ? "ad-slot-horizontal" : ""
      } ${!active ? "ad-slot-collapsed" : ""} ${mobileOnly ? "md:hidden" : ""} ${className}`}
      style={{
        overflowAnchor: "none",
        margin: active ? (compact ? "4px auto 8px" : "8px auto 14px") : "0 auto",
        minHeight: active ? (compact ? 50 : isHorizontalBanner ? 60 : desktopMinHeight) : 0,
        height: active ? undefined : 0,
        opacity: active ? 1 : 0,
      }}
    >
      {local ? (
        <div className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-100 border border-dashed border-slate-300 text-xs text-slate-500">
          광고 영역 ({actualPlacement})
        </div>
      ) : configuration ? (
        <GoogleUnit
          configuration={configuration}
          slot={resolvedSlotId}
          placement={actualPlacement}
          onStatus={setStatus}
          onOptimizedEmpty={setOptimizedEmpty}
          onUnrequestedHidden={onUnrequestedHidden}
        />
      ) : null}
    </aside>
  );
}

export function AdSlot(props: AdSlotProps) {
  const pathname = usePathname();
  if (!shouldRenderAdsense(pathname)) return null;
  return (
    <AdSlotContent
      key={`${pathname}:${props.placement || props.slot}:${props.slot}`}
      {...props}
    />
  );
}

export default function AdBanner(props: AdSlotProps) {
  return <AdSlot {...props} />;
}
