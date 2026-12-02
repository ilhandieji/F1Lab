import { getLocale, getTranslations } from "next-intl/server";
import { getEntityWiki, wikipediaUrl, type WikiEntityKind } from "@/lib/wiki/wiki";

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
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/3 p-4 md:p-5">
      <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">{t("about")}</h2>
      <p lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} className="mt-2 max-w-4xl text-sm leading-7 text-white/80">
        {text}
      </p>
      <p className="mt-2 text-[11px] text-white/45">
        <a
          href={wikipediaUrl(lang, title)}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-white/20 underline-offset-2 hover:text-white"
        >
          {t("source", { title })}
        </a>{" "}
        ·{" "}
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noopener noreferrer license"
          className="underline decoration-white/20 underline-offset-2 hover:text-white"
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
              className="underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              Wikidata {wiki.wikidataQid}
            </a>
          </>
        ) : null}
      </p>
    </section>
  );
}
