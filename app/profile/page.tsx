"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { User, Building, Bell, Shield, CreditCard, Save, Edit, Loader2, Plus, MapPin } from "lucide-react"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableRow } from "@/components/ui/table"
import { useAuth } from "@/contexts/auth-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import AddressModal, { Address } from "@/components/ui/address-modal"
import AddressCard from "@/components/ui/address-card"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"
import { NotificationPreferences, defaultNotificationPreferences } from "@/lib/types/notification-preferences"

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth()
  const [activeSection, setActiveSection] = useState("personal")
  const [isEditing, setIsEditing] = useState(false)
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [showEmailConfirmDialog, setShowEmailConfirmDialog] = useState(false)
  const [pendingEmailChange, setPendingEmailChange] = useState('')
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    company: "",
    businessType: "customer",
    taxId: "",
    // Notification preferences
    emailQuoteUpdates: true,
    emailOrderUpdates: true,
    emailInvoiceNotices: true,
    emailQuoteExpiration: true,
    smsCriticalUpdates: true,
    smsQuoteExpiration: true,
    smsPaymentOverdue: true,
    smsEmergency: true,
  })

  // Billing address state
  const [billingAddress, setBillingAddress] = useState({
    fullName: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    country: "Canada",
    placeDetails: null
  })
  const [isBillingEditing, setIsBillingEditing] = useState(false)
  const [billingAddressValue, setBillingAddressValue] = useState("")

  // Store Google Maps place details for the address
  const [addressPlaceDetails, setAddressPlaceDetails] = useState<any>(null)

  // Address management state
  const [addresses, setAddresses] = useState<Address[]>([])
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)

  // Load user data from database when component mounts
  useEffect(() => {
    const loadUserProfile = async () => {
      if (isAuthenticated && !authLoading) {
        try {
          const response = await fetch('/api/profile/me', {
            credentials: 'include'
          })
          
          if (response.ok) {
            const data = await response.json()
            if (data.success && data.user) {
              // Map customerType from database to businessType for form
              let businessType = "individual" // Default
              if (data.user.customerType) {
                switch (data.user.customerType) {
                  case "DEALERSHIP":
                  case "dealership":
                    businessType = "auto_dealer"
                    break
                  case "INDIVIDUAL":
                  case "individual":
                    businessType = "individual"
                    break
                  case "FLEET":
                  case "fleet":
                    businessType = "fleet_manager"
                    break
                  default:
                    businessType = "individual"
                }
              }

              const notificationPrefs = data.user.notificationPreferences || defaultNotificationPreferences
              
              setFormData(prev => ({
                ...prev,
                firstName: data.user.firstName || "",
                lastName: data.user.lastName || "",
                email: data.user.email || "",
                phone: data.user.phone || "",
                address: data.user.address || "",
                company: data.user.company || "",
                businessType: businessType,
                taxId: data.user.taxId || "",
                // Notification preferences
                emailQuoteUpdates: notificationPrefs.emailQuoteUpdates,
                emailOrderUpdates: notificationPrefs.emailOrderUpdates,
                emailInvoiceNotices: notificationPrefs.emailInvoiceNotices,
                emailQuoteExpiration: notificationPrefs.emailQuoteExpiration,
                smsCriticalUpdates: notificationPrefs.smsCriticalUpdates,
                smsQuoteExpiration: notificationPrefs.smsQuoteExpiration,
                smsPaymentOverdue: notificationPrefs.smsPaymentOverdue,
                smsEmergency: notificationPrefs.smsEmergency,
              }))

              // Load billing address data
              if (data.user.billingAddress) {
                setBillingAddress({
                  ...data.user.billingAddress,
                  placeDetails: data.user.billingAddress.placeDetails || null
                })
                setBillingAddressValue(data.user.billingAddress.address || "")
              } else {
                // Set defaults if no billing address exists
                setBillingAddress({
                  fullName: `${data.user.firstName || ""} ${data.user.lastName || ""}`.trim(),
                  address: data.user.address || "",
                  city: "",
                  province: "",
                  postalCode: "",
                  country: "Canada",
                  placeDetails: null
                })
                setBillingAddressValue(data.user.address || "")
              }
              
              // Load addresses if they exist
              if (data.user.addresses && Array.isArray(data.user.addresses)) {
                setAddresses(data.user.addresses)
                
                // Find personal address and populate the form field
                const personalAddress = data.user.addresses.find((addr: any) => addr.isPersonal === true)
                if (personalAddress) {
                  setFormData(prev => ({
                    ...prev,
                    address: personalAddress.address || ""
                  }))
                  // Set place details if available
                  if (personalAddress.placeDetails) {
                    setAddressPlaceDetails(personalAddress.placeDetails)
                  }
                }
              } else if (data.user.address) {
                // Migrate old single address to new format
                const defaultAddress: Address = {
                  id: 'default-' + Date.now(),
                  name: 'Business Address',
                  address: data.user.address,
                  isMain: true
                }
                setAddresses([defaultAddress])
              }
            }
          }
        } catch (error) {
          console.error('Error loading user profile:', error)
        }
      }
    }
    
    loadUserProfile()
  }, [isAuthenticated, authLoading])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/login"
    }
  }, [isAuthenticated, authLoading])

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  // Section-specific editing functions
  const startEditing = (section: string) => {
    setEditingSection(section)
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setEditingSection(null)
    setIsEditing(false)
  }

  const handleAddressChange = (address: string, placeDetails?: any) => {
    setFormData((prev) => ({ ...prev, address }))
    setAddressPlaceDetails(placeDetails || null)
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

      // City extraction - try multiple types
      if (types.includes("locality")) {
        city = component.long_name
      } else if (types.includes("sublocality") && !city) {
        city = component.long_name
      } else if (types.includes("sublocality_level_1") && !city) {
        city = component.long_name
      } else if (types.includes("administrative_area_level_2") && !city) {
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

    console.log("Extracted address components:", { city, province, postalCode, country })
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

  const handleBillingAddressChange = (field: string, value: string) => {
    setBillingAddress((prev) => ({ ...prev, [field]: value }))
  }

  const handleSaveBillingAddress = async () => {
    // Simplified validation since Google Places provides validated addresses
    const validationErrors = []
    
    if (!billingAddress.fullName.trim()) {
      validationErrors.push('Full name is required')
    }
    
    if (!billingAddress.address.trim()) {
      validationErrors.push('Address is required')
    }
    
    if (validationErrors.length > 0) {
      setError(validationErrors.join(', '))
      return
    }

    setIsLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch('/api/profile/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          billingAddress: billingAddress,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess("Billing address updated successfully!")
        setIsBillingEditing(false)
        setEditingSection(null)
        setIsEditing(false)
        // Refresh user data from database
        await refreshUser()
      } else {
        setError(data.error || "Failed to update billing address")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    console.log('Frontend: handleSave called for section:', editingSection)
    console.log('Frontend: Current formData:', JSON.stringify(formData, null, 2))
    console.log('Frontend: Current addresses:', JSON.stringify(addresses, null, 2))
    console.log('Frontend: Current addressPlaceDetails:', JSON.stringify(addressPlaceDetails, null, 2))
    
    // Check if email is being changed
    if (editingSection === "personal" && formData.email !== user?.email) {
      console.log('Frontend: Email is being changed, showing confirmation dialog')
      setPendingEmailChange(formData.email)
      setShowEmailConfirmDialog(true)
      return
    }
    
    // Proceed with save if no email change or not personal section
    await performSave()
  }

  const performSave = async () => {
    setIsLoading(true)
    setError("")
    setSuccess("")

    const requestData = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      company: formData.company,
      phone: formData.phone,
      address: formData.address,
      addressPlaceDetails: addressPlaceDetails,
      businessType: formData.businessType,
      taxId: formData.taxId,
      addresses: addresses,
      notificationPreferences: {
        emailQuoteUpdates: formData.emailQuoteUpdates,
        emailOrderUpdates: formData.emailOrderUpdates,
        emailInvoiceNotices: formData.emailInvoiceNotices,
        emailQuoteExpiration: formData.emailQuoteExpiration,
        smsCriticalUpdates: formData.smsCriticalUpdates,
        smsQuoteExpiration: formData.smsQuoteExpiration,
        smsPaymentOverdue: formData.smsPaymentOverdue,
        smsEmergency: formData.smsEmergency,
      },
    }
    
    console.log('Frontend: Sending request data:', JSON.stringify(requestData, null, 2))

    try {
      const response = await fetch('/api/profile/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      })

      const data = await response.json()
      console.log('Frontend: Response received:', response.status, JSON.stringify(data, null, 2))

      if (response.ok && data.success) {
        console.log('Frontend: Profile update successful, refreshing user data')
        setSuccess("Profile updated successfully!")
        setEditingSection(null)
        setIsEditing(false)
        // Refresh user data from database
        await refreshUser()
        console.log('Frontend: User data refreshed')
        
        // Update form data with the response data to ensure UI reflects changes
        if (data.user) {
          setFormData(prev => ({
            ...prev,
            firstName: data.user.firstName || prev.firstName,
            lastName: data.user.lastName || prev.lastName,
            email: data.user.email || prev.email,
            phone: data.user.phone || prev.phone,
            address: data.user.address || prev.address,
            company: data.user.company || prev.company,
            taxId: data.user.taxId || prev.taxId,
          }))
          console.log('Frontend: Form data updated with response data')
        }
      } else {
        console.log('Frontend: Profile update failed:', data.error)
        setError(data.error || "Failed to update profile")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailConfirm = async () => {
    setShowEmailConfirmDialog(false)
    await performSave()
  }

  const handleEmailCancel = () => {
    setShowEmailConfirmDialog(false)
    setPendingEmailChange('')
    // Revert email to original value
    setFormData(prev => ({
      ...prev,
      email: user?.email || ''
    }))
  }

  const handleSaveNotificationPreferences = async () => {
    setIsLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch('/api/profile/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notificationPreferences: {
            emailQuoteUpdates: formData.emailQuoteUpdates,
            emailOrderUpdates: formData.emailOrderUpdates,
            emailInvoiceNotices: formData.emailInvoiceNotices,
            emailQuoteExpiration: formData.emailQuoteExpiration,
            smsCriticalUpdates: formData.smsCriticalUpdates,
            smsQuoteExpiration: formData.smsQuoteExpiration,
            smsPaymentOverdue: formData.smsPaymentOverdue,
            smsEmergency: formData.smsEmergency,
          },
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess("Notification preferences saved successfully!")
        // Refresh user data from database
        await refreshUser()
      } else {
        setError(data.error || "Failed to save notification preferences")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New passwords do not match")
      return
    }

    if (passwordData.newPassword.length < 6) {
      setError("New password must be at least 6 characters long")
      return
    }

    setPasswordLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch('/api/profile/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess("Password changed successfully!")
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: ""
        })
        setIsEditing(false)
      } else {
        setError(data.error || "Failed to change password")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setPasswordLoading(false)
    }
  }

  // Address management functions
  const handleAddAddress = () => {
    setEditingAddress(null)
    setIsAddressModalOpen(true)
  }

  const handleEditAddress = (address: Address) => {
    setEditingAddress(address)
    setIsAddressModalOpen(true)
  }

  const handleDeleteAddress = (addressId: string) => {
    if (addresses.length === 1) {
      alert("You must have at least one address.")
      return
    }
    
    const addressToDelete = addresses.find(addr => addr.id === addressId)
    if (addressToDelete?.isMain && addresses.length > 1) {
      // If deleting main address and there are others, set the first remaining as main
      const remainingAddresses = addresses.filter(addr => addr.id !== addressId)
      remainingAddresses[0].isMain = true
      setAddresses(remainingAddresses)
    } else {
      setAddresses(prev => prev.filter(addr => addr.id !== addressId))
    }
  }

  const handleSetMainAddress = (addressId: string) => {
    setAddresses(prev => prev.map(addr => ({
      ...addr,
      isMain: addr.id === addressId
    })))
  }

  const handleSaveAddress = (addressData: Omit<Address, 'id'>) => {
    if (editingAddress) {
      // Editing existing address
      setAddresses(prev => prev.map(addr => 
        addr.id === editingAddress.id 
          ? { ...addressData, id: editingAddress.id }
          : addressData.isMain ? { ...addr, isMain: false } : addr
      ))
    } else {
      // Adding new address
      const newAddress: Address = {
        ...addressData,
        id: 'addr-' + Date.now()
      }
      
      // If this is the first address, make it main
      if (addresses.length === 0) {
        newAddress.isMain = true
      }
      
      // If setting as main, unset others
      if (addressData.isMain) {
        setAddresses(prev => [
          ...prev.map(addr => ({ ...addr, isMain: false })),
          newAddress
        ])
      } else {
        setAddresses(prev => [...prev, newAddress])
      }
    }
  }

  const sections = [
    { id: "personal", label: "Personal Info", icon: User },
    { id: "company", label: "Company Info", icon: Building },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
    { id: "billing", label: "Billing", icon: CreditCard },
  ]



  if (authLoading) {
    return (
      <DashboardLayout currentPage="profile">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="profile">
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        {/* Alerts */}
        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="border-green-200 bg-green-50">
            <AlertDescription className="text-green-700">{success}</AlertDescription>
          </Alert>
        )}

        {/* Header */}
        <div className="flex flex-col space-y-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Profile Settings</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your account information and preferences</p>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="lg:hidden mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-1">
            <div className="flex">
              {sections.map((section) => {
                const Icon = section.icon
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex-1 flex items-center justify-center py-3 px-2 rounded-md transition-all duration-200 ${
                      activeSection === section.id
                        ? "bg-blue-600 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6">
          {/* Desktop Sidebar Navigation */}
          <div className="hidden lg:block lg:col-span-1">
            <Card className="card">
              <CardContent className="p-0">
                <nav className="space-y-1">
                  {sections.map((section) => {
                    const Icon = section.icon
                    return (
                      <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-none first:rounded-t-lg last:rounded-b-lg transition-colors ${
                          activeSection === section.id
                            ? "bg-blue-50 text-blue-700 border-r-2 border-blue-600"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                        }`}
                      >
                        <Icon className="h-4 w-4 mr-3" />
                        {section.label}
                      </button>
                    )
                  })}
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Personal Information */}
            {activeSection === "personal" && (
              <Card className="group">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <User className="h-5 w-5 mr-2" />
                        Personal Information
                      </CardTitle>
                      <CardDescription className="text-sm">Update your personal details and contact information</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing("personal")}
                      className="opacity-0 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity edit-button"
                    >
                      <Edit className="h-4 w-4 text-gray-400" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange("firstName", e.target.value)}
                        disabled={editingSection !== "personal"}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange("lastName", e.target.value)}
                        disabled={editingSection !== "personal"}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      disabled={editingSection !== "personal"}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      disabled={editingSection !== "personal"}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <GoogleMapsAutocomplete
                      id="address"
                      label="Address"
                      placeholder="Start typing your personal address..."
                      value={formData.address}
                      onChange={handleAddressChange}
                      disabled={editingSection !== "personal"}
                      required={false}
                    />
                  </div>

                  {editingSection === "personal" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button 
                        onClick={handleSave} 
                        size="sm" 
                        className="bg-blue-600 hover:bg-blue-700"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </>
                        )}
                      </Button>
                      <Button onClick={cancelEditing} size="sm" variant="outline" disabled={isLoading}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Company Information */}
            {activeSection === "company" && (
              <Card className="company-section-group">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <Building className="h-5 w-5 mr-2" />
                        Company Information
                      </CardTitle>
                      <CardDescription className="text-sm">Manage your business details and billing information</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing("company")}
                      className="opacity-0 company-section-group-hover:opacity-100 sm:opacity-0 sm:company-section-group-hover:opacity-100 transition-opacity edit-button"
                    >
                      <Edit className="h-4 w-4 text-gray-400" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company Name</Label>
                    <Input
                      id="company"
                      value={formData.company}
                      onChange={(e) => handleInputChange("company", e.target.value)}
                      disabled={editingSection !== "company"}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="businessType">Business Type</Label>
                    <Select
                      value={formData.businessType}
                      onValueChange={(value) => handleInputChange("businessType", value)}
                      disabled={editingSection !== "company"}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto_dealer">Auto Dealer</SelectItem>
                        <SelectItem value="rental_company">Rental Company</SelectItem>
                        <SelectItem value="fleet_manager">Fleet Manager</SelectItem>
                        <SelectItem value="individual">Individual</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Address Management Section */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1">
                        <Label className="text-base font-medium flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Manage Addresses
                        </Label>
                        <p className="text-sm text-gray-500 mt-1">
                          Add and manage your business addresses. Select one as your main address.
                        </p>
                      </div>
                      {editingSection === "company" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleAddAddress}
                          className="flex items-center gap-2 w-full sm:w-auto"
                        >
                          <Plus className="h-4 w-4" />
                          Add Address
                        </Button>
                      )}
                    </div>

                    <div className="space-y-3">
                      {addresses.length > 0 ? (
                        addresses.map((address) => (
                          <AddressCard
                            key={address.id}
                            address={address}
                            onEdit={handleEditAddress}
                            onDelete={handleDeleteAddress}
                            onSetMain={handleSetMainAddress}
                            isEditing={editingSection === "company"}
                          />
                        ))
                      ) : (
                        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                          <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-500 mb-2">No addresses added yet</p>
                          {editingSection === "company" && (
                            <Button variant="outline" size="sm" onClick={handleAddAddress}>
                              <Plus className="h-4 w-4 mr-2" />
                              Add Your First Address
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
{/* 
                  <div className="space-y-2">
                    <Label htmlFor="taxId">Tax ID / Business Number</Label>
                    <Input
                      id="taxId"
                      value={formData.taxId}
                      onChange={(e) => handleInputChange("taxId", e.target.value)}
                      disabled={!isEditing}
                      className="w-full"
                    />
                  </div> */}

                  {editingSection === "company" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button 
                        onClick={handleSave} 
                        size="sm" 
                        className="bg-blue-600 hover:bg-blue-700"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </>
                        )}
                      </Button>
                      <Button onClick={cancelEditing} size="sm" variant="outline" disabled={isLoading}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Notification Preferences */}
            {activeSection === "notifications" && (
              <Card className="group">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <Bell className="h-5 w-5 mr-2" />
                        Notification Preferences
                      </CardTitle>
                      <CardDescription className="text-sm">Manage your email and SMS notification settings</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing("notifications")}
                      className="opacity-0 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity edit-button"
                    >
                      <Edit className="h-4 w-4 text-gray-400" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  {/* Email Notifications */}
                  <div>
                    <h3 className="text-base font-medium text-gray-900 mb-4 sm:mb-6">Email Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Quote Updates</p>
                          <p className="text-xs text-gray-500">Receive emails when quotes are sent or updated</p>
                        </div>
                        <Switch
                          checked={formData.emailQuoteUpdates}
                          onCheckedChange={(checked) => handleInputChange("emailQuoteUpdates", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Order Status Updates</p>
                          <p className="text-xs text-gray-500">Pickup, transit, and delivery updates</p>
                        </div>
                        <Switch
                          checked={formData.emailOrderUpdates}
                          onCheckedChange={(checked) => handleInputChange("emailOrderUpdates", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Invoice & Payment Notices</p>
                          <p className="text-xs text-gray-500">Due dates, overdue, payment confirmations</p>
                        </div>
                        <Switch
                          checked={formData.emailInvoiceNotices}
                          onCheckedChange={(checked) => handleInputChange("emailInvoiceNotices", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Quote Expiration Reminders</p>
                          <p className="text-xs text-gray-500">24-hour warning before expiration</p>
                        </div>
                        <Switch
                          checked={formData.emailQuoteExpiration}
                          onCheckedChange={(checked) => handleInputChange("emailQuoteExpiration", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SMS Notifications */}
                  <div>
                    <h3 className="text-base font-medium text-gray-900 mb-4 sm:mb-6">SMS Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Critical Order Updates</p>
                          <p className="text-xs text-gray-500">Delays, issues, urgent status changes</p>
                        </div>
                        <Switch
                          checked={formData.smsCriticalUpdates}
                          onCheckedChange={(checked) => handleInputChange("smsCriticalUpdates", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Quote Expiration Alerts</p>
                          <p className="text-xs text-gray-500">Text reminder when quotes expire soon</p>
                        </div>
                        <Switch
                          checked={formData.smsQuoteExpiration}
                          onCheckedChange={(checked) => handleInputChange("smsQuoteExpiration", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Payment Overdue Alerts</p>
                          <p className="text-xs text-gray-500">SMS for overdue invoices</p>
                        </div>
                        <Switch
                          checked={formData.smsPaymentOverdue}
                          onCheckedChange={(checked) => handleInputChange("smsPaymentOverdue", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>

                      <div className="flex items-start sm:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">Emergency Communications</p>
                          <p className="text-xs text-gray-500">Urgent matters needing immediate attention</p>
                        </div>
                        <Switch
                          checked={formData.smsEmergency}
                          onCheckedChange={(checked) => handleInputChange("smsEmergency", checked)}
                          disabled={editingSection !== "notifications"}
                          className="flex-shrink-0"
                        />
                      </div>
                    </div>
                  </div>

                  {editingSection === "notifications" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button 
                        onClick={handleSaveNotificationPreferences} 
                        size="sm" 
                        className="bg-blue-600 hover:bg-blue-700"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </>
                        )}
                      </Button>
                      <Button onClick={cancelEditing} size="sm" variant="outline" disabled={isLoading}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Security Settings */}
            {activeSection === "security" && (
              <Card className="group">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <Shield className="h-5 w-5 mr-2" />
                        Security Settings
                      </CardTitle>
                      <CardDescription className="text-sm">Manage your account security and password</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing("security")}
                      className="opacity-0 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity edit-button"
                    >
                      <Edit className="h-4 w-4 text-gray-400" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <Input 
                        id="currentPassword" 
                        type="password" 
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, currentPassword: e.target.value}))}
                        disabled={editingSection !== "security"}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input 
                        id="newPassword" 
                        type="password" 
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, newPassword: e.target.value}))}
                        disabled={editingSection !== "security"}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <Input 
                        id="confirmPassword" 
                        type="password" 
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, confirmPassword: e.target.value}))}
                        disabled={editingSection !== "security"}
                        className="w-full"
                      />
                    </div>
                  </div>

                  {/* <div className="flex items-start sm:items-center justify-between gap-3 mt-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Two-Factor Authentication</p>
                      <p className="text-xs text-gray-500">Add an extra layer of security to your account</p>
                    </div>
                    <Switch disabled={!isEditing} className="flex-shrink-0" />
                  </div> */}

                  {editingSection === "security" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button 
                        onClick={handlePasswordChange}
                        size="sm"
                        className="bg-red-600 hover:bg-red-700 text-white"
                        disabled={passwordLoading}
                      >
                        {passwordLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Changing...
                          </>
                        ) : (
                          "Change Password"
                        )}
                      </Button>
                      <Button onClick={cancelEditing} size="sm" variant="outline" disabled={passwordLoading}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Billing Information */}
            {activeSection === "billing" && (
              <Card className="group">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <CreditCard className="h-5 w-5 mr-2" />
                        Billing Information
                      </CardTitle>
                      <CardDescription className="text-sm">Manage your payment methods and billing preferences</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        startEditing("billing")
                        setIsBillingEditing(true)
                      }}
                      className="opacity-0 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity edit-button"
                    >
                      <Edit className="h-4 w-4 text-gray-400" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <h3 className="text-base font-medium text-gray-900">Billing Address</h3>
                    </div>

                    {!isBillingEditing ? (
                      // Display mode
                      <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
                        {billingAddress.fullName ? (
                          <>
                            <p className="text-sm font-medium text-gray-900">{billingAddress.fullName}</p>
                            <p className="text-sm text-gray-500">{billingAddress.address}</p>
                            <p className="text-sm text-gray-500">
                              {billingAddress.city}, {billingAddress.province} {billingAddress.postalCode}
                            </p>
                            <p className="text-sm text-gray-500">{billingAddress.country}</p>
                          </>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No billing address set</p>
                        )}
                      </div>
                    ) : (
                      // Edit mode
                      <div className="space-y-4 p-4 border rounded-lg">
                        <div className="space-y-2">
                          <Label htmlFor="billingFullName">Full Name</Label>
                          <Input
                            id="billingFullName"
                            value={billingAddress.fullName}
                            onChange={(e) => handleBillingAddressChange("fullName", e.target.value)}
                            placeholder="Enter full name for billing"
                          />
                        </div>

                        <div className="space-y-2">
                          <GoogleMapsAutocomplete
                            id="billingAddress"
                            label="Address"
                            placeholder="Start typing your address..."
                            value={billingAddressValue}
                            onChange={handleBillingAddressAutocomplete}
                          />
                        </div>

                        {/* Display extracted address components (read-only) */}
                        {(billingAddress.city || billingAddress.province || billingAddress.postalCode || billingAddress.country) && (
                          <div className="bg-gray-50 rounded-lg p-4 border">
                            <h4 className="text-sm font-medium text-gray-700 mb-3">Address Details</h4>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              {billingAddress.city && (
                                <div>
                                  <span className="text-gray-500">City:</span>
                                  <span className="ml-2 text-gray-900">{billingAddress.city}</span>
                                </div>
                              )}
                              {billingAddress.province && (
                                <div>
                                  <span className="text-gray-500">Province/State:</span>
                                  <span className="ml-2 text-gray-900">{billingAddress.province}</span>
                                </div>
                              )}
                              {billingAddress.postalCode && (
                                <div>
                                  <span className="text-gray-500">Postal/ZIP Code:</span>
                                  <span className="ml-2 text-gray-900">{billingAddress.postalCode}</span>
                                </div>
                              )}
                              {billingAddress.country && (
                                <div>
                                  <span className="text-gray-500">Country:</span>
                                  <span className="ml-2 text-gray-900">{billingAddress.country}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                      </div>
                    )}
                  </div>

                  {editingSection === "billing" && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button 
                        onClick={handleSaveBillingAddress}
                        size="sm" 
                        className="bg-blue-600 hover:bg-blue-700"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </>
                        )}
                      </Button>
                      <Button 
                        onClick={() => {
                          cancelEditing()
                          setIsBillingEditing(false)
                        }} 
                        size="sm" 
                        variant="outline" 
                        disabled={isLoading}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        
        {/* Address Modal */}
        <AddressModal
          isOpen={isAddressModalOpen}
          onClose={() => setIsAddressModalOpen(false)}
          onSave={handleSaveAddress}
          editingAddress={editingAddress}
          title={editingAddress ? "Edit Address" : "Add New Address"}
        />

        {/* Email Change Confirmation Dialog */}
        {showEmailConfirmDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center mb-4">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    Confirm Email Change
                  </h3>
                </div>
              </div>
              
              <div className="mb-4">
                <p className="text-sm text-gray-600">
                  Are you sure you want to change your email address? This will impact your login credentials.
                </p>
                <div className="mt-2 p-3 bg-gray-50 rounded-md">
                  <p className="text-sm">
                    <span className="font-medium">Current:</span> {user?.email}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">New:</span> {pendingEmailChange}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3 justify-end">
                <Button
                  onClick={handleEmailCancel}
                  variant="outline"
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleEmailConfirm}
                  className="bg-yellow-600 hover:bg-yellow-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Confirm Change'
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
