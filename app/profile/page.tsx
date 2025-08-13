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
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import { NotificationPreferences, defaultNotificationPreferences } from "@/lib/types/notification-preferences"

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth()
  const [activeSection, setActiveSection] = useState("personal")
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })
  const [passwordLoading, setPasswordLoading] = useState(false)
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
    country: "Canada"
  })
  const [isBillingEditing, setIsBillingEditing] = useState(false)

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
                setBillingAddress(data.user.billingAddress)
              } else {
                // Set defaults if no billing address exists
                setBillingAddress({
                  fullName: `${data.user.firstName || ""} ${data.user.lastName || ""}`.trim(),
                  address: data.user.address || "",
                  city: "",
                  province: "",
                  postalCode: "",
                  country: "Canada"
                })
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

  const handleAddressChange = (address: string, placeDetails?: any) => {
    setFormData((prev) => ({ ...prev, address }))
    setAddressPlaceDetails(placeDetails || null)
  }

  const handleBillingAddressChange = (field: string, value: string) => {
    setBillingAddress((prev) => ({ ...prev, [field]: value }))
  }

  const handleSaveBillingAddress = async () => {
    // Client-side validation
    const validationErrors = []
    
    if (!billingAddress.fullName.trim()) {
      validationErrors.push('Full name is required')
    }
    
    if (!billingAddress.address.trim()) {
      validationErrors.push('Address is required')
    }
    
    if (!billingAddress.city.trim()) {
      validationErrors.push('City is required')
    }
    
    if (!billingAddress.province.trim()) {
      validationErrors.push('Province is required')
    }
    
    if (!billingAddress.postalCode.trim()) {
      validationErrors.push('Postal code is required')
    }
    
    if (!billingAddress.country.trim()) {
      validationErrors.push('Country is required')
    }
    
    // Postal code format validation
    if (billingAddress.country === 'Canada' && billingAddress.postalCode.trim()) {
      const canadianPostalRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/
      if (!canadianPostalRegex.test(billingAddress.postalCode.trim())) {
        validationErrors.push('Please enter a valid Canadian postal code (e.g., A1A 1A1)')
      }
    }
    
    if (billingAddress.country === 'United States' && billingAddress.postalCode.trim()) {
      const usZipRegex = /^\d{5}(-\d{4})?$/
      if (!usZipRegex.test(billingAddress.postalCode.trim())) {
        validationErrors.push('Please enter a valid US ZIP code (e.g., 12345 or 12345-6789)')
      }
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
          firstName: formData.firstName,
          lastName: formData.lastName,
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
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess("Profile updated successfully!")
        setIsEditing(false)
        // Refresh user data from database
        await refreshUser()
      } else {
        setError(data.error || "Failed to update profile")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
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
      <div className="space-y-6">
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
            <p className="text-gray-600 mt-1">Manage your account information and preferences</p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            {isEditing ? (
              <>
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsEditing(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Edit className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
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
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>Update your personal details and contact information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange("firstName", e.target.value)}
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange("lastName", e.target.value)}
                        disabled={!isEditing}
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
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="space-y-2">
                    <GoogleMapsAutocomplete
                      id="address"
                      label="Address"
                      placeholder="Start typing your personal address..."
                      value={formData.address}
                      onChange={handleAddressChange}
                      disabled={!isEditing}
                      required={false}
                    />
                  </div>


                </CardContent>
              </Card>
            )}

            {/* Company Information */}
            {activeSection === "company" && (
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Company Information
                  </CardTitle>
                  <CardDescription>Manage your business details and billing information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company Name</Label>
                    <Input
                      id="company"
                      value={formData.company}
                      onChange={(e) => handleInputChange("company", e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="businessType">Business Type</Label>
                    <Select
                      value={formData.businessType}
                      onValueChange={(value) => handleInputChange("businessType", value)}
                      disabled={!isEditing}
                    >
                      <SelectTrigger>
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
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-base font-medium flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Manage Addresses
                        </Label>
                        <p className="text-sm text-gray-500 mt-1">
                          Add and manage your business addresses. Select one as your main address.
                        </p>
                      </div>
                      {isEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleAddAddress}
                          className="flex items-center gap-2"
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
                            isEditing={isEditing}
                          />
                        ))
                      ) : (
                        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                          <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-500 mb-2">No addresses added yet</p>
                          {isEditing && (
                            <Button variant="outline" size="sm" onClick={handleAddAddress}>
                              <Plus className="h-4 w-4 mr-2" />
                              Add Your First Address
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="taxId">Tax ID / Business Number</Label>
                    <Input
                      id="taxId"
                      value={formData.taxId}
                      onChange={(e) => handleInputChange("taxId", e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notification Preferences */}
            {activeSection === "notifications" && (
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Notification Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Email Notifications */}
                  <div>
                    <h3 className="text-base font-medium text-gray-900 mb-6">Email Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Quote Updates</p>
                          <p className="text-xs text-gray-500">Receive emails when quotes are sent or updated</p>
                        </div>
                        <Switch
                          checked={formData.emailQuoteUpdates}
                          onCheckedChange={(checked) => handleInputChange("emailQuoteUpdates", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Order Status Updates</p>
                          <p className="text-xs text-gray-500">Pickup, transit, and delivery updates</p>
                        </div>
                        <Switch
                          checked={formData.emailOrderUpdates}
                          onCheckedChange={(checked) => handleInputChange("emailOrderUpdates", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Invoice & Payment Notices</p>
                          <p className="text-xs text-gray-500">Due dates, overdue, payment confirmations</p>
                        </div>
                        <Switch
                          checked={formData.emailInvoiceNotices}
                          onCheckedChange={(checked) => handleInputChange("emailInvoiceNotices", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Quote Expiration Reminders</p>
                          <p className="text-xs text-gray-500">24-hour warning before expiration</p>
                        </div>
                        <Switch
                          checked={formData.emailQuoteExpiration}
                          onCheckedChange={(checked) => handleInputChange("emailQuoteExpiration", checked)}
                          disabled={!isEditing}
                        />
                      </div>
                    </div>
                  </div>

                  {/* SMS Notifications */}
                  <div>
                    <h3 className="text-base font-medium text-gray-900 mb-6">SMS Notifications</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Critical Order Updates</p>
                          <p className="text-xs text-gray-500">Delays, issues, urgent status changes</p>
                        </div>
                        <Switch
                          checked={formData.smsCriticalUpdates}
                          onCheckedChange={(checked) => handleInputChange("smsCriticalUpdates", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Quote Expiration Alerts</p>
                          <p className="text-xs text-gray-500">Text reminder when quotes expire soon</p>
                        </div>
                        <Switch
                          checked={formData.smsQuoteExpiration}
                          onCheckedChange={(checked) => handleInputChange("smsQuoteExpiration", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Payment Overdue Alerts</p>
                          <p className="text-xs text-gray-500">SMS for overdue invoices</p>
                        </div>
                        <Switch
                          checked={formData.smsPaymentOverdue}
                          onCheckedChange={(checked) => handleInputChange("smsPaymentOverdue", checked)}
                          disabled={!isEditing}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Emergency Communications</p>
                          <p className="text-xs text-gray-500">Urgent matters needing immediate attention</p>
                        </div>
                        <Switch
                          checked={formData.smsEmergency}
                          onCheckedChange={(checked) => handleInputChange("smsEmergency", checked)}
                          disabled={!isEditing}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Security Settings */}
            {activeSection === "security" && (
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Security Settings
                  </CardTitle>
                  <CardDescription>Manage your account security and password</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <Input 
                        id="currentPassword" 
                        type="password" 
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, currentPassword: e.target.value}))}
                        disabled={!isEditing} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input 
                        id="newPassword" 
                        type="password" 
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, newPassword: e.target.value}))}
                        disabled={!isEditing} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <Input 
                        id="confirmPassword" 
                        type="password" 
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData(prev => ({...prev, confirmPassword: e.target.value}))}
                        disabled={!isEditing} 
                      />
                    </div>
                    {isEditing && (
                      <div className="pt-4">
                        <Button 
                          onClick={handlePasswordChange}
                          className="bg-red-600 hover:bg-red-700 text-white"
                          disabled={passwordLoading}
                        >
                          {passwordLoading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Changing Password...
                            </>
                          ) : (
                            "Change Password"
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Two-Factor Authentication</p>
                      <p className="text-xs text-gray-500">Add an extra layer of security to your account</p>
                    </div>
                    <Switch disabled={!isEditing} />
                  </div>


                </CardContent>
              </Card>
            )}

            {/* Billing Information */}
            {activeSection === "billing" && (
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Billing Information
                  </CardTitle>
                  <CardDescription>Manage your payment methods and billing preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">


                  <div className="mt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-medium text-gray-900">Billing Address</h3>
                      {!isBillingEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsBillingEditing(true)}
                          className="flex items-center gap-2"
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </Button>
                      )}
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
                          <Label htmlFor="billingAddress">Address</Label>
                          <Input
                            id="billingAddress"
                            value={billingAddress.address}
                            onChange={(e) => handleBillingAddressChange("address", e.target.value)}
                            placeholder="Street address"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="billingCity">City</Label>
                            <Input
                              id="billingCity"
                              value={billingAddress.city}
                              onChange={(e) => handleBillingAddressChange("city", e.target.value)}
                              placeholder="City"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="billingProvince">Province</Label>
                            <Select
                              value={billingAddress.province}
                              onValueChange={(value) => handleBillingAddressChange("province", value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select province" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="AB">Alberta</SelectItem>
                                <SelectItem value="BC">British Columbia</SelectItem>
                                <SelectItem value="MB">Manitoba</SelectItem>
                                <SelectItem value="NB">New Brunswick</SelectItem>
                                <SelectItem value="NL">Newfoundland and Labrador</SelectItem>
                                <SelectItem value="NS">Nova Scotia</SelectItem>
                                <SelectItem value="ON">Ontario</SelectItem>
                                <SelectItem value="PE">Prince Edward Island</SelectItem>
                                <SelectItem value="QC">Quebec</SelectItem>
                                <SelectItem value="SK">Saskatchewan</SelectItem>
                                <SelectItem value="NT">Northwest Territories</SelectItem>
                                <SelectItem value="NU">Nunavut</SelectItem>
                                <SelectItem value="YT">Yukon</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="billingPostalCode">Postal Code</Label>
                            <Input
                              id="billingPostalCode"
                              value={billingAddress.postalCode}
                              onChange={(e) => handleBillingAddressChange("postalCode", e.target.value)}
                              placeholder="A1A 1A1"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="billingCountry">Country</Label>
                            <Select
                              value={billingAddress.country}
                              onValueChange={(value) => handleBillingAddressChange("country", value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Canada">Canada</SelectItem>
                                <SelectItem value="United States">United States</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="flex justify-end space-x-3 pt-4">
                          <Button
                            variant="outline"
                            onClick={() => setIsBillingEditing(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handleSaveBillingAddress}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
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
                                Save Address
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>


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
      </div>
    </DashboardLayout>
  )
}
