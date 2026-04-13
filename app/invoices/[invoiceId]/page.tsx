"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import {
  ArrowLeft,
  Download,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  MessageCircle,
  Eye,
  Loader2,
  Plus,
} from "lucide-react"
import { getInvoiceById, Invoice as ApiInvoice } from "@/lib/api/invoices"
import StripePayment from "@/components/payments/stripe-payment"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import Link from "next/link"

interface DisplayInvoice {
  id: string
  number: string
  status: "paid" | "unpaid" | "overdue" | "processing" | "cancelled" | "draft"
  statusLabel: string
  issueDate: string
  dueDate: string
  paidDate?: string
  amount: number
  subtotal: number
  tax: number
  taxRate: number
  gstRate?: number
  gstAmount?: number
  qstRate?: number
  qstAmount?: number
  hstRate?: number
  hstAmount?: number
  pstRate?: number
  pstAmount?: number
  order: {
    id: string
    status: string
    vehicle: string
    route: string
    vin: string
  }
  lineItems: Array<{
    description: string
    details: string
    quantity: number
    unitPrice: number
    total: number
  }>
  customer: {
    name: string
    email: string
    phone: string
    company: string
    billingAddress: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
  }
  company: {
    name: string
    address: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
    phone: string
    email: string
    taxId: string
  }
  payment?: {
    method: string
    reference: string
    processedDate: string
    amount: number
  }
  terms: string[]
}

