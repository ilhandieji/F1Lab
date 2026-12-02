import { ArchiveHeader } from "@/components/chrome/archive-header";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("Common");
  const meta = await getTranslations("Metadata");

  return (
    <main className="min-h-screen bg-ink-1 text-fg-1">
      <ArchiveHeader showSearch={false} />
      <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-4 px-4 py-16 md:px-6">
        <h1 className="t-title text-3xl">{t("notFoundHeading")}</h1>
        <p className="max-w-xl text-sm leading-6 text-fg-2">{t("notFoundBody")}</p>
        <Link
          href="/"
          className="inline-flex w-fit text-sm font-semibold text-signal-ink underline decoration-red-400/40 underline-offset-4"
        >
          {meta("title")}
        </Link>
      </div>
    </main>
  );
}
