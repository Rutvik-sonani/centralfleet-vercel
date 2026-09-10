"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { MarketingStyles } from "@/components/landing/marketing-styles"

export function Header() {
  const [stuck, setStuck] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [lang, setLang] = useState<"en" | "fr">("en")
  const { isAuthenticated, user } = useAuth()

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 40)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Match handoff fitHeader: collapse nav when the bar overflows
  useEffect(() => {
    const fit = () => {
      const hd = document.querySelector<HTMLElement>("#hdr .hd")
      if (!hd) return
      document.documentElement.classList.remove("compact", "tight")
      const overflow = hd.scrollWidth > hd.clientWidth + 2
      if (overflow) document.documentElement.classList.add("compact")
      else {
        const hact = hd.querySelector<HTMLElement>(".hact")
        if (hact && hact.scrollWidth > hact.clientWidth + 2) {
          document.documentElement.classList.add("tight")
        }
      }
    }
    fit()
    window.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      document.documentElement.classList.remove("compact", "tight")
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === "fr" ? "fr-CA" : "en-CA"
  }, [lang])

  const portalHref = user?.role === "ADMIN" ? "/admin" : "/dashboard"
  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <MarketingStyles />
      <header id="hdr" className={stuck ? "stuck" : undefined}>
        <div className="wrap hd">
          <Link className="logo" href="/#top" aria-label="Central Fleet">
            <img className="lo" src="/logos/central-fleet-logo-light.png" width={350} height={132} alt="Central Fleet" />
            <img className="lz" src="/logos/central-fleet-logo-dark.png" width={350} height={132} alt="" />
          </Link>
          <nav className="nav">
            <a href="#dealers">For Dealerships</a>
            <a href="#process">How it works</a>
            <a href="#coverage">Coverage</a>
            <a href="#portal">Customer Portal</a>
            <a href="#people">About</a>
          </nav>
          <div className="hact">
            <div className="lang" role="group" aria-label="Language">
              <button type="button" className={lang === "en" ? "on" : undefined} aria-pressed={lang === "en"} onClick={() => setLang("en")}>
                EN
              </button>
              <span className="sep">|</span>
              <button type="button" className={lang === "fr" ? "on" : undefined} aria-pressed={lang === "fr"} onClick={() => setLang("fr")}>
                FR
              </button>
            </div>
            {isAuthenticated ? (
              <Link className="hlogin" href={portalHref}>
                Go to portal
              </Link>
            ) : (
              <>
                <Link className="hlogin hsignup" href="/register">
                  Create account
                </Link>
                <Link className="hlogin" href="/login">
                  Customer Login
                </Link>
              </>
            )}
            <a className="btn btn-g" href="#quote">
              <span className="ctL">Get a Quote</span>
              <span className="ctS">Get a Quote</span>
            </a>
          </div>
          <button
            className={`burger${menuOpen ? " on" : ""}`}
            aria-label="Menu"
            aria-controls="mnav"
            aria-expanded={menuOpen}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <i />
          </button>
        </div>
      </header>
      <div className={`mnav${menuOpen ? " on" : ""}`} id="mnav" role="navigation" aria-label="Menu">
        <a href="#dealers" onClick={closeMenu}>
          For Dealerships
        </a>
        <a href="#process" onClick={closeMenu}>
          How it works
        </a>
        <a href="#coverage" onClick={closeMenu}>
          Coverage
        </a>
        <a href="#portal" onClick={closeMenu}>
          Customer Portal
        </a>
        <a href="#people" onClick={closeMenu}>
          About
        </a>
        {!isAuthenticated && (
          <>
            <Link href="/register" onClick={closeMenu}>
              Create account
            </Link>
            <Link href="/login" onClick={closeMenu}>
              Customer Login
            </Link>
          </>
        )}
        {isAuthenticated && (
          <Link href={portalHref} onClick={closeMenu}>
            Go to portal
          </Link>
        )}
        <a href="tel:+15145563597" onClick={closeMenu}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.8 16.9v2.4a1.7 1.7 0 0 1-1.85 1.7 16.6 16.6 0 0 1-7.24-2.57 16.3 16.3 0 0 1-5.02-5.02A16.6 16.6 0 0 1 4.12 6.1 1.7 1.7 0 0 1 5.81 4.4h2.4a1.7 1.7 0 0 1 1.7 1.46c.1.82.29 1.62.56 2.38a1.7 1.7 0 0 1-.38 1.79l-1.02 1.02a13.3 13.3 0 0 0 5.02 5.02l1.02-1.02a1.7 1.7 0 0 1 1.79-.38c.76.27 1.56.46 2.38.56a1.7 1.7 0 0 1 1.46 1.7Z" />
          </svg>{" "}
          (514) 556-3597
        </a>
        <div className="mlang">
          <button type="button" className={lang === "en" ? "on" : undefined} onClick={() => setLang("en")}>
            English
          </button>
          <button type="button" className={lang === "fr" ? "on" : undefined} onClick={() => setLang("fr")}>
            Français
          </button>
        </div>
      </div>
    </>
  )
}
