import { getLocale, getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/archive/section-heading";
import type { WikiEntityKind } from "@/lib/wiki/types";
import { getEntityWiki } from "@/server/queries/media";
import { wikipediaUrl } from "@/lib/wiki/wikipedia-url";

/** Lead paragraph from Wikipedia in the page language when available (CC BY-SA 4.0, attributed). */
export async function WikiSummary({ kind, id }: { kind: WikiEntityKind; id: string }) {
  const [wiki, locale, t] = await Promise.all([getEntityWiki(kind, id), getLocale(), getTranslations("Wiki")]);
  if (!wiki) return null;
  const useFa = locale === "fa" && wiki.summaryFa && wiki.faTitle;
  const text = useFa ? wiki.summaryFa : wiki.summaryEn;
  const title = useFa ? wiki.faTitle : wiki.enTitle;
  if (!text || !title) return null;
  const lang = useFa ? "fa" : "en";

  return (
    <section className="mt-16">
      <SectionHeading kicker="Wikipedia" title={t("about")} />
      <p data-reveal lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} className="max-w-3xl text-lg leading-8 text-fg-2">
        {text}
      </p>
      <p className="mt-4 text-[11px] text-fg-3">
        <a
          href={wikipediaUrl(lang, title)}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-line-strong underline-offset-2 hover:text-fg-1"
        >
          {t("source", { title })}
        </a>{" "}
        ·{" "}
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noopener noreferrer license"
          className="underline decoration-line-strong underline-offset-2 hover:text-fg-1"
        >
          CC BY-SA 4.0
        </a>
        {wiki.wikidataQid ? (
          <>
            {" "}·{" "}
            <a
              href={`https://www.wikidata.org/wiki/${wiki.wikidataQid}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line-strong underline-offset-2 hover:text-fg-1"
            >
              Wikidata {wiki.wikidataQid}
            </a>
          </>
        ) : null}
      </p>
    </section>
  );
}
