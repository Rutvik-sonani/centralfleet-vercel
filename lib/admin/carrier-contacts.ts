import { prisma } from '@/lib/prisma'

export interface CarrierContact {
  id: string
  carrierId: string
  name: string
  title: string
  email: string
  phone: string
  mobile: string
  type: 'primary' | 'secondary'
  notes?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateContactData {
  carrierId: string
  name: string
  title: string
  email: string
  phone?: string
  mobile?: string
  type: 'primary' | 'secondary'
  notes?: string
}

export interface UpdateContactData {
  name?: string
  title?: string
  email?: string
  phone?: string
  mobile?: string
  type?: 'primary' | 'secondary'
  notes?: string
}

// Get all contacts for a specific carrier
export async function getCarrierContacts(carrierId: string): Promise<CarrierContact[]> {
  try {
    // Query the carrier_contacts table directly
    const contacts = await prisma.carrierContact.findMany({
      where: {
        carrierId: carrierId,
        status: 'ACTIVE'
      },
      orderBy: [
        { isPrimary: 'desc' }, // Primary contacts first
        { type: 'asc' },
        { name: 'asc' }
      ]
    })
    
    return contacts.map(contact => ({
      id: contact.id,
      carrierId: contact.carrierId,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      isPrimary: contact.isPrimary,
      type: contact.isPrimary ? 'primary' : 'secondary',
      notes: contact.notes || '',
      isActive: contact.status === 'ACTIVE',
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString()
    }))
  } catch (error) {
    console.error('Error getting carrier contacts:', error)
    return []
  }
}

// Get a specific contact by ID
export async function getCarrierContact(carrierId: string, contactId: string): Promise<CarrierContact | null> {
  try {
    const contact = await prisma.carrierContact.findFirst({
      where: {
        id: contactId,
        carrierId: carrierId
      }
    })
    
    if (!contact) {
      return null
    }
    
    return {
      id: contact.id,
      carrierId: contact.carrierId,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      isPrimary: contact.isPrimary,
      type: contact.isPrimary ? 'primary' : 'secondary',
      notes: contact.notes || '',
      isActive: contact.status === 'ACTIVE',
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString()
    }
  } catch (error) {
    console.error('Error getting carrier contact:', error)
    return null
  }
}

// Add a new contact to a carrier
export async function addCarrierContact(data: CreateContactData): Promise<CarrierContact | null> {
  try {
    // 1. Validate the carrier exists
    const carrier = await prisma.carrier.findUnique({
      where: { id: data.carrierId }
    })
    
    if (!carrier) {
      throw new Error('Carrier not found')
    }
    
    // 2. Check for duplicate email addresses within this carrier
    const existingContact = await prisma.carrierContact.findFirst({
      where: {
        carrierId: data.carrierId,
        email: data.email,
        status: 'ACTIVE'
      }
    })
    
    if (existingContact) {
      throw new Error('A contact with this email already exists for this carrier')
    }
    
    // 3. If setting as primary, demote other primary contacts
    if (data.type === 'primary') {
      await prisma.carrierContact.updateMany({
        where: {
          carrierId: data.carrierId,
          isPrimary: true
        },
        data: {
          isPrimary: false,
          type: 'SECONDARY'
        }
      })
    }
    
    // 4. Create the new contact
    const contact = await prisma.carrierContact.create({
      data: {
        carrierId: data.carrierId,
        name: data.name,
        title: data.title,
        email: data.email,
        phone: data.phone,
        mobile: data.mobile || data.phone,
        type: data.type === 'primary' ? 'PRIMARY' : 'SECONDARY',
        isPrimary: data.type === 'primary',
        notes: data.notes,
        status: 'ACTIVE'
      }
    })
    
    // 5. If this is a primary contact, update the main carrier table with contact info
    if (contact.isPrimary) {
      await prisma.carrier.update({
        where: { id: data.carrierId },
        data: {
          contactName: contact.name,
          contactTitle: contact.title,
          contactEmail: contact.email,
          contactPhone: contact.phone || contact.mobile || 'N/A',
          contactMobile: contact.mobile || contact.phone || null
        }
      })
    }
    
    return {
      id: contact.id,
      carrierId: contact.carrierId,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      isPrimary: contact.isPrimary,
      type: contact.isPrimary ? 'primary' : 'secondary',
      notes: contact.notes || '',
      isActive: contact.status === 'ACTIVE',
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString()
    }
  } catch (error) {
    console.error('Error adding carrier contact:', error)
    return null
  }
}

// Update an existing contact
export async function updateCarrierContact(
  carrierId: string, 
  contactId: string, 
  data: UpdateContactData
): Promise<CarrierContact | null> {
  try {
    // 1. Validate the contact exists and belongs to the carrier
    const existingContact = await prisma.carrierContact.findFirst({
      where: {
        id: contactId,
        carrierId: carrierId
      }
    })
    
    if (!existingContact) {
      throw new Error('Contact not found')
    }
    
    // 2. Check for email conflicts if email is being updated
    if (data.email && data.email !== existingContact.email) {
      const emailConflict = await prisma.carrierContact.findFirst({
        where: {
          carrierId: carrierId,
          email: data.email,
          status: 'ACTIVE',
          id: { not: contactId }
        }
      })
      
      if (emailConflict) {
        throw new Error('A contact with this email already exists for this carrier')
      }
    }
    
    // 3. If setting as primary, demote other primary contacts
    if (data.type === 'primary' && !existingContact.isPrimary) {
      await prisma.carrierContact.updateMany({
        where: {
          carrierId: carrierId,
          isPrimary: true
        },
        data: {
          isPrimary: false,
          type: 'SECONDARY'
        }
      })
    }
    
    // 4. Prepare update data
    const updateData: any = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.title !== undefined) updateData.title = data.title
    if (data.email !== undefined) updateData.email = data.email
    if (data.phone !== undefined) updateData.phone = data.phone
    if (data.mobile !== undefined) updateData.mobile = data.mobile
    if (data.notes !== undefined) updateData.notes = data.notes
    
    if (data.type !== undefined) {
      updateData.type = data.type === 'primary' ? 'PRIMARY' : 'SECONDARY'
      updateData.isPrimary = data.type === 'primary'
    }
    
    // 5. Update the contact
    const contact = await prisma.carrierContact.update({
      where: { id: contactId },
      data: updateData
    })
    
    // 6. If this contact is now primary, update the main carrier table with contact info
    if (contact.isPrimary) {
      await prisma.carrier.update({
        where: { id: carrierId },
        data: {
          contactName: contact.name,
          contactTitle: contact.title,
          contactEmail: contact.email,
          contactPhone: contact.phone || contact.mobile || 'N/A',
          contactMobile: contact.mobile || contact.phone || null
        }
      })
    }
    
    return {
      id: contact.id,
      carrierId: contact.carrierId,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      isPrimary: contact.isPrimary,
      type: contact.isPrimary ? 'primary' : 'secondary',
      notes: contact.notes || '',
      isActive: contact.status === 'ACTIVE',
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString()
    }
  } catch (error) {
    console.error('Error updating carrier contact:', error)
    return null
  }
}

