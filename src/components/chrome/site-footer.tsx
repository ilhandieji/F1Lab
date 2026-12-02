import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FEATURED_SEASON } from "@/lib/grid/seasons";
import { archiveMaxWidthClass } from "@/lib/layout";
import { focusRing } from "./focus";

const LINKS = [
  { id: "seasons", href: `/grid/${FEATURED_SEASON}` },
  { id: "circuits", href: "/circuit" },
  { id: "records", href: "/records" },
  { id: "playground", href: "/playground" },
  { id: "points", href: "/points" },
  { id: "credits", href: "/credits" },
] as const;

export function SiteFooter() {
  const nav = useTranslations("Nav");
  const t = useTranslations("Footer");
  return (
    <footer className="relative border-t border-white/10 bg-[#07080c]">
      <div className={`mx-auto w-full ${archiveMaxWidthClass} px-4 py-6 md:px-6`}>
        <nav aria-label={t("nav")} className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold uppercase tracking-[0.14em]">
          {LINKS.map((link) => (
            <Link key={link.id} href={link.href} className={`text-white/70 transition hover:text-white ${focusRing}`}>
              {nav(link.id)}
            </Link>
          ))}
        </nav>
        <p className="mt-3 max-w-3xl text-xs leading-5 text-white/45">{t("data")}</p>
      </div>
    </footer>
  );
}
