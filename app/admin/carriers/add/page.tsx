"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { ArrowLeft, Plus, X, Building2, User, MapPin, Truck, Settings } from "lucide-react"
import { useRouter } from "next/navigation"

interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  isPrimary: boolean
}

export default function NewCarrierPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [companyName, setCompanyName] = useState("")
  const [dotNumber, setDotNumber] = useState("")
  const [mcNumber, setMcNumber] = useState("")
  const [companyAddress, setCompanyAddress] = useState({
    street: "",
    city: "",
    province: "",
    postalCode: "",
  })

  // Contacts state
  const [contacts, setContacts] = useState<Contact[]>([
    {
      id: "1",
      name: "",
      title: "",
      email: "",
      phone: "",
      isPrimary: true,
    },
  ])

  // Equipment types and coverage areas
  const [selectedEquipmentTypes, setSelectedEquipmentTypes] = useState<string[]>([])
  const [selectedCoverageAreas, setSelectedCoverageAreas] = useState<string[]>([])
  const [customEquipment, setCustomEquipment] = useState("")
  const [customCoverage, setCustomCoverage] = useState("")

  // Preferences
  const [isPreferred, setIsPreferred] = useState(false)
  const [notes, setNotes] = useState("")

  // Predefined options
  const equipmentOptions = [
    "Open Trailer",
    "Enclosed Trailer",
    "Single Car Trailer",
    "Multi-Car Trailer",
    "Flatbed",
    "Step Deck",
    "Lowboy",
    "Hotshot",
  ]

  const coverageOptions = [
    "Ontario",
    "Quebec",
    "British Columbia",
    "Alberta",
    "Saskatchewan",
    "Manitoba",
    "Nova Scotia",
    "New Brunswick",
    "Prince Edward Island",
    "Newfoundland and Labrador",
    "Northwest Territories",
    "Yukon",
    "Nunavut",
    "Texas",
    "California",
    "Florida",
    "New York",
    "Illinois",
  ]

  const handleAddContact = () => {
    const newContact: Contact = {
      id: Date.now().toString(),
      name: "",
      title: "",
      email: "",
      phone: "",
      isPrimary: false,
    }
    setContacts([...contacts, newContact])
  }

  const handleRemoveContact = (contactId: string) => {
    if (contacts.length > 1) {
      setContacts(contacts.filter((c) => c.id !== contactId))
    }
  }

  const handleContactChange = (contactId: string, field: keyof Contact, value: string | boolean) => {
    setContacts(contacts.map((contact) => (contact.id === contactId ? { ...contact, [field]: value } : contact)))
  }

  const handleSetPrimaryContact = (contactId: string) => {
    setContacts(
      contacts.map((contact) => ({
        ...contact,
        isPrimary: contact.id === contactId,
      })),
    )
  }

  const handleAddEquipmentType = (equipment: string) => {
    if (!selectedEquipmentTypes.includes(equipment)) {
      setSelectedEquipmentTypes([...selectedEquipmentTypes, equipment])
    }
  }

  const handleRemoveEquipmentType = (equipment: string) => {
    setSelectedEquipmentTypes(selectedEquipmentTypes.filter((e) => e !== equipment))
  }

  const handleAddCustomEquipment = () => {
    if (customEquipment.trim() && !selectedEquipmentTypes.includes(customEquipment.trim())) {
      setSelectedEquipmentTypes([...selectedEquipmentTypes, customEquipment.trim()])
      setCustomEquipment("")
    }
  }

  const handleAddCoverageArea = (area: string) => {
    if (!selectedCoverageAreas.includes(area)) {
      setSelectedCoverageAreas([...selectedCoverageAreas, area])
    }
  }

  const handleRemoveCoverageArea = (area: string) => {
    setSelectedCoverageAreas(selectedCoverageAreas.filter((a) => a !== area))
  }

  const handleAddCustomCoverage = () => {
    if (customCoverage.trim() && !selectedCoverageAreas.includes(customCoverage.trim())) {
      setSelectedCoverageAreas([...selectedCoverageAreas, customCoverage.trim()])
      setCustomCoverage("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Get the primary contact
      const primaryContact = contacts.find(c => c.isPrimary) || contacts[0]
      
      // Prepare carrier data matching the Prisma schema
      const carrierData = {
        // Generate unique carrier ID
        id: `CAR-${Date.now()}`,
        name: companyName,
        dotNumber: dotNumber,
        mcNumber: mcNumber,
        businessType: "Corporation", // Default value
        yearEstablished: new Date().getFullYear(),
        
        // Primary Contact Information
        contactName: primaryContact?.name || "",
        contactTitle: primaryContact?.title || "",
        contactEmail: primaryContact?.email || "",
        contactPhone: primaryContact?.phone || "",
        
        // Address Information
        streetAddress: companyAddress.street,
        city: companyAddress.city,
        province: companyAddress.province,
        postalCode: companyAddress.postalCode,
        country: "Canada",
        
        // Equipment and Coverage
        equipmentTypes: selectedEquipmentTypes,
        coverageAreas: selectedCoverageAreas,
        specialties: [],
        certifications: ["DOT Compliant"],
        capacity: 0,
        
        // Insurance Information (required by schema)
        insuranceCompany: "TBD",
        liabilityCoverage: "TBD",
        cargoCoverage: "TBD",
        autoCoverage: "TBD",
        insuranceExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        
        // Financial Information
        paymentTerms: "Net 30",
        creditScore: "Unrated",
        ratePerMile: 0,
        
        // Performance Metrics (defaults)
        rating: 0,
        performanceScore: 0,
        totalLoads: 0,
        activeLoads: 0,
        availableCapacity: 0,
        onTimeRate: 0,
        damageClaimRate: 0,
        avgResponseTime: 0,
        
        // Status and Flags
        status: "PENDING",
        preferred: isPreferred,
        verified: false,
        
        // Important Dates
        joinedDate: new Date(),
        
        // Notes
        notes: notes,
        
        // Additional contacts (non-primary)
        additionalContacts: contacts.filter(c => !c.isPrimary)
      }

      // Create carrier via API
      const response = await fetch('/api/carriers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(carrierData),
      })

      if (response.ok) {
        alert("Carrier created successfully!")
        router.push("/admin/carriers")
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create carrier')
      }
    } catch (error) {
      console.error('Error creating carrier:', error)
      alert(`Error creating carrier: ${error instanceof Error ? error.message : 'Please try again.'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DashboardLayout currentPage="carriers">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()} className="p-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Carrier</h1>
            <p className="text-gray-600">Create a new carrier profile for your network</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Company Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                Company Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="companyName">Company Name *</Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Enter company name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dotNumber">DOT Number *</Label>
                  <Input
                    id="dotNumber"
                    value={dotNumber}
                    onChange={(e) => setDotNumber(e.target.value)}
                    placeholder="DOT123456"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="mcNumber">MC Number</Label>
                  <Input
                    id="mcNumber"
                    value={mcNumber}
                    onChange={(e) => setMcNumber(e.target.value)}
                    placeholder="MC-123456"
                  />
                </div>
              </div>

              {/* Company Address */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-600" />
                  Company Address
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="street">Street Address</Label>
                    <Input
                      id="street"
                      value={companyAddress.street}
                      onChange={(e) => setCompanyAddress({ ...companyAddress, street: e.target.value })}
                      placeholder="123 Main Street"
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={companyAddress.city}
                      onChange={(e) => setCompanyAddress({ ...companyAddress, city: e.target.value })}
                      placeholder="Toronto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="province">Province/State</Label>
                    <Input
                      id="province"
                      value={companyAddress.province}
                      onChange={(e) => setCompanyAddress({ ...companyAddress, province: e.target.value })}
                      placeholder="ON"
                    />
                  </div>
                  <div>
                    <Label htmlFor="postalCode">Postal/Zip Code</Label>
                    <Input
                      id="postalCode"
                      value={companyAddress.postalCode}
                      onChange={(e) => setCompanyAddress({ ...companyAddress, postalCode: e.target.value })}
                      placeholder="M5V 3A8"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  Contact Information
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleAddContact}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Contact
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {contacts.map((contact, index) => (
                <div key={contact.id} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-gray-900">
                        {contact.isPrimary ? "Primary Contact" : `Contact ${index + 1}`}
                      </h4>
                      {!contact.isPrimary && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSetPrimaryContact(contact.id)}
                          className="text-xs"
                        >
                          Set as Primary
                        </Button>
                      )}
                    </div>
                    {contacts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveContact(contact.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor={`name-${contact.id}`}>Full Name *</Label>
                      <Input
                        id={`name-${contact.id}`}
                        value={contact.name}
                        onChange={(e) => handleContactChange(contact.id, "name", e.target.value)}
                        placeholder="John Smith"
                        required={contact.isPrimary}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`title-${contact.id}`}>Job Title</Label>
                      <Input
                        id={`title-${contact.id}`}
                        value={contact.title}
                        onChange={(e) => handleContactChange(contact.id, "title", e.target.value)}
                        placeholder="Operations Manager"
                      />
                    </div>
                    <div>
                      <Label htmlFor={`email-${contact.id}`}>Email Address *</Label>
                      <Input
                        id={`email-${contact.id}`}
                        type="email"
                        value={contact.email}
                        onChange={(e) => handleContactChange(contact.id, "email", e.target.value)}
                        placeholder="john@company.com"
                        required={contact.isPrimary}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`phone-${contact.id}`}>Phone Number *</Label>
                      <Input
                        id={`phone-${contact.id}`}
                        value={contact.phone}
                        onChange={(e) => handleContactChange(contact.id, "phone", e.target.value)}
                        placeholder="(555) 123-4567"
                        required={contact.isPrimary}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Equipment Types & Coverage Areas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-blue-600" />
                Equipment Types & Coverage Areas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Equipment Types */}
              <div className="space-y-3">
                <Label className="text-base font-medium">Equipment Types</Label>
                <div className="flex flex-wrap gap-2">
                  {selectedEquipmentTypes.map((equipment) => (
                    <Badge
                      key={equipment}
                      variant="secondary"
                      className="px-3 py-1 bg-blue-100 text-blue-800 border border-blue-200"
                    >
                      {equipment}
                      <button
                        type="button"
                        onClick={() => handleRemoveEquipmentType(equipment)}
                        className="ml-2 hover:text-blue-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {equipmentOptions
                    .filter((equipment) => !selectedEquipmentTypes.includes(equipment))
                    .map((equipment) => (
                      <Button
                        key={equipment}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddEquipmentType(equipment)}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {equipment}
                      </Button>
                    ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={customEquipment}
                    onChange={(e) => setCustomEquipment(e.target.value)}
                    placeholder="Add custom equipment type"
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" onClick={handleAddCustomEquipment}>
                    Add
                  </Button>
                </div>
              </div>

              {/* Coverage Areas */}
              <div className="space-y-3">
                <Label className="text-base font-medium">Coverage Areas</Label>
                <div className="flex flex-wrap gap-2">
                  {selectedCoverageAreas.map((area) => (
                    <Badge
                      key={area}
                      variant="secondary"
                      className="px-3 py-1 bg-green-100 text-green-800 border border-green-200"
                    >
                      {area}
                      <button
                        type="button"
                        onClick={() => handleRemoveCoverageArea(area)}
                        className="ml-2 hover:text-green-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {coverageOptions
                    .filter((area) => !selectedCoverageAreas.includes(area))
                    .map((area) => (
                      <Button
                        key={area}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddCoverageArea(area)}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {area}
                      </Button>
                    ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={customCoverage}
                    onChange={(e) => setCustomCoverage(e.target.value)}
                    placeholder="Add custom coverage area"
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" onClick={handleAddCustomCoverage}>
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Carrier Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Carrier Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="preferred"
                  checked={isPreferred}
                  onCheckedChange={(checked) => setIsPreferred(checked as boolean)}
                />
                <Label htmlFor="preferred" className="text-sm font-medium">
                  Mark as Preferred Carrier
                </Label>
              </div>
              <p className="text-sm text-gray-500">
                Preferred carriers will be prioritized in quote sourcing and carrier recommendations.
              </p>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional notes about this carrier..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end gap-4 pt-6 border-t">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700">
              {isSubmitting ? "Creating Carrier..." : "Create Carrier"}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}