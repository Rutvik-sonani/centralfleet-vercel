"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  Phone,
  Mail,
  Building,
  Star,
  DollarSign,
  CreditCard,
  Package,
  Edit,
  MessageSquare,
  BarChart3,
  User,
  Truck,
  ArrowLeft,
  ExternalLink,
  Plus,
  AlertCircle,
  Save,
  X,
  Key,
  UserPlus,
  Ban,
  AlertTriangle,
  CheckCircle,
  History,
  Download,
  Eye,
  EyeOff,
  FileText,
  Clock,
  RefreshCw,
  Loader2,
  Trash2,
} from "lucide-react"
import DashboardLayout from "@/components/layout/admin-layout"
import { ActivityTimelineCard } from "@/components/admin/activity-timeline-card"
import { mapGenericInternalNoteToActivityItem } from "@/lib/utils/activity-timeline"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import AddContactModal from "@/components/modals/add-contact-modal"
import MessageContactModal from "@/components/modals/message-contact-modal"
import AddAddressModal from "@/components/modals/add-address-modal"
import CustomerEditSectionModal from "@/components/modals/customer-edit-section-modal"
import SuspendOrganizationModal from "@/components/modals/suspend-organization-modal"
import ActivateOrganizationModal from "@/components/modals/activate-organization-modal"
import { AddressItem } from "@/components/ui/address-item"
import CustomerDocuments from "@/components/customers/customer-documents"
import { InvoiceViewPopup } from "@/components/invoice-view-popup"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
  hasPortalAccess?: boolean
}

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
  placeDetails?: any
  userId?: string
  userName?: string
}

interface Customer {
  id: string
  name: string
  type: "dealership" | "individual" | "fleet"
  status: "active" | "inactive" | "suspended"
  rating: number
  totalOrders: number
  totalSpent: number
  averageOrderValue: number
  contactPerson: string
  phone: string
  email: string
  address: string
  paymentTerms: string
  creditLimit: number
  currentBalance: number
  preferredCarriers: string[]
  lastOrderDate: string
  joinedDate: string
  accountManager: string
  activeQuotes: number
  activeOrders: number
  overdueInvoices: number
  paymentVelocity: number
  creditStatus: string
  preferredService: string
  portalAccess: {
    status: "active" | "inactive" | "suspended"
    lastLogin: string
    userCount: number
  }
  contacts: Contact[]
  savedAddresses: SavedAddress[]
  organization_id?: number
  primary_user_id?: string
}

interface CustomerOrder {
  id: string
  date: string
  route: string
  vehicle: string
  status: string
  amount?: number
  total?: number
  customerId?: number
  customerName?: string
}

interface CustomerStats {
  month: string
  orders: number
  revenue: number
  satisfaction: number
}

interface CurrentActivity {
  id: string
  type: "quote" | "order" | "invoice" | "communication"
  title: string
  description: string
  date: string
  status: string
  amount?: number
}

interface CustomerInvoice {
  id: string
  invoice_number: string
  order_id: string
  amount: number
  due_date: string
  issue_date: string
  payment_status: string
}

