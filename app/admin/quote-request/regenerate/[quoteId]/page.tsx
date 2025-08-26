"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import AdminLayout from "@/components/layout/admin-layout"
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
  FileText,
  Download,
  Edit,
  Loader2,
  ImageIcon,
  Clock,
  DollarSign,
  Calendar,
  RefreshCw,
  User,
  Users,
  Search,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createQuote } from "@/lib/api/quotes"
import { getQuote, transformQuoteForUI } from "@/lib/api/quotes"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import GoogleMapsAutocompleteWithSaved from "@/components/ui/google-maps-autocomplete-with-saved"
import UserSearchDropdown from "@/components/ui/user-search-dropdown"
import { useToast } from "@/hooks/use-toast"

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
  "Ram",
  "Subaru",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
]

const years = Array.from({ length: 26 }, (_, i) => (2025 - i).toString())

// Types
interface User {
  id: number
  email: string
  name: string
  phone: string
  company_name: string
  role: string
  quotes_count: number
  orders_count: number
}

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
  selectedUser: User | null
  
  pickupAddress: string
  pickupContactName: string
  pickupContactPhone: string
  pickupContactEmail: string
  pickupInstructions: string
  pickupDate: string
  
  useRegisteredAddress: boolean
  deliveryAddress: string
  deliveryContactName: string
  deliveryContactPhone: string
  deliveryContactEmail: string
  deliveryInstructions: string
  deliveryDate: string
  
  vehicles: Vehicle[]
  specialInstructions: string
  
  expeditedService: boolean
  insuranceRequired: boolean
  agreeToTerms: boolean
}

const initialStandardFormData: StandardFormData = {
  selectedUser: null,
  pickupAddress: "",
  pickupContactName: "",
  pickupContactPhone: "",
  pickupContactEmail: "",
  pickupInstructions: "",
  pickupDate: "",
  
  useRegisteredAddress: true,
  deliveryAddress: "",
  deliveryContactName: "",
  deliveryContactPhone: "",
  deliveryContactEmail: "",
  deliveryInstructions: "",
  deliveryDate: "",
  
  vehicles: [
    {
      id: "1",
      vin: "",
      year: "",
      make: "",
      model: "",
      condition: "",
      transportType: "",
    },
  ],
  specialInstructions: "",
  
  expeditedService: false,
  insuranceRequired: false,
  agreeToTerms: true,
}

