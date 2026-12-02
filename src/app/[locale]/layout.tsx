import { Suspense, type CSSProperties, type ReactNode } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Vazirmatn } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import "../globals.css";
import { ScrollToTop } from "@/components/chrome/scroll-to-top";
import { SiteFooter } from "@/components/chrome/site-footer";
import { MotionBoot } from "@/components/motion/motion-boot";
import { MotionRoot } from "@/components/motion/motion-root";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display-face",
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-fa",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Metadata" });

  return {
    title: {
      default: t("title"),
      template: "%s · F1Lab",
    },
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = await getMessages();
  const direction = locale === "fa" ? "rtl" : "ltr";

  return (
    <html
      suppressHydrationWarning
      lang={locale}
      dir={direction}
      className={cn(
        "dark",
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        instrumentSerif.variable,
        locale === "fa" && vazirmatn.variable,
        "font-sans",
      )}
      style={
        {
          ["--font-sans"]: locale === "fa" ? "var(--font-fa), sans-serif" : "var(--font-geist-sans), sans-serif",
        } as CSSProperties
      }
    >
      <body className="min-h-full bg-ink-1 text-fg-1">
        <MotionBoot />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <MotionRoot />
          <Suspense fallback={null}>
            <ScrollToTop />
          </Suspense>
          {children}
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
