"use client"

import { useState } from "react"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"

const STAGES = ["Route", "Vehicle", "Contact", "Review"] as const

const validateVIN = (vin: string): boolean => {
  return /^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)
}

const decodeVIN = async (vin: string) => {
  try {
    const response = await fetch("/api/vin-lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vin }),
    })
    const data = await response.json()
    if (response.ok && data.success) {
      return {
        year: data.vehicle.year,
        make: data.vehicle.make,
        model: data.vehicle.model,
        type: data.vehicle.type || "",
      }
    }
    return null
  } catch {
    return null
  }
}

interface Vehicle {
  id: number
  vin: string
  year: string
  make: string
  model: string
  type: string
  condition: "running" | "non-running"
  transport_type: "open" | "enclosed"
  valid: boolean
  error: string
  manual: boolean
}

const emptyVehicle = (id: number): Vehicle => ({
  id,
  vin: "",
  year: "",
  make: "",
  model: "",
  type: "",
  condition: "running",
  transport_type: "open",
  valid: false,
  error: "",
  manual: false,
})

function parseLocation(location: string) {
  const parts = location.split(",").map((p) => p.trim())
  let zip = ""
  let state = ""
  let city = ""

  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i]
    const canadianPostalMatch = part.match(/([A-Z]{2})\s+([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?)/)
    if (canadianPostalMatch && !state && !zip) {
      state = canadianPostalMatch[1]
      zip = canadianPostalMatch[2]
      continue
    }
    const usZipMatch = part.match(/([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/)
    if (usZipMatch && !state && !zip) {
      state = usZipMatch[1]
      zip = usZipMatch[2]
      continue
    }
    const standalonePostalMatch = part.match(/^([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?|\d{5}(?:-\d{4})?)$/)
    if (standalonePostalMatch && !zip) {
      zip = standalonePostalMatch[1]
      continue
    }
    const stateMatch = part.match(/^[A-Z]{2}$/)
    if (stateMatch && !state) {
      state = stateMatch[0]
      continue
    }
    if (!city && i > 0) city = part
  }

  return {
    address: parts[0] || location,
    city: city || parts[1] || "",
    state: state || "",
    zip: zip || "",
  }
}

export function Hero() {
  // 1 Route · 2 Vehicle · 3 Contact · 4 Review  (matches handoff rail)
  const [currentStep, setCurrentStep] = useState(1)
  const [vehicles, setVehicles] = useState<Vehicle[]>([emptyVehicle(1)])
  const [nextVehicleId, setNextVehicleId] = useState(2)
  const [activeVehicleIndex, setActiveVehicleIndex] = useState(0)
  const [pickupLocation, setPickupLocation] = useState("")
  const [deliveryLocation, setDeliveryLocation] = useState("")
  const [additionalInfo, setAdditionalInfo] = useState("")
  const [contact, setContact] = useState({
    fullName: "",
    email: "",
    phone: "",
    companyName: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionStatus, setSubmissionStatus] = useState<"idle" | "success" | "error">("idle")
  const [submissionMessage, setSubmissionMessage] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({})

  const activeVehicle = vehicles[activeVehicleIndex] || vehicles[0]

  const updateActiveVehicle = (patch: Partial<Vehicle>) => {
    setVehicles((prev) => prev.map((v, i) => (i === activeVehicleIndex ? { ...v, ...patch } : v)))
  }

  const handleVinChange = async (value: string) => {
    const upperVin = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17)
    const isDuplicate = vehicles.some(
      (v, i) => i !== activeVehicleIndex && v.vin === upperVin && upperVin.length === 17,
    )

    if (isDuplicate && upperVin.length === 17) {
      updateActiveVehicle({ vin: upperVin, year: "", make: "", model: "", valid: false, error: "Duplicate VIN" })
      return
    }

    if (upperVin.length < 17) {
      updateActiveVehicle({ vin: upperVin, year: "", make: "", model: "", valid: false, error: "" })
      return
    }

    if (!validateVIN(upperVin)) {
      updateActiveVehicle({
        vin: upperVin,
        year: "",
        make: "",
        model: "",
        valid: false,
        error: "VINs don’t contain I, O or Q — check for a 1 or a 0.",
      })
      return
    }

    updateActiveVehicle({ vin: upperVin, year: "", make: "", model: "", valid: false, error: "Loading..." })

    try {
      const decoded = await decodeVIN(upperVin)
      setVehicles((current) =>
        current.map((vehicle, i) => {
          if (i !== activeVehicleIndex || vehicle.vin !== upperVin) return vehicle
          if (decoded) {
            return {
              ...vehicle,
              year: String(decoded.year || ""),
              make: decoded.make,
              model: decoded.model,
              type: decoded.type || "",
              valid: true,
              error: "",
            }
          }
          return {
            ...vehicle,
            year: "",
            make: "",
            model: "",
            valid: false,
            error: "VIN saved — we’ll confirm it on the quote",
            manual: true,
          }
        }),
      )
    } catch {
      updateActiveVehicle({
        vin: upperVin,
        valid: false,
        error: "VIN saved — we’ll confirm it on the quote",
        manual: true,
      })
    }
  }

  const vehicleReady = (v: Vehicle) =>
    Boolean((v.valid && v.year && v.make && v.model) || (v.manual && v.year && v.make && v.model))

  const goTo = (step: number) => setCurrentStep(step)

  const validateRoute = () => {
    const errors: Record<string, boolean> = {
      pick: !pickupLocation.trim(),
      drop: !deliveryLocation.trim(),
    }
    setFieldErrors(errors)
    return !errors.pick && !errors.drop
  }

  const validateVehicle = () => {
    const v = activeVehicle
    if (v.manual || v.valid) {
      const errors: Record<string, boolean> = {
        year: !v.year.trim(),
        make: !v.make.trim(),
        model: !v.model.trim(),
      }
      setFieldErrors(errors)
      return !errors.year && !errors.make && !errors.model
    }
    if (!v.vin || v.vin.length !== 17) {
      setFieldErrors({ vin: true })
      return false
    }
    setFieldErrors({})
    return vehicleReady(v)
  }

  const validateContact = () => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)
    const phoneDigits = contact.phone.replace(/\D/g, "")
    const errors: Record<string, boolean> = {
      name: contact.fullName.trim().length < 2,
      email: !emailOk,
      phone: phoneDigits.length < 10,
    }
    setFieldErrors(errors)
    return !errors.name && !errors.email && !errors.phone
  }

  const addVehicle = () => {
    const next = emptyVehicle(nextVehicleId)
    setVehicles((prev) => [...prev, next])
    setActiveVehicleIndex(vehicles.length)
    setNextVehicleId(nextVehicleId + 1)
    setFieldErrors({})
  }

  const removeVehicle = (index: number) => {
    if (vehicles.length <= 1) return
    setVehicles((prev) => prev.filter((_, i) => i !== index))
    setActiveVehicleIndex(0)
  }

  const handleFinalSubmit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setSubmissionStatus("idle")
    setSubmissionMessage("")

    try {
      const nameParts = contact.fullName.trim().split(/\s+/).filter(Boolean)
      const firstName = nameParts[0] || ""
      // API requires lastName; single-word full names are common in the quote UI
      const lastName = nameParts.slice(1).join(" ") || firstName || "Customer"
      const pickup = parseLocation(pickupLocation)
      const delivery = parseLocation(deliveryLocation)

      const payload = {
        firstName,
        lastName,
        email: contact.email,
        phone: contact.phone,
        company: contact.companyName || "Individual",
        pickup_address: pickup.address,
        pickup_city: pickup.city,
        pickup_state: pickup.state,
        pickup_zip: pickup.zip,
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state,
        delivery_zip: delivery.zip,
        special_instructions: additionalInfo,
        vehicles: vehicles
          .filter(vehicleReady)
          .map((v) => ({
            vin: v.vin || undefined,
            year: parseInt(v.year, 10),
            make: v.make,
            model: v.model,
            type: v.type || "",
            condition: v.condition,
            transport_type: v.transport_type,
          })),
      }

      const response = await fetch("/api/quotes/anonymous", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await response.json()

      if (data.success) {
        setSubmissionStatus("success")
        setSubmissionMessage(
          data.verification?.emailSent
            ? "We’ll price the move and come back to you by email. If anything needs clarifying we’ll call the number you gave us."
            : `Quote submitted successfully! Your quote ID is ${data.quote.quoteId}.`,
        )
      } else {
        throw new Error(data.error || "Failed to submit quote")
      }
    } catch (error) {
      setSubmissionStatus("error")
      setSubmissionMessage(
        error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetQuote = () => {
    setSubmissionStatus("idle")
    setSubmissionMessage("")
    setCurrentStep(1)
    setVehicles([emptyVehicle(1)])
    setNextVehicleId(2)
    setActiveVehicleIndex(0)
    setPickupLocation("")
    setDeliveryLocation("")
    setAdditionalInfo("")
    setContact({ fullName: "", email: "", phone: "", companyName: "" })
    setFieldErrors({})
  }

  const railIndex = currentStep - 1 // 0..3

  const BackIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5.8M11.4 6.4 5.8 12l5.6 5.6" />
    </svg>
  )

  const ArrowIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h13.2M12.6 6.4 18.2 12l-5.6 5.6" />
    </svg>
  )

  return (
    <div id="top" className="hero">
      <picture>
        <source
          type="image/avif"
          srcSet="/images/hero/central-fleet-carrier-highway-1800.avif 1800w, /images/hero/central-fleet-carrier-highway-1200.avif 1200w, /images/hero/central-fleet-carrier-highway-800.avif 800w"
          sizes="100vw"
        />
        <source
          type="image/webp"
          srcSet="/images/hero/central-fleet-carrier-highway-1800.webp 1800w, /images/hero/central-fleet-carrier-highway-1200.webp 1200w, /images/hero/central-fleet-carrier-highway-800.webp 800w"
          sizes="100vw"
        />
        <img
          id="heroph"
          className="ph"
          src="/images/hero/central-fleet-carrier-highway-1800.jpg"
          srcSet="/images/hero/central-fleet-carrier-highway-1800.jpg 1800w, /images/hero/central-fleet-carrier-highway-1200.jpg 1200w, /images/hero/central-fleet-carrier-highway-800.jpg 800w"
          sizes="100vw"
          alt="Central Fleet car carrier loaded with dealership vehicles on a Canadian highway"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className="scrim" />
      <div className="wrap hgrid">
        <div className="hcopy">
          <span className="kick">Vehicle transport for Canadian dealerships</span>
          <h1>Keep your inventory moving.</h1>
          <p className="hsub">
            Dealer trades, auction purchases and inventory transfers — coordinated across Canada with competitive
            transport pricing, fast responses and one place to follow every move.
          </p>
          <div className="hcta">
            <a className="btn btn-lg btn-g" href="#quote">
              Get a Quote
            </a>
            <a className="btn btn-lg btn-lineD" href="tel:+15145563597">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.8 16.9v2.4a1.7 1.7 0 0 1-1.85 1.7 16.6 16.6 0 0 1-7.24-2.57 16.3 16.3 0 0 1-5.02-5.02A16.6 16.6 0 0 1 4.12 6.1 1.7 1.7 0 0 1 5.81 4.4h2.4a1.7 1.7 0 0 1 1.7 1.46c.1.82.29 1.62.56 2.38a1.7 1.7 0 0 1-.38 1.79l-1.02 1.02a13.3 13.3 0 0 0 5.02 5.02l1.02-1.02a1.7 1.7 0 0 1 1.79-.38c.76.27 1.56.46 2.38.56a1.7 1.7 0 0 1 1.46 1.7Z" />
              </svg>
              (514) 556-3597
            </a>
          </div>
        </div>

        <div className="qp" id="quote">
          <div className="qhd">
            <h2>Start your quote</h2>
            <div className="rail" aria-hidden="true">
              <div className="bars">
                {STAGES.map((_, i) => (
                  <i key={STAGES[i]} className={i < railIndex ? "pass" : i === railIndex ? "cur" : undefined} />
                ))}
              </div>
              <div className="labs">
                {STAGES.map((label, i) => (
                  <span key={label} className={i < railIndex ? "pass" : i === railIndex ? "cur" : undefined}>
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="qview" id="quote-form">
            {submissionStatus === "success" ? (
              <div className="qdone">
                <div className="ck">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6.6 9.3 17.4 4 12.2" />
                  </svg>
                </div>
                <h3>Request received</h3>
                <p>{submissionMessage}</p>
                <button className="btn btn-line" type="button" style={{ marginTop: 26 }} onClick={resetQuote}>
                  Quote another move
                </button>
              </div>
            ) : currentStep === 1 ? (
              <div className="qstep slide-in">
                <h3>Where is the vehicle going?</h3>
                <p className="sub">Pickup and delivery. City and province is enough to start.</p>

                <GoogleMapsAutocomplete
                  id="q_pick"
                  label="Pickup location"
                  placeholder="Toronto, ON"
                  value={pickupLocation}
                  onChange={(v) => {
                    setPickupLocation(v)
                    setFieldErrors((e) => ({ ...e, pick: false }))
                  }}
                  variant="cf"
                  required
                  error={fieldErrors.pick ? "Enter a pickup location" : undefined}
                />
                <GoogleMapsAutocomplete
                  id="q_drop"
                  label="Delivery location"
                  placeholder="Montréal, QC"
                  value={deliveryLocation}
                  onChange={(v) => {
                    setDeliveryLocation(v)
                    setFieldErrors((e) => ({ ...e, drop: false }))
                  }}
                  variant="cf"
                  required
                  error={fieldErrors.drop ? "Enter a delivery location" : undefined}
                />

                <div className="qnav">
                  <button
                    className="btn btn-g btn-lg"
                    type="button"
                    onClick={() => {
                      if (validateRoute()) goTo(2)
                    }}
                  >
                    Continue <ArrowIcon />
                  </button>
                </div>
              </div>
            ) : currentStep === 2 ? (
              <div className="qstep slide-in">
                <h3>What vehicle are we moving?</h3>
                <p className="sub">
                  {vehicles.length > 1 ? `Vehicle ${activeVehicleIndex + 1}. ` : ""}
                  The VIN fills in the rest.
                </p>

                {vehicles.length > 1 && (
                  <div className="vlist">
                    {vehicles.map((v, i) => (
                      <div className="vrow" key={v.id}>
                        <button type="button" className="n" onClick={() => setActiveVehicleIndex(i)} style={{ border: 0 }}>
                          {i + 1}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveVehicleIndex(i)}
                          style={{ flex: 1, textAlign: "left", background: "none", border: 0, cursor: "pointer" }}
                        >
                          <div className="tt">
                            {v.year && v.make ? `${v.year} ${v.make} ${v.model}` : `Vehicle ${i + 1}`}
                          </div>
                          {v.vin ? <div className="v">{v.vin}</div> : null}
                        </button>
                        {vehicles.length > 1 && (
                          <button className="x" type="button" aria-label={`Remove vehicle ${i + 1}`} onClick={() => removeVehicle(i)}>
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!activeVehicle.manual && (
                  <div className="fg">
                    <label htmlFor="q_vin">VIN</label>
                    <div className="vinwrap">
                      <input
                        id="q_vin"
                        className={`inp${fieldErrors.vin ? " bad" : ""}`}
                        maxLength={17}
                        placeholder="1GCUYDED9NZ123456"
                        value={activeVehicle.vin}
                        onChange={(e) => handleVinChange(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <span className="vinstate">
                        {activeVehicle.error === "Loading..." ? (
                          <span className="spin" />
                        ) : activeVehicle.valid ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 6.6 9.3 17.4 4 12.2" />
                          </svg>
                        ) : null}
                      </span>
                    </div>
                    <div className={`help${activeVehicle.error && activeVehicle.error !== "Loading..." && !activeVehicle.valid ? " err" : ""}`}>
                      {activeVehicle.error && activeVehicle.error !== "Loading..." ? (
                        activeVehicle.error
                      ) : activeVehicle.vin.length === 0 ? (
                        <>
                          17 characters, usually on the door jamb or the windshield.{" "}
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault()
                              updateActiveVehicle({ manual: true, error: "" })
                            }}
                          >
                            Enter details manually
                          </a>
                        </>
                      ) : (
                        `${activeVehicle.vin.length} of 17 characters.`
                      )}
                    </div>
                  </div>
                )}

                {activeVehicle.valid && !activeVehicle.manual && (
                  <div className="vfound">
                    <span className="tk">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6.6 9.3 17.4 4 12.2" />
                      </svg>
                    </span>
                    <div>
                      <div className="lbl">
                        {activeVehicle.year} {activeVehicle.make} {activeVehicle.model}
                      </div>
                      <div className="sm">VIN recognized</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateActiveVehicle({ manual: true, valid: false })}
                    >
                      Edit
                    </button>
                  </div>
                )}

                {(activeVehicle.manual || activeVehicle.valid) && (
                  <>
                    {(activeVehicle.manual || !activeVehicle.valid) && (
                      <>
                        <div className="row2" style={{ marginTop: activeVehicle.manual ? 0 : 16 }}>
                          <div className="fg">
                            <label htmlFor="q_year">Year</label>
                            <input
                              id="q_year"
                              className={`inp${fieldErrors.year ? " bad" : ""}`}
                              placeholder="2024"
                              inputMode="numeric"
                              value={activeVehicle.year}
                              onChange={(e) => updateActiveVehicle({ year: e.target.value })}
                            />
                          </div>
                          <div className="fg">
                            <label htmlFor="q_make">Make</label>
                            <input
                              id="q_make"
                              className={`inp${fieldErrors.make ? " bad" : ""}`}
                              placeholder="Chevrolet"
                              value={activeVehicle.make}
                              onChange={(e) => updateActiveVehicle({ make: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="fg">
                          <label htmlFor="q_model">Model</label>
                          <input
                            id="q_model"
                            className={`inp${fieldErrors.model ? " bad" : ""}`}
                            placeholder="Silverado"
                            value={activeVehicle.model}
                            onChange={(e) => updateActiveVehicle({ model: e.target.value })}
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                <div className="fg">
                  <label>Is it running?</label>
                  <div className="seg">
                    <button
                      type="button"
                      className={activeVehicle.condition === "running" ? "on" : undefined}
                      onClick={() => updateActiveVehicle({ condition: "running" })}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={activeVehicle.condition === "non-running" ? "on" : undefined}
                      onClick={() => updateActiveVehicle({ condition: "non-running" })}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div className="fg">
                  <label>Transport type</label>
                  <div className="seg">
                    <button
                      type="button"
                      className={activeVehicle.transport_type === "open" ? "on" : undefined}
                      onClick={() => updateActiveVehicle({ transport_type: "open" })}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className={activeVehicle.transport_type === "enclosed" ? "on" : undefined}
                      onClick={() => updateActiveVehicle({ transport_type: "enclosed" })}
                    >
                      Enclosed
                    </button>
                  </div>
                </div>

                <button
                  className="btn btn-line btn-lg btn-full"
                  type="button"
                  style={{ marginBottom: 4 }}
                  onClick={() => {
                    if (!validateVehicle()) return
                    addVehicle()
                  }}
                >
                  + Add another vehicle
                </button>

                <div className="qnav">
                  <button className="btn btn-line btn-lg back" type="button" onClick={() => goTo(1)} aria-label="Back">
                    <BackIcon />
                  </button>
                  <button
                    className="btn btn-g btn-lg"
                    type="button"
                    onClick={() => {
                      if (validateVehicle()) goTo(3)
                    }}
                  >
                    Continue <ArrowIcon />
                  </button>
                </div>
              </div>
            ) : currentStep === 3 ? (
              <div className="qstep slide-in">
                <h3>Where do we send the price?</h3>
                <p className="sub">We reply by email with the price, and call if anything needs clarifying.</p>

                <div className="fg">
                  <label htmlFor="q_name">Full name</label>
                  <input
                    id="q_name"
                    className={`inp${fieldErrors.name ? " bad" : ""}`}
                    value={contact.fullName}
                    onChange={(e) => setContact({ ...contact, fullName: e.target.value })}
                  />
                </div>
                <div className="fg">
                  <label htmlFor="q_company">
                    Dealership or company <span className="opt">(optional)</span>
                  </label>
                  <input
                    id="q_company"
                    className="inp"
                    value={contact.companyName}
                    onChange={(e) => setContact({ ...contact, companyName: e.target.value })}
                  />
                </div>
                <div className="row2">
                  <div className="fg">
                    <label htmlFor="q_email">Email</label>
                    <input
                      id="q_email"
                      className={`inp${fieldErrors.email ? " bad" : ""}`}
                      type="email"
                      value={contact.email}
                      onChange={(e) => setContact({ ...contact, email: e.target.value })}
                    />
                  </div>
                  <div className="fg">
                    <label htmlFor="q_phone">Phone</label>
                    <input
                      id="q_phone"
                      className={`inp${fieldErrors.phone ? " bad" : ""}`}
                      type="tel"
                      placeholder="(514) 555-0123"
                      value={contact.phone}
                      onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="fg">
                  <label htmlFor="q_notes">
                    Notes <span className="opt">(optional)</span>
                  </label>
                  <textarea
                    id="q_notes"
                    className="inp"
                    placeholder="Auction lot number, gate hours, anything we should know…"
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                  />
                </div>

                <div className="qnav">
                  <button className="btn btn-line btn-lg back" type="button" onClick={() => goTo(2)} aria-label="Back">
                    <BackIcon />
                  </button>
                  <button
                    className="btn btn-g btn-lg"
                    type="button"
                    onClick={() => {
                      if (validateContact()) goTo(4)
                    }}
                  >
                    Review <ArrowIcon />
                  </button>
                </div>
              </div>
            ) : (
              <div className="qstep slide-in">
                <h3>Does this look right?</h3>
                <p className="sub">Check it over, then we’ll price it.</p>

                <div className="rev">
                  <div className="rr">
                    <span className="rk">Pickup</span>
                    <span className="rv">{pickupLocation}</span>
                    <button className="edit" type="button" onClick={() => goTo(1)}>
                      Edit
                    </button>
                  </div>
                  <div className="rr">
                    <span className="rk">Delivery</span>
                    <span className="rv">{deliveryLocation}</span>
                    <button className="edit" type="button" onClick={() => goTo(1)}>
                      Edit
                    </button>
                  </div>
                  <div className="rr">
                    <span className="rk">{vehicles.filter(vehicleReady).length > 1 ? "Vehicles" : "Vehicle"}</span>
                    <span className="rv">
                      {vehicles
                        .filter(vehicleReady)
                        .map((v) => (
                          <span key={v.id}>
                            {v.year} {v.make} {v.model}
                            {v.vin ? (
                              <>
                                <br />
                                <span className="mono">{v.vin}</span>
                              </>
                            ) : null}
                            {v.condition === "non-running" ? (
                              <>
                                <br />
                                <span style={{ fontWeight: 400, color: "var(--slate)" }}>Non-running</span>
                              </>
                            ) : null}
                            <br />
                            <br />
                          </span>
                        ))}
                    </span>
                    <button className="edit" type="button" onClick={() => goTo(2)}>
                      Edit
                    </button>
                  </div>
                  <div className="rr">
                    <span className="rk">Transport</span>
                    <span className="rv">
                      {activeVehicle.transport_type === "open" ? "Open" : "Enclosed"}
                    </span>
                    <button className="edit" type="button" onClick={() => goTo(2)}>
                      Edit
                    </button>
                  </div>
                  <div className="rr">
                    <span className="rk">Contact</span>
                    <span className="rv">
                      {contact.fullName}
                      <br />
                      <span style={{ fontWeight: 400, color: "var(--slate)" }}>{contact.email}</span>
                    </span>
                    <button className="edit" type="button" onClick={() => goTo(3)}>
                      Edit
                    </button>
                  </div>
                </div>

                {submissionStatus === "error" && (
                  <div className="help err" style={{ marginBottom: 12 }}>
                    {submissionMessage}
                  </div>
                )}

                <div className="qnav">
                  <button className="btn btn-line btn-lg back" type="button" onClick={() => goTo(3)} aria-label="Back">
                    <BackIcon />
                  </button>
                  <button
                    className="btn btn-g btn-lg"
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleFinalSubmit()}
                  >
                    {isSubmitting ? "Submitting…" : "Request pricing"}
                  </button>
                </div>
                <p className="qfoot">No obligation. No account needed to ask.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
