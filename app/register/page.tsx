"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"

import { Truck, Loader2, AlertCircle, CheckCircle, Mail } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"

export default function RegisterInvitePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    company: ""
  })

  // Billing address state (separate from formData like in profile page)
  const [billingAddress, setBillingAddress] = useState({
    fullName: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    country: "US",
    placeDetails: null
  })
  const [billingAddressValue, setBillingAddressValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [redirected, setRedirected] = useState(false)

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !authLoading && !redirected) {
      console.log('RegisterInvitePage: User is authenticated, redirecting to dashboard')
      setRedirected(true)
      router.replace("/dashboard")
    }
  }, [isAuthenticated, authLoading, redirected, router])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (error) setError("")
  }

  // Extract address components from Google Places data
  const extractBillingAddressComponents = (placeDetails: any) => {
    if (!placeDetails || !placeDetails.address_components) {
      return {}
    }

    let city = ""
    let province = ""
    let postalCode = ""
    let country = ""

    placeDetails.address_components.forEach((component: any) => {
      const types = component.types

      // City extraction - try multiple types in order of preference
      if (types.includes("locality")) {
        city = component.long_name
      } else if (types.includes("sublocality") && !city) {
        city = component.long_name
      } else if (types.includes("sublocality_level_1") && !city) {
        city = component.long_name
      } else if (types.includes("administrative_area_level_2") && !city) {
        city = component.long_name
      } else if (types.includes("neighborhood") && !city) {
        city = component.long_name
      } else if (types.includes("political") && !city) {
        city = component.long_name
      }

      // Province/State extraction
      if (types.includes("administrative_area_level_1")) {
        province = component.short_name
      }

      // Postal code extraction
      if (types.includes("postal_code")) {
        postalCode = component.long_name
      }

      // Country extraction
      if (types.includes("country")) {
        country = component.long_name
      }
    })

    // Fallback: try to extract city from formatted address if not found in components
    if (!city && placeDetails.formatted_address) {
      const addressParts = placeDetails.formatted_address.split(',')
      if (addressParts.length >= 2) {
        // Usually city is the second part (after street address)
        city = addressParts[1].trim()
      }
    }

    // Fallback: try to extract postal code from formatted address if not found in components
    if (!postalCode && placeDetails.formatted_address) {
      const postalMatch = placeDetails.formatted_address.match(/\b\d{5}(-\d{4})?\b/)
      if (postalMatch) {
        postalCode = postalMatch[0]
      }
    }

    console.log("Extracted address components:", { city, province, postalCode, country })
    console.log("Formatted address:", placeDetails.formatted_address)
    return { city, province, postalCode, country }
  }

  // Handle Google Places address selection for billing
  const handleBillingAddressAutocomplete = (address: string, placeDetails?: any) => {
    setBillingAddressValue(address)
    
    if (placeDetails) {
      const addressComponents = extractBillingAddressComponents(placeDetails)
      
      setBillingAddress(prev => ({
        ...prev,
        address,
        city: addressComponents.city || prev.city,
        province: addressComponents.province || prev.province,
        postalCode: addressComponents.postalCode || prev.postalCode,
        country: addressComponents.country || prev.country,
        placeDetails
      }))
    } else {
      setBillingAddress(prev => ({
        ...prev,
        address
      }))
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

    // Validate billing address
    if (!billingAddress.address.trim()) {
      setError("Please enter your billing address")
      return false
    }
    
    if (!billingAddress.city.trim()) {
      setError("City information is missing from the selected address. Please try selecting a different address or enter the city manually.")
      return false
    }
    
    if (!billingAddress.postalCode.trim()) {
      setError("Postal code information is missing from the selected address. Please try selecting a different address or enter the postal code manually.")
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
      const response = await fetch('/api/auth/register-invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
            placeDetails: billingAddress.placeDetails
          }
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess(true)
      } else {
        setError(data.error || "Registration failed")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading...</h2>
            <p className="text-gray-600">Checking your authentication status</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-blue-600 p-3 rounded-xl">
                <Truck className="h-8 w-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Central Fleet</h1>
          </div>

          <Card className="card">
            <CardContent className="p-8 text-center">
              <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Registration Successful!</h2>
              <p className="text-gray-600 mb-4">
                We've sent a verification email to <strong>{formData.email}</strong>
              </p>
              <div className="bg-blue-50 p-4 rounded-lg mb-4">
                <div className="flex items-center justify-center mb-2">
                  <Mail className="h-5 w-5 text-blue-600 mr-2" />
                  <span className="text-sm font-medium text-blue-900">Check Your Email</span>
                </div>
                <p className="text-sm text-blue-700">
                  Click the verification link in your email to set your password and complete your account setup.
                </p>
              </div>
              <p className="text-xs text-gray-500 mb-6">
                Didn't receive the email? Check your spam folder or contact support.
              </p>
              
              <div className="space-y-3">
                <Link href="/login" className="block">
                  <Button className="w-full">
                    Go to Login
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => {
                    setSuccess(false)
                    setFormData({
                      firstName: "",
                      lastName: "",
                      email: "",
                      company: ""
                    })
                    setBillingAddress({
                      fullName: "",
                      address: "",
                      city: "",
                      province: "",
                      postalCode: "",
                      country: "US",
                      placeDetails: null
                    })
                    setBillingAddressValue("")
                  }}
                >
                  Register Another Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo and Branding */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-xl">
              <Truck className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Central Fleet</h1>
          <p className="text-gray-600 mt-1">Create Your Account</p>
          <p className="text-sm text-blue-600 font-medium">Join Trusted Transport</p>
        </div>

        {/* Registration Form */}
        <Card className="card">
          <CardContent className="p-8">
            <div className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="text-sm font-medium text-blue-900 mb-1">Quick Registration</h3>
              <p className="text-xs text-blue-700">
                Just provide your details below. We'll send you an email to set your password and verify your account.
              </p>
            </div>

            {error && (
              <Alert className="mb-6 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-sm font-medium text-gray-700">
                    First Name
                  </Label>
                  <Input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange("firstName", e.target.value)}
                    className="mt-1"
                    placeholder="John"
                    required
                    disabled={isLoading}
                  />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-sm font-medium text-gray-700">
                    Last Name
                  </Label>
                  <Input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange("lastName", e.target.value)}
                    className="mt-1"
                    placeholder="Smith"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="mt-1"
                  placeholder="your@email.com"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <Label htmlFor="company" className="text-sm font-medium text-gray-700">
                  Company Name
                </Label>
                <Input
                  id="company"
                  type="text"
                  value={formData.company}
                  onChange={(e) => handleInputChange("company", e.target.value)}
                  className="mt-1"
                  placeholder="Your Company LLC"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Billing Address Section */}
              <div className="space-y-4">
                <GoogleMapsAutocomplete
                  id="billing-address"
                  label="Address"
                  placeholder="Start typing your address..."
                  value={billingAddressValue}
                  onChange={handleBillingAddressAutocomplete}
                  required
                  disabled={isLoading}
                />
              </div>

              <Button type="submit" className="w-full btn-primary" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{" "}
                <Link href="/login" className="text-blue-600 hover:text-blue-700 font-medium">
                  Sign in here
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}