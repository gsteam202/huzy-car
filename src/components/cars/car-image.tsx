"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Car } from "lucide-react";
import { getOfficialCarImage } from "@/lib/official-car-images";

interface CarImageProps {
  src?: string | null;
  alt: string;
  modelSlug?: string;
  className?: string;
  showOfficialBadge?: boolean;
  priority?: boolean;
  width?: number;
  height?: number;
}

export function CarImage({
  src,
  alt,
  modelSlug,
  className = "w-full h-full object-contain p-2",
  showOfficialBadge = false,
  priority = false,
  width = 800,
  height = 450,
}: CarImageProps) {
  // Determine initial image url: passed src or official manufacturer image
  const officialSrc = modelSlug ? getOfficialCarImage(modelSlug) : undefined;
  const initialUrl = src || officialSrc;

  const [currentSrc, setCurrentSrc] = useState<string | undefined>(initialUrl);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleError = useCallback(() => {
    // If external official CDN failed, try local mirror
    if (modelSlug && currentSrc?.startsWith("http")) {
      setCurrentSrc(`/images/cars/${modelSlug}.png`);
    } else {
      setHasError(true);
    }
  }, [modelSlug, currentSrc]);

  // A source that already failed before hydration never fires onError, leaving a
  // broken <img> (alt text painted over the card). Re-check the DOM image once
  // the element is attached or the source changes.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) handleError();
  }, [currentSrc, handleError]);

  if (hasError || !currentSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-100">
        <Car className="w-12 h-12" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-100/70 flex items-center justify-center">
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${className} transition-transform duration-300 group-hover:scale-105`}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        referrerPolicy="no-referrer"
        onError={handleError}
      />
      {showOfficialBadge && (
        <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10px] font-bold rounded bg-slate-900/75 text-white backdrop-blur-xs">
          제조사 공식
        </span>
      )}
    </div>
  );
}
