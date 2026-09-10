"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"
import { MarketingStyles } from "@/components/landing/marketing-styles"

export default function RegisterInvitePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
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
      setError("All personal information fields are required")
      return false
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address")
      return false
    }
    if (!billingAddress.address.trim()) {
      setError("Please enter your address")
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
        setError(data.error || "Registration failed")
      }
    } catch {
      setError("An unexpected error occurred")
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
            <h2>Loading…</h2>
            <p className="intro">Checking your authentication status</p>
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
            <Link href="/" className="lg-back">
              ← Back to Central Fleet
            </Link>
          </div>
          <span className="kick">New customer</span>
          <h1>Create your Central Fleet account.</h1>
          <p>Book vehicle transports, request quotes and keep every shipment organized in one place.</p>
          <ul className="su-bens">
            <li>
              <span className="ic">✓</span>
              <span>Request and manage transports</span>
            </li>
            <li>
              <span className="ic">✓</span>
              <span>Track active shipments</span>
            </li>
            <li>
              <span className="ic">✓</span>
              <span>Keep quotes, vehicles and deliveries organized</span>
            </li>
          </ul>
        </div>

        <div className="lg-form">
          <div className="lg-mlogo">
            <Link href="/" className="lg-mlogo-brand" aria-label="Central Fleet home">
              <img src="/logos/central-fleet-logo-dark.png" width={350} height={132} alt="Central Fleet" />
            </Link>
            <Link href="/" className="lg-back lg-back-chip">
              ← Back
            </Link>
          </div>
          <div className="lg-topbar">
            <Link href="/" className="lg-back">
              ← Back to Central Fleet
            </Link>
          </div>

          <div className="lg-box su-box">
            {success ? (
              <div className="lg-pane">
                <div className="su-seal">✓</div>
                <h2>Check your email</h2>
                <p className="intro">
                  We&apos;ve sent a secure link to <b className="em">{formData.email}</b> to verify your account and create
                  your password.
                </p>
                <ol className="su-steps">
                  <li>
                    <b>1</b>
                    <span>Open the email from Central Fleet</span>
                  </li>
                  <li>
                    <b>2</b>
                    <span>Create your password</span>
                  </li>
                  <li>
                    <b>3</b>
                    <span>Sign in to your customer portal</span>
                  </li>
                </ol>
                <div className="su-acts">
                  <Link className="btn btn-g" href="/login">
                    Go to Login
                  </Link>
                  <button className="btn btn-line" type="button" onClick={resetForm}>
                    Register another
                  </button>
                </div>
                <p className="su-spam">Nothing after a few minutes? Check your junk folder, or call (514) 556-3597.</p>
              </div>
            ) : (
              <div className="lg-pane">
                <h2>Create your account</h2>
                <p className="intro">Takes less than a minute. We&apos;ll email you a secure link to set your password.</p>
                <div className="su-mbens">
                  <span>Request and manage transports</span>
                  <span>Track active shipments</span>
                  <span>Keep quotes organized</span>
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
                      <label htmlFor="su_first">First name</label>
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
                      <label htmlFor="su_last">Last name</label>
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
                    <label htmlFor="su_email">Email address</label>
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
                    <label htmlFor="su_company">Company / dealership name</label>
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
                      label="Business address"
                      placeholder="Start typing and pick your address from the list."
                      value={billingAddressValue}
                      onChange={handleBillingAddressAutocomplete}
                      required
                      disabled={isLoading}
                      variant="cf"
                      className="cf-auth-maps"
                    />
                    <div className="lg-hint">Start typing and pick your address from the list.</div>
                  </div>

                  <button className="btn btn-g btn-lg lg-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
                    {isLoading ? "Creating your account…" : "Create account"}
                  </button>
                </form>

                <div className="lg-secure">Secure customer portal</div>
                <div className="lg-foot su-foot">
                  <span>Already have an account?</span>{" "}
                  <Link href="/login" className="lg-link">
                    Sign in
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