// Helper function to transform API data to PDF format
const transformInvoiceForPDF = (apiInvoice: ApiInvoice, userBillingAddress?: any) => {
  const vehicleInfo = apiInvoice.order?.vehicle
    ? `${apiInvoice.order.vehicle.year} ${apiInvoice.order.vehicle.make} ${apiInvoice.order.vehicle.model}${((apiInvoice.order.vehicle as any).type || apiInvoice.order.vehicle.transportType) ? ` ${((apiInvoice.order.vehicle as any).type || apiInvoice.order.vehicle.transportType)}` : ''}`.trim()
    : 'Vehicle Info N/A'
  
  const route = apiInvoice.order?.quote 
    ? `${apiInvoice.order.quote.pickupAddress}, ${apiInvoice.order.quote.pickupCity}, ${apiInvoice.order.quote.pickupState} ${(apiInvoice.order.quote as any).pickupZip || ''} → ${apiInvoice.order.quote.deliveryAddress}, ${apiInvoice.order.quote.deliveryCity}, ${apiInvoice.order.quote.deliveryState} ${(apiInvoice.order.quote as any).deliveryZip || ''}`
    : 'Route N/A'
  
  return {
    id: apiInvoice.invoice_id,
    number: apiInvoice.invoice_id,
    issueDate: new Date(apiInvoice.issue_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    dueDate: new Date(apiInvoice.due_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    amount: apiInvoice.total_amount,
    subtotal: apiInvoice.subtotal,
    tax: apiInvoice.tax_amount,
    taxRate: apiInvoice.tax_rate || (apiInvoice.gst_rate || 0) + ((apiInvoice as any).qst_rate || 0) + ((apiInvoice as any).hst_rate || 0) + ((apiInvoice as any).pst_rate || 0),
    gstRate: apiInvoice.gst_rate,
    gstAmount: apiInvoice.gst_amount,
    qstRate: (apiInvoice as any).qst_rate,
    qstAmount: (apiInvoice as any).qst_amount,
    hstRate: (apiInvoice as any).hst_rate,
    hstAmount: (apiInvoice as any).hst_amount,
    pstRate: (apiInvoice as any).pst_rate,
    pstAmount: (apiInvoice as any).pst_amount,
    customer: {
      name: apiInvoice.customer ? `${apiInvoice.customer.first_name} ${apiInvoice.customer.last_name}` : 'N/A',
      email: apiInvoice.user?.email || apiInvoice.customer?.email || 'N/A',
      phone: apiInvoice.user?.phone || apiInvoice.customer?.phone || 'N/A',
      company: apiInvoice.customer?.company || 'N/A',
      billingAddress: userBillingAddress ? {
        street: userBillingAddress.address || 'N/A',
        city: userBillingAddress.city || 'N/A',
        province: userBillingAddress.province || 'N/A',
        postalCode: userBillingAddress.postalCode || 'N/A',
        country: userBillingAddress.country || 'Canada',
      } : {
        street: apiInvoice.customer?.billing_address?.street || 'N/A',
        city: apiInvoice.customer?.billing_address?.city || 'N/A',
        province: apiInvoice.customer?.billing_address?.province || 'N/A',
        postalCode: apiInvoice.customer?.billing_address?.postal_code || 'N/A',
        country: apiInvoice.customer?.billing_address?.country || 'Canada',
      },
    },
    company: {
      name: apiInvoice.fromCompanyName || 'Central Fleet Transport',
      address: {
        street: apiInvoice.fromStreetAddress || '1680 Bd Marie-Victorin',
        city: apiInvoice.fromCity || 'Longueuil',
        province: apiInvoice.fromProvince || 'QC',
        postalCode: apiInvoice.fromPostalCode || 'J4G 1A5',
        country: apiInvoice.fromCountry || 'Canada',
      },
      phone: apiInvoice.fromPhone || '(514) 556-3597',
      email: apiInvoice.fromEmail || 'billing@centralfleet.ca',
      taxId: apiInvoice.fromTaxId || '123456789 RT0001',
    },
    lineItems: apiInvoice.lineItems?.map(item => ({
      description: item.description,
      details: `Quantity: ${item.quantity}`,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      total: item.total_price,
    })) || [
      {
        description: 'Vehicle Transport Service',
        details: vehicleInfo,
        quantity: 1,
        unitPrice: apiInvoice.subtotal,
        total: apiInvoice.subtotal,
      }
    ],
    order: {
      id: apiInvoice.order?.orderId || 'N/A',
      status: apiInvoice.order?.status || 'N/A',
      vehicle: vehicleInfo,
      route: route,
      vehicleId: apiInvoice.order?.vehicleId,
    },
    pickupLocation: apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.pickupAddress || 'Address not available',
      city: apiInvoice.order.quote.pickupCity || '',
      state: apiInvoice.order.quote.pickupState || '',
      zip: (apiInvoice.order.quote as any).pickupZip || ''
    } : null,
    deliveryLocation: apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.deliveryAddress || 'Address not available',
      city: apiInvoice.order.quote.deliveryCity || '',
      state: apiInvoice.order.quote.deliveryState || '',
      zip: (apiInvoice.order.quote as any).deliveryZip || ''
    } : null,
    vehicles: apiInvoice.order?.vehicle ? [{
      id: apiInvoice.order.vehicle.id || 0,
      year: apiInvoice.order.vehicle.year?.toString() || '',
      make: apiInvoice.order.vehicle.make || '',
      model: apiInvoice.order.vehicle.model || '',
      vin: apiInvoice.order.vehicle.vin || '',
    }] : null,
    terms: apiInvoice.terms ? apiInvoice.terms.split('. ').filter(term => term.trim()) : [
      'Payment is due within 30 days of invoice date',
      'Late payments may incur additional fees',
      'All services are subject to our Terms of Service',
      'Insurance coverage: $100,000 per vehicle',
    ],
  }
}

