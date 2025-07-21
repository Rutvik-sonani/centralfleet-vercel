"use client"

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  User, 
  Phone, 
  Mail, 
  Edit, 
  Save, 
  X, 
  Trash2, 
  MessageSquare,
  Star,
  Loader2
} from 'lucide-react'
import { Contact, ContactFormData } from '@/types/contacts'

interface ContactCardProps {
  contact: Contact
  isEditing: boolean
  isLoading?: boolean
  onEdit: () => void
  onSave: (data: ContactFormData) => Promise<void>
  onCancel: () => void
  onDelete: () => void
  onMessage: () => void
  onSetPrimary: () => void
  canDelete?: boolean
}

export default function ContactCard({
  contact,
  isEditing,
  isLoading = false,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  onMessage,
  onSetPrimary,
  canDelete = true
}: ContactCardProps) {
  const [formData, setFormData] = useState<ContactFormData>({
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    role: contact.title,
    isPrimary: contact.isPrimary,
    notes: contact.notes || ''
  })

  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(formData)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      role: contact.title,
      isPrimary: contact.isPrimary,
      notes: contact.notes || ''
    })
    onCancel()
  }

  const updateFormData = (field: keyof ContactFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  if (isEditing) {
    return (
      <div className="border rounded-lg p-4 bg-blue-50 border-blue-200">
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <User className="h-4 w-4 text-gray-500" />
              <div className="flex-1">
                <Input
                  value={formData.name}
                  onChange={(e) => updateFormData('name', e.target.value)}
                  className="font-medium"
                  placeholder="Contact name"
                />
                <div className="mt-2">
                  <Select
                    value={formData.role || ''}
                    onValueChange={(value) => updateFormData('role', value)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Primary Contact">Primary Contact</SelectItem>
                      <SelectItem value="Dispatch">Dispatch</SelectItem>
                      <SelectItem value="Accounting">Accounting</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                      <SelectItem value="Sales">Sales</SelectItem>
                      <SelectItem value="Driver">Driver</SelectItem>
                      <SelectItem value="Manager">Manager</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSave}
                disabled={saving || !formData.name.trim() || !formData.email.trim()}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={handleCancel}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone || ''}
                onChange={(e) => updateFormData('phone', e.target.value)}
                placeholder="(555) 123-4567"
                type="tel"
              />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                value={formData.email}
                onChange={(e) => updateFormData('email', e.target.value)}
                placeholder="contact@company.com"
                type="email"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <textarea
              id="notes"
              value={formData.notes || ''}
              onChange={(e) => updateFormData('notes', e.target.value)}
              placeholder="Additional notes about this contact"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={2}
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isPrimary"
              checked={formData.isPrimary || false}
              onChange={(e) => updateFormData('isPrimary', e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <Label htmlFor="isPrimary" className="text-sm">Set as primary contact</Label>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="border rounded-lg p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <User className="h-4 w-4 text-gray-500" />
          <div>
            <div className="flex items-center space-x-2">
              <p className="font-medium text-gray-900">{contact.name}</p>
              {contact.isPrimary && (
                <Star className="h-3 w-3 text-yellow-500 fill-current" title="Primary Contact" />
              )}
            </div>
            <Badge
              variant={contact.isPrimary ? "default" : "outline"}
              className="text-xs mt-1 px-2 py-0.5"
            >
              {contact.title}
            </Badge>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onMessage}>
            <MessageSquare className="h-4 w-4 mr-1" />
            Message
          </Button>
          
          {!contact.isPrimary && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onSetPrimary}
              disabled={isLoading}
              title="Set as primary contact"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Star className="h-4 w-4" />
              )}
            </Button>
          )}
          
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onEdit}
            disabled={isLoading}
          >
            <Edit className="h-4 w-4" />
          </Button>
          
          {canDelete && !contact.isPrimary && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onDelete}
              disabled={isLoading}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </div>
      
      <div className="space-y-2 text-sm">
        <div className="flex items-center space-x-2">
          <Phone className="h-3 w-3 text-gray-400" />
          <span className="text-gray-700">{contact.phone || 'No phone'}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Mail className="h-3 w-3 text-gray-400" />
          <span className="text-gray-700">{contact.email}</span>
        </div>
        {contact.notes && (
          <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600">
            <strong>Notes:</strong> {contact.notes}
          </div>
        )}
      </div>
    </div>
  )
}