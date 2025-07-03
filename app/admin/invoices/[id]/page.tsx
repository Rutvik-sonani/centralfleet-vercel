"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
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
} from "lucide-react"
import { getInvoiceById, updateInvoiceStatus, Invoice } from "@/lib/api/invoices"

const getStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "cancelled":
      return "bg-gray-100 text-gray-800"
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

export default function AdminInvoiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const invoiceId = params.id as string
  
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

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        const invoiceData = await getInvoiceById(invoiceId)
        if (invoiceData) {
          setInvoice(invoiceData)
          setEditForm({
            status: invoiceData.status,
            payment_method: invoiceData.payment_method || '',
            payment_reference: invoiceData.payment_reference || '',
            paid_date: invoiceData.paid_date ? invoiceData.paid_date.split('T')[0] : '',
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
    if (invoice?.order?.order_id) {
      router.push(`/admin/orders/${invoice.order.order_id}`)
    }
  }

  const handleDownloadPDF = () => {
    alert(`📄 Invoice PDF downloaded for ${invoiceId}`)
  }

  const handleEmailInvoice = () => {
    alert(`📧 Invoice emailed for ${invoiceId}`)
  }

  if (isLoading) {
    return (
      <AdminLayout currentPage="invoices">
        <div className="space-y-6">
          <Card className="card">
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mr-3" />
              <span className="text-gray-600">Loading invoice details...</span>
            </CardContent>
          </Card>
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

  const vehicleInfo = invoice.order?.quote?.vehicles?.[0] 
    ? `${invoice.order.quote.vehicles[0].year} ${invoice.order.quote.vehicles[0].make} ${invoice.order.quote.vehicles[0].model}`
    : 'Vehicle Info N/A'

  const route = invoice.order?.quote 
    ? `${invoice.order.quote.pickupCity}, ${invoice.order.quote.pickupState} → ${invoice.order.quote.deliveryCity}, ${invoice.order.quote.deliveryState}`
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
                  {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                </Badge>
              </div>
              <p className="text-lg text-gray-700 mb-1">Order: {invoice.order?.order_id || 'N/A'}</p>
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
              <Button onClick={handleDownloadPDF} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
              <Button 
                onClick={isEditing ? handleSave : handleEditToggle} 
                disabled={isSaving}
                className={isEditing ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : isEditing ? (
                  <Save className="h-4 w-4 mr-2" />
                ) : (
                  <Edit3 className="h-4 w-4 mr-2" />
                )}
                {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Edit Invoice'}
              </Button>
              {isEditing && (
                <Button onClick={handleEditToggle} variant="outline">
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Status and Payment Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="h-5 w-5 mr-2" />
                  Payment & Status Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Status</Label>
                    {isEditing ? (
                      <Select 
                        value={editForm.status} 
                        onValueChange={(value) => setEditForm(prev => ({ ...prev, status: value }))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unpaid">Unpaid</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="mt-1">
                        <Badge className={`${getStatusColor(invoice.status)}`}>
                          {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700">Payment Method</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.payment_method}
                        onChange={(e) => setEditForm(prev => ({ ...prev, payment_method: e.target.value }))}
                        placeholder="e.g., Credit Card, Bank Transfer"
                        className="mt-1"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-gray-900">{invoice.payment_method || 'Not specified'}</p>
                    )}
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700">Payment Reference</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.payment_reference}
                        onChange={(e) => setEditForm(prev => ({ ...prev, payment_reference: e.target.value }))}
                        placeholder="Transaction reference or check number"
                        className="mt-1"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-gray-900">{invoice.payment_reference || 'Not specified'}</p>
                    )}
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700">Paid Date</Label>
                    {isEditing ? (
                      <Input
                        type="date"
                        value={editForm.paid_date}
                        onChange={(e) => setEditForm(prev => ({ ...prev, paid_date: e.target.value }))}
                        className="mt-1"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-gray-900">
                        {invoice.paid_date ? formatDate(invoice.paid_date) : 'Not paid'}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Customer Details</h3>
                    <div className="space-y-2">
                      <p className="font-medium text-gray-900">
                        {invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : 'N/A'}
                      </p>
                      <p className="text-sm text-gray-600">{invoice.customer?.company || 'N/A'}</p>
                      <div className="text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2" />
                          {invoice.customer?.email || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Company Details</h3>
                    <div className="space-y-2">
                      <p className="font-medium text-gray-900">Central Fleet Transport</p>
                      <div className="text-sm text-gray-600">
                        <p>456 Transport Way</p>
                        <p>Montreal, QC H3B 2Y7</p>
                        <p>Canada</p>
                      </div>
                      <div className="text-sm text-gray-600 mt-3">
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2" />
                          (514) 556-3597
                        </div>
                        <div className="flex items-center mt-1">
                          <Mail className="h-4 w-4 mr-2" />
                          billing@centralfleet.ca
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Related Order */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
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
                        {invoice.order?.order_id || 'N/A'}
                      </p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">
                      {invoice.order?.status?.charAt(0).toUpperCase() + invoice.order?.status?.slice(1) || 'N/A'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Vehicle</p>
                    <p className="text-sm text-gray-900">{vehicleInfo}</p>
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

            {/* Line Items */}
            <Card>
              <CardHeader>
                <CardTitle>Services</CardTitle>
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
                      {invoice.lineItems && invoice.lineItems.length > 0 ? (
                        invoice.lineItems.map((item, index) => (
                          <tr key={index} className="border-b">
                            <td className="py-3 px-3">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.description}</p>
                                <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center text-sm text-gray-900">{item.quantity}</td>
                            <td className="py-3 px-3 text-right text-sm text-gray-900">
                              {formatCurrency(item.unit_price)}
                            </td>
                            <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                              {formatCurrency(item.total_price)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr className="border-b">
                          <td className="py-3 px-3">
                            <div>
                              <p className="text-sm font-medium text-gray-900">Vehicle Transport Service</p>
                              <p className="text-xs text-gray-500">{vehicleInfo}</p>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-sm text-gray-900">1</td>
                          <td className="py-3 px-3 text-right text-sm text-gray-900">
                            {formatCurrency(invoice.subtotal)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                            {formatCurrency(invoice.subtotal)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="bg-gray-50 p-4 mt-4">
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax ({invoice.tax_rate}%):</span>
                      <span className="text-gray-900">{formatCurrency(invoice.tax_amount)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-semibold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">{formatCurrency(invoice.total_amount)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Invoice Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Invoice:</span>
                    <span className="text-sm font-medium">{invoice.invoice_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Issue Date:</span>
                    <span className="text-sm text-gray-900">{formatDate(invoice.issue_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Due Date:</span>
                    <span className="text-sm text-gray-900">{formatDate(invoice.due_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    <span className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total_amount)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Status */}
            <Card className={`${invoice.status === "paid" ? "border-green-200" : "border-orange-200"}`}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  {invoice.status === "paid" ? (
                    <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  ) : (
                    <Clock className="h-5 w-5 mr-2 text-orange-600" />
                  )}
                  Payment Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge className={`${getStatusColor(invoice.status)} text-sm px-3 py-1 mb-3`}>
                  {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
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
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Admin Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button onClick={handleDownloadPDF} variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>

                <Button onClick={handleEmailInvoice} variant="outline" className="w-full justify-start">
                  <Mail className="h-4 w-4 mr-2" />
                  Email to Customer
                </Button>

                <Button 
                  onClick={() => alert('Contact customer functionality coming soon')} 
                  variant="outline" 
                  className="w-full justify-start"
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Customer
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