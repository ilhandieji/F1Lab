"use client";

import Image from "next/image";
import { ImageZoom } from "@/components/chrome/image-zoom";
import { useRetryingImage } from "@/components/chrome/use-retrying-image";
import { portraitRecordUrl, selectDriverPortrait } from "@/lib/driver/driver-photos";
import { commonsThumbUrl, isCommonsUrl } from "@/lib/media/media-url";
import type { DriverProfile } from "@/lib/driver/types";

type DriverPortraitProps = {
  profile: Pick<DriverProfile, "abbreviation" | "permanentNumber" | "portraits" | "fullName">;
  season: number | null;
  className?: string;
};

export function DriverPortrait({ profile, season, className = "" }: DriverPortraitProps) {
  const selected = selectDriverPortrait(profile.portraits, season);
  const rawUrl = portraitRecordUrl(selected);
  const commons = isCommonsUrl(rawUrl);
  const photoUrl = rawUrl && commons ? commonsThumbUrl(rawUrl, 500) : rawUrl;
  const image = useRetryingImage(photoUrl);
  const credit = image.show ? selected?.credit : null;

  return (
    <figure className="m-0">
    <div
      className={`relative overflow-hidden rounded-2xl border border-line bg-ink-2 ${className}`}
    >
      {image.show && photoUrl ? (
        <ImageZoom
          src={photoUrl}
          alt={profile.fullName}
          credit={selected?.credit ?? null}
          className="absolute inset-0 block h-full w-full overflow-hidden"
        >
          <Image
            key={`${photoUrl}-${image.attempt}`}
            src={photoUrl}
            alt=""
            fill
            priority
            unoptimized={commons || image.attempt > 0}
            sizes="(min-width: 1024px) 288px, (min-width: 768px) 240px, 100vw"
            className="object-cover object-[center_22%] scale-[1.05]"
            onError={image.onError}
          />
        </ImageZoom>
      ) : (
        <div className="flex h-full min-h-[12rem] flex-col items-center justify-center gap-2 p-6">
          <span className="t-display text-4xl text-fg-1">{profile.abbreviation}</span>
          {profile.permanentNumber ? (
            <span className="text-[10px] text-signal-ink font-semibold">
              #{profile.permanentNumber}
            </span>
          ) : null}
        </div>
      )}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(7,8,12,0.75),transparent_45%)]"
        aria-hidden="true"
      />
    </div>
    {credit ? (
      <figcaption className="mt-1 line-clamp-2 text-[10px] leading-4 text-fg-3">
        <a
          href={credit.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          lang="en"
          dir="ltr"
          className="underline decoration-line-strong underline-offset-2 hover:text-fg-1"
        >
          {credit.text}
        </a>
      </figcaption>
    ) : null}
    </figure>
  );
}
