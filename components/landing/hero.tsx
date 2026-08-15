"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, Shield, Clock, Users, Check, Plus, X } from "lucide-react"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"


const validateVIN = (vin: string): boolean => {
  return /^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)
}

const decodeVIN = async (vin: string) => {
  try {
    const response = await fetch('/api/vin-lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vin }),
    })
    
    const data = await response.json()
    
    if (response.ok && data.success) {
      return {
        year: data.vehicle.year,
        make: data.vehicle.make,
        model: data.vehicle.model,
        type: data.vehicle.type || '',
      }
    } else {
      console.error('VIN lookup failed:', data.error)
      return null
    }
  } catch (error) {
    console.error('VIN lookup error:', error)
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
  condition: 'running' | 'non-running'
  transport_type: 'open' | 'enclosed'
  valid: boolean
  error: string
}

export function Hero() {
  const [currentStep, setCurrentStep] = useState(1)

  const [vehicles, setVehicles] = useState<Vehicle[]>([
    { id: 1, vin: "", year: "", make: "", model: "", type: "", condition: "running", transport_type: "open", valid: false, error: "" },
  ])
  const [nextVehicleId, setNextVehicleId] = useState(2)
  const [activeVehicleTab, setActiveVehicleTab] = useState(1)

  // Separate state for locations to prevent cross-component interference
  const [pickupLocation, setPickupLocation] = useState("")
  const [deliveryLocation, setDeliveryLocation] = useState("")
  const [additionalInfo, setAdditionalInfo] = useState("")

  const [step2Data, setStep2Data] = useState({
    fullName: "",
    email: "",
    phone: "",
    companyName: "",
  })

  // Form submission states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionStatus, setSubmissionStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [submissionMessage, setSubmissionMessage] = useState('')

  const addVehicle = () => {
    const newVehicle: Vehicle = {
      id: nextVehicleId,
      vin: "",
      year: "",
      make: "",
      model: "",
      type: "",
      condition: "running",
      transport_type: "open",
      valid: false,
      error: "",
    }
    setVehicles([...vehicles, newVehicle])
    setActiveVehicleTab(nextVehicleId)
    setNextVehicleId(nextVehicleId + 1)
  }

  const removeVehicle = (id: number) => {
    if (vehicles.length > 1) {
      setVehicles(vehicles.filter((v) => v.id !== id))
      if (activeVehicleTab === id) {
        const remainingVehicles = vehicles.filter((v) => v.id !== id)
        setActiveVehicleTab(remainingVehicles[0]?.id || 1)
      }
    }
  }

  const handleVinChange = async (id: number, value: string) => {
    const upperVin = value.toUpperCase()

    // First update with the new VIN value
    setVehicles(
      vehicles.map((vehicle) => {
        if (vehicle.id === id) {
          const updatedVehicle = { ...vehicle, vin: upperVin }

          const isDuplicate = vehicles.some((v) => v.id !== id && v.vin === upperVin && upperVin.length === 17)

          if (isDuplicate && upperVin.length === 17) {
            return {
              ...updatedVehicle,
              year: "",
              make: "",
              model: "",
              valid: false,
              error: "Duplicate VIN",
            }
          }

          if (upperVin.length === 17) {
            if (validateVIN(upperVin)) {
              // Set loading state while API call is in progress
              return {
                ...updatedVehicle,
                year: "",
                make: "",
                model: "",
                valid: false,
                error: "Loading...",
              }
            } else {
              return {
                ...updatedVehicle,
                year: "",
                make: "",
                model: "",
                valid: false,
                error: "Invalid VIN format",
              }
            }
          } else {
            return {
              ...updatedVehicle,
              year: "",
              make: "",
              model: "",
              valid: false,
              error: "",
            }
          }
        }
        return vehicle
      }),
    )

    // If VIN is 17 characters and valid, make API call
    if (upperVin.length === 17 && validateVIN(upperVin)) {
      const isDuplicate = vehicles.some((v) => v.id !== id && v.vin === upperVin)
      
      if (!isDuplicate) {
        try {
          const decoded = await decodeVIN(upperVin)
          
          setVehicles((currentVehicles) =>
            currentVehicles.map((vehicle) => {
              if (vehicle.id === id && vehicle.vin === upperVin) {
                if (decoded) {
                  return {
                    ...vehicle,
                    year: decoded.year,
                    make: decoded.make,
                    model: decoded.model,
                    type: decoded.type || '',
                    valid: true,
                    error: "",
                  }
                } else {
                  return {
                    ...vehicle,
                    year: "",
                    make: "",
                    model: "",
                    valid: false,
                    error: "VIN not found in database",
                  }
                }
              }
              return vehicle
            }),
          )
        } catch (error) {
          console.error('VIN decode error:', error)
          setVehicles((currentVehicles) =>
            currentVehicles.map((vehicle) => {
              if (vehicle.id === id && vehicle.vin === upperVin) {
                return {
                  ...vehicle,
                  year: "",
                  make: "",
                  model: "",
                  valid: false,
                  error: "Failed to decode VIN",
                }
              }
              return vehicle
            }),
          )
        }
      }
    }
  }

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault()
    const allVehiclesValid = vehicles.every(
      (v) =>
        (v.vin && v.valid) || // Valid VIN with successful decode
        (v.year && v.make && v.model), // Manual entry with all required fields
    )

    console.log("[v0] Step 1 submit - pickup:", pickupLocation)
    console.log("[v0] Step 1 submit - delivery:", deliveryLocation)
    console.log("[v0] Step 1 submit - vehicles valid:", allVehiclesValid)
    console.log(
      "[v0] Vehicle details:",
      vehicles.map((v) => ({
        id: v.id,
        vin: v.vin,
        year: v.year,
        make: v.make,
        model: v.model,
        valid: v.valid,
      })),
    )
    console.log("[v0] Current step before:", currentStep)

    if (pickupLocation && deliveryLocation && allVehiclesValid) {
      setCurrentStep(2)
      console.log("[v0] Moving to step 2")
    } else {
      console.log("[v0] Form validation failed - staying on step 1")
    }
  }

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (isSubmitting) return
    
    setIsSubmitting(true)
    setSubmissionStatus('idle')
    setSubmissionMessage('')

    try {
      // Split full name into first and last name
      const nameParts = step2Data.fullName.trim().split(' ')
      const firstName = nameParts[0] || ''
      const lastName = nameParts.slice(1).join(' ') || ''

      // Parse locations with improved zip/postal code extraction
      const parseLocation = (location: string) => {
        const parts = location.split(',').map(p => p.trim())
        
        // Try to extract zip/postal code from the parts
        let zip = ''
        let state = ''
        let city = ''
        
        // Look for postal/zip code patterns in each part
        for (let i = parts.length - 1; i >= 0; i--) {
          const part = parts[i]
          
          // Canadian postal code pattern (e.g., "ON M8Z 1S1", "BC V6C", etc.)
          const canadianPostalMatch = part.match(/([A-Z]{2})\s+([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?)/)
          if (canadianPostalMatch && !state && !zip) {
            state = canadianPostalMatch[1]
            zip = canadianPostalMatch[2]
            continue
          }
          
          // US zip code pattern (e.g., "CA 90210", "TX 75001", etc.)
          const usZipMatch = part.match(/([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/)
          if (usZipMatch && !state && !zip) {
            state = usZipMatch[1]
            zip = usZipMatch[2]
            continue
          }
          
          // Standalone postal/zip code
          const standalonePostalMatch = part.match(/^([A-Z]\d[A-Z](?:\s+\d[A-Z]\d)?|\d{5}(?:-\d{4})?)$/)
          if (standalonePostalMatch && !zip) {
            zip = standalonePostalMatch[1]
            continue
          }
          
          // Province/State code
          const stateMatch = part.match(/^[A-Z]{2}$/)
          if (stateMatch && !state) {
            state = stateMatch[0]
            continue
          }
          
          // If we haven't assigned city yet and this isn't address, it's likely city
          if (!city && i > 0) {
            city = part
          }
        }
        
        return {
          address: parts[0] || location,
          city: city || parts[1] || '',
          state: state || '',
          zip: zip || ''
        }
      }

      const pickup = parseLocation(pickupLocation)
      const delivery = parseLocation(deliveryLocation)

      console.log('Pickup location:', pickupLocation)
      console.log('Parsed pickup:', pickup)
      console.log('Delivery location:', deliveryLocation)
      console.log('Parsed delivery:', delivery)

      // Prepare API payload
      const payload = {
        // Contact information
        firstName,
        lastName,
        email: step2Data.email,
        phone: step2Data.phone,
        company: step2Data.companyName || 'Individual',
        
        // Quote data
        pickup_address: pickup.address,
        pickup_city: pickup.city,
        pickup_state: pickup.state,
        pickup_zip: pickup.zip,
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state,
        delivery_zip: delivery.zip,
        special_instructions: additionalInfo,
        
        // Vehicles
        vehicles: vehicles
          .filter(v => v.valid || (v.year && v.make && v.model))
          .map(v => ({
            vin: v.vin || undefined,
            year: parseInt(v.year),
            make: v.make,
            model: v.model,
            type: v.type || '',
            condition: v.condition,
            transport_type: v.transport_type
          }))
      }

      console.log('Submitting quote request:', payload)

      const response = await fetch('/api/quotes/anonymous', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (data.success) {
        setSubmissionStatus('success')
        setSubmissionMessage(
          `Quote submitted successfully! Your quote ID is ${data.quote.quoteId}. ${
            data.verification.emailSent 
              ? 'Please check your email for verification instructions and quote confirmation.' 
              : 'A quote confirmation has been sent to your email.'
          }`
        )
      } else {
        throw new Error(data.error || 'Failed to submit quote')
      }
    } catch (error) {
      console.error('Quote submission error:', error)
      setSubmissionStatus('error')
      setSubmissionMessage(
        error instanceof Error 
          ? `Error: ${error.message}` 
          : 'An unexpected error occurred. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const keyFeatures = [
    {
      icon: <Shield className="h-5 w-5 text-blue-600" />,
      text: "Customer portal access with complete shipment visibility",
    },
    {
      icon: <Clock className="h-5 w-5 text-blue-600" />,
      text: "Regular progress updates and status tracking",
    },
    {
      icon: <CheckCircle className="h-5 w-5 text-blue-600" />,
      text: "Transparent pricing with detailed online quotes",
    },
    {
      icon: <Users className="h-5 w-5 text-blue-600" />,
      text: "Professional carrier network with verified performance",
    },
  ]

  const scrollToQuoteForm = () => {
    const quoteForm = document.querySelector("#quote-form")
    if (quoteForm) {
      quoteForm.scrollIntoView({ behavior: "smooth" })
      quoteForm.classList.add("animate-bounce")
      setTimeout(() => {
        quoteForm.classList.remove("animate-bounce")
      }, 1000)
    }
  }

  return (
    <section className="py-20 relative overflow-hidden bg-gray-50/30">
      <div className="absolute inset-0 w-full h-full z-0 opacity-40">
        <div className="w-full h-full relative">
          <svg
            viewBox="0 0 1200 800"
            className="absolute -top-20 -left-20 w-full h-full transform rotate-[25deg]"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Canada blank map SVG */}
            <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
              <image
                href="/canada_map.svg"
                x="0"
                y="0"
                width="1200"
                height="800"
                preserveAspectRatio="xMidYMid meet"
                opacity="0.6"
              />
            </svg>

            {/* Grid background overlay for technical/logistics feel */}
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(59, 130, 246, 0.15)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" opacity="0.3" />

            {/* City pins with enhanced visibility */}
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g filter="url(#glow)">
              {/* Vancouver */}
              <circle cx="230" cy="260" r="10" fill="#2563eb" opacity="0.8" />
              <circle cx="230" cy="260" r="4" fill="#ffffff" />
              <circle cx="230" cy="260" r="20" fill="rgba(37, 99, 235, 0.1)" />

              {/* Calgary */}
              <circle cx="370" cy="240" r="10" fill="#2563eb" opacity="0.8" />
              <circle cx="370" cy="240" r="4" fill="#ffffff" />
              <circle cx="370" cy="240" r="20" fill="rgba(37, 99, 235, 0.1)" />

              {/* Toronto */}
              <circle cx="670" cy="290" r="10" fill="#2563eb" opacity="0.8" />
              <circle cx="670" cy="290" r="4" fill="#ffffff" />
              <circle cx="670" cy="290" r="20" fill="rgba(37, 99, 235, 0.1)" />

              {/* Montreal */}
              <circle cx="730" cy="260" r="10" fill="#2563eb" opacity="0.8" />
              <circle cx="730" cy="260" r="4" fill="#ffffff" />
              <circle cx="730" cy="260" r="20" fill="rgba(37, 99, 235, 0.1)" />

              {/* Halifax */}
              <circle cx="900" cy="300" r="10" fill="#2563eb" opacity="0.8" />
              <circle cx="900" cy="300" r="4" fill="#ffffff" />
              <circle cx="900" cy="300" r="20" fill="rgba(37, 99, 235, 0.1)" />
            </g>

            {/* Logistics route lines */}
            <g>
              <path
                d="M230 260 Q300 250 370 240 Q450 255 530 270 Q600 280 670 290 Q700 280 730 260"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3"
                strokeDasharray="12,8"
                strokeLinecap="round"
                opacity="0.6"
              />
              <path
                d="M730 260 Q815 280 900 300"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeDasharray="10,6"
                strokeLinecap="round"
                opacity="0.5"
              />
              <path
                d="M230 260 Q280 320 350 350 Q420 370 500 380"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeDasharray="8,5"
                strokeLinecap="round"
                opacity="0.4"
              />
              <path
                d="M370 240 Q400 300 450 340 Q520 380 600 400"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeDasharray="10,6"
                strokeLinecap="round"
                opacity="0.4"
              />
              <path
                d="M670 290 Q720 350 780 380 Q840 400 900 420"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeDasharray="8,5"
                strokeLinecap="round"
                opacity="0.4"
              />
              <path
                d="M500 380 Q580 390 670 400 Q750 410 820 420"
                fill="none"
                stroke="#2563eb"
                strokeWidth="1.5"
                strokeDasharray="6,4"
                strokeLinecap="round"
                opacity="0.3"
              />
            </g>
          </svg>
        </div>
      </div>

      <div className="absolute inset-0 opacity-[0.01] pointer-events-none z-[1]">
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(79, 70, 229, 0.4) 1px, transparent 0)`,
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-6">
              <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-gray-900 leading-tight">
                Canada's Premier <span className="gradient-text">Auto Transport</span> Solution
              </h1>
              <p className="text-lg lg:text-xl text-gray-600 leading-relaxed max-w-2xl">
                Trusted by dealerships nationwide with complete shipment visibility and transparent pricing
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 max-w-2xl">
              {keyFeatures.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-4 p-4 bg-white/60 backdrop-blur-sm border border-white/40 shadow-sm rounded-lg"
                >
                  <div className="flex-shrink-0 mt-1">{feature.icon}</div>
                  <span className="text-gray-700 font-medium leading-relaxed">{feature.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div id="quote-form" className="lg:col-span-6">
            <Card className="bg-white/85 backdrop-blur-xl border border-white/50 shadow-2xl shadow-blue-500/10 max-w-xl mx-auto rounded-lg">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div className="text-left">
                    <CardTitle className="text-2xl font-bold text-gray-900">Get Your Quote</CardTitle>
                    <p className="text-sm text-gray-500 mt-1">
                      {currentStep === 1
                        ? "Step 1 of 2 – Route & Vehicle Details"
                        : "Step 2 of 2 – Contact Information"}
                    </p>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div
                      className={`rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-500 shadow-sm w-7 h-7 ${
                        currentStep >= 1
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-blue-200"
                          : "bg-gray-100 text-gray-500 border-2 border-gray-200"
                      }`}
                    >
                      {currentStep > 1 ? <Check className="h-4 w-4" /> : "1"}
                    </div>
                    <div className="flex items-center">
                      <div
                        className={`w-8 h-1 rounded-full transition-all duration-500 ${
                          currentStep >= 2 ? "bg-gradient-to-r from-blue-600 to-blue-700" : "bg-gray-200"
                        }`}
                      />
                    </div>
                    <div
                      className={`rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-500 shadow-sm w-7 h-7 ${
                        currentStep >= 2
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-blue-200"
                          : "bg-gray-100 text-gray-500 border-2 border-gray-200"
                      }`}
                    >
                      2
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {console.log("[v0] Rendering step:", currentStep)}
                {currentStep === 1 && (
                  <form onSubmit={handleStep1Submit} className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-2">
                        Route Information
                      </h3>
                      <div className="grid grid-cols-1 gap-4">
                        <div className="mb-3">  
                          <GoogleMapsAutocomplete
                            id="pickupLocation"
                            label="Pickup Location"
                            placeholder="Toronto, ON"
                            value={pickupLocation}
                            onChange={setPickupLocation}
                            className="form-input h-12 text-base rounded-lg"
                            required
                          />
                        </div>
                        <div className="mb-3">  

                          <GoogleMapsAutocomplete
                            id="deliveryLocation"
                            label="Delivery Location"
                            placeholder="Vancouver, BC"
                            value={deliveryLocation}
                            onChange={setDeliveryLocation}
                            className="form-input h-12 text-base rounded-lg"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-gray-900">Vehicle Information</h3>
                        <Button
                          type="button"
                          onClick={addVehicle}
                          variant="outline"
                          size="sm"
                          className="text-blue-600 border-blue-200 hover:bg-blue-50 text-sm bg-transparent rounded-lg"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Vehicle
                        </Button>
                      </div>

                      {vehicles.length > 1 && (
                        <div className="flex space-x-1 bg-gray-100/60 p-1 rounded-2xl">
                          {vehicles.map((vehicle, index) => (
                            <button
                              key={vehicle.id}
                              type="button"
                              onClick={() => setActiveVehicleTab(vehicle.id)}
                              className={`flex-1 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 ${
                                activeVehicleTab === vehicle.id
                                  ? "bg-white text-blue-600 shadow-sm"
                                  : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
                              }`}
                            >
                              Vehicle {index + 1}
                            </button>
                          ))}
                        </div>
                      )}

                      {vehicles
                        .filter((vehicle) => vehicle.id === activeVehicleTab)
                        .map((vehicle, index) => (
                          <div
                            key={vehicle.id}
                            className="border border-gray-200/60 p-4 space-y-3 bg-gray-50/30 rounded-lg"
                          >
                            {vehicles.length > 1 && (
                              <div className="flex justify-between items-center">
                                <h4 className="font-bold text-gray-700 text-sm">
                                  Vehicle {vehicles.findIndex((v) => v.id === vehicle.id) + 1}
                                </h4>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeVehicle(vehicle.id)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl h-8 w-8 p-0"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            )}

                            <div>
                              <label className="form-label text-sm">VIN *</label>
                              <div className="relative">
                                <Input
                                  className={`form-input h-10 pr-10 text-sm rounded-lg ${
                                    vehicle.error && vehicle.vin.length === 17
                                      ? "border-red-500"
                                      : vehicle.valid
                                        ? "border-green-500"
                                        : ""
                                  }`}
                                  placeholder="Enter 17-digit VIN"
                                  value={vehicle.vin}
                                  onChange={(e) => handleVinChange(vehicle.id, e.target.value)}
                                  maxLength={17}
                                />
                                {vehicle.valid && (
                                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                  </div>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {vehicle.vin.length === 0
                                  ? "VIN helps auto-fill details"
                                  : vehicle.error && vehicle.vin.length === 17
                                    ? vehicle.error
                                    : `${vehicle.vin.length}/17 characters`}
                              </div>
                            </div>

                            {vehicle.valid && vehicle.year && vehicle.make && vehicle.model ? (
                              <div className="bg-green-50 border border-green-200/60 p-3 rounded-2xl">
                                <div className="flex items-center space-x-2">
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                  <span className="text-xs font-bold text-green-800">Vehicle Found</span>
                                </div>
                                <p className="text-green-700 font-bold mt-1 text-sm">
                                  {vehicle.year} {vehicle.make} {vehicle.model}
                                </p>
                              </div>
                            ) : !vehicle.valid && vehicle.vin.length === 17 && vehicle.error ? (
                              <div className="bg-orange-50 border border-orange-200/60 p-3 rounded-xl">
                                <div className="flex items-center space-x-2">
                                  <div className="h-4 w-4 rounded-full bg-orange-400" />
                                  <span className="text-xs font-bold text-orange-800">{vehicle.error}</span>
                                </div>
                                <p className="text-orange-700 text-xs mt-1">Enter details manually below</p>
                              </div>
                            ) : null}

                            {(!vehicle.valid || vehicle.vin.length === 0) && (
                              <div className="space-y-3 pt-3 border-t border-gray-200/60">
                                <div className="grid grid-cols-3 gap-3">
                                  <div>
                                    <label className="form-label text-xs">Year *</label>
                                    <Input
                                      className="form-input h-10 text-sm rounded-lg"
                                      placeholder="2024"
                                      value={vehicle.year}
                                      onChange={(e) => {
                                        setVehicles(
                                          vehicles.map((v) =>
                                            v.id === vehicle.id ? { ...v, year: e.target.value } : v,
                                          ),
                                        )
                                      }}
                                      required={!vehicle.valid}
                                    />
                                  </div>
                                  <div>
                                    <label className="form-label text-xs">Make *</label>
                                    <Input
                                      className="form-input h-10 text-sm rounded-lg"
                                      placeholder="Honda"
                                      value={vehicle.make}
                                      onChange={(e) => {
                                        setVehicles(
                                          vehicles.map((v) =>
                                            v.id === vehicle.id ? { ...v, make: e.target.value } : v,
                                          ),
                                        )
                                      }}
                                      required={!vehicle.valid}
                                    />
                                  </div>
                                  <div>
                                    <label className="form-label text-xs">Model *</label>
                                    <Input
                                      className="form-input h-10 text-sm rounded-lg"
                                      placeholder="Accord"
                                      value={vehicle.model}
                                      onChange={(e) => {
                                        setVehicles(
                                          vehicles.map((v) =>
                                            v.id === vehicle.id ? { ...v, model: e.target.value } : v,
                                          ),
                                        )
                                      }}
                                      required={!vehicle.valid}
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="form-label text-xs">Condition *</label>
                                    <select
                                      className="form-input h-10 text-sm rounded-lg w-full"
                                      value={vehicle.condition}
                                      onChange={(e) => {
                                        setVehicles(
                                          vehicles.map((v) =>
                                            v.id === vehicle.id ? { ...v, condition: e.target.value as 'running' | 'non-running' } : v,
                                          ),
                                        )
                                      }}
                                      required
                                    >
                                      <option value="running">Running</option>
                                      <option value="non-running">Non-Running</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="form-label text-xs">Transport Type *</label>
                                    <select
                                      className="form-input h-10 text-sm rounded-lg w-full"
                                      value={vehicle.transport_type}
                                      onChange={(e) => {
                                        setVehicles(
                                          vehicles.map((v) =>
                                            v.id === vehicle.id ? { ...v, transport_type: e.target.value as 'open' | 'enclosed' } : v,
                                          ),
                                        )
                                      }}
                                      required
                                    >
                                      <option value="open">Open Transport</option>
                                      <option value="enclosed">Enclosed Transport</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>

                    <div>
                      <label className="form-label text-sm">Additional Information</label>
                      <Textarea
                        className="form-input rounded-2xl min-h-[80px] text-sm"
                        placeholder="Special requirements, enclosed transport, etc."
                        value={additionalInfo}
                        onChange={(e) => setAdditionalInfo(e.target.value)}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="btn-primary w-full text-lg py-3 shadow-lg hover:shadow-xl transition-all duration-300 font-bold rounded-lg"
                    >
                      Continue to Contact Info →
                    </Button>
                  </form>
                )}

                {currentStep === 2 && (
                  <div className="space-y-6">
                    {/* Updated route summary box styling */}
                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2">
                          <p className="font-bold text-gray-900 text-base">
                            Route: {pickupLocation} → {deliveryLocation}
                          </p>
                          <p className="text-gray-600 text-sm">
                            Vehicles: {vehicles.filter((v) => v.valid).length} vehicle
                            {vehicles.filter((v) => v.valid).length !== 1 ? "s" : ""} total
                          </p>
                          <div className="space-y-1">
                            {vehicles
                              .filter((v) => v.valid)
                              .map((vehicle, index) => (
                                <p key={vehicle.id} className="text-gray-600 text-sm">
                                  • {vehicle.year} {vehicle.make} {vehicle.model}
                                </p>
                              ))}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCurrentStep(1)}
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-100 rounded-lg text-sm font-medium px-3 py-1.5"
                        >
                          Edit Details
                        </Button>
                      </div>
                    </div>

                    {/* Updated form styling */}
                    <form onSubmit={handleFinalSubmit} className="space-y-4">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <Input
                            className="w-full h-12 px-4 text-base text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="John Smith"
                            value={step2Data.fullName}
                            onChange={(e) => setStep2Data({ ...step2Data, fullName: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <Input
                            className="w-full h-12 px-4 text-base text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            type="email"
                            placeholder="john@dealership.com"
                            value={step2Data.email}
                            onChange={(e) => setStep2Data({ ...step2Data, email: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Phone Number <span className="text-red-500">*</span>
                          </label>
                          <Input
                            className="w-full h-12 px-4 text-base text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            type="tel"
                            placeholder="(416) 555-0123"
                            value={step2Data.phone}
                            onChange={(e) => setStep2Data({ ...step2Data, phone: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">Company Name</label>
                          <Input
                            className="w-full h-12 px-4 text-base text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="Premium Auto Dealership"
                            value={step2Data.companyName}
                            onChange={(e) => setStep2Data({ ...step2Data, companyName: e.target.value })}
                          />
                        </div>
                      </div>
                      {/* Success/Error Messages */}
                      {submissionStatus === 'success' && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="text-sm font-bold text-green-800">Quote Submitted Successfully!</span>
                          </div>
                          <p className="text-green-700 text-sm mt-1">{submissionMessage}</p>
                        </div>
                      )}

                      {submissionStatus === 'error' && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <div className="flex items-center space-x-2">
                            <X className="h-5 w-5 text-red-600" />
                            <span className="text-sm font-bold text-red-800">Submission Failed</span>
                          </div>
                          <p className="text-red-700 text-sm mt-1">{submissionMessage}</p>
                        </div>
                      )}

                      {/* Updated submit button styling */}
                      <div className="pt-2">
                        <Button
                          type="submit"
                          disabled={isSubmitting || submissionStatus === 'success'}
                          className="w-full h-12 text-lg font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 border-0"
                        >
                          {isSubmitting ? (
                            <div className="flex items-center space-x-2">
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                              <span>Submitting...</span>
                            </div>
                          ) : submissionStatus === 'success' ? (
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="h-4 w-4" />
                              <span>Submitted Successfully!</span>
                            </div>
                          ) : (
                            'Submit Quote Request'
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
