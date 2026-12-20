import { NextRequest, NextResponse } from "next/server";
import { shouldRenderAdsense } from "@/lib/adsense";

export function proxy(request: NextRequest) {
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostname = hostHeader.split(",")[0].trim().split(":")[0];
  const headers = new Headers(request.headers);
  headers.set("x-car-ads", shouldRenderAdsense(request.nextUrl.pathname, hostname) ? "1" : "0");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
