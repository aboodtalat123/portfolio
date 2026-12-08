"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "../lib/knowledge";

export function LocaleSwitch({locale}: {locale: Locale}) {
  const alternate = locale === "ar" ? "en" : "ar";
  const path = usePathname();
  const suffix = path?.startsWith(`/${locale}/`) ? path.slice(3) : "";
  return <Link className="locale-link" href={`/${alternate}${suffix}`} hrefLang={alternate} lang={alternate}>
    {alternate === "ar" ? "العربية" : "English"}
  </Link>;
}