export default function AdminRegenerateQuotePage() {
  const router = useRouter()
  const params = useParams()
  const quoteId = params.quoteId as string
  const { user, isLoading: isAuthLoading } = useAuth()
  const { toast } = useToast()
  
  // Main state
  const [currentStep, setCurrentStep] = useState(1)
  const [standardFormData, setStandardFormData] = useState<StandardFormData>(initialStandardFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [newQuoteRequestId, setNewQuoteRequestId] = useState("")
  const [isLoadingQuote, setIsLoadingQuote] = useState(true)
  const [originalQuote, setOriginalQuote] = useState<any>(null)
  
  // VIN Lookup state
  const [vinLookupLoading, setVinLookupLoading] = useState<Record<string, boolean>>({})

  const steps = [
    { number: 1, title: "Customer Info", icon: User },
    { number: 2, title: "Route Details", icon: MapPin },
    { number: 3, title: "Vehicle Info", icon: Car },
    { number: 4, title: "Additional Info", icon: Info },
    { number: 5, title: "Review & Submit", icon: CheckCircle },
  ]

  // Validation functions
  const validatePhoneNumber = (phone: string): boolean => {
    const cleanPhone = phone.replace(/\D/g, '')
    return cleanPhone.length >= 10 && cleanPhone.length <= 15
  }

  const validateRequired = (value: string | undefined): boolean => {
    return value ? value.trim().length > 0 : false
  }

  const validateMinLength = (value: string | undefined, minLength: number): boolean => {
    return value ? value.trim().length >= minLength : false
  }

  // Validation step function
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}

    switch (step) {
      case 2: // Route Details validation
        // Pickup validation
        if (!validateRequired(standardFormData.pickupAddress)) {
          newErrors.pickupAddress = "Pickup address is required"
        } else if (!validateMinLength(standardFormData.pickupAddress, 10)) {
          newErrors.pickupAddress = "Pickup address must be at least 10 characters"
        }
        
        if (!validateRequired(standardFormData.pickupContactName)) {
          newErrors.pickupContactName = "Pickup contact name is required"
        } else if (!validateMinLength(standardFormData.pickupContactName, 2)) {
          newErrors.pickupContactName = "Pickup contact name must be at least 2 characters"
        }
        
        if (!validateRequired(standardFormData.pickupContactPhone)) {
          newErrors.pickupContactPhone = "Pickup contact phone is required"
        } else if (!validatePhoneNumber(standardFormData.pickupContactPhone)) {
          newErrors.pickupContactPhone = "Please enter a valid phone number (10-15 digits)"
        }

        // Delivery validation - always validate delivery information
        if (!validateRequired(standardFormData.deliveryAddress)) {
          newErrors.deliveryAddress = "Delivery address is required"
        } else if (!validateMinLength(standardFormData.deliveryAddress, 10)) {
          newErrors.deliveryAddress = "Delivery address must be at least 10 characters"
        }
        
        if (!validateRequired(standardFormData.deliveryContactName)) {
          newErrors.deliveryContactName = "Delivery contact name is required"
        } else if (!validateMinLength(standardFormData.deliveryContactName, 2)) {
          newErrors.deliveryContactName = "Delivery contact name must be at least 2 characters"
        }
        
        if (!validateRequired(standardFormData.deliveryContactPhone)) {
          newErrors.deliveryContactPhone = "Delivery contact phone is required"
        } else if (!validatePhoneNumber(standardFormData.deliveryContactPhone)) {
          newErrors.deliveryContactPhone = "Please enter a valid phone number (10-15 digits)"
        }

        // Optional: Validate pickup instructions length if provided
        if (standardFormData.pickupInstructions && standardFormData.pickupInstructions.trim().length > 500) {
          newErrors.pickupInstructions = "Pickup instructions must be less than 500 characters"
        }

        // Optional: Validate delivery instructions length if provided
        if (standardFormData.deliveryInstructions && standardFormData.deliveryInstructions.trim().length > 500) {
          newErrors.deliveryInstructions = "Delivery instructions must be less than 500 characters"
        }
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Load original quote data
  useEffect(() => {
    const loadOriginalQuote = async () => {
      if (!quoteId) return
      
      setIsLoadingQuote(true)
      try {
        const backendQuote = await getQuote(quoteId)
        if (backendQuote) {
          const transformedQuote = transformQuoteForUI(backendQuote)
          setOriginalQuote(transformedQuote)
          
          // Pre-fill form data
          const preFilledData: StandardFormData = {
            ...initialStandardFormData,
            selectedUser: {
              id: backendQuote.user_id,
              email: backendQuote.customer?.email || "",
              name: backendQuote.customer ? 
                `${backendQuote.customer.first_name || ""} ${backendQuote.customer.last_name || ""}`.trim() || backendQuote.customer.email :
                "",
              phone: "",
              company_name: backendQuote.customer?.company || "",
              role: "CUSTOMER",
              quotes_count: 0,
              orders_count: 0,
            },
            pickupAddress: transformedQuote.route.pickup.address || "",
            pickupContactName: transformedQuote.route.pickup.contact || "",
            pickupContactPhone: transformedQuote.route.pickup.phone || "",
            pickupContactEmail: "",
            pickupInstructions: transformedQuote.route.pickup.notes || "",
            pickupDate: transformedQuote.route.pickup.date || "",
            
            useRegisteredAddress: false,
            deliveryAddress: transformedQuote.route.delivery.address || "",
            deliveryContactName: transformedQuote.route.delivery.contact || "",
            deliveryContactPhone: transformedQuote.route.delivery.phone || "",
            deliveryContactEmail: "",
            deliveryInstructions: transformedQuote.route.delivery.notes || "",
            deliveryDate: transformedQuote.route.delivery.date || "",
            
            vehicles: transformedQuote.vehicles.map((v: any, index: number) => ({
              id: (index + 1).toString(),
              vin: v.vin || "",
              year: v.year || "",
              make: v.make || "",
              model: v.model || "",
              condition: v.condition || "",
              transportType: v.transportType || "",
            })),
            specialInstructions: transformedQuote.specialInstructions || "",
            
            expeditedService: false,
            insuranceRequired: false,
            agreeToTerms: true,
          }
          
          setStandardFormData(preFilledData)
        }
      } catch (error) {
        console.error('Failed to load original quote:', error)
        toast({
          title: "Error",
          description: "Failed to load original quote data",
          variant: "destructive",
        })
      } finally {
        setIsLoadingQuote(false)
      }
    }

    loadOriginalQuote()
  }, [quoteId, toast])

  const handleVinLookup = async (index: number) => {
    const vehicle = standardFormData.vehicles[index]
    if (!vehicle.vin || vehicle.vin.length !== 17) return

    const vehicleId = vehicle.id
    setVinLookupLoading(prev => ({ ...prev, [vehicleId]: true }))

    try {
      const response = await fetch('/api/vin-lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vin: vehicle.vin }),
      })

      if (response.ok) {
        const data = await response.json()
        
        // Update the vehicle with the fetched data
        const updatedVehicles = [...standardFormData.vehicles]
        updatedVehicles[index] = {
          ...updatedVehicles[index],
          year: data.year || updatedVehicles[index].year,
          make: data.make || updatedVehicles[index].make,
          model: data.model || updatedVehicles[index].model,
        }
        
        setStandardFormData({
          ...standardFormData,
          vehicles: updatedVehicles,
        })

        // Show warning if make doesn't match our list
        const matchingMake = carMakes.find(make => 
          make.toLowerCase() === (data.make || '').toLowerCase()
        )
        
        if (data.make && !matchingMake) {
          toast({
            title: "Make Not Found",
            description: `"${data.make}" was not found in our make list. Please select the closest match.`,
            variant: "default",
          })
        }

        toast({
          title: "VIN Lookup Successful",
          description: "Vehicle information has been updated.",
        })
      } else {
        toast({
          title: "VIN Lookup Failed",
          description: "Unable to fetch vehicle information for this VIN.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('VIN lookup error:', error)
      toast({
        title: "VIN Lookup Error",
        description: "An error occurred while looking up the VIN.",
        variant: "destructive",
      })
    } finally {
      setVinLookupLoading(prev => ({ ...prev, [vehicleId]: false }))
    }
  }

  if (isLoadingQuote) {
    return (
      <AdminLayout currentPage="quotes">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading original quote data...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (isSubmitted) {
    return (
      <AdminLayout currentPage="quotes">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center max-w-md">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Quote Regenerated!</h2>
            <p className="text-gray-600 mb-4">
              Your quote has been successfully regenerated with the new ID: <strong>{newQuoteRequestId}</strong>
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Redirecting to the new quote details page...
            </p>
            <Button onClick={() => router.push(`/admin/quotes/${newQuoteRequestId}`)}>
              View New Quote
            </Button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout currentPage="quotes">
      <div className="max-w-6xl mx-auto space-y-4 md:space-y-8">
        {/* Header */}
        <div className="text-center px-4">
          <div className="flex items-center justify-between gap-4 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/admin/quotes/${quoteId}`)}
              className="bg-transparent"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Original Quote
            </Button>
            <Badge variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Admin Regenerating
            </Badge>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Admin: Regenerate Quote</h1>
          <p className="text-sm md:text-base text-gray-600 mt-2">
            Creating a new quote based on: <strong>{quoteId}</strong>
          </p>
        </div>

        {/* Progress Indicator */}
        <Card className="card">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between overflow-x-auto">
              {steps.map((step, index) => {
                const Icon = step.icon
                const isActive = currentStep === step.number
                const isCompleted = currentStep > step.number
                const isClickable = currentStep > step.number

                return (
                  <div key={step.number} className="flex items-center flex-1 min-w-0">
                    <div
                      className={`flex items-center cursor-pointer ${isClickable ? "hover:opacity-80" : ""}`}
                      onClick={() => isClickable && setCurrentStep(step.number)}
                    >
                      <div
                        className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center border-2 ${
                          isCompleted
                            ? "bg-green-600 border-green-600 text-white"
                            : isActive
                              ? "bg-blue-600 border-blue-600 text-white"
                              : "bg-white border-gray-300 text-gray-400"
                        }`}
                      >
                        {isCompleted ? <CheckCircle className="h-4 w-4 md:h-5 md:w-5" /> : <Icon className="h-4 w-4 md:h-5 md:w-5" />}
                      </div>
                      <div className="ml-2 md:ml-3 hidden sm:block">
                        <p
                          className={`text-xs md:text-sm font-medium ${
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
                        className={`flex-1 h-0.5 mx-2 md:mx-4 ${currentStep > step.number ? "bg-green-600" : "bg-gray-300"}`}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Form Content */}
        <Card className="card">
          <CardContent className="p-4 md:p-8">
            <div className="text-center mb-6 md:mb-8">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900">Admin Quote Regeneration Form</h2>
              <p className="text-sm md:text-base text-gray-600 mt-2">
                This form has been pre-filled with data from quote {quoteId}. You can modify any fields as needed.
              </p>
            </div>
            
            {/* Step 1: Customer Selection */}
            {currentStep === 1 && (
              <div className="space-y-4 md:space-y-6">
                <div className="text-center mb-6 md:mb-8">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">Customer Information</h2>
                  <p className="text-sm md:text-base text-gray-600 mt-2">Customer from the original quote will be used for this regenerated quote</p>
                </div>

                <div className="max-w-2xl mx-auto">
                  <div>
                    <Label htmlFor="customer" className="text-xs md:text-sm font-medium text-gray-700">Customer (From Original Quote)</Label>
                    <div className="mt-1 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-xs md:text-sm text-gray-500 mb-2">
                        Customer cannot be changed when regenerating a quote
                      </p>
                      {standardFormData.selectedUser ? (
                        <div className="text-xs md:text-sm text-gray-700">
                          <p><strong>{standardFormData.selectedUser.name}</strong></p>
                          <p>{standardFormData.selectedUser.email}</p>
                          {standardFormData.selectedUser.company_name && (
                            <p>{standardFormData.selectedUser.company_name}</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs md:text-sm text-gray-500">Loading customer information...</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 2: Route Details */}
            {currentStep === 2 && (
              <div className="space-y-4 md:space-y-6">
                <div className="text-center mb-6 md:mb-8">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">Route & Contact Details</h2>
                  <p className="text-sm md:text-base text-gray-600 mt-2">Update pickup and delivery locations</p>
                </div>

                {/* Pickup Information */}
                <div className="border border-gray-200 rounded-lg p-4 md:p-6">
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-3 md:mb-4 flex items-center">
                    <div className="w-5 h-5 md:w-6 md:h-6 bg-green-100 rounded-full flex items-center justify-center mr-2">
                      <span className="text-green-600 text-xs md:text-sm font-bold">P</span>
                    </div>
                    Pickup Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="pickupAddress" className="text-xs md:text-sm font-medium text-gray-700">
                        Pickup Address *
                      </Label>
                      <Input
                        id="pickupAddress"
                        value={standardFormData.pickupAddress}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            pickupAddress: e.target.value,
                          })
                        }
                        placeholder="e.g., 123 Main St, Toronto, ON M5V 3A8"
                        className={`mt-1 text-sm ${errors.pickupAddress ? "border-red-500" : ""}`}
                      />
                      {errors.pickupAddress && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupAddress}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="pickupContactName" className="text-xs md:text-sm font-medium text-gray-700">
                        Contact Person *
                      </Label>
                      <Input
                        id="pickupContactName"
                        placeholder="Contact name"
                        value={standardFormData.pickupContactName}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            pickupContactName: e.target.value,
                          })
                        }
                        className={`mt-1 text-sm ${errors.pickupContactName ? "border-red-500" : ""}`}
                        maxLength={50}
                      />
                      {errors.pickupContactName && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupContactName}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="pickupContactPhone" className="text-xs md:text-sm font-medium text-gray-700">
                        Contact Phone *
                      </Label>
                      <Input
                        id="pickupContactPhone"
                        placeholder="(xxx) xxx-xxxx"
                        value={standardFormData.pickupContactPhone}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            pickupContactPhone: e.target.value,
                          })
                        }
                        className={`mt-1 text-sm ${errors.pickupContactPhone ? "border-red-500" : ""}`}
                        maxLength={20}
                      />
                      {errors.pickupContactPhone && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupContactPhone}</p>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="pickupInstructions" className="text-xs md:text-sm font-medium text-gray-700">
                        Pickup Instructions (Optional)
                      </Label>
                      <Textarea
                        id="pickupInstructions"
                        placeholder="Any special instructions for pickup..."
                        value={standardFormData.pickupInstructions}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            pickupInstructions: e.target.value,
                          })
                        }
                        className="mt-1 text-sm"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>

                {/* Delivery Information */}
                <div className="border border-gray-200 rounded-lg p-4 md:p-6">
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-3 md:mb-4 flex items-center">
                    <div className="w-5 h-5 md:w-6 md:h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                      <span className="text-blue-600 text-xs md:text-sm font-bold">D</span>
                    </div>
                    Delivery Information
                  </h3>

                  <div className="mb-3 md:mb-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="useRegisteredAddress"
                        checked={standardFormData.useRegisteredAddress}
                        onCheckedChange={(checked) =>
                          setStandardFormData({
                            ...standardFormData,
                            useRegisteredAddress: checked as boolean,
                          })
                        }
                      />
                      <Label htmlFor="useRegisteredAddress" className="text-xs md:text-sm text-gray-700">
                        Use registered address
                      </Label>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Auto-fill delivery details from customer profile
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="deliveryAddress" className="text-xs md:text-sm font-medium text-gray-700">
                        Delivery Address *
                      </Label>
                      <Input
                        id="deliveryAddress"
                        value={standardFormData.deliveryAddress}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            deliveryAddress: e.target.value,
                          })
                        }
                        placeholder="e.g., 456 Oak Ave, Vancouver, BC V6B 1A1"
                        className={`mt-1 text-sm ${errors.deliveryAddress ? "border-red-500" : ""}`}
                      />
                      {errors.deliveryAddress && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryAddress}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="deliveryContactName" className="text-xs md:text-sm font-medium text-gray-700">
                        Contact Person *
                      </Label>
                      <Input
                        id="deliveryContactName"
                        placeholder="Contact name"
                        value={standardFormData.deliveryContactName}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            deliveryContactName: e.target.value,
                          })
                        }
                        className={`mt-1 text-sm ${errors.deliveryContactName ? "border-red-500" : ""}`}
                        maxLength={50}
                      />
                      {errors.deliveryContactName && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryContactName}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="deliveryContactPhone" className="text-xs md:text-sm font-medium text-gray-700">
                        Contact Phone *
                      </Label>
                      <Input
                        id="deliveryContactPhone"
                        placeholder="(xxx) xxx-xxxx"
                        value={standardFormData.deliveryContactPhone}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            deliveryContactPhone: e.target.value,
                          })
                        }
                        className={`mt-1 text-sm ${errors.deliveryContactPhone ? "border-red-500" : ""}`}
                        maxLength={20}
                      />
                      {errors.deliveryContactPhone && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryContactPhone}</p>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="deliveryInstructions" className="text-xs md:text-sm font-medium text-gray-700">
                        Delivery Instructions (Optional)
                      </Label>
                      <Textarea
                        id="deliveryInstructions"
                        placeholder="Any special instructions for delivery..."
                        value={standardFormData.deliveryInstructions}
                        onChange={(e) =>
                          setStandardFormData({
                            ...standardFormData,
                            deliveryInstructions: e.target.value,
                          })
                        }
                        className="mt-1 text-sm"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 3: Vehicle Information */}
            {currentStep === 3 && (
              <div className="space-y-4 md:space-y-6">
                <div className="text-center mb-6 md:mb-8">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">Vehicle Information</h2>
                  <p className="text-sm md:text-base text-gray-600 mt-2">Update vehicle details for accurate quotes</p>
                </div>
                
                {standardFormData.vehicles.map((vehicle, index) => (
                  <Card key={vehicle.id} className="border border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                      <CardTitle className="text-base md:text-lg">Vehicle {index + 1}</CardTitle>
                      {standardFormData.vehicles.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => {
                          const updatedVehicles = standardFormData.vehicles.filter((_, i) => i !== index)
                          setStandardFormData({
                            ...standardFormData,
                            vehicles: updatedVehicles,
                          })
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4 p-4 md:p-6">
                      <div>
                        <Label className="text-xs md:text-sm font-medium text-gray-700">VIN Number *</Label>
                        <div className="flex gap-2 mt-1">
                          <Input
                            placeholder="17-character VIN"
                            value={vehicle.vin}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], vin: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            className="text-sm flex-1"
                            maxLength={17}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleVinLookup(index)}
                            disabled={!vehicle.vin || vehicle.vin.length !== 17 || vinLookupLoading[vehicle.id]}
                            className="px-3 py-2 h-auto text-xs whitespace-nowrap"
                          >
                            {vinLookupLoading[vehicle.id] ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                <span className="hidden sm:inline">Looking up...</span>
                                <span className="sm:hidden">...</span>
                              </>
                            ) : (
                              <>
                                <Search className="h-3 w-3 mr-1" />
                                <span className="hidden sm:inline">Lookup</span>
                                <span className="sm:hidden">VIN</span>
                              </>
                            )}
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          <Info className="h-3 w-3 inline mr-1" />
                          <span className="hidden sm:inline">Enter 17-character VIN and click Lookup to auto-fill vehicle details</span>
                          <span className="sm:hidden">Enter VIN and click Lookup</span>
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                        <div>
                          <Label className="text-xs md:text-sm font-medium text-gray-700">Year *</Label>
                          <Select
                            value={vehicle.year}
                            onValueChange={(value) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], year: value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                          >
                            <SelectTrigger className="mt-1 text-sm">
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
                        </div>

                        <div>
                          <Label className="text-xs md:text-sm font-medium text-gray-700">Make *</Label>
                          <Select
                            value={vehicle.make}
                            onValueChange={(value) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], make: value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                          >
                            <SelectTrigger className="mt-1 text-sm">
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
                        </div>

                        <div>
                          <Label className="text-xs md:text-sm font-medium text-gray-700">Model *</Label>
                          <Input
                            placeholder="e.g., Civic, Camry, X5"
                            value={vehicle.model}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], model: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            className="mt-1 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                        <div>
                          <Label className="text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3 block">
                            Vehicle Condition *
                          </Label>
                          <RadioGroup
                            value={vehicle.condition}
                            onValueChange={(value) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], condition: value as "running" | "non-running" }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="running" id={`running-${index}`} />
                              <Label htmlFor={`running-${index}`} className="text-xs md:text-sm">Running</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="non-running" id={`non-running-${index}`} />
                              <Label htmlFor={`non-running-${index}`} className="text-xs md:text-sm">Non-Running</Label>
                            </div>
                          </RadioGroup>
                        </div>

                        <div>
                          <Label className="text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3 block">Transport Type *</Label>
                          <RadioGroup
                            value={vehicle.transportType}
                            onValueChange={(value) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], transportType: value as "open" | "enclosed" }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="open" id={`open-${index}`} />
                              <Label htmlFor={`open-${index}`} className="text-xs md:text-sm">
                                <div className="flex items-center">
                                  <Truck className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                                  Open Transport
                                </div>
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="enclosed" id={`enclosed-${index}`} />
                              <Label htmlFor={`enclosed-${index}`} className="text-xs md:text-sm">
                                <div className="flex items-center">
                                  <Shield className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                                  Enclosed Transport
                                </div>
                              </Label>
                            </div>
                          </RadioGroup>
                          <p className="text-xs text-gray-500 mt-1">
                            <span className="hidden sm:inline">Open is more affordable, Enclosed for luxury/classic cars</span>
                            <span className="sm:hidden">Open (affordable) vs Enclosed (luxury)</span>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button 
                  variant="outline" 
                  onClick={() => {
                    const newVehicle: Vehicle = {
                      id: (standardFormData.vehicles.length + 1).toString(),
                      vin: "",
                      year: "",
                      make: "",
                      model: "",
                      condition: "",
                      transportType: "",
                    }
                    setStandardFormData({
                      ...standardFormData,
                      vehicles: [...standardFormData.vehicles, newVehicle],
                    })
                  }} 
                  className="w-full bg-transparent text-xs md:text-sm"
                >
                  <Plus className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                  Add Another Vehicle
                </Button>
              </div>
            )}
            
            {/* Step 4: Additional Information */}
            {currentStep === 4 && (
              <div className="space-y-4 md:space-y-6">
                <div className="text-center mb-6 md:mb-8">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">Additional Information</h2>
                  <p className="text-sm md:text-base text-gray-600 mt-2">Help us provide the best service for your needs</p>
                </div>

                <div className="space-y-4 md:space-y-6">
                  <div>
                    <Label htmlFor="specialInstructions" className="text-xs md:text-sm font-medium text-gray-700">
                      Special Instructions (Optional)
                    </Label>
                    <Textarea
                      id="specialInstructions"
                      placeholder="Any special handling requirements, delivery preferences, or other important details..."
                      value={standardFormData.specialInstructions}
                      onChange={(e) =>
                        setStandardFormData({
                          ...standardFormData,
                          specialInstructions: e.target.value,
                        })
                      }
                      className="mt-1 text-sm"
                      rows={4}
                    />
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
                    <div className="flex items-start space-x-2 md:space-x-3">
                      <Info className="h-4 w-4 md:h-5 md:w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-xs md:text-sm font-medium text-blue-900">Quote Processing</h4>
                        <p className="text-xs md:text-sm text-blue-700 mt-1">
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
            
            {/* Step 5: Review & Submit */}
            {currentStep === 5 && (
              <div className="space-y-4 md:space-y-6">
                <div className="text-center mb-6 md:mb-8">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">Review Your Quote Request</h2>
                  <p className="text-sm md:text-base text-gray-600 mt-2">Please verify all information before submitting</p>
                </div>

                <div className="space-y-4 md:space-y-6">
                  {/* Customer Summary */}
                  <Card className="border border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                      <CardTitle className="text-base md:text-lg flex items-center">
                        <User className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                        Customer Information
                      </CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setCurrentStep(1)} className="text-xs md:text-sm">
                        Edit
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4 p-4 md:p-6">
                      {standardFormData.selectedUser ? (
                        <div className="space-y-2 text-xs md:text-sm">
                          <p><strong>Name:</strong> {standardFormData.selectedUser.name}</p>
                          <p><strong>Email:</strong> {standardFormData.selectedUser.email}</p>
                          <p><strong>Company:</strong> {standardFormData.selectedUser.company_name}</p>
                          <p><strong>Phone:</strong> {standardFormData.selectedUser.phone}</p>
                        </div>
                      ) : (
                        <p className="text-red-500 text-xs md:text-sm">No customer selected</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Route Summary */}
                  <Card className="border border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                      <CardTitle className="text-base md:text-lg flex items-center">
                        <MapPin className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                        Route Information
                      </CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setCurrentStep(2)} className="text-xs md:text-sm">
                        Edit
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4 p-4 md:p-6">
                      <div className="flex items-start text-gray-600">
                        <MapPin className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-1 flex-shrink-0" />
                        <span className="text-xs md:text-sm break-words">
                          {standardFormData.pickupAddress} → {standardFormData.deliveryAddress}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
                        <div>
                          <p className="font-medium text-gray-900 text-xs md:text-sm">Pickup Contact:</p>
                          <p className="text-gray-600 break-words">{standardFormData.pickupContactName || "Not specified"}</p>
                          <p className="text-gray-600 break-all">{standardFormData.pickupContactPhone || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-xs md:text-sm">Delivery Contact:</p>
                          <p className="text-gray-600 break-words">{standardFormData.deliveryContactName || "Not specified"}</p>
                          <p className="text-gray-600 break-all">
                            {standardFormData.deliveryContactPhone || "Not specified"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Vehicle Summary */}
                  <Card className="border border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                      <CardTitle className="text-base md:text-lg flex items-center">
                        <Car className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                        Vehicle Information
                      </CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setCurrentStep(3)} className="text-xs md:text-sm">
                        Edit
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-2 md:space-y-3 p-4 md:p-6">
                      {standardFormData.vehicles.map((vehicle, index) => (
                        <div key={vehicle.id} className="border-l-4 border-blue-500 pl-3 md:pl-4">
                          <p className="font-medium text-gray-900 text-sm md:text-base">
                            Vehicle {index + 1}: {vehicle.year} {vehicle.make} {vehicle.model}
                          </p>
                          <p className="text-xs md:text-sm text-gray-600 break-all">
                            VIN: {vehicle.vin} • Condition: {vehicle.condition} • Transport: {vehicle.transportType}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Additional Information */}
                  {standardFormData.specialInstructions && (
                    <Card className="border border-gray-200">
                      <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                        <CardTitle className="text-base md:text-lg">Additional Information</CardTitle>
                        <Button variant="ghost" size="sm" onClick={() => setCurrentStep(4)} className="text-xs md:text-sm">
                          Edit
                        </Button>
                      </CardHeader>
                      <CardContent className="space-y-2 md:space-y-3 p-4 md:p-6">
                        <div>
                          <p className="font-medium text-gray-900 text-xs md:text-sm">Special Instructions:</p>
                          <p className="text-xs md:text-sm text-gray-600">{standardFormData.specialInstructions}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Terms Agreement */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="agreeToTerms"
                        checked={standardFormData.agreeToTerms}
                        onCheckedChange={(checked) =>
                          setStandardFormData({
                            ...standardFormData,
                            agreeToTerms: checked as boolean,
                          })
                        }
                      />
                      <Label htmlFor="agreeToTerms" className="text-xs md:text-sm">
                        I agree to the terms of service and understand that this will create a new quote
                      </Label>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(currentStep - 1)}
            disabled={currentStep === 1}
            className="flex items-center bg-transparent text-xs md:text-sm"
          >
            <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
            <span className="hidden sm:inline">Previous</span>
            <span className="sm:hidden">Prev</span>
          </Button>

          {currentStep < 5 ? (
            <Button 
              onClick={() => {
                if (validateStep(currentStep)) {
                  setCurrentStep(currentStep + 1)
                }
              }} 
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center text-xs md:text-sm"
            >
              <span className="hidden sm:inline">Next</span>
              <span className="sm:hidden">Next</span>
              <ArrowRight className="h-3 w-3 md:h-4 md:w-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={() => {
                toast({
                  title: "Coming Soon",
                  description: "Full admin regeneration form will be implemented in the next iteration",
                })
              }}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center text-xs md:text-sm min-w-[120px] md:min-w-[200px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3 w-3 md:h-4 md:w-4 mr-2 animate-spin" />
                  <span className="hidden sm:inline">Regenerating...</span>
                  <span className="sm:hidden">Regenerate</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                  <span className="hidden sm:inline">Regenerate Quote</span>
                  <span className="sm:hidden">Regenerate</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

