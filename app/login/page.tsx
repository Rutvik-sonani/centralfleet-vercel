"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { MarketingStyles } from "@/components/landing/marketing-styles"

export default function LoginPage() {
  const { login, isAuthenticated, isLoading: authLoading, user } = useAuth()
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
      setSuccessMessage("Password updated successfully! You can now log in with your new password.")
      router.replace("/login")
    }
  }, [router])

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
        // Keep button in loading state until redirect
        if (result.user?.role === "ADMIN") {
          router.replace("/admin")
        } else {
          router.replace("/dashboard")
        }
        return
      }
      setError(result.error || "Login failed")
      setIsLoading(false)
    } catch {
      setError("An unexpected error occurred")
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
            <Link href="/" className="lg-back">
              ← Back to Central Fleet
            </Link>
          </div>
          <span className="kick">Customer portal</span>
          <h1>Welcome back.</h1>
          <p>
            Access your quotes, active transports, documents and account information from the Central Fleet customer
            portal.
          </p>
        </div>

        <div className="lg-form">
          <div className="lg-mlogo">
            <Link href="/">
              <img src="/logos/central-fleet-logo-dark.png" width={350} height={132} alt="Central Fleet" />
            </Link>
          </div>
          <div className="lg-topbar">
            <Link href="/" className="lg-back">
              ← Back to Central Fleet
            </Link>
          </div>

          <div className="lg-box">
            <div className="lg-pane">
              <h2>Customer Login</h2>
              <p className="intro">Sign in to your Central Fleet portal account.</p>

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
                  <label htmlFor="lg_email">Email address</label>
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
                  <label htmlFor="lg_pass">Password</label>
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
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={busy}
                    >
                      {showPassword ? "Hide" : "Show"}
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
                    <span>Keep me signed in</span>
                  </label>
                  <Link href="/forgot-password" className="lg-link">
                    Forgot password?
                  </Link>
                </div>
                <button
                  className="btn btn-g btn-lg lg-submit"
                  type="submit"
                  disabled={busy}
                  aria-busy={busy}
                >
                  {busy ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <span
                        className="spin"
                        style={{
                          width: 16,
                          height: 16,
                          border: "2px solid rgba(255,255,255,.35)",
                          borderTopColor: "#fff",
                          borderRadius: "50%",
                          display: "inline-block",
                          animation: "sp .7s linear infinite",
                        }}
                        aria-hidden="true"
                      />
                      Signing you in…
                    </span>
                  ) : (
                    "Log In"
                  )}
                </button>
              </form>

              <div className="lg-secure">Secure customer portal</div>
              <div className="lg-foot su-foot">
                <span>New to Central Fleet?</span>{" "}
                <Link href="/register" className="lg-link">
                  Create account
                </Link>
              </div>
              <div className="lg-foot" style={{ marginTop: 16 }}>
                <span>Portal access is provided to Central Fleet customers.</span>
                <br />
                <span>Need access to your account?</span>{" "}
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
