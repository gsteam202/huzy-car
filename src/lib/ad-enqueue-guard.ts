export const CAR_NEAR_MARGIN_PX = 300;
export const CAR_DESKTOP_MIN_BREAKPOINT_PX = 1025;
export const MAX_ANCESTOR_DEPTH = 16;

export function isInsClaimedByProvider(
  ins:
    | {
        hasAttribute: (name: string) => boolean;
        classList?: { contains: (cls: string) => boolean };
      }
    | null
    | undefined
): boolean {
  if (!ins) return false;
  return (
    ins.hasAttribute("data-adsbygoogle-status") ||
    Boolean(ins.classList?.contains("adsbygoogle-ablated-ad-slot"))
  );
}

export function isDesktopBreakpointActive(): boolean {
  if (typeof window === "undefined") return false;
  if (!Number.isFinite(window.innerWidth) || window.innerWidth < CAR_DESKTOP_MIN_BREAKPOINT_PX) {
    return false;
  }
  if (typeof window.matchMedia !== "function") return false;
  try {
    return !window.matchMedia("(max-width:1024px)").matches;
  } catch {
    return false;
  }
}

export function isElementPaintedVisible(el: HTMLElement | null): boolean {
  if (!el || !el.isConnected) return false;
  try {
    if (
      typeof (el as { checkVisibility?: (opts?: object) => boolean }).checkVisibility === "function"
    ) {
      if (
        !(el as { checkVisibility: (opts?: object) => boolean }).checkVisibility({
          checkOpacity: true,
          checkVisibilityCSS: true,
          contentVisibilityAuto: true,
        })
      ) {
        return false;
      }
    }
    let cur: HTMLElement | null = el;
    for (let depth = 0; cur && depth < MAX_ANCESTOR_DEPTH; depth += 1) {
      const style = window.getComputedStyle(cur);
      if (
        style.display === "none" ||
        style.visibility !== "visible" ||
        style.contentVisibility === "hidden"
      ) {
        return false;
      }
      const op = Number(style.opacity === "" ? "1" : style.opacity);
      if (!Number.isFinite(op) || op <= 0) return false;
      cur = cur.parentElement;
    }
    if (cur) return false;
    return true;
  } catch {
    return false;
  }
}

export function isFixedDesktopEnqueueReady(params: {
  ins: HTMLElement | null;
  parent: HTMLElement | null;
  expectedWidth: number;
  expectedHeight: number;
  marginPx?: number;
}): boolean {
  const { ins, parent, expectedWidth, expectedHeight, marginPx = CAR_NEAR_MARGIN_PX } = params;
  if (!ins || !parent || document.visibilityState !== "visible") return false;
  if (!isDesktopBreakpointActive()) return false;
  if (!isElementPaintedVisible(parent) || !isElementPaintedVisible(ins)) return false;
  if (window.innerWidth <= 0 || window.innerHeight <= 0) return false;
  const pRect = parent.getBoundingClientRect();
  const iRect = ins.getBoundingClientRect();
  if (pRect.width < expectedWidth || pRect.height < expectedHeight) return false;
  if (
    Math.abs(iRect.width - expectedWidth) > 1 ||
    Math.abs(iRect.height - expectedHeight) > 1
  ) {
    return false;
  }
  const near = (r: DOMRect) =>
    r.right > 0 &&
    r.left < window.innerWidth &&
    r.bottom > -marginPx &&
    r.top < window.innerHeight + marginPx;
  return near(pRect) && near(iRect);
}

export type CarPushDecision =
  | { action: "noop" }
  | { action: "claim-latch" }
  | { action: "enqueue" };

export function evaluateCarFixedPushDecision(params: {
  pushed: boolean;
  ins: HTMLElement | null;
  parent: HTMLElement | null;
  expectedWidth: number;
  expectedHeight: number;
  marginPx?: number;
}): CarPushDecision {
  const { pushed, ins, parent, expectedWidth, expectedHeight, marginPx = CAR_NEAR_MARGIN_PX } = params;
  if (pushed || !ins || !ins.isConnected || document.visibilityState !== "visible") {
    return { action: "noop" };
  }
  if (isInsClaimedByProvider(ins)) return { action: "claim-latch" };
  if (
    !isFixedDesktopEnqueueReady({
      ins,
      parent,
      expectedWidth,
      expectedHeight,
      marginPx,
    })
  ) {
    return { action: "noop" };
  }
  return { action: "enqueue" };
}
