import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FEATURED_SEASON } from "@/lib/grid/seasons";
import { archiveMaxWidthClass } from "@/components/ui/layout-classes";
import { focusRing } from "@/components/ui/focus";

const LINKS = [
  { id: "seasons", href: `/grid/${FEATURED_SEASON}` },
  { id: "circuits", href: "/circuit" },
  { id: "records", href: "/records" },
  { id: "playground", href: "/playground" },
  { id: "points", href: "/points" },
  { id: "credits", href: "/credits" },
] as const;

/** End credits: the wordmark set large, the sections as a credit list, the data note underneath. */
export function SiteFooter() {
  const nav = useTranslations("Nav");
  const t = useTranslations("Footer");
  return (
    <footer className="relative border-t border-line bg-ink-0">
      <div className={`mx-auto w-full ${archiveMaxWidthClass} px-4 pb-10 pt-20 md:px-6 md:pt-28`}>
        <div className="grid gap-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <p data-reveal className="t-display text-7xl text-fg-1 md:text-[9rem]" dir="ltr" lang="en">
            F1Lab
          </p>
          <nav aria-label={t("nav")} data-reveal style={{ ["--reveal-delay" as string]: "120ms" }}>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm md:grid-cols-3">
              {LINKS.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className={`text-fg-2 transition-colors duration-150 hover:text-fg-1 ${focusRing}`}>
                    {nav(link.id)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-14 max-w-3xl border-t border-line pt-6 text-xs leading-5 text-fg-3">{t("data")}</p>
      </div>
    </footer>
  );
}
