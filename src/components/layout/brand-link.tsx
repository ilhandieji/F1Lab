import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { focusRing } from "@/components/ui/focus";

/** Wordmark with the tally light: the same red dot that marks every still. */
export function BrandLink() {
  const t = useTranslations("Common");

  return (
    <Link
      href="/"
      dir="ltr"
      className={`brand-mark inline-flex shrink-0 items-center gap-2 text-[15px] font-medium text-fg-1 ${focusRing}`}
      aria-label={t("home")}
    >
      <span className="tally" aria-hidden="true" />
      F1Lab
    </Link>
  );
}
