"use client";

import "./globals.css";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Last-resort boundary for errors in the root layout. It renders outside the next-intl provider,
 * so the text is static and bilingual.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink-1 text-fg-1">
        <main className="mx-auto flex w-full max-w-[88rem] flex-col gap-4 px-4 py-16 md:px-6">
          <h1 className="text-3xl font-semibold">Something went wrong · خطایی رخ داد</h1>
          {error.digest ? <p className="font-mono text-xs text-fg-3">{error.digest}</p> : null}
          <button type="button" onClick={reset} className="w-fit text-sm font-semibold underline underline-offset-4">
            Try again · تلاش دوباره
          </button>
        </main>
      </body>
    </html>
  );
}