// Delete a contact
export async function deleteCarrierContact(carrierId: string, contactId: string): Promise<boolean> {
  try {
    // 1. Validate the contact exists and belongs to the carrier
    const existingContact = await prisma.carrierContact.findFirst({
      where: {
        id: contactId,
        carrierId: carrierId
      }
    })
    
    if (!existingContact) {
      return false
    }
    
    // 2. Check if this is the only primary contact
    if (existingContact.isPrimary) {
      const otherContacts = await prisma.carrierContact.count({
        where: {
          carrierId: carrierId,
          status: 'ACTIVE',
          id: { not: contactId }
        }
      })
      
      // If there are other contacts, promote one to primary
      if (otherContacts > 0) {
        const nextContact = await prisma.carrierContact.findFirst({
          where: {
            carrierId: carrierId,
            status: 'ACTIVE',
            id: { not: contactId }
          },
          orderBy: { createdAt: 'asc' }
        })
        
        if (nextContact) {
          const updatedContact = await prisma.carrierContact.update({
            where: { id: nextContact.id },
            data: {
              isPrimary: true,
              type: 'PRIMARY'
            }
          })
          
          // Update main carrier table with new primary contact info
          await prisma.carrier.update({
            where: { id: carrierId },
            data: {
              contactName: updatedContact.name,
              contactTitle: updatedContact.title,
              contactEmail: updatedContact.email,
              contactPhone: updatedContact.phone || updatedContact.mobile || 'N/A',
              contactMobile: updatedContact.mobile || updatedContact.phone || null
            }
          })
        } else {
          // No other contacts, clear main carrier contact info
          await prisma.carrier.update({
            where: { id: carrierId },
            data: {
              contactName: 'N/A',
              contactTitle: null,
              contactEmail: 'noreply@centralfleet.com',
              contactPhone: 'N/A',
              contactMobile: null
            }
          })
        }
      } else {
        // No other contacts exist, clear main carrier contact info
        await prisma.carrier.update({
          where: { id: carrierId },
          data: {
            contactName: 'N/A',
            contactTitle: null,
            contactEmail: 'noreply@centralfleet.com',
            contactPhone: 'N/A',
            contactMobile: null
          }
        })
      }
    }
    
    // 3. Soft delete the contact (mark as inactive)
    await prisma.carrierContact.update({
      where: { id: contactId },
      data: {
        status: 'INACTIVE'
      }
    })
    
    return true
  } catch (error) {
    console.error('Error deleting carrier contact:', error)
    return false
  }
}

