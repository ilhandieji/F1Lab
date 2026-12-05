"use client";

import Image from "next/image";
import { ImageZoom } from "@/components/chrome/image-zoom";
import { useRetryingImage } from "@/components/chrome/use-retrying-image";
import { useState } from "react";
import { commonsThumbUrl, isCommonsUrl } from "@/lib/media/media-url";
import {
  driverDisplayInitials,
  portraitRecordUrl,
  selectDriverPortrait,
  type DriverPortraitRecord,
} from "@/lib/driver/driver-photos";

type DriverAvatarVariant = "thumb" | "row" | "card";

const variantClass: Record<DriverAvatarVariant, string> = {
  thumb: "h-8 w-8 rounded-full text-[10px]",
  row: "h-11 w-11 shrink-0 rounded-xl text-xs sm:h-12 sm:w-12 md:h-11 md:w-11",
  card: "aspect-[4/5] w-full rounded-xl text-4xl",
};

const imageObjectClass: Record<DriverAvatarVariant, string> = {
  thumb: "object-cover object-center",
  row: "object-cover object-[center_22%] scale-[1.08]",
  card: "object-cover object-[center_20%]",
};

type DriverAvatarProps = {
  photoUrl?: string | null;
  portraits?: readonly DriverPortraitRecord[];
  season?: number | null;
  abbreviation?: string | null;
  fullName?: string;
  variant?: DriverAvatarVariant;
  /** Turn off inside another button, such as a search option. */
  zoomable?: boolean;
  className?: string;
};

export function DriverAvatar({
  photoUrl: photoUrlProp,
  portraits,
  season = null,
  abbreviation,
  fullName = "",
  variant = "row",
  zoomable = true,
  className = "",
}: DriverAvatarProps) {
  const selected = portraits ? selectDriverPortrait(portraits, season ?? null) : null;
  const rawUrl = photoUrlProp ?? portraitRecordUrl(selected);
  const commons = isCommonsUrl(rawUrl);
  const photoUrl = rawUrl && commons ? commonsThumbUrl(rawUrl, variant === "card" ? 500 : 120) : rawUrl;
  const image = useRetryingImage(photoUrl);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const showImage = image.show && Boolean(photoUrl);
  const loaded = loadedSrc === `${photoUrl}-${image.attempt}`;

  const fallbackLabel =
    abbreviation?.trim() ||
    (fullName ? driverDisplayInitials(fullName) : "?");

  const frameClass = `relative grid place-items-center overflow-hidden border border-line bg-ink-3 text-fg-2 font-medium ${variantClass[variant]} ${className}`;

  // First try a small optimised copy; if the optimiser cannot fetch it, fall back to the original file.
  const photo = showImage ? (
    <Image
      key={`${photoUrl}-${image.attempt}`}
      src={photoUrl!}
      alt=""
      fill
      unoptimized={commons || image.attempt > 0}
      sizes={variant === "thumb" ? "32px" : variant === "card" ? "(min-width: 768px) 280px, 45vw" : "48px"}
      className={`${imageObjectClass[variant]} transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
      onLoad={() => setLoadedSrc(`${photoUrl}-${image.attempt}`)}
      onError={image.onError}
    />
  ) : null;
  const initials = (
    <span
      aria-hidden="true"
      className={`transition-opacity duration-200 ${loaded ? "opacity-0" : "opacity-100"} ${variant === "thumb" ? "text-signal-ink" : "text-fg-2"}`}
    >
      {fallbackLabel}
    </span>
  );

  if (showImage && zoomable) {
    return (
      <ImageZoom src={commons ? commonsThumbUrl(rawUrl!, 960) : photoUrl!} alt={fullName || fallbackLabel} credit={selected?.credit ?? null} className={frameClass}>
        {initials}
        {photo}
      </ImageZoom>
    );
  }

  return (
    <span className={frameClass} aria-hidden={showImage ? true : undefined}>
      {initials}
      {photo}
    </span>
  );
}
