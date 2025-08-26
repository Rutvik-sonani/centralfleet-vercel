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
  FileText,
  Download,
  Edit,
  Loader2,
  ImageIcon,
  Clock,
  DollarSign,
  Calendar,
  RefreshCw,
  AlertTriangle,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createQuote } from "@/lib/api/quotes"
import { getQuote, transformQuoteForUI } from "@/lib/api/quotes"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import GoogleMapsAutocompleteWithSaved from "@/components/ui/google-maps-autocomplete-with-saved"
import { useToast } from "@/hooks/use-toast"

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

export default function RegenerateQuotePage() {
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

  const steps = [
    { number: 1, title: "Route Details", icon: MapPin },
    { number: 2, title: "Vehicle Info", icon: Car },
    { number: 3, title: "Additional Info", icon: Info },
    { number: 4, title: "Review & Submit", icon: CheckCircle },
  ]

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

  // Validation functions
  const validatePhoneNumber = (phone: string): boolean => {
    const cleanPhone = phone.replace(/\D/g, '')
    return cleanPhone.length >= 10 && cleanPhone.length <= 15
  }

  const validateVIN = (vin: string): boolean => {
    return vin.length === 17 && /^[A-HJ-NPR-Z0-9]{17}$/.test(vin.toUpperCase())
  }

  const validateRequired = (value: string | undefined): boolean => {
    return value ? value.trim().length > 0 : false
  }

  const validateMinLength = (value: string | undefined, minLength: number): boolean => {
    return value ? value.trim().length >= minLength : false
  }

  // Standard Quote Functions
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}

    switch (step) {
      case 1:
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

        // Delivery validation
        if (!standardFormData.useRegisteredAddress) {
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
        }
        break

      case 2:
        standardFormData.vehicles.forEach((vehicle, index) => {
          if (!validateRequired(vehicle.vin)) {
            newErrors[`vehicle_${index}_vin`] = "VIN is required"
          } else if (!validateVIN(vehicle.vin!)) {
            newErrors[`vehicle_${index}_vin`] = "VIN must be exactly 17 characters (alphanumeric)"
          }
          
          if (!validateRequired(vehicle.year)) {
            newErrors[`vehicle_${index}_year`] = "Year is required"
          } else if (parseInt(vehicle.year!) < 1900 || parseInt(vehicle.year!) > new Date().getFullYear() + 1) {
            newErrors[`vehicle_${index}_year`] = "Please enter a valid year between 1900 and " + (new Date().getFullYear() + 1)
          }
          
          if (!validateRequired(vehicle.make)) {
            newErrors[`vehicle_${index}_make`] = "Make is required"
          }
          
          if (!validateRequired(vehicle.model)) {
            newErrors[`vehicle_${index}_model`] = "Model is required"
          } else if (!validateMinLength(vehicle.model, 2)) {
            newErrors[`vehicle_${index}_model`] = "Model must be at least 2 characters"
          }
          
          if (!vehicle.condition) {
            newErrors[`vehicle_${index}_condition`] = "Vehicle condition is required"
          }
          
          if (!vehicle.transportType) {
            newErrors[`vehicle_${index}_transportType`] = "Transport type is required"
          }
        })
        break

      case 4:
        if (!standardFormData.agreeToTerms) {
          newErrors.agreeToTerms = "You must agree to the terms of service"
        }
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1)
  }

  const addVehicle = () => {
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
  }

  const removeVehicle = (index: number) => {
    if (standardFormData.vehicles.length > 1) {
      const updatedVehicles = standardFormData.vehicles.filter((_, i) => i !== index)
      setStandardFormData({
        ...standardFormData,
        vehicles: updatedVehicles,
      })
    }
  }

  const updateVehicle = (index: number, field: keyof Vehicle, value: string) => {
    const updatedVehicles = [...standardFormData.vehicles]
    updatedVehicles[index] = { ...updatedVehicles[index], [field]: value }
    setStandardFormData({
      ...standardFormData,
      vehicles: updatedVehicles,
    })
  }

  const handleStandardSubmit = async () => {
    if (!validateStep(4)) return
    if (!user?.id) {
      setErrors({ submit: 'User not logged in. Please log in to create a quote.' });
      return;
    }

    setIsSubmitting(true)

    try {
      // Parse addresses
      const parseAddress = (address: string) => {
        const parts = address.split(',').map(part => part.trim())
        return {
          address: parts[0] || '',
          city: parts[1] || 'To be confirmed',
          state: parts[2] || 'To be confirmed', 
          zip: parts[3] || '00000'
        }
      }

      const pickup = parseAddress(standardFormData.pickupAddress)
      const delivery = parseAddress(standardFormData.deliveryAddress)

      // Transform form data to API format
      const quoteData = {
        user_id: parseInt(user.id, 10),
        pickup_address: pickup.address,
        pickup_city: pickup.city,
        pickup_state: pickup.state,
        pickup_zip: pickup.zip,
        pickup_contact_name: standardFormData.pickupContactName || undefined,
        pickup_contact_phone: standardFormData.pickupContactPhone || undefined,
        pickup_contact_email: standardFormData.pickupContactEmail || undefined,
        pickup_instructions: standardFormData.pickupInstructions || undefined,
        pickup_date: standardFormData.pickupDate || undefined,
        
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state,
        delivery_zip: delivery.zip,
        delivery_contact_name: standardFormData.deliveryContactName || undefined,
        delivery_contact_phone: standardFormData.deliveryContactPhone || undefined,
        delivery_contact_email: standardFormData.deliveryContactEmail || undefined,
        delivery_instructions: standardFormData.deliveryInstructions || undefined,
        delivery_date: standardFormData.deliveryDate || undefined,
        
        special_instructions: standardFormData.specialInstructions || undefined,
        
        vehicles: standardFormData.vehicles
          .filter(v => v.year && v.make && v.model)
          .map(v => ({
            vin: v.vin || undefined,
            year: parseInt(v.year!),
            make: v.make!,
            model: v.model!,
            condition: v.condition as 'running' | 'non-running',
            transport_type: v.transportType as 'open' | 'enclosed'
          }))
      }

      const result = await createQuote({ ...quoteData, user_id: parseInt(user.id) })
      
      if (result) {
        setNewQuoteRequestId(result.quote_id)
        setIsSubmitted(true)
        
        toast({
          title: "Success",
          description: `Quote regenerated successfully! New quote ID: ${result.quote_id}`,
        })
        
        // Navigate to the new quote after a short delay
        setTimeout(() => {
          router.push(`/quotes/${result.quote_id}`)
        }, 2000)
      }
    } catch (error) {
      console.error('Failed to create quote:', error)
      setErrors({ submit: 'Failed to create quote. Please try again.' })
      toast({
        title: "Error",
        description: "Failed to regenerate quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingQuote) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading original quote data...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (isSubmitted) {
    return (
      <DashboardLayout currentPage="quotes">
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
            <Button onClick={() => router.push(`/quotes/${newQuoteRequestId}`)}>
              View New Quote
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/quotes/${quoteId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Original Quote
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">Regenerate Quote</h1>
              <p className="text-gray-600">
                Creating a new quote based on: <strong>{quoteId}</strong>
              </p>
            </div>
            <Badge variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Regenerating
            </Badge>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    currentStep >= step.number
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-gray-300 text-gray-500"
                  }`}
                >
                  {currentStep > step.number ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <step.icon className="h-5 w-5" />
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-20 h-0.5 mx-2 ${
                      currentStep > step.number ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-lg border">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-6">Quote Regeneration Form</h2>
            <p className="text-gray-600 mb-6">
              This form has been pre-filled with data from quote {quoteId}. You can modify any fields as needed.
            </p>
            
            {/* Simple form for now - will expand in next iteration */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="pickupAddress">Pickup Address</Label>
                <Input
                  id="pickupAddress"
                  value={standardFormData.pickupAddress}
                  onChange={(e) =>
                    setStandardFormData({
                      ...standardFormData,
                      pickupAddress: e.target.value,
                    })
                  }
                  placeholder="Enter pickup address"
                />
              </div>
              
              <div>
                <Label htmlFor="deliveryAddress">Delivery Address</Label>
                <Input
                  id="deliveryAddress"
                  value={standardFormData.deliveryAddress}
                  onChange={(e) =>
                    setStandardFormData({
                      ...standardFormData,
                      deliveryAddress: e.target.value,
                    })
                  }
                  placeholder="Enter delivery address"
                />
              </div>
              
              <div className="pt-4">
                <Button 
                  onClick={() => {
                    toast({
                      title: "Coming Soon",
                      description: "Full regeneration form will be implemented in the next iteration",
                    })
                  }}
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerate Quote
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
