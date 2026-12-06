import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "../../lib/knowledge";
import "../site.css";

export default async function LocaleLayout({children, params}: {children: ReactNode, params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}><body>{children}</body></html>;
}
