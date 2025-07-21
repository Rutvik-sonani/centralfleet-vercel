"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Plus, 
  Search, 
  X, 
  Loader2, 
  AlertCircle,
  Users,
  UserCheck
} from 'lucide-react'
import { useContacts } from '@/hooks/useContacts'
import { ContactFormData } from '@/types/contacts'
import ContactCard from './ContactCard'

interface ContactManagementProps {
  carrierId: string
  onMessageContact?: (contact: any) => void
}

export default function ContactManagement({ carrierId, onMessageContact }: ContactManagementProps) {
  const {
    contacts,
    loading,
    error,
    operationLoading,
    loadContacts,
    addContact,
    updateContact,
    deleteContact,
    setPrimaryContact,
    searchContacts,
    setError
  } = useContacts(carrierId)

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [newContactForm, setNewContactForm] = useState<ContactFormData>({
    name: '',
    email: '',
    phone: '',
    role: 'Contact',
    isPrimary: false,
    notes: ''
  })

  // Load contacts on mount
  useEffect(() => {
    loadContacts()
  }, [loadContacts])

  // Filter contacts based on search
  const filteredContacts = searchQuery.trim() 
    ? searchContacts(searchQuery)
    : contacts

  const handleAddContact = async () => {
    if (!newContactForm.name.trim() || !newContactForm.email.trim()) {
      setError('Name and email are required')
      return
    }

    const success = await addContact(newContactForm)
    if (success) {
      setShowAddForm(false)
      setNewContactForm({
        name: '',
        email: '',
        phone: '',
        role: 'Contact',
        isPrimary: false,
        notes: ''
      })
    }
  }

  const handleUpdateContact = async (contactId: string, data: ContactFormData) => {
    const success = await updateContact(contactId, data)
    if (success) {
      setEditingContactId(null)
    }
  }

  const handleDeleteContact = async (contactId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this contact?')
    if (!confirmed) return

    await deleteContact(contactId)
  }

  const handleSetPrimary = async (contactId: string) => {
    await setPrimaryContact(contactId)
  }

  const updateNewContactForm = (field: keyof ContactFormData, value: string | boolean) => {
    setNewContactForm(prev => ({ ...prev, [field]: value }))
  }

  const primaryContact = contacts.find(c => c.isPrimary)
  const secondaryContacts = contacts.filter(c => !c.isPrimary)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5" />
              <span>Contact Management</span>
            </CardTitle>
            <p className="text-sm text-gray-600 mt-1">
              {contacts.length} contact{contacts.length !== 1 ? 's' : ''} • 
              {primaryContact ? ` ${primaryContact.name} (Primary)` : ' No primary contact'}
            </p>
          </div>
          <Button onClick={() => setShowAddForm(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Error Display */}
        {error && (
          <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-700">{error}</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-auto"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Search */}
        {contacts.length > 2 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        )}

        {/* Loading State */}
        {loading && contacts.length === 0 && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-600">Loading contacts...</span>
          </div>
        )}

        {/* Add Contact Form */}
        {showAddForm && (
          <div className="border rounded-lg p-4 bg-green-50 border-green-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-green-800">Add New Contact</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="newName">Name *</Label>
                  <Input
                    id="newName"
                    value={newContactForm.name}
                    onChange={(e) => updateNewContactForm('name', e.target.value)}
                    placeholder="Contact name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="newEmail">Email *</Label>
                  <Input
                    id="newEmail"
                    value={newContactForm.email}
                    onChange={(e) => updateNewContactForm('email', e.target.value)}
                    placeholder="contact@company.com"
                    type="email"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="newPhone">Phone</Label>
                  <Input
                    id="newPhone"
                    value={newContactForm.phone || ''}
                    onChange={(e) => updateNewContactForm('phone', e.target.value)}
                    placeholder="(555) 123-4567"
                    type="tel"
                  />
                </div>
                <div>
                  <Label htmlFor="newRole">Role</Label>
                  <Select 
                    value={newContactForm.role || ''} 
                    onValueChange={(value) => updateNewContactForm('role', value)}
                  >
                    <SelectTrigger>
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

              <div>
                <Label htmlFor="newNotes">Notes</Label>
                <textarea
                  id="newNotes"
                  value={newContactForm.notes || ''}
                  onChange={(e) => updateNewContactForm('notes', e.target.value)}
                  placeholder="Additional notes about this contact"
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={2}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="newIsPrimary"
                  checked={newContactForm.isPrimary || false}
                  onChange={(e) => updateNewContactForm('isPrimary', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="newIsPrimary" className="text-sm">Set as primary contact</Label>
              </div>

              <div className="flex gap-3">
                <Button 
                  onClick={handleAddContact}
                  disabled={loading || !newContactForm.name.trim() || !newContactForm.email.trim()}
                  className="flex-1"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Add Contact
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Primary Contact Section */}
        {primaryContact && (
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <UserCheck className="h-4 w-4 text-green-600" />
              <h3 className="font-medium text-gray-900">Primary Contact</h3>
            </div>
            <ContactCard
              contact={primaryContact}
              isEditing={editingContactId === primaryContact.id}
              isLoading={operationLoading[primaryContact.id]}
              onEdit={() => setEditingContactId(primaryContact.id)}
              onSave={(data) => handleUpdateContact(primaryContact.id, data)}
              onCancel={() => setEditingContactId(null)}
              onDelete={() => handleDeleteContact(primaryContact.id)}
              onMessage={() => onMessageContact?.(primaryContact)}
              onSetPrimary={() => handleSetPrimary(primaryContact.id)}
              canDelete={false}
            />
          </div>
        )}

        {/* Secondary Contacts Section */}
        {secondaryContacts.length > 0 && (
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Users className="h-4 w-4 text-gray-600" />
              <h3 className="font-medium text-gray-900">
                Other Contacts ({secondaryContacts.length})
              </h3>
            </div>
            <div className="space-y-3">
              {secondaryContacts
                .filter(contact => 
                  !searchQuery.trim() || 
                  contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  contact.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  contact.title.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((contact) => (
                  <ContactCard
                    key={contact.id}
                    contact={contact}
                    isEditing={editingContactId === contact.id}
                    isLoading={operationLoading[contact.id]}
                    onEdit={() => setEditingContactId(contact.id)}
                    onSave={(data) => handleUpdateContact(contact.id, data)}
                    onCancel={() => setEditingContactId(null)}
                    onDelete={() => handleDeleteContact(contact.id)}
                    onMessage={() => onMessageContact?.(contact)}
                    onSetPrimary={() => handleSetPrimary(contact.id)}
                    canDelete={true}
                  />
                ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && contacts.length === 0 && (
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts yet</h3>
            <p className="text-gray-600 mb-4">Add the first contact to get started</p>
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Contact
            </Button>
          </div>
        )}

        {/* No Search Results */}
        {searchQuery.trim() && filteredContacts.length === 0 && contacts.length > 0 && (
          <div className="text-center py-8">
            <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your search terms</p>
            <Button variant="outline" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}