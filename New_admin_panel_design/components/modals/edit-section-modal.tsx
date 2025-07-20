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
import { X } from "lucide-react"

interface EditSectionModalProps {
  isOpen: boolean
  onClose: () => void
  section: string
  data: any
  onSave: (updatedData: any) => void
}

export default function EditSectionModal({ isOpen, onClose, section, data, onSave }: EditSectionModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [equipmentTypes, setEquipmentTypes] = useState<string[]>([])
  const [coverageAreas, setCoverageAreas] = useState<string[]>([])
  const [newEquipment, setNewEquipment] = useState("")
  const [newArea, setNewArea] = useState("")

  useEffect(() => {
    if (data) {
      setFormData(data)
      if (data.equipmentTypes) setEquipmentTypes([...data.equipmentTypes])
      if (data.coverageAreas) setCoverageAreas([...data.coverageAreas])
    }
  }, [data])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addEquipmentType = () => {
    if (newEquipment.trim() && !equipmentTypes.includes(newEquipment.trim())) {
      setEquipmentTypes([...equipmentTypes, newEquipment.trim()])
      setNewEquipment("")
    }
  }

  const removeEquipmentType = (equipment: string) => {
    setEquipmentTypes(equipmentTypes.filter((e) => e !== equipment))
  }

  const addCoverageArea = () => {
    if (newArea.trim() && !coverageAreas.includes(newArea.trim())) {
      setCoverageAreas([...coverageAreas, newArea.trim()])
      setNewArea("")
    }
  }

  const removeCoverageArea = (area: string) => {
    setCoverageAreas(coverageAreas.filter((a) => a !== area))
  }

  const handleSave = () => {
    const updatedData = {
      ...formData,
      equipmentTypes,
      coverageAreas,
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

      case "company":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dotNumber">DOT Number</Label>
                <Input
                  id="dotNumber"
                  value={formData.dotNumber || ""}
                  onChange={(e) => handleInputChange("dotNumber", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="mcNumber">MC Number</Label>
                <Input
                  id="mcNumber"
                  value={formData.mcNumber || ""}
                  onChange={(e) => handleInputChange("mcNumber", e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="insuranceExpiry">Insurance Expiry</Label>
              <Input
                id="insuranceExpiry"
                type="date"
                value={formData.insuranceExpiry || ""}
                onChange={(e) => handleInputChange("insuranceExpiry", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ratePerMile">Rate Per Mile ($)</Label>
              <Input
                id="ratePerMile"
                type="number"
                step="0.01"
                value={formData.ratePerMile || ""}
                onChange={(e) => handleInputChange("ratePerMile", e.target.value)}
              />
            </div>
          </div>
        )

      case "coverage":
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Equipment Types</Label>
              <div className="flex flex-wrap gap-2 mt-2 mb-3">
                {equipmentTypes.map((equipment) => (
                  <Badge key={equipment} variant="outline" className="flex items-center gap-1">
                    {equipment}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-red-500"
                      onClick={() => removeEquipmentType(equipment)}
                    />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add equipment type"
                  value={newEquipment}
                  onChange={(e) => setNewEquipment(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addEquipmentType()}
                />
                <Button type="button" onClick={addEquipmentType}>
                  Add
                </Button>
              </div>
            </div>

            <div>
              <Label className="text-base font-medium">Coverage Areas</Label>
              <div className="flex flex-wrap gap-2 mt-2 mb-3">
                {coverageAreas.map((area) => (
                  <Badge key={area} variant="secondary" className="flex items-center gap-1">
                    {area}
                    <X className="h-3 w-3 cursor-pointer hover:text-red-500" onClick={() => removeCoverageArea(area)} />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add coverage area"
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addCoverageArea()}
                />
                <Button type="button" onClick={addCoverageArea}>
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
      case "company":
        return "Edit Company Details"
      case "coverage":
        return "Edit Coverage & Equipment"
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
