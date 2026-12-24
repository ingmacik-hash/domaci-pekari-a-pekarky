import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Toaster } from "@/components/toast";
import { DESKTOP_VIEW, VIEW_COOKIE } from "@/lib/view-mode";
import "./fonts.css";
import "./styles.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: t("title"), template: `%s – ${t("siteName")}` },
    description: t("description"),
    icons: { icon: { url: "/icons/favicon-48.png", sizes: "48x48" }, apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: t("shortName"), statusBarStyle: "default" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const desktop = (await cookies()).get(VIEW_COOKIE)?.value === DESKTOP_VIEW;
  return {
    themeColor: "#c8642a",
    // Počítačová verzia na mobile: stránka sa vykreslí v šírke 1200 px a zmenší na obrazovku.
    // Bez `undefined` by Next.js doplnil `initial-scale=1` a stránka by ostala priblížená.
    ...(desktop ? { width: 1200, initialScale: undefined } : { width: "device-width", initialScale: 1, viewportFit: "cover" }),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  for (const font of ["/fonts/inter-latin.woff2", "/fonts/outfit-latin.woff2"]) {
    preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    <html lang={await getLocale()}>
      <body>
        <NextIntlClientProvider>
          <SiteHeader />
          <main className="container">{children}</main>
          <SiteFooter />
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
