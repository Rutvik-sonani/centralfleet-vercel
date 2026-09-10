export const CF_LANG_KEY = "cf_lang"

export type CfLang = "en" | "fr"

export function parseCfLang(value: string | null | undefined): CfLang | null {
  return value === "fr" || value === "en" ? value : null
}

/** Prefer cookie (SSR), then localStorage / document dataset (client). */
export function readCfLang(cookieValue?: string | null): CfLang {
  const fromCookie = parseCfLang(cookieValue)
  if (fromCookie) return fromCookie

  if (typeof window === "undefined") return "en"

  try {
    const fromDom = parseCfLang(document.documentElement.dataset.cfLang)
    if (fromDom) return fromDom
  } catch {
    // ignore
  }

  try {
    const stored = parseCfLang(localStorage.getItem(CF_LANG_KEY))
    if (stored) return stored
  } catch {
    // ignore
  }

  if (typeof navigator !== "undefined" && /^fr\b/i.test(navigator.language || "")) {
    return "fr"
  }
  return "en"
}

export function writeCfLang(lang: CfLang) {
  try {
    localStorage.setItem(CF_LANG_KEY, lang)
  } catch {
    // ignore
  }

  try {
    document.cookie = `${CF_LANG_KEY}=${lang};path=/;max-age=31536000;samesite=lax`
  } catch {
    // ignore
  }

  if (typeof document !== "undefined") {
    document.documentElement.lang = lang === "fr" ? "fr-CA" : "en-CA"
    document.documentElement.dataset.cfLang = lang
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cf-lang-change", { detail: lang }))
  }
}

/** Inline script: sync localStorage → cookie/dataset before React paints. */
export const CF_LANG_BOOTSTRAP_SCRIPT = `(function(){try{var k='cf_lang';var l=localStorage.getItem(k);if(l!=='fr'&&l!=='en'){var m=document.cookie.match(/(?:^|; )cf_lang=(fr|en)/);l=m?m[1]:null}if(l!=='fr'&&l!=='en')return;document.documentElement.lang=l==='fr'?'fr-CA':'en-CA';document.documentElement.dataset.cfLang=l;document.cookie=k+'='+l+';path=/;max-age=31536000;samesite=lax'}catch(e){}})();`
