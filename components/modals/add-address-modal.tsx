import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MapPin, Loader2 } from "lucide-react"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
  placeDetails?: any
  userId?: string
  userName?: string
}

interface AddAddressModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (address: SavedAddress) => void
  existingAddresses: SavedAddress[]
  editingAddress?: SavedAddress | null
}

export default function AddAddressModal({ 
  isOpen, 
  onClose, 
  onSave, 
  existingAddresses, 
  editingAddress 
}: AddAddressModalProps) {
  const [form, setForm] = useState({
    label: "",
    address: "",
    isMain: false,
    placeDetails: null as any,
  })
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (editingAddress) {
      setForm({
        label: editingAddress.label,
        address: editingAddress.address,
        isMain: editingAddress.isMain || false,
        placeDetails: editingAddress.placeDetails || null,
      })
    } else {
      setForm({
        label: "",
        address: "",
        isMain: false,
        placeDetails: null,
      })
    }
  }, [editingAddress])

  const handleSave = async () => {
    if (!form.label.trim() || !form.address.trim()) {
      alert("Please fill in all fields")
      return
    }

    setIsSaving(true)
    
    try {
      const newAddress: SavedAddress = {
        id: editingAddress?.id || Date.now().toString(),
        label: form.label,
        address: form.address,
        isMain: form.isMain,
        placeDetails: form.placeDetails,
      }

      await onSave(newAddress)
      handleCancel()
    } catch (error) {
      console.error('Error saving address:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setForm({ label: "", address: "", isMain: false, placeDetails: null })
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            {editingAddress ? "Edit Address" : "Add New Address"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="addressLabel">Address Label *</Label>
            <Input
              id="addressLabel"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="e.g. Main Office, Warehouse, etc."
            />
          </div>

          <div>
            <GoogleMapsAutocomplete
              id="addressText"
              label="Full Address"
              placeholder="e.g., 123 Main St, Toronto, ON M5V 3A8"
              value={form.address}
              onChange={(value, placeDetails) => setForm({ ...form, address: value, placeDetails })}
              required={true}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isMainAddress"
              checked={form.isMain}
              onCheckedChange={(checked) => setForm({ ...form, isMain: checked as boolean })}
            />
            <Label htmlFor="isMainAddress" className="text-sm">
              Set as primary address
            </Label>
          </div>

          {form.isMain && existingAddresses.some(a => a.isMain && a.id !== editingAddress?.id) && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-xs text-yellow-700">
                This will replace the current primary address.
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {editingAddress ? "Updating..." : "Adding..."}
                </>
              ) : (
                editingAddress ? "Update Address" : "Add Address"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}