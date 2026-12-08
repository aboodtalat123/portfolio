import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isLocale, profileFor } from "../../lib/knowledge";
import { SiteFooter, SiteHeader } from "../../components/portfolio-shell";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/noto-sans-arabic/wght.css";
import "../site.css";
import "../detail.css";

const themeInit = `(() => {
  let value;
  try { value = localStorage.getItem("talatai-theme"); } catch {}
  document.documentElement.dataset.theme =
    value === "dark" || value === "light" ? value : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})()`;

export async function generateMetadata({params}: {params: Promise<{locale:string}>}): Promise<Metadata> {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const profile = profileFor(locale);
  return {
    title: {default: `${profile.identity} · TalatAI`, template: "%s · TalatAI"},
    description: profile.bio,
  };
}

export default async function LocaleLayout({children, params}: {children: ReactNode; params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html: themeInit}} /></head>
    <body><SiteHeader locale={locale} />{children}<SiteFooter locale={locale} /></body>
  </html>;
}
