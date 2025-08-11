"use client"

import { useState, useEffect } from "react"
import { Plus, MapPin, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"

interface SavedAddress {
  id: string
  name: string
  address: string
  isMain: boolean
  contactPerson?: string | null
  contactPhone?: string | null
  placeDetails: google.maps.places.PlaceResult | null
}

interface SavedAddressesModalProps {
  isOpen: boolean
  onClose: () => void
  onAddressSelect: (address: string, placeDetails: google.maps.places.PlaceResult, contactInfo?: { contactPerson?: string | null, contactPhone?: string | null }) => void
  onNewAddressSaved: (address: string, placeDetails: google.maps.places.PlaceResult) => void
}

export default function SavedAddressesModal({
  isOpen,
  onClose,
  onAddressSelect,
  onNewAddressSaved
}: SavedAddressesModalProps) {
  const [addresses, setAddresses] = useState<SavedAddress[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  
  // Add new address form state
  const [newAddressLabel, setNewAddressLabel] = useState("")
  const [newAddress, setNewAddress] = useState("")
  const [newAddressPlaceDetails, setNewAddressPlaceDetails] = useState<google.maps.places.PlaceResult | null>(null)
  const [newContactPerson, setNewContactPerson] = useState("")
  const [newContactPhone, setNewContactPhone] = useState("")

  // Fetch addresses when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchAddresses()
    }
  }, [isOpen])

  const fetchAddresses = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/addresses')
      const data = await response.json()
      
      if (data.success) {
        setAddresses(data.addresses)
      } else {
        setError(data.error || 'Failed to fetch addresses')
      }
    } catch (err) {
      console.error('Error fetching addresses:', err)
      setError('Failed to load saved addresses')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddressSelect = (address: SavedAddress) => {
    const contactInfo = {
      contactPerson: address.contactPerson,
      contactPhone: address.contactPhone
    }

    if (address.placeDetails) {
      onAddressSelect(address.address, address.placeDetails, contactInfo)
    } else {
      // If no placeDetails stored, create a basic place result
      const basicPlaceResult: google.maps.places.PlaceResult = {
        formatted_address: address.address,
        place_id: `saved_${address.id}`,
        address_components: [], // Empty but type-safe
        geometry: undefined
      }
      onAddressSelect(address.address, basicPlaceResult, contactInfo)
    }
  }

  const handleSaveNewAddress = async () => {
    if (!newAddress || !newAddressLabel.trim()) {
      setError('Please provide both an address and a label')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const response = await fetch('/api/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newAddressLabel.trim(),
          address: newAddress,
          contactPerson: newContactPerson.trim() || null,
          contactPhone: newContactPhone.trim() || null,
          placeDetails: newAddressPlaceDetails,
          isMain: false
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Add to local state for immediate UI update
        setAddresses(prev => [...prev, data.address])
        
        // Auto-fill the current field with the new address
        if (newAddressPlaceDetails) {
          onNewAddressSaved(newAddress, newAddressPlaceDetails)
        }
        
        // Reset form
        setNewAddressLabel("")
        setNewAddress("")
        setNewAddressPlaceDetails(null)
        setNewContactPerson("")
        setNewContactPhone("")
        setShowAddForm(false)
      } else {
        setError(data.error || 'Failed to save address')
      }
    } catch (err) {
      console.error('Error saving address:', err)
      setError('Failed to save address')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelAddForm = () => {
    setShowAddForm(false)
    setNewAddressLabel("")
    setNewAddress("")
    setNewAddressPlaceDetails(null)
    setNewContactPerson("")
    setNewContactPhone("")
    setError(null)
  }

  const handleNewAddressChange = (value: string, placeDetails?: google.maps.places.PlaceResult) => {
    setNewAddress(value)
    setNewAddressPlaceDetails(placeDetails || null)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Saved Addresses</DialogTitle>
          <DialogDescription>
            Select from your saved addresses or add a new one
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading addresses...</span>
            </div>
          )}

          {/* No Addresses */}
          {!isLoading && addresses.length === 0 && (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">No saved addresses yet</p>
              <Button onClick={() => setShowAddForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Address
              </Button>
            </div>
          )}

          {/* Addresses List */}
          {!isLoading && addresses.length > 0 && (
            <div className="space-y-3">
              {addresses.map((address) => (
                <Card key={address.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-gray-900">{address.name}</h4>
                          {address.isMain && (
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              Main
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{address.address}</p>
                        {(address.contactPerson || address.contactPhone) && (
                          <div className="text-xs text-gray-500 space-y-1">
                            {address.contactPerson && (
                              <p>Contact: {address.contactPerson}</p>
                            )}
                            {address.contactPhone && (
                              <p>Phone: {address.contactPhone}</p>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleAddressSelect(address)}
                        className="ml-3"
                      >
                        Select
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Add New Address Button */}
              {!showAddForm && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowAddForm(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Address
                </Button>
              )}
            </div>
          )}

          {/* Add New Address Form */}
          {showAddForm && (
            <Card className="border-2 border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <h4 className="font-medium mb-4">Add New Address</h4>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="addressLabel">Address Label *</Label>
                    <Input
                      id="addressLabel"
                      placeholder="e.g., Home, Office, Warehouse"
                      value={newAddressLabel}
                      onChange={(e) => setNewAddressLabel(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  
                  <GoogleMapsAutocomplete
                    id="newAddress"
                    label="Address"
                    placeholder="Enter address..."
                    value={newAddress}
                    onChange={handleNewAddressChange}
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="newContactPerson">Contact Person</Label>
                      <Input
                        id="newContactPerson"
                        placeholder="Contact name"
                        value={newContactPerson}
                        onChange={(e) => setNewContactPerson(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="newContactPhone">Contact Phone</Label>
                      <Input
                        id="newContactPhone"
                        placeholder="(xxx) xxx-xxxx"
                        value={newContactPhone}
                        onChange={(e) => setNewContactPhone(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={handleSaveNewAddress}
                      disabled={isSaving || !newAddress || !newAddressLabel.trim()}
                      className="flex-1"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        'Save & Use Address'
                      )}
                    </Button>
                    <Button variant="outline" onClick={handleCancelAddForm}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}