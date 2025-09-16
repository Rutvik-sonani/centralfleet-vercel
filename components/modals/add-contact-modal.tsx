import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import { UserPlus, Loader2 } from "lucide-react"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary: boolean
  billingAddress?: {
    address: string
    city: string
    province: string
    postalCode: string
    country: string
    placeDetails?: any
  }
  billingAddressValue?: string
}

interface AddContactModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (contact: Contact) => void
}

export default function AddContactModal({ isOpen, onClose, onSave }: AddContactModalProps) {
  const [form, setForm] = useState({
    name: "",
    role: "",
    phone: "",
    email: "",
  })
  const [billingAddress, setBillingAddress] = useState({
    address: "",
    city: "",
    province: "",
    postalCode: "",
    country: "",
    placeDetails: null as any
  })
  const [billingAddressValue, setBillingAddressValue] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  // Extract billing address components from Google Places data
  const extractBillingAddressComponents = (placeDetails: any) => {
    const components = placeDetails.address_components || []
    const result = {
      address: placeDetails.formatted_address || "",
      city: "",
      province: "",
      postalCode: "",
      country: ""
    }

    components.forEach((component: any) => {
      const types = component.types
      
      if (types.includes("locality") || types.includes("sublocality") || types.includes("sublocality_level_1") || types.includes("administrative_area_level_2")) {
        result.city = component.long_name
      } else if (types.includes("administrative_area_level_1")) {
        result.province = component.long_name
      } else if (types.includes("postal_code")) {
        result.postalCode = component.long_name
      } else if (types.includes("country")) {
        result.country = component.long_name
      }
    })

    // Fallback for city if not found in components
    if (!result.city && placeDetails.formatted_address) {
      const addressParts = placeDetails.formatted_address.split(',')
      if (addressParts.length >= 2) {
        result.city = addressParts[1].trim()
      }
    }

    return result
  }

  const handleBillingAddressAutocomplete = useCallback((address: string, placeDetails?: any) => {
    setBillingAddressValue(address)
    
    if (placeDetails) {
      const addressComponents = extractBillingAddressComponents(placeDetails)
      setBillingAddress({
        address: addressComponents.address,
        city: addressComponents.city,
        province: addressComponents.province,
        postalCode: addressComponents.postalCode,
        country: addressComponents.country,
        placeDetails: placeDetails
      })
    }
  }, [])

  const handleSave = async () => {
    if (!form.name || !form.email) {
      alert("Please fill in all required fields")
      return
    }

    // Validate billing address if provided
    if (billingAddressValue && (!billingAddress.address || !billingAddress.city || !billingAddress.postalCode)) {
      alert("Please select a complete billing address using the address search")
      return
    }

    setIsSaving(true)
    
    try {
      const newContact: Contact = {
        id: Date.now().toString(),
        name: form.name,
        role: form.role || "Contact",
        phone: form.phone,
        email: form.email,
        isPrimary: false,
        billingAddress: billingAddress.address ? billingAddress : undefined,
        billingAddressValue: billingAddressValue || undefined
      }

      await onSave(newContact)
      setForm({ name: "", role: "", phone: "", email: "" })
      setBillingAddress({
        address: "",
        city: "",
        province: "",
        postalCode: "",
        country: "",
        placeDetails: null
      })
      setBillingAddressValue("")
      onClose()
    } catch (error) {
      console.error('Error saving contact:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setForm({ name: "", role: "", phone: "", email: "" })
    setBillingAddress({
      address: "",
      city: "",
      province: "",
      postalCode: "",
      country: "",
      placeDetails: null
    })
    setBillingAddressValue("")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <UserPlus className="h-5 w-5 mr-2" />
            Add New Contact
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="contactName">Full Name *</Label>
            <Input
              id="contactName"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter full name"
            />
          </div>

          <div>
            <Label htmlFor="contactRole">Role/Title</Label>
            <Select value={form.role} onValueChange={(value) => setForm({ ...form, role: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ADMIN">ADMIN</SelectItem>
                <SelectItem value="MEMBER">MEMBER</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="contactPhone">Phone Number</Label>
            <Input
              id="contactPhone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="(555) 123-4567"
            />
          </div>

          <div>
            <Label htmlFor="contactEmail">Email Address *</Label>
            <Input
              id="contactEmail"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="contact@company.com"
            />
          </div>

          <div>
            <Label htmlFor="billingAddress">Billing Address</Label>
            <GoogleMapsAutocomplete
              id="billingAddress"
              label=""
              placeholder="Start typing the billing address..."
              value={billingAddressValue}
              onChange={handleBillingAddressAutocomplete}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Contact'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}