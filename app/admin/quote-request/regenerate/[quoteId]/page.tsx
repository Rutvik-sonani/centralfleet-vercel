"use client"

import { useState, useEffect, useRef } from "react"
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
  ChevronDown,
  BookOpen,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createAdminQuote } from "@/lib/api/quotes"
import { getQuote, transformQuoteForUI } from "@/lib/api/quotes"
import { useAuth } from "@/contexts/auth-context"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import GoogleMapsAutocompleteWithSaved from "@/components/ui/google-maps-autocomplete-with-saved"
import UserSearchDropdown from "@/components/ui/user-search-dropdown"
import { useToast } from "@/hooks/use-toast"
import { VinScanButton } from "@/components/admin/vin-barcode-scanner"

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

const years = Array.from({ length: 26 }, (_, i) => (2025 - i).toString())

// Searchable Dropdown Component
interface SearchableDropdownProps {
  options: string[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  className?: string
  error?: boolean
  validationType?: 'year' | 'text' | 'none'
  maxLength?: number
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder,
  className = "",
  error = false,
  validationType = 'none',
  maxLength
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [inputValue, setInputValue] = useState(value)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filter options based on search term
  const filteredOptions = options.filter(option =>
    option.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)
    setSearchTerm(newValue)
    
    // For year validation
    if (validationType === 'year') {
      const yearRegex = /^\d{0,4}$/
      if (yearRegex.test(newValue)) {
        onChange(newValue)
      }
    } else if (validationType === 'text') {
      if (!maxLength || newValue.length <= maxLength) {
        onChange(newValue)
      }
    } else {
      onChange(newValue)
    }
    
    setIsOpen(true)
  }

  // Handle option selection
  const handleOptionSelect = (option: string) => {
    setInputValue(option)
    onChange(option)
    setSearchTerm("")
    setIsOpen(false)
    inputRef.current?.blur()
  }

  // Handle input focus
  const handleInputFocus = () => {
    setSearchTerm("")
    setIsOpen(true)
  }

  // Handle input blur
  const handleInputBlur = () => {
    setTimeout(() => {
      setIsOpen(false)
      setSearchTerm("")
    }, 200)
  }

  // Update input value when prop value changes
  useEffect(() => {
    setInputValue(value)
  }, [value])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearchTerm("")
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div className="relative">
        <input
          ref={inputRef}
          className={`flex w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm h-9 sm:h-10 pr-10 ${
            error ? 'border-red-500 focus-visible:ring-red-500' : ''
          }`}
          placeholder={placeholder}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          autoComplete="off"
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded"
          onClick={() => {
            setIsOpen(!isOpen)
            if (!isOpen) {
              setSearchTerm(inputValue)
              inputRef.current?.focus()
            }
          }}
        >
          <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
      
