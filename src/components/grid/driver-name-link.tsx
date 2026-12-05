import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/chrome/country-flag";
import { DriverAvatar } from "@/components/driver/driver-avatar";
import { focusRing } from "@/components/chrome/focus";
import { driverHref } from "@/lib/driver/routes";
import type { ActivityDriverRef } from "@/lib/grid/types";

export function DriverNameList({ drivers, year }: { drivers: ActivityDriverRef[]; year: number }) {
  if (drivers.length === 0) return <>—</>;

  return (
    <>
      {drivers.map((driver, index) => (
        <span key={driver.id} className="inline-flex max-w-full items-center gap-1.5 align-middle">
          {index > 0 ? <span className="text-fg-3"> / </span> : null}
          <DriverAvatar
            photoUrl={driver.portraitUrl}
            fullName={driver.name}
            variant="thumb"
            className="inline-flex align-middle"
          />
          <CountryFlag alpha2={driver.nationalityAlpha2} name={driver.nationalityName} />
          <Link
            href={driverHref(driver.id, year)}
            className={`underline decoration-line-strong underline-offset-2 transition-colors hover:text-signal-ink hover:decoration-signal/50 ${focusRing}`}
          >
            {driver.name}
          </Link>
        </span>
      ))}
    </>
  );
}
