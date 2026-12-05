import { useTranslations } from "next-intl";
import Image from "next/image";
import { ImageZoom } from "@/components/chrome/image-zoom";
import type { TeamInfo } from "@/lib/grid/types";

type TeamLogoProps = {
  team: TeamInfo;
  size?: "default" | "compact" | "tiny" | "featured" | "hero";
  className?: string;
  /** Off when the logo sits inside a link or button. */
  zoomable?: boolean;
};

const sizeMap = {
  default: "relative h-10 w-12 shrink-0",
  compact: "relative h-7 w-9 shrink-0",
  tiny: "relative h-5 w-7 shrink-0",
  featured: "relative h-12 w-16 shrink-0 sm:h-14 sm:w-[4.5rem]",
  hero: "relative h-20 w-28 shrink-0 sm:h-24 sm:w-32 md:h-[7.5rem] md:w-40",
} as const;

export function TeamLogo({ team, size = "default", className = "", zoomable = true }: TeamLogoProps) {
  const t = useTranslations("Common");
  const boxClass = `${sizeMap[size]} grid place-items-center rounded-md bg-transparent ${className}`;

  if (!team.logoPath) {
    return (
      <span
        className={`${boxClass} border border-dashed border-line-strong`}
        role="img"
        aria-label={t("logoUnavailable", { name: team.name })}
      />
    );
  }

  const image = (
    <Image
      src={team.logoPath}
      alt={zoomable ? "" : t("logo", { name: team.name })}
      fill
      sizes="160px"
      className={`object-contain ${team.lightLogo ? "brightness-0 invert" : ""}`}
    />
  );

  if (!zoomable) return <span className={boxClass}>{image}</span>;

  return (
    <ImageZoom src={team.logoPath} alt={t("logo", { name: team.name })} light={team.lightLogo} className={boxClass}>
      {image}
    </ImageZoom>
  );
}
