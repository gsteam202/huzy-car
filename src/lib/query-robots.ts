import { MAX_CATALOG_PAGE } from "./catalog-pagination";

export const QUERY_NOINDEX_HEADER = "noindex, follow";

const SKIPPED_PREFIXES = [
  "/api",
  "/_next",
  "/admin",
  "/auth",
  "/mypage",
  "/community/write",
];

const CANONICAL_PAGINATED_PATHS = new Set(["/used-cars", "/community"]);

function normalizePathname(pathname: string): string {
  const clean = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.replace(/\/+$/, "") || "/";
  }
  return clean;
}

function isCanonicalPaginatedQuery(normalizedPath: string, params: URLSearchParams): boolean {
  if (!CANONICAL_PAGINATED_PATHS.has(normalizedPath)) {
    return false;
  }
  const entries = Array.from(params.entries());
  if (entries.length !== 1) {
    return false;
  }
  const [key, value] = entries[0];
  if (key !== "page" || !/^[1-9]\d*$/.test(value)) {
    return false;
  }
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 2 && page <= MAX_CATALOG_PAGE;
}

export function shouldNoindexQueryPath(
  pathname: string | null | undefined,
  search: string | null | undefined,
): boolean {
  if (!search) {
    return false;
  }
  const rawQuery = search.startsWith("?") ? search.slice(1) : search;
  if (!rawQuery) {
    return false;
  }

  const normalizedPath = normalizePathname(pathname || "/");
  if (
    SKIPPED_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }

  const lastSegment = normalizedPath.split("/").pop() || "";
  if (lastSegment.includes(".")) {
    return false;
  }

  const params = new URLSearchParams(rawQuery);
  if (Array.from(params.keys()).length === 0) {
    return false;
  }

  if (isCanonicalPaginatedQuery(normalizedPath, params)) {
    return false;
  }

  return true;
}