// Helper function to transform API data to display format
const transformInvoiceForDisplay = (apiInvoice: ApiInvoice, userBillingAddress?: any): DisplayInvoice => {
  // Use order vehicle as the single source of truth
  const specificVehicle = apiInvoice.order?.vehicle
  
  const vehicleInfo = specificVehicle
    ? `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}${((specificVehicle as any).type || specificVehicle.transportType) ? ` ${((specificVehicle as any).type || specificVehicle.transportType)}` : ''}`.trim()
    : 'Vehicle Info N/A'
  
  const vehicleVin = specificVehicle?.vin || ''
  
  const route = apiInvoice.order?.quote 
    ? (() => {
        const pickup = apiInvoice.order.quote
        const delivery = apiInvoice.order.quote
        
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
  
  return {
    id: apiInvoice.invoice_id,
    number: apiInvoice.invoice_id,
    status: (apiInvoice.status as "paid" | "unpaid" | "overdue" | "processing" | "cancelled" | "draft") || "unpaid",
    statusLabel: apiInvoice.status.charAt(0).toUpperCase() + apiInvoice.status.slice(1),
    issueDate: new Date(apiInvoice.issue_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    dueDate: new Date(apiInvoice.due_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    paidDate: apiInvoice.paid_date ? new Date(apiInvoice.paid_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }) : undefined,
    amount: apiInvoice.total_amount,
    subtotal: apiInvoice.subtotal,
    tax: apiInvoice.tax_amount,
    taxRate: apiInvoice.tax_rate || (apiInvoice.gst_rate || 0) + ((apiInvoice as any).qst_rate || 0) + ((apiInvoice as any).hst_rate || 0) + ((apiInvoice as any).pst_rate || 0),
    gstRate: apiInvoice.gst_rate,
    gstAmount: apiInvoice.gst_amount,
    qstRate: (apiInvoice as any).qst_rate,
    qstAmount: (apiInvoice as any).qst_amount,
    hstRate: (apiInvoice as any).hst_rate,
    hstAmount: (apiInvoice as any).hst_amount,
    pstRate: (apiInvoice as any).pst_rate,
    pstAmount: (apiInvoice as any).pst_amount,
    order: {
      id: apiInvoice.order?.orderId || 'N/A',
      status: apiInvoice.order?.status || 'N/A',
      vehicle: vehicleInfo,
      route: route,
      vin: vehicleVin,
    },
    lineItems: apiInvoice.lineItems?.map(item => ({
      description: item.description,
      details: `Quantity: ${item.quantity}`,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      total: item.total_price,
    })) || [
      {
        description: 'Vehicle Transport Service',
        details: vehicleInfo,
        quantity: 1,
        unitPrice: apiInvoice.subtotal,
        total: apiInvoice.subtotal,
      }
    ],
    customer: {
      name: apiInvoice.customer ? `${apiInvoice.customer.first_name} ${apiInvoice.customer.last_name}` : 'N/A',
      email: apiInvoice.user?.email || apiInvoice.customer?.email || 'N/A',
      phone: apiInvoice.user?.phone || apiInvoice.customer?.phone || 'N/A',
      company: apiInvoice.customer?.company || 'N/A',
      billingAddress: userBillingAddress ? {
        street: userBillingAddress.address || 'N/A',
        city: userBillingAddress.city || 'N/A',
        province: userBillingAddress.province || 'N/A',
        postalCode: userBillingAddress.postalCode || 'N/A',
        country: userBillingAddress.country || 'Canada',
      } : {
        street: apiInvoice.customer?.billing_address?.street || 'N/A',
        city: apiInvoice.customer?.billing_address?.city || 'N/A',
        province: apiInvoice.customer?.billing_address?.province || 'N/A',
        postalCode: apiInvoice.customer?.billing_address?.postal_code || 'N/A',
        country: apiInvoice.customer?.billing_address?.country || 'Canada',
      },
    },
    company: {
      name: apiInvoice.fromCompanyName || 'Central Fleet Transport',
      address: {
        street: apiInvoice.fromStreetAddress || 'N/A',
        city: apiInvoice.fromCity || 'N/A',
        province: apiInvoice.fromProvince || 'N/A',
        postalCode: apiInvoice.fromPostalCode || 'N/A',
        country: apiInvoice.fromCountry || 'Canada',
      },
      phone: apiInvoice.fromPhone || 'N/A',
      email: apiInvoice.fromEmail || 'N/A',
      taxId: apiInvoice.fromTaxId || 'N/A',
    },
    payment: apiInvoice.payment_method ? {
      method: apiInvoice.payment_method,
      reference: apiInvoice.payment_reference || 'N/A',
      processedDate: apiInvoice.paid_date ? new Date(apiInvoice.paid_date).toLocaleDateString('en-US', { 
        month: 'long', day: 'numeric', year: 'numeric' 
      }) : 'N/A',
      amount: apiInvoice.total_amount,
    } : undefined,
    terms: apiInvoice.terms ? apiInvoice.terms.split('. ').filter(term => term.trim()) : [
      'Payment is due within 30 days of invoice date',
      'Late payments may incur additional fees',
      'All services are subject to our Terms of Service',
      'Insurance coverage: $100,000 per vehicle',
    ],
  }
}


const getStatusColor = (status: string) => {
  switch (status) {
    // Invoice statuses
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "draft":
      return "bg-orange-100 text-orange-800"
    // Order statuses
    case "pending":
      return "bg-gray-100 text-gray-800"
    case "confirmed":
      return "bg-blue-100 text-blue-800"
    case "in_transit":
      return "bg-yellow-100 text-yellow-800"
    case "delivered":
      return "bg-green-100 text-green-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function InvoiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const invoiceId = params?.invoiceId as string
  
  if (!invoiceId) {
    return <div>Invoice ID not found</div>
  }
  const [invoice, setInvoice] = useState<DisplayInvoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [userBillingAddress, setUserBillingAddress] = useState<any>(null)
  const [isLoadingBillingAddress, setIsLoadingBillingAddress] = useState(false)

  // Debug effect to track modal state
  useEffect(() => {
    console.log('Payment modal state changed to:', isPaymentModalOpen)
  }, [isPaymentModalOpen])

  // Fetch user's billing address
  const fetchUserBillingAddress = async () => {
    try {
      setIsLoadingBillingAddress(true)
      const response = await fetch('/api/profile/me', {
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.user && data.user.billingAddress) {
          setUserBillingAddress(data.user.billingAddress)
        } else {
          setUserBillingAddress(null)
        }
      } else {
        console.warn('Profile API returned error status:', response.status)
        setUserBillingAddress(null)
      }
    } catch (err) {
      console.error('Error fetching user billing address:', err)
      setUserBillingAddress(null)
    } finally {
      setIsLoadingBillingAddress(false)
    }
  }

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        const apiInvoice = await getInvoiceById(invoiceId)
        console.log('Raw Invoice API Response:', apiInvoice)
        if (apiInvoice) {
          const displayInvoice = transformInvoiceForDisplay(apiInvoice, userBillingAddress)
          setInvoice(displayInvoice)
        } else {
          setInvoice(null)
        }
      } catch (err) {
        console.error('Error fetching invoice:', err)
        setError('Failed to load invoice. Please try again.')
        setInvoice(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchInvoice()
    fetchUserBillingAddress()
  }, [invoiceId])

  // Refetch invoice when billing address changes to update the display
  useEffect(() => {
    if (userBillingAddress && invoice) {
      const updatedInvoice = transformInvoiceForDisplay(invoice as any, userBillingAddress)
      setInvoice(updatedInvoice)
    }
  }, [userBillingAddress])

  const handleBack = () => {
    router.push("/invoices")
  }

  const handleViewOrder = () => {
    if (invoice?.order) {
      router.push(`/orders/${invoice.order.id}`)
    }
  }

  const handleDownloadPDF = async () => {
    if (!invoice) return
    const id = invoice?.number ?? invoice?.id ?? invoiceId
    try {
      const base = typeof window !== "undefined" ? window.location.origin : ""
      const res = await fetch(`${base}/api/invoices/${encodeURIComponent(String(id))}/pdf`, { credentials: "include" })
      if (!res.ok) throw new Error("PDF failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error downloading PDF:", error)
      alert("❌ Failed to download PDF")
    }
  }

  const handlePayNow = () => {
    alert("Payment integration coming soon!")
  }

  const handlePaymentMethod = (method: string) => {
    console.log('Payment method clicked:', method)
    if (method === 'stripe') {
      console.log('Opening Stripe payment modal')
      setIsPaymentModalOpen(true)
      return
    }

    const paymentInfo = {
      'check': {
        name: 'Check Payment',
        description: 'Mail a check to our office address. Please include invoice number in memo.',
        processing: '5-7 business days'
      },
      'bank_transfer': {
        name: 'Bank Transfer (ACH)',
        description: 'Direct bank transfer. Contact us for banking details.',
        processing: '1-3 business days'
      }
    }
    
    const info = paymentInfo[method as keyof typeof paymentInfo]
    if (info) {
      alert(`Payment Method: ${info.name}\n\n${info.description}\n\nProcessing Time: ${info.processing}\n\nInvoice: ${invoice?.number}\nAmount: $${invoice?.amount.toLocaleString()}\n\n🚧 Integration coming soon!`)
    }
  }

  const handlePaymentSuccess = () => {
    setIsPaymentModalOpen(false)
    // Refresh the invoice data to show updated status
    window.location.reload()
  }

  const handlePaymentCancel = () => {
    setIsPaymentModalOpen(false)
  }

  const handleAddBillingAddress = () => {
    router.push('/profile?section=billing')
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="invoices">
        <div className="space-y-4 md:space-y-6 p-1">
          <div className="animate-pulse">
            <div className="h-6 md:h-8 bg-gray-200 rounded w-48 md:w-64 mb-3 md:mb-4"></div>
            <div className="h-24 md:h-32 bg-gray-200 rounded mb-4 md:mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              <div className="lg:col-span-2 space-y-3 md:space-y-4">
                <div className="h-32 md:h-48 bg-gray-200 rounded"></div>
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-3 md:space-y-4">
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
                <div className="h-20 md:h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }
  
  if (error) {
    return (
      <DashboardLayout currentPage="invoices">
        <div className="space-y-4 md:space-y-6 p-1">
          <Breadcrumbs
            items={[
              { label: "Invoices", href: "/invoices" },
              { label: invoiceId, href: `/invoices/${invoiceId}` },
            ]}
          />
          <Card className="card">
            <CardContent className="flex items-center justify-center py-8 md:py-12">
              <AlertTriangle className="h-6 w-6 md:h-8 md:w-8 text-red-600 mr-3" />
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Invoice</h3>
                <p className="text-sm md:text-base text-gray-500 mb-4 px-4">{error}</p>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center">
                  <Button onClick={() => window.location.reload()} variant="outline" className="text-xs md:text-sm">
                    Retry
                  </Button>
                  <Link
                href="/invoices"
                className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  if (!invoice) {
    return (
      <DashboardLayout currentPage="invoices">
        <div className="space-y-4 md:space-y-6 p-1">
          <Breadcrumbs
            items={[
              { label: "Invoices", href: "/invoices" },
              { label: invoiceId, href: `/invoices/${invoiceId}` },
            ]}
          />
          <Card className="card">
            <CardContent className="text-center py-8 md:py-12">
              <FileText className="h-8 w-8 md:h-12 md:w-12 text-gray-400 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Not Found</h1>
              <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6 px-4">The invoice you're looking for doesn't exist or has been removed.</p>
              <Link
                href="/invoices"
                className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Link>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="invoices">
      <div className="space-y-4 md:space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Invoices", href: "/invoices" },
            { label: invoice.id, href: `/invoices/${invoice.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{invoice.number}</h1>
                <Badge className={`${getStatusColor(invoice.status)} text-xs md:text-sm px-2 md:px-3 py-1 self-start`}>{invoice.statusLabel}</Badge>
              </div>
              <p className="text-sm md:text-lg text-gray-700 mb-1">Order: {invoice.order.id}</p>
              <p className="text-xs md:text-sm text-gray-500">
                Issue Date: {invoice.issueDate}
                <span className="hidden sm:inline"> • Due Date: {invoice.dueDate}</span>
                {invoice.paidDate && <span className="hidden sm:inline"> • Paid: {invoice.paidDate}</span>}
              </p>
              <div className="text-xs text-gray-500 sm:hidden mt-1 space-y-1">
                <p>Due Date: {invoice.dueDate}</p>
                {invoice.paidDate && <p>Paid: {invoice.paidDate}</p>}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <Link
                href="/invoices"
                className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Link>
              <Button onClick={handleDownloadPDF} variant="outline" className="text-xs md:text-sm">
                <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Invoice Header */}
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">Invoice Details</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                  {/* Company Info */}
                  <div>
                    <h3 className="text-xs md:text-sm font-medium text-gray-900 mb-3">From</h3>
                    <div className="space-y-2">
                      <p className="text-sm md:text-base font-medium text-gray-900">{invoice.company.name}</p>
                      <div className="text-xs md:text-sm text-gray-600">
                        <p>{invoice.company.address.street != 'N/A' ? invoice.company.address.street : '1680 Bd Marie-Victorin'}</p>
                        <p>
                          {invoice.company.address.city != 'N/A' ? invoice.company.address.city : 'Longueuil'}, {invoice.company.address.province != 'N/A' ? invoice.company.address.province : 'QC'} {" "}
                          {invoice.company.address.postalCode != 'N/A' ? invoice.company.address.postalCode : 'J4G 1A5'}
                        </p>
                        <p>{invoice.company.address.country != 'N/A' ? invoice.company.address.country : 'Canada'}</p>
                      </div>
                      <div className="text-xs md:text-sm text-gray-600 mt-3">
                        <div className="flex items-center">
                          <Phone className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                          {invoice.company.phone != 'N/A' ? invoice.company.phone : '(514) 556-3597'}
                        </div>
                        <div className="flex items-center mt-1">
                          <Mail className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                          {invoice.company.email != 'N/A' ? invoice.company.email : 'info@centralfleet.ca'}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Tax ID: {invoice.company.taxId != 'N/A' ? invoice.company.taxId : '123456789 RT0001'}</p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div>
                    <h3 className="text-xs md:text-sm font-medium text-gray-900 mb-3">Bill To</h3>
                    <div className="space-y-2">
                      <p className="text-sm md:text-base font-medium text-gray-900">{invoice.customer.company}</p>
                      <p className="text-xs md:text-sm text-gray-700">{invoice.customer.name}</p>
                      
                      {/* Billing Address Section */}
                      {isLoadingBillingAddress ? (
                        <div className="text-xs md:text-sm text-gray-500">
                          <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin inline mr-2" />
                          Loading billing address...
                        </div>
                      ) : userBillingAddress ? (
                        <div className="space-y-2">
                          <div className="text-xs md:text-sm text-gray-600">
                            <p>{userBillingAddress.address}</p>
                            <p>
                              {userBillingAddress.city}, {userBillingAddress.province}{" "}
                              {userBillingAddress.postalCode}
                            </p>
                            <p>{userBillingAddress.country}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="text-xs md:text-sm text-gray-500">
                            <p>No billing address found</p>
                            <p className="text-xs">Please add a billing address to your profile</p>
                          </div>
                          <Button 
                            onClick={handleAddBillingAddress}
                            size="sm" 
                            variant="outline"
                            className="h-7 px-2 text-xs"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Billing Address
                          </Button>
                        </div>
                      )}
                      
                      {/* Contact Information - Using phone/email from invoice data */}
                      <div className="text-xs md:text-sm text-gray-600 mt-3">
                        <div className="flex items-center">
                          <Phone className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                          {invoice.customer.phone !== 'N/A' ? invoice.customer.phone : 'Phone not available'}
                        </div>
                        <div className="flex items-center mt-1">
                          <Mail className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                          {invoice.customer.email !== 'N/A' ? invoice.customer.email : 'Email not available'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Related Order */}
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="flex items-center text-lg">
                  <FileText className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Related Order
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs md:text-sm font-medium text-gray-500">Order ID</p>
                      <p
                        className="text-sm md:text-lg font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                        onClick={handleViewOrder}
                      >
                        {invoice.order.id}
                      </p>
                    </div>
                    <Badge className={`${getStatusColor(invoice.order.status)} text-xs md:text-sm px-2 md:px-3 py-1`}>
                      {invoice.order.status.charAt(0).toUpperCase() + invoice.order.status.slice(1).replace('_', ' ')}
                    </Badge>
                  </div>
                   <div>
                     <p className="text-xs md:text-sm font-medium text-gray-500">Vehicle</p>
                     <p className="text-xs md:text-sm text-gray-900">{invoice.order.vehicle}</p>
                     {invoice.order.vin && (
                       <p className="text-xs text-gray-500 mt-1">VIN: {invoice.order.vin}</p>
                     )}
                   </div>
                   <div>
                     <p className="text-xs md:text-sm font-medium text-gray-500">Route</p>
                     <div className="flex items-center text-xs md:text-sm text-gray-900">
                       <MapPin className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                       {invoice.order.route}
                     </div>
                   </div>
                  <Button variant="outline" size="sm" onClick={handleViewOrder} className="text-xs md:text-sm">
                    <Eye className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    View Order Details
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Line Items */}
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">Services</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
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
                      {invoice.lineItems.map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="py-3 px-3">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{item.description}</p>
                              <p className="text-xs text-gray-500">{item.details}</p>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-sm text-gray-900">{typeof item.quantity === 'number' ? item.quantity : parseInt(item.quantity) || 1}</td>
                          <td className="py-3 px-3 text-right text-sm text-gray-900">
                            ${item.unitPrice.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                            ${item.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="bg-gray-50 p-4 mt-4">
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="text-gray-900">${invoice.subtotal.toLocaleString()}</span>
                    </div>
                    {(() => {
                      const elements = [];
                      // Some invoices store the tax amount under `gst_amount` even when HST is applied,
                      // so infer the active tax type from the effective rate.
                      const subtotalNum = Number(invoice.subtotal) || 0;
                      const taxAmountNum = Number(invoice.tax) || 0;
                      const inferredTaxRate =
                        subtotalNum > 0 ? (taxAmountNum / subtotalNum) * 100 : 0;
                      const shouldShowHst =
                        Number(invoice.hstRate) > 0 || (inferredTaxRate >= 14.5 && inferredTaxRate <= 15.5);
                      const hstRateToDisplay =
                        Number(invoice.hstRate) > 0 ? Number(invoice.hstRate) : shouldShowHst ? 15 : inferredTaxRate;

                      if (
                        !shouldShowHst &&
                        invoice.gstRate &&
                        invoice.gstAmount &&
                        invoice.gstRate > 0 &&
                        Number(invoice.gstAmount) > 0
                      ) {
                        elements.push(
                          <div key="gst" className="flex justify-between text-sm">
                            <span className="text-gray-600">GST ({invoice.gstRate}%):</span>
                            <span className="text-gray-900">${Number(invoice.gstAmount).toLocaleString()}</span>
                          </div>
                        );
                      }
                      if (
                        !shouldShowHst &&
                        invoice.qstRate &&
                        invoice.qstAmount &&
                        invoice.qstRate > 0 &&
                        Number(invoice.qstAmount) > 0
                      ) {
                        elements.push(
                          <div key="qst" className="flex justify-between text-sm">
                            <span className="text-gray-600">QST ({invoice.qstRate}%):</span>
                            <span className="text-gray-900">${Number(invoice.qstAmount).toLocaleString()}</span>
                          </div>
                        );
                      }
                      if (shouldShowHst && taxAmountNum > 0) {
                        elements.push(
                          <div key="hst" className="flex justify-between text-sm">
                            <span className="text-gray-600">HST ({hstRateToDisplay.toFixed(2)}%):</span>
                            <span className="text-gray-900">${taxAmountNum.toLocaleString()}</span>
                          </div>
                        );
                      }
                      if (
                        !shouldShowHst &&
                        invoice.pstRate &&
                        invoice.pstAmount &&
                        invoice.pstRate > 0 &&
                        Number(invoice.pstAmount) > 0
                      ) {
                        elements.push(
                          <div key="pst" className="flex justify-between text-sm">
                            <span className="text-gray-600">PST ({invoice.pstRate}%):</span>
                            <span className="text-gray-900">${Number(invoice.pstAmount).toLocaleString()}</span>
                          </div>
                        );
                      }
                      // Fallback: if we couldn't render GST/QST/HST/PST breakdown rows, show the combined Tax row.
                      if (elements.length === 0 && invoice.tax > 0) {
                        elements.push(
                          <div key="tax" className="flex justify-between text-sm">
                            <span className="text-gray-600">Tax ({invoice.taxRate}%):</span>
                            <span className="text-gray-900">${Number(invoice.tax).toLocaleString()}</span>
                          </div>
                        );
                      }
                      return elements.length > 0 ? elements : null;
                    })()}
                    <Separator />
                    <div className="flex justify-between text-lg font-semibold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">${invoice.amount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Terms and Conditions */}
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">Terms & Conditions</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <ul className="space-y-2 text-xs md:text-sm text-gray-600">
                  {invoice.terms.map((term, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-gray-400 mr-2">•</span>
                      {term}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-4 md:space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="flex items-center text-lg">
                  <FileText className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Invoice Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="space-y-2 md:space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Invoice:</span>
                    <span className="text-xs md:text-sm font-medium">{invoice.number}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Issue Date:</span>
                    <span className="text-xs md:text-sm text-gray-900">{invoice.issueDate}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Due Date:</span>
                    <span className="text-xs md:text-sm text-gray-900">{invoice.dueDate}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Amount:</span>
                    <span className="text-lg md:text-xl font-bold text-gray-900">${invoice.amount.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Status */}
            <Card className={`${invoice.status === "paid" ? "border-green-200" : "border-orange-200"}`}>
              <CardHeader className="p-4">
                <CardTitle className="flex items-center text-lg">
                  {invoice.status === "paid" ? (
                    <CheckCircle className="h-4 w-4 md:h-5 md:w-5 mr-2 text-green-600" />
                  ) : (
                    <Clock className="h-4 w-4 md:h-5 md:w-5 mr-2 text-orange-600" />
                  )}
                  Payment Status
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Badge className={`${getStatusColor(invoice.status)} text-xs md:text-sm px-2 md:px-3 py-1`}>
                  {invoice.statusLabel}
                </Badge>

                {invoice.status === "paid" && invoice.payment && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="space-y-2">
                      <div className="flex items-center text-green-800">
                        <CheckCircle className="h-4 w-4 mr-2" />
                        <span className="text-sm font-medium">Payment Received</span>
                      </div>
                      <div className="text-sm text-green-700">
                        <p>Amount: ${invoice.payment.amount.toLocaleString()}</p>
                        <p>Method: {invoice.payment.method}</p>
                        <p>Date: {invoice.payment.processedDate}</p>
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
                      This invoice is past due. Please make payment to avoid additional fees.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Draft Invoice Notice */}
            {invoice.status === "draft" && (
              <Card className="border-orange-200">
                <CardHeader className="p-4">
                  <CardTitle className="flex items-center text-lg text-orange-800">
                    <Clock className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                    Draft Invoice
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertTriangle className="h-5 w-5 text-orange-600 mr-3 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-medium text-orange-800 mb-1">This is a draft invoice</h4>
                        <p className="text-sm text-orange-700">
                          This invoice is still being prepared and is not yet ready for payment. 
                          You will be notified when the final invoice is available.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Draft Invoice Actions */}
            {invoice.status === "draft" && (
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-lg">Draft Invoice Actions</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-2">
                  <Button onClick={handleDownloadPDF} variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                    <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Download Draft PDF
                  </Button>
                  
                  <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                    <MessageCircle className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Contact Support
                  </Button>

                  <Button onClick={handleViewOrder} variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                    <Eye className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    View Related Order
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            {invoice.status !== "cancelled" && invoice.status !== "draft" && (
              
            <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-2">
              <Button onClick={handleDownloadPDF} variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 hover:border-blue-200 text-xs md:text-sm">
                <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Download PDF
              </Button>

              {invoice.status !== "paid" && (
                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-xs md:text-sm font-medium text-gray-700 mb-1">Payment Methods</p>
                    <p className="text-lg md:text-xl font-bold text-green-600">${invoice.amount.toLocaleString()}</p>
                  </div>
                  
                  <Button 
                    onClick={() => {
                      console.log('Stripe button clicked!')
                      handlePaymentMethod('stripe')
                    }} 
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white justify-between text-xs md:text-sm"
                  >
                    <div className="flex items-center">
                      <CreditCard className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      <span>Pay with Stripe</span>
                    </div>
                    <span className="text-xs">Instant</span>
                  </Button>
                  
                  <Button 
                    onClick={() => handlePaymentMethod('check')} 
                    variant="outline" 
                    className="w-full justify-between hover:bg-gray-50 text-xs md:text-sm"
                  >
                    <div className="flex items-center">
                      <FileText className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      <span>Pay by Check</span>
                    </div>
                    <span className="text-xs text-gray-500">5-7 days</span>
                  </Button>
                  
                  <Button 
                    onClick={() => handlePaymentMethod('bank_transfer')} 
                    variant="outline" 
                    className="w-full justify-between hover:bg-gray-50 text-xs md:text-sm"
                  >
                    <div className="flex items-center">
                      <CreditCard className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      <span>Bank Transfer</span>
                    </div>
                    <span className="text-xs text-gray-500">1-3 days</span>
                  </Button>
                </div>
              )}

              <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                <Mail className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Email Invoice
              </Button>

              <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                <MessageCircle className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Contact Support
              </Button>

              <Button onClick={handleViewOrder} variant="outline" className="w-full justify-start bg-transparent hover:bg-gray-50 text-xs md:text-sm">
                <Eye className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                View Related Order
              </Button>
            </CardContent>
          </Card>
            )}
          </div>
        </div>

        {/* Stripe Payment Modal */}
        <Dialog open={isPaymentModalOpen} onOpenChange={(open) => {
          console.log('Dialog open state changed to:', open)
          setIsPaymentModalOpen(open)
        }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Pay Invoice {invoice?.number}</DialogTitle>
              <DialogDescription>
                Complete your payment securely using Stripe. Your payment information is encrypted and secure.
              </DialogDescription>
            </DialogHeader>
            {invoice && (
              <StripePayment
                invoiceId={invoice.number}
                amount={invoice.amount}
                currency="CAD"
                onSuccess={handlePaymentSuccess}
                onCancel={handlePaymentCancel}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
