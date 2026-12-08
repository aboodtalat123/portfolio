import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "../lib/knowledge";
import { contact, professionalCopy } from "../lib/professional";
import { LocaleSwitch } from "./locale-switch";
import { ThemeToggle } from "./theme-toggle";

export function Brand({locale}: {locale: Locale}) {
  return <Link className="wordmark" href={`/${locale}`}>
    <span className="wordmark-mark" aria-hidden="true"><i /></span><bdi>TalatAI</bdi>
  </Link>;
}

export function SiteHeader({locale}: {locale: Locale}) {
  const t = professionalCopy(locale);
  return <>
    <a className="skip-link" href="#content">{t.skip}</a>
    <header className="site-header">
      <div className="shell header-inner">
        <Brand locale={locale} />
        <nav aria-label={locale === "ar" ? "التنقل الرئيسي" : "Primary navigation"}>
          <Link href={`/${locale}#work`}>{t.work}</Link>
          <Link href={`/${locale}#about`}>{t.about}</Link>
          <Link href={`/${locale}/cv`}>{t.cv}</Link>
        </nav>
        <div className="header-tools"><LocaleSwitch locale={locale} /><ThemeToggle locale={locale} /></div>
      </div>
    </header>
  </>;
}

export function SiteFooter({locale}: {locale: Locale}) {
  const t = professionalCopy(locale);
  return <footer className="site-footer"><div className="shell footer-inner">
    <Brand locale={locale} />
    <nav aria-label={locale === "ar" ? "روابط التواصل" : "Contact links"}>
      <Link href={`/${locale}#contact`}>{t.contact}</Link>
      <a href={contact.linkedin}>LinkedIn</a>
    </nav>
  </div></footer>;
}

export function ArrowIcon() { return <span className="arrow-icon" aria-hidden="true" />; }

export function ActionLink({href, children, primary = false}: {href:string;children:ReactNode;primary?:boolean}) {
  const className = `button ${primary ? "button-primary" : "button-quiet"}`;
  return href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> :
    <a href={href} className={className}>{children}</a>;
}
