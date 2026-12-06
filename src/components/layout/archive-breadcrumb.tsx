import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { focusRing } from "@/components/ui/focus";

type Crumb = {
  href?: string;
  label: string;
  title?: string;
};

export function ArchiveBreadcrumb({ items }: { items: Crumb[] }) {
  const t = useTranslations("Common");

  return (
    <nav
      aria-label={t("breadcrumb")}
      className="t-slate flex min-w-0 items-center gap-2 text-fg-3"
    >
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
          {index > 0 ? <span aria-hidden="true">/</span> : null}
          {item.href ? (
            <Link href={item.href} className={`shrink-0 transition-colors hover:text-fg-1 ${focusRing}`}>
              {item.label}
            </Link>
          ) : (
            <span className="truncate text-fg-1" title={item.title}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