// Set a contact as primary (demotes other primary contacts)
export async function setPrimaryContact(carrierId: string, contactId: string): Promise<boolean> {
  try {
    // 1. Validate the contact exists and belongs to the carrier
    const contact = await prisma.carrierContact.findFirst({
      where: {
        id: contactId,
        carrierId: carrierId,
        status: 'ACTIVE'
      }
    })
    
    if (!contact) {
      return false
    }
    
    // 2. Use a transaction to ensure consistency
    await prisma.$transaction(async (tx) => {
      // Demote all existing primary contacts for this carrier
      await tx.carrierContact.updateMany({
        where: {
          carrierId: carrierId,
          isPrimary: true,
          status: 'ACTIVE'
        },
        data: {
          isPrimary: false,
          type: 'SECONDARY'
        }
      })
      
      // Set the specified contact as primary
      await tx.carrierContact.update({
        where: { id: contactId },
        data: {
          isPrimary: true,
          type: 'PRIMARY'
        }
      })
    })
    
    return true
  } catch (error) {
    console.error('Error setting primary contact:', error)
    return false
  }
}

// Validate contact data
export function validateContactData(data: CreateContactData | UpdateContactData): {
  isValid: boolean
  errors: Array<{ field: string; message: string }>
} {
  const errors: Array<{ field: string; message: string }> = []
  
  // Name validation
  if ('name' in data && data.name !== undefined) {
    if (!data.name?.trim()) {
      errors.push({ field: 'name', message: 'Contact name is required' })
    } else if (data.name.trim().length < 2) {
      errors.push({ field: 'name', message: 'Contact name must be at least 2 characters' })
    }
  }
  
  // Email validation
  if ('email' in data && data.email !== undefined) {
    if (!data.email?.trim()) {
      errors.push({ field: 'email', message: 'Email is required' })
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(data.email)) {
        errors.push({ field: 'email', message: 'Invalid email format' })
      }
    }
  }
  
  // Phone validation (if provided)
  if ('phone' in data && data.phone) {
    const phoneRegex = /^[\+]?[(]?[\d\s\(\)\-\.]{10,}$/
    if (!phoneRegex.test(data.phone)) {
      errors.push({ field: 'phone', message: 'Invalid phone format' })
    }
  }
  
  // Title validation
  if ('title' in data && data.title !== undefined) {
    if (!data.title?.trim()) {
      errors.push({ field: 'title', message: 'Contact title/role is required' })
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

// Helper function to format contact for API response
export function formatContactForAPI(contact: CarrierContact): any {
  return {
    id: contact.id,
    name: contact.name,
    title: contact.title,
    role: contact.title, // For backward compatibility
    email: contact.email,
    phone: contact.phone,
    mobile: contact.mobile,
    isPrimary: contact.type === 'primary',
    type: contact.type,
    notes: contact.notes,
    isActive: contact.isActive,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt
  }
}

// Helper function to search contacts
export async function searchCarrierContacts(
  carrierId: string, 
  query: string
): Promise<CarrierContact[]> {
  try {
    if (!query.trim()) {
      return getCarrierContacts(carrierId)
    }
    
    const searchTerm = query.toLowerCase()
    
    // Search contacts using database query for better performance
    const contacts = await prisma.carrierContact.findMany({
      where: {
        carrierId: carrierId,
        status: 'ACTIVE',
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { email: { contains: searchTerm, mode: 'insensitive' } },
          { title: { contains: searchTerm, mode: 'insensitive' } },
          { phone: { contains: query } },
          { mobile: { contains: query } }
        ]
      },
      orderBy: [
        { isPrimary: 'desc' },
        { type: 'asc' },
        { name: 'asc' }
      ]
    })
    
    return contacts.map(contact => ({
      id: contact.id,
      carrierId: contact.carrierId,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone || '',
      mobile: contact.mobile || contact.phone || '',
      isPrimary: contact.isPrimary,
      type: contact.isPrimary ? 'primary' : 'secondary',
      notes: contact.notes || '',
      isActive: contact.status === 'ACTIVE',
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString()
    }))
  } catch (error) {
    console.error('Error searching carrier contacts:', error)
    return []
  }
}