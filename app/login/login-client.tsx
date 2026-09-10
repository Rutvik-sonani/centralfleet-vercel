"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { MarketingStyles } from "@/components/landing/marketing-styles"
import { CfLangSwitch } from "@/components/marketing/cf-lang-switch"
import { useCfLocale } from "@/hooks/use-cf-locale"
import type { CfLang } from "@/lib/cf-locale"

export default function LoginPage({ initialLang }: { initialLang: CfLang }) {
  const { login, isAuthenticated, isLoading: authLoading, user } = useAuth()
  const { lang, setLang, t } = useCfLocale(initialLang)
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [redirected, setRedirected] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const message = urlParams.get("message")
    if (message === "password-reset-success") {
      setSuccessMessage(t.lg_ok_reset)
      router.replace("/login")
    }
  }, [router, t.lg_ok_reset])

  useEffect(() => {
    if (isAuthenticated && !authLoading && !redirected && user) {
      setRedirected(true)
      if (user.role === "ADMIN") {
        router.replace("/admin")
      } else {
        router.replace("/dashboard")
      }
    }
  }, [isAuthenticated, authLoading, redirected, router, user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const result = await login(email, password)
      if (result.success) {
        setError("")
        if (result.user?.role === "ADMIN") {
          router.replace("/admin")
        } else {
          router.replace("/dashboard")
        }
        return
      }
      const raw = (result.error || "").toLowerCase()
      if (raw.includes("invalid") || raw.includes("credential") || raw.includes("password")) {
        setError(t.lg_err_creds)
      } else {
        setError(result.error || t.lg_err_server)
      }
      setIsLoading(false)
    } catch {
      setError(t.lg_err_server)
      setIsLoading(false)
    }
  }

  const busy = isLoading || (authLoading && isAuthenticated)

  return (
    <div className="cf-site">
      <MarketingStyles />
      <div id="login" className="cf-auth-page">
        <div className="lg-art">
          <picture>
            <source
              type="image/avif"
              srcSet="/images/branding/central-fleet-carrier-login-1000.avif 1000w, /images/branding/central-fleet-carrier-login-700.avif 700w"
              sizes="(max-width:1000px) 0px, 52vw"
            />
            <source
              type="image/webp"
              srcSet="/images/branding/central-fleet-carrier-login-1000.webp 1000w, /images/branding/central-fleet-carrier-login-700.webp 700w"
              sizes="(max-width:1000px) 0px, 52vw"
            />
            <img
              src="/images/branding/central-fleet-carrier-login-1000.jpg"
              srcSet="/images/branding/central-fleet-carrier-login-1000.jpg 1000w, /images/branding/central-fleet-carrier-login-700.jpg 700w"
              sizes="(max-width:1000px) 0px, 52vw"
              alt="Central Fleet car carrier loaded with pickup trucks on a highway"
              loading="lazy"
              decoding="async"
            />
          </picture>
          <div className="scrim" />
          <div className="top">
            <Link href="/" className="lg-logo">
              <img src="/logos/central-fleet-logo-light.png" width={350} height={132} alt="Central Fleet" />
            </Link>
            <div className="lg-art-actions">
              <CfLangSwitch lang={lang} onChange={setLang} />
              <Link href="/" className="lg-back">
                {t.back}
              </Link>
            </div>
          </div>
          <span className="kick">{t.lg_eyebrow}</span>
          <h1>{t.lg_h1}</h1>
          <p>{t.lg_sub}</p>
        </div>

        <div className="lg-form">
          <div className="lg-mlogo">
            <Link href="/" className="lg-mlogo-brand" aria-label="Central Fleet home">
              <img src="/logos/central-fleet-logo-dark.png" width={350} height={132} alt="Central Fleet" />
            </Link>
            <div className="lg-mlogo-actions">
              <CfLangSwitch lang={lang} onChange={setLang} compact />
              <Link href="/" className="lg-back lg-back-chip">
                {t.back_short}
              </Link>
            </div>
          </div>
          <div className="lg-topbar">
            <Link href="/" className="lg-back">
              {t.back}
            </Link>
            <CfLangSwitch lang={lang} onChange={setLang} />
          </div>

          <div className="lg-box">
            <div className="lg-pane">
              <div className="lg-lang-bar">
                <CfLangSwitch lang={lang} onChange={setLang} />
              </div>
              <h2>{t.lg_title}</h2>
              <p className="intro">{t.lg_intro}</p>

              {error && (
                <div className="lg-alert err on" role="alert">
                  <span className="ic">⚠</span>
                  <span>{error}</span>
                </div>
              )}
              {successMessage && (
                <div className="lg-alert ok on" role="status">
                  <span className="ic">✓</span>
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="lg-field">
                  <label htmlFor="lg_email">{t.lg_email}</label>
                  <div className="lg-in">
                    <input
                      id="lg_email"
                      name="email"
                      type="email"
                      autoComplete="username email"
                      inputMode="email"
                      autoCapitalize="off"
                      spellCheck={false}
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={busy}
                    />
                  </div>
                </div>
                <div className="lg-field">
                  <label htmlFor="lg_pass">{t.lg_pass}</label>
                  <div className="lg-in">
                    <input
                      id="lg_pass"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={busy}
                    />
                    <button
                      className="peek"
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? t.lg_hide : t.lg_show}
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={busy}
                    >
                      {showPassword ? t.lg_hide : t.lg_show}
                    </button>
                  </div>
                </div>
                <div className="lg-row">
                  <label className="lg-check">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      disabled={busy}
                    />
                    <span>{t.lg_remember}</span>
                  </label>
                  <Link href="/forgot-password" className="lg-link">
                    {t.lg_forgot}
                  </Link>
                </div>
                <button className="btn btn-g btn-lg lg-submit" type="submit" disabled={busy} aria-busy={busy}>
                  {busy ? (
                    <>
                      <span className="spin" aria-hidden="true" />
                      {t.lg_working}
                    </>
                  ) : (
                    t.lg_submit
                  )}
                </button>
              </form>

              <div className="lg-secure">{t.lg_secure}</div>
              <div className="lg-foot su-foot">
                <span>{t.lg_new}</span>{" "}
                <Link href="/register" className="lg-link">
                  {t.su_cta}
                </Link>
              </div>
              <div className="lg-foot" style={{ marginTop: 16 }}>
                <span>{t.lg_help}</span>
                <br />
                <span>{t.lg_help2}</span>{" "}
                <a href="tel:+15145563597">(514) 556-3597</a> ·{" "}
                <a href="mailto:orders@centralfleet.ca">orders@centralfleet.ca</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