      {isOpen && filteredOptions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredOptions.map((option, index) => (
            <button
              key={`${option}-${index}`}
              type="button"
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
              onClick={() => handleOptionSelect(option)}
              onMouseDown={(e) => e.preventDefault()}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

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
  const quoteId = params?.quoteId as string
  const { user, isLoading: isAuthLoading } = useAuth()
  const { toast } = useToast()
  
  // Main state
  const [standardFormData, setStandardFormData] = useState<StandardFormData>(initialStandardFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [newQuoteRequestId, setNewQuoteRequestId] = useState("")
  const [isLoadingQuote, setIsLoadingQuote] = useState(true)
  const [originalQuote, setOriginalQuote] = useState<any>(null)
  const hasFieldErrors = Object.entries(errors).some(([key, value]) => key !== "submit" && Boolean(value))
  
  // VIN Lookup state
  const [vinLookupLoading, setVinLookupLoading] = useState<Record<string, boolean>>({})

  // Address loading state
  const [isLoadingAddressData, setIsLoadingAddressData] = useState(false)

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

  const formatPhoneNumber = (phone: string): string => {
    const cleaned = phone.replace(/\D/g, '')
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
    }
    return phone
  }

  // Form validation function
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Customer validation
    if (!standardFormData.selectedUser) {
      newErrors.selectedUser = "Please select a customer"
    }

        // Pickup validation
        if (!validateRequired(standardFormData.pickupAddress)) {
          newErrors.pickupAddress = "Pickup address is required"
        } else if (!validateMinLength(standardFormData.pickupAddress, 10)) {
          newErrors.pickupAddress = "Pickup address must be at least 10 characters"
        }
        
        // Contact name is optional, phone is required
        if (standardFormData.pickupContactName && !validateMinLength(standardFormData.pickupContactName, 2)) {
          newErrors.pickupContactName = "Pickup contact name must be at least 2 characters"
        }
        
        if (!validateRequired(standardFormData.pickupContactPhone)) {
          newErrors.pickupContactPhone = "Pickup phone is required"
        } else if (!validatePhoneNumber(standardFormData.pickupContactPhone)) {
          newErrors.pickupContactPhone = "Please enter a valid phone number (10-15 digits)"
        }

    // Delivery validation
        if (!validateRequired(standardFormData.deliveryAddress)) {
          newErrors.deliveryAddress = "Delivery address is required"
        } else if (!validateMinLength(standardFormData.deliveryAddress, 10)) {
          newErrors.deliveryAddress = "Delivery address must be at least 10 characters"
        }
        
        // Contact name is optional, phone is required
        if (standardFormData.deliveryContactName && !validateMinLength(standardFormData.deliveryContactName, 2)) {
          newErrors.deliveryContactName = "Delivery contact name must be at least 2 characters"
        }
        
        if (!validateRequired(standardFormData.deliveryContactPhone)) {
          newErrors.deliveryContactPhone = "Drop-off phone is required"
        } else if (!validatePhoneNumber(standardFormData.deliveryContactPhone)) {
          newErrors.deliveryContactPhone = "Please enter a valid phone number (10-15 digits)"
        }

    // Vehicle validation
    standardFormData.vehicles.forEach((vehicle, index) => {
      if (!validateRequired(vehicle.vin)) {
        newErrors[`vehicle_${index}_vin`] = "VIN is required"
      } else if (!validateVIN(vehicle.vin!)) {
        newErrors[`vehicle_${index}_vin`] = "Please enter a valid 17-character VIN"
      }
      
      if (!validateRequired(vehicle.year)) {
        newErrors[`vehicle_${index}_year`] = "Year is required"
      }
      
      if (!validateRequired(vehicle.make)) {
        newErrors[`vehicle_${index}_make`] = "Make is required"
      }
      
      if (!validateRequired(vehicle.model)) {
        newErrors[`vehicle_${index}_model`] = "Model is required"
      }
      
      if (!vehicle.condition) {
        newErrors[`vehicle_${index}_condition`] = "Vehicle condition is required"
      }
      
      if (!vehicle.transportType) {
        newErrors[`vehicle_${index}_transportType`] = "Transport type is required"
      }
    })

    // Terms validation
    if (!standardFormData.agreeToTerms) {
      newErrors.agreeToTerms = "You must agree to the terms of service"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Helper functions
  const updateStandardFormData = (field: string, value: any) => {
    setStandardFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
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
            pickupAddress: `${backendQuote.pickup_address}, ${backendQuote.pickup_city}, ${backendQuote.pickup_state}, ${backendQuote.pickup_zip}`,
            pickupContactName: transformedQuote.route.pickup.contact || "",
            pickupContactPhone: transformedQuote.route.pickup.phone || "",
            pickupContactEmail: "",
            pickupInstructions: transformedQuote.route.pickup.notes || "",
            pickupDate: transformedQuote.route.pickup.date || "",
            
            useRegisteredAddress: false,
            deliveryAddress: `${backendQuote.delivery_address}, ${backendQuote.delivery_city}, ${backendQuote.delivery_state}, ${backendQuote.delivery_zip}`,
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

  // Vehicle management functions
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
    
    // Clear error when user updates vehicle field
    const errorKey = `vehicle_${index}_${field}`
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: "" }))
    }
  }

