"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Save,
  Eye,
  Edit,
  Trash2,
  Mail,
  Phone,
  User,
  Building,
  Car,
  Calendar,
  FileText,
  AlertTriangle,
  Settings,
  Package,
  Truck,
  Shield,
} from "lucide-react"

interface AdminQuote {
  id: number
  quote_id: string
  user_id: number
  status: 'requested' | 'sent' | 'accepted' | 'rejected'
  
  pickup_address: string
  pickup_city: string
  pickup_state: string
  pickup_zip: string
  pickup_contact_name?: string
  pickup_contact_phone?: string
  
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_zip: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  
  price_per_vehicle?: number
  total_price?: number
  valid_until?: string
  
  special_instructions?: string
  internal_notes?: string
  
  requested_at: string
  sent_at?: string
  responded_at?: string
  created_at: string
  updated_at: string
  
  vehicles?: any[]
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
}

export default function AdminQuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.id as string
  
  const [quote, setQuote] = useState<AdminQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  
  // Edit form state
  const [editData, setEditData] = useState({
    status: '',
    price_per_vehicle: '',
    total_price: '',
    valid_until: '',
    internal_notes: ''
  })

  useEffect(() => {
    loadQuote()
  }, [quoteId])

  const loadQuote = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`)
      const result = await response.json()
      
      if (result.success) {
        setQuote(result.quote)
        setEditData({
          status: result.quote.status,
          price_per_vehicle: result.quote.price_per_vehicle?.toString() || '',
          total_price: result.quote.total_price?.toString() || '',
          valid_until: result.quote.valid_until || '',
          internal_notes: result.quote.internal_notes || ''
        })
      }
    } catch (error) {
      console.error('Failed to load quote:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_status',
          status: newStatus,
          admin_notes: editData.internal_notes
        })
      })

      const result = await response.json()
      if (result.success) {
        setQuote(result.quote)
        setEditMode(false)
      }
    } catch (error) {
      console.error('Status update failed:', error)
    } finally {
      setSaving(false)
    }
  }

  const handlePricingUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_pricing',
          pricing: {
            price_per_vehicle: parseFloat(editData.price_per_vehicle),
            total_price: parseFloat(editData.total_price),
            valid_until: editData.valid_until
          }
        })
      })

      const result = await response.json()
      if (result.success) {
        setQuote(result.quote)
        setEditMode(false)
      }
    } catch (error) {
      console.error('Pricing update failed:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteQuote = async () => {
    if (!confirm('Are you sure you want to delete this quote? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        router.push('/admin/quotes')
      }
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
        return "bg-orange-100 text-orange-800"
      case "sent":
        return "bg-blue-100 text-blue-800"
      case "accepted":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "requested":
        return <Clock className="h-4 w-4" />
      case "sent":
        return <FileText className="h-4 w-4" />
      case "accepted":
        return <CheckCircle className="h-4 w-4" />
      case "rejected":
        return <XCircle className="h-4 w-4" />
      default:
        return <AlertTriangle className="h-4 w-4" />
    }
  }

  const formatCurrency = (amount?: number) => {
    return amount ? `$${amount.toLocaleString()}` : 'Not set'
  }

  const formatDate = (dateString?: string) => {
    return dateString ? new Date(dateString).toLocaleString() : 'Not set'
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-64 bg-gray-200 rounded"></div>
                <div className="h-48 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-6">
                <div className="h-48 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!quote) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Quote not found</h3>
          <p className="text-gray-500 mb-4">The quote you're looking for doesn't exist.</p>
          <Button onClick={() => router.push('/admin/quotes')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Quotes
          </Button>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              onClick={() => router.push('/admin/quotes')}
              className="hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quotes
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{quote.quote_id}</h1>
              <Breadcrumbs 
                items={[
                  { label: "Admin", href: "/admin" },
                  { label: "Quotes", href: "/admin/quotes" },
                  { label: quote.quote_id, href: "" }
                ]}
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Badge className={`${getStatusColor(quote.status)} flex items-center space-x-1`}>
              {getStatusIcon(quote.status)}
              <span className="capitalize">{quote.status}</span>
            </Badge>
            
            <Button
              variant={editMode ? "secondary" : "outline"}
              onClick={() => setEditMode(!editMode)}
            >
              <Edit className="h-4 w-4 mr-2" />
              {editMode ? 'Cancel Edit' : 'Edit Quote'}
            </Button>
            
            <Button
              variant="destructive"
              onClick={handleDeleteQuote}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>Customer Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Customer Name</Label>
                    <p className="text-sm text-gray-900 mt-1">
                      {quote.customer?.first_name && quote.customer?.last_name 
                        ? `${quote.customer.first_name} ${quote.customer.last_name}`
                        : 'Not available'
                      }
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Company</Label>
                    <p className="text-sm text-gray-900 mt-1">{quote.customer?.company || 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Email</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <Mail className="h-4 w-4 text-gray-400" />
                      {quote.customer?.email ? (
                        <a href={`mailto:${quote.customer.email}`} className="text-sm text-blue-600 hover:text-blue-800">
                          {quote.customer.email}
                        </a>
                      ) : (
                        <span className="text-sm text-gray-500">Not available</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Customer ID</Label>
                    <p className="text-sm text-gray-900 mt-1">#{quote.customer?.id || quote.user_id || 'Unknown'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="h-5 w-5" />
                  <span>Route Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Pickup */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Pickup Location</h4>
                    <div className="space-y-2">
                      <div>
                        <Label className="text-xs text-gray-600">Address</Label>
                        <p className="text-sm text-gray-900">{quote.pickup_address}</p>
                        <p className="text-sm text-gray-600">{quote.pickup_city}, {quote.pickup_state} {quote.pickup_zip}</p>
                      </div>
                      {quote.pickup_contact_name && (
                        <div>
                          <Label className="text-xs text-gray-600">Contact</Label>
                          <p className="text-sm text-gray-900">{quote.pickup_contact_name}</p>
                          {quote.pickup_contact_phone && (
                            <div className="flex items-center space-x-2">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <a href={`tel:${quote.pickup_contact_phone}`} className="text-sm text-blue-600">
                                {quote.pickup_contact_phone}
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Delivery */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Delivery Location</h4>
                    <div className="space-y-2">
                      <div>
                        <Label className="text-xs text-gray-600">Address</Label>
                        <p className="text-sm text-gray-900">{quote.delivery_address}</p>
                        <p className="text-sm text-gray-600">{quote.delivery_city}, {quote.delivery_state} {quote.delivery_zip}</p>
                      </div>
                      {quote.delivery_contact_name && (
                        <div>
                          <Label className="text-xs text-gray-600">Contact</Label>
                          <p className="text-sm text-gray-900">{quote.delivery_contact_name}</p>
                          {quote.delivery_contact_phone && (
                            <div className="flex items-center space-x-2">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <a href={`tel:${quote.delivery_contact_phone}`} className="text-sm text-blue-600">
                                {quote.delivery_contact_phone}
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Vehicles */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Car className="h-5 w-5" />
                  <span>Vehicles ({quote.vehicles?.length || 0})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {quote.vehicles?.map((vehicle, index) => (
                    <div key={vehicle.id} className="border rounded-lg p-4">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <Label className="text-xs text-gray-600">Vehicle</Label>
                          <p className="text-sm font-medium text-gray-900">
                            {vehicle.year} {vehicle.make} {vehicle.model}
                          </p>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-600">VIN</Label>
                          <p className="text-sm text-gray-900">{vehicle.vin || 'Not provided'}</p>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-600">Condition</Label>
                          <Badge variant="secondary" className="text-xs">
                            {vehicle.condition}
                          </Badge>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-600">Transport Type</Label>
                          <Badge variant="outline" className="text-xs">
                            {vehicle.transport_type}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Special Instructions */}
            {quote.special_instructions && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="h-5 w-5" />
                    <span>Special Instructions</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{quote.special_instructions}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="h-5 w-5" />
                  <span>Status Management</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {editMode ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="status">Update Status</Label>
                      <Select value={editData.status} onValueChange={(value) => setEditData(prev => ({...prev, status: value}))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="requested">Requested</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button 
                      onClick={() => handleStatusUpdate(editData.status)}
                      disabled={saving}
                      className="w-full"
                    >
                      {saving ? 'Updating...' : 'Update Status'}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs text-gray-600">Current Status</Label>
                      <div className="mt-1">
                        <Badge className={`${getStatusColor(quote.status)} flex items-center space-x-1 w-fit`}>
                          {getStatusIcon(quote.status)}
                          <span className="capitalize">{quote.status}</span>
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>Requested:</span>
                        <span>{formatDate(quote.requested_at)}</span>
                      </div>
                      {quote.sent_at && (
                        <div className="flex justify-between">
                          <span>Sent:</span>
                          <span>{formatDate(quote.sent_at)}</span>
                        </div>
                      )}
                      {quote.responded_at && (
                        <div className="flex justify-between">
                          <span>Responded:</span>
                          <span>{formatDate(quote.responded_at)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pricing Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5" />
                  <span>Pricing</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {editMode ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="price_per_vehicle">Price per Vehicle</Label>
                      <Input
                        id="price_per_vehicle"
                        type="number"
                        step="0.01"
                        value={editData.price_per_vehicle}
                        onChange={(e) => setEditData(prev => ({...prev, price_per_vehicle: e.target.value}))}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="total_price">Total Price</Label>
                      <Input
                        id="total_price"
                        type="number"
                        step="0.01"
                        value={editData.total_price}
                        onChange={(e) => setEditData(prev => ({...prev, total_price: e.target.value}))}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="valid_until">Valid Until</Label>
                      <Input
                        id="valid_until"
                        type="date"
                        value={editData.valid_until}
                        onChange={(e) => setEditData(prev => ({...prev, valid_until: e.target.value}))}
                      />
                    </div>
                    
                    <Button 
                      onClick={handlePricingUpdate}
                      disabled={saving}
                      className="w-full"
                    >
                      {saving ? 'Updating...' : 'Update Pricing'}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Per Vehicle:</span>
                      <span className="text-sm font-medium">{formatCurrency(quote.price_per_vehicle)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Price:</span>
                      <span className="text-sm font-medium">{formatCurrency(quote.total_price)}</span>
                    </div>
                    {quote.valid_until && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Valid Until:</span>
                        <span className="text-sm font-medium">{new Date(quote.valid_until).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admin Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5" />
                  <span>Admin Notes</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {editMode ? (
                  <Textarea
                    value={editData.internal_notes}
                    onChange={(e) => setEditData(prev => ({...prev, internal_notes: e.target.value}))}
                    placeholder="Add internal notes..."
                    rows={4}
                  />
                ) : (
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">
                    {quote.internal_notes || 'No admin notes yet.'}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}