"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  MapPin,
  Car,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Info,
  Truck,
  Shield,
  Upload,
  X,
  Loader2,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Types
interface Vehicle {
  id: string
  vin?: string
  year?: string
  make?: string
  model?: string
  condition: "running" | "non-running" | ""
  transportType: "open" | "enclosed" | ""
  releaseForm?: File | null
}

interface StandardFormData {
  pickupAddress: string
  pickupContactName: string
  pickupContactPhone: string
  pickupInstructions: string
  deliveryAddress: string
  deliveryContactName: string
  deliveryContactPhone: string
  deliveryInstructions: string
  useRegisteredAddress: boolean
  vehicles: Vehicle[]
  specialInstructions: string
  expeditedService: boolean
  insuranceRequired: boolean
  agreeToTerms: boolean
}

// Constants
const carMakes = [
  "Acura",
  "Audi",
  "BMW",
  "Buick",
  "Cadillac",
  "Chevrolet",
  "Chrysler",
  "Dodge",
  "Ferrari",
  "Ford",
  "GMC",
  "Honda",
  "Hyundai",
  "Infiniti",
  "Jeep",
  "Kia",
  "Lexus",
  "Lincoln",
  "Mazda",
  "Mercedes-Benz",
  "Mitsubishi",
  "Nissan",
  "Porsche",
  "Ram",
  "Subaru",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
]

const years = Array.from({ length: 25 }, (_, i) => (2024 - i).toString())

const initialStandardFormData: StandardFormData = {
  pickupAddress: "",
  pickupContactName: "",
  pickupContactPhone: "",
  pickupInstructions: "",
  deliveryAddress: "",
  deliveryContactName: "",
  deliveryContactPhone: "",
  deliveryInstructions: "",
  useRegisteredAddress: false,
  vehicles: [
    {
      id: "1",
      vin: "",
      year: "",
      make: "",
      model: "",
      condition: "",
      transportType: "",
      releaseForm: null,
    },
  ],
  specialInstructions: "",
  expeditedService: false,
  insuranceRequired: false,
  agreeToTerms: false,
}

