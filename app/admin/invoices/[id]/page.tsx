"use client"

import { useState, useEffect, useMemo } from "react"
import "@/app/globals.css"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
import { ActivityTimelineCard } from "@/components/admin/activity-timeline-card"
import { mapGenericInternalNoteToActivityItem } from "@/lib/utils/activity-timeline"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import {
  ArrowLeft,
  Download,
  Edit3,
  Save,
  X,
  MapPin,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  User,
  Building,
  Calendar,
  Loader2,
  MessageCircle,
  Eye,
  CreditCard,
  Trash2,
  Send,
  Edit,
  Plus,
  RefreshCw,
} from "lucide-react"
import { 
  getInvoiceById, 
  updateInvoiceStatus, 
  updateInvoiceDetails,
  updateCustomerInfo,
  updateLineItems,
  updateInvoiceTerms,
  Invoice 
} from "@/lib/api/invoices"
import { generateInvoicePDFReact } from "@/lib/pdf-react"

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "draft":
      return "bg-gray-100 text-gray-800"
    case "delivered":
    case "paid":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
    case "awaiting_pickup":
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "pending":
    case "order_received":
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
    case "overdue":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

const formatStatus = (status: string) => {
  return status
    .replace(/_/g, ' ') // Replace underscores with spaces
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

export default function AdminInvoiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const invoiceId = params?.id as string
  
  if (!invoiceId) {
    return <div>Invoice ID not found</div>
  }
  
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Edit state
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    status: '',
    payment_method: '',
    payment_reference: '',
    paid_date: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isAddingInvoiceNote, setIsAddingInvoiceNote] = useState(false)
  const [isSyncingZohoInvoice, setIsSyncingZohoInvoice] = useState(false)

  // Modal states
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false)
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false)

  // Section editing states
  const [editingSections, setEditingSections] = useState({
    customer: false,
    company: false,
    payment: false,
    invoiceDetails: false,
    fromAddress: false,
    services: false,
    terms: false,
    invoiceSummary: false,
    paymentStatus: false
  })

  // Modal form states
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: '',
    reference: '',
    date: new Date().toISOString().split('T')[0]
  })

  const [voidForm, setVoidForm] = useState({
    reason: '',
    notes: ''
  })

  const [reminderForm, setReminderForm] = useState({
    message: '',
    email: ''
  })

  // Form states for section editing
  const [invoiceDetailsForm, setInvoiceDetailsForm] = useState({
    issue_date: '',
    due_date: '',
    subtotal: 0,
    tax_rate: 0,
    tax_amount: 0,
    total_amount: 0,
    terms: '',
    notes: ''
  })

  // Tax rates form for customizable GST/PST
  const [taxRatesForm, setTaxRatesForm] = useState({
    gst_rate: 5, // Default GST rate
    pst_rate: 3, // Default PST rate
    gst_amount: 0,
    pst_amount: 0,
    qst_rate: 0,
    qst_amount: 0,
    hst_rate: 0,
    hst_amount: 0
  })

  const [customerInfoForm, setCustomerInfoForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    company: '',
    phone: '',
    billing_address: {
      street: '',
      city: '',
      province: '',
      postal_code: '',
      country: ''
    }
  })

  const [lineItemsForm, setLineItemsForm] = useState([{
    id: 0,
    description: '',
    details: '',
    quantity: 1,
    unit_price: 0,
    total_price: 0
  }])

  const [termsForm, setTermsForm] = useState<string[]>([
    'Payment is due within 30 days of invoice date',
    'Late payments may incur additional fees',
    'All services are subject to our Terms of Service',
    'Insurance coverage: $100,000 per vehicle'
  ])

  const [fromAddressForm, setFromAddressForm] = useState({
    company_name: 'Central Fleet Transport',
    street_address: '1680 Bd Marie-Victorin',
    city: 'Longueuil',
    province: 'QC',
    postal_code: 'J4G 1A5',
    country: 'Canada',
    phone: '(514) 556-3597',
    email: 'billing@centralfleet.ca',
    tax_id: '123456789 RT0001'
  })

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        // Check if there's a status=draft query parameter
        const urlParams = new URLSearchParams(window.location.search)
        const status = urlParams.get('status')
        
        // If status=draft, fetch with the query parameter (same API as invoice sidebar)
        const invoiceData = status === 'draft' 
          ? await getInvoiceById(invoiceId, { status: 'draft' })
          : await getInvoiceById(invoiceId)
        if (invoiceData) {
          setInvoice(invoiceData)
          setEditForm({
            status: invoiceData.status,
            payment_method: invoiceData.payment_method || '',
            payment_reference: invoiceData.payment_reference || '',
            paid_date: invoiceData.paid_date ? invoiceData.paid_date.split('T')[0] : '',
          })
          
          // Initialize payment form with invoice total
          setPaymentForm(prev => ({
            ...prev,
            amount: invoiceData.total_amount.toString()
          }))
          
          // Initialize reminder form with customer email
          setReminderForm(prev => ({
            ...prev,
            email: invoiceData.customer?.email || ''
          }))

          // Initialize all form states with invoice data
          setInvoiceDetailsForm({
            issue_date: invoiceData.issue_date.split('T')[0],
            due_date: invoiceData.due_date.split('T')[0],
            subtotal: invoiceData.subtotal,
            tax_rate: invoiceData.tax_rate,
            tax_amount: invoiceData.tax_amount,
            total_amount: invoiceData.total_amount,
            terms: invoiceData.terms || '',
            notes: invoiceData.notes || ''
          })

          // Initialize tax rates form from database values or defaults
          const gstRate = (invoiceData as any).gst_rate || 0
          const pstRate = (invoiceData as any).pst_rate || 0
          const gstAmount = (invoiceData as any).gst_amount || 0
          const pstAmount = (invoiceData as any).pst_amount || 0

          const qstRate = (invoiceData as any).qst_rate || 0
          const qstAmount = (invoiceData as any).qst_amount || 0
          const hstRate = (invoiceData as any).hst_rate || 0
          const hstAmount = (invoiceData as any).hst_amount || 0
          
          setTaxRatesForm({
            gst_rate: gstRate,
            pst_rate: pstRate,
            gst_amount: gstAmount,
            pst_amount: pstAmount,
            qst_rate: qstRate,
            qst_amount: qstAmount,
            hst_rate: hstRate,
            hst_amount: hstAmount
          })

          setCustomerInfoForm({
            first_name: invoiceData.customer?.first_name || '',
            last_name: invoiceData.customer?.last_name || '',
            email: invoiceData.customer?.email || '',
            company: invoiceData.customer?.company || '',
            phone: invoiceData.user?.phone || invoiceData.customer?.phone || 'Phone not available',
            billing_address: {
              street: invoiceData.user?.billingAddress?.address || 'Address not available',
              city: invoiceData.user?.billingAddress?.city || 'City not available',
              province: invoiceData.user?.billingAddress?.province || 'Province not available',
              postal_code: invoiceData.user?.billingAddress?.postalCode || 'Postal code not available',
              country: invoiceData.user?.billingAddress?.country || 'Country not available'
            }
          })

          if (invoiceData.lineItems && invoiceData.lineItems.length > 0) {
            setLineItemsForm(invoiceData.lineItems.map(item => ({
              id: item.id,
              description: item.description,
              details: `Details for ${item.description}`,
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price
            })))
          } else {
            // Default line item for vehicle transport
            setLineItemsForm([{
              id: 0,
              description: 'Vehicle Transport Service',
              details: `${invoiceData.order?.vehicle?.year || 'Vehicle'} ${invoiceData.order?.vehicle?.make || ''} ${invoiceData.order?.vehicle?.model || ''} - Transport Service`,
              quantity: 1,
              unit_price: invoiceData.subtotal,
              total_price: invoiceData.subtotal
            }])
          }

          // Initialize From address form with invoice data or defaults
          setFromAddressForm({
            company_name: (invoiceData as any).fromCompanyName || 'Central Fleet Transport',
            street_address: (invoiceData as any).fromStreetAddress || '1680 Bd Marie-Victorin',
            city: (invoiceData as any).fromCity || 'Longueuil',
            province: (invoiceData as any).fromProvince || 'QC',
            postal_code: (invoiceData as any).fromPostalCode || 'J4G 1A5',
            country: (invoiceData as any).fromCountry || 'Canada',
            phone: (invoiceData as any).fromPhone || '(514) 556-3597',
            email: (invoiceData as any).fromEmail || 'billing@centralfleet.ca',
            tax_id: (invoiceData as any).fromTaxId || '123456789 RT0001'
          })
        } else {
          setError('Invoice not found')
        }
      } catch (err) {
        console.error('Error fetching invoice:', err)
        setError('Failed to load invoice. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchInvoice()
  }, [invoiceId])

  const handleBack = () => {
    router.push("/admin/invoices")
  }

  const handleEditToggle = () => {
    if (isEditing) {
      // Reset form if canceling
      if (invoice) {
        setEditForm({
          status: invoice.status,
          payment_method: invoice.payment_method || '',
          payment_reference: invoice.payment_reference || '',
          paid_date: invoice.paid_date ? invoice.paid_date.split('T')[0] : '',
        })
      }
    }
    setIsEditing(!isEditing)
  }

  const handleSave = async () => {
    if (!invoice) return
    
    try {
      setIsSaving(true)
      
      const updateData = {
        status: editForm.status,
        payment_data: {
          payment_method: editForm.payment_method || undefined,
          payment_reference: editForm.payment_reference || undefined,
          paid_date: editForm.paid_date || undefined,
        }
      }
      
      const updatedInvoice = await updateInvoiceStatus(invoiceId, updateData)
      
      if (updatedInvoice) {
        setInvoice(updatedInvoice)
        setIsEditing(false)
        alert('Invoice updated successfully')
      } else {
        alert('Failed to update invoice')
      }
    } catch (error) {
      console.error('Error updating invoice:', error)
      alert('Failed to update invoice')
    } finally {
      setIsSaving(false)
    }
  }

  const handleViewOrder = () => {
    if (invoice?.order?.orderId) {
      router.push(`/admin/orders/${invoice.order.id}`)
    } else {
      alert('No associated order found')
    }
  }

  const handleSyncZohoInvoice = async () => {
    if (!invoice) return
    if (invoice.status === 'draft') {
      alert('Draft invoices cannot be synced to Zoho Books')
      return
    }

    const orderNumericId = invoice.order?.id ?? invoice.order_id ?? invoice.orderId
    if (!orderNumericId) {
      alert('No associated order found for Zoho sync')
      return
    }

    setIsSyncingZohoInvoice(true)
    try {
      const response = await fetch(`/api/admin/orders/${orderNumericId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_zoho_invoice',
          author_id: 1,
          author_name: 'Admin',
        }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to sync invoice to Zoho Books')
      }

      const refreshed = await getInvoiceById(invoiceId)
      if (refreshed) {
        setInvoice(refreshed)
      }

      alert(result.message || 'Invoice synced to Zoho Books successfully')
    } catch (error) {
      console.error('Failed to sync invoice to Zoho Books:', error)
      alert(error instanceof Error ? error.message : 'Failed to sync invoice to Zoho Books')
    } finally {
      setIsSyncingZohoInvoice(false)
    }
  }

  const handleViewCustomer = () => {
    const orgId = invoice?.organizationId ?? (invoice as any)?.organization_id
    if (orgId) {
      router.push(`/admin/customers/${orgId}`)
    } else if (invoice?.customer?.id) {
      router.push(`/admin/customers/${invoice.customer.id}`)
    } else if (invoice?.user?.id) {
      router.push(`/admin/customers/${invoice.user.id}`)
    } else {
      alert('No customer information available')
    }
  }

  const handleDownloadPDF = async () => {
    if (!invoice) return
    const invoiceId = invoice.invoice_id ?? String(invoice.id)
    setIsDownloading(true)
    try {
      const base = typeof window !== "undefined" ? window.location.origin : ""
      const res = await fetch(`${base}/api/admin/invoices/${encodeURIComponent(invoiceId)}/pdf`)
      if (!res.ok) throw new Error("PDF failed")
      const blob = await res.blob()
      if (!blob || blob.size === 0) {
        throw new Error("PDF response was empty (0B)")
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${invoiceId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error downloading PDF:", error)
      alert(`❌ Failed to download PDF for invoice ${invoiceId}`)
    } finally {
      setIsDownloading(false)
    }
  }

  const handlePreviewPDF = async () => {
    if (!invoice) return
    
    setIsPreviewing(true)
    try {
      // Transform to PDF format
      const pdfInvoice = await transformInvoiceForPDF(invoice)
      
      // Generate PDF blob for preview using React-PDF
      const reactPdf = await import('@react-pdf/renderer')
      const { pdf, Document, Page, Text, View, StyleSheet } = reactPdf

      const styles = StyleSheet.create({
        page: { paddingTop: 28, paddingHorizontal: 28, paddingBottom: 28, fontSize: 10, fontFamily: 'Helvetica', color: '#111827' },
        headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
        brand: { color: '#2563eb', fontSize: 22, fontWeight: 700 },
        companyLine: { color: '#2563eb', marginTop: 2 },
        title: { color: '#2563eb', fontSize: 28, fontWeight: 800 }, 
        infoCard: { marginTop: 6, alignItems: 'flex-end' },
        infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
        infoLabel: { backgroundColor: '#2563eb', color: '#ffffff', paddingVertical: 4, paddingHorizontal: 6, fontWeight: 700, borderTopLeftRadius: 3, borderBottomLeftRadius: 3 },
        infoValue: { borderWidth: 1, borderColor: '#2563eb', paddingVertical: 4, paddingHorizontal: 8, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
        rule: { height: 2, backgroundColor: '#2563eb', marginTop: 12, marginBottom: 14 },
        card: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 6, padding: 14, marginTop: 14, backgroundColor: '#ffffff' },
        cardTitle: { color: '#2563eb', fontWeight: 700, textTransform: 'uppercase' },
        cardAccent: { width: 28, height: 2, backgroundColor: '#2563eb', marginTop: 2, marginBottom: 6 },
        row2: { flexDirection: 'row', gap: 12 },
        half: { flex: 1 },
        table: { width: '100%', marginTop: 14 },
        thRow: { flexDirection: 'row', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700 },
        th: { paddingVertical: 8, paddingHorizontal: 4, borderRightWidth: 1, borderRightColor: '#ffffff', fontSize: 9 },
        tdRow: { flexDirection: 'row', borderLeftWidth: 1, borderLeftColor: '#E2E8F0', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
        td: { paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
        amountCell: { textAlign: 'right', fontWeight: 700 },
        totalsWrap: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
        totalsBox: { width: 210, borderWidth: 1, borderColor: '#E2E8F0' },
        totalsRow: { flexDirection: 'row' },
        totalsLabel: { flexGrow: 1, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: '#F8FAFC', color: '#2563eb', fontWeight: 700, borderRightWidth: 1, borderRightColor: '#E2E8F0', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
        totalsAmount: { width: 100, paddingVertical: 8, paddingHorizontal: 10, textAlign: 'right', fontWeight: 700, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
        totalBarRow: { flexDirection: 'row' },
        totalBarLabel: { flexGrow: 1, backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, paddingVertical: 10, paddingHorizontal: 10 },
        totalBarAmount: { width: 100, backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, paddingVertical: 10, paddingHorizontal: 10, textAlign: 'right' },
        footer: { marginTop: 16, fontSize: 9, textAlign: 'center', color: '#6b7280', borderTopWidth: 2, borderTopColor: '#2563eb', paddingTop: 10 }
      })

      const currency = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      const firstItem = pdfInvoice.lineItems?.[0]

      const InvoiceDoc = () => (
        <Document>
          <Page size="A4" style={styles.page}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.brand}>{pdfInvoice.company.name}</Text>
                <Text style={styles.companyLine}>{pdfInvoice.company.address.street}</Text>
                <Text style={styles.companyLine}>{`${pdfInvoice.company.address.city}, ${pdfInvoice.company.address.province} ${pdfInvoice.company.address.postalCode}`}</Text>
                <Text style={styles.companyLine}>{pdfInvoice.company.phone}</Text>
                <Text style={styles.companyLine}>{pdfInvoice.company.email}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.title}>Invoice</Text>
                <View style={styles.infoCard}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Invoice #</Text>
                    <Text style={styles.infoValue}>{pdfInvoice.number}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Invoice Date</Text>
                    <Text style={styles.infoValue}>{pdfInvoice.issueDate}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Due Date</Text>
                    <Text style={styles.infoValue}>{pdfInvoice.dueDate}</Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={styles.rule} />

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Bill To</Text>
              <View style={styles.cardAccent} />
              <Text>{pdfInvoice.customer.company}</Text>
              <Text>{pdfInvoice.customer.name}</Text>
              <Text>{pdfInvoice.customer.billingAddress.street}</Text>
              <Text>{`${pdfInvoice.customer.billingAddress.city}, ${pdfInvoice.customer.billingAddress.province} ${pdfInvoice.customer.billingAddress.postalCode}`}</Text>
              {pdfInvoice.customer.phone && <Text>Phone: {pdfInvoice.customer.phone}</Text>}
              {pdfInvoice.customer.email && <Text>Email: {pdfInvoice.customer.email}</Text>}
            </View>

            <View style={[styles.row2, { marginTop: 8 }]}>
              <View style={[styles.card, styles.half]}> 
                <Text style={styles.cardTitle}>Pickup Location</Text>
                <View style={styles.cardAccent} />
                {pdfInvoice.pickupLocation ? (
                  <View>
                    <Text>{pdfInvoice.pickupLocation.address}</Text>
                    <Text>
                      {pdfInvoice.pickupLocation.city}, {pdfInvoice.pickupLocation.state}
                      {pdfInvoice.pickupLocation.zip ? ` ${pdfInvoice.pickupLocation.zip}` : ''}, Canada
                    </Text>
                  </View>
                ) : (
                  <Text>Pickup location not available</Text>
                )}
              </View>
              <View style={[styles.card, styles.half]}> 
                <Text style={styles.cardTitle}>Delivery Location</Text>
                <View style={styles.cardAccent} />
                {pdfInvoice.deliveryLocation ? (
                  <View>
                    <Text>{pdfInvoice.deliveryLocation.address}</Text>
                    <Text>
                      {pdfInvoice.deliveryLocation.city}, {pdfInvoice.deliveryLocation.state}
                      {pdfInvoice.deliveryLocation.zip ? ` ${pdfInvoice.deliveryLocation.zip}` : ''}, Canada
                    </Text>
                  </View>
                ) : (
                  <Text>Delivery location not available</Text>
                )}
              </View>
            </View>

            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: 45 }]}>Year</Text>
                <Text style={[styles.th, { width: 70 }]}>Make</Text>
                <Text style={[styles.th, { width: 70 }]}>Model</Text>
                <Text style={[styles.th, { width: 85 }]}>VIN</Text>
                <Text style={[styles.th, { width: 180 }]}>Service</Text>
                <Text style={[styles.th, { width: 70, textAlign: 'right', borderRightWidth: 0 }]}>Amount</Text>
              </View>
              {pdfInvoice.vehicles && pdfInvoice.vehicles.length > 0 ? (
                pdfInvoice.vehicles
                  .filter((vehicle: any) => !pdfInvoice.order?.vehicleId || vehicle.id === pdfInvoice.order.vehicleId)
                  .map((vehicle: any, idx: number) => (
                    <View key={`vehicle-${idx}`} style={styles.tdRow}>
                      <Text style={[styles.td, { width: 45, fontSize: 9 }]}>{vehicle.year || '—'}</Text>
                      <Text style={[styles.td, { width: 70, fontSize: 9 }]}>{vehicle.make || '—'}</Text>
                      <Text style={[styles.td, { width: 70, fontSize: 9 }]}>{vehicle.model || '—'}</Text>
                      <Text style={[styles.td, { width: 85, fontSize: 8 }]}>
                        {vehicle.vin ? `...${vehicle.vin.slice(-6)}` : '—'}
                      </Text>
                      <Text style={[styles.td, { width: 180, fontSize: 9 }]}>
                        Vehicle Transport Service
                      </Text>
                      <Text style={[styles.td, { width: 70, textAlign: 'right', fontWeight: 700, fontSize: 9 }]}>
                        {currency(pdfInvoice.subtotal)}
                      </Text>
                    </View>
                  ))
              ) : (
                (pdfInvoice.lineItems && pdfInvoice.lineItems.length > 0 ? pdfInvoice.lineItems : [{ description: firstItem?.description || 'Vehicle Transport Service', total: firstItem?.total ?? pdfInvoice.subtotal }]).map((it: any, idx: number) => (
                  <View key={`li-${idx}`} style={styles.tdRow}>
                    <Text style={[styles.td, { width: 45, fontSize: 9 }]}>—</Text>
                    <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                    <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                    <Text style={[styles.td, { width: 85, fontSize: 8 }]}>—</Text>
                    <Text style={[styles.td, { width: 180, fontSize: 9 }]}>
                      {it.description.replace(/\s*\(VIN:.*?\)/, '')}
                    </Text>
                    <Text style={[styles.td, { width: 70, textAlign: 'right', fontWeight: 700, fontSize: 9 }]}>{currency(it.total)}</Text>
                  </View>
                ))
              )}
              <View style={styles.tdRow}>
                <Text style={[styles.td, { width: 45, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 85, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 180, fontSize: 9 }]}>FUEL SURCHARGE</Text>
                <Text style={[styles.td, { width: 70, textAlign: 'right', fontStyle: 'italic', fontSize: 9 }]}>{currency(0)}</Text>
              </View>
            </View>

            <View style={styles.totalsWrap}>
              <View style={styles.totalsBox}>
                <View style={styles.totalsRow}>
                  <Text style={styles.totalsLabel}>SUBTOTAL</Text>
                  <Text style={styles.totalsAmount}>{currency(pdfInvoice.subtotal)}</Text>
                </View>
                
                {/* GST Row */}
                {pdfInvoice.gstRate &&
                  pdfInvoice.gstAmount &&
                  pdfInvoice.gstRate > 0 &&
                  (!pdfInvoice.hstRate || pdfInvoice.hstRate <= 0) && (
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>{`GST (${pdfInvoice.gstRate.toFixed(2)}%)`}</Text>
                    <Text style={styles.totalsAmount}>{currency(pdfInvoice.gstAmount)}</Text>
                  </View>
                )}
                
                {/* QST Row */}
                {pdfInvoice.qstRate &&
                  pdfInvoice.qstAmount &&
                  pdfInvoice.qstRate > 0 &&
                  (!pdfInvoice.hstRate || pdfInvoice.hstRate <= 0) && (
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>{`QST (${pdfInvoice.qstRate.toFixed(2)}%)`}</Text>
                    <Text style={styles.totalsAmount}>{currency(pdfInvoice.qstAmount)}</Text>
                  </View>
                )}
                
                {/* HST Row */}
                {pdfInvoice.hstRate && pdfInvoice.hstAmount && pdfInvoice.hstRate > 0 && (
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>{`HST (${pdfInvoice.hstRate.toFixed(2)}%)`}</Text>
                    <Text style={styles.totalsAmount}>{currency(pdfInvoice.hstAmount)}</Text>
                  </View>
                )}
                
                {/* PST Row */}
                {pdfInvoice.pstRate &&
                  pdfInvoice.pstAmount &&
                  pdfInvoice.pstRate > 0 &&
                  (!pdfInvoice.hstRate || pdfInvoice.hstRate <= 0) && (
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>{`PST (${pdfInvoice.pstRate.toFixed(2)}%)`}</Text>
                    <Text style={styles.totalsAmount}>{currency(pdfInvoice.pstAmount)}</Text>
                  </View>
                )}
                
                {/* Fallback Tax Row */}
                {(!pdfInvoice.gstRate && !pdfInvoice.qstRate && !pdfInvoice.hstRate && !pdfInvoice.pstRate) || 
                 (pdfInvoice.tax > 0 && !(pdfInvoice.gstAmount || pdfInvoice.qstAmount || pdfInvoice.hstAmount || pdfInvoice.pstAmount)) ? (
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>{`Tax (${(pdfInvoice.taxRate || 0).toFixed(2)}%)`}</Text>
                    <Text style={styles.totalsAmount}>{currency(pdfInvoice.tax)}</Text>
                  </View>
                ) : null}
                
                {/* TOTAL Row with blue background */}
                <View style={styles.totalBarRow}>
                  <Text style={styles.totalBarLabel}>TOTAL</Text>
                  <Text style={styles.totalBarAmount}>{currency(pdfInvoice.amount)}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.footer}>
              If you have any questions concerning this invoice, please contact. Accounting at {pdfInvoice.company.phone} or email us at {pdfInvoice.company.email}
            </Text>
          </Page>
        </Document>
      )

      const blob = await pdf(<InvoiceDoc />).toBlob()
      
      // Create object URL and open in new tab for preview only
      const pdfUrl = URL.createObjectURL(blob)
      
      // Open in new tab
      const newWindow = window.open(pdfUrl, '_blank')
      
      // Only clean up if the window was successfully opened
      if (newWindow) {
        // Clean up the object URL after a longer delay to ensure the PDF loads
        setTimeout(() => URL.revokeObjectURL(pdfUrl), 5000)
      } else {
        // If popup was blocked, show error message
        alert('Popup blocked! Please allow popups for this site and try again.')
        URL.revokeObjectURL(pdfUrl)
      }
      
    } catch (error) {
      console.error('Error generating PDF preview:', error)
      alert(`❌ Failed to generate PDF preview for invoice ${invoice.invoice_id}`)
    } finally {
      setIsPreviewing(false)
    }
  }

  const handleEmailInvoice = () => {
    alert(`📧 Invoice emailed for ${invoiceId}`)
  }

  const handleAddInvoiceTimelineNote = async (content: string) => {
    if (!content.trim() || !invoice) throw new Error("Invalid")

    setIsAddingInvoiceNote(true)
    try {
      const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_note',
          content: content.trim(),
          author_id: 1, // TODO: Get from auth context
          author_name: 'Admin User' // TODO: Get from auth context
        })
      })

      const result = await response.json()
      if (result.success && result.note) {
        if (invoice.invoiceNotes) {
          setInvoice({
            ...invoice,
            invoiceNotes: [result.note, ...invoice.invoiceNotes]
          })
        } else {
          setInvoice({
            ...invoice,
            invoiceNotes: [result.note]
          })
        }

        alert('Note added successfully!')
        return
      }
      throw new Error(result.error || 'Failed to add note')
    } catch (error) {
      console.error('Failed to add note:', error)
      alert('Failed to add note. Please try again.')
      throw error
    } finally {
      setIsAddingInvoiceNote(false)
    }
  }

  const invoiceActivityTimelineItems = useMemo(() => {
    if (!invoice?.invoiceNotes?.length) return []
    return invoice.invoiceNotes.map((n) =>
      mapGenericInternalNoteToActivityItem({
        id: String(n.id),
        content: n.content,
        authorName: n.authorName,
        type: n.type,
        createdAt: n.createdAt,
      })
    )
  }, [invoice?.invoiceNotes])

  // Modal handlers
  const handleProcessPayment = async () => {
    if (!invoice || !paymentForm.amount) return
    
    try {
      setIsSaving(true)
      const updateData = {
        status: 'paid',
        payment_data: {
          payment_method: paymentForm.method,
          payment_reference: paymentForm.reference,
          paid_date: paymentForm.date,
        }
      }
      
      const updatedInvoice = await updateInvoiceStatus(invoiceId, updateData)
      
      if (updatedInvoice) {
        setInvoice(updatedInvoice)
        setIsPaymentModalOpen(false)
        setPaymentForm({
          amount: '',
          method: '',
          reference: '',
          date: new Date().toISOString().split('T')[0]
        })
        alert('Payment processed successfully')
      } else {
        alert('Failed to process payment')
      }
    } catch (error) {
      console.error('Error processing payment:', error)
      alert('Failed to process payment')
    } finally {
      setIsSaving(false)
    }
  }

  const handleVoidInvoice = async () => {
    if (!invoice || !voidForm.reason) return
    
    try {
      setIsSaving(true)
      const updateData = {
        status: 'cancelled',
        notes: `Voided: ${voidForm.reason}. ${voidForm.notes}`
      }
      
      const updatedInvoice = await updateInvoiceStatus(invoiceId, updateData)
      
      if (updatedInvoice) {
        setInvoice(updatedInvoice)
        setIsVoidModalOpen(false)
        setVoidForm({ reason: '', notes: '' })
        alert('Invoice voided successfully')
      } else {
        alert('Failed to void invoice')
      }
    } catch (error) {
      console.error('Error voiding invoice:', error)
      alert('Failed to void invoice')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSendReminder = async () => {
    if (!invoice || !reminderForm.email) return
    
    try {
      setIsSaving(true)
      // This would call an API to send reminder email
      alert(`Reminder sent to ${reminderForm.email}`)
      setIsReminderModalOpen(false)
      setReminderForm({ message: '', email: '' })
    } catch (error) {
      console.error('Error sending reminder:', error)
      alert('Failed to send reminder')
    } finally {
      setIsSaving(false)
    }
  }

  // Section editing handlers
  const handleEditSection = (section: string) => {
    setEditingSections(prev => ({
      ...prev,
      [section]: true
    }))
  }

  const handleSaveSection = async (section: string) => {
    if (!invoice) return
    
    try {
      setIsSaving(true)
      let updatedInvoice: Invoice | null = null

      switch (section) {
        case 'invoiceDetails':
        case 'invoiceSummary':
          updatedInvoice = await updateInvoiceDetails(invoiceId, invoiceDetailsForm)
          break
          
        case 'fromAddress':
          updatedInvoice = await updateInvoiceDetails(invoiceId, {
            notes: `From Address Updated: ${fromAddressForm.company_name}, ${fromAddressForm.street_address}, ${fromAddressForm.city}, ${fromAddressForm.province} ${fromAddressForm.postal_code}`
          })
          break
          
        case 'billTo':
        case 'customer':
          updatedInvoice = await updateCustomerInfo(invoiceId, customerInfoForm)
          break
          
        case 'services':
          // Recalculate totals based on line items and tax rates
          const updatedLineItems = lineItemsForm.map(item => ({
            ...item,
            total_price: item.quantity * item.unit_price
          }))
          const newSubtotal = updatedLineItems.reduce((sum, item) => sum + item.total_price, 0)
          
          // Calculate tax amounts based on custom rates
          const gstAmount = newSubtotal * (taxRatesForm.gst_rate / 100)
          const pstAmount = newSubtotal * (taxRatesForm.pst_rate / 100)
          const newTaxAmount = gstAmount + pstAmount
          const newTotalTaxRate = taxRatesForm.gst_rate + taxRatesForm.pst_rate
          const newTotal = newSubtotal + newTaxAmount
          
          // Update line items first
          updatedInvoice = await updateLineItems(invoiceId, updatedLineItems)
          
          // Then update totals with new tax calculations
          if (updatedInvoice) {
            updatedInvoice = await updateInvoiceDetails(invoiceId, {
              subtotal: newSubtotal,
              tax_rate: newTotalTaxRate,
              tax_amount: newTaxAmount,
              gst_rate: taxRatesForm.gst_rate,
              gst_amount: gstAmount,
              pst_rate: taxRatesForm.pst_rate,
              pst_amount: pstAmount,
              total_amount: newTotal
            })
          }
          
          // Update local tax form state
          setTaxRatesForm(prev => ({
            ...prev,
            gst_amount: gstAmount,
            pst_amount: pstAmount
          }))
          break
          
        case 'terms':
          updatedInvoice = await updateInvoiceTerms(invoiceId, termsForm)
          break
          
        case 'paymentStatus':
          updatedInvoice = await updateInvoiceStatus(invoiceId, {
            status: editForm.status,
            payment_data: {
              payment_method: editForm.payment_method,
              payment_reference: editForm.payment_reference,
              paid_date: editForm.paid_date
            }
          })
          break
          
        default:
          console.warn('Unknown section:', section)
          return
      }

      if (updatedInvoice) {
        setInvoice(updatedInvoice)
        setEditingSections(prev => ({
          ...prev,
          [section]: false
        }))
        alert(`${section.charAt(0).toUpperCase() + section.slice(1)} updated successfully`)
      } else {
        alert(`Failed to update ${section}`)
      }
    } catch (error) {
      console.error(`Error updating ${section}:`, error)
      alert(`Failed to update ${section}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelEdit = (section: string) => {
    // Reset form data to original values
    if (invoice) {
      switch (section) {
        case 'invoiceDetails':
        case 'invoiceSummary':
          setInvoiceDetailsForm({
            issue_date: invoice.issue_date.split('T')[0],
            due_date: invoice.due_date.split('T')[0],
            subtotal: invoice.subtotal,
            tax_rate: invoice.tax_rate,
            tax_amount: invoice.tax_amount,
            total_amount: invoice.total_amount,
            terms: invoice.terms || '',
            notes: invoice.notes || ''
          })
          break
          
        case 'fromAddress':
          setFromAddressForm({
            company_name: (invoice as any).fromCompanyName || 'Central Fleet Transport',
            street_address: (invoice as any).fromStreetAddress || '1680 Bd Marie-Victorin',
            city: (invoice as any).fromCity || 'Longueuil',
            province: (invoice as any).fromProvince || 'QC',
            postal_code: (invoice as any).fromPostalCode || 'J4G 1A5',
            country: (invoice as any).fromCountry || 'Canada',
            phone: (invoice as any).fromPhone || '(514) 556-3597',
            email: (invoice as any).fromEmail || 'billing@centralfleet.ca',
            tax_id: (invoice as any).fromTaxId || '123456789 RT0001'
          })
          break
          
        case 'billTo':
        case 'customer':
          setCustomerInfoForm({
            first_name: invoice.customer?.first_name || '',
            last_name: invoice.customer?.last_name || '',
            email: invoice.customer?.email || '',
            company: invoice.customer?.company || '',
            phone: invoice.user?.phone || invoice.customer?.phone || 'Phone not available',
            billing_address: {
              street: invoice.user?.billingAddress?.address || 'Address not available',
              city: invoice.user?.billingAddress?.city || 'City not available',
              province: invoice.user?.billingAddress?.province || 'Province not available',
              postal_code: invoice.user?.billingAddress?.postalCode || 'Postal code not available',
              country: invoice.user?.billingAddress?.country || 'Country not available'
            }
          })
          break
      }
    }
    
    setEditingSections(prev => ({
      ...prev,
      [section]: false
    }))
  }

  if (isLoading) {
    return (
      <AdminLayout currentPage="invoices">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (error || !invoice) {
    return (
      <AdminLayout currentPage="invoices">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Admin", href: "/admin" },
              { label: "Invoices", href: "/admin/invoices" },
              { label: invoiceId, href: `/admin/invoices/${invoiceId}` },
            ]}
          />
          <Card className="card">
            <CardContent className="flex items-center justify-center py-12">
              <AlertTriangle className="h-8 w-8 text-red-600 mr-3" />
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {error || 'Invoice Not Found'}
                </h3>
                <p className="text-gray-500 mb-4">
                  {error || "The invoice you're looking for doesn't exist or has been removed."}
                </p>
                <div className="flex gap-3 justify-center">
                  <Button onClick={() => window.location.reload()} variant="outline">
                    Retry
                  </Button>
                  <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Invoices
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    )
  }

  // PDF generation functions
  const transformInvoiceForPDF = async (apiInvoice: Invoice) => {
    // Find the specific vehicle based on vehicleId
    const specificVehicle = apiInvoice.order?.vehicleId && apiInvoice.order?.quote?.vehicles
      ? apiInvoice.order.quote.vehicles.find(v => v.id === apiInvoice.order?.vehicleId)
      : apiInvoice.order?.quote?.vehicles?.[0] || apiInvoice.order?.vehicle
    
    // Extract pickup and delivery addresses with proper structure
    const pickupLocation = apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.pickupAddress || 'Address not available',
      city: apiInvoice.order.quote.pickupCity || '',
      state: apiInvoice.order.quote.pickupState || '',
      zip: (apiInvoice.order.quote as any).pickupZip || ''
    } : null
      
    const deliveryLocation = apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.deliveryAddress || 'Address not available', 
      city: apiInvoice.order.quote.deliveryCity || '',
      state: apiInvoice.order.quote.deliveryState || '',
      zip: (apiInvoice.order.quote as any).deliveryZip || ''
    } : null
    
    const gstRate = (apiInvoice as any).gst_rate || 0
    const pstRate = (apiInvoice as any).pst_rate || 0
    const qstRate = (apiInvoice as any).qst_rate || 0
    const hstRate = (apiInvoice as any).hst_rate || 0

    const gstAmountDb = (apiInvoice as any).gst_amount || 0
    const pstAmountDb = (apiInvoice as any).pst_amount || 0
    const qstAmountDb = (apiInvoice as any).qst_amount || 0
    const hstAmountDb = (apiInvoice as any).hst_amount || 0

    // Prisma may return Decimal instances; normalize everything to plain numbers.
    const toNum = (v: any): number => {
      if (v == null) return 0
      if (typeof v === 'number') return v
      if (typeof v === 'string') return parseFloat(v) || 0
      if (typeof v === 'object') {
        if (typeof (v as any).toNumber === 'function') return (v as any).toNumber()
        // Prisma Decimal often stringifies to the numeric value.
        if (typeof (v as any).toString === 'function') {
          const s = (v as any).toString()
          const n = parseFloat(s)
          if (Number.isFinite(n)) return n
        }
      }
      const n = Number(v)
      return Number.isFinite(n) ? n : 0
    }

    const gstRateNum = toNum(gstRate)
    const pstRateNum = toNum(pstRate)
    const qstRateNum = toNum(qstRate)
    const hstRateNum = toNum(hstRate)

    const gstAmountNum = toNum(gstAmountDb)
    const pstAmountNum = toNum(pstAmountDb)
    const qstAmountNum = toNum(qstAmountDb)
    const hstAmountNum = toNum(hstAmountDb)

    const computeAmount = (rate: number, amountDb: number) => {
      if (rate <= 0) return 0
      if (amountDb > 0) return amountDb
      return (apiInvoice.subtotal * rate) / 100
    }

    const resolved = {
      gstRate: gstRateNum,
      gstAmount: computeAmount(gstRateNum, gstAmountNum),
      qstRate: qstRateNum,
      qstAmount: computeAmount(qstRateNum, qstAmountNum),
      hstRate: hstRateNum,
      hstAmount: computeAmount(hstRateNum, hstAmountNum),
      pstRate: pstRateNum,
      pstAmount: computeAmount(pstRateNum, pstAmountNum),
    }

    return {
      number: apiInvoice.invoice_id,
      issueDate: new Date(apiInvoice.issue_date).toLocaleDateString('en-US', { 
        month: 'long', day: 'numeric', year: 'numeric' 
      }),
      dueDate: new Date(apiInvoice.due_date).toLocaleDateString('en-US', { 
        month: 'long', day: 'numeric', year: 'numeric' 
      }),
      subtotal: apiInvoice.subtotal,
      tax: apiInvoice.tax_amount,
      // DB stores tax rates as percentages (e.g. 13 for 13%), so do not scale by 100 here.
      taxRate: apiInvoice.tax_rate || ((apiInvoice as any).gst_rate || 0) + ((apiInvoice as any).pst_rate || 0),
      gstRate: resolved.gstRate,
      gstAmount: resolved.gstAmount,
      qstRate: resolved.qstRate,
      qstAmount: resolved.qstAmount,
      hstRate: resolved.hstRate,
      hstAmount: resolved.hstAmount,
      pstRate: resolved.pstRate,
      pstAmount: resolved.pstAmount,
      amount: apiInvoice.total_amount,
      customer: {
        name: apiInvoice.customer ? `${apiInvoice.customer.first_name} ${apiInvoice.customer.last_name}` : 
               apiInvoice.user ? `${apiInvoice.user.firstName} ${apiInvoice.user.lastName}` : 'Customer Name',
        company: apiInvoice.customer?.company || apiInvoice.user?.company || 'Individual',
        phone: apiInvoice.customer?.phone || apiInvoice.user?.phone || 'N/A',
        email: apiInvoice.customer?.email || apiInvoice.user?.email || 'N/A',
        billingAddress: {
          street: apiInvoice.customer?.billing_address?.street || 
                  apiInvoice.user?.billingAddress?.address || 'Address not provided',
          city: apiInvoice.customer?.billing_address?.city || 
                apiInvoice.user?.billingAddress?.city || 'City not provided',
          province: apiInvoice.customer?.billing_address?.province || 
                    apiInvoice.user?.billingAddress?.province || 'Province not provided',
          postalCode: apiInvoice.customer?.billing_address?.postal_code || 
                      apiInvoice.user?.billingAddress?.postalCode || 'Postal code not provided',
        },
      },
      company: {
        name: (apiInvoice as any).fromCompanyName || 'Central Fleet Transport',
        address: {
          street: (apiInvoice as any).fromStreetAddress || '1680 Bd Marie-Victorin',
          city: (apiInvoice as any).fromCity || 'Longueuil',
          province: (apiInvoice as any).fromProvince || 'QC',
          postalCode: (apiInvoice as any).fromPostalCode || 'J4G 1A5',
        },
        phone: (apiInvoice as any).fromPhone || '(514) 556-3597',
        email: (apiInvoice as any).fromEmail || 'info@centralfleet.ca',
        taxId: (apiInvoice as any).fromTaxId || '123456789 RT0001',
      },
      lineItems: specificVehicle ? [
        {
          description: `Vehicle Transport Service`,
          details: `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}${specificVehicle.type ? ` ${specificVehicle.type}` : ''}`.trim(),
          quantity: 1,
          unitPrice: apiInvoice.subtotal,
          total: apiInvoice.subtotal,
        }
      ] : apiInvoice.lineItems?.map(item => ({
        description: item.description.length > 30 ? item.description.substring(0, 30) + '...' : item.description,
        details: (item as any).details || item.description,
        quantity: item.quantity || 1,
        unitPrice: item.unit_price || item.total_price,
        total: item.total_price,
      })) || [
        {
          description: 'Vehicle Transport Service',
          details: 'Vehicle Transport Service',
          quantity: 1,
          unitPrice: apiInvoice.subtotal,
          total: apiInvoice.subtotal,
        }
      ],
      pickupLocation,
      deliveryLocation,
      vehicles: specificVehicle ? [{
        id: specificVehicle.id || 0,
        year: specificVehicle.year?.toString() || '',
        make: specificVehicle.make || '',
        model: specificVehicle.model || '',
        vin: specificVehicle.vin || '',
      }] : null,
      order: {
        id: apiInvoice.order?.orderId || 'N/A',
        status: apiInvoice.order?.status || 'N/A',
        vehicle: specificVehicle ? `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}` : 'N/A',
        route: apiInvoice.order?.quote 
          ? `${apiInvoice.order.quote.pickupCity}, ${apiInvoice.order.quote.pickupState} → ${apiInvoice.order.quote.deliveryCity}, ${apiInvoice.order.quote.deliveryState}`
          : 'N/A',
        vehicleId: apiInvoice.order?.vehicleId || 0,
      },
    }
  }



  // Find the specific vehicle based on vehicleId
  const specificVehicle = invoice?.order?.vehicleId && invoice?.order?.quote?.vehicles
    ? invoice?.order?.quote?.vehicles.find(v => v.id === invoice?.order?.vehicleId)
    : invoice?.order?.quote?.vehicles?.[0]

  const vehicleInfo = specificVehicle 
    ? `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}${specificVehicle.type ? ` ${specificVehicle.type}` : ''}`.trim()
    : 'Vehicle Info N/A'

  const vehicleVin = specificVehicle?.vin || 'VIN not available'

  const route = invoice.order?.quote 
    ? (() => {
        const pickup = invoice.order.quote
        const delivery = invoice.order.quote
        
        const pickupAddress = [
          pickup.pickupAddress,
          pickup.pickupCity,
          pickup.pickupState,
          pickup.pickupZip
        ].filter(Boolean).join(', ')
        
        const deliveryAddress = [
          delivery.deliveryAddress,
          delivery.deliveryCity,
          delivery.deliveryState,
          delivery.deliveryZip
        ].filter(Boolean).join(', ')
        
        return `${pickupAddress} → ${deliveryAddress}`
      })()
    : 'Route N/A'

  return (
    <AdminLayout currentPage="invoices">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Invoices", href: "/admin/invoices" },
            { label: invoice.invoice_id, href: `/admin/invoices/${invoice.invoice_id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{invoice.invoice_id}</h1>
                <Badge className={`${getStatusColor(invoice.status)} text-sm px-3 py-1`}>
                  {formatStatus(invoice.status)}
                </Badge>
              </div>
              <p className="text-lg text-gray-700 mb-1">Order: {invoice.order?.orderId || 'N/A'}</p>
              <p className="text-sm text-gray-500">
                Issue Date: {formatDate(invoice.issue_date)} • Due Date: {formatDate(invoice.due_date)}
                {invoice.paid_date && ` • Paid: ${formatDate(invoice.paid_date)}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Button>
              <Button onClick={handlePreviewPDF} variant="outline" disabled={isPreviewing}>
                {isPreviewing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Eye className="h-4 w-4 mr-2" />
                )}
                {isPreviewing ? 'Generating Preview...' : 'Preview PDF'}
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">

            {/* Invoice Details Section */}
            <Card>
              <CardHeader className="text-lg">
                <div className="section-header group cursor-pointer">
                  <CardTitle className="flex items-center text-lg">
                    Invoice Details
                  </CardTitle>
                  {/* <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" /> */}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Company Info */}
                  <div>
                    <div className="section-header group cursor-pointer" onClick={() => handleEditSection('fromAddress')}>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">From</h3>
                      <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="space-y-2">
                      {editingSections.fromAddress ? (
                        <div className="space-y-3">
                          <Input 
                            value={fromAddressForm.company_name}
                            onChange={(e) => setFromAddressForm(prev => ({ ...prev, company_name: e.target.value }))}
                            placeholder="Company name" 
                          />
                          <Input 
                            value={fromAddressForm.street_address}
                            onChange={(e) => setFromAddressForm(prev => ({ ...prev, street_address: e.target.value }))}
                            placeholder="Street address" 
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input 
                              value={fromAddressForm.city}
                              onChange={(e) => setFromAddressForm(prev => ({ ...prev, city: e.target.value }))}
                              placeholder="City" 
                            />
                            <Input 
                              value={fromAddressForm.province}
                              onChange={(e) => setFromAddressForm(prev => ({ ...prev, province: e.target.value }))}
                              placeholder="Province" 
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Input 
                              value={fromAddressForm.postal_code}
                              onChange={(e) => setFromAddressForm(prev => ({ ...prev, postal_code: e.target.value }))}
                              placeholder="Postal code" 
                            />
                            <Input 
                              value={fromAddressForm.country}
                              onChange={(e) => setFromAddressForm(prev => ({ ...prev, country: e.target.value }))}
                              placeholder="Country" 
                            />
                          </div>
                          <Input 
                            value={fromAddressForm.phone}
                            onChange={(e) => setFromAddressForm(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="Phone" 
                          />
                          <Input 
                            value={fromAddressForm.email}
                            onChange={(e) => setFromAddressForm(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="Email" 
                          />
                          <Input 
                            value={fromAddressForm.tax_id}
                            onChange={(e) => setFromAddressForm(prev => ({ ...prev, tax_id: e.target.value }))}
                            placeholder="Tax ID" 
                          />
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-gray-900">{fromAddressForm.company_name}</p>
                          <div className="text-sm text-gray-600">
                            <p>{fromAddressForm.street_address}</p>
                            <p>{fromAddressForm.city}, {fromAddressForm.province} {fromAddressForm.postal_code}</p>
                            <p>{fromAddressForm.country}</p>
                          </div>
                          <div className="text-sm text-gray-600 mt-3">
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-2" />
                              {fromAddressForm.phone}
                            </div>
                            <div className="flex items-center mt-1">
                              <Mail className="h-4 w-4 mr-2" />
                              {fromAddressForm.email}
                            </div>
                          </div>
                          {/* <p className="text-xs text-gray-500 mt-2">Tax ID: {fromAddressForm.tax_id}</p> */}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div>
                    <div className="section-header group cursor-pointer" onClick={() => handleEditSection('customer')}>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Bill To</h3>
                      <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="space-y-2">
                      {editingSections.customer ? (
                        <div className="space-y-3">
                          <Input 
                            value={customerInfoForm.company} 
                            onChange={(e) => setCustomerInfoForm(prev => ({ ...prev, company: e.target.value }))}
                            placeholder="Company name" 
                          />
                          <Input 
                            value={`${customerInfoForm.first_name} ${customerInfoForm.last_name}`}
                            onChange={(e) => {
                              const [first = '', ...rest] = e.target.value.split(' ')
                              const last = rest.join(' ')
                              setCustomerInfoForm(prev => ({ ...prev, first_name: first, last_name: last }))
                            }}
                            placeholder="Contact name" 
                          />
                          <Input 
                            value={customerInfoForm.email}
                            onChange={(e) => setCustomerInfoForm(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="Email" 
                          />
                          <Input 
                            value={customerInfoForm.phone}
                            onChange={(e) => setCustomerInfoForm(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="Phone" 
                          />
                          <Input 
                            value={customerInfoForm.billing_address.street}
                            onChange={(e) => setCustomerInfoForm(prev => ({ 
                              ...prev, 
                              billing_address: { ...prev.billing_address, street: e.target.value }
                            }))}
                            placeholder="Street address" 
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input 
                              value={customerInfoForm.billing_address.city}
                              onChange={(e) => setCustomerInfoForm(prev => ({ 
                                ...prev, 
                                billing_address: { ...prev.billing_address, city: e.target.value }
                              }))}
                              placeholder="City" 
                            />
                            <Input 
                              value={customerInfoForm.billing_address.province}
                              onChange={(e) => setCustomerInfoForm(prev => ({ 
                                ...prev, 
                                billing_address: { ...prev.billing_address, province: e.target.value }
                              }))}
                              placeholder="Province" 
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Input 
                              value={customerInfoForm.billing_address.postal_code}
                              onChange={(e) => setCustomerInfoForm(prev => ({ 
                                ...prev, 
                                billing_address: { ...prev.billing_address, postal_code: e.target.value }
                              }))}
                              placeholder="Postal code" 
                            />
                            <Input 
                              value={customerInfoForm.billing_address.country}
                              onChange={(e) => setCustomerInfoForm(prev => ({ 
                                ...prev, 
                                billing_address: { ...prev.billing_address, country: e.target.value }
                              }))}
                              placeholder="Country" 
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-gray-900">{invoice.customer?.company || 'N/A'}</p>
                          <p className="text-gray-700">{invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : 'N/A'}</p>
                          <div className="text-sm text-gray-600">
                            <p>{invoice.user?.billingAddress?.address || 'Address not available'}</p>
                            <p>{invoice.user?.billingAddress?.city || 'City not available'}, {invoice.user?.billingAddress?.province || 'Province not available'} {invoice.user?.billingAddress?.postalCode || 'Postal code not available'}</p>
                            <p>{invoice.user?.billingAddress?.country || 'Country not available'}</p>
                          </div>
                          <div className="text-sm text-gray-600 mt-3">
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-2" />
                              {invoice.user?.phone || invoice.customer?.phone || 'Phone not available'}
                            </div>
                            <div className="flex items-center mt-1">
                              <Mail className="h-4 w-4 mr-2" />
                              {invoice.customer?.email || 'N/A'}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {(editingSections.invoiceDetails || editingSections.customer || editingSections.fromAddress) && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={() => {
                      handleCancelEdit('invoiceDetails')
                      handleCancelEdit('customer')
                      handleCancelEdit('fromAddress')
                    }}>
                      Cancel
                    </Button>
                    <Button onClick={() => {
                      if (editingSections.invoiceDetails) handleSaveSection('invoiceDetails')
                      if (editingSections.customer) handleSaveSection('customer')
                      if (editingSections.fromAddress) handleSaveSection('fromAddress')
                    }} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Related Order */}
            <Card>
              <CardHeader className="text-lg" >
                <CardTitle className="flex items-center text-lg">
                  <FileText className="h-4 w-4 mr-2" />
                  Related Order
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Order ID</p>
                      <p 
                        className="text-lg font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                        onClick={handleViewOrder}
                      >
                        {invoice.order?.orderId || 'N/A'}
                      </p>
                    </div>
                    <Badge className={`${getStatusColor(invoice.order?.status || '')} text-sm px-3 py-1`}>
                      {invoice.order?.status ? formatStatus(invoice.order.status) : 'N/A'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Vehicle</p>
                    <p className="text-sm text-gray-900">{vehicleInfo}</p>
                    {vehicleVin && vehicleVin !== 'VIN not available' && (
                      <p className="text-xs text-gray-500 mt-1">VIN: {vehicleVin}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Route</p>
                    <div className="flex items-center text-sm text-gray-900">
                      <MapPin className="h-4 w-4 mr-1" />
                      {route}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleViewOrder}>
                    <Eye className="h-4 w-4 mr-2" />
                    View Order Details
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Services Section */}
            <Card>
              <CardHeader className="text-lg">
                <div className="section-header group cursor-pointer" onClick={() => handleEditSection('services')}>
                  <CardTitle className="flex items-center text-lg">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Services
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="text-center py-3 px-3 text-xs font-medium text-gray-500 uppercase">Qty</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(editingSections.services ? lineItemsForm : invoice.lineItems || []).length > 0 ? (
                        (editingSections.services ? lineItemsForm : invoice.lineItems || []).map((item, index) => (
                          <tr key={index} className="border-b">
                            <td className="py-3 px-3">
                              {editingSections.services ? (
                                <div className="space-y-2">
                                  <Input 
                                    value={item.description || ''} 
                                    onChange={(e) => {
                                      const updatedItems = [...lineItemsForm]
                                      updatedItems[index] = { ...updatedItems[index], description: e.target.value }
                                      setLineItemsForm(updatedItems)
                                    }}
                                    placeholder="Description" 
                                    className="text-sm" 
                                  />
                                  <Input 
                                    value={(item as any).details || ''} 
                                    onChange={(e) => {
                                      const updatedItems = [...lineItemsForm]
                                      updatedItems[index] = { ...updatedItems[index], details: e.target.value }
                                      setLineItemsForm(updatedItems)
                                    }}
                                    placeholder="Item details" 
                                    className="text-xs"
                                  />
                                </div>
                              ) : (
                                <div>
                                  <p className="text-sm font-medium text-gray-900">{item.description}</p>
                                  <p className="text-xs text-gray-500">{(item as any).details || item.description}</p>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {editingSections.services ? (
                                <Input 
                                  type="number" 
                                  value={item.quantity || 1} 
                                  onChange={(e) => {
                                    const updatedItems = [...lineItemsForm]
                                    const quantity = parseInt(e.target.value) || 1
                                    const unitPrice = item.unit_price || 0
                                    updatedItems[index] = { 
                                      ...updatedItems[index], 
                                      quantity,
                                      unit_price: unitPrice,
                                      total_price: quantity * unitPrice
                                    }
                                    setLineItemsForm(updatedItems)
                                    
                                    // Recalculate tax amounts
                                    const newSubtotal = updatedItems.reduce((sum, item) => sum + item.total_price, 0)
                                    setTaxRatesForm(prev => ({
                                      ...prev,
                                      gst_amount: newSubtotal * (prev.gst_rate / 100),
                                      pst_amount: newSubtotal * (prev.pst_rate / 100)
                                    }))
                                  }}
                                  className="w-16 text-center text-sm" 
                                />
                              ) : (
                                <span className="text-sm text-gray-900">{item.quantity}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              {editingSections.services ? (
                                <Input 
                                  type="number" 
                                  value={item.unit_price || 0} 
                                  onChange={(e) => {
                                    const updatedItems = [...lineItemsForm]
                                    const unitPrice = parseFloat(e.target.value) || 0
                                    const quantity = item.quantity || 1
                                    updatedItems[index] = { 
                                      ...updatedItems[index], 
                                      unit_price: unitPrice,
                                      quantity: quantity,
                                      total_price: quantity * unitPrice
                                    }
                                    setLineItemsForm(updatedItems)
                                    
                                    // Recalculate tax amounts
                                    const newSubtotal = updatedItems.reduce((sum, item) => sum + item.total_price, 0)
                                    setTaxRatesForm(prev => ({
                                      ...prev,
                                      gst_amount: newSubtotal * (prev.gst_rate / 100),
                                      pst_amount: newSubtotal * (prev.pst_rate / 100)
                                    }))
                                  }}
                                  className="w-24 text-right text-sm" 
                                />
                              ) : (
                                <span className="text-sm text-gray-900">{formatCurrency(item.unit_price)}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                              {editingSections.services ? (
                                <div className="flex items-center justify-end gap-2">
                                  <span>{formatCurrency(item.total_price || 0)}</span>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => {
                                      const updatedItems = lineItemsForm.filter((_, i) => i !== index)
                                      setLineItemsForm(updatedItems)
                                      
                                      // Recalculate tax amounts
                                      const newSubtotal = updatedItems.reduce((sum, item) => sum + item.total_price, 0)
                                      setTaxRatesForm(prev => ({
                                        ...prev,
                                        gst_amount: newSubtotal * (prev.gst_rate / 100),
                                        pst_amount: newSubtotal * (prev.pst_rate / 100)
                                      }))
                                    }}
                                    className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : (
                                formatCurrency(item.total_price)
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr className="border-b">
                          <td className="py-3 px-3">
                            {editingSections.services ? (
                              <div className="space-y-2">
                                <Input defaultValue="Vehicle Transport Service" placeholder="Description" className="text-sm" />
                                <Input defaultValue={vehicleInfo} placeholder="Details" className="text-xs" />
                              </div>
                            ) : (
                              <div>
                                <p className="text-sm font-medium text-gray-900">Vehicle Transport Service</p>
                                <p className="text-xs text-gray-500">{vehicleInfo}</p>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {editingSections.services ? (
                              <Input type="number" defaultValue={1} className="w-16 text-center text-sm" />
                            ) : (
                              <span className="text-sm text-gray-900">1</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {editingSections.services ? (
                              <Input type="number" defaultValue={invoice.subtotal} className="w-24 text-right text-sm" />
                            ) : (
                              <span className="text-sm text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                            {formatCurrency(invoice.subtotal)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  
                  {editingSections.services && (
                    <div className="mt-4">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => {
                          const newItem = {
                            id: 0,
                            description: 'New Service',
                            details: '',
                            quantity: 1,
                            unit_price: 0,
                            total_price: 0
                          }
                          const updatedItems = [...lineItemsForm, newItem]
                          setLineItemsForm(updatedItems)
                          
                          // Recalculate tax amounts
                          const newSubtotal = updatedItems.reduce((sum, item) => sum + item.total_price, 0)
                          setTaxRatesForm(prev => ({
                            ...prev,
                            gst_amount: newSubtotal * (prev.gst_rate / 100),
                            pst_amount: newSubtotal * (prev.pst_rate / 100)
                          }))
                        }}
                        className="bg-transparent"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Line Item
                      </Button>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div className="bg-gray-50 p-4 mt-4">
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="text-gray-900">
                        {formatCurrency(editingSections.services ? 
                          lineItemsForm.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0) : 
                          invoice.subtotal
                        )}
                      </span>
                    </div>
                    
                    {editingSections.services ? (
                      <>
                        <div className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-gray-600">GST:</span>
                            <Input
                              type="number"
                              value={taxRatesForm.gst_rate}
                              onChange={(e) => {
                                const gstRate = parseFloat(e.target.value) || 0
                                const subtotal = lineItemsForm.reduce((sum, item) => sum + item.total_price, 0)
                                const gstAmount = subtotal * (gstRate / 100)
                                setTaxRatesForm(prev => ({
                                  ...prev,
                                  gst_rate: gstRate,
                                  gst_amount: gstAmount
                                }))
                              }}
                              className="w-16 text-center text-sm"
                              step="0.1"
                              min="0"
                              max="20"
                            />
                            <span className="text-gray-600">%</span>
                          </div>
                          <span className="text-gray-900">
                            {formatCurrency(taxRatesForm.gst_amount)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-gray-600">PST:</span>
                            <Input
                              type="number"
                              value={taxRatesForm.pst_rate}
                              onChange={(e) => {
                                const pstRate = parseFloat(e.target.value) || 0
                                const subtotal = lineItemsForm.reduce((sum, item) => sum + item.total_price, 0)
                                const pstAmount = subtotal * (pstRate / 100)
                                setTaxRatesForm(prev => ({
                                  ...prev,
                                  pst_rate: pstRate,
                                  pst_amount: pstAmount
                                }))
                              }}
                              className="w-16 text-center text-sm"
                              step="0.1"
                              min="0"
                              max="20"
                            />
                            <span className="text-gray-600">%</span>
                          </div>
                          <span className="text-gray-900">
                            {formatCurrency(taxRatesForm.pst_amount)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        {taxRatesForm.gst_rate !== 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">GST ({taxRatesForm.gst_rate}%):</span>
                          <span className="text-gray-900">{formatCurrency(taxRatesForm.gst_amount)}</span>
                        </div>
                        )}
                        {taxRatesForm.pst_rate !== 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">PST ({taxRatesForm.pst_rate}%):</span>
                          <span className="text-gray-900">{formatCurrency(taxRatesForm.pst_amount)}</span>
                        </div>
                        )}
                        {taxRatesForm.qst_rate !== 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">QST ({taxRatesForm.qst_rate}%):</span>
                          <span className="text-gray-900">{formatCurrency(taxRatesForm.qst_amount)}</span>
                        </div>
                        )}
                        {taxRatesForm.hst_rate !== 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">HST ({taxRatesForm.hst_rate}%):</span>
                          <span className="text-gray-900">{formatCurrency(taxRatesForm.hst_amount)}</span>
                        </div>
                        )}
                      </>
                    )}
                    
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-gray-600">Total Tax:</span>
                      <span className="text-gray-900">
                        {formatCurrency(editingSections.services ? 
                          taxRatesForm.gst_amount + taxRatesForm.pst_amount : 
                          invoice.tax_amount
                        )}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-semibold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">
                        {formatCurrency(editingSections.services ? 
                          lineItemsForm.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0) + taxRatesForm.gst_amount + taxRatesForm.pst_amount :
                          invoice.total_amount
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {editingSections.services && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={() => handleCancelEdit('services')}>
                      Cancel
                    </Button>
                    <Button onClick={() => handleSaveSection('services')} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <ActivityTimelineCard
              formIdPrefix={`invoice-${invoiceId}-activity`}
              items={invoiceActivityTimelineItems}
              onAddNote={handleAddInvoiceTimelineNote}
              isSubmitting={isAddingInvoiceNote}
              textareaPlaceholder="Write a note about this invoice…"
              emptyMessage={
                <>
                  No activity yet. Use <span className="font-semibold text-[#001F3F]">Add note</span> above to record
                  internal notes about this invoice.
                </>
              }
            />
            
            {/* Terms and Conditions */}
            <Card>
              <CardHeader className="text-lg">
                <div className="section-header group cursor-pointer" onClick={() => handleEditSection('terms')}>
                  <CardTitle className="flex items-center text-lg">
                    <FileText className="h-4 w-4 mr-2" />
                    Terms & Conditions
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardHeader>
              <CardContent>
                {editingSections.terms ? (
                  <div className="space-y-3">
                    {termsForm.map((term, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <span className="text-gray-400 mt-2">•</span>
                        <Input 
                          value={term} 
                          onChange={(e) => {
                            const updatedTerms = [...termsForm]
                            updatedTerms[index] = e.target.value
                            setTermsForm(updatedTerms)
                          }}
                          className="flex-1 text-sm" 
                        />
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="mt-1"
                          onClick={() => {
                            const updatedTerms = termsForm.filter((_, i) => i !== index)
                            setTermsForm(updatedTerms)
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    ))}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2 bg-transparent"
                      onClick={() => setTermsForm(prev => [...prev, 'New term...'])}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Term
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-2 text-sm text-gray-600">
                    {termsForm.map((term, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-gray-400 mr-2">•</span>
                        {term}
                      </li>
                    ))}
                  </ul>
                )}

                {editingSections.terms && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={() => handleCancelEdit('terms')}>
                      Cancel
                    </Button>
                    <Button onClick={() => handleSaveSection('terms')} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader className="text-lg">
                <div className="section-header group cursor-pointer" onClick={() => handleEditSection('invoiceSummary')}>
                  <CardTitle className="flex items-center text-lg">
                    <FileText className="h-4 w-4 mr-2" />
                    Invoice Summary
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Invoice:</span>
                    <span className="text-sm font-medium">{invoice.invoice_id}</span>
                  </div>

                  {invoice.zohoInvoiceId ? (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Zoho Invoice Id:</span>
                      <span className="text-sm font-medium">{invoice.zohoInvoiceId}</span>
                    </div>
                  ) : invoice.status !== 'draft' ? (
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-sm text-gray-500">Zoho Invoice:</span>
                      <span className="text-sm text-orange-600">Not synced</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Issue Date:</span>
                    {editingSections.invoiceSummary ? (
                      <Input 
                        type="date" 
                        value={invoiceDetailsForm.issue_date} 
                        onChange={(e) => setInvoiceDetailsForm(prev => ({ ...prev, issue_date: e.target.value }))}
                        className="w-40 text-sm" 
                      />
                    ) : (
                      <span className="text-sm text-gray-900">{formatDate(invoice.issue_date)}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Due Date:</span>
                    {editingSections.invoiceSummary ? (
                      <Input 
                        type="date" 
                        value={invoiceDetailsForm.due_date} 
                        onChange={(e) => setInvoiceDetailsForm(prev => ({ ...prev, due_date: e.target.value }))}
                        className="w-40 text-sm" 
                      />
                    ) : (
                      <span className="text-sm text-gray-900">{formatDate(invoice.due_date)}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    {editingSections.invoiceSummary ? (
                      <Input 
                        type="number" 
                        value={invoiceDetailsForm.total_amount} 
                        onChange={(e) => setInvoiceDetailsForm(prev => ({ ...prev, total_amount: parseFloat(e.target.value) || 0 }))}
                        className="w-40 text-sm text-right" 
                      />
                    ) : (
                      <span className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total_amount)}</span>
                    )}
                  </div>
                </div>

                {editingSections.invoiceSummary && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={() => handleCancelEdit('invoiceSummary')}>
                      Cancel
                    </Button>
                    <Button onClick={() => handleSaveSection('invoiceSummary')} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Status */}
            <Card className={`${invoice.status === "paid" ? "border-green-200" : invoice.status === "overdue" ? "border-red-200" : "border-orange-200"}`}>
              <CardHeader className="text-lg">
                <div 
                  className="section-header group cursor-pointer" 
                  {...(invoice.status !== "draft" && {
                    onClick: () => handleEditSection('paymentStatus')
                  })}
                >
                  <CardTitle className="flex items-center text-lg">
                    {invoice.status === "paid" ? (
                      <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    ) : invoice.status === "overdue" ? (
                      <AlertTriangle className="h-4 w-4 mr-2 text-red-600" />
                    ) : (
                      <Clock className="h-4 w-4 mr-2 text-orange-600" />
                    )}
                    Payment Status
                  </CardTitle>
                  {invoice.status !== "draft" && (
                    <Edit className="h-4 w-4 section-edit-icon opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingSections.paymentStatus ? (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="paymentStatus">Status</Label>
                      <Select 
                        value={editForm.status} 
                        onValueChange={(value) => setEditForm(prev => ({ ...prev, status: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unpaid">Unpaid</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="cancelled">Voided</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="paymentMethod">Payment Method</Label>
                      <Input 
                        value={editForm.payment_method}
                        onChange={(e) => setEditForm(prev => ({ ...prev, payment_method: e.target.value }))}
                        placeholder="e.g., Credit Card, Bank Transfer"
                      />
                    </div>
                    <div>
                      <Label htmlFor="paymentReference">Reference</Label>
                      <Input 
                        value={editForm.payment_reference}
                        onChange={(e) => setEditForm(prev => ({ ...prev, payment_reference: e.target.value }))}
                        placeholder="Transaction reference"
                      />
                    </div>
                    <div>
                      <Label htmlFor="paymentDate">Payment Date</Label>
                      <Input 
                        type="date" 
                        value={editForm.paid_date}
                        onChange={(e) => setEditForm(prev => ({ ...prev, paid_date: e.target.value }))}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <Badge className={`${getStatusColor(invoice.status)} text-sm px-3 py-1 mb-3`}>
                      {formatStatus(invoice.status)}
                    </Badge>

                    {invoice.status === "paid" && invoice.payment_method && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="space-y-2">
                          <div className="flex items-center text-green-800">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">Payment Received</span>
                          </div>
                          <div className="text-sm text-green-700">
                            <p>Amount: {formatCurrency(invoice.total_amount)}</p>
                            <p>Method: {invoice.payment_method}</p>
                            {invoice.paid_date && <p>Date: {formatDate(invoice.paid_date)}</p>}
                            {invoice.payment_reference && <p>Reference: {invoice.payment_reference}</p>}
                          </div>
                        </div>
                      </div>
                    )}

                    {invoice.status === "overdue" && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="flex items-center text-red-800">
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment Overdue</span>
                        </div>
                        <p className="text-sm text-red-700 mt-1">
                          This invoice is past due. Follow up with customer for payment.
                        </p>
                      </div>
                    )}

                    {invoice.status === "processing" && invoice.payment_method && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="space-y-2">
                          <div className="flex items-center text-blue-800">
                            <Clock className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">Payment Processing</span>
                          </div>
                          <div className="text-sm text-blue-700">
                            <p>Amount: {formatCurrency(invoice.total_amount)}</p>
                            <p>Method: {invoice.payment_method}</p>
                            {invoice.payment_reference && <p>Reference: {invoice.payment_reference}</p>}
                            {invoice.paid_date && <p>Processing since: {formatDate(invoice.paid_date)}</p>}
                          </div>
                        </div>
                      </div>
                    )}

                    {invoice.status === "unpaid" && invoice.status !== "draft" && (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <div className="flex items-center text-orange-800">
                          <Clock className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment Pending</span>
                        </div>
                        <p className="text-sm text-orange-700 mt-1">
                          Payment is due by {formatDate(invoice.due_date)}.
                        </p>
                      </div>
                    )}
                  </>
                )}

                {editingSections.paymentStatus && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={() => handleCancelEdit('paymentStatus')}>
                      Cancel
                    </Button>
                    <Button onClick={() => handleSaveSection('paymentStatus')} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Enhanced Admin Actions */}
            <Card>
              <CardHeader className="text-lg" >
                <CardTitle className="flex items-center text-lg">Admin Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {/* Payment Actions */}
                {invoice.status !== 'paid' && invoice.status !== 'cancelled' && invoice.status !== 'draft' && (
                  <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
                    <DialogTrigger asChild>
                      <Button className="w-full justify-start bg-green-600 hover:bg-green-700 text-white">
                        <CreditCard className="h-4 w-4 mr-2" />
                        Process Payment
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Process Payment</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Payment Amount</Label>
                          <Input
                            type="number"
                            value={paymentForm.amount}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                            placeholder={formatCurrency(invoice.total_amount)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Payment Method</Label>
                          <Select 
                            value={paymentForm.method} 
                            onValueChange={(value) => setPaymentForm(prev => ({ ...prev, method: value }))}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="credit_card">Credit Card</SelectItem>
                              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                              <SelectItem value="check">Check</SelectItem>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="wire_transfer">Wire Transfer</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Payment Reference</Label>
                          <Input
                            value={paymentForm.reference}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, reference: e.target.value }))}
                            placeholder="Transaction ID, check number, etc."
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Payment Date</Label>
                          <Input
                            type="date"
                            value={paymentForm.date}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, date: e.target.value }))}
                            className="mt-1"
                          />
                        </div>
                        <div className="flex gap-2 pt-4">
                          <Button 
                            onClick={handleProcessPayment} 
                            disabled={!paymentForm.amount || !paymentForm.method || isSaving}
                            className="flex-1"
                          >
                            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                            Process Payment
                          </Button>
                          <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                {/* Void Invoice */}
                {invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                  <Dialog open={isVoidModalOpen} onOpenChange={setIsVoidModalOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Void Invoice
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Void Invoice</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Reason for Voiding</Label>
                          <Select 
                            value={voidForm.reason} 
                            onValueChange={(value) => setVoidForm(prev => ({ ...prev, reason: value }))}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Select reason" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="customer_request">Customer Request</SelectItem>
                              <SelectItem value="billing_error">Billing Error</SelectItem>
                              <SelectItem value="service_cancelled">Service Cancelled</SelectItem>
                              <SelectItem value="duplicate_invoice">Duplicate Invoice</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Additional Notes</Label>
                          <Textarea
                            value={voidForm.notes}
                            onChange={(e) => setVoidForm(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder="Optional additional notes..."
                            className="mt-1"
                            rows={3}
                          />
                        </div>
                        <div className="flex gap-2 pt-4">
                          <Button 
                            onClick={handleVoidInvoice} 
                            disabled={!voidForm.reason || isSaving}
                            variant="destructive"
                            className="flex-1"
                          >
                            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                            Void Invoice
                          </Button>
                          <Button variant="outline" onClick={() => setIsVoidModalOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                {/* Send Reminder */}
                {invoice.status === 'unpaid' || invoice.status === 'overdue' && (
                  <Dialog open={isReminderModalOpen} onOpenChange={setIsReminderModalOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full justify-start">
                        <Send className="h-4 w-4 mr-2" />
                        Send Payment Reminder
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Send Payment Reminder</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            value={reminderForm.email}
                            onChange={(e) => setReminderForm(prev => ({ ...prev, email: e.target.value }))}
                            placeholder={invoice.customer?.email || "customer@example.com"}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Custom Message (Optional)</Label>
                          <Textarea
                            value={reminderForm.message}
                            onChange={(e) => setReminderForm(prev => ({ ...prev, message: e.target.value }))}
                            placeholder="Add a custom message to the reminder email..."
                            className="mt-1"
                            rows={3}
                          />
                        </div>
                        <div className="flex gap-2 pt-4">
                          <Button 
                            onClick={handleSendReminder} 
                            disabled={!reminderForm.email || isSaving}
                            className="flex-1"
                          >
                            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                            Send Reminder
                          </Button>
                          <Button variant="outline" onClick={() => setIsReminderModalOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                <Separator className="my-3" />

                {/* Standard Actions */}
                {!invoice.zohoInvoiceId && invoice.status !== 'draft' && (
                  <Button
                    onClick={handleSyncZohoInvoice}
                    className="w-full justify-start bg-emerald-600 hover:bg-emerald-700 text-white"
                    disabled={isSyncingZohoInvoice}
                  >
                    {isSyncingZohoInvoice ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    {isSyncingZohoInvoice ? 'Syncing to Zoho Books...' : 'Sync Invoice to Zoho Books'}
                  </Button>
                )}

                <Button 
                  onClick={handleDownloadPDF} 
                  variant="outline" 
                  className="w-full justify-start"
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  {isDownloading ? 'Generating PDF...' : 'Download PDF'}
                </Button>

                {/* View Customer */}
                <Button onClick={handleViewCustomer} variant="outline" className="w-full justify-start">
                  <User className="h-4 w-4 mr-2" />
                  View Customer
                </Button>

                <Button onClick={handleViewOrder} variant="outline" className="w-full justify-start">
                  <Eye className="h-4 w-4 mr-2" />
                  View Related Order
                </Button>

                <Separator className="my-3" />

                <Button 
                  onClick={() => router.push(`/admin/invoices`)} 
                  variant="outline" 
                  className="w-full justify-start"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Invoice List
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}