  const handleVinLookup = async (index: number, vinOverride?: string) => {
    const vehicle = standardFormData.vehicles[index]
    const vin = (vinOverride ?? vehicle.vin)?.trim().toUpperCase()
    if (!vin || vin.length !== 17) return

    const vehicleId = vehicle.id
    setVinLookupLoading(prev => ({ ...prev, [vehicleId]: true }))

    try {
      const response = await fetch('/api/vin-lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vin }),
      })

      if (response.ok) {
        const data = await response.json()
        
        // Update the vehicle with the fetched data
        const updatedVehicles = [...standardFormData.vehicles]
        updatedVehicles[index] = {
          ...updatedVehicles[index],
          vin,
          year: data.year || data.vehicle?.year || updatedVehicles[index].year,
          make: data.make || data.vehicle?.make || updatedVehicles[index].make,
          model: data.model || data.vehicle?.model || updatedVehicles[index].model,
        }
        
        setStandardFormData({
          ...standardFormData,
          vehicles: updatedVehicles,
        })

        // Show warning if make doesn't match our list
        const decodedMake = data.make || data.vehicle?.make || ''
        const matchingMake = carMakes.find(make => 
          make.toLowerCase() === decodedMake.toLowerCase()
        )
        
        if (decodedMake && !matchingMake) {
          toast({
            title: "Make Not Found",
            description: `"${decodedMake}" was not found in our make list. Please select the closest match.`,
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

  // Submit function
  const handleStandardSubmit = async () => {
    if (!validateForm()) return
    if (!user?.id) {
      setErrors({ submit: 'Admin user not logged in. Please log in to create a quote.' })
      return
    }

    setIsSubmitting(true)

    try {
      // Parse addresses
      const parseAddress = (address: string) => {
        const parts = address.split(',').map(part => part.trim())
        return {
          address: parts[0] || '',
          city: parts[1] || '',
          state: parts[2] || '', 
          zip: parts[3] || ''
        }
      }

      const pickup = parseAddress(standardFormData.pickupAddress)
      const delivery = parseAddress(standardFormData.deliveryAddress)

      // Transform form data to API format
      const quoteData = {
        selected_user_id: standardFormData.selectedUser?.id || 0,
        pickup_address: pickup.address,
        pickup_city: pickup.city,
        pickup_state: pickup.state,
        pickup_zip: pickup.zip,
        pickup_contact_name: standardFormData.pickupContactName,
        pickup_contact_phone: standardFormData.pickupContactPhone,
        pickup_contact_email: standardFormData.pickupContactEmail,
        pickup_instructions: standardFormData.pickupInstructions,
        pickup_date: standardFormData.pickupDate,
        
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state,
        delivery_zip: delivery.zip,
        delivery_contact_name: standardFormData.deliveryContactName,
        delivery_contact_phone: standardFormData.deliveryContactPhone,
        delivery_contact_email: standardFormData.deliveryContactEmail,
        delivery_instructions: standardFormData.deliveryInstructions,
        delivery_date: standardFormData.deliveryDate,
        
        vehicles: standardFormData.vehicles.map(v => ({
          vin: v.vin || '',
          year: parseInt(v.year || '0', 10),
          make: v.make || '',
          model: v.model || '',
          condition: v.condition as 'running' | 'non-running',
          transport_type: v.transportType as 'open' | 'enclosed',
        })),
        
        special_instructions: standardFormData.specialInstructions,
        expedited_service: standardFormData.expeditedService,
        insurance_required: standardFormData.insuranceRequired,
        
        // Regeneration tracking
        regenerated_from: quoteId,
      }

      const response = await createAdminQuote(quoteData)
      
      if (response && 'id' in response) {
        setNewQuoteRequestId(response.id.toString())
        setIsSubmitted(true)
        
        toast({
          title: "Quote Regenerated Successfully!",
          description: `New quote created with ID: ${response.id}`,
        })
        
        // Redirect after a short delay
        setTimeout(() => {
          router.push(`/admin/quotes/${response.id}`)
        }, 2000)
      } else {
        throw new Error('Failed to create quote')
      }
    } catch (error) {
      console.error('Quote creation error:', error)
      setErrors({ 
        submit: error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.' 
      })
      toast({
        title: "Error",
        description: "Failed to regenerate quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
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

  // Handle use registered address checkbox
  const handleUseRegisteredAddress = async (checked: boolean) => {
    updateStandardFormData("useRegisteredAddress", checked)

    if (checked && standardFormData.selectedUser) {
      setIsLoadingAddressData(true)
      
      try {
        // For admin, fetch the specific customer's profile data
        const response = await fetch(`/api/admin/customers/${standardFormData.selectedUser.id}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Cache-Control': 'no-cache',
            'Content-Type': 'application/json'
          }
        })

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.customer) {
            const customer = data.customer
            
            // Use customer's personal information
            // API returns customer.name directly, not firstName/lastName
            const fullName = customer.name || ''
            
            let addressToUse = ''
            let contactPerson = fullName || 'Customer' // Use customer.name or fallback to 'Customer'
            let contactPhone = customer.phone || ''

            // First priority: Use customer's personal profile address
            if (customer.address && customer.address.trim()) {
              addressToUse = customer.address.trim()
            }

            // Second priority: Check for personal saved addresses
            if (customer.addresses && customer.addresses.length > 0) {
              // Look for personal addresses (not business/company addresses)
              const personalAddresses = customer.addresses.filter((addr: any) => addr.isPersonal === true)
              
              if (personalAddresses.length > 0) {
                // Find main personal address, or use first personal address
                const mainPersonalAddress = personalAddresses.find((addr: any) => addr.isMain === true)
                const selectedPersonalAddress = mainPersonalAddress || personalAddresses[0]
                
                if (selectedPersonalAddress) {
                  // Use personal address if profile address is empty
                  if (!addressToUse) {
                    addressToUse = selectedPersonalAddress.address || ''
                  }
                  // Use personal contact info if available
                  if (selectedPersonalAddress.contactPerson) {
                    contactPerson = selectedPersonalAddress.contactPerson
                  }
                  if (selectedPersonalAddress.contactPhone) {
                    contactPhone = selectedPersonalAddress.contactPhone
                  }
                }
              }
            }

            // Always use personal profile data for contact info
            contactPerson = fullName || 'Customer' // Use customer.name or fallback to 'Customer'
            contactPhone = customer.phone || contactPhone

            // Populate the form fields with customer's personal information
            updateStandardFormData("deliveryAddress", addressToUse)
            updateStandardFormData("deliveryContactName", contactPerson)
            updateStandardFormData("deliveryContactPhone", contactPhone)

            if (addressToUse) {
              toast({
                title: "Address Loaded",
                description: "Customer's registered address has been loaded successfully.",
              })
            } else {
              toast({
                title: "No Address Found",
                description: "Customer doesn't have a registered address on file.",
                variant: "default",
              })
            }
          } else {
            console.error('Failed to fetch customer profile:', data)
            toast({
              title: "Error",
              description: "Failed to load customer's registered address.",
              variant: "destructive",
            })
            // Fallback to empty values if API fails
            updateStandardFormData("deliveryAddress", "")
            updateStandardFormData("deliveryContactName", "")
            updateStandardFormData("deliveryContactPhone", "")
          }
        } else {
          console.error('Customer API request failed:', response.status, response.statusText)
          toast({
            title: "Error",
            description: "Failed to load customer's registered address.",
            variant: "destructive",
          })
          // Fallback to empty values if API fails
          updateStandardFormData("deliveryAddress", "")
          updateStandardFormData("deliveryContactName", "")
          updateStandardFormData("deliveryContactPhone", "")
        }
      } catch (error) {
        console.error('Error fetching customer profile:', error)
        toast({
          title: "Error",
          description: "Failed to load customer's registered address.",
          variant: "destructive",
        })
        // Fallback to empty values if request fails
        updateStandardFormData("deliveryAddress", "")
        updateStandardFormData("deliveryContactName", "")
        updateStandardFormData("deliveryContactPhone", "")
      } finally {
        setIsLoadingAddressData(false)
      }
    } else {
      // Clear the fields when unchecked
      updateStandardFormData("deliveryAddress", "")
      updateStandardFormData("deliveryContactName", "")
      updateStandardFormData("deliveryContactPhone", "")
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
      <main className="flex-1 overflow-y-auto bg-gray-50">
        <div className="w-full space-y-8">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8">
        {/* Header */}
            <div className="">
              <div className="flex items-center gap-3 sm:gap-4">
                <button 
              onClick={() => router.push(`/admin/quotes/${quoteId}`)}
                  className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-8 w-8 sm:h-10 sm:w-10 p-2"
                >
                  <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 truncate">
                    Admin: Regenerate Transport Quote
                  </h1>
                  <p className="text-sm sm:text-base text-gray-600 mt-1">
                    Creating a new quote based on original quote: <strong>{quoteId}</strong>
          </p>
        </div>
                      </div>
                      </div>

            {/* Customer Selection Card */}
            <div className="rounded-lg border bg-card text-card-foreground shadow-2xs">
              <div className="flex flex-col space-y-1.5 p-4 sm:p-6 pb-3 sm:pb-4">
                <h3 className="text-xl sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                  <User className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                  Customer Information
                </h3>
            </div>
              <div className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-xs sm:text-sm text-gray-500 mb-2">
                    Customer from the original quote (cannot be changed)
                      </p>
                      {standardFormData.selectedUser ? (
                    <div className="text-xs sm:text-sm text-gray-700">
                          <p><strong>{standardFormData.selectedUser.name}</strong></p>
                          <p>{standardFormData.selectedUser.email}</p>
                          {standardFormData.selectedUser.company_name && (
                            <p>{standardFormData.selectedUser.company_name}</p>
                          )}
                        </div>
                      ) : (
                    <p className="text-xs sm:text-sm text-gray-500">Loading customer information...</p>
                      )}
                    </div>
                  </div>
                </div>

            {/* Route Information */}
            <div className="rounded-lg border bg-card text-card-foreground shadow-2xs">
              <div className="flex flex-col space-y-1.5 p-4 sm:p-6 pb-3 sm:pb-4">
                <h3 className="text-xl sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                  <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                  Route Information
                </h3>
                </div>
              <div className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0 space-y-4 sm:space-y-6">
                {/* Pickup Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-xs font-semibold">P</span>
                    </div>
                    <h4 className="font-medium text-gray-900">Pickup</h4>
                  </div>
                  <div>
                    <div className="relative">
                      <div>
                        <label className="peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm font-medium text-gray-700" htmlFor="pickupAddress">
                          Address *
                        </label>
                        <div className="relative">
                          <input
                            className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1 pr-10 ${
                              errors.pickupAddress ? 'border-red-500' : ''
                            }`}
                        id="pickupAddress"
                        placeholder="e.g., 123 Main St, Toronto, ON M5V 3A8"
                            value={standardFormData.pickupAddress}
                            onChange={(e) => updateStandardFormData('pickupAddress', e.target.value)}
                      />
                        </div>
                      {errors.pickupAddress && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupAddress}</p>
                      )}
                    </div>
                      <button
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:text-accent-foreground rounded-md absolute right-1 top-[calc(50%+0.75rem)] transform -translate-y-1/2 h-7 w-7 p-0 hover:bg-gray-100 z-10"
                        type="button"
                        title="Select from saved addresses"
                      >
                        <BookOpen className="h-4 w-4 text-gray-500" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="pickupContactName">
                        Contact Name
                      </label>
                      <input
                        className={`focus-visible:outline-none md:text-sm flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                          errors.pickupContactName ? 'border-red-500' : ''
                        }`}
                        id="pickupContactName"
                        placeholder="John Smith"
                        maxLength={50}
                        value={standardFormData.pickupContactName}
                        onChange={(e) => updateStandardFormData('pickupContactName', e.target.value)}
                      />
                      {errors.pickupContactName && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupContactName}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="pickupContactPhone">
                        Phone *
                      </label>
                      <input
                        className={`focus-visible:outline-none md:text-sm flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                          errors.pickupContactPhone ? 'border-red-500' : ''
                        }`}
                        id="pickupContactPhone"
                        placeholder="(555) 123-4567"
                        maxLength={20}
                        value={standardFormData.pickupContactPhone}
                        onChange={(e) => handlePhoneInput('pickupContactPhone', e.target.value)}
                        onBlur={() => handlePhoneBlur('pickupContactPhone')}
                        required
                      />
                      {errors.pickupContactPhone && (
                        <p className="text-red-500 text-xs mt-1">{errors.pickupContactPhone}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="pickupInstructions">
                        Pickup Instructions (Optional)
                    </label>
                    <textarea
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
                        id="pickupInstructions"
                        placeholder="Any special instructions for pickup..."
                        rows={2}
                      value={standardFormData.pickupInstructions}
                      onChange={(e) => updateStandardFormData('pickupInstructions', e.target.value)}
                      />
                  </div>
                </div>

                <div className="border-t border-gray-100"></div>

                {/* Delivery Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-xs font-semibold">D</span>
                    </div>
                    <h4 className="font-medium text-gray-900">Drop-off</h4>
                  </div>
                  <div className="mb-3">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={standardFormData.useRegisteredAddress}
                        disabled={isLoadingAddressData}
                        className={`h-4 w-4 shrink-0 rounded-sm border ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center transition-all duration-200 ${
                          standardFormData.useRegisteredAddress
                            ? 'bg-blue-600 border-blue-600'
                            : 'border-gray-300 bg-white hover:border-blue-300'
                        } ${isLoadingAddressData ? 'opacity-50 cursor-not-allowed' : ''}`}
                        id="useRegisteredAddress"
                        onClick={() => !isLoadingAddressData && handleUseRegisteredAddress(!standardFormData.useRegisteredAddress)}
                      >
                        {standardFormData.useRegisteredAddress && (
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                            <path d="M20 6 9 17l-5-5"></path>
                          </svg>
                        )}
                      </button>
                      <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm text-gray-700" htmlFor="useRegisteredAddress">
                        Use customer's registered address
                      </label>
                      {isLoadingAddressData && (
                        <div className="flex items-center space-x-1">
                          <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                          <span className="text-xs text-blue-600">Loading address...</span>
                    </div>
                      )}
                  </div>
                  </div>
                  <div>
                    <div className="relative">
                      <div>
                        <label className="peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm font-medium text-gray-700" htmlFor="deliveryAddress">
                          Address *
                        </label>
                        <div className="relative">
                          <input
                            className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1 pr-10 ${
                              errors.deliveryAddress ? 'border-red-500' : ''
                            }`}
                        id="deliveryAddress"
                        placeholder="e.g., 456 Oak Ave, Vancouver, BC V6B 1A1"
                            value={standardFormData.deliveryAddress}
                            onChange={(e) => updateStandardFormData('deliveryAddress', e.target.value)}
                            disabled={isLoadingAddressData}
                      />
                        </div>
                      {errors.deliveryAddress && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryAddress}</p>
                      )}
                    </div>
                      <button
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:text-accent-foreground rounded-md absolute right-1 top-[calc(50%+0.75rem)] transform -translate-y-1/2 h-7 w-7 p-0 hover:bg-gray-100 z-10"
                        type="button"
                        title="Select from saved addresses"
                      >
                        <BookOpen className="h-4 w-4 text-gray-500" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="deliveryContactName">
                        Contact Name
                      </label>
                      <input
                        className={`focus-visible:outline-none md:text-sm flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                          errors.deliveryContactName ? 'border-red-500' : ''
                        }`}
                        id="deliveryContactName"
                        placeholder="Jane Doe"
                        maxLength={50}
                        value={standardFormData.deliveryContactName}
                        onChange={(e) => updateStandardFormData('deliveryContactName', e.target.value)}
                        disabled={isLoadingAddressData}
                      />
                      {errors.deliveryContactName && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryContactName}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="deliveryContactPhone">
                        Phone *
                      </label>
                      <input
                        className={`focus-visible:outline-none md:text-sm flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                          errors.deliveryContactPhone ? 'border-red-500' : ''
                        }`}
                        id="deliveryContactPhone"
                        placeholder="(555) 987-6543"
                        maxLength={20}
                        value={standardFormData.deliveryContactPhone}
                        onChange={(e) => handlePhoneInput('deliveryContactPhone', e.target.value)}
                        onBlur={() => handlePhoneBlur('deliveryContactPhone')}
                        disabled={isLoadingAddressData}
                        required
                      />
                      {errors.deliveryContactPhone && (
                        <p className="text-red-500 text-xs mt-1">{errors.deliveryContactPhone}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="deliveryInstructions">
                        Delivery Instructions (Optional)
                    </label>
                    <textarea
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
                        id="deliveryInstructions"
                        placeholder="Any special instructions for delivery..."
                        rows={2}
                      value={standardFormData.deliveryInstructions}
                      onChange={(e) => updateStandardFormData('deliveryInstructions', e.target.value)}
                      disabled={isLoadingAddressData}
                      />
                    </div>
                  </div>
                </div>
              </div>

            {/* Vehicle Information */}
            <div className="rounded-lg border bg-card text-card-foreground shadow-2xs">
              <div className="flex flex-col space-y-1.5 p-4 sm:p-6 pb-3 sm:pb-4">
                <h3 className="text-xl sm:text-2xl font-semibold leading-none tracking-tight flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Car className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                    <span className="truncate">Vehicle Information</span>
                </div>
                  <button
                    onClick={addVehicle}
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-1 sm:gap-2 whitespace-nowrap text-xs sm:text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-8 sm:h-9 rounded-md px-2 sm:px-3 flex-shrink-0"
                    type="button"
                  >
                    <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">Add Vehicle</span>
                    <span className="xs:hidden">Add</span>
                  </button>
                </h3>
              </div>
              <div className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0 space-y-3 sm:space-y-4">
                {standardFormData.vehicles.map((vehicle, index) => (
                  <div key={vehicle.id} className="border border-gray-200 rounded-md p-3 sm:p-4 space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-gray-900 text-sm">Vehicle {index + 1}</h4>
                      {standardFormData.vehicles.length > 1 && (
                        <button
                          onClick={() => removeVehicle(index)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                      <div>
                      <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                        VIN (mandatory) *
                      </label>
                        <div className="flex gap-2 mt-1">
                        <input
                          className={`focus-visible:outline-none md:text-sm flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex-1 ${
                            errors[`vehicle_${index}_vin`] ? 'border-red-500' : ''
                          }`}
                            placeholder="17-character VIN"
                            maxLength={17}
                          value={vehicle.vin}
                          onChange={(e) => updateVehicle(index, 'vin', e.target.value)}
                          />
                        <VinScanButton
                          disabled={!!vinLookupLoading[vehicle.id]}
                          onVinDetected={(vin) => {
                            updateVehicle(index, 'vin', vin)
                            void handleVinLookup(index, vin)
                          }}
                        />
                        <button
                            type="button"
                            disabled={!vehicle.vin || vehicle.vin.length !== 17 || vinLookupLoading[vehicle.id]}
                          onClick={() => handleVinLookup(index)}
                          className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                          >
                            {vinLookupLoading[vehicle.id] ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Auto-Decode"
                          )}
                        </button>
                        </div>
                      {errors[`vehicle_${index}_vin`] && (
                        <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_vin`]}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1 flex items-center">
                        <Info className="h-3 w-3 mr-1" />
                        Scan barcode or enter VIN to auto-decode year, make, model, and type
                        </p>
                      </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                        <div>
                        <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                          Year
                        </label>
                        <div className="mt-1">
                          <SearchableDropdown
                            options={years}
                            value={vehicle.year || ""}
                            onChange={(value) => updateVehicle(index, 'year', value)}
                            placeholder="Enter year"
                            validationType="year"
                            error={!!errors[`vehicle_${index}_year`]}
                          />
                          {errors[`vehicle_${index}_year`] && (
                            <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_year`]}</p>
                          )}
                        </div>
                        </div>
                        <div>
                        <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                          Make
                        </label>
                        <div className="mt-1">
                          <SearchableDropdown
                            options={carMakes}
                            value={vehicle.make || ""}
                            onChange={(value) => updateVehicle(index, 'make', value)}
                            placeholder="Enter make"
                            validationType="text"
                            error={!!errors[`vehicle_${index}_make`]}
                          />
                          {errors[`vehicle_${index}_make`] && (
                            <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_make`]}</p>
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-2 lg:col-span-1">
                        <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                          Model
                        </label>
                        <input
                          className={`focus-visible:outline-none md:text-sm flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1 ${
                            errors[`vehicle_${index}_model`] ? 'border-red-500' : ''
                          }`}
                          placeholder="e.g., Civic, Camry"
                            value={vehicle.model}
                          onChange={(e) => updateVehicle(index, 'model', e.target.value)}
                        />
                        {errors[`vehicle_${index}_model`] && (
                          <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_model`]}</p>
                        )}
                        </div>
                      </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        <div>
                        <label className="peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm font-medium text-gray-700 mb-2 block">
                          Condition *
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                            <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={vehicle.condition === "running"}
                              className="aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              onClick={() => updateVehicle(index, 'condition', 'running')}
                            >
                              {vehicle.condition === "running" && (
                                <span className="flex items-center justify-center">
                                  <svg className="h-2.5 w-2.5 fill-current text-current" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                </span>
                              )}
                            </button>
                            <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                              Running
                            </label>
                            </div>
                            <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={vehicle.condition === "non-running"}
                              className="aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              onClick={() => updateVehicle(index, 'condition', 'non-running')}
                            >
                              {vehicle.condition === "non-running" && (
                                <span className="flex items-center justify-center">
                                  <svg className="h-2.5 w-2.5 fill-current text-current" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                </span>
                              )}
                            </button>
                            <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm">
                              Non-Running
                            </label>
                            </div>
                        </div>
                        {errors[`vehicle_${index}_condition`] && (
                          <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_condition`]}</p>
                        )}
                      </div>
                        <div>
                        <label className="peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm font-medium text-gray-700 mb-2 block">
                          Transport Type *
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                            <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={vehicle.transportType === "open"}
                              className="aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              onClick={() => updateVehicle(index, 'transportType', 'open')}
                            >
                              {vehicle.transportType === "open" && (
                                <span className="flex items-center justify-center">
                                  <svg className="h-2.5 w-2.5 fill-current text-current" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                </span>
                              )}
                            </button>
                            <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center text-sm">
                              <Truck className="h-3 w-3 mr-1" />
                              Open
                            </label>
                            </div>
                            <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={vehicle.transportType === "enclosed"}
                              className="aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                              onClick={() => updateVehicle(index, 'transportType', 'enclosed')}
                            >
                              {vehicle.transportType === "enclosed" && (
                                <span className="flex items-center justify-center">
                                  <svg className="h-2.5 w-2.5 fill-current text-current" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                </span>
                              )}
                            </button>
                            <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center text-sm">
                              <Shield className="h-3 w-3 mr-1" />
                              Enclosed
                            </label>
                                </div>
                            </div>
                        {errors[`vehicle_${index}_transportType`] && (
                          <p className="text-red-500 text-xs mt-1">{errors[`vehicle_${index}_transportType`]}</p>
                        )}
                        </div>
                      </div>
                  </div>
                ))}
              </div>
                </div>

            {/* Additional Information */}
            <div className="rounded-lg border bg-card text-card-foreground shadow-2xs">
              <div className="flex flex-col space-y-1.5 p-4 sm:p-6 pb-3 sm:pb-4">
                <h3 className="text-xl sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                  <Info className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                  Additional Information
                </h3>
              </div>
              <div className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0 space-y-4 sm:space-y-6">
                  <div>
                  <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm" htmlFor="specialInstructions">
                      Special Instructions (Optional)
                  </label>
                  <textarea
                    className="focus-visible:outline-none flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
                      id="specialInstructions"
                      placeholder="Any special handling requirements, delivery preferences, or other important details..."
                    rows={3}
                      value={standardFormData.specialInstructions}
                    onChange={(e) => updateStandardFormData('specialInstructions', e.target.value)}
                    />
                  </div>
                      </div>
                    </div>

            {/* Terms and Submit */}
            <div className="rounded-lg border bg-card text-card-foreground shadow-2xs">
              <div className="p-4 sm:p-6 pt-3 sm:pt-4">
                <div className="space-y-4 sm:space-y-6">
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={standardFormData.agreeToTerms}
                      className={`h-4 w-4 shrink-0 rounded-sm border ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center transition-all duration-200 mt-0.5 ${
                        standardFormData.agreeToTerms
                          ? 'bg-blue-600 border-blue-600'
                          : 'border-gray-300 bg-white hover:border-blue-300'
                      }`}
                      id="agreeToTerms"
                      onClick={() => updateStandardFormData('agreeToTerms', !standardFormData.agreeToTerms)}
                    >
                      {standardFormData.agreeToTerms && (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                          <path d="M20 6 9 17l-5-5"></path>
                        </svg>
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <label className="font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm text-gray-700 leading-tight" htmlFor="agreeToTerms">
                        I agree to Central Fleet's Terms of Service and Privacy Policy *
                      </label>
                      <p className="text-xs text-gray-500 mt-1">By submitting, admin will create a new quote for the customer</p>
                      {errors.agreeToTerms && (
                        <p className="text-red-500 text-xs mt-1">{errors.agreeToTerms}</p>
                      )}
                      </div>
                        </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                    <div className="flex items-start space-x-2 sm:space-x-3">
                      <Info className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-blue-900">Admin Quote Processing</h4>
                        <p className="text-xs sm:text-sm text-blue-700 mt-1">
                          As an admin, you're creating a new quote request on behalf of the customer. The customer will receive notification and can review quotes in their dashboard.
                          </p>
                        </div>
                      </div>
                        </div>
                  {errors.submit && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4">
                      <p className="text-red-700 text-sm">{errors.submit}</p>
                        </div>
                  )}
                    </div>
                  </div>
                </div>
              </div>

          {/* Submit Buttons */}
          <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pt-4 border-t px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => router.push(`/admin/quotes/${quoteId}`)}
              className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-10 px-4 py-2 order-2 sm:order-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleStandardSubmit}
              disabled={isSubmitting || hasFieldErrors}
              className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 text-primary-foreground h-10 px-4 py-2 bg-blue-600 hover:bg-blue-700 order-1 sm:order-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">Regenerating...</span>
                  <span className="sm:hidden">Regenerating</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span className="hidden sm:inline">Regenerate Quote</span>
                  <span className="sm:hidden">Regenerate</span>
                </>
              )}
            </button>
        </div>
      </div>
      </main>
    </AdminLayout>
  )
}

