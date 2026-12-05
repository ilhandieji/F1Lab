import { CountryFlag } from "@/components/chrome/country-flag";
import { Link } from "@/i18n/navigation";

type GrandPrixNameProps = {
  name: string;
  countryAlpha2: string | null;
  countryName?: string | null;
  className?: string;
  /** Race page link; omitted for plain text. */
  href?: string;
};

export function GrandPrixName({
  name,
  countryAlpha2,
  countryName,
  className = "",
  href,
}: GrandPrixNameProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <CountryFlag alpha2={countryAlpha2} name={countryName} />
      {href ? (
        <Link
          href={href}
          className="underline decoration-line-strong underline-offset-2 transition-colors hover:text-signal-ink hover:decoration-signal/50"
        >
          {name}
        </Link>
      ) : (
        <span>{name}</span>
      )}
    </span>
  );
}
