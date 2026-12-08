"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "../lib/knowledge";

const sharedSections = new Set([
  "about", "work", "lab", "representative", "contact", "experience", "skills", "education",
  "story-title", "stack-title", "status-title",
]);

function equivalentSection() {
  const hash = window.location.hash;
  if (!/^#[a-z][a-z0-9-]*$/.test(hash)) return "";
  const element = document.getElementById(hash.slice(1));
  return element?.closest("main") &&
    (sharedSections.has(element.id) || element.hasAttribute("data-case-anchor") || element.hasAttribute("data-public-evidence"))
    ? hash : "";
}

export function LocaleSwitch({locale}: {locale: Locale}) {
  const alternate = locale === "ar" ? "en" : "ar";
  const path = usePathname();
  const suffix = path?.startsWith(`/${locale}/`) ? path.slice(3) : "";
  const [section, setSection] = useState("");
  useEffect(() => {
    const updateSection = () => setSection(equivalentSection());
    updateSection();
    window.addEventListener("hashchange", updateSection);
    window.addEventListener("popstate", updateSection);
    return () => {
      window.removeEventListener("hashchange", updateSection);
      window.removeEventListener("popstate", updateSection);
    };
  }, [path]);
  return <Link className="locale-link" href={`/${alternate}${suffix}${section}`} hrefLang={alternate} lang={alternate}>
    {alternate === "ar" ? "العربية" : "English"}
  </Link>;
}
