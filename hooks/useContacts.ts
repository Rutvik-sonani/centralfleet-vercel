import { useState, useCallback } from 'react'
import { CarrierAPI } from '@/lib/api/carriers'
import { Contact, ContactFormData } from '@/types/contacts'

interface UseContactsState {
  contacts: Contact[]
  loading: boolean
  error: string | null
  operationLoading: { [contactId: string]: boolean }
}

export function useContacts(carrierId: string) {
  const [state, setState] = useState<UseContactsState>({
    contacts: [],
    loading: false,
    error: null,
    operationLoading: {}
  })

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }))
  }, [])

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }))
  }, [])

  const setOperationLoading = useCallback((contactId: string, loading: boolean) => {
    setState(prev => ({
      ...prev,
      operationLoading: {
        ...prev.operationLoading,
        [contactId]: loading
      }
    }))
  }, [])

  const setContacts = useCallback((contacts: Contact[]) => {
    setState(prev => ({ ...prev, contacts }))
  }, [])

  // Load all contacts for the carrier
  const loadContacts = useCallback(async () => {
    if (!carrierId) return

    setLoading(true)
    setError(null)

    try {
      const response = await CarrierAPI.getCarrierContacts(carrierId)
      
      if (response.success) {
        const formattedContacts: Contact[] = response.contacts.map(contact => ({
          id: contact.id,
          name: contact.name,
          title: contact.title || contact.role || 'Contact',
          email: contact.email,
          phone: contact.phone || '',
          mobile: contact.mobile || contact.phone || '',
          isPrimary: contact.isPrimary || contact.type === 'primary',
          type: contact.type || (contact.isPrimary ? 'primary' : 'secondary'),
          notes: contact.notes || '',
          isActive: contact.isActive !== false,
          createdAt: contact.createdAt,
          updatedAt: contact.updatedAt
        }))
        
        setContacts(formattedContacts)
      } else {
        setError('Failed to load contacts')
      }
    } catch (error) {
      console.error('Error loading contacts:', error)
      setError('Failed to load contacts')
    } finally {
      setLoading(false)
    }
  }, [carrierId, setContacts, setError, setLoading])

  // Add a new contact
  const addContact = useCallback(async (contactData: ContactFormData): Promise<boolean> => {
    if (!carrierId) return false

    setLoading(true)
    setError(null)

    try {
      const response = await CarrierAPI.addCarrierContact(carrierId, contactData)
      
      if (response.success) {
        const newContact: Contact = {
          id: response.contact.id,
          name: response.contact.name,
          title: response.contact.title || response.contact.role || 'Contact',
          email: response.contact.email,
          phone: response.contact.phone || '',
          mobile: response.contact.mobile || response.contact.phone || '',
          isPrimary: response.contact.isPrimary || response.contact.type === 'primary',
          type: response.contact.type || (response.contact.isPrimary ? 'primary' : 'secondary'),
          notes: response.contact.notes || '',
          isActive: true,
          createdAt: response.contact.createdAt,
          updatedAt: response.contact.updatedAt
        }
        
        setState(prev => ({
          ...prev,
          contacts: [...prev.contacts, newContact]
        }))
        
        return true
      } else {
        setError(response.message || 'Failed to add contact')
        return false
      }
    } catch (error) {
      console.error('Error adding contact:', error)
      setError('Failed to add contact')
      return false
    } finally {
      setLoading(false)
    }
  }, [carrierId, setError, setLoading])

  // Update an existing contact
  const updateContact = useCallback(async (contactId: string, contactData: Partial<ContactFormData>): Promise<boolean> => {
    if (!carrierId || !contactId) return false

    setOperationLoading(contactId, true)
    setError(null)

    try {
      const response = await CarrierAPI.updateCarrierContact(carrierId, contactId, contactData)
      
      if (response.success) {
        setState(prev => ({
          ...prev,
          contacts: prev.contacts.map(contact => 
            contact.id === contactId 
              ? {
                  ...contact,
                  name: contactData.name || contact.name,
                  title: contactData.role || contact.title,
                  email: contactData.email || contact.email,
                  phone: contactData.phone || contact.phone,
                  isPrimary: contactData.isPrimary !== undefined ? contactData.isPrimary : contact.isPrimary,
                  type: contactData.isPrimary ? 'primary' : 'secondary',
                  notes: contactData.notes !== undefined ? contactData.notes : contact.notes,
                  updatedAt: new Date().toISOString()
                }
              : contact
          )
        }))
        
        return true
      } else {
        setError(response.message || 'Failed to update contact')
        return false
      }
    } catch (error) {
      console.error('Error updating contact:', error)
      setError('Failed to update contact')
      return false
    } finally {
      setOperationLoading(contactId, false)
    }
  }, [carrierId, setError, setOperationLoading])

  // Delete a contact
  const deleteContact = useCallback(async (contactId: string): Promise<boolean> => {
    if (!carrierId || !contactId) return false

    setOperationLoading(contactId, true)
    setError(null)

    try {
      const response = await CarrierAPI.deleteCarrierContact(carrierId, contactId)
      
      if (response.success) {
        setState(prev => ({
          ...prev,
          contacts: prev.contacts.filter(contact => contact.id !== contactId)
        }))
        
        return true
      } else {
        setError(response.message || 'Failed to delete contact')
        return false
      }
    } catch (error) {
      console.error('Error deleting contact:', error)
      setError('Failed to delete contact')
      return false
    } finally {
      setOperationLoading(contactId, false)
    }
  }, [carrierId, setError, setOperationLoading])

  // Set a contact as primary (and demote others)
  const setPrimaryContact = useCallback(async (contactId: string): Promise<boolean> => {
    if (!carrierId || !contactId) return false

    setOperationLoading(contactId, true)
    setError(null)

    try {
      // First update the target contact to primary
      const response = await CarrierAPI.updateCarrierContact(carrierId, contactId, { isPrimary: true })
      
      if (response.success) {
        setState(prev => ({
          ...prev,
          contacts: prev.contacts.map(contact => ({
            ...contact,
            isPrimary: contact.id === contactId,
            type: contact.id === contactId ? 'primary' : 'secondary'
          }))
        }))
        
        return true
      } else {
        setError(response.message || 'Failed to set primary contact')
        return false
      }
    } catch (error) {
      console.error('Error setting primary contact:', error)
      setError('Failed to set primary contact')
      return false
    } finally {
      setOperationLoading(contactId, false)
    }
  }, [carrierId, setError, setOperationLoading])

  // Get contact by ID
  const getContact = useCallback((contactId: string): Contact | undefined => {
    return state.contacts.find(contact => contact.id === contactId)
  }, [state.contacts])

  // Get primary contact
  const getPrimaryContact = useCallback((): Contact | undefined => {
    return state.contacts.find(contact => contact.isPrimary)
  }, [state.contacts])

  // Search contacts
  const searchContacts = useCallback((query: string): Contact[] => {
    if (!query.trim()) return state.contacts

    const searchTerm = query.toLowerCase()
    return state.contacts.filter(contact =>
      contact.name.toLowerCase().includes(searchTerm) ||
      contact.email.toLowerCase().includes(searchTerm) ||
      contact.title.toLowerCase().includes(searchTerm) ||
      contact.phone.includes(searchTerm)
    )
  }, [state.contacts])

  return {
    // State
    contacts: state.contacts,
    loading: state.loading,
    error: state.error,
    operationLoading: state.operationLoading,
    
    // Actions
    loadContacts,
    addContact,
    updateContact,
    deleteContact,
    setPrimaryContact,
    
    // Utilities
    getContact,
    getPrimaryContact,
    searchContacts,
    
    // State setters for external use
    setError,
    setContacts
  }
}