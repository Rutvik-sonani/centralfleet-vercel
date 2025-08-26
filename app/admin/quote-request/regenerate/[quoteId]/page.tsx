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
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createQuote } from "@/lib/api/quotes"
import { getQuote, transformQuoteForUI } from "@/lib/api/quotes"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import GoogleMapsAutocompleteWithSaved from "@/components/ui/google-maps-autocomplete-with-saved"
import UserSearchDropdown from "@/components/ui/user-search-dropdown"
import { useToast } from "@/hooks/use-toast"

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

  const steps = [
    { number: 1, title: "Customer Selection", icon: User },
    { number: 2, title: "Route Details", icon: MapPin },
    { number: 3, title: "Vehicle Info", icon: Car },
    { number: 4, title: "Additional Info", icon: Info },
    { number: 5, title: "Review & Submit", icon: CheckCircle },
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
            selectedUser: {
              id: backendQuote.user_id,
              email: backendQuote.customer?.email || "",
              name: backendQuote.customer?.name || "",
              phone: backendQuote.customer?.phone || "",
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
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/admin/quotes/${quoteId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Original Quote
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">Admin: Regenerate Quote</h1>
              <p className="text-gray-600">
                Creating a new quote based on: <strong>{quoteId}</strong>
              </p>
            </div>
            <Badge variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Admin Regenerating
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
            <h2 className="text-xl font-semibold mb-6">Admin Quote Regeneration Form</h2>
            <p className="text-gray-600 mb-6">
              This form has been pre-filled with data from quote {quoteId}. You can modify any fields as needed.
            </p>
            
            {/* Step 1: Customer Selection */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="customer">Select Customer *</Label>
                  <UserSearchDropdown
                    selectedUser={standardFormData.selectedUser}
                    onUserSelect={(user) => 
                      setStandardFormData({
                        ...standardFormData,
                        selectedUser: user
                      })
                    }
                    placeholder="Search and select a customer..."
                  />
                  {errors.selectedUser && (
                    <p className="text-red-500 text-sm mt-1">{errors.selectedUser}</p>
                  )}
                </div>
                
                {standardFormData.selectedUser && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">Selected Customer</h4>
                    <div className="space-y-1 text-sm">
                      <p><strong>Name:</strong> {standardFormData.selectedUser.name}</p>
                      <p><strong>Email:</strong> {standardFormData.selectedUser.email}</p>
                      <p><strong>Company:</strong> {standardFormData.selectedUser.company_name}</p>
                      <p><strong>Phone:</strong> {standardFormData.selectedUser.phone}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Step 2: Route Details */}
            {currentStep === 2 && (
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
              </div>
            )}
            
            {/* Step 3: Vehicle Information */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Vehicle Information</h3>
                  <Button 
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
                    variant="outline" 
                    size="sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Vehicle
                  </Button>
                </div>
                
                {standardFormData.vehicles.map((vehicle, index) => (
                  <Card key={vehicle.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Vehicle {index + 1}</CardTitle>
                        {standardFormData.vehicles.length > 1 && (
                          <Button
                            onClick={() => {
                              const updatedVehicles = standardFormData.vehicles.filter((_, i) => i !== index)
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor={`vin-${index}`}>VIN</Label>
                          <Input
                            id={`vin-${index}`}
                            value={vehicle.vin}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], vin: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            placeholder="17-character VIN"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor={`year-${index}`}>Year</Label>
                          <Input
                            id={`year-${index}`}
                            value={vehicle.year}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], year: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            placeholder="2020"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor={`make-${index}`}>Make</Label>
                          <Input
                            id={`make-${index}`}
                            value={vehicle.make}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], make: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            placeholder="Toyota"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor={`model-${index}`}>Model</Label>
                          <Input
                            id={`model-${index}`}
                            value={vehicle.model}
                            onChange={(e) => {
                              const updatedVehicles = [...standardFormData.vehicles]
                              updatedVehicles[index] = { ...updatedVehicles[index], model: e.target.value }
                              setStandardFormData({
                                ...standardFormData,
                                vehicles: updatedVehicles,
                              })
                            }}
                            placeholder="Camry"
                          />
                        </div>
                        
                        <div>
                          <Label>Condition</Label>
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
                            className="flex space-x-4"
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
                        </div>
                        
                        <div>
                          <Label>Transport Type</Label>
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
                            className="flex space-x-4"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="open" id={`open-${index}`} />
                              <Label htmlFor={`open-${index}`}>Open</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="enclosed" id={`enclosed-${index}`} />
                              <Label htmlFor={`enclosed-${index}`}>Enclosed</Label>
                            </div>
                          </RadioGroup>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            
            {/* Step 4: Additional Information */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="specialInstructions">Special Instructions</Label>
                  <Textarea
                    id="specialInstructions"
                    value={standardFormData.specialInstructions}
                    onChange={(e) =>
                      setStandardFormData({
                        ...standardFormData,
                        specialInstructions: e.target.value,
                      })
                    }
                    placeholder="Any special requirements or instructions"
                    rows={4}
                  />
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="expeditedService"
                      checked={standardFormData.expeditedService}
                      onCheckedChange={(checked) =>
                        setStandardFormData({
                          ...standardFormData,
                          expeditedService: checked as boolean,
                        })
                      }
                    />
                    <Label htmlFor="expeditedService">Expedited Service (Additional Cost)</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="insuranceRequired"
                      checked={standardFormData.insuranceRequired}
                      onCheckedChange={(checked) =>
                        setStandardFormData({
                          ...standardFormData,
                          insuranceRequired: checked as boolean,
                        })
                      }
                    />
                    <Label htmlFor="insuranceRequired">Additional Insurance Coverage</Label>
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 5: Review & Submit */}
            {currentStep === 5 && (
              <div className="space-y-6">
                {/* Customer Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <User className="h-5 w-5 mr-2" />
                      Customer Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {standardFormData.selectedUser ? (
                      <div className="space-y-2">
                        <p><strong>Name:</strong> {standardFormData.selectedUser.name}</p>
                        <p><strong>Email:</strong> {standardFormData.selectedUser.email}</p>
                        <p><strong>Company:</strong> {standardFormData.selectedUser.company_name}</p>
                        <p><strong>Phone:</strong> {standardFormData.selectedUser.phone}</p>
                      </div>
                    ) : (
                      <p className="text-red-500">No customer selected</p>
                    )}
                  </CardContent>
                </Card>

                {/* Route Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" />
                      Route Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Pickup</h4>
                        <p className="text-sm text-gray-600">{standardFormData.pickupAddress}</p>
                        <p className="text-sm text-gray-600">
                          Contact: {standardFormData.pickupContactName} - {standardFormData.pickupContactPhone}
                        </p>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Delivery</h4>
                        <p className="text-sm text-gray-600">{standardFormData.deliveryAddress}</p>
                        <p className="text-sm text-gray-600">
                          Contact: {standardFormData.deliveryContactName} - {standardFormData.deliveryContactPhone}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Car className="h-5 w-5 mr-2" />
                      Vehicle Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {standardFormData.vehicles.map((vehicle, index) => (
                        <div key={vehicle.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                          <div>
                            <p className="font-medium">
                              {vehicle.year} {vehicle.make} {vehicle.model}
                            </p>
                            <p className="text-sm text-gray-600">
                              VIN: {vehicle.vin} • {vehicle.condition} • {vehicle.transportType}
                            </p>
                          </div>
                          <Badge variant="outline">Vehicle {index + 1}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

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
                    <Label htmlFor="agreeToTerms">
                      I agree to the terms of service and understand that this will create a new quote
                    </Label>
                  </div>
                </div>
              </div>
            )}
            
            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentStep(currentStep - 1)}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  Step {currentStep} of {steps.length}
                </span>
              </div>
              
              {currentStep < 5 ? (
                <Button onClick={() => setCurrentStep(currentStep + 1)}>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button 
                  onClick={() => {
                    toast({
                      title: "Coming Soon",
                      description: "Full admin regeneration form will be implemented in the next iteration",
                    })
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerate Quote
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

