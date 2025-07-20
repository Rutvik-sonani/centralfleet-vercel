"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X } from "lucide-react"

interface CustomerEditSectionModalProps {
  isOpen: boolean
  onClose: () => void
  section: string
  data: any
  onSave: (updatedData: any) => void
}

export default function CustomerEditSectionModal({
  isOpen,
  onClose,
  section,
  data,
  onSave,
}: CustomerEditSectionModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [preferredCarriers, setPreferredCarriers] = useState<string[]>([])
  const [newCarrier, setNewCarrier] = useState("")

  useEffect(() => {
    if (data) {
      setFormData(data)
      if (data.preferredCarriers) setPreferredCarriers([...data.preferredCarriers])
    }
  }, [data])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addPreferredCarrier = () => {
    if (newCarrier.trim() && !preferredCarriers.includes(newCarrier.trim())) {
      setPreferredCarriers([...preferredCarriers, newCarrier.trim()])
      setNewCarrier("")
    }
  }

  const removePreferredCarrier = (carrier: string) => {
    setPreferredCarriers(preferredCarriers.filter((c) => c !== carrier))
  }

  const handleSave = () => {
    const updatedData = {
      ...formData,
      preferredCarriers,
    }
    onSave(updatedData)
  }

  const renderSectionContent = () => {
    switch (section) {
      case "contact":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contactPerson">Primary Contact Name</Label>
                <Input
                  id="contactPerson"
                  value={formData.contactPerson || ""}
                  onChange={(e) => handleInputChange("contactPerson", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone || ""}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email || ""}
                onChange={(e) => handleInputChange("email", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address || ""}
                onChange={(e) => handleInputChange("address", e.target.value)}
                rows={3}
              />
            </div>
          </div>
        )

      case "account":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="accountManager">Account Manager</Label>
                <Input
                  id="accountManager"
                  value={formData.accountManager || ""}
                  onChange={(e) => handleInputChange("accountManager", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="paymentTerms">Payment Terms</Label>
                <Select
                  value={formData.paymentTerms || ""}
                  onValueChange={(value) => handleInputChange("paymentTerms", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment terms" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Net 15">Net 15</SelectItem>
                    <SelectItem value="Net 30">Net 30</SelectItem>
                    <SelectItem value="Net 45">Net 45</SelectItem>
                    <SelectItem value="Net 60">Net 60</SelectItem>
                    <SelectItem value="COD">COD</SelectItem>
                    <SelectItem value="Prepaid">Prepaid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="creditLimit">Credit Limit ($)</Label>
                <Input
                  id="creditLimit"
                  type="number"
                  value={formData.creditLimit || ""}
                  onChange={(e) => handleInputChange("creditLimit", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="currentBalance">Current Balance ($)</Label>
                <Input
                  id="currentBalance"
                  type="number"
                  value={formData.currentBalance || ""}
                  onChange={(e) => handleInputChange("currentBalance", e.target.value)}
                />
              </div>
            </div>
          </div>
        )

      case "carriers":
        return (
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Preferred Carriers</Label>
              <div className="flex flex-wrap gap-2 mt-2 mb-3">
                {preferredCarriers.map((carrier) => (
                  <Badge key={carrier} variant="secondary" className="flex items-center gap-1">
                    {carrier}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-red-500"
                      onClick={() => removePreferredCarrier(carrier)}
                    />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add preferred carrier"
                  value={newCarrier}
                  onChange={(e) => setNewCarrier(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addPreferredCarrier()}
                />
                <Button type="button" onClick={addPreferredCarrier}>
                  Add
                </Button>
              </div>
            </div>
          </div>
        )

      default:
        return <div>Section not found</div>
    }
  }

  const getSectionTitle = () => {
    switch (section) {
      case "contact":
        return "Edit Contact Information"
      case "account":
        return "Edit Account Details"
      case "carriers":
        return "Edit Preferred Carriers"
      default:
        return "Edit Section"
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{getSectionTitle()}</DialogTitle>
          <DialogDescription>Make changes to this section. Click save when you're done.</DialogDescription>
        </DialogHeader>

        <div className="py-4">{renderSectionContent()}</div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
