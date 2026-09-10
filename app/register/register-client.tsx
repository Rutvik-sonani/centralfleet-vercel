"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"
import { MarketingStyles } from "@/components/landing/marketing-styles"
import { CfLangSwitch } from "@/components/marketing/cf-lang-switch"
import { useCfLocale } from "@/hooks/use-cf-locale"
import type { CfLang } from "@/lib/cf-locale"

export default function RegisterInvitePage({ initialLang }: { initialLang: CfLang }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const { lang, setLang, t } = useCfLocale(initialLang)
  const router = useRouter()
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    company: "",
  })
  const [billingAddress, setBillingAddress] = useState({
    fullName: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    country: "US",
    placeDetails: null as any,
  })
  const [billingAddressValue, setBillingAddressValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [redirected, setRedirected] = useState(false)

  useEffect(() => {
    if (isAuthenticated && !authLoading && !redirected) {
      setRedirected(true)
      router.replace("/dashboard")
    }
  }, [isAuthenticated, authLoading, redirected, router])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (error) setError("")
  }

  const extractBillingAddressComponents = (placeDetails: any) => {
    if (!placeDetails || !placeDetails.address_components) return {}

    let city = ""
    let province = ""
    let postalCode = ""
    let country = ""

    placeDetails.address_components.forEach((component: any) => {
      const types = component.types
      if (types.includes("locality")) city = component.long_name
      else if (types.includes("sublocality") && !city) city = component.long_name
      else if (types.includes("sublocality_level_1") && !city) city = component.long_name
      else if (types.includes("administrative_area_level_2") && !city) city = component.long_name
      else if (types.includes("neighborhood") && !city) city = component.long_name
      else if (types.includes("political") && !city) city = component.long_name

      if (types.includes("administrative_area_level_1")) province = component.short_name
      if (types.includes("postal_code")) postalCode = component.long_name
      if (types.includes("country")) country = component.long_name
    })

    if (!city && placeDetails.formatted_address) {
      const addressParts = placeDetails.formatted_address.split(",")
      if (addressParts.length >= 2) city = addressParts[1].trim()
    }
    if (!postalCode && placeDetails.formatted_address) {
      const postalMatch = placeDetails.formatted_address.match(/\b\d{5}(-\d{4})?\b/)
      if (postalMatch) postalCode = postalMatch[0]
    }

    return { city, province, postalCode, country }
  }

  const handleBillingAddressAutocomplete = (address: string, placeDetails?: any) => {
    setBillingAddressValue(address)
    if (placeDetails) {
      const addressComponents = extractBillingAddressComponents(placeDetails)
      setBillingAddress((prev) => ({
        ...prev,
        address,
        city: addressComponents.city || prev.city,
        province: addressComponents.province || prev.province,
        postalCode: addressComponents.postalCode || prev.postalCode,
        country: addressComponents.country || prev.country,
        placeDetails,
      }))
    } else {
      setBillingAddress((prev) => ({ ...prev, address }))
    }
  }

  const validateForm = () => {
    const { firstName, lastName, email, company } = formData
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !company.trim()) {
      setError(lang === "fr" ? "Tous les champs personnels sont obligatoires" : "All personal information fields are required")
      return false
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError(lang === "fr" ? "Entrez une adresse courriel valide" : "Please enter a valid email address")
      return false
    }
    if (!billingAddress.address.trim()) {
      setError(lang === "fr" ? "Entrez votre adresse" : "Please enter your address")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/register-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          company: formData.company.trim(),
          billingAddress: {
            fullName: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
            address: billingAddress.address.trim(),
            city: billingAddress.city.trim(),
            province: billingAddress.province.trim(),
            postalCode: billingAddress.postalCode.trim(),
            country: billingAddress.country,
            placeDetails: billingAddress.placeDetails,
          },
        }),
      })
      const data = await response.json()
      if (response.ok && data.success) {
        setSuccess(true)
      } else {
        const raw = String(data.error || "").toLowerCase()
        if (raw.includes("already") || raw.includes("exist") || response.status === 409) {
          setError(t.su_err_dupe)
        } else {
          setError(data.error || t.su_err_server)
        }
      }
    } catch {
      setError(t.su_err_server)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSuccess(false)
    setFormData({ firstName: "", lastName: "", email: "", company: "" })
    setBillingAddress({
      fullName: "",
      address: "",
      city: "",
      province: "",
      postalCode: "",
      country: "US",
      placeDetails: null,
    })
    setBillingAddressValue("")
  }

  if (authLoading) {
    return (
      <div className="cf-site">
        <MarketingStyles />
        <div id="signup" className="cf-auth-page" style={{ placeItems: "center" }}>
          <div className="lg-box" style={{ textAlign: "center" }}>
            <h2>…</h2>
            <p className="intro">{t.checking_auth}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cf-site">
      <MarketingStyles />
      <div id="signup" className="cf-auth-page">
        <div className="lg-art su-art">
          <picture>
            <source
              type="image/avif"
              srcSet="/images/branding/central-fleet-dealer-handover-signup-1000.avif 1000w, /images/branding/central-fleet-dealer-handover-signup-700.avif 700w"
              sizes="(max-width:1000px) 0px, 52vw"
            />
            <source
              type="image/webp"
              srcSet="/images/branding/central-fleet-dealer-handover-signup-1000.webp 1000w, /images/branding/central-fleet-dealer-handover-signup-700.webp 700w"
              sizes="(max-width:1000px) 0px, 52vw"
            />
            <img
              src="/images/branding/central-fleet-dealer-handover-signup-1000.jpg"
              srcSet="/images/branding/central-fleet-dealer-handover-signup-1000.jpg 1000w, /images/branding/central-fleet-dealer-handover-signup-700.jpg 700w"
              sizes="(max-width:1000px) 0px, 52vw"
              alt="Dealership staff member checking a vehicle beside a loaded Central Fleet carrier"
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
          <span className="kick">{t.su_eyebrow}</span>
          <h1>{t.su_h1}</h1>
          <p>{t.su_sub}</p>
          <ul className="su-bens">
            <li>
              <span className="ic">✓</span>
              <span>{t.su_b1}</span>
            </li>
            <li>
              <span className="ic">✓</span>
              <span>{t.su_b2}</span>
            </li>
            <li>
              <span className="ic">✓</span>
              <span>{t.su_b3}</span>
            </li>
          </ul>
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

          <div className="lg-box su-box">
            {success ? (
              <div className="lg-pane">
                <div className="lg-lang-bar">
                  <CfLangSwitch lang={lang} onChange={setLang} />
                </div>
                <div className="su-seal">✓</div>
                <h2>{t.su_ok_t}</h2>
                <p className="intro">
                  {t.su_ok_p_before} <b className="em">{formData.email}</b> {t.su_ok_p_after}
                </p>
                <ol className="su-steps">
                  <li>
                    <b>1</b>
                    <span>{t.su_step1}</span>
                  </li>
                  <li>
                    <b>2</b>
                    <span>{t.su_step2}</span>
                  </li>
                  <li>
                    <b>3</b>
                    <span>{t.su_step3}</span>
                  </li>
                </ol>
                <div className="su-acts">
                  <Link className="btn btn-g" href="/login">
                    {t.su_go_login}
                  </Link>
                  <button className="btn btn-line" type="button" onClick={resetForm}>
                    {t.su_another}
                  </button>
                </div>
                <p className="su-spam">{t.su_spam}</p>
              </div>
            ) : (
              <div className="lg-pane">
                <div className="lg-lang-bar">
                  <CfLangSwitch lang={lang} onChange={setLang} />
                </div>
                <h2>{t.su_title}</h2>
                <p className="intro">{t.su_intro}</p>
                <div className="su-mbens">
                  <span>{t.su_b1}</span>
                  <span>{t.su_b2}</span>
                  <span>{t.su_mb3}</span>
                </div>

                {error && (
                  <div className="lg-alert err on" role="alert">
                    <span className="ic">⚠</span>
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="su-2col">
                    <div className="lg-field">
                      <label htmlFor="su_first">{t.su_first}</label>
                      <div className="lg-in">
                        <input
                          id="su_first"
                          name="firstName"
                          type="text"
                          autoComplete="given-name"
                          required
                          value={formData.firstName}
                          onChange={(e) => handleInputChange("firstName", e.target.value)}
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    <div className="lg-field">
                      <label htmlFor="su_last">{t.su_last}</label>
                      <div className="lg-in">
                        <input
                          id="su_last"
                          name="lastName"
                          type="text"
                          autoComplete="family-name"
                          required
                          value={formData.lastName}
                          onChange={(e) => handleInputChange("lastName", e.target.value)}
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg-field">
                    <label htmlFor="su_email">{t.su_email}</label>
                    <div className="lg-in">
                      <input
                        id="su_email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="lg-field">
                    <label htmlFor="su_company">{t.su_company}</label>
                    <div className="lg-in">
                      <input
                        id="su_company"
                        name="company"
                        type="text"
                        autoComplete="organization"
                        required
                        value={formData.company}
                        onChange={(e) => handleInputChange("company", e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="lg-field">
                    <GoogleMapsAutocomplete
                      id="su_addr"
                      label={t.su_addr}
                      placeholder={t.su_addr_hint}
                      value={billingAddressValue}
                      onChange={handleBillingAddressAutocomplete}
                      required
                      disabled={isLoading}
                      variant="cf"
                      className="cf-auth-maps"
                    />
                    <div className="lg-hint">{t.su_addr_hint}</div>
                  </div>

                  <button className="btn btn-g btn-lg lg-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
                    {isLoading ? t.su_working : t.su_submit}
                  </button>
                </form>

                <div className="lg-secure">{t.lg_secure}</div>
                <div className="lg-foot su-foot">
                  <span>{t.su_have}</span>{" "}
                  <Link href="/login" className="lg-link">
                    {t.su_signin}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
