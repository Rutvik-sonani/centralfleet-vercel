"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ArrowLeft,
  Save,
  Plus,
  X,
  Upload,
  FileText,
  AlertCircle,
  CheckCircle,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Truck,
  Shield,
  DollarSign,
  Calendar,
} from "lucide-react"
import AdminLayout from "@/components/layout/admin-layout"

interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  mobile?: string
  type: "primary" | "dispatch" | "accounting" | "emergency"
  notes?: string
}

interface CarrierFormData {
  // Company Information
  companyName: string
  dotNumber: string
  mcNumber: string
  businessType: string
  yearEstablished: string
  
  // Primary Contact
  contactName: string
  contactTitle: string
  contactEmail: string
  contactPhone: string
  contactMobile?: string
  
  // Company Address
  streetAddress: string
  city: string
  province: string
  postalCode: string
  country: string
  
  // Equipment & Coverage
  equipmentTypes: string[]
  coverageAreas: string[]
  capacity: string
  specialties: string[]
  
  // Insurance & Compliance
  insuranceCompany: string
  liabilityCoverage: string
  cargoCoverage: string
  autoCoverage: string
  insuranceExpiry: string
  
  // Financial Information
  paymentTerms: string
  creditScore: string
  ratePerMile?: string
  
  // Additional Details
  website?: string
  notes?: string
  
  // Status
  status: "active" | "pending" | "inactive"
  preferred: boolean
  verified: boolean
}

