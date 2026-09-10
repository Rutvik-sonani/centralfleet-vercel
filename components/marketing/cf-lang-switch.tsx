"use client"

import type { CfLang } from "@/lib/cf-locale"

type Props = {
  lang: CfLang
  onChange: (lang: CfLang) => void
  className?: string
  /** denser control for mobile auth header */
  compact?: boolean
}

export function CfLangSwitch({ lang, onChange, className = "", compact = false }: Props) {
  return (
    <div
      className={`cf-lang-switch${compact ? " cf-lang-switch--compact" : ""} ${className}`.trim()}
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        data-l="en"
        className={lang === "en" ? "on" : undefined}
        aria-pressed={lang === "en"}
        onClick={() => onChange("en")}
      >
        EN
      </button>
      <span className="sep">|</span>
      <button
        type="button"
        data-l="fr"
        className={lang === "fr" ? "on" : undefined}
        aria-pressed={lang === "fr"}
        onClick={() => onChange("fr")}
      >
        FR
      </button>
    </div>
  )
}
