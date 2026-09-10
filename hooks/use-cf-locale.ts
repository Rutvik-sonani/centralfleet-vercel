"use client"

import { useCallback, useEffect, useState } from "react"
import { type CfLang, readCfLang, writeCfLang } from "@/lib/cf-locale"
import { getAuthCopy, type AuthCopy } from "@/lib/cf-auth-i18n"

export function useCfLocale(initialLang?: CfLang) {
  // Prefer server cookie / first-paint bootstrap so we never flash English
  const [lang, setLangState] = useState<CfLang>(() => initialLang ?? readCfLang())

  useEffect(() => {
    const current = readCfLang()
    if (current !== lang) setLangState(current)
    writeCfLang(current)

    const onStorage = (e: StorageEvent) => {
      if (e.key === "cf_lang" && (e.newValue === "en" || e.newValue === "fr")) {
        setLangState(e.newValue)
        document.documentElement.lang = e.newValue === "fr" ? "fr-CA" : "en-CA"
        document.documentElement.dataset.cfLang = e.newValue
      }
    }
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<CfLang>).detail
      if (next === "en" || next === "fr") setLangState(next)
    }
    window.addEventListener("storage", onStorage)
    window.addEventListener("cf-lang-change", onCustom as EventListener)
    return () => {
      window.removeEventListener("storage", onStorage)
      window.removeEventListener("cf-lang-change", onCustom as EventListener)
    }
    // intentionally only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setLang = useCallback((next: CfLang) => {
    setLangState(next)
    writeCfLang(next)
  }, [])

  const t: AuthCopy = getAuthCopy(lang)

  return { lang, setLang, t, ready: true }
}