export default function AddCarrierPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<CarrierFormData>({
    companyName: "",
    dotNumber: "",
    mcNumber: "",
    businessType: "",
    yearEstablished: "",
    contactName: "",
    contactTitle: "",
    contactEmail: "",
    contactPhone: "",
    contactMobile: "",
    streetAddress: "",
    city: "",
    province: "",
    postalCode: "",
    country: "Canada",
    equipmentTypes: [],
    coverageAreas: [],
    capacity: "",
    specialties: [],
    insuranceCompany: "",
    liabilityCoverage: "",
    cargoCoverage: "",
    autoCoverage: "",
    insuranceExpiry: "",
    paymentTerms: "Net 30",
    creditScore: "",
    ratePerMile: "",
    website: "",
    notes: "",
    status: "pending",
    preferred: false,
    verified: false,
  })

  const [additionalContacts, setAdditionalContacts] = useState<Contact[]>([])
  const [newEquipment, setNewEquipment] = useState("")
  const [newCoverageArea, setNewCoverageArea] = useState("")
  const [newSpecialty, setNewSpecialty] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleBack = () => {
    router.push("/admin/carriers")
  }

  const handleInputChange = (field: keyof CarrierFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const addEquipmentType = () => {
    if (newEquipment.trim() && !formData.equipmentTypes.includes(newEquipment.trim())) {
      setFormData(prev => ({
        ...prev,
        equipmentTypes: [...prev.equipmentTypes, newEquipment.trim()]
      }))
      setNewEquipment("")
    }
  }

  const removeEquipmentType = (equipment: string) => {
    setFormData(prev => ({
      ...prev,
      equipmentTypes: prev.equipmentTypes.filter(e => e !== equipment)
    }))
  }

  const addCoverageArea = () => {
    if (newCoverageArea.trim() && !formData.coverageAreas.includes(newCoverageArea.trim())) {
      setFormData(prev => ({
        ...prev,
        coverageAreas: [...prev.coverageAreas, newCoverageArea.trim()]
      }))
      setNewCoverageArea("")
    }
  }

  const removeCoverageArea = (area: string) => {
    setFormData(prev => ({
      ...prev,
      coverageAreas: prev.coverageAreas.filter(a => a !== area)
    }))
  }

  const addSpecialty = () => {
    if (newSpecialty.trim() && !formData.specialties.includes(newSpecialty.trim())) {
      setFormData(prev => ({
        ...prev,
        specialties: [...prev.specialties, newSpecialty.trim()]
      }))
      setNewSpecialty("")
    }
  }

  const removeSpecialty = (specialty: string) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.filter(s => s !== specialty)
    }))
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // Required fields
    if (!formData.companyName.trim()) newErrors.companyName = "Company name is required"
    if (!formData.dotNumber.trim()) newErrors.dotNumber = "DOT number is required"
    if (!formData.mcNumber.trim()) newErrors.mcNumber = "MC number is required"
    if (!formData.contactName.trim()) newErrors.contactName = "Primary contact name is required"
    if (!formData.contactEmail.trim()) newErrors.contactEmail = "Primary contact email is required"
    if (!formData.contactPhone.trim()) newErrors.contactPhone = "Primary contact phone is required"
    if (!formData.streetAddress.trim()) newErrors.streetAddress = "Street address is required"
    if (!formData.city.trim()) newErrors.city = "City is required"
    if (!formData.province.trim()) newErrors.province = "Province is required"
    if (!formData.postalCode.trim()) newErrors.postalCode = "Postal code is required"
    if (!formData.insuranceExpiry.trim()) newErrors.insuranceExpiry = "Insurance expiry date is required"

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (formData.contactEmail && !emailRegex.test(formData.contactEmail)) {
      newErrors.contactEmail = "Please enter a valid email address"
    }

    // Phone validation (basic)
    const phoneRegex = /^[\+]?[\d\s\(\)\-]{10,}$/
    if (formData.contactPhone && !phoneRegex.test(formData.contactPhone.replace(/\s/g, ""))) {
      newErrors.contactPhone = "Please enter a valid phone number"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)
    
    try {
      // Import API client
      const { CarrierAPI, transformCarrierForAPI } = await import('@/lib/api/carriers')
      
      // Transform form data to API format with additional contacts
      const apiData = {
        ...transformCarrierForAPI(formData),
        additional_contacts: additionalContacts.filter(contact => 
          contact.name.trim() && contact.email.trim()
        )
      }
      
      // Call API to create carrier
      const response = await CarrierAPI.createCarrier(apiData)
      
      if (response.success) {
        // Clear form data from localStorage
        try {
          localStorage.removeItem('carrier-form-draft')
        } catch (e) {
          // Ignore localStorage errors
        }
        
        // Show success message and redirect
        alert("Carrier added successfully!")
        router.push("/admin/carriers")
      } else {
        throw new Error(response.error || "Failed to create carrier")
      }
    } catch (error) {
      console.error("Error creating carrier:", error)
      alert(`Error adding carrier: ${error instanceof Error ? error.message : "Please try again."}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const provinces = [
    "Alberta", "British Columbia", "Manitoba", "New Brunswick",
    "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia",
    "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"
  ]

  const businessTypes = [
    "Corporation", "Partnership", "Sole Proprietorship", "Limited Liability Company"
  ]

  const paymentTermsOptions = [
    "Net 15", "Net 30", "Net 45", "Net 60", "COD", "Prepaid"
  ]

  const creditScoreOptions = [
    "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "Unrated"
  ]

  return (
    <AdminLayout currentPage="carriers">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Building className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">Add New Carrier</h1>
              </div>
              <p className="text-gray-600">Add a new carrier to your network with comprehensive details</p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline" className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Carriers
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Add Carrier
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Company Information */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-blue-600" />
                  Company Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyName">Company Name *</Label>
                    <Input
                      id="companyName"
                      value={formData.companyName}
                      onChange={(e) => handleInputChange("companyName", e.target.value)}
                      placeholder="Enter company name"
                      className={errors.companyName ? "border-red-500" : ""}
                    />
                    {errors.companyName && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.companyName}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="businessType">Business Type</Label>
                    <Select value={formData.businessType} onValueChange={(value) => handleInputChange("businessType", value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select business type" />
                      </SelectTrigger>
                      <SelectContent>
                        {businessTypes.map(type => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="dotNumber">DOT Number *</Label>
                    <Input
                      id="dotNumber"
                      value={formData.dotNumber}
                      onChange={(e) => handleInputChange("dotNumber", e.target.value)}
                      placeholder="DOT123456"
                      className={errors.dotNumber ? "border-red-500" : ""}
                    />
                    {errors.dotNumber && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.dotNumber}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="mcNumber">MC Number *</Label>
                    <Input
                      id="mcNumber"
                      value={formData.mcNumber}
                      onChange={(e) => handleInputChange("mcNumber", e.target.value)}
                      placeholder="MC-123456"
                      className={errors.mcNumber ? "border-red-500" : ""}
                    />
                    {errors.mcNumber && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.mcNumber}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="yearEstablished">Year Established</Label>
                    <Input
                      id="yearEstablished"
                      value={formData.yearEstablished}
                      onChange={(e) => handleInputChange("yearEstablished", e.target.value)}
                      placeholder="2020"
                      type="number"
                      min="1900"
                      max={new Date().getFullYear()}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={(e) => handleInputChange("website", e.target.value)}
                    placeholder="https://www.company.com"
                    type="url"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-5 w-5 text-blue-600" />
                    Contact Information
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      const newContact: Contact = {
                        id: Date.now().toString(),
                        name: '',
                        title: '',
                        email: '',
                        phone: '',
                        type: 'dispatch',
                        notes: ''
                      }
                      setAdditionalContacts([...additionalContacts, newContact])
                    }}
                    className="text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Contact
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Primary Contact */}
                <div className="border rounded-lg p-4 bg-blue-50/50">
                  <h4 className="text-sm font-medium text-blue-900 mb-3">Primary Contact</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="contactName">Full Name *</Label>
                      <Input
                        id="contactName"
                        value={formData.contactName}
                        onChange={(e) => handleInputChange("contactName", e.target.value)}
                        placeholder="John Smith"
                        className={errors.contactName ? "border-red-500" : ""}
                      />
                      {errors.contactName && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.contactName}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="contactTitle">Job Title</Label>
                      <Input
                        id="contactTitle"
                        value={formData.contactTitle}
                        onChange={(e) => handleInputChange("contactTitle", e.target.value)}
                        placeholder="Operations Manager"
                      />
                    </div>
                    <div>
                      <Label htmlFor="contactEmail">Email Address *</Label>
                      <Input
                        id="contactEmail"
                        value={formData.contactEmail}
                        onChange={(e) => handleInputChange("contactEmail", e.target.value)}
                        placeholder="john@company.com"
                        type="email"
                        className={errors.contactEmail ? "border-red-500" : ""}
                      />
                      {errors.contactEmail && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.contactEmail}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="contactPhone">Phone Number *</Label>
                      <Input
                        id="contactPhone"
                        value={formData.contactPhone}
                        onChange={(e) => handleInputChange("contactPhone", e.target.value)}
                        placeholder="(555) 123-4567"
                        className={errors.contactPhone ? "border-red-500" : ""}
                      />
                      {errors.contactPhone && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.contactPhone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional Contacts */}
                {additionalContacts.length > 0 && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-700">Additional Contacts</h4>
                    {additionalContacts.map((contact, index) => (
                      <div key={contact.id} className="border rounded-lg p-4 bg-gray-50/50">
                        <div className="flex justify-between items-center mb-3">
                          <h5 className="text-sm font-medium text-gray-700">Contact {index + 1}</h5>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAdditionalContacts(additionalContacts.filter(c => c.id !== contact.id))
                            }}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Full Name</Label>
                            <Input
                              value={contact.name}
                              onChange={(e) => {
                                const updated = additionalContacts.map(c => 
                                  c.id === contact.id ? { ...c, name: e.target.value } : c
                                )
                                setAdditionalContacts(updated)
                              }}
                              placeholder="Contact name"
                            />
                          </div>
                          <div>
                            <Label>Job Title</Label>
                            <Input
                              value={contact.title}
                              onChange={(e) => {
                                const updated = additionalContacts.map(c => 
                                  c.id === contact.id ? { ...c, title: e.target.value } : c
                                )
                                setAdditionalContacts(updated)
                              }}
                              placeholder="Job title"
                            />
                          </div>
                          <div>
                            <Label>Email</Label>
                            <Input
                              value={contact.email}
                              onChange={(e) => {
                                const updated = additionalContacts.map(c => 
                                  c.id === contact.id ? { ...c, email: e.target.value } : c
                                )
                                setAdditionalContacts(updated)
                              }}
                              placeholder="email@company.com"
                              type="email"
                            />
                          </div>
                          <div>
                            <Label>Phone</Label>
                            <Input
                              value={contact.phone}
                              onChange={(e) => {
                                const updated = additionalContacts.map(c => 
                                  c.id === contact.id ? { ...c, phone: e.target.value } : c
                                )
                                setAdditionalContacts(updated)
                              }}
                              placeholder="(555) 123-4567"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Company Address */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Company Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="streetAddress">Street Address *</Label>
                  <Input
                    id="streetAddress"
                    value={formData.streetAddress}
                    onChange={(e) => handleInputChange("streetAddress", e.target.value)}
                    placeholder="123 Main Street"
                    className={errors.streetAddress ? "border-red-500" : ""}
                  />
                  {errors.streetAddress && (
                    <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.streetAddress}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                      placeholder="Toronto"
                      className={errors.city ? "border-red-500" : ""}
                    />
                    {errors.city && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.city}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="province">Province *</Label>
                    <Select value={formData.province} onValueChange={(value) => handleInputChange("province", value)}>
                      <SelectTrigger className={errors.province ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select province" />
                      </SelectTrigger>
                      <SelectContent>
                        {provinces.map(province => (
                          <SelectItem key={province} value={province}>{province}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.province && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.province}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="postalCode">Postal Code *</Label>
                    <Input
                      id="postalCode"
                      value={formData.postalCode}
                      onChange={(e) => handleInputChange("postalCode", e.target.value)}
                      placeholder="M5V 3A8"
                      className={errors.postalCode ? "border-red-500" : ""}
                    />
                    {errors.postalCode && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.postalCode}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Select value={formData.country} onValueChange={(value) => handleInputChange("country", value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Canada">Canada</SelectItem>
                        <SelectItem value="United States">United States</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Equipment Types & Coverage Areas */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-blue-600" />
                  Equipment Types & Coverage Areas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Equipment Types */}
                <div>
                  <Label className="text-base font-medium mb-3 block">Equipment Types</Label>
                  
                  {/* Predefined Equipment Types */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mb-4">
                    {[
                      "Open Trailer", "Enclosed Trailer", "Single Car Trailer", "Multi-Car Trailer",
                      "Flatbed", "Step Deck", "Lowboy", "Hotshot"
                    ].map((equipment) => (
                      <Button
                        key={equipment}
                        type="button"
                        variant={formData.equipmentTypes.includes(equipment) ? "default" : "outline"}
                        size="sm"
                        className={`justify-start text-xs ${formData.equipmentTypes.includes(equipment) ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}
                        onClick={() => {
                          if (formData.equipmentTypes.includes(equipment)) {
                            removeEquipmentType(equipment)
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              equipmentTypes: [...prev.equipmentTypes, equipment]
                            }))
                          }
                        }}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {equipment}
                      </Button>
                    ))}
                  </div>
                  
                  {/* Selected Equipment Types */}
                  {formData.equipmentTypes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {formData.equipmentTypes.map((equipment) => (
                        <Badge key={equipment} variant="outline" className="flex items-center gap-1">
                          {equipment}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-500"
                            onClick={() => removeEquipmentType(equipment)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {/* Custom Equipment Input */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add custom equipment type"
                      value={newEquipment}
                      onChange={(e) => setNewEquipment(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addEquipmentType()}
                    />
                    <Button type="button" onClick={addEquipmentType} variant="outline">
                      Add
                    </Button>
                  </div>
                </div>

                {/* Coverage Areas */}
                <div>
                  <Label className="text-base font-medium mb-3 block">Coverage Areas</Label>
                  
                  {/* Canadian Provinces */}
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Canadian Provinces</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {[
                        "Ontario", "Quebec", "British Columbia", "Alberta", "Saskatchewan", "Manitoba",
                        "Nova Scotia", "New Brunswick", "Prince Edward Island", "Newfoundland and Labrador",
                        "Northwest Territories", "Yukon", "Nunavut"
                      ].map((area) => (
                        <Button
                          key={area}
                          type="button"
                          variant={formData.coverageAreas.includes(area) ? "default" : "outline"}
                          size="sm"
                          className={`justify-start text-xs ${formData.coverageAreas.includes(area) ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}
                          onClick={() => {
                            if (formData.coverageAreas.includes(area)) {
                              removeCoverageArea(area)
                            } else {
                              setFormData(prev => ({
                                ...prev,
                                coverageAreas: [...prev.coverageAreas, area]
                              }))
                            }
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {area}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  {/* US States */}
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">US States</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {[
                        "Illinois", "Texas", "California", "Florida", "New York", "Michigan",
                        "Washington", "Nevada", "Arizona", "Colorado", "Montana", "Idaho"
                      ].map((area) => (
                        <Button
                          key={area}
                          type="button"
                          variant={formData.coverageAreas.includes(area) ? "default" : "outline"}
                          size="sm"
                          className={`justify-start text-xs ${formData.coverageAreas.includes(area) ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}
                          onClick={() => {
                            if (formData.coverageAreas.includes(area)) {
                              removeCoverageArea(area)
                            } else {
                              setFormData(prev => ({
                                ...prev,
                                coverageAreas: [...prev.coverageAreas, area]
                              }))
                            }
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {area}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Selected Coverage Areas */}
                  {formData.coverageAreas.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {formData.coverageAreas.map((area) => (
                        <Badge key={area} variant="secondary" className="flex items-center gap-1">
                          {area}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-500"
                            onClick={() => removeCoverageArea(area)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {/* Custom Coverage Area Input */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add custom coverage area"
                      value={newCoverageArea}
                      onChange={(e) => setNewCoverageArea(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addCoverageArea()}
                    />
                    <Button type="button" onClick={addCoverageArea} variant="outline">
                      Add
                    </Button>
                  </div>
                </div>

                {/* Specialties */}
                <div>
                  <Label className="text-base font-medium">Specialties</Label>
                  <div className="flex flex-wrap gap-2 mt-2 mb-3">
                    {formData.specialties.map((specialty) => (
                      <Badge key={specialty} variant="outline" className="flex items-center gap-1">
                        {specialty}
                        <X
                          className="h-3 w-3 cursor-pointer hover:text-red-500"
                          onClick={() => removeSpecialty(specialty)}
                        />
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add specialty (e.g., Luxury Vehicles)"
                      value={newSpecialty}
                      onChange={(e) => setNewSpecialty(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addSpecialty()}
                    />
                    <Button type="button" onClick={addSpecialty} variant="outline">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="capacity">Fleet Capacity</Label>
                  <Input
                    id="capacity"
                    value={formData.capacity}
                    onChange={(e) => handleInputChange("capacity", e.target.value)}
                    placeholder="Number of vehicles"
                    type="number"
                    min="1"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Insurance & Compliance */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  Insurance & Compliance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="insuranceCompany">Insurance Company</Label>
                  <Input
                    id="insuranceCompany"
                    value={formData.insuranceCompany}
                    onChange={(e) => handleInputChange("insuranceCompany", e.target.value)}
                    placeholder="Insurance provider"
                  />
                </div>

                <div>
                  <Label htmlFor="liabilityCoverage">Liability Coverage</Label>
                  <Input
                    id="liabilityCoverage"
                    value={formData.liabilityCoverage}
                    onChange={(e) => handleInputChange("liabilityCoverage", e.target.value)}
                    placeholder="$1,000,000"
                  />
                </div>

                <div>
                  <Label htmlFor="cargoCoverage">Cargo Coverage</Label>
                  <Input
                    id="cargoCoverage"
                    value={formData.cargoCoverage}
                    onChange={(e) => handleInputChange("cargoCoverage", e.target.value)}
                    placeholder="$100,000"
                  />
                </div>

                <div>
                  <Label htmlFor="autoCoverage">Auto Coverage</Label>
                  <Input
                    id="autoCoverage"
                    value={formData.autoCoverage}
                    onChange={(e) => handleInputChange("autoCoverage", e.target.value)}
                    placeholder="$1,000,000"
                  />
                </div>

                <div>
                  <Label htmlFor="insuranceExpiry">Insurance Expiry *</Label>
                  <Input
                    id="insuranceExpiry"
                    value={formData.insuranceExpiry}
                    onChange={(e) => handleInputChange("insuranceExpiry", e.target.value)}
                    type="date"
                    className={errors.insuranceExpiry ? "border-red-500" : ""}
                  />
                  {errors.insuranceExpiry && (
                    <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.insuranceExpiry}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Financial Information */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-blue-600" />
                  Financial Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="paymentTerms">Payment Terms</Label>
                  <Select value={formData.paymentTerms} onValueChange={(value) => handleInputChange("paymentTerms", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment terms" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentTermsOptions.map(term => (
                        <SelectItem key={term} value={term}>{term}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="creditScore">Credit Score</Label>
                  <Select value={formData.creditScore} onValueChange={(value) => handleInputChange("creditScore", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select credit score" />
                    </SelectTrigger>
                    <SelectContent>
                      {creditScoreOptions.map(score => (
                        <SelectItem key={score} value={score}>{score}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="ratePerMile">Rate Per Mile ($)</Label>
                  <Input
                    id="ratePerMile"
                    value={formData.ratePerMile}
                    onChange={(e) => handleInputChange("ratePerMile", e.target.value)}
                    placeholder="1.50"
                    type="number"
                    step="0.01"
                    min="0"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Carrier Preferences */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                  Carrier Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => handleInputChange("status", value as any)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="preferred" 
                    checked={formData.preferred}
                    onCheckedChange={(checked) => handleInputChange("preferred", checked)}
                  />
                  <Label htmlFor="preferred" className="text-sm font-medium">
                    Mark as Preferred Carrier
                  </Label>
                </div>
                <p className="text-xs text-gray-500 ml-6">Preferred carriers will be prioritized in quote sourcing and carrier recommendations.</p>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="verified" 
                    checked={formData.verified}
                    onCheckedChange={(checked) => handleInputChange("verified", checked)}
                  />
                  <Label htmlFor="verified" className="text-sm font-medium">
                    Verified Carrier
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => handleInputChange("notes", e.target.value)}
                  placeholder="Add any additional notes about this carrier..."
                  rows={4}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Form Actions */}
        <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-sm text-gray-600">
                <span className="text-red-500">*</span> Required fields
              </div>
              <div className="flex gap-3">
                <Button onClick={handleBack} variant="outline" className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50">
                  Cancel
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={isSubmitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Adding Carrier...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Add Carrier
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}