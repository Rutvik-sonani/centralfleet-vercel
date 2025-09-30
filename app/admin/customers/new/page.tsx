"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
import { ArrowLeft, Plus, X, Building2, User, MapPin, CreditCard, Settings } from "lucide-react"
import { useRouter } from "next/navigation"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"

interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  isPrimary: boolean
  billingAddress: {
    address: string
    city: string
    province: string
    postalCode: string
    country: string
    placeDetails: any
  }
  billingAddressValue: string
}

interface Address {
  id: string
  label: string
  street: string
  city: string
  province: string
  postalCode: string
  isPrimary: boolean
  formattedAddress: string
  placeDetails: any
}

export default function NewCustomerPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [companyName, setCompanyName] = useState("")
  const [customerType, setCustomerType] = useState("")

  // Contacts state
  const [contacts, setContacts] = useState<Contact[]>([
    {
      id: "1",
      name: "",
      title: "",
      email: "",
      phone: "",
      isPrimary: true,
      billingAddress: {
        address: "",
        city: "",
        province: "",
        postalCode: "",
        country: "US",
        placeDetails: null
      },
      billingAddressValue: ""
    },
  ])

  // Addresses state
  const [addresses, setAddresses] = useState<Address[]>([
    {
      id: "1",
      label: "Main Office",
      street: "",
      city: "",
      province: "",
      postalCode: "",
      isPrimary: true,
      formattedAddress: "",
      placeDetails: null,
    },
  ])

  // Account settings
  const [creditLimit, setCreditLimit] = useState("")
  const [paymentTerms, setPaymentTerms] = useState("")
  const [accountManager, setAccountManager] = useState("")

  // Preferences
  const [isPreferred, setIsPreferred] = useState(false)
  const [notes, setNotes] = useState("")


  // Extract address components from Google Places data
  const extractAddressComponents = (placeDetails: any) => {
    if (!placeDetails || !placeDetails.address_components) {
      return {}
    }

    let street = ""
    let city = ""
    let province = ""
    let postalCode = ""
    let country = ""

    placeDetails.address_components.forEach((component: any) => {
      const types = component.types

      // Street address extraction
      if (types.includes("street_number")) {
        street = component.long_name + " "
      } else if (types.includes("route")) {
        street += component.long_name
      }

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

    console.log("Extracted address components:", { street, city, province, postalCode, country })
    console.log("Formatted address:", placeDetails.formatted_address)
    return { street, city, province, postalCode, country }
  }

  // Extract address components from Google Places data (for billing addresses)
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


  // Title/Position options
  const titleOptions = [
    "General Manager",
    "Operations Manager",
    "Fleet Manager",
    "Procurement Manager",
    "Sales Manager",
    "Owner",
    "President",
    "Vice President",
    "Director",
    "Coordinator",
    "Supervisor",
    "Other",
  ]

  const handleAddContact = () => {
    const newContact: Contact = {
      id: Date.now().toString(),
      name: "",
      title: "",
      email: "",
      phone: "",
      isPrimary: false,
      billingAddress: {
        address: "",
        city: "",
        province: "",
        postalCode: "",
        country: "US",
        placeDetails: null
      },
      billingAddressValue: ""
    }
    setContacts([...contacts, newContact])
  }

  const handleRemoveContact = (contactId: string) => {
    if (contacts.length > 1) {
      setContacts(contacts.filter((c) => c.id !== contactId))
    }
  }

  const handleContactChange = useCallback((contactId: string, field: keyof Contact, value: string | boolean) => {
    setContacts(prevContacts => 
      prevContacts.map((contact) => (contact.id === contactId ? { ...contact, [field]: value } : contact))
    )
  }, [])

  const handleContactBillingAddressChange = useCallback((contactId: string, field: string, value: string) => {
    setContacts(prevContacts => 
      prevContacts.map((contact) => 
        contact.id === contactId 
          ? { 
              ...contact, 
              billingAddress: { 
                ...contact.billingAddress, 
                [field]: value 
              } 
            } 
          : contact
      )
    )
  }, [])

  const handleContactBillingAddressAutocomplete = useCallback((contactId: string, address: string, placeDetails?: any) => {
    const addressComponents = placeDetails ? extractBillingAddressComponents(placeDetails) : {}
    
    setContacts(prevContacts => 
      prevContacts.map((contact) => 
        contact.id === contactId 
          ? { 
              ...contact, 
              billingAddressValue: address,
              billingAddress: {
                ...contact.billingAddress,
                address,
                city: addressComponents.city || contact.billingAddress.city,
                province: addressComponents.province || contact.billingAddress.province,
                postalCode: addressComponents.postalCode || contact.billingAddress.postalCode,
                country: addressComponents.country || contact.billingAddress.country,
                placeDetails: placeDetails || contact.billingAddress.placeDetails
              }
            } 
          : contact
      )
    )
  }, [])

  const handleSetPrimaryContact = (contactId: string) => {
    setContacts(
      contacts.map((contact) => ({
        ...contact,
        isPrimary: contact.id === contactId,
      })),
    )
  }

  const handleAddAddress = () => {
    const newAddress: Address = {
      id: Date.now().toString(),
      label: `Address ${addresses.length + 1}`,
      street: "",
      city: "",
      province: "",
      postalCode: "",
      isPrimary: false,
      formattedAddress: "",
      placeDetails: null,
    }
    setAddresses([...addresses, newAddress])
  }

  const handleRemoveAddress = (addressId: string) => {
    if (addresses.length > 1) {
      setAddresses(addresses.filter((a) => a.id !== addressId))
    }
  }

  const handleAddressChange = (addressId: string, field: keyof Address, value: string | boolean) => {
    setAddresses(addresses.map((address) => (address.id === addressId ? { ...address, [field]: value } : address)))
  }

  const handleAddressAutocomplete = (addressId: string, address: string, placeDetails?: any) => {
    const addressComponents = placeDetails ? extractAddressComponents(placeDetails) : {}
    
    setAddresses(prevAddresses => 
      prevAddresses.map((addr) => 
        addr.id === addressId 
          ? { 
              ...addr, 
              formattedAddress: address,
              street: addressComponents.street || addr.street,
              city: addressComponents.city || addr.city,
              province: addressComponents.province || addr.province,
              postalCode: addressComponents.postalCode || addr.postalCode,
              placeDetails: placeDetails || addr.placeDetails
            } 
          : addr
      )
    )
  }

  const handleSetPrimaryAddress = (addressId: string) => {
    setAddresses(
      addresses.map((address) => ({
        ...address,
        isPrimary: address.id === addressId,
      })),
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Get primary contact
      const primaryContact = contacts.find(c => c.isPrimary) || contacts[0]
      
      // Get primary address
      const primaryAddress = addresses.find(a => a.isPrimary) || addresses[0]

      // Prepare customer data for API
      const customerData = {
        first_name: primaryContact.name.split(' ')[0] || '',
        last_name: primaryContact.name.split(' ').slice(1).join(' ') || '',
        email: primaryContact.email,
        phone: primaryContact.phone,
        company: companyName,
        customer_type: customerType === 'individual' ? 'individual' : 'business',
        // Use primary contact's billing address as main billing address
        billingAddress: contacts.find(c => c.isPrimary)?.billingAddress?.address ? {
          fullName: `${contacts.find(c => c.isPrimary)?.name}`,
          address: contacts.find(c => c.isPrimary)?.billingAddress?.address.trim(),
          city: contacts.find(c => c.isPrimary)?.billingAddress?.city.trim(),
          province: contacts.find(c => c.isPrimary)?.billingAddress?.province.trim(),
          postalCode: contacts.find(c => c.isPrimary)?.billingAddress?.postalCode.trim(),
          country: contacts.find(c => c.isPrimary)?.billingAddress?.country,
          placeDetails: contacts.find(c => c.isPrimary)?.billingAddress?.placeDetails
        } : null,
        addresses: addresses.filter(addr => addr.formattedAddress).map(addr => ({
          label: addr.label,
          address: addr.formattedAddress.trim(),
          street: addr.street.trim(),
          city: addr.city.trim(),
          province: addr.province.trim(),
          postalCode: addr.postalCode.trim(),
          isPrimary: addr.isPrimary,
          placeDetails: addr.placeDetails
        })),
        // Include all contacts for storage
        contacts: contacts.map(contact => ({
          name: contact.name.trim(),
          title: contact.title.trim(),
          email: contact.email.trim(),
          phone: contact.phone.trim(),
          isPrimary: contact.isPrimary,
          billingAddress: contact.billingAddress.address ? {
            address: contact.billingAddress.address.trim(),
            city: contact.billingAddress.city.trim(),
            province: contact.billingAddress.province.trim(),
            postalCode: contact.billingAddress.postalCode.trim(),
            country: contact.billingAddress.country,
            placeDetails: contact.billingAddress.placeDetails
          } : null
        })),
        // Store additional data in a structured way
        additional_data: {
          customer_type_detail: customerType,
          account_settings: {
            credit_limit: creditLimit,
            payment_terms: paymentTerms,
            account_manager: accountManager
          },
          preferences: {
            is_preferred: isPreferred,
            notes: notes
          }
        }
      }

      console.log('Submitting customer data:', JSON.stringify(customerData, null, 2))
      
      const response = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(customerData),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to create customer')
      }

      // Success - redirect to customers list
      router.push('/admin/customers')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Failed to create customer:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()} className="p-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Customer</h1>
            <p className="text-gray-600">Create a new customer profile for your directory</p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <p className="text-red-600">{error}</p>
            </CardContent>
          </Card>
        )}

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
                  <Label htmlFor="companyName">Company Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Enter company name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="customerType">Customer Type <span className="text-red-500">*</span></Label>
                  <Select value={customerType} onValueChange={setCustomerType} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dealership">Dealership</SelectItem>
                      <SelectItem value="fleet">Fleet Company</SelectItem>
                      <SelectItem value="individual">Individual</SelectItem>
                      <SelectItem value="broker">Broker</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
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
                <div key={`contact-${contact.id}`} className="border rounded-lg p-4 space-y-4">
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
                      <Label htmlFor={`name-${contact.id}`}>Full Name <span className="text-red-500">*</span></Label>
                      <Input
                        id={`name-${contact.id}`}
                        value={contact.name}
                        onChange={(e) => handleContactChange(contact.id, "name", e.target.value)}
                        placeholder="John Smith"
                        required={contact.isPrimary}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`title-${contact.id}`}>Title/Position</Label>
                      <Select
                        value={contact.title}
                        onValueChange={(value) => handleContactChange(contact.id, "title", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select title" />
                        </SelectTrigger>
                        <SelectContent>
                          {titleOptions.map((title) => (
                            <SelectItem key={title} value={title}>
                              {title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor={`email-${contact.id}`}>Email Address <span className="text-red-500">*</span></Label>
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
                      <Label htmlFor={`phone-${contact.id}`}>Phone Number <span className="text-red-500">*</span></Label>
                      <Input
                        id={`phone-${contact.id}`}
                        value={contact.phone}
                        onChange={(e) => handleContactChange(contact.id, "phone", e.target.value)}
                        placeholder="(555) 123-4567"
                        required={contact.isPrimary}
                      />
                    </div>
                  </div>
                  {/* Billing Address for Contact */}
                  <div className="space-y-4">
                    <GoogleMapsAutocomplete
                      id={`billing-address-${contact.id}`}
                      label="Billing Address"
                      required
                      placeholder="Start typing a billing address..."
                      value={contact.billingAddressValue}
                      onChange={(value, placeDetails) => handleContactBillingAddressAutocomplete(contact.id, value, placeDetails)}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Business Addresses */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Business Addresses
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleAddAddress}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Address
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {addresses.map((address, index) => (
                <div key={address.id} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-gray-900">
                        {address.isPrimary ? "Primary Address" : address.label}
                      </h4>
                      {!address.isPrimary && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSetPrimaryAddress(address.id)}
                          className="text-xs"
                        >
                          Set as Primary
                        </Button>
                      )}
                    </div>
                    {addresses.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAddress(address.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor={`label-${address.id}`}>Address Label</Label>
                      <Input
                        id={`label-${address.id}`}
                        value={address.label}
                        onChange={(e) => handleAddressChange(address.id, "label", e.target.value)}
                        placeholder="Main Office, Warehouse, etc."
                      />
                    </div>
                    <div>
                      <GoogleMapsAutocomplete
                        id={`address-${address.id}`}
                        label="Address"
                        placeholder="Start typing an address..."
                        value={address.formattedAddress}
                        onChange={(value, placeDetails) => handleAddressAutocomplete(address.id, value, placeDetails)}
                        required={address.isPrimary}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Account Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                Account Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="creditLimit">Credit Limit</Label>
                  <Input
                    id="creditLimit"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                    placeholder="50000"
                    type="number"
                  />
                </div>
                <div>
                  <Label htmlFor="paymentTerms">Payment Terms</Label>
                  <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select terms" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="net-15">Net 15</SelectItem>
                      <SelectItem value="net-30">Net 30</SelectItem>
                      <SelectItem value="net-45">Net 45</SelectItem>
                      <SelectItem value="net-60">Net 60</SelectItem>
                      <SelectItem value="cod">COD</SelectItem>
                      <SelectItem value="prepaid">Prepaid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="accountManager">Account Manager</Label>
                  <Select value={accountManager} onValueChange={setAccountManager}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select manager" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sarah-wilson">Sarah Wilson</SelectItem>
                      <SelectItem value="david-chen">David Chen</SelectItem>
                      <SelectItem value="lisa-thompson">Lisa Thompson</SelectItem>
                      <SelectItem value="mike-johnson">Mike Johnson</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Customer Preferences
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
                  Mark as Preferred Customer
                </Label>
              </div>
              <p className="text-sm text-gray-500">
                Preferred customers receive priority service and may qualify for special rates.
              </p>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional notes about this customer..."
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
              {isSubmitting ? "Creating Customer..." : "Create Customer"}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}