"use client";

import type { ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { requiresAdDocumentNavigation } from "@/lib/adsense";

type Props = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  href: string;
  prefetch?: boolean;
};

/** Native navigation only at the public/ad-free boundary; preserve ordinary Next links. */
export default function AdRouteLink({ href, prefetch, ...props }: Props) {
  const pathname = usePathname();
  if (requiresAdDocumentNavigation(pathname, href)) {
    // Intentionally a native document transition, not an SPA route change.
    return <a href={href} {...props} />;
  }
  return <Link href={href} prefetch={prefetch} {...props} />;
}
