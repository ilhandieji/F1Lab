"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Generic error screen. Details stay in the server log; the visitor only sees the digest. */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const t = useTranslations("Common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-ink-1 text-fg-1">
      <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-4 px-4 py-16 md:px-6">
        <h1 className="t-title text-3xl">{t("errorHeading")}</h1>
        <p className="max-w-xl text-sm leading-6 text-fg-2">{t("errorBody")}</p>
        {error.digest ? <p className="font-mono text-xs text-fg-3">{error.digest}</p> : null}
        <button
          type="button"
          onClick={reset}
          className="inline-flex w-fit text-sm font-semibold text-signal-ink underline decoration-signal/40 underline-offset-4"
        >
          {t("retry")}
        </button>
      </div>
    </main>
  );
}
