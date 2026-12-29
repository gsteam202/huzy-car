import { NextRequest, NextResponse } from "next/server";
import { shouldRenderAdsense } from "@/lib/adsense";
import { QUERY_NOINDEX_HEADER, shouldNoindexQueryPath } from "@/lib/query-robots";

export function proxy(request: NextRequest) {
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostname = hostHeader.split(",")[0].trim().split(":")[0];
  const headers = new Headers(request.headers);
  headers.set("x-car-ads", shouldRenderAdsense(request.nextUrl.pathname, hostname) ? "1" : "0");
  const response = NextResponse.next({ request: { headers } });
  if (shouldNoindexQueryPath(request.nextUrl.pathname, request.nextUrl.search)) {
    response.headers.set("X-Robots-Tag", QUERY_NOINDEX_HEADER);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)", "/privacy/:path*", "/terms/:path*", "/agreement/:path*"],
};
