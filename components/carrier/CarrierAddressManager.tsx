"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  MapPin,
  Edit,
  Save,
  X,
  ExternalLink,
  Copy,
  CheckCircle
} from "lucide-react"

interface AddressInfo {
  streetAddress: string
  city: string
  province: string
  postalCode: string
  country: string
}

interface CarrierAddressManagerProps {
  carrierId: string
  address: AddressInfo
  onAddressUpdate: (address: AddressInfo) => Promise<boolean>
}

export default function CarrierAddressManager({
  carrierId,
  address,
  onAddressUpdate
}: CarrierAddressManagerProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingAddress, setEditingAddress] = useState<AddressInfo>(address)
  const [isSaving, setIsSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const provinces = [
    "Alberta", "British Columbia", "Manitoba", "New Brunswick",
    "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia",
    "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"
  ]

  const countries = ["Canada", "United States"]

  const validateAddress = () => {
    const newErrors: Record<string, string> = {}

    if (!editingAddress.streetAddress.trim()) {
      newErrors.streetAddress = "Street address is required"
    }
    if (!editingAddress.city.trim()) {
      newErrors.city = "City is required"
    }
    if (!editingAddress.province.trim()) {
      newErrors.province = "Province is required"
    }
    if (!editingAddress.postalCode.trim()) {
      newErrors.postalCode = "Postal code is required"
    }

    // Postal code format validation (Canadian)
    if (editingAddress.country === "Canada" && editingAddress.postalCode) {
      const canadianPostalRegex = /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/
      if (!canadianPostalRegex.test(editingAddress.postalCode)) {
        newErrors.postalCode = "Invalid Canadian postal code format (e.g., K1A 0A6)"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateAddress()) {
      return
    }

    setIsSaving(true)
    
    try {
      const success = await onAddressUpdate(editingAddress)
      if (success) {
        setIsEditing(false)
        setErrors({})
      }
    } catch (error) {
      console.error("Error updating address:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingAddress(address)
    setIsEditing(false)
    setErrors({})
  }

  const handleInputChange = (field: keyof AddressInfo, value: string) => {
    setEditingAddress(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const formatFullAddress = () => {
    const { streetAddress, city, province, postalCode, country } = address
    return `${streetAddress}, ${city}, ${province} ${postalCode}, ${country}`
  }

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(formatFullAddress())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy address:", error)
    }
  }

  const openInMaps = () => {
    const query = encodeURIComponent(formatFullAddress())
    const url = `https://www.google.com/maps/search/?api=1&query=${query}`
    window.open(url, '_blank')
  }

  return (
    <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            Company Address
          </CardTitle>
          {!isEditing ? (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={copyAddress}>
                {copied ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button variant="ghost" size="sm" onClick={openInMaps}>
                <ExternalLink className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-1" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={handleCancel}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isEditing ? (
          // Edit mode
          <div className="space-y-4">
            <div>
              <Label htmlFor="streetAddress">Street Address *</Label>
              <Input
                id="streetAddress"
                value={editingAddress.streetAddress}
                onChange={(e) => handleInputChange("streetAddress", e.target.value)}
                placeholder="123 Main Street"
                className={errors.streetAddress ? "border-red-500" : ""}
              />
              {errors.streetAddress && (
                <p className="text-sm text-red-600 mt-1">{errors.streetAddress}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={editingAddress.city}
                  onChange={(e) => handleInputChange("city", e.target.value)}
                  placeholder="Toronto"
                  className={errors.city ? "border-red-500" : ""}
                />
                {errors.city && (
                  <p className="text-sm text-red-600 mt-1">{errors.city}</p>
                )}
              </div>
              <div>
                <Label htmlFor="province">Province *</Label>
                <Select
                  value={editingAddress.province}
                  onValueChange={(value) => handleInputChange("province", value)}
                >
                  <SelectTrigger className={errors.province ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select province" />
                  </SelectTrigger>
                  <SelectContent>
                    {provinces.map(province => (
                      <SelectItem key={province} value={province}>
                        {province}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.province && (
                  <p className="text-sm text-red-600 mt-1">{errors.province}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="postalCode">Postal Code *</Label>
                <Input
                  id="postalCode"
                  value={editingAddress.postalCode}
                  onChange={(e) => handleInputChange("postalCode", e.target.value.toUpperCase())}
                  placeholder="K1A 0A6"
                  className={errors.postalCode ? "border-red-500" : ""}
                />
                {errors.postalCode && (
                  <p className="text-sm text-red-600 mt-1">{errors.postalCode}</p>
                )}
              </div>
              <div>
                <Label htmlFor="country">Country *</Label>
                <Select
                  value={editingAddress.country}
                  onValueChange={(value) => handleInputChange("country", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map(country => (
                      <SelectItem key={country} value={country}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        ) : (
          // View mode
          <div className="space-y-3">
            <div className="text-sm text-gray-900 leading-relaxed">
              <div className="font-medium">{address.streetAddress}</div>
              <div>{address.city}, {address.province} {address.postalCode}</div>
              <div>{address.country}</div>
            </div>
            
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={copyAddress}
                className="text-xs"
              >
                {copied ? (
                  <>
                    <CheckCircle className="h-3 w-3 mr-1 text-green-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={openInMaps}
                className="text-xs"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                View on Maps
              </Button>
            </div>
          </div>
        )}

        {/* Address Validation Info */}
        {!isEditing && (
          <div className="pt-3 border-t">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Address Format</span>
              <span className="text-green-600 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Valid
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}