export default function QuoteRequestPage() {
  // Main state
  const [activeTab, setActiveTab] = useState<"standard" | "bulk">("standard")

  // Standard Quote state
  const [currentStep, setCurrentStep] = useState(1)
  const [standardFormData, setStandardFormData] = useState<StandardFormData>(initialStandardFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [quoteRequestId, setQuoteRequestId] = useState("")

  const steps = [
    { number: 1, title: "Route Details", icon: MapPin },
    { number: 2, title: "Vehicle Info", icon: Car },
    { number: 3, title: "Additional Info", icon: Info },
    { number: 4, title: "Review & Submit", icon: CheckCircle },
  ]

  // Standard Quote Functions
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}

    switch (step) {
      case 1:
        if (!standardFormData.pickupAddress) newErrors.pickupAddress = "Pickup address is required"
        if (!standardFormData.deliveryAddress) newErrors.deliveryAddress = "Delivery address is required"
        break

      case 2:
        standardFormData.vehicles.forEach((vehicle, index) => {
          if (!vehicle.vin) newErrors[`vehicle_${index}_vin`] = "VIN is required"
          if (!vehicle.year) newErrors[`vehicle_${index}_year`] = "Year is required"
          if (!vehicle.make) newErrors[`vehicle_${index}_make`] = "Make is required"
          if (!vehicle.model) newErrors[`vehicle_${index}_model`] = "Model is required"
          if (!vehicle.condition) newErrors[`vehicle_${index}_condition`] = "Vehicle condition is required"
          if (!vehicle.transportType) newErrors[`vehicle_${index}_transportType`] = "Transport type is required"
        })
        break

      case 4:
        if (!standardFormData.agreeToTerms) newErrors.agreeToTerms = "You must agree to the terms of service"
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    setCurrentStep(currentStep - 1)
    setErrors({})
  }

  const goToStep = (step: number) => {
    if (step < currentStep || validateStep(currentStep)) {
      setCurrentStep(step)
    }
  }

  const updateStandardFormData = (field: string, value: any) => {
    setStandardFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const updateVehicle = (index: number, field: string, value: any) => {
    const updatedVehicles = [...standardFormData.vehicles]
    updatedVehicles[index] = { ...updatedVehicles[index], [field]: value }
    setStandardFormData((prev) => ({ ...prev, vehicles: updatedVehicles }))

    const errorKey = `vehicle_${index}_${field}`
    if (errors[errorKey]) {
      setErrors((prev) => ({ ...prev, [errorKey]: "" }))
    }
  }

  const addVehicle = () => {
    const newVehicle: Vehicle = {
      id: Date.now().toString(),
      vin: "",
      year: "",
      make: "",
      model: "",
      condition: "",
      transportType: "",
      releaseForm: null,
    }
    setStandardFormData((prev) => ({ ...prev, vehicles: [...prev.vehicles, newVehicle] }))
  }

  const removeVehicle = (index: number) => {
    if (standardFormData.vehicles.length > 1) {
      const updatedVehicles = standardFormData.vehicles.filter((_, i) => i !== index)
      setStandardFormData((prev) => ({ ...prev, vehicles: updatedVehicles }))
    }
  }

  const handleVinLookup = async (index: number) => {
    const vehicle = standardFormData.vehicles[index]
    if (!vehicle.vin || vehicle.vin.length !== 17) return

    // Simulate VIN lookup API call
    const mockData = {
      year: "2023",
      make: "Honda",
      model: "Civic",
    }

    updateVehicle(index, "year", mockData.year)
    updateVehicle(index, "make", mockData.make)
    updateVehicle(index, "model", mockData.model)
  }

  const handleUseRegisteredAddress = (checked: boolean) => {
    updateStandardFormData("useRegisteredAddress", checked)

    if (checked) {
      updateStandardFormData("deliveryAddress", "456 Oak Street, Toronto, ON M5V 2T6")
      updateStandardFormData("deliveryContactName", "John Smith")
      updateStandardFormData("deliveryContactPhone", "(416) 555-0123")
    } else {
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
    }
  }

  const handleStandardSubmit = async () => {
    if (!validateStep(4)) return

    setIsSubmitting(true)

    setTimeout(() => {
      const newQuoteId = `QR-2025-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`
      setQuoteRequestId(newQuoteId)
      setIsSubmitting(false)
      setIsSubmitted(true)

      setTimeout(() => {
        window.location.href = "/orders"
      }, 3000)
    }, 2000)
  }

  // Success state for standard quote
  if (isSubmitted && activeTab === "standard") {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="w-full">
          <div className="flex items-center justify-center min-h-[400px]">
            <Card className="w-full max-w-md">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Quote Request Submitted!</h2>
                <p className="text-gray-600 mb-4">
                  Your quote request has been successfully submitted with ID: <strong>{quoteRequestId}</strong>
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  We'll send quotes to your email within 2 hours. You'll be redirected to your orders page shortly.
                </p>
                <Button
                  onClick={() => (window.location.href = "/orders")}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  View My Orders
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Request Transport Quotes</h1>
          <p className="text-gray-600 mt-1">Choose your preferred method to request vehicle transport quotes</p>
        </div>

        {/* Tab Selector */}
        <Card>
          <CardContent className="p-6">
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab("standard")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "standard" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <Car className="h-4 w-4" />
                  <span>Standard Quote</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab("bulk")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "bulk" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <Upload className="h-4 w-4" />
                  <span>Bulk Upload</span>
                </div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Standard Quote Tab */}
        {activeTab === "standard" && (
          <>
            {/* Progress Indicator */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  {steps.map((step, index) => {
                    const Icon = step.icon
                    const isActive = currentStep === step.number
                    const isCompleted = currentStep > step.number
                    const isClickable = currentStep > step.number

                    return (
                      <div key={step.number} className="flex items-center flex-1">
                        <div
                          className={`flex items-center cursor-pointer ${isClickable ? "hover:opacity-80" : ""}`}
                          onClick={() => isClickable && goToStep(step.number)}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                              isCompleted
                                ? "bg-green-600 border-green-600 text-white"
                                : isActive
                                  ? "bg-blue-600 border-blue-600 text-white"
                                  : "bg-white border-gray-300 text-gray-400"
                            }`}
                          >
                            {isCompleted ? <CheckCircle className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                          </div>
                          <div className="ml-3">
                            <p
                              className={`text-sm font-medium ${
                                isActive ? "text-blue-600" : isCompleted ? "text-green-600" : "text-gray-400"
                              }`}
                            >
                              Step {step.number}
                            </p>
                            <p
                              className={`text-xs ${
                                isActive ? "text-blue-600" : isCompleted ? "text-green-600" : "text-gray-400"
                              }`}
                            >
                              {step.title}
                            </p>
                          </div>
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`flex-1 h-0.5 mx-4 ${currentStep > step.number ? "bg-green-600" : "bg-gray-300"}`}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Step Content */}
            <Card>
              <CardContent className="p-6">
                {/* Step 1 - Route Information */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900">Route & Contact Details</h2>
                      <p className="text-gray-600 mt-1">Tell us your pickup and delivery locations</p>
                    </div>

                    {/* Pickup Information */}
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                        <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-2">
                          <span className="text-green-600 text-sm font-semibold">P</span>
                        </div>
                        Pickup Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <Label htmlFor="pickupAddress" className="text-sm font-medium text-gray-700">
                            Pickup Address *
                          </Label>
                          <Input
                            id="pickupAddress"
                            placeholder="e.g., 123 Main St, Toronto, ON M5V 3A8"
                            value={standardFormData.pickupAddress}
                            onChange={(e) => updateStandardFormData("pickupAddress", e.target.value)}
                            className={`mt-1 ${errors.pickupAddress ? "border-red-500" : ""}`}
                          />
                          {errors.pickupAddress && <p className="text-red-500 text-xs mt-1">{errors.pickupAddress}</p>}
                        </div>

                        <div>
                          <Label htmlFor="pickupContactName" className="text-sm font-medium text-gray-700">
                            Contact Person
                          </Label>
                          <Input
                            id="pickupContactName"
                            placeholder="Contact name"
                            value={standardFormData.pickupContactName}
                            onChange={(e) => updateStandardFormData("pickupContactName", e.target.value)}
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label htmlFor="pickupContactPhone" className="text-sm font-medium text-gray-700">
                            Contact Phone
                          </Label>
                          <Input
                            id="pickupContactPhone"
                            placeholder="(xxx) xxx-xxxx"
                            value={standardFormData.pickupContactPhone}
                            onChange={(e) => updateStandardFormData("pickupContactPhone", e.target.value)}
                            className="mt-1"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <Label htmlFor="pickupInstructions" className="text-sm font-medium text-gray-700">
                            Pickup Instructions (Optional)
                          </Label>
                          <Textarea
                            id="pickupInstructions"
                            placeholder="Any special instructions for pickup..."
                            value={standardFormData.pickupInstructions}
                            onChange={(e) => updateStandardFormData("pickupInstructions", e.target.value)}
                            className="mt-1"
                            rows={2}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Delivery Information */}
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                        <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                          <span className="text-blue-600 text-sm font-semibold">D</span>
                        </div>
                        Delivery Information
                      </h3>

                      <div className="mb-4">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="useRegisteredAddress"
                            checked={standardFormData.useRegisteredAddress}
                            onCheckedChange={handleUseRegisteredAddress}
                          />
                          <Label htmlFor="useRegisteredAddress" className="text-sm text-gray-700">
                            Use my registered address
                          </Label>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Auto-fill delivery details from your account profile
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <Label htmlFor="deliveryAddress" className="text-sm font-medium text-gray-700">
                            Delivery Address *
                          </Label>
                          <Input
                            id="deliveryAddress"
                            placeholder="e.g., 456 Oak Ave, Vancouver, BC V6B 1A1"
                            value={standardFormData.deliveryAddress}
                            onChange={(e) => updateStandardFormData("deliveryAddress", e.target.value)}
                            className={`mt-1 ${errors.deliveryAddress ? "border-red-500" : ""}`}
                            disabled={standardFormData.useRegisteredAddress}
                          />
                          {errors.deliveryAddress && (
                            <p className="text-red-500 text-xs mt-1">{errors.deliveryAddress}</p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="deliveryContactName" className="text-sm font-medium text-gray-700">
                            Contact Person
                          </Label>
                          <Input
                            id="deliveryContactName"
                            placeholder="Contact name"
                            value={standardFormData.deliveryContactName}
                            onChange={(e) => updateStandardFormData("deliveryContactName", e.target.value)}
                            className="mt-1"
                            disabled={standardFormData.useRegisteredAddress}
                          />
                        </div>

                        <div>
                          <Label htmlFor="deliveryContactPhone" className="text-sm font-medium text-gray-700">
                            Contact Phone
                          </Label>
                          <Input
                            id="deliveryContactPhone"
                            placeholder="(xxx) xxx-xxxx"
                            value={standardFormData.deliveryContactPhone}
                            onChange={(e) => updateStandardFormData("deliveryContactPhone", e.target.value)}
                            className="mt-1"
                            disabled={standardFormData.useRegisteredAddress}
                          />
                        </div>

                        <div className="md:col-span-2">
                          <Label htmlFor="deliveryInstructions" className="text-sm font-medium text-gray-700">
                            Delivery Instructions (Optional)
                          </Label>
                          <Textarea
                            id="deliveryInstructions"
                            placeholder="Any special instructions for delivery..."
                            value={standardFormData.deliveryInstructions}
                            onChange={(e) => updateStandardFormData("deliveryInstructions", e.target.value)}
                            className="mt-1"
                            rows={2}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2 - Vehicle Details */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900">Vehicle Information</h2>
                      <p className="text-gray-600 mt-1">Provide details for accurate quotes</p>
                    </div>

                    {standardFormData.vehicles.map((vehicle, index) => (
                      <Card key={vehicle.id} className="border border-gray-200">
                        <CardHeader className="flex flex-row items-center justify-between">
                          <CardTitle className="text-lg">Vehicle {index + 1}</CardTitle>
                          {standardFormData.vehicles.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => removeVehicle(index)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label className="text-sm font-medium text-gray-700">VIN Number *</Label>
                            <div className="flex gap-2 mt-1">
                              <Input
                                placeholder="17-character VIN"
                                value={vehicle.vin}
                                onChange={(e) => updateVehicle(index, "vin", e.target.value)}
                                className={`flex-1 ${errors[`vehicle_${index}_vin`] ? "border-red-500" : ""}`}
                                maxLength={17}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleVinLookup(index)}
                                disabled={!vehicle.vin || vehicle.vin.length !== 17}
                                className="px-4"
                              >
                                Lookup
                              </Button>
                            </div>
                            {errors[`vehicle_${index}_vin`] && (
                              <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_vin`]}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1 flex items-center">
                              <Info className="h-3 w-3 mr-1" />
                              Enter VIN and click Lookup to auto-fill vehicle details
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label className="text-sm font-medium text-gray-700">Year *</Label>
                              <Select
                                value={vehicle.year}
                                onValueChange={(value) => updateVehicle(index, "year", value)}
                              >
                                <SelectTrigger
                                  className={`mt-1 ${errors[`vehicle_${index}_year`] ? "border-red-500" : ""}`}
                                >
                                  <SelectValue placeholder="Select year" />
                                </SelectTrigger>
                                <SelectContent>
                                  {years.map((year) => (
                                    <SelectItem key={year} value={year}>
                                      {year}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {errors[`vehicle_${index}_year`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_year`]}</p>
                              )}
                            </div>

                            <div>
                              <Label className="text-sm font-medium text-gray-700">Make *</Label>
                              <Select
                                value={vehicle.make}
                                onValueChange={(value) => updateVehicle(index, "make", value)}
                              >
                                <SelectTrigger
                                  className={`mt-1 ${errors[`vehicle_${index}_make`] ? "border-red-500" : ""}`}
                                >
                                  <SelectValue placeholder="Select make" />
                                </SelectTrigger>
                                <SelectContent>
                                  {carMakes.map((make) => (
                                    <SelectItem key={make} value={make}>
                                      {make}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {errors[`vehicle_${index}_make`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_make`]}</p>
                              )}
                            </div>

                            <div>
                              <Label className="text-sm font-medium text-gray-700">Model *</Label>
                              <Input
                                placeholder="e.g., Civic, Camry, X5"
                                value={vehicle.model}
                                onChange={(e) => updateVehicle(index, "model", e.target.value)}
                                className={`mt-1 ${errors[`vehicle_${index}_model`] ? "border-red-500" : ""}`}
                              />
                              {errors[`vehicle_${index}_model`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_model`]}</p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                                Vehicle Condition *
                              </Label>
                              <RadioGroup
                                value={vehicle.condition}
                                onValueChange={(value) => updateVehicle(index, "condition", value)}
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="running" id={`running-${index}`} />
                                  <Label htmlFor={`running-${index}`}>Running</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="non-running" id={`non-running-${index}`} />
                                  <Label htmlFor={`non-running-${index}`}>Non-Running</Label>
                                </div>
                              </RadioGroup>
                              {errors[`vehicle_${index}_condition`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_condition`]}</p>
                              )}
                            </div>

                            <div>
                              <Label className="text-sm font-medium text-gray-700 mb-3 block">Transport Type *</Label>
                              <RadioGroup
                                value={vehicle.transportType}
                                onValueChange={(value) => updateVehicle(index, "transportType", value)}
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="open" id={`open-${index}`} />
                                  <Label htmlFor={`open-${index}`}>
                                    <div className="flex items-center">
                                      <Truck className="h-4 w-4 mr-2" />
                                      Open Transport
                                    </div>
                                  </Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="enclosed" id={`enclosed-${index}`} />
                                  <Label htmlFor={`enclosed-${index}`}>
                                    <div className="flex items-center">
                                      <Shield className="h-4 w-4 mr-2" />
                                      Enclosed Transport
                                    </div>
                                  </Label>
                                </div>
                              </RadioGroup>
                              <p className="text-xs text-gray-500 mt-1">
                                Open is more affordable, Enclosed for luxury/classic cars
                              </p>
                              {errors[`vehicle_${index}_transportType`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_transportType`]}</p>
                              )}
                            </div>
                          </div>

                          <div>
                            <Label className="text-sm font-medium text-gray-700 mb-2 block">
                              Release Form (Optional)
                            </Label>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                              <input
                                type="file"
                                id={`releaseForm-${index}`}
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0]
                                  if (file) {
                                    updateVehicle(index, "releaseForm", file)
                                  }
                                }}
                              />
                              <label
                                htmlFor={`releaseForm-${index}`}
                                className="cursor-pointer flex flex-col items-center space-y-2"
                              >
                                <Upload className="h-8 w-8 text-gray-400" />
                                <span className="text-sm text-gray-600">
                                  {vehicle.releaseForm ? vehicle.releaseForm.name : "Click to upload release form"}
                                </span>
                                <span className="text-xs text-gray-500">PDF, JPG, PNG up to 10MB</span>
                              </label>
                            </div>
                            {vehicle.releaseForm && (
                              <div className="mt-2 flex items-center justify-between bg-gray-50 p-2 rounded">
                                <span className="text-sm text-gray-700">{vehicle.releaseForm.name}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => updateVehicle(index, "releaseForm", null)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    <Button variant="outline" onClick={addVehicle} className="w-full bg-transparent">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Another Vehicle
                    </Button>
                  </div>
                )}

                {/* Step 3 - Additional Information */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900">Additional Information</h2>
                      <p className="text-gray-600 mt-1">Help us provide the best service for your needs</p>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <Label htmlFor="specialInstructions" className="text-sm font-medium text-gray-700">
                          Special Instructions (Optional)
                        </Label>
                        <Textarea
                          id="specialInstructions"
                          placeholder="Any special handling requirements, delivery preferences, or other important details..."
                          value={standardFormData.specialInstructions}
                          onChange={(e) => updateStandardFormData("specialInstructions", e.target.value)}
                          className="mt-1"
                          rows={4}
                        />
                      </div>

                      <div className="space-y-4">
                        <h3 className="text-lg font-medium text-gray-900">Service Options</h3>

                        <div className="flex items-start space-x-3">
                          <Checkbox
                            id="expeditedService"
                            checked={standardFormData.expeditedService}
                            onCheckedChange={(checked) => updateStandardFormData("expeditedService", checked)}
                          />
                          <div>
                            <Label htmlFor="expeditedService" className="text-sm font-medium text-gray-700">
                              Expedited Service
                            </Label>
                            <p className="text-xs text-gray-500 mt-1">
                              Priority handling for faster pickup and delivery (additional cost applies)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3">
                          <Checkbox
                            id="insuranceRequired"
                            checked={standardFormData.insuranceRequired}
                            onCheckedChange={(checked) => updateStandardFormData("insuranceRequired", checked)}
                          />
                          <div>
                            <Label htmlFor="insuranceRequired" className="text-sm font-medium text-gray-700">
                              Additional Insurance Coverage
                            </Label>
                            <p className="text-xs text-gray-500 mt-1">
                              Enhanced insurance coverage beyond standard protection (recommended for high-value
                              vehicles)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="text-sm font-medium text-blue-900">Quote Processing</h4>
                            <p className="text-sm text-blue-700 mt-1">
                              We'll review your request and send competitive quotes from our network of verified
                              carriers within 2-4 hours. You'll receive quotes via email and can review them in your
                              dashboard.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4 - Review & Submit */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900">Review Your Quote Request</h2>
                      <p className="text-gray-600 mt-1">Please verify all information before submitting</p>
                    </div>

                    <div className="space-y-6">
                      {/* Route Summary */}
                      <Card className="border border-gray-200">
                        <CardHeader className="flex flex-row items-center justify-between">
                          <CardTitle className="text-lg">Route Information</CardTitle>
                          <Button variant="ghost" size="sm" onClick={() => goToStep(1)}>
                            Edit
                          </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-4 w-4 mr-2" />
                            {standardFormData.pickupAddress} → {standardFormData.deliveryAddress}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="font-medium text-gray-900">Pickup Contact:</p>
                              <p className="text-gray-600">{standardFormData.pickupContactName || "Not specified"}</p>
                              <p className="text-gray-600">{standardFormData.pickupContactPhone || "Not specified"}</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">Delivery Contact:</p>
                              <p className="text-gray-600">{standardFormData.deliveryContactName || "Not specified"}</p>
                              <p className="text-gray-600">
                                {standardFormData.deliveryContactPhone || "Not specified"}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Vehicle Summary */}
                      <Card className="border border-gray-200">
                        <CardHeader className="flex flex-row items-center justify-between">
                          <CardTitle className="text-lg">Vehicle Information</CardTitle>
                          <Button variant="ghost" size="sm" onClick={() => goToStep(2)}>
                            Edit
                          </Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {standardFormData.vehicles.map((vehicle, index) => (
                            <div key={vehicle.id} className="border-l-4 border-blue-500 pl-4">
                              <p className="font-medium text-gray-900">
                                Vehicle {index + 1}: {vehicle.year} {vehicle.make} {vehicle.model}
                              </p>
                              <p className="text-sm text-gray-600">
                                VIN: {vehicle.vin} • Condition: {vehicle.condition} • Transport: {vehicle.transportType}
                              </p>
                            </div>
                          ))}
                        </CardContent>
                      </Card>

                      {/* Additional Information */}
                      {(standardFormData.specialInstructions ||
                        standardFormData.expeditedService ||
                        standardFormData.insuranceRequired) && (
                        <Card className="border border-gray-200">
                          <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-lg">Additional Information</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => goToStep(3)}>
                              Edit
                            </Button>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {standardFormData.specialInstructions && (
                              <div>
                                <p className="font-medium text-gray-900">Special Instructions:</p>
                                <p className="text-sm text-gray-600">{standardFormData.specialInstructions}</p>
                              </div>
                            )}
                            {standardFormData.expeditedService && (
                              <div className="flex items-center text-sm text-gray-600">
                                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                                Expedited Service Requested
                              </div>
                            )}
                            {standardFormData.insuranceRequired && (
                              <div className="flex items-center text-sm text-gray-600">
                                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                                Additional Insurance Coverage Requested
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}
                    </div>

                    {/* Terms & Conditions */}
                    <div className="border-t pt-6">
                      <div className="flex items-start space-x-2">
                        <Checkbox
                          id="agreeToTerms"
                          checked={standardFormData.agreeToTerms}
                          onCheckedChange={(checked) => updateStandardFormData("agreeToTerms", checked)}
                        />
                        <div>
                          <Label htmlFor="agreeToTerms" className="text-sm text-gray-700">
                            I agree to Central Fleet's Terms of Service and Privacy Policy
                          </Label>
                          <p className="text-xs text-gray-500 mt-1">
                            By submitting, you'll receive quotes within 2-4 hours and agree to our service terms
                          </p>
                        </div>
                      </div>
                      {errors.agreeToTerms && <p className="text-red-500 text-xs mt-1">{errors.agreeToTerms}</p>}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center bg-transparent"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              {currentStep < 4 ? (
                <Button onClick={nextStep} className="bg-blue-600 hover:bg-blue-700 text-white flex items-center">
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleStandardSubmit}
                  disabled={isSubmitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center min-w-[200px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Quote Request"
                  )}
                </Button>
              )}
            </div>
          </>
        )}

        {/* Bulk Upload Tab */}
        {activeTab === "bulk" && (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-8 text-center">
                <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Upload className="h-8 w-8 text-blue-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Bulk Quote Upload</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Upload multiple release forms and let our AI extract vehicle details, pickup locations, and contact
                  information to generate optimized transport quotes.
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