export default function CustomerDetailPage() {
  const params = useParams()
  const customerId = params.id as string
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [recentOrders, setRecentOrders] = useState<CustomerOrder[]>([])
  const [stats, setStats] = useState<CustomerStats[]>([])
  const [currentActivity, setCurrentActivity] = useState<CurrentActivity[]>([])
  const [customerInvoices, setCustomerInvoices] = useState<CustomerInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const apiCustomerId = customer?.primary_user_id || customerId

  const router = useRouter()
  const { toast } = useToast()
  const [deleteOpen, setDeleteOpen] = useState(false)

  // Edit states
  const [editingContact, setEditingContact] = useState<string | null>(null)
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)
  const [addAddressModalOpen, setAddAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null)
  const [editSectionModalOpen, setEditSectionModalOpen] = useState(false)
  const [editingSection, setEditingSection] = useState<string>("")
  const [editingCompanyName, setEditingCompanyName] = useState(false)
  const [companyNameDraft, setCompanyNameDraft] = useState("")
  const [isSavingCompanyName, setIsSavingCompanyName] = useState(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [isSyncingToNewApp, setIsSyncingToNewApp] = useState(false)

  // Invoice management states
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [showBulkPayment, setShowBulkPayment] = useState(false)
  const [showPullStatement, setShowPullStatement] = useState(false)

  // Bulk payment form
  const [bulkPaymentForm, setBulkPaymentForm] = useState({
    method: "",
    reference: "",
    paymentDate: new Date().toISOString().split("T")[0],
  })

  // Statement form
  const [statementForm, setStatementForm] = useState({
    fromDate: "",
    toDate: "",
    deliveryMethod: "download",
  })

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)
  
  // Notes state
  const [notes, setNotes] = useState<any[]>([])
  const [isAddingCustomerNote, setIsAddingCustomerNote] = useState(false)

  // Loading states
  const [resettingPassword, setResettingPassword] = useState<string | null>(null)
  const [updatePasswordOpen, setUpdatePasswordOpen] = useState(false)
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [updatePasswordContact, setUpdatePasswordContact] = useState<Contact | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false)
  const [revokingAccess, setRevokingAccess] = useState<string | null>(null)
  const [givingAccess, setGivingAccess] = useState<string | null>(null)
  const [settingPrimary, setSettingPrimary] = useState<string | null>(null)
  const [suspendingOrganization, setSuspendingOrganization] = useState(false)
  const [showSuspendModal, setShowSuspendModal] = useState(false)
  const [activatingOrganization, setActivatingOrganization] = useState(false)
  const [showActivateModal, setShowActivateModal] = useState(false)
  const [showInvoicePopup, setShowInvoicePopup] = useState(false)
  const [invoiceIdForPopup, setInvoiceIdForPopup] = useState<string | null>(null)
  const [invoicePopupIsDraft, setInvoicePopupIsDraft] = useState(false)

  const handleBack = () => {
    router.push("/admin/customers")
  }

  const handleDeleteCustomer = async () => {
    setDeleteOpen(true)
  }

  const handleViewAllOrders = () => {
    const organizationId = customer?.organization_id ?? customerId
    router.push(`/admin/orders?organization_id=${encodeURIComponent(String(organizationId))}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/admin/quotes?customer=${encodeURIComponent(customer?.name || "")}`)
  }

  const handleCreateQuote = () => {
    router.push(`/admin/quote-request?customer=${customerId}`)
  }

  const handleSyncToNewApp = async () => {
    const syncId = customer?.organization_id ?? customerId
    setIsSyncingToNewApp(true)
    try {
      const response = await fetch(`/api/admin/customers/${syncId}/sync-bridge`, {
        method: 'POST',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to sync customer')
      }
      toast({
        title: 'Synced',
        description: [
          `${data.contacts_synced ?? 0} contact(s)`,
          `${data.passwords_synced ?? 0} password(s)`,
          `${data.locations_synced ?? 0} location(s)`,
          data.contacts_missing_password
            ? `${data.contacts_missing_password} contact(s) have no stored password and cannot log in until a password is set`
            : null,
        ]
          .filter(Boolean)
          .join(' · '),
      })
    } catch (error) {
      toast({
        title: 'Sync failed',
        description: error instanceof Error ? error.message : 'Failed to sync customer to the new app',
        variant: 'destructive',
      })
    } finally {
      setIsSyncingToNewApp(false)
    }
  }

  const handleRegenerateLink = async () => {
    if (!customer?.email) {
      alert('No email address found for this customer')
      return
    }

    const confirmMessage = `Send a new password setup link to ${customer.name} at ${customer.email}?`
    
    if (!confirm(confirmMessage)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}/regenerate-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to regenerate link: ${response.status}`)
      }

      const result = await response.json()

      if (result.success) {
        alert(`Password setup link has been sent to ${customer.email}`)
      } else {
        throw new Error(result.error || 'Failed to regenerate link')
      }
    } catch (error) {
      console.error('Error regenerating link:', error)
      alert('Failed to regenerate password setup link. Please try again.')
    }
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  const handleEmailCustomer = () => {
    const primaryContact = customer?.contacts.find((c) => c.isPrimary)
    if (primaryContact) {
      window.location.href = `mailto:${primaryContact.email}?subject=Central Fleet - ${customer?.name}`
    }
  }

  const handleAddAddress = () => {
    setEditingAddress(null)
    setAddAddressModalOpen(true)
  }

  const handleEditAddress = (address: SavedAddress) => {
    setEditingAddress(address)
    setAddAddressModalOpen(true)
  }

  const handleDeleteAddress = async (address: SavedAddress) => {
    if (!customer) return

    if (!confirm(`Are you sure you want to delete the address "${address.label}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}/addresses?addressId=${address.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Failed to delete address')
      }

      const result = await response.json()
      
      if (result.success) {
        // Update local state
        const updatedAddresses = customer.savedAddresses.filter((addr) => addr.id !== address.id)
        setCustomer({ ...customer, savedAddresses: updatedAddresses })
      } else {
        throw new Error(result.error || 'Failed to delete address')
      }
    } catch (error) {
      console.error('Error deleting address:', error)
      alert('Failed to delete address. Please try again.')
    }
  }

  const handleSaveAddress = async (address: SavedAddress) => {
    if (!customer) return

    try {
      const isEditing = !!editingAddress
      const url = `/api/admin/customers/${apiCustomerId}/addresses`
      const method = isEditing ? 'PUT' : 'POST'
      
      const requestBody = {
        ...(isEditing && { addressId: address.id }),
        label: address.label,
        address: address.address,
        isMain: address.isMain,
        placeDetails: address.placeDetails
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        throw new Error(`Failed to ${isEditing ? 'update' : 'add'} address`)
      }

      const result = await response.json()
      
      if (result.success && result.address) {
        // Update local state
        let updatedAddresses = [...customer.savedAddresses]

        if (isEditing) {
          // Update existing address
          updatedAddresses = updatedAddresses.map((addr) => 
            addr.id === address.id ? result.address : addr
          )
        } else {
          // Add new address
          updatedAddresses.push(result.address)
        }

        // Handle main location logic
        if (address.isMain) {
          updatedAddresses = updatedAddresses.map((addr) => ({
            ...addr,
            isMain: addr.id === result.address.id,
          }))
        }

        setCustomer({ ...customer, savedAddresses: updatedAddresses })
        setAddAddressModalOpen(false)
        setEditingAddress(null)
      } else {
        throw new Error(result.error || `Failed to ${isEditing ? 'update' : 'add'} address`)
      }
    } catch (error) {
      console.error(`Error ${editingAddress ? 'updating' : 'adding'} address:`, error)
      alert(`Failed to ${editingAddress ? 'update' : 'add'} address. Please try again.`)
    }
  }

  const handleEditSection = (section: string) => {
    setEditingSection(section)
    setEditSectionModalOpen(true)
  }

  const handleSaveSection = async (section: string, updatedData: any) => {
    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...updatedData,
          organization_id: customer?.organization_id,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to update customer')
      }

      const result = await response.json()
      
      if (result.success && result.customer) {
        setCustomer(prevCustomer => ({
          ...prevCustomer,
          ...updatedData,
          ...(updatedData.company ? { name: updatedData.company } : {}),
        }))
      } else {
        throw new Error(result.error || 'Failed to update customer')
      }
    } catch (error) {
      console.error('Error updating customer:', error)
      alert('Failed to save changes. Please try again.')
    }
    
    setEditSectionModalOpen(false)
    setEditingSection("")
  }

  const startEditingCompanyName = () => {
    if (!customer) return
    setCompanyNameDraft(customer.name || "")
    setEditingCompanyName(true)
  }

  const cancelEditingCompanyName = () => {
    setEditingCompanyName(false)
    setCompanyNameDraft("")
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!customer || newStatus === customer.status) return

    const previousStatus = customer.status
    try {
      setIsUpdatingStatus(true)
      const response = await fetch(`/api/admin/customers/${apiCustomerId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to update status")
      }

      setCustomer((prev) => {
        if (!prev) return prev
        const nextPortalStatus =
          newStatus === "active" || newStatus === "suspended"
            ? (newStatus as "active" | "suspended")
            : prev.portalAccess.status
        return {
          ...prev,
          status: newStatus as Customer["status"],
          portalAccess: {
            ...prev.portalAccess,
            status: nextPortalStatus,
          },
        }
      })

      toast({
        title: "Status updated",
        description: `Customer status set to ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}.`,
      })
    } catch (error) {
      console.error("Error updating customer status:", error)
      setCustomer((prev) => (prev ? { ...prev, status: previousStatus } : prev))
      toast({
        title: "Update failed",
        description: "Could not update customer status. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const saveCompanyName = async () => {
    if (!customer) return
    const trimmedName = companyNameDraft.trim()
    if (!trimmedName) {
      alert("Company name is required")
      return
    }

    try {
      setIsSavingCompanyName(true)
      const response = await fetch(`/api/admin/customers/${apiCustomerId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          company: trimmedName,
          organization_id: customer.organization_id,
        }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to update company name")
      }

      setCustomer((prev) => (prev ? { ...prev, name: trimmedName } : prev))
      setEditingCompanyName(false)
      setCompanyNameDraft("")
    } catch (error) {
      console.error("Error updating company name:", error)
      alert("Failed to update company name. Please try again.")
    } finally {
      setIsSavingCompanyName(false)
    }
  }

  // Invoice management functions
  const toggleInvoiceSelection = (invoiceId: string) => {
    setSelectedInvoices((prev) =>
      prev.includes(invoiceId) ? prev.filter((id) => id !== invoiceId) : [...prev, invoiceId],
    )
  }

  const toggleAllInvoices = () => {
    setSelectedInvoices(selectedInvoices.length === customerInvoices.length ? [] : customerInvoices.map((i) => i.id))
  }

  const handleBulkPayment = () => {
    if (selectedInvoices.length === 0) {
      alert("Please select invoices first")
      return
    }
    setShowBulkPayment(true)
  }

  const handlePullStatement = () => {
    setShowPullStatement(true)
  }

  const handleExportCSV = () => {
    alert("📊 Invoice data exported to CSV")
  }

  const handleBulkPaymentSubmit = () => {
    if (!bulkPaymentForm.method) {
      alert("Please select a payment method")
      return
    }
    if (!bulkPaymentForm.reference.trim()) {
      alert("Please enter a reference number")
      return
    }

    const totalAmount = selectedInvoices.reduce((sum, invoiceId) => {
      const invoice = customerInvoices.find((i) => i.id === invoiceId)
      return sum + (invoice?.amount || 0)
    }, 0)

    alert(`💰 ${selectedInvoices.length} invoices marked as paid! Total: $${totalAmount.toLocaleString()}`)
    setShowBulkPayment(false)
    setSelectedInvoices([])
  }

  const handleStatementSubmit = () => {
    if (!statementForm.fromDate || !statementForm.toDate) {
      alert("Please select date range")
      return
    }

    if (statementForm.deliveryMethod === "download") {
      alert("📄 Customer statement generated and downloaded")
    } else {
      alert("📧 Customer statement sent via email")
    }
    setShowPullStatement(false)
  }

  const handleAddCustomerTimelineNote = async (content: string) => {
    if (!content.trim()) throw new Error("Invalid")

    setIsAddingCustomerNote(true)
    try {
      const res = await fetch(`/api/admin/customers/${apiCustomerId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          author_id: 1,
          author_name: "Admin",
          type: "MANUAL"
        })
      })
      const data = await res.json()
      if (data.success) {
        setNotes([data.note, ...notes])
        toast({ title: "Note added", description: "Your note was saved." })
        return
      }
      throw new Error(data.error || "Failed to add note")
    } catch (e) {
      console.error("Failed to add note", e)
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      })
      throw e
    } finally {
      setIsAddingCustomerNote(false)
    }
  }

  const customerActivityTimelineItems = useMemo(() => {
    if (!notes?.length) return []
    return notes.map((n) =>
      mapGenericInternalNoteToActivityItem({
        id: String(n.id),
        content: n.content,
        authorName: n.authorName,
        type: n.type,
        timestamp: n.timestamp,
        createdAt: n.createdAt,
      })
    )
  }, [notes])

  // Contact editing functions
  const startEditingContact = (contact: Contact) => {
    setEditingContact(contact.id)
    setContactForm({ ...contact })
  }

  const cancelEditingContact = () => {
    setEditingContact(null)
    setContactForm({} as Contact)
  }

  const saveContact = async () => {
    if (!customer || !contactForm.id) return

    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}/contacts`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contactId: contactForm.id,
          name: contactForm.name,
          email: contactForm.email,
          phone: contactForm.phone,
          role: contactForm.role
        }),
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to update contact')
      }
      
      if (result.contact) {
        // Update the local state with the response from the server
        const updatedContacts = customer.contacts.map((c) => 
          c.id === contactForm.id ? {
            ...c,
            name: result.contact.name,
            email: result.contact.email,
            phone: result.contact.phone,
            role: result.contact.role
          } : c
        )
        setCustomer({ ...customer, contacts: updatedContacts })
        toast({
          title: 'Contact updated',
          description: 'Contact details, including email, were saved.',
        })
      } else {
        throw new Error(result.error || 'Failed to update contact')
      }
    } catch (error) {
      console.error('Error updating contact:', error)
      toast({
        title: 'Could not save contact',
        description: error instanceof Error ? error.message : 'Failed to save contact changes. Please try again.',
        variant: 'destructive',
      })
      return
    }

    setEditingContact(null)
    setContactForm({} as Contact)
  }

  // User management functions
  const handleResetPassword = async (contact: Contact) => {
    // Extract numeric user ID from contact ID
    // Primary contacts have ID like "customer-123", organization users have numeric ID
    const userId = contact.id.startsWith('customer-') 
      ? contact.id.replace('customer-', '') 
      : contact.id

    setResettingPassword(contact.id)
    try {
      const response = await fetch(`/api/admin/users/${userId}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (data.success) {
        alert(`✅ ${data.message}`)
      } else {
        alert(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Error resetting password:', error)
      alert('Failed to reset password. Please try again.')
    } finally {
      setResettingPassword(null)
    }
  }

  const openUpdatePassword = (contact: Contact) => {
    setUpdatePasswordContact(contact)
    setNewPassword("")
    setConfirmNewPassword("")
    setShowNewPassword(false)
    setShowConfirmNewPassword(false)
    setUpdatePasswordOpen(true)
  }

  const handleUpdatePassword = async () => {
    if (!updatePasswordContact) return
    if (!newPassword || newPassword.length < 8) {
      toast({
        title: "Invalid password",
        description: "Password must be at least 8 characters.",
        variant: "destructive",
      })
      return
    }
    if (newPassword !== confirmNewPassword) {
      toast({
        title: "Passwords do not match",
        description: "Please re-check and try again.",
        variant: "destructive",
      })
      return
    }

    const userId = updatePasswordContact.id.startsWith("customer-")
      ? updatePasswordContact.id.replace("customer-", "")
      : updatePasswordContact.id

    setUpdatingPassword(true)
    try {
      const res = await fetch(`/api/admin/users/${userId}/update-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        toast({
          title: "Update failed",
          description: data?.error || "Failed to update password.",
          variant: "destructive",
        })
        return
      }
      toast({
        title: "Password updated",
        description: updatePasswordContact.email ? `Password updated for ${updatePasswordContact.email}.` : "Password updated.",
      })
      setUpdatePasswordOpen(false)
      setUpdatePasswordContact(null)
      setNewPassword("")
      setConfirmNewPassword("")
      setShowNewPassword(false)
      setShowConfirmNewPassword(false)
    } catch (e) {
      toast({
        title: "Update failed",
        description: e instanceof Error ? e.message : "Failed to update password.",
        variant: "destructive",
      })
    } finally {
      setUpdatingPassword(false)
    }
  }

  const handleRevokeAccess = async (contact: Contact) => {
    if (!confirm(`Remove portal access for ${contact.name}? This cannot be undone.`)) {
      return
    }

    // Extract numeric user ID from contact ID
    // Primary contacts have ID like "customer-123", organization users have numeric ID
    const userId = contact.id.startsWith('customer-') 
      ? contact.id.replace('customer-', '') 
      : contact.id

    setRevokingAccess(contact.id)
    try {
      const response = await fetch(`/api/admin/users/${userId}/revoke-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ organizationPrimaryUserId: Number(customerId) }),
      })

      const data = await response.json()

      if (data.success) {
        alert(`✅ ${data.message}`)
        // Refresh the customer data to reflect the change
        window.location.reload()
      } else {
        alert(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Error revoking access:', error)
      alert('Failed to revoke access. Please try again.')
    } finally {
      setRevokingAccess(null)
    }
  }

  const handleGiveAccess = async (contact: Contact) => {
    if (!confirm(`Grant portal access to ${contact.name}?`)) {
      return
    }

    // Extract numeric user ID from contact ID
    // Primary contacts have ID like "customer-123", organization users have numeric ID
    const userId = contact.id.startsWith('customer-') 
      ? contact.id.replace('customer-', '') 
      : contact.id

    setGivingAccess(contact.id)
    try {
      const response = await fetch(`/api/admin/users/${userId}/give-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ organizationPrimaryUserId: Number(customerId) }),
      })

      const data = await response.json()

      if (data.success) {
        alert(`✅ ${data.message}`)
        // Refresh the customer data to reflect the change
        window.location.reload()
      } else {
        alert(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Error giving access:', error)
      alert('Failed to give access. Please try again.')
    } finally {
      setGivingAccess(null)
    }
  }

  const handleSetPrimary = async (contact: Contact) => {
    if (contact.isPrimary) return

    const willGrantAccess = !contact.hasPortalAccess
    const confirmMessage = willGrantAccess
      ? `Make ${contact.name} the primary contact for this organization?\n\nThe current primary will become an Admin. This contact will also get portal access.`
      : `Make ${contact.name} the primary contact for this organization?\n\nThe current primary will become an Admin.`

    if (!confirm(confirmMessage)) {
      return
    }

    const userId = contact.id.startsWith('customer-')
      ? contact.id.replace('customer-', '')
      : contact.id

    setSettingPrimary(contact.id)
    try {
      const response = await fetch(`/api/admin/customers/${customerId}/set-primary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ contactUserId: Number(userId) }),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Primary contact updated",
          description: data.message,
        })
        await fetchCustomerData()
      } else {
        toast({
          title: "Update failed",
          description: data.error || "Failed to update primary contact.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error setting primary contact:', error)
      toast({
        title: "Update failed",
        description: "Failed to update primary contact. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSettingPrimary(null)
    }
  }

  const handleSuspendOrganization = () => {
    setShowSuspendModal(true)
  }

  const handleConfirmSuspend = async () => {
    if (!customer) return

    setSuspendingOrganization(true)
    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}/suspend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Organization suspended by admin' }),
      })

      const data = await response.json()

      if (data.success) {
        alert(`✅ ${data.message}`)
        setShowSuspendModal(false)
        // Refresh the customer data to reflect the suspension
        window.location.reload()
      } else {
        alert(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Error suspending organization:', error)
      alert('Failed to suspend organization. Please try again.')
    } finally {
      setSuspendingOrganization(false)
    }
  }

  const handleActivateOrganization = () => {
    setShowActivateModal(true)
  }

  const handleConfirmActivate = async () => {
    if (!customer) return

    setActivatingOrganization(true)
    try {
      const response = await fetch(`/api/admin/customers/${apiCustomerId}/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (data.success) {
        alert(`✅ ${data.message}`)
        setShowActivateModal(false)
        // Refresh the customer data to reflect the activation
        window.location.reload()
      } else {
        alert(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Error activating organization:', error)
      alert('Failed to activate organization. Please try again.')
    } finally {
      setActivatingOrganization(false)
    }
  }

  const fetchCustomerData = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/customers/${customerId}?scope=organization`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch customer: ${response.status}`)
      }
      
      const data = await response.json()
      
      if (!data.success || !data.customer) {
        throw new Error(data.error || 'Customer not found')
      }

      const customerData = data.customer
      
      // Set customer data - API response already matches our interface structure
      setCustomer(customerData)
      
      // Set related data from customer response
      if (customerData.recentOrders) {
        setRecentOrders(customerData.recentOrders)
      }
      
      if (customerData.currentActivity) {
        setCurrentActivity(customerData.currentActivity)
      }
      
      if (customerData.customerInvoices) {
        setCustomerInvoices(customerData.customerInvoices)
      }
      
      if (customerData.stats) {
        setStats(customerData.stats)
      }
      
      // Load notes
      const detailPrimaryUserId = customerData.primary_user_id || customerData.id || customerId
      const notesRes = await fetch(`/api/admin/customers/${detailPrimaryUserId}/notes`)
      const notesData = await notesRes.json()
      if (notesData.success) {
        setNotes(notesData.notes)
      }
      
    } catch (error) {
      console.error('Error fetching customer data:', error)
      setCustomer(null)
    } finally {
      setLoading(false)
    }
  }, [customerId])

  useEffect(() => {
    if (customerId) {
      fetchCustomerData()
    }
  }, [customerId, fetchCustomerData])

  if (loading || !customer) {
    return (
      <DashboardLayout currentPage="customers">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-48 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "suspended":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800"
      case "in-transit":
        return "bg-blue-100 text-blue-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getInvoiceStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800"
      case "unpaid":
        return "bg-orange-100 text-orange-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      case "processing":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getInvoiceStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="h-3 w-3" />
      case "unpaid":
        return <Clock className="h-3 w-3" />
      case "overdue":
        return <AlertTriangle className="h-3 w-3" />
      case "processing":
        return <Clock className="h-3 w-3" />
      default:
        return <FileText className="h-3 w-3" />
    }
  }

  const getActivityStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "in_transit":
        return "bg-blue-100 text-blue-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      case "completed":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600"
    if (rating >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "dealership":
        return <Building className="h-4 w-4" />
      case "fleet":
        return <Truck className="h-4 w-4" />
      default:
        return <User className="h-4 w-4" />
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "quote":
        return <DollarSign className="h-4 w-4" />
      case "order":
        return <Package className="h-4 w-4" />
      case "invoice":
        return <CreditCard className="h-4 w-4" />
      case "communication":
        return <MessageSquare className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const getCreditStatusColor = (status: string) => {
    switch (status) {
      case "Good":
        return "text-green-600"
      case "Watch":
        return "text-yellow-600"
      case "Hold":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  const getPortalStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600"
      case "inactive":
        return "text-gray-600"
      case "suspended":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <DashboardLayout currentPage="customers">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete customer?"
          description="This will soft-delete (hide) the customer and their organization users."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            const res = await fetch(`/api/admin/customers/${apiCustomerId}`, { method: "DELETE" })
            const data = await res.json()
            if (!res.ok || !data.success) {
              toast({ title: "Delete failed", description: data?.error || "Failed to delete customer", variant: "destructive" })
              return
            }
            toast({ title: "Deleted", description: "Customer deleted." })
            router.push("/admin/customers")
          }}
        />
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Customers", href: "/admin/customers" },
            { label: customer?.name || customerId, href: `/admin/customers/${customerId}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                {editingCompanyName ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={companyNameDraft}
                      onChange={(e) => setCompanyNameDraft(e.target.value)}
                      className="h-9 w-72 font-semibold"
                      disabled={isSavingCompanyName}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          saveCompanyName()
                        }
                        if (e.key === "Escape") {
                          e.preventDefault()
                          cancelEditingCompanyName()
                        }
                      }}
                      autoFocus
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={saveCompanyName}
                      disabled={isSavingCompanyName}
                    >
                      {isSavingCompanyName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={cancelEditingCompanyName}
                      disabled={isSavingCompanyName}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
                    <Button variant="ghost" size="sm" onClick={startEditingCompanyName}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <Badge className="bg-slate-100 text-slate-800">
                  {getTypeIcon(customer.type)}
                  <span className="ml-1">{customer.type.charAt(0).toUpperCase() + customer.type.slice(1)}</span>
                </Badge>
                <Select
                  value={customer.status}
                  onValueChange={handleStatusChange}
                  disabled={isUpdatingStatus}
                >
                  <SelectTrigger
                    className={`h-7 w-auto gap-1 border-0 px-2.5 text-xs font-semibold shadow-none focus:ring-0 focus:ring-offset-0 ${getStatusColor(customer.status)}`}
                  >
                    {isUpdatingStatus ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <SelectValue />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                Customer ID: {customer.id} | {customer.totalOrders.toLocaleString()} orders • $
                {customer.totalSpent.toLocaleString()} total spent
              </p>
              <p className="text-sm text-gray-500">
                {customer.activeQuotes} active quotes • {customer.activeOrders} active orders • Account Manager:{" "}
                {customer.accountManager}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Customers
              </Button>
              <Button
                onClick={handleSyncToNewApp}
                variant="outline"
                disabled={isSyncingToNewApp}
              >
                {isSyncingToNewApp ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Sync to new app
              </Button>
              <Button
                onClick={handleDeleteCustomer}
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              {/* <Button onClick={handleRegenerateLink} variant="outline" className="text-orange-600 hover:text-orange-700 hover:bg-orange-50">
                <RefreshCw className="h-4 w-4 mr-2" />
                Regenerate Link
              </Button> */}
              <Button onClick={handleCreateQuote} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create Quote
              </Button>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllOrders}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold">{customer.totalOrders.toLocaleString()}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all orders <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <Truck className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Spent</p>
                  <p className="text-2xl font-bold">${customer.totalSpent.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">Lifetime value</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllQuotes}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Quotes</p>
                  <p className="text-2xl font-bold text-orange-600">{customer.activeQuotes}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all quotes <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Payment Health</p>
                  <p className="text-2xl font-bold text-red-600">{customer.overdueInvoices}</p>
                  <p className="text-xs text-gray-500 mt-1">Overdue invoices</p>
                </div>
                {customer.overdueInvoices > 0 ? (
                  <AlertCircle className="h-8 w-8 text-red-600" />
                ) : (
                  <CreditCard className="h-8 w-8 text-green-600" />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="current-activity">Current Activity</TabsTrigger>
            <TabsTrigger value="order-history">Order History</TabsTrigger>
            <TabsTrigger value="billing">Billing & Payments</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Contact Information</CardTitle>
                    <Button variant="outline" size="sm" onClick={handleAddContact}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {customer.contacts.map((contact) => (
                    <div key={contact.id} className="border rounded-lg p-4">
                      {editingContact === contact.id ? (
                        // Edit mode
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div className="flex-1">
                                <Input
                                  value={contactForm.name}
                                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                  className="font-medium"
                                />
                                <div className="mt-2">
                                  <Select
                                    value={contactForm.role}
                                    onValueChange={(value) => setContactForm({ ...contactForm, role: value })}
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="ADMIN">ADMIN</SelectItem>
                                      <SelectItem value="MEMBER">MEMBER</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={saveContact}>
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={cancelEditingContact}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <Label htmlFor="phone">Phone</Label>
                              <Input
                                id="phone"
                                value={contactForm.phone}
                                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                              />
                            </div>
                            <div>
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                value={contactForm.email}
                                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View mode with section-level hover edit
                        <>
                          <div className="contact-card-header flex items-center justify-between mb-3" onClick={() => startEditingContact(contact)}>
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="font-medium text-gray-900">{contact.name}</p>
                                <div className="flex items-center space-x-2 mt-1">
                                  <Badge
                                    variant={contact.isPrimary ? "secondary" : "outline"}
                                    className="text-xs px-2 py-0.5"
                                  >
                                    {contact.role}
                                  </Badge>
                                  <Badge
                                    variant={contact.hasPortalAccess ? "secondary" : "outline"}
                                    className={`text-xs px-2 py-0.5 ${
                                      contact.hasPortalAccess
                                        ? "bg-green-100 text-green-800"
                                        : "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {contact.hasPortalAccess ? (
                                      <>
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Portal User
                                      </>
                                    ) : (
                                      <>
                                        <X className="h-3 w-3 mr-1" />
                                        No Access
                                      </>
                                    )}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => startEditingContact(contact)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="space-y-2 text-sm mb-3">
                            <div className="flex items-center space-x-2">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.phone ? contact.phone : '-'}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.email}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {!contact.isPrimary && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSetPrimary(contact)}
                                disabled={settingPrimary === contact.id}
                              >
                                {settingPrimary === contact.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                    Updating...
                                  </>
                                ) : (
                                  <>
                                    <Star className="h-4 w-4 mr-1" />
                                    Set as Primary
                                  </>
                                )}
                              </Button>
                            )}
                            {contact.hasPortalAccess ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleResetPassword(contact)}
                                  disabled={resettingPassword === contact.id}
                                >
                                  {resettingPassword === contact.id ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                      Resetting...
                                    </>
                                  ) : (
                                    <>
                                      <Key className="h-4 w-4 mr-1" />
                                      Reset Password
                                    </>
                                  )}
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => openUpdatePassword(contact)}>
                                  <Key className="h-4 w-4 mr-1" />
                                  Update Password
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRevokeAccess(contact)}
                                  className="text-red-600 hover:text-red-700"
                                  disabled={revokingAccess === contact.id}
                                >
                                  {revokingAccess === contact.id ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                      Revoking...
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="h-4 w-4 mr-1" />
                                      Revoke Access
                                    </>
                                  )}
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleGiveAccess(contact)}
                                className="text-green-600 hover:text-green-700"
                                disabled={givingAccess === contact.id}
                              >
                                {givingAccess === contact.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                    Giving Access...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Give Access
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Company Details */}
              <Card>
                <CardHeader>
                  <div className="section-header" onClick={() => handleEditSection("info")}>
                    <CardTitle className="text-lg">Company Details</CardTitle>
                    <Edit className="section-edit-icon h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Customer ID:</span>
                    <span className="text-sm font-medium">{customer.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Account Type:</span>
                    <span className="text-sm font-medium">
                      {customer.type.charAt(0).toUpperCase() + customer.type.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Credit Status:</span>
                    <span className={`text-sm font-medium ${getCreditStatusColor(customer.creditStatus)}`}>
                      {customer.creditStatus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Payment Terms:</span>
                    <span className="text-sm font-medium">{customer.paymentTerms}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Joined:</span>
                    <span className="text-sm font-medium">{customer.joinedDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Order:</span>
                    <span className="text-sm font-medium">
                      {customer.lastOrderDate || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Preferred Service:</span>
                    <span className="text-sm font-medium">{customer.preferredService}</span>
                  </div>

                  {/* Portal Status Section */}
                  <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-600">Portal Status:</span>
                      <span
                        className={`text-sm font-medium flex items-center ${getPortalStatusColor(customer.portalAccess.status)}`}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {customer.portalAccess.status.charAt(0).toUpperCase() + customer.portalAccess.status.slice(1)} (
                        {customer.portalAccess.userCount} users)
                      </span>
                    </div>
                    <div className="flex justify-between mb-3">
                      <span className="text-sm text-gray-600">Last Activity:</span>
                      <span className="text-sm font-medium">{customer.portalAccess.lastLogin}</span>
                    </div>

                    {/* Saved Addresses Section */}
                    <div className="border-t pt-4 mt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium text-gray-900">Saved Addresses:</h4>
                        <Button variant="outline" size="sm" onClick={handleAddAddress}>
                          <Plus className="h-4 w-4 mr-1" />
                          Add Address
                        </Button>
                      </div>
                      <div className="space-y-3">
                        {customer.savedAddresses.length === 0 ? (
                          <p className="text-sm text-gray-500 text-center py-4">No saved addresses</p>
                        ) : (
                          customer.savedAddresses.map((address) => (
                            <AddressItem
                              key={address.id}
                              address={address}
                              onEdit={handleEditAddress}
                              onDelete={handleDeleteAddress}
                            />
                          ))
                        )}
                      </div>
                    </div>

                    {/* Organization Controls */}
                    <div className="border-t pt-4 mt-4">
                      {customer.portalAccess.status === 'suspended' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-green-600 hover:text-green-700 bg-transparent"
                          onClick={handleActivateOrganization}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Activate Organization
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-red-600 hover:text-red-700 bg-transparent"
                          onClick={handleSuspendOrganization}
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Suspend Organization
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Preferred Carriers */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("carriers")}>
                  <CardTitle className="text-lg">Preferred Carriers</CardTitle>
                  <Edit className="section-edit-icon h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-2">Preferred Carriers</h4>
                    <div className="flex flex-wrap gap-2">
                      {customer.preferredCarriers.map((carrier) => (
                        <Badge key={carrier} variant="secondary">
                          {carrier}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="current-activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Current Activity</CardTitle>
                <CardDescription>Recent quotes, orders, and communications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {currentActivity.map((activity) => (
                    <div key={activity.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          {getActivityIcon(activity.type)}
                          <div>
                            <h4 className="font-medium text-gray-900">{activity.title}</h4>
                            <p className="text-sm text-gray-600">{activity.description}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={getActivityStatusColor(activity.status)}>
                            {activity.status.replace("_", " ").charAt(0).toUpperCase() +
                              activity.status.replace("_", " ").slice(1)}
                          </Badge>
                          {activity.amount && (
                            <p className="text-sm font-medium mt-1">${activity.amount.toLocaleString()}</p>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">{activity.date}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="order-history" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Order History</CardTitle>
                    <CardDescription>Orders placed by this customer and all organization users</CardDescription>
                  </div>
                  <Button variant="outline" onClick={handleViewAllOrders} className="text-blue-600 hover:text-blue-700">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View All Orders
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                
                <div className="space-y-4">
                  {recentOrders.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500">No orders found for this customer organization</p>
                    </div>
                  ) : (
                    recentOrders.map((order) => (
                      <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <h4 
                              className="font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                              onClick={() => router.push(`/admin/orders/${order.id}`)}
                            >
                              {order.id}
                            </h4>
                            <Badge className={getOrderStatusColor(order.status)}>
                              {order.status.replace("-", " ").charAt(0).toUpperCase() +
                                order.status.replace("-", " ").slice(1)}
                            </Badge>
                            {order.customerName && order.customerId !== parseInt(customerId) && (
                              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                                <User className="h-3 w-3 mr-1" />
                                {order.customerName}
                              </Badge>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">${order.amount ? order.amount.toLocaleString() : order.total?.toLocaleString() || '0'}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600">Route</p>
                            <p className="font-medium">{order.route}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Order Details</p>
                            <p className="font-medium">{order.vehicle}</p>
                            {order.customerName && order.customerId !== parseInt(customerId) && (
                              <p className="text-xs text-blue-600 flex items-center mt-1">
                                <User className="h-3 w-3 mr-1" />
                                Ordered by: {order.customerName}
                              </p>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-600">Date</p>
                            <p className="font-medium">{order.date}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Billing & Payment Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Credit Limit:</span>
                      <span className="text-sm font-medium">${customer.creditLimit.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Current Balance:</span>
                      <span className="text-sm font-medium">${customer.currentBalance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Available Credit:</span>
                      <span className="text-sm font-medium text-green-600">
                        ${(customer.creditLimit - customer.currentBalance).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Payment Terms:</span>
                      <span className="text-sm font-medium">{customer.paymentTerms}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Overdue Invoices:</span>
                      <span
                        className={`text-sm font-medium ${customer.overdueInvoices > 0 ? "text-red-600" : "text-green-600"}`}
                      >
                        {customer.overdueInvoices}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Avg Payment Time:</span>
                      <span className="text-sm font-medium">{customer.paymentVelocity} days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Credit Status:</span>
                      <span className={`text-sm font-medium ${getCreditStatusColor(customer.creditStatus)}`}>
                        {customer.creditStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Customer Invoices Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Customer Invoices</CardTitle>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={handlePullStatement}>
                      <FileText className="h-4 w-4 mr-2" />
                      Pull Statement
                    </Button>
                    {selectedInvoices.length > 0 && (
                      <Button variant="outline" size="sm" onClick={handleBulkPayment}>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Mark Multiple as Paid
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={handleExportCSV}>
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          <input
                            type="checkbox"
                            checked={selectedInvoices.length === customerInvoices.length && customerInvoices.length > 0}
                            onChange={toggleAllInvoices}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Invoice #
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Order ID
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Due Date
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="relative py-3 px-6">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {customerInvoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className={`hover:bg-gray-50 h-16 ${selectedInvoices.includes(invoice.id) ? "bg-blue-50" : ""}`}
                        >
                          <td className="py-3 px-6">
                            <input
                              type="checkbox"
                              checked={selectedInvoices.includes(invoice.id)}
                              onChange={() => toggleInvoiceSelection(invoice.id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => {
                                setInvoiceIdForPopup(invoice.invoice_number)
                                setInvoicePopupIsDraft(invoice.payment_status === "draft")
                                setShowInvoicePopup(true)
                              }}
                            >
                              {invoice.invoice_number}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => router.push(`/admin/orders/${invoice.order_id}`)}
                            >
                              {invoice.order_id}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <p className="text-sm font-medium text-gray-900">${invoice.amount.toLocaleString()}</p>
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className={`text-sm ${
                                invoice.payment_status === "overdue" ? "text-red-600 font-medium" : "text-gray-900"
                              }`}
                            >
                              {invoice.due_date}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <Badge
                              className={`${getInvoiceStatusColor(invoice.payment_status)} text-xs px-2 py-1 flex items-center space-x-1 w-fit`}
                            >
                              {getInvoiceStatusIcon(invoice.payment_status)}
                              <span>
                                {invoice.payment_status.charAt(0).toUpperCase() + invoice.payment_status.slice(1)}
                              </span>
                            </Badge>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setInvoiceIdForPopup(invoice.invoice_number)
                                  setInvoicePopupIsDraft(invoice.payment_status === "draft")
                                  setShowInvoicePopup(true)
                                }}
                                title="View Invoice"
                                className="h-8 px-3 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Download PDF"
                                className="h-8 px-3 text-xs bg-transparent"
                                onClick={async () => {
                                  try {
                                    const base = typeof window !== "undefined" ? window.location.origin : ""
                                    const res = await fetch(`${base}/api/admin/invoices/${encodeURIComponent(invoice.invoice_number)}/pdf`)
                                    if (!res.ok) throw new Error("PDF failed")
                                    const blob = await res.blob()
                                    const url = URL.createObjectURL(blob)
                                    const a = document.createElement("a")
                                    a.href = url
                                    a.download = `invoice-${invoice.invoice_number}.pdf`
                                    a.click()
                                    URL.revokeObjectURL(url)
                                  } catch {
                                    alert(`Failed to download PDF for ${invoice.invoice_number}`)
                                  }
                                }}
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Customer Analytics</CardTitle>
                <CardDescription>Performance metrics and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.map((stat) => (
                    <div key={stat.month} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{stat.month}</span>
                        <span>
                          {stat.orders} orders • ${stat.revenue.toLocaleString()} revenue • {stat.satisfaction}{" "}
                          satisfaction
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(stat.satisfaction / 5) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>

        {/* Documents Section */}
        <div className="mt-6">
          <CustomerDocuments customerId={apiCustomerId} />
        </div>

        <ActivityTimelineCard
          formIdPrefix={`customer-${params.id}-activity`}
          items={customerActivityTimelineItems}
          onAddNote={handleAddCustomerTimelineNote}
          isSubmitting={isAddingCustomerNote}
          textareaPlaceholder="Write a note about this customer…"
          emptyMessage={
            <>
              No activity yet. Use <span className="font-semibold text-[#001F3F]">Add note</span> above to record
              internal notes about this customer.
            </>
          }
        />
      </div>

      {/* Add Address Modal */}
      {addAddressModalOpen && (
        <AddAddressModal
          isOpen={addAddressModalOpen}
          onClose={() => {
            setAddAddressModalOpen(false)
            setEditingAddress(null)
          }}
          onSave={handleSaveAddress}
          existingAddresses={customer.savedAddresses}
          editingAddress={editingAddress}
        />
      )}

      {/* Edit Section Modal */}
      {editSectionModalOpen && (
        <CustomerEditSectionModal
          isOpen={editSectionModalOpen}
          onClose={() => {
            setEditSectionModalOpen(false)
            setEditingSection("")
          }}
          section={editingSection as 'info' | 'billing' | 'notes' | 'carriers'}
          customerData={customer}
          onSave={handleSaveSection}
        />
      )}

      {/* Update Password Modal */}
      <Dialog
        open={updatePasswordOpen}
        onOpenChange={(open) => {
          if (updatingPassword) return
          setUpdatePasswordOpen(open)
          if (!open) {
            setUpdatePasswordContact(null)
            setNewPassword("")
            setConfirmNewPassword("")
            setShowNewPassword(false)
            setShowConfirmNewPassword(false)
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>New password</Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  disabled={updatingPassword}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                  disabled={updatingPassword}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Confirm password</Label>
              <div className="relative">
                <Input
                  type={showConfirmNewPassword ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  disabled={updatingPassword}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                  onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                  aria-label={showConfirmNewPassword ? "Hide confirm password" : "Show confirm password"}
                  disabled={updatingPassword}
                >
                  {showConfirmNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setUpdatePasswordOpen(false)} disabled={updatingPassword}>
              Cancel
            </Button>
            <Button onClick={handleUpdatePassword} disabled={updatingPassword}>
              {updatingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Contact Modal */}
      {addContactModalOpen && (
        <AddContactModal
          isOpen={addContactModalOpen}
          onClose={() => setAddContactModalOpen(false)}
          onSave={async (newContact) => {
            try {
              const response = await fetch(`/api/admin/customers/${apiCustomerId}/contacts`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(newContact),
              })

              if (!response.ok) {
                let errorMessage = 'Failed to add contact'
                try {
                  const errorData = await response.json()
                  errorMessage = errorData?.error || errorMessage
                } catch {
                  // keep fallback message
                }
                throw new Error(errorMessage)
              }
              

              const result = await response.json()
              
              if (result.success && result.contact) {
                setAddContactModalOpen(false)
                await fetchCustomerData()

                // Send setup link only for newly created users.
                if (result.shouldSendSetupLink) {
                  try {
                    const response: any = await fetch(`/api/admin/customers/${result?.contact?.id}/regenerate-link`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                    })
              
                    if (!response.ok) {
                      throw new Error(`Failed to regenerate link: ${response.status}`)
                    }
              
                    const result2: any = await response.json()
                    console.log('result2', result2)
              
                    if (result2.success) {
                      alert(`Password setup link has been sent to ${result.contact.email}`)
                    } else {
                      throw new Error(result.error || 'Failed to regenerate link')
                    }
                  } catch (error) {
                    console.error('Error regenerating link:', error)
                    alert('Failed to regenerate password setup link. Please try again.')
                  }
                }
              } else {
                throw new Error(result.error || 'Failed to add contact')
              }
            } catch (error) {
              console.error('Error adding contact:', error)
              toast({
                title: "Validation error",
                description: error instanceof Error ? error.message : "Failed to add contact. Please try again.",
                variant: "destructive",
              })
            }
          }}
        />
      )}

      {/* Message Contact Modal */}
      {messageModalOpen && (
        <MessageContactModal
          isOpen={messageModalOpen}
          onClose={() => setMessageModalOpen(false)}
          contact={selectedContact}
          onSend={(message) => {
            // Handle sending message
            console.log("Sending message:", message)
            setMessageModalOpen(false)
          }}
        />
      )}

      {/* Bulk Payment Modal */}
      <Dialog open={showBulkPayment} onOpenChange={setShowBulkPayment}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Multiple Invoices as Paid</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-800">Selected Invoices ({selectedInvoices.length}):</p>
              <p className="text-xs text-blue-700 mt-1">
                {selectedInvoices
                  .map((id) => {
                    const invoice = customerInvoices.find((i) => i.id === id)
                    return invoice?.invoice_number
                  })
                  .join(", ")}
              </p>
              <p className="text-lg font-bold text-blue-900 mt-2">
                Total Amount: $
                {selectedInvoices
                  .reduce((sum, id) => {
                    const invoice = customerInvoices.find((i) => i.id === id)
                    return sum + (invoice?.amount || 0)
                  }, 0)
                  .toLocaleString()}
              </p>
            </div>

            <div>
              <Label htmlFor="bulkPaymentMethod">Payment Method</Label>
              <Select
                value={bulkPaymentForm.method}
                onValueChange={(value) => setBulkPaymentForm({ ...bulkPaymentForm, method: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="bulkReference">Reference</Label>
              <Input
                id="bulkReference"
                value={bulkPaymentForm.reference}
                onChange={(e) => setBulkPaymentForm({ ...bulkPaymentForm, reference: e.target.value })}
                placeholder="Enter reference number"
              />
            </div>

            <div>
              <Label htmlFor="bulkPaymentDate">Payment Date</Label>
              <Input
                id="bulkPaymentDate"
                type="date"
                value={bulkPaymentForm.paymentDate}
                onChange={(e) => setBulkPaymentForm({ ...bulkPaymentForm, paymentDate: e.target.value })}
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowBulkPayment(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkPaymentSubmit} className="bg-green-600 hover:bg-green-700">
                Mark as Paid
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pull Statement Modal */}
      <Dialog open={showPullStatement} onOpenChange={setShowPullStatement}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Customer Statement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="fromDate">From</Label>
              <Input
                id="fromDate"
                type="date"
                value={statementForm.fromDate}
                onChange={(e) => setStatementForm({ ...statementForm, fromDate: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="toDate">To</Label>
              <Input
                id="toDate"
                type="date"
                value={statementForm.toDate}
                onChange={(e) => setStatementForm({ ...statementForm, toDate: e.target.value })}
              />
            </div>

            <div>
              <Label>Delivery Method</Label>
              <div className="space-y-2 mt-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="download"
                    name="deliveryMethod"
                    value="download"
                    checked={statementForm.deliveryMethod === "download"}
                    onChange={(e) => setStatementForm({ ...statementForm, deliveryMethod: e.target.value })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="download" className="text-sm">
                    Download PDF
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="email"
                    name="deliveryMethod"
                    value="email"
                    checked={statementForm.deliveryMethod === "email"}
                    onChange={(e) => setStatementForm({ ...statementForm, deliveryMethod: e.target.value })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="email" className="text-sm">
                    Email to Customer
                  </Label>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowPullStatement(false)}>
                Cancel
              </Button>
              <Button onClick={handleStatementSubmit} className="bg-blue-600 hover:bg-blue-700">
                Generate Statement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Suspend Organization Modal */}
      <SuspendOrganizationModal
        isOpen={showSuspendModal}
        onClose={() => setShowSuspendModal(false)}
        onConfirm={handleConfirmSuspend}
        customerName={customer?.name || ''}
        userCount={customer?.portalAccess.userCount || 0}
        loading={suspendingOrganization}
      />

      {/* Activate Organization Modal */}
      <ActivateOrganizationModal
        isOpen={showActivateModal}
        onClose={() => setShowActivateModal(false)}
        onConfirm={handleConfirmActivate}
        customerName={customer?.name || ''}
        userCount={customer?.portalAccess.userCount || 0}
        loading={activatingOrganization}
      />
      <InvoiceViewPopup
        isOpen={showInvoicePopup}
        onClose={() => {
          setShowInvoicePopup(false)
          setInvoiceIdForPopup(null)
          setInvoicePopupIsDraft(false)
        }}
        invoiceId={invoiceIdForPopup}
        isDraft={invoicePopupIsDraft}
      />
    </DashboardLayout>
  )
}