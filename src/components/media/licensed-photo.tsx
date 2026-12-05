import Image from "next/image";
import type { LicensedImage } from "@/lib/media/media";

/** Openly licensed photo with the author / licence credit that CC BY and BY-SA require. */
export function LicensedPhoto({ image, alt, className = "" }: { image: LicensedImage; alt: string; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-2xl border border-line bg-ink-0/50 ${className}`}>
      <div className="relative aspect-[4/3] w-full">
        <Image src={image.url} alt={alt} fill sizes="(min-width: 1024px) 25vw, 100vw" className="object-cover" />
      </div>
      <figcaption className="px-3 py-2 text-[10px] leading-4 text-fg-3">
        <a
          href={image.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          lang="en"
          dir="ltr"
          className="underline decoration-line-strong underline-offset-2 hover:text-fg-1"
        >
          {image.credit}
        </a>
      </figcaption>
    </figure>
  );
}
