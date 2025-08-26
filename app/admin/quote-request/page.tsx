"use client"

import { useState, useEffect } from "react"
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
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createQuote } from "@/lib/api/quotes"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import GoogleMapsAutocompleteWithSaved from "@/components/ui/google-maps-autocomplete-with-saved"
import UserSearchDropdown from "@/components/ui/user-search-dropdown"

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

interface UploadedFile {
  id: string
  file: File
  name: string
  size: string
  type: string
}

interface ExtractedData {
  id: string
  fileName: string
  vehicle: {
    vin: string
    year: string
    make: string
    model: string
  }
  pickup: {
    address: string
    contact: string
    phone: string
  }
  delivery?: {
    address: string
    contact: string
    phone: string
  }
}

interface QuoteGroup {
  id: string
  pickupLocation: string
  deliveryLocation: string
  vehicles: Array<{
    vin: string
    year: string
    make: string
    model: string
  }>
  estimatedPrice: number
  quoteNumber: string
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
      condition: "running",
      transportType: "open",
      releaseForm: null,
    },
  ],
  specialInstructions: "",
  expeditedService: false,
  insuranceRequired: false,
  agreeToTerms: true,
}

export default function QuoteRequestPage() {
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  
  // User selection state
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isLoadingAddressData, setIsLoadingAddressData] = useState(false)
  
  // Main state
  const [activeTab, setActiveTab] = useState<"standard" | "bulk">("standard")

  // Standard Quote state
  const [currentStep, setCurrentStep] = useState(1)
  const [standardFormData, setStandardFormData] = useState<StandardFormData>(initialStandardFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [quoteRequestId, setQuoteRequestId] = useState("")
  
  // VIN Lookup state
  const [vinLookupLoading, setVinLookupLoading] = useState<Record<string, boolean>>({})

  // Bulk Upload state
  const [bulkPhase, setBulkPhase] = useState<"upload" | "processing" | "review" | "summary" | "quotes">("upload")
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [extractedData, setExtractedData] = useState<ExtractedData[]>([])
  const [useRegisteredAddressForBulk, setUseRegisteredAddressForBulk] = useState(true)
  const [generatedQuotes, setGeneratedQuotes] = useState<QuoteGroup[]>([])
  const [processingStep, setProcessingStep] = useState(0)

  // Enhanced Bulk Upload state for delivery options
  const [vehicleDeliveryOptions, setVehicleDeliveryOptions] = useState<
    Record<
      string,
      {
        useRegisteredAddress: boolean
        customAddress?: {
          street: string
          city: string
          state: string
          zip: string
          contactName: string
          phone: string
        }
      }
    >
  >({})
  const [quoteGroups, setQuoteGroups] = useState<
    Array<{
      id: string
      pickupLocation: string
      deliveryLocation: string
      vehicleIds: string[]
      estimatedPrice: number
    }>
  >([])

  // Add these state variables after the existing state declarations
  const [editingVehicle, setEditingVehicle] = useState<string | null>(null)
  const [showAddressBook, setShowAddressBook] = useState<string | null>(null)
  const [showAddCustomAddress, setShowAddCustomAddress] = useState<string | null>(null)
  const [isBookingOrder, setIsBookingOrder] = useState<string | null>(null)
  const [isRequestingQuote, setIsRequestingQuote] = useState<string | null>(null)
  const [showBookingConfirmation, setShowBookingConfirmation] = useState<string | null>(null)
  const [showQuoteRequestConfirmation, setShowQuoteRequestConfirmation] = useState<string | null>(null)
  const [isGeneratingQuotes, setIsGeneratingQuotes] = useState(false)
  const [savedAddresses] = useState([
    {
      id: "1",
      name: "Main Dealership",
      address: "456 Oak Street, Toronto, ON M5V 2T6",
      contact: "John Smith",
      phone: "(416) 555-0123",
    },
    {
      id: "2",
      name: "Secondary Location",
      address: "789 Pine Ave, Vancouver, BC V6B 1A1",
      contact: "Jane Doe",
      phone: "(604) 555-0456",
    },
    {
      id: "3",
      name: "Warehouse",
      address: "321 Maple St, Calgary, AB T2P 1J9",
      contact: "Bob Wilson",
      phone: "(403) 555-0789",
    },
  ])

  const steps = [
    { number: 1, title: "Route Details", icon: MapPin },
    { number: 2, title: "Vehicle Info", icon: Car },
    { number: 3, title: "Additional Info", icon: Info },
    { number: 4, title: "Review & Submit", icon: CheckCircle },
  ]

  const processingSteps = [
    "Scanning documents",
    "Extracting vehicle details",
    "Identifying pickup locations",
    "Grouping by proximity",
  ]

  // Validation functions
  const validatePhoneNumber = (phone: string): boolean => {
    // Remove all non-numeric characters and check if it's 10-15 digits
    const cleanPhone = phone.replace(/\D/g, '')
    return cleanPhone.length >= 10 && cleanPhone.length <= 15
  }

  const formatPhoneNumber = (phone: string): string => {
    // Remove all non-numeric characters
    const cleanPhone = phone.replace(/\D/g, '')
    
    // Format based on length
    if (cleanPhone.length === 10) {
      return `(${cleanPhone.slice(0, 3)}) ${cleanPhone.slice(3, 6)}-${cleanPhone.slice(6)}`
    } else if (cleanPhone.length === 11 && cleanPhone.startsWith('1')) {
      return `+1 (${cleanPhone.slice(1, 4)}) ${cleanPhone.slice(4, 7)}-${cleanPhone.slice(7)}`
    }
    
    return cleanPhone
  }

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validateVIN = (vin: string): boolean => {
    // VIN should be exactly 17 characters, alphanumeric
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
      condition: "running",
      transportType: "open",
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

    const vehicleId = vehicle.id
    setVinLookupLoading(prev => ({ ...prev, [vehicleId]: true }))

    // Clear any previous VIN-related errors
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[`vehicle_${index}_vin`]
      delete newErrors[`vehicle_${index}_year`]
      delete newErrors[`vehicle_${index}_make`]
      delete newErrors[`vehicle_${index}_model`]
      delete newErrors[`vin_lookup_${index}`]
      return newErrors
    })

    try {
      const response = await fetch('/api/vin-lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vin: vehicle.vin }),
      })

      const data = await response.json()

      if (data.success) {
        // Convert make to proper case to match dropdown options
        const makeFromApi = data.vehicle.make
        const properCaseMake = carMakes.find(make => 
          make.toLowerCase() === makeFromApi.toLowerCase()
        )
        
        const finalMake = properCaseMake || makeFromApi
        
        // Update all vehicle properties in a single state update to prevent race conditions
        setStandardFormData((prev) => {
          const updatedVehicles = [...prev.vehicles]
          updatedVehicles[index] = {
            ...updatedVehicles[index],
            year: data.vehicle.year,
            make: finalMake,
            model: data.vehicle.model
          }
          
          return { ...prev, vehicles: updatedVehicles }
        })

        // Clear any previous VIN-related errors
        setErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors[`vehicle_${index}_vin`]
          delete newErrors[`vehicle_${index}_year`]
          delete newErrors[`vehicle_${index}_make`]
          delete newErrors[`vehicle_${index}_model`]
          delete newErrors[`vin_lookup_${index}`]
          return newErrors
        })

        // Show make warning if not found in dropdown
        if (!properCaseMake) {
          setErrors(prev => ({
            ...prev,
            [`vin_lookup_${index}`]: `Warning: Make "${makeFromApi}" not found in dropdown options`
          }))
        }

        // Show additional warnings if any (will override make warning if both exist)
        if (data.warnings && data.warnings.length > 0) {
          setErrors(prev => ({
            ...prev,
            [`vin_lookup_${index}`]: `Warning: ${data.warnings[0]}`
          }))
        }
      } else {
        // Handle error response
        setErrors(prev => ({
          ...prev,
          [`vin_lookup_${index}`]: data.error || 'VIN lookup failed'
        }))
      }
    } catch (error) {
      console.error('VIN lookup error:', error)
      setErrors(prev => ({
        ...prev,
        [`vin_lookup_${index}`]: 'Network error. Please check your connection and try again.'
      }))
    } finally {
      setVinLookupLoading(prev => ({ ...prev, [vehicleId]: false }))
    }
  }

  // Reusable function to fetch and populate user address data
  const fetchAndPopulateUserAddress = async (user: User) => {
    if (!user) {
      console.error('No user provided for address auto-fill')
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
      return
    }

    setIsLoadingAddressData(true)

    try {
      // Fetch the selected user's profile data from API
      const response = await fetch(`/api/admin/customers/${user.id}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache'
        }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.customer) {
          // Use selected user's PERSONAL information specifically (not company info)
          // Extract name from customer data - the API returns contactPerson which is firstName + lastName
          const fullName = data.customer.contactPerson || data.customer.name || ''
          
          // Priority order for personal information only:
          // 1. User's personal profile address (customer.address)
          // 2. Main personal saved address (from savedAddresses)
          // 3. Fallback to user name/email/phone from profile
          
          let addressToUse = ''
          let contactPerson = fullName || data.customer.email || ''
          let contactPhone = data.customer.phone || ''

          // First priority: Use user's personal profile address
          if (data.customer.address && data.customer.address.trim()) {
            addressToUse = data.customer.address.trim()
          }

          // Second priority: Check for saved addresses 
          if (data.customer.savedAddresses && data.customer.savedAddresses.length > 0) {
            // Find main address, or use first address
            const mainAddress = data.customer.savedAddresses.find((addr: any) => addr.isMain === true)
            const selectedAddress = mainAddress || data.customer.savedAddresses[0]
            
            if (selectedAddress) {
              // Use saved address if profile address is empty
              if (!addressToUse) {
                addressToUse = selectedAddress.address || ''
              }
            }
          }

          // Always use personal profile data for contact info
          // This ensures we use the person's actual name from Personal Information section
          contactPerson = fullName || contactPerson
          contactPhone = data.customer.phone || contactPhone

          // Populate the form fields with selected user's personal information
          updateStandardFormData("deliveryAddress", addressToUse)
          updateStandardFormData("deliveryContactName", contactPerson)
          updateStandardFormData("deliveryContactPhone", contactPhone)
        } else {
          console.error('Failed to fetch customer profile:', data)
          // Fallback to empty values if API fails
          updateStandardFormData("deliveryAddress", "")
          updateStandardFormData("deliveryContactName", "")
          updateStandardFormData("deliveryContactPhone", "")
        }
      } else {
        console.error('Customer API request failed:', response.status, response.statusText)
        // Fallback to empty values if API fails
        updateStandardFormData("deliveryAddress", "")
        updateStandardFormData("deliveryContactName", "")
        updateStandardFormData("deliveryContactPhone", "")
      }
    } catch (error) {
      console.error('Error fetching customer profile:', error)
      // Fallback to empty values if request fails
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
    } finally {
      setIsLoadingAddressData(false)
    }
  }

  const handleUseRegisteredAddress = async (checked: boolean) => {
    updateStandardFormData("useRegisteredAddress", checked)

    if (checked && selectedUser) {
      await fetchAndPopulateUserAddress(selectedUser)
    } else if (!checked) {
      // Clear the fields when unchecked
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
    }
  }

  // Auto-update delivery information when selected user changes (if checkbox is checked)
  useEffect(() => {
    if (standardFormData.useRegisteredAddress && selectedUser) {
      fetchAndPopulateUserAddress(selectedUser)
    } else if (standardFormData.useRegisteredAddress && !selectedUser) {
      // Clear fields if checkbox is checked but no user is selected
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
    }
  }, [selectedUser]) // Only trigger when selectedUser changes

  // Helper function to parse address into components
  const parseAddress = (fullAddress: string) => {
    // More robust address parsing with better fallbacks
    const parts = fullAddress.split(',').map(part => part.trim())
    
    // Try different parsing strategies
    if (parts.length >= 3) {
      // Look for patterns like "City, State ZIP" or "City, State, ZIP"
      const lastPart = parts[parts.length - 1]
      const secondLastPart = parts[parts.length - 2]
      
      // Check if last part looks like a ZIP code (numbers/letters)
      const zipMatch = lastPart.match(/[\w\d\s-]+$/)
      if (zipMatch) {
        const zip = zipMatch[0].trim()
        const state = secondLastPart || 'Unknown'
        const city = parts.length >= 3 ? parts[parts.length - 3] : (parts.length >= 2 ? parts[0] : 'Unknown')
        const address = parts.slice(0, -2).join(', ') || fullAddress
        
        return { 
          address: address || fullAddress, 
          city: city || 'Unknown', 
          state: state || 'Unknown', 
          zip: zip || '00000' 
        }
      }
    }
    
    // If we have at least 2 parts, try simpler parsing
    if (parts.length >= 2) {
      const city = parts[0] || 'Unknown'
      const state = parts[1] || 'Unknown'
      const zip = parts[2] || '00000'
      
      return {
        address: fullAddress,
        city,
        state,
        zip
      }
    }
    
    // Final fallback - use the address as-is with generic location info
    return {
      address: fullAddress,
      city: 'To be confirmed',
      state: 'To be confirmed', 
      zip: '00000'
    }
  }

  const handleStandardSubmit = async () => {
    if (!validateStep(4)) return
    if (!user?.id) {
      setErrors({ submit: 'Admin not logged in. Please log in to create a quote.' });
      return;
    }
    
    if (!selectedUser) {
      setErrors({ submit: 'Please select a user to create the quote for.' });
      return;
    }

    setIsSubmitting(true)

    try {
      // Parse addresses - with better fallbacks for international addresses
      const pickup = parseAddress(standardFormData.pickupAddress)
      const delivery = parseAddress(standardFormData.deliveryAddress)
      
      // For debugging: log the parsed addresses
      console.log('Parsed pickup address:', pickup)
      console.log('Parsed delivery address:', delivery)

      // Transform form data to API format
      const quoteData = {
        user_id: parseInt(user.id, 10),
        pickup_address: pickup.address,
        pickup_city: pickup.city,
        pickup_state: pickup.state,
        pickup_zip: pickup.zip,
        pickup_contact_name: standardFormData.pickupContactName || undefined,
        pickup_contact_phone: standardFormData.pickupContactPhone || undefined,
        pickup_instructions: standardFormData.pickupInstructions || undefined,
        
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state,
        delivery_zip: delivery.zip,
        delivery_contact_name: standardFormData.deliveryContactName || undefined,
        delivery_contact_phone: standardFormData.deliveryContactPhone || undefined,
        delivery_instructions: standardFormData.deliveryInstructions || undefined,
        
        special_instructions: standardFormData.specialInstructions || undefined,
        
        vehicles: standardFormData.vehicles
          .filter(v => v.year && v.make && v.model) // Only include complete vehicles
          .map(v => ({
            vin: v.vin || undefined,
            year: parseInt(v.year!),
            make: v.make!,
            model: v.model!,
            condition: v.condition as 'running' | 'non-running',
            transport_type: v.transportType as 'open' | 'enclosed'
          }))
      }

      // Debug: Log the data being sent
      console.log('Creating admin quote with data:', quoteData)
      
      // Use admin API endpoint with selected user ID
      const response = await fetch('/api/admin/quotes/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...quoteData, selected_user_id: selectedUser.id })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create quote')
      }
      
      const result = data.quote
      
      if (result) {
        // Upload release form files if any
        const vehiclesWithFiles = standardFormData.vehicles.filter(v => v.releaseForm)
        if (vehiclesWithFiles.length > 0) {
          console.log('Uploading release form files...')
          
          for (const vehicle of vehiclesWithFiles) {
            if (vehicle.releaseForm) {
              try {
                const formData = new FormData()
                formData.append('file', vehicle.releaseForm)
                formData.append('description', `Release form for ${vehicle.year} ${vehicle.make} ${vehicle.model}`)
                
                const uploadResponse = await fetch(`/api/quotes/${result.id}/attachments`, {
                  method: 'POST',
                  body: formData
                })
                
                if (!uploadResponse.ok) {
                  console.error('Failed to upload release form:', vehicle.releaseForm.name)
                } else {
                  console.log('Successfully uploaded release form:', vehicle.releaseForm.name)
                }
              } catch (uploadError) {
                console.error('Error uploading release form:', uploadError)
              }
            }
          }
        }
        
        setQuoteRequestId(result.quote_id)
        setIsSubmitted(true)
        
        // Navigate to quotes page after showing success message
        setTimeout(() => {
          router.push('/admin/quotes')
        }, 3000)
      } else {
        // Handle API error
        console.error('Quote creation failed - no result returned')
        setErrors({ submit: 'Failed to create quote. Please check all required fields and try again.' })
      }
    } catch (error: any) {
      console.error('Error creating quote:', error)
      setErrors({ submit: `Error creating quote: ${error.message || 'Please try again.'}` })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Bulk Upload Functions
  const handleFileUpload = (files: FileList | null) => {
    if (!files) return

    const newFiles: UploadedFile[] = Array.from(files).map((file) => ({
      id: Date.now().toString() + Math.random(),
      file,
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
      type: file.type.includes("pdf") ? "pdf" : "image",
    }))

    setUploadedFiles((prev) => [...prev, ...newFiles])
  }

  const removeUploadedFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.id !== id))
  }

  const handleProcessReleaseforms = async () => {
    setBulkPhase("processing")
    setProcessingStep(0)

    // Simulate processing steps
    for (let i = 0; i < processingSteps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1500))
      setProcessingStep(i + 1)
    }

    // Generate mock extracted data
    const mockExtractedData: ExtractedData[] = uploadedFiles.map((file, index) => ({
      id: file.id,
      fileName: file.name,
      vehicle: {
        vin: `1HGBH41JXMN${String(109186 + index).padStart(6, "0")}`,
        year: "2023",
        make: ["Honda", "Toyota", "Ford", "Chevrolet"][index % 4],
        model: ["Civic", "Camry", "F-150", "Silverado"][index % 4],
      },
      pickup: {
        address: [
          "123 Auction Way, Toronto, ON M5V 3A8",
          "456 Dealer Blvd, Montreal, QC H3B 2Y7",
          "789 Auto Plaza, Vancouver, BC V6B 1A1",
        ][index % 3],
        contact: "Auction House",
        phone: "(555) 123-4567",
      },
    }))

    setExtractedData(mockExtractedData)
    setBulkPhase("review")
  }

  const handleGenerateQuotes = async () => {
    setIsGeneratingQuotes(true)
    setBulkPhase("summary")

    try {
      // Group by pickup + delivery location combinations
      const groups = extractedData.reduce(
        (acc, data) => {
          const deliveryOption = vehicleDeliveryOptions[data.id] || { useRegisteredAddress: true }
          const deliveryLocation = deliveryOption.useRegisteredAddress
            ? "Smith Auto Dealership, 456 Oak Street, Toronto, ON M5V 2T6"
            : deliveryOption.customAddress?.street
              ? `${deliveryOption.customAddress.street}, ${deliveryOption.customAddress.city}, ${deliveryOption.customAddress.state} ${deliveryOption.customAddress.zip}`
              : "Custom Address"

          const groupKey = `${data.pickup.address}|${deliveryLocation}`

          if (!acc[groupKey]) {
            acc[groupKey] = {
              pickup: data.pickup.address,
              delivery: deliveryLocation,
              vehicles: [],
              data: [],
            }
          }

          acc[groupKey].vehicles.push(data.vehicle)
          acc[groupKey].data.push(data)
          return acc
        },
        {} as Record<string, { pickup: string; delivery: string; vehicles: any[]; data: ExtractedData[] }>,
      )

      const quotes: QuoteGroup[] = Object.entries(groups).map(([key, group], index) => ({
        id: `QG-2025-${String(index + 1).padStart(3, "0")}`,
        pickupLocation: group.pickup,
        deliveryLocation: group.delivery,
        vehicles: group.vehicles,
        estimatedPrice: group.vehicles.length * 1200 + Math.floor(Math.random() * 500),
        quoteNumber: `Q-2025-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`,
      }))

      setGeneratedQuotes(quotes)
    } catch (error) {
      console.error('Error generating quotes:', error)
    } finally {
      setIsGeneratingQuotes(false)
    }
  }

  const resetBulkUpload = () => {
    setBulkPhase("upload")
    setUploadedFiles([])
    setExtractedData([])
    setGeneratedQuotes([])
    setProcessingStep(0)
  }

  // Add these handler functions after the existing functions
  const handleEditVehicle = (dataId: string) => {
    setEditingVehicle(dataId)
  }

  const handleShowAddressBook = (dataId: string) => {
    setShowAddressBook(dataId)
  }

  const handleSelectAddress = (dataId: string, address: any) => {
    setVehicleDeliveryOptions((prev) => ({
      ...prev,
      [dataId]: {
        useRegisteredAddress: false,
        customAddress: {
          street: address.address.split(",")[0],
          city: address.address.split(",")[1]?.trim() || "",
          state: address.address.split(",")[2]?.trim() || "",
          zip: address.address.split(",")[3]?.trim() || "",
          contactName: address.contact,
          phone: address.phone,
        },
      },
    }))
    setShowAddressBook(null)
  }

  const handleShowAddCustomAddress = (dataId: string) => {
    setShowAddCustomAddress(dataId)
  }

  const handleBookNow = async (quoteId: string, price: number) => {
    setIsBookingOrder(quoteId)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000))

    setIsBookingOrder(null)
    setShowBookingConfirmation(quoteId)

    // Auto-hide confirmation after 3 seconds
    setTimeout(() => {
      setShowBookingConfirmation(null)
    }, 3000)
  }

  const handleRequestNewQuote = async (quoteId: string) => {
    setIsRequestingQuote(quoteId)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500))

    setIsRequestingQuote(null)
    setShowQuoteRequestConfirmation(quoteId)

    // Auto-hide confirmation after 3 seconds
    setTimeout(() => {
      setShowQuoteRequestConfirmation(null)
    }, 3000)
  }

  const handleViewInQuotesSection = () => {
    window.location.href = "/quotes"
  }

  const handleUploadMoreFiles = () => {
    resetBulkUpload()
  }

  const handleGoToDashboard = () => {
    window.location.href = "/dashboard"
  }

  // Phone number input handler with formatting
  const handlePhoneInput = (field: string, value: string) => {
    // Remove all non-numeric characters
    const cleanValue = value.replace(/\D/g, '')
    
    // Limit to 15 digits
    if (cleanValue.length <= 15) {
      updateStandardFormData(field, cleanValue)
      
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: "" }))
      }
    }
  }

  // Phone number blur handler with formatting
  const handlePhoneBlur = (field: string) => {
    const phone = standardFormData[field as keyof StandardFormData] as string
    if (phone && validatePhoneNumber(phone)) {
      const formattedPhone = formatPhoneNumber(phone)
      updateStandardFormData(field, formattedPhone)
    }
  }

  // Real-time validation for required fields
  const handleInputChange = (field: string, value: string) => {
    updateStandardFormData(field, value)
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  // VIN input handler with real-time validation
  const handleVinInput = (index: number, value: string) => {
    const upperValue = value.toUpperCase()
    updateVehicle(index, "vin", upperValue)
    
    // Clear VIN-related errors when user types
    const errorKey = `vehicle_${index}_vin`
    if (errors[errorKey]) {
      setErrors((prev) => ({ ...prev, [errorKey]: "" }))
    }
  }

  // Year input handler with validation
  const handleYearInput = (index: number, value: string) => {
    // Only allow numbers
    const numericValue = value.replace(/\D/g, '')
    if (numericValue.length <= 4) {
      updateVehicle(index, "year", numericValue)
      
      // Clear year error when user types
      const errorKey = `vehicle_${index}_year`
      if (errors[errorKey]) {
        setErrors((prev) => ({ ...prev, [errorKey]: "" }))
      }
    }
  }

  // Success state for standard quote
  if (isSubmitted && activeTab === "standard") {
    return (
      <AdminLayout>
        <div className="min-h-[50vh] md:min-h-[60vh] flex items-center justify-center p-4">
          <Card className="card max-w-md w-full text-center">
            <CardContent className="p-6 md:p-8">
              <div className="bg-green-100 p-3 md:p-4 rounded-full w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 md:h-8 md:w-8 text-green-600" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Quote Request Submitted!</h2>
              <p className="text-sm md:text-base text-gray-600 mb-3 md:mb-4">
                Quote request has been successfully created for <strong>{selectedUser?.name || selectedUser?.email}</strong> with ID: <strong className="break-all">{quoteRequestId}</strong>
              </p>
              <p className="text-xs md:text-sm text-gray-500 mb-4 md:mb-6">
                The user will receive quote notifications via email. You'll be redirected to the admin quotes page shortly.
              </p>
              <Button onClick={() => (window.location.href = "/admin/quotes")} className="btn-primary text-xs md:text-sm">
              View Admin Quotes
              </Button>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-4 md:space-y-8">
        {/* Header */}
        <div className="text-center px-4">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Create User Quote Request</h1>
          <p className="text-sm md:text-base text-gray-600 mt-2">Create transport quotes on behalf of users</p>
        </div>

        {/* Tab Selector */}
        <Card className="card">
          <CardContent className="p-4 md:p-6">
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab("standard")}
                className={`flex-1 py-2 md:py-3 px-2 md:px-4 rounded-md text-xs md:text-sm font-medium transition-colors ${
                  activeTab === "standard" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center justify-center space-x-1 md:space-x-2">
                  <Car className="h-3 w-3 md:h-4 md:w-4" />
                  <span className="hidden sm:inline">Standard Quote</span>
                  <span className="sm:hidden">Standard</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab("bulk")}
                className={`flex-1 py-2 md:py-3 px-2 md:px-4 rounded-md text-xs md:text-sm font-medium transition-colors ${
                  activeTab === "bulk" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center justify-center space-x-1 md:space-x-2">
                  <Upload className="h-3 w-3 md:h-4 md:w-4" />
                  <span className="hidden sm:inline">Bulk Upload</span>
                  <span className="sm:hidden">Bulk</span>
                </div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* User Selection for Admin */}
        {activeTab !== "bulk" && (
          <Card className="card">
            <CardContent className="p-4 md:p-6">
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2">Select User</h3>
                  <p className="text-sm text-gray-600 mb-4">Choose the user you want to create a quote for</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <UserSearchDropdown
                      onUserSelect={setSelectedUser}
                      selectedUser={selectedUser}
                      placeholder="Search and select user..."
                      error={errors.submit?.includes('select a user') ? 'Please select a user' : undefined}
                    />
                  </div>
                  
                  {selectedUser && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2 mb-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <p className="text-sm font-medium text-green-900">Selected User</p>
                      </div>
                      <p className="text-sm text-green-800 font-medium">{selectedUser.name || selectedUser.email}</p>
                      {selectedUser.company_name && (
                        <p className="text-xs text-green-700">{selectedUser.company_name}</p>
                      )}
                      <p className="text-xs text-green-600">ID: {selectedUser.id} • {selectedUser.quotes_count} quotes</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Standard Quote Tab */}
        {activeTab === "standard" && (
          <>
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
                          onClick={() => isClickable && goToStep(step.number)}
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

            {/* Step Content */}
            <Card className="card">
              <CardContent className="p-4 md:p-8">
                {/* Step 1 - Route Information */}
                {currentStep === 1 && (
                  <div className="space-y-4 md:space-y-6">
                    <div className="text-center mb-6 md:mb-8">
                      <h2 className="text-xl md:text-2xl font-bold text-gray-900">Route & Contact Details</h2>
                      <p className="text-sm md:text-base text-gray-600 mt-2">Tell us your pickup and delivery locations</p>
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
                          <GoogleMapsAutocompleteWithSaved
                            id="pickupAddress"
                            label="Pickup Address"
                            placeholder="e.g., 123 Main St, Toronto, ON M5V 3A8"
                            value={standardFormData.pickupAddress}
                            onChange={(value) => updateStandardFormData("pickupAddress", value)}
                            onContactInfoChange={(contactInfo) => {
                              if (contactInfo.contactPerson) {
                                updateStandardFormData("pickupContactName", contactInfo.contactPerson)
                              }
                              if (contactInfo.contactPhone) {
                                updateStandardFormData("pickupContactPhone", contactInfo.contactPhone)
                              }
                            }}
                            error={errors.pickupAddress}
                            required={true}
                          />
                        </div>

                        <div>
                          <Label htmlFor="pickupContactName" className="text-xs md:text-sm font-medium text-gray-700">
                            Contact Person *
                          </Label>
                          <Input
                            id="pickupContactName"
                            placeholder="Contact name"
                            value={standardFormData.pickupContactName}
                            onChange={(e) => handleInputChange("pickupContactName", e.target.value)}
                            className={`mt-1 text-sm ${errors.pickupContactName ? "border-red-500" : ""}`}
                            maxLength={50}
                          />
                          {errors.pickupContactName && (
                            <p className="text-red-500 text-xs mt-1">{errors.pickupContactName}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Enter full name (letters and spaces only)
                          </p>
                        </div>

                        <div>
                          <Label htmlFor="pickupContactPhone" className="text-xs md:text-sm font-medium text-gray-700">
                            Contact Phone *
                          </Label>
                          <Input
                            id="pickupContactPhone"
                            placeholder="(xxx) xxx-xxxx"
                            value={standardFormData.pickupContactPhone}
                            onChange={(e) => handlePhoneInput("pickupContactPhone", e.target.value)}
                            onBlur={() => handlePhoneBlur("pickupContactPhone")}
                            className={`mt-1 text-sm ${errors.pickupContactPhone ? "border-red-500" : ""}`}
                            maxLength={20}
                          />
                          {errors.pickupContactPhone && (
                            <p className="text-red-500 text-xs mt-1">{errors.pickupContactPhone}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Enter numbers only (e.g., 4165550123 or 416-555-0123)
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <Label htmlFor="pickupInstructions" className="text-xs md:text-sm font-medium text-gray-700">
                            Pickup Instructions (Optional)
                          </Label>
                          <Textarea
                            id="pickupInstructions"
                            placeholder="Any special instructions for pickup..."
                            value={standardFormData.pickupInstructions}
                            onChange={(e) => handleInputChange("pickupInstructions", e.target.value)}
                            className={`mt-1 text-sm ${errors.pickupInstructions ? "border-red-500" : ""}`}
                            rows={2}
                            maxLength={500}
                          />
                          {errors.pickupInstructions && (
                            <p className="text-red-500 text-xs mt-1">{errors.pickupInstructions}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Maximum 500 characters ({standardFormData.pickupInstructions.length}/500)
                          </p>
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
                            onCheckedChange={handleUseRegisteredAddress}
                            disabled={isLoadingAddressData}
                          />
                          <Label htmlFor="useRegisteredAddress" className="text-xs md:text-sm text-gray-700">
                            Use my registered address
                          </Label>
                          {isLoadingAddressData && (
                            <div className="flex items-center space-x-1">
                              <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                              <span className="text-xs text-blue-600">Loading address...</span>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Auto-fill delivery details from selected user's account profile
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                        <div className="md:col-span-2">
                          <GoogleMapsAutocompleteWithSaved
                            id="deliveryAddress"
                            label="Delivery Address"
                            placeholder="e.g., 456 Oak Ave, Vancouver, BC V6B 1A1"
                            value={standardFormData.deliveryAddress}
                            onChange={(value) => updateStandardFormData("deliveryAddress", value)}
                            onContactInfoChange={(contactInfo) => {
                              if (contactInfo.contactPerson) {
                                updateStandardFormData("deliveryContactName", contactInfo.contactPerson)
                              }
                              if (contactInfo.contactPhone) {
                                updateStandardFormData("deliveryContactPhone", contactInfo.contactPhone)
                              }
                            }}
                            error={errors.deliveryAddress}
                            required={true}
                          />
                        </div>

                        <div>
                          <Label htmlFor="deliveryContactName" className="text-xs md:text-sm font-medium text-gray-700">
                            Contact Person *
                          </Label>
                          <Input
                            id="deliveryContactName"
                            placeholder={isLoadingAddressData ? "Loading..." : "Contact name"}
                            value={standardFormData.deliveryContactName}
                            onChange={(e) => handleInputChange("deliveryContactName", e.target.value)}
                            className={`mt-1 text-sm ${errors.deliveryContactName ? "border-red-500" : ""}`}
                            maxLength={50}
                            disabled={isLoadingAddressData}
                          />
                          {errors.deliveryContactName && (
                            <p className="text-red-500 text-xs mt-1">{errors.deliveryContactName}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Enter full name (letters and spaces only)
                          </p>
                        </div>

                        <div>
                          <Label htmlFor="deliveryContactPhone" className="text-xs md:text-sm font-medium text-gray-700">
                            Contact Phone *
                          </Label>
                          <Input
                            id="deliveryContactPhone"
                            placeholder={isLoadingAddressData ? "Loading..." : "(xxx) xxx-xxxx"}
                            value={standardFormData.deliveryContactPhone}
                            onChange={(e) => handlePhoneInput("deliveryContactPhone", e.target.value)}
                            onBlur={() => handlePhoneBlur("deliveryContactPhone")}
                            className={`mt-1 text-sm ${errors.deliveryContactPhone ? "border-red-500" : ""}`}
                            maxLength={20}
                            disabled={isLoadingAddressData}
                          />
                          {errors.deliveryContactPhone && (
                            <p className="text-red-500 text-xs mt-1">{errors.deliveryContactPhone}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Enter numbers only (e.g., 4165550123 or 416-555-0123)
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <Label htmlFor="deliveryInstructions" className="text-xs md:text-sm font-medium text-gray-700">
                            Delivery Instructions (Optional)
                          </Label>
                          <Textarea
                            id="deliveryInstructions"
                            placeholder="Any special instructions for delivery..."
                            value={standardFormData.deliveryInstructions}
                            onChange={(e) => handleInputChange("deliveryInstructions", e.target.value)}
                            className={`mt-1 text-sm ${errors.deliveryInstructions ? "border-red-500" : ""}`}
                            rows={2}
                            maxLength={500}
                          />
                          {errors.deliveryInstructions && (
                            <p className="text-red-500 text-xs mt-1">{errors.deliveryInstructions}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Maximum 500 characters ({standardFormData.deliveryInstructions.length}/500)
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2 - Vehicle Details */}
                {currentStep === 2 && (
                  <div className="space-y-4 md:space-y-6">
                    <div className="text-center mb-6 md:mb-8">
                      <h2 className="text-xl md:text-2xl font-bold text-gray-900">Vehicle Information</h2>
                      <p className="text-sm md:text-base text-gray-600 mt-2">Provide details for accurate quotes</p>
                    </div>

                    {standardFormData.vehicles.map((vehicle, index) => (
                      <Card key={vehicle.id} className="border border-gray-200">
                        <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                          <CardTitle className="text-base md:text-lg">Vehicle {index + 1}</CardTitle>
                          {standardFormData.vehicles.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => removeVehicle(index)}>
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
                                onChange={(e) => handleVinInput(index, e.target.value)}
                                className={`flex-1 text-sm ${errors[`vehicle_${index}_vin`] ? "border-red-500" : ""}`}
                                maxLength={17}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleVinLookup(index)}
                                disabled={!vehicle.vin || vehicle.vin.length !== 17 || vinLookupLoading[vehicle.id]}
                                className="px-2 md:px-4 text-xs md:text-sm"
                              >
                                {vinLookupLoading[vehicle.id] ? (
                                  <>
                                    <div className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-b-2 border-gray-600 mr-1 md:mr-2"></div>
                                    <span className="hidden sm:inline">Looking up...</span>
                                    <span className="sm:hidden">...</span>
                                  </>
                                ) : (
                                  'Lookup'
                                )}
                              </Button>
                            </div>
                            {errors[`vehicle_${index}_vin`] && (
                              <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_vin`]}</p>
                            )}
                            {errors[`vin_lookup_${index}`] && (
                              <p className={`text-xs mt-1 ${errors[`vin_lookup_${index}`].startsWith('Warning:') ? 'text-amber-600' : 'text-red-500'}`}>
                                {errors[`vin_lookup_${index}`]}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              <Info className="h-3 w-3 inline mr-1" />
                              <span className="hidden sm:inline">Enter VIN and click Lookup to auto-fill vehicle details</span>
                              <span className="sm:hidden">Enter VIN and click Lookup</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                            <div>
                              <Label className="text-xs md:text-sm font-medium text-gray-700">Year *</Label>
                              <Select
                                value={vehicle.year}
                                onValueChange={(value) => handleYearInput(index, value)}
                              >
                                <SelectTrigger
                                  className={`mt-1 text-sm ${errors[`vehicle_${index}_year`] ? "border-red-500" : ""}`}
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
                              <Label className="text-xs md:text-sm font-medium text-gray-700">Make *</Label>
                              <Select
                                value={vehicle.make}
                                onValueChange={(value) => updateVehicle(index, "make", value)}
                              >
                                <SelectTrigger
                                  className={`mt-1 text-sm ${errors[`vehicle_${index}_make`] ? "border-red-500" : ""}`}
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
                              <Label className="text-xs md:text-sm font-medium text-gray-700">Model *</Label>
                              <Input
                                placeholder="e.g., Civic, Camry, X5"
                                value={vehicle.model}
                                onChange={(e) => updateVehicle(index, "model", e.target.value)}
                                className={`mt-1 text-sm ${errors[`vehicle_${index}_model`] ? "border-red-500" : ""}`}
                              />
                              {errors[`vehicle_${index}_model`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_model`]}</p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                            <div>
                              <Label className="text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3 block">
                                Vehicle Condition *
                              </Label>
                              <RadioGroup
                                value={vehicle.condition}
                                onValueChange={(value) => updateVehicle(index, "condition", value)}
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
                              {errors[`vehicle_${index}_condition`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_condition`]}</p>
                              )}
                            </div>

                            <div>
                              <Label className="text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3 block">Transport Type *</Label>
                              <RadioGroup
                                value={vehicle.transportType}
                                onValueChange={(value) => updateVehicle(index, "transportType", value)}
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
                              {errors[`vehicle_${index}_transportType`] && (
                                <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_transportType`]}</p>
                              )}
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs md:text-sm font-medium text-gray-700 mb-2 block">
                              Release Form (Optional)
                            </Label>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 md:p-4 text-center hover:border-gray-400 transition-colors">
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
                                <Upload className="h-6 w-6 md:h-8 md:w-8 text-gray-400" />
                                <span className="text-xs md:text-sm text-gray-600">
                                  {vehicle.releaseForm ? vehicle.releaseForm.name : "Click to upload release form"}
                                </span>
                                <span className="text-xs text-gray-500">PDF, JPG, PNG up to 10MB</span>
                              </label>
                            </div>
                            {vehicle.releaseForm && (
                              <div className="mt-2 flex items-center justify-between bg-gray-50 p-2 rounded">
                                <span className="text-xs md:text-sm text-gray-700 truncate">{vehicle.releaseForm.name}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => updateVehicle(index, "releaseForm", null)}
                                >
                                  <X className="h-3 w-3 md:h-4 md:w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    <Button variant="outline" onClick={addVehicle} className="w-full bg-transparent text-xs md:text-sm">
                      <Plus className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      Add Another Vehicle
                    </Button>
                  </div>
                )}

                {/* Step 3 - Additional Information */}
                {currentStep === 3 && (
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
                          onChange={(e) => updateStandardFormData("specialInstructions", e.target.value)}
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

                {/* Step 4 - Review & Submit */}
                {currentStep === 4 && (
                  <div className="space-y-4 md:space-y-6">
                    <div className="text-center mb-6 md:mb-8">
                      <h2 className="text-xl md:text-2xl font-bold text-gray-900">Review Your Quote Request</h2>
                      <p className="text-sm md:text-base text-gray-600 mt-2">Please verify all information before submitting</p>
                    </div>

                    <div className="space-y-4 md:space-y-6">
                      {/* Route Summary */}
                      <Card className="border border-gray-200">
                        <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6 !pb-0">
                          <CardTitle className="text-base md:text-lg">Route Information</CardTitle>
                          <Button variant="ghost" size="sm" onClick={() => goToStep(1)} className="text-xs md:text-sm">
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
                        <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6 !pb-0">
                          <CardTitle className="text-base md:text-lg">Vehicle Information</CardTitle>
                          <Button variant="ghost" size="sm" onClick={() => goToStep(2)} className="text-xs md:text-sm">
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
                      {(standardFormData.specialInstructions ||
                        standardFormData.expeditedService ||
                        standardFormData.insuranceRequired) && (
                        <Card className="border border-gray-200">
                          <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6">
                            <CardTitle className="text-base md:text-lg">Additional Information</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => goToStep(3)} className="text-xs md:text-sm">
                              Edit
                            </Button>
                          </CardHeader>
                          <CardContent className="space-y-2 md:space-y-3 p-4 md:p-6">
                            {standardFormData.specialInstructions && (
                              <div>
                                <p className="font-medium text-gray-900 text-xs md:text-sm">Special Instructions:</p>
                                <p className="text-xs md:text-sm text-gray-600">{standardFormData.specialInstructions}</p>
                              </div>
                            )}
                            {standardFormData.expeditedService && (
                              <div className="flex items-center text-xs md:text-sm text-gray-600">
                                <CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-2 text-green-600" />
                                Expedited Service Requested
                              </div>
                            )}
                            {standardFormData.insuranceRequired && (
                              <div className="flex items-center text-xs md:text-sm text-gray-600">
                                <CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-2 text-green-600" />
                                Additional Insurance Coverage Requested
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}
                    </div>

                  </div>
                )}
              </CardContent>
            </Card>

            {/* Navigation Buttons */}
            <div className="flex justify-between gap-3">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center bg-transparent text-xs md:text-sm"
              >
                <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                <span className="hidden sm:inline">Previous</span>
                <span className="sm:hidden">Prev</span>
              </Button>

              {currentStep < 4 ? (
                <Button onClick={nextStep} className="bg-blue-600 hover:bg-blue-700 text-white flex items-center text-xs md:text-sm">
                  <span className="hidden sm:inline">Next</span>
                  <span className="sm:hidden">Next</span>
                  <ArrowRight className="h-3 w-3 md:h-4 md:w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleStandardSubmit}
                  disabled={isSubmitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center text-xs md:text-sm min-w-[120px] md:min-w-[200px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3 w-3 md:h-4 md:w-4 mr-2 animate-spin" />
                      <span className="hidden sm:inline">Submitting...</span>
                      <span className="sm:hidden">Submit</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">Submit Quote Request</span>
                      <span className="sm:hidden">Submit</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          </>
        )}

        {/* Bulk Upload Tab */}
        {activeTab === "bulk" && (
          <div className="space-y-4 md:space-y-6">
            <Card className="card">
              <CardContent className="p-6 md:p-8 text-center">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Bulk Upload coming soon</h2>
                <p className="text-sm md:text-base text-gray-600">This feature will be available shortly.</p>
              </CardContent>
            </Card>
            <div className="hidden">
            {/* Upload Phase */}
            {bulkPhase === "upload" && (
              <>
                {/* Hero Section */}
                <Card className="card">
                  <CardContent className="p-6 md:p-8 text-center">
                    <div className="bg-blue-100 p-3 md:p-4 rounded-full w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 flex items-center justify-center">
                      <Upload className="h-6 w-6 md:h-8 md:w-8 text-blue-600" />
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Bulk Upload coming soon</h2>
                    <p className="text-sm md:text-base text-gray-600 max-w-2xl mx-auto px-4">
                      Upload multiple release forms and let our AI extract vehicle details, pickup locations, and
                      contact information to generate optimized transport quotes.
                    </p>
                  </CardContent>
                </Card>

                {/* Upload Area */}
                <Card className="card">
                  <CardContent className="p-4 md:p-8">
                    <div
                      className="border-2 border-dashed border-gray-300 rounded-lg p-6 md:p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
                      onDrop={(e) => {
                        e.preventDefault()
                        handleFileUpload(e.dataTransfer.files)
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onClick={() => document.getElementById("bulk-file-upload")?.click()}
                    >
                      <input
                        type="file"
                        id="bulk-file-upload"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e.target.files)}
                      />
                      <Upload className="h-8 w-8 md:h-12 md:w-12 text-gray-400 mx-auto mb-3 md:mb-4" />
                      <h3 className="text-base md:text-lg font-medium text-gray-900 mb-2">
                        Drop release forms here or click to upload
                      </h3>
                      <p className="text-sm md:text-base text-gray-500 mb-3 md:mb-4 px-4">Support PDF, JPG, PNG files • Up to 50 files</p>
                      <Button variant="outline" className="mx-auto bg-transparent text-xs md:text-sm">
                        Choose Files
                      </Button>
                    </div>

                    {/* File List */}
                    {uploadedFiles.length > 0 && (
                      <div className="mt-6">
                        <h4 className="text-xs md:text-sm font-medium text-gray-900 mb-2 md:mb-3">
                          Uploaded Files ({uploadedFiles.length})
                        </h4>
                        <div className="space-y-2 max-h-48 md:max-h-60 overflow-y-auto">
                          {uploadedFiles.map((file) => (
                            <div key={file.id} className="flex items-center justify-between p-2 md:p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center space-x-2 md:space-x-3 min-w-0">
                                {file.type === "pdf" ? (
                                  <FileText className="h-4 w-4 md:h-5 md:w-5 text-red-500 flex-shrink-0" />
                                ) : (
                                  <ImageIcon className="h-4 w-4 md:h-5 md:w-5 text-blue-500 flex-shrink-0" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs md:text-sm font-medium text-gray-900 truncate">{file.name}</p>
                                  <p className="text-xs text-gray-500">{file.size}</p>
                                </div>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => removeUploadedFile(file.id)}>
                                <X className="h-3 w-3 md:h-4 md:w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Info Box */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4 mt-4 md:mt-6">
                      <div className="flex items-start space-x-2 md:space-x-3">
                        <Info className="h-4 w-4 md:h-5 md:w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="text-xs md:text-sm font-medium text-blue-900">AI Processing Features</h4>
                          <ul className="text-xs md:text-sm text-blue-700 mt-1 space-y-1">
                            <li>• Automatically extracts vehicle details (VIN, year, make, model)</li>
                            <li>• Identifies pickup locations and contact information</li>
                            <li>• Groups vehicles by proximity for optimized routing</li>
                            <li>• Generates separate quotes for each logical group</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Process Button */}
                    <div className="mt-4 md:mt-6 text-center">
                      <Button
                        onClick={handleProcessReleaseforms}
                        disabled={uploadedFiles.length === 0}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 md:px-8 text-xs md:text-sm w-full sm:w-auto"
                      >
                        <span className="hidden sm:inline">Process Release Forms ({uploadedFiles.length})</span>
                        <span className="sm:hidden">Process Files ({uploadedFiles.length})</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Processing Phase */}
            {bulkPhase === "processing" && (
              <Card className="card">
                <CardContent className="p-6 md:p-12 text-center">
                  <div className="bg-blue-100 p-3 md:p-4 rounded-full w-12 h-12 md:w-16 md:h-16 mx-auto mb-4 md:mb-6 flex items-center justify-center">
                    <Loader2 className="h-6 w-6 md:h-8 md:w-8 text-blue-600 animate-spin" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6">Processing Release Forms</h2>

                  <div className="space-y-3 md:space-y-4 max-w-md mx-auto">
                    {processingSteps.map((step, index) => (
                      <div key={index} className="flex items-center space-x-2 md:space-x-3">
                        <div
                          className={`w-5 h-5 md:w-6 md:h-6 rounded-full flex items-center justify-center ${
                            index < processingStep
                              ? "bg-green-600 text-white"
                              : index === processingStep
                                ? "bg-blue-600 text-white"
                                : "bg-gray-200 text-gray-400"
                          }`}
                        >
                          {index < processingStep ? (
                            <CheckCircle className="h-3 w-3 md:h-4 md:w-4" />
                          ) : index === processingStep ? (
                            <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin" />
                          ) : (
                            <span className="text-xs">{index + 1}</span>
                          )}
                        </div>
                        <span className={`text-xs md:text-sm ${index <= processingStep ? "text-gray-900" : "text-gray-400"}`}>
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Review Phase */}
            {bulkPhase === "review" && (
              <>
                <Card className="card">
                  <CardContent className="p-4 md:p-6">
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6">
                      Review Extracted Data & Set Delivery Options
                    </h2>

                    <div className="space-y-4 md:space-y-6 mb-6 md:mb-8">
                      {extractedData.map((data) => {
                        const deliveryOption = vehicleDeliveryOptions[data.id] || { useRegisteredAddress: true }

                        return (
                          <Card key={data.id} className="border border-gray-200">
                            <CardContent className="p-4 md:p-6">
                              <div className="flex items-start justify-between mb-3 md:mb-4">
                                <div className="flex items-center space-x-2 min-w-0">
                                  <FileText className="h-3 w-3 md:h-4 md:w-4 text-gray-500 flex-shrink-0" />
                                  <span className="text-xs md:text-sm font-medium text-gray-900 truncate">{data.fileName}</span>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => handleEditVehicle(data.id)}>
                                  <Edit className="h-3 w-3 md:h-4 md:w-4" />
                                </Button>
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                                {/* Vehicle & Pickup Info */}
                                <div className="space-y-3 md:space-y-4">
                                  <div>
                                    <p className="font-medium text-gray-700 mb-1 text-xs md:text-sm">Vehicle Details</p>
                                    <p className="text-gray-900 font-medium text-sm md:text-base">
                                      {data.vehicle.year} {data.vehicle.make} {data.vehicle.model}
                                    </p>
                                    <p className="text-xs text-gray-500 break-all">VIN: {data.vehicle.vin}</p>
                                  </div>

                                  <div>
                                    <p className="font-medium text-gray-700 mb-1 text-xs md:text-sm">Pickup Location</p>
                                    <p className="text-gray-600 text-xs md:text-sm break-words">{data.pickup.address}</p>
                                    <p className="text-xs text-gray-500">
                                      {data.pickup.contact} • {data.pickup.phone}
                                    </p>
                                  </div>
                                </div>

                                {/* Delivery Options */}
                                <div className="space-y-3 md:space-y-4">
                                  <div>
                                    <p className="font-medium text-gray-700 mb-2 md:mb-3 text-xs md:text-sm">Delivery Options</p>
                                    <RadioGroup
                                      value={deliveryOption.useRegisteredAddress ? "registered" : "custom"}
                                      onValueChange={(value) => {
                                        setVehicleDeliveryOptions((prev) => ({
                                          ...prev,
                                          [data.id]: {
                                            ...prev[data.id],
                                            useRegisteredAddress: value === "registered",
                                          },
                                        }))
                                      }}
                                    >
                                      <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="registered" id={`registered-${data.id}`} />
                                        <Label htmlFor={`registered-${data.id}`} className="text-xs md:text-sm">
                                          Use my registered address
                                        </Label>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="custom" id={`custom-${data.id}`} />
                                        <Label htmlFor={`custom-${data.id}`} className="text-xs md:text-sm">
                                          Deliver to different address
                                        </Label>
                                      </div>
                                    </RadioGroup>
                                  </div>

                                  {/* Registered Address Display */}
                                  {deliveryOption.useRegisteredAddress && (
                                    <div className="bg-blue-50 border border-blue-200 p-2 md:p-3 rounded-lg">
                                      <p className="font-medium text-blue-900 text-xs md:text-sm">Smith Auto Dealership</p>
                                      <p className="text-blue-700 text-xs md:text-sm break-words">456 Oak Street, Toronto, ON M5V 2T6</p>
                                      <p className="text-blue-600 text-xs break-words">John Smith • (416) 555-0123</p>
                                    </div>
                                  )}

                                  {/* Custom Address Form */}
                                  {!deliveryOption.useRegisteredAddress && (
                                    <div className="space-y-2 md:space-y-3">
                                      <div className="grid grid-cols-1 gap-2 md:gap-3">
                                        <Input
                                          placeholder="Street Address"
                                          value={deliveryOption.customAddress?.street || ""}
                                          onChange={(e) => {
                                            setVehicleDeliveryOptions((prev) => ({
                                              ...prev,
                                              [data.id]: {
                                                ...prev[data.id],
                                                customAddress: {
                                                  ...prev[data.id]?.customAddress,
                                                  street: e.target.value,
                                                },
                                              },
                                            }))
                                          }}
                                          className="text-xs md:text-sm"
                                        />
                                        <div className="grid grid-cols-2 gap-2">
                                          <Input
                                            placeholder="City"
                                            value={deliveryOption.customAddress?.city || ""}
                                            onChange={(e) => {
                                              setVehicleDeliveryOptions((prev) => ({
                                                ...prev,
                                                [data.id]: {
                                                  ...prev[data.id],
                                                  customAddress: {
                                                    ...prev[data.id]?.customAddress,
                                                    city: e.target.value,
                                                  },
                                                },
                                              }))
                                            }}
                                            className="text-xs md:text-sm"
                                          />
                                          <Input
                                            placeholder="State/Province"
                                            value={deliveryOption.customAddress?.state || ""}
                                            onChange={(e) => {
                                              setVehicleDeliveryOptions((prev) => ({
                                                ...prev,
                                                [data.id]: {
                                                  ...prev[data.id],
                                                  customAddress: {
                                                    ...prev[data.id]?.customAddress,
                                                    state: e.target.value,
                                                  },
                                                },
                                              }))
                                            }}
                                            className="text-xs md:text-sm"
                                          />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                          <Input
                                            placeholder="ZIP/Postal Code"
                                            value={deliveryOption.customAddress?.zip || ""}
                                            onChange={(e) => {
                                              setVehicleDeliveryOptions((prev) => ({
                                                ...prev,
                                                [data.id]: {
                                                  ...prev[data.id],
                                                  customAddress: {
                                                    ...prev[data.id]?.customAddress,
                                                    zip: e.target.value,
                                                  },
                                                },
                                              }))
                                            }}
                                            className="text-xs md:text-sm"
                                          />
                                          <Input
                                            placeholder="Contact Name"
                                            value={deliveryOption.customAddress?.contactName || ""}
                                            onChange={(e) => {
                                              setVehicleDeliveryOptions((prev) => ({
                                                ...prev,
                                                [data.id]: {
                                                  ...prev[data.id],
                                                  customAddress: {
                                                    ...prev[data.id]?.customAddress,
                                                    contactName: e.target.value,
                                                  },
                                                },
                                              }))
                                            }}
                                            className="text-xs md:text-sm"
                                          />
                                        </div>
                                        <Input
                                          placeholder="Contact Phone"
                                          value={deliveryOption.customAddress?.phone || ""}
                                          onChange={(e) => {
                                            const value = e.target.value.replace(/\D/g, '')
                                            if (value.length <= 15) {
                                              setVehicleDeliveryOptions((prev) => ({
                                                ...prev,
                                                [data.id]: {
                                                  ...prev[data.id],
                                                  customAddress: {
                                                    ...prev[data.id]?.customAddress,
                                                    phone: value,
                                                  },
                                                },
                                              }))
                                            }
                                          }}
                                          className="text-xs md:text-sm"
                                          maxLength={15}
                                        />
                                      </div>

                                      <div className="flex flex-col sm:flex-row gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="text-xs bg-transparent"
                                          onClick={() => handleShowAddCustomAddress(data.id)}
                                        >
                                          <Plus className="h-3 w-3 mr-1" />
                                          <span className="hidden sm:inline">Add Custom Address</span>
                                          <span className="sm:hidden">Add Address</span>
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="text-xs bg-transparent"
                                          onClick={() => handleShowAddressBook(data.id)}
                                        >
                                          Address Book
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                            {editingVehicle === data.id && (
                              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                                <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto">
                                  <h3 className="text-lg font-semibold mb-4">Edit Extracted Data</h3>
                                  <div className="space-y-6">
                                    {/* Vehicle Details Section */}
                                    <div>
                                      <h4 className="text-md font-medium text-gray-900 mb-3">Vehicle Details</h4>
                                      <div className="space-y-3">
                                        <div>
                                          <Label className="text-sm font-medium">VIN Number</Label>
                                          <Input
                                            value={data.vehicle.vin}
                                            onChange={(e) => {
                                              const updatedData = { vehicle: { ...data.vehicle, vin: e.target.value } }
                                              setExtractedData((prev) =>
                                                prev.map((item) =>
                                                  item.id === data.id ? { ...item, ...updatedData } : item,
                                                ),
                                              )
                                            }}
                                            maxLength={17}
                                            placeholder="17-character VIN"
                                          />
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                          <div>
                                            <Label className="text-sm font-medium">Year</Label>
                                            <Input
                                              value={data.vehicle.year}
                                              onChange={(e) => {
                                                const updatedData = {
                                                  vehicle: { ...data.vehicle, year: e.target.value },
                                                }
                                                setExtractedData((prev) =>
                                                  prev.map((item) =>
                                                    item.id === data.id ? { ...item, ...updatedData } : item,
                                                  ),
                                                )
                                              }}
                                              placeholder="Year"
                                            />
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium">Make</Label>
                                            <Input
                                              value={data.vehicle.make}
                                              onChange={(e) => {
                                                const updatedData = {
                                                  vehicle: { ...data.vehicle, make: e.target.value },
                                                }
                                                setExtractedData((prev) =>
                                                  prev.map((item) =>
                                                    item.id === data.id ? { ...item, ...updatedData } : item,
                                                  ),
                                                )
                                              }}
                                              placeholder="Make"
                                            />
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium">Model</Label>
                                            <Input
                                              value={data.vehicle.model}
                                              onChange={(e) => {
                                                const updatedData = {
                                                  vehicle: { ...data.vehicle, model: e.target.value },
                                                }
                                                setExtractedData((prev) =>
                                                  prev.map((item) =>
                                                    item.id === data.id ? { ...item, ...updatedData } : item,
                                                  ),
                                                )
                                              }}
                                              placeholder="Model"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Pickup Location Section */}
                                    <div>
                                      <h4 className="text-md font-medium text-gray-900 mb-3">Pickup Location</h4>
                                      <div className="space-y-3">
                                        <div>
                                          <Label className="text-sm font-medium">Address</Label>
                                          <Textarea
                                            value={data.pickup.address}
                                            onChange={(e) => {
                                              const updatedData = {
                                                pickup: { ...data.pickup, address: e.target.value },
                                              }
                                              setExtractedData((prev) =>
                                                prev.map((item) =>
                                                  item.id === data.id ? { ...item, ...updatedData } : item,
                                                ),
                                              )
                                            }}
                                            placeholder="Full pickup address"
                                            rows={2}
                                          />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                          <div>
                                            <Label className="text-sm font-medium">Contact Name</Label>
                                            <Input
                                              value={data.pickup.contact}
                                              onChange={(e) => {
                                                const updatedData = {
                                                  pickup: { ...data.pickup, contact: e.target.value },
                                                }
                                                setExtractedData((prev) =>
                                                  prev.map((item) =>
                                                    item.id === data.id ? { ...item, ...updatedData } : item,
                                                  ),
                                                )
                                              }}
                                              placeholder="Contact person"
                                            />
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium">Phone Number</Label>
                                            <Input
                                              value={data.pickup.phone}
                                              onChange={(e) => {
                                                const updatedData = {
                                                  pickup: { ...data.pickup, phone: e.target.value },
                                                }
                                                setExtractedData((prev) =>
                                                  prev.map((item) =>
                                                    item.id === data.id ? { ...item, ...updatedData } : item,
                                                  ),
                                                )
                                              }}
                                              placeholder="Phone number"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* File Information */}
                                    <div className="bg-gray-50 p-3 rounded-lg">
                                      <p className="text-sm font-medium text-gray-700">Source Document</p>
                                      <p className="text-sm text-gray-600">{data.fileName}</p>
                                    </div>
                                  </div>
                                  <div className="flex justify-end space-x-2 mt-6">
                                    <Button variant="outline" onClick={() => setEditingVehicle(null)}>
                                      Cancel
                                    </Button>
                                    <Button
                                      onClick={() => setEditingVehicle(null)}
                                      className="bg-blue-600 hover:bg-blue-700 text-white"
                                    >
                                      Save Changes
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                            {showAddressBook === data.id && (
                              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                                <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
                                  <h3 className="text-lg font-semibold mb-4">Select Saved Address</h3>
                                  <div className="space-y-3 max-h-60 overflow-y-auto">
                                    {savedAddresses.map((address) => (
                                      <div
                                        key={address.id}
                                        className="border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                                        onClick={() => handleSelectAddress(data.id, address)}
                                      >
                                        <p className="font-medium text-sm">{address.name}</p>
                                        <p className="text-sm text-gray-600">{address.address}</p>
                                        <p className="text-xs text-gray-500">
                                          {address.contact} • {address.phone}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="flex justify-end mt-4">
                                    <Button variant="outline" onClick={() => setShowAddressBook(null)}>
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Card>
                        )
                      })}
                    </div>

                    {/* Smart Grouping Preview */}
                    <Card className="border border-blue-200 bg-blue-50 mb-6">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
                          <Info className="h-5 w-5 mr-2" />
                          Quote Grouping Preview
                        </h3>

                        {(() => {
                          // Calculate groupings based on pickup + delivery combinations
                          const groups = extractedData.reduce(
                            (acc, data) => {
                              const deliveryOption = vehicleDeliveryOptions[data.id] || { useRegisteredAddress: true }
                              const deliveryKey = deliveryOption.useRegisteredAddress
                                ? "Smith Auto Dealership, Toronto, ON"
                                : deliveryOption.customAddress?.street
                                  ? `${deliveryOption.customAddress.street}, ${deliveryOption.customAddress.city}`
                                  : "Custom Address (Incomplete)"

                              const groupKey = `${data.pickup.address}|${deliveryKey}`

                              if (!acc[groupKey]) {
                                acc[groupKey] = {
                                  pickup: data.pickup.address,
                                  delivery: deliveryKey,
                                  vehicles: [],
                                }
                              }

                              acc[groupKey].vehicles.push(
                                `${data.vehicle.year} ${data.vehicle.make} ${data.vehicle.model}`,
                              )
                              return acc
                            },
                            {} as Record<string, { pickup: string; delivery: string; vehicles: string[] }>,
                          )

                          const groupCount = Object.keys(groups).length

                          return (
                            <div className="space-y-4">
                              <p className="text-blue-800 font-medium">
                                This will create <span className="font-bold">{groupCount}</span> separate quote
                                {groupCount !== 1 ? "s" : ""} based on your delivery preferences:
                              </p>

                              <div className="space-y-3">
                                {Object.entries(groups).map(([key, group], index) => (
                                  <div key={key} className="bg-white border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-start justify-between mb-2">
                                      <h4 className="font-medium text-gray-900">
                                        Quote #{index + 1}: {group.pickup.split(",")[0]} →{" "}
                                        {group.delivery.split(",")[0]}
                                      </h4>
                                      <Badge variant="secondary" className="text-xs">
                                        {group.vehicles.length} vehicle{group.vehicles.length !== 1 ? "s" : ""}
                                      </Badge>
                                    </div>
                                    <div className="text-sm text-gray-600 mb-2">
                                      <MapPin className="h-4 w-4 inline mr-1" />
                                      {group.pickup} → {group.delivery}
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {group.vehicles.map((vehicle, vIndex) => (
                                        <Badge key={vIndex} variant="outline" className="text-xs">
                                          {vehicle}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        })()}
                      </CardContent>
                    </Card>

                    <div className="text-center">
                      <Button 
                        onClick={handleGenerateQuotes} 
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8"
                        disabled={isGeneratingQuotes}
                      >
                        {isGeneratingQuotes ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Generating Quotes...
                          </>
                        ) : (
                          'Generate Quotes'
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Summary Phase */}
            {bulkPhase === "summary" && (
              <>
                <Card className="card">
                  <CardContent className="p-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Quote Summary & Booking Options</h2>
                    <p className="text-gray-600 mb-8">Review available quotes and processing status</p>

                    {/* Summary Statistics Box */}
                    <Card className="border border-blue-200 bg-blue-50 mb-8">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
                          <Info className="h-5 w-5 mr-2" />
                          Summary: {generatedQuotes.length + 1} transport requests processed
                        </h3>
                        <div className="space-y-2 text-blue-800">
                          <p className="flex items-center">
                            <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                            {generatedQuotes.length} quotes ready for booking ($
                            {generatedQuotes.reduce((sum, q) => sum + q.estimatedPrice, 0).toLocaleString()} total)
                          </p>
                          <p className="flex items-center">
                            <Clock className="h-4 w-4 mr-2 text-blue-600" />1 quote being processed
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Quote Cards - Same spacing as review step */}
                    <div className="space-y-6 mb-8">
                      {/* Available Quote Cards */}
                      {generatedQuotes.map((quote, index) => (
                        <Card key={quote.id} className="border border-gray-200">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center space-x-2">
                                <CheckCircle className="h-5 w-5 text-green-600" />
                                <span className="text-sm font-medium text-green-800">
                                  Quote Available - Ready to Book
                                </span>
                              </div>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {/* Quote Details */}
                              <div className="space-y-4">
                                <div>
                                  <p className="font-medium text-gray-700 mb-1">
                                    Quote #{index + 1}: {quote.pickupLocation.split(",")[0]} →{" "}
                                    {quote.deliveryLocation.split(",")[0]}
                                  </p>
                                  <p className="text-gray-900 font-medium">
                                    {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                                  </p>
                                  <p className="text-xs text-gray-500">ID: {quote.quoteNumber}</p>
                                </div>

                                <div>
                                  <p className="font-medium text-gray-700 mb-1">Route Details</p>
                                  <div className="text-gray-600 text-sm mb-2">
                                    <div className="flex items-center mb-1">
                                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                                      <span className="text-xs">{quote.pickupLocation}</span>
                                    </div>
                                    <div className="flex items-center">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                                      <span className="text-xs">{quote.deliveryLocation}</span>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {quote.vehicles.map((vehicle, vIndex) => (
                                      <Badge key={vIndex} variant="outline" className="text-xs">
                                        {vehicle.year} {vehicle.make} {vehicle.model}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Quote Actions */}
                              <div className="space-y-4">
                                <div>
                                  <p className="font-medium text-gray-700 mb-3">Quote Information</p>
                                  <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="font-medium text-green-900 text-lg flex items-center">
                                        <DollarSign className="h-4 w-4 mr-1 text-green-600" />$
                                        {quote.estimatedPrice.toLocaleString()} CAD
                                      </span>
                                      <Badge className="bg-green-100 text-green-800">Ready</Badge>
                                    </div>
                                    <p className="text-green-700 text-sm mb-1 flex items-center">
                                      <Calendar className="h-4 w-4 mr-1 text-gray-500" />
                                      Valid until: July 30, 2025
                                    </p>
                                    <p className="text-green-600 text-xs flex items-center">
                                      <CheckCircle className="h-4 w-4 mr-1 text-blue-600" />
                                      Based on previous accepted quote
                                    </p>
                                  </div>
                                </div>

                                <div className="space-y-3">
                                  <Button
                                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                                    onClick={() => handleBookNow(quote.id, quote.estimatedPrice)}
                                    disabled={isBookingOrder === quote.id}
                                  >
                                    {isBookingOrder === quote.id ? (
                                      <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Booking...
                                      </>
                                    ) : (
                                      `Book Now - $${quote.estimatedPrice.toLocaleString()}`
                                    )}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                    onClick={() => handleRequestNewQuote(quote.id)}
                                    disabled={isRequestingQuote === quote.id}
                                  >
                                    {isRequestingQuote === quote.id ? (
                                      <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Requesting...
                                      </>
                                    ) : (
                                      "Request New Quote"
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}

                      {/* Processing Quote Card */}
                      <Card className="border border-gray-200">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-2">
                              <Clock className="h-5 w-5 text-blue-600" />
                              <span className="text-sm font-medium text-blue-800">Processing Your Quote</span>
                            </div>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Processing Details */}
                            <div className="space-y-4">
                              <div>
                                <p className="font-medium text-gray-700 mb-1">
                                  Quote #3: Montreal Depot → Custom Address
                                </p>
                                <p className="text-gray-900 font-medium">1 vehicle</p>
                                <p className="text-xs text-gray-500">ID: Q-2025-789012</p>
                              </div>

                              <div>
                                <p className="font-medium text-gray-700 mb-1">Route Details</p>
                                <div className="text-gray-600 text-sm mb-2">
                                  <div className="flex items-center mb-1">
                                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                                    <span className="text-xs">456 Dealer Blvd, Montreal, QC H3B 2Y7</span>
                                  </div>
                                  <div className="flex items-center">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                                    <span className="text-xs">[Custom Address]</span>
                                  </div>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  2023 Toyota Camry
                                </Badge>
                              </div>
                            </div>

                            {/* Processing Status */}
                            <div className="space-y-4">
                              <div>
                                <p className="font-medium text-gray-700 mb-3">Processing Status</p>
                                <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                                  <div className="space-y-2">
                                    <p className="text-blue-900 text-sm font-medium flex items-center">
                                      <FileText className="h-4 w-4 mr-1 text-blue-600" />
                                      Status: Quote being prepared
                                    </p>
                                    <p className="text-blue-700 text-sm flex items-center">
                                      <Clock className="h-4 w-4 mr-1 text-gray-500" />
                                      Estimate: 1-2 hours
                                    </p>
                                    <p className="text-blue-600 text-xs flex items-center">
                                      <Info className="h-4 w-4 mr-1 text-blue-600" />
                                      You'll be notified when ready
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-3">
                                <Button
                                  variant="outline"
                                  className="w-full border-blue-300 text-blue-700 hover:bg-blue-100 bg-transparent"
                                  onClick={handleViewInQuotesSection}
                                >
                                  View in Quotes Section
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Bottom Actions - Same positioning as review step */}
                    <div className="text-center">
                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Button variant="outline" onClick={handleUploadMoreFiles} className="px-8 bg-transparent">
                          <Upload className="h-4 w-4 mr-2" />
                          Upload More Files
                        </Button>
                        <Button onClick={handleGoToDashboard} className="bg-blue-600 hover:bg-blue-700 text-white px-8">
                          Go to Dashboard
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
            {/* Quotes Generated Phase */}
            {bulkPhase === "quotes" && (
              <>
                <Card className="card">
                  <CardContent className="p-8 text-center">
                    <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <Truck className="h-8 w-8 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Optimized Quotes Generated</h2>
                    <p className="text-gray-600">
                      We've created {generatedQuotes.length} route-optimized quote
                      {generatedQuotes.length !== 1 ? "s" : ""} based on your delivery preferences
                    </p>
                  </CardContent>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {generatedQuotes.map((quote, index) => (
                      <Card key={quote.id} className="border border-gray-200">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                Quote #{index + 1}: {quote.pickupLocation.split(",")[0]} →
                                {quote.deliveryLocation.split(",")[0]}
                              </h3>
                              <p className="text-sm text-gray-600">
                                {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">ID: {quote.quoteNumber}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-green-600">
                                ${quote.estimatedPrice.toLocaleString()}
                              </p>
                              <p className="text-xs text-gray-500">Route Optimized</p>
                            </div>
                          </div>

                          <div className="space-y-3 mb-4">
                            <div>
                              <p className="text-sm font-medium text-gray-700">Complete Route</p>
                              <div className="bg-gray-50 p-3 rounded-lg">
                                <div className="flex items-start text-sm text-gray-600">
                                  <div className="flex-shrink-0 w-4 h-4 bg-green-500 rounded-full mt-0.5 mr-2"></div>
                                  <div className="flex-1">
                                    <p className="font-medium text-gray-900">Pickup</p>
                                    <p className="text-xs">{quote.pickupLocation}</p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-center py-2">
                                  <div className="w-px h-6 bg-gray-300"></div>
                                </div>
                                <div className="flex items-start text-sm text-gray-600">
                                  <div className="flex-shrink-0 w-4 h-4 bg-blue-500 rounded-full mt-0.5 mr-2"></div>
                                  <div className="flex-1">
                                    <p className="font-medium text-gray-900">Delivery</p>
                                    <p className="text-xs">{quote.deliveryLocation}</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-2">Vehicles on this Route</p>
                              <div className="flex flex-wrap gap-1">
                                {quote.vehicles.map((vehicle, vIndex) => (
                                  <Badge key={vIndex} variant="secondary" className="text-xs">
                                    {vehicle.year} {vehicle.make} {vehicle.model}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex space-x-2">
                            <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white">Accept Quote</Button>
                            <Button variant="outline" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <div className="text-center mt-8">
                    <Button onClick={resetBulkUpload} variant="outline" className="px-8 bg-transparent">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload More Release Forms
                    </Button>
                  </div>
                </Card>
              </>
            )}
            </div>
          </div>
        )}
      </div>
      {/* Booking Confirmation Modal */}
      {showBookingConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 text-center">
            <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Order Booked Successfully!</h3>
            <p className="text-gray-600 mb-4">
              Your transport order has been confirmed. You'll receive pickup details within 24 hours.
            </p>
            <Button onClick={() => setShowBookingConfirmation(null)}>Close</Button>
          </div>
        </div>
      )}

      {/* Quote Request Confirmation Modal */}
      {showQuoteRequestConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 text-center">
            <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">New Quote Requested!</h3>
            <p className="text-gray-600 mb-4">We'll send you updated quotes within 2-4 hours.</p>
            <Button onClick={() => setShowQuoteRequestConfirmation(null)}>Close</Button>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
