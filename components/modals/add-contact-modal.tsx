import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { UserPlus, Loader2 } from "lucide-react"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary: boolean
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
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name || !form.email) {
      alert("Please fill in all required fields")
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
      }

      await onSave(newContact)
      setForm({ name: "", role: "", phone: "", email: "" })
      onClose()
    } catch (error) {
      console.error('Error saving contact:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setForm({ name: "", role: "", phone: "", email: "" })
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
                <SelectItem value="Primary Contact">Primary Contact</SelectItem>
                <SelectItem value="Fleet Manager">Fleet Manager</SelectItem>
                <SelectItem value="Accounting">Accounting</SelectItem>
                <SelectItem value="Operations">Operations</SelectItem>
                <SelectItem value="Sales">Sales</SelectItem>
                <SelectItem value="Manager">Manager</SelectItem>
                <SelectItem value="Owner">Owner</SelectItem>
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