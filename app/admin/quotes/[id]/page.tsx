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
import { useToast } from "@/hooks/use-toast"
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
  const { toast } = useToast()
  
  const [quote, setQuote] = useState<AdminQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editSections, setEditSections] = useState<{[key: string]: boolean}>({
    status: false,
    pricing: false,
    route: false,
    instructions: false,
    notes: false,
    vehicles: false
  })
  
  // Edit form state
  const [editData, setEditData] = useState({
    status: '',
    price_per_vehicle: '',
    total_price: '',
    valid_until: '',
    internal_notes: '',
    pickup_address: '',
    pickup_city: '',
    pickup_state: '',
    pickup_zip: '',
    pickup_contact_name: '',
    pickup_contact_phone: '',
    delivery_address: '',
    delivery_city: '',
    delivery_state: '',
    delivery_zip: '',
    delivery_contact_name: '',
    delivery_contact_phone: '',
    special_instructions: ''
  })

  // Vehicle edit state
  const [editVehicles, setEditVehicles] = useState<any[]>([])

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
          internal_notes: result.quote.internal_notes || '',
          pickup_address: result.quote.pickup_address || '',
          pickup_city: result.quote.pickup_city || '',
          pickup_state: result.quote.pickup_state || '',
          pickup_zip: result.quote.pickup_zip || '',
          pickup_contact_name: result.quote.pickup_contact_name || '',
          pickup_contact_phone: result.quote.pickup_contact_phone || '',
          delivery_address: result.quote.delivery_address || '',
          delivery_city: result.quote.delivery_city || '',
          delivery_state: result.quote.delivery_state || '',
          delivery_zip: result.quote.delivery_zip || '',
          delivery_contact_name: result.quote.delivery_contact_name || '',
          delivery_contact_phone: result.quote.delivery_contact_phone || '',
          special_instructions: result.quote.special_instructions || ''
        })
        
        // Initialize edit vehicles
        setEditVehicles(result.quote.vehicles || [])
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

  const handleRouteUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_route',
          route: {
            pickup_address: editData.pickup_address,
            pickup_city: editData.pickup_city,
            pickup_state: editData.pickup_state,
            pickup_zip: editData.pickup_zip,
            pickup_contact_name: editData.pickup_contact_name,
            pickup_contact_phone: editData.pickup_contact_phone,
            delivery_address: editData.delivery_address,
            delivery_city: editData.delivery_city,
            delivery_state: editData.delivery_state,
            delivery_zip: editData.delivery_zip,
            delivery_contact_name: editData.delivery_contact_name,
            delivery_contact_phone: editData.delivery_contact_phone
          }
        })
      })

      const result = await response.json()
      if (result.success) {
        setQuote(result.quote)
        toast({
          title: "Success",
          description: "Route information updated successfully!",
        })
      }
    } catch (error) {
      console.error('Route update failed:', error)
      toast({
        title: "Error",
        description: "Failed to update route information",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleInstructionsUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_instructions',
          special_instructions: editData.special_instructions
        })
      })

      const result = await response.json()
      if (result.success) {
        setQuote(result.quote)
        toast({
          title: "Success",
          description: "Special instructions updated successfully!",
        })
      }
    } catch (error) {
      console.error('Instructions update failed:', error)
      toast({
        title: "Error",
        description: "Failed to update special instructions",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const toggleSectionEdit = (section: string) => {
    setEditSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const cancelSectionEdit = (section: string) => {
    setEditSections(prev => ({
      ...prev,
      [section]: false
    }))
    // Reset form data to original values
    if (quote) {
      setEditData({
        status: quote.status,
        price_per_vehicle: quote.price_per_vehicle?.toString() || '',
        total_price: quote.total_price?.toString() || '',
        valid_until: quote.valid_until ? quote.valid_until.split('T')[0] : '',
        internal_notes: quote.internal_notes || '',
        pickup_address: quote.pickup_address || '',
        pickup_city: quote.pickup_city || '',
        pickup_state: quote.pickup_state || '',
        pickup_zip: quote.pickup_zip || '',
        pickup_contact_name: quote.pickup_contact_name || '',
        pickup_contact_phone: quote.pickup_contact_phone || '',
        delivery_address: quote.delivery_address || '',
        delivery_city: quote.delivery_city || '',
        delivery_state: quote.delivery_state || '',
        delivery_zip: quote.delivery_zip || '',
        delivery_contact_name: quote.delivery_contact_name || '',
        delivery_contact_phone: quote.delivery_contact_phone || '',
        special_instructions: quote.special_instructions || ''
      })
      
      // Reset vehicles to original values
      if (section === 'vehicles') {
        setEditVehicles(quote.vehicles || [])
      }
    }
  }

  // Vehicle management functions
  const addVehicle = () => {
    const newVehicle = {
      id: Date.now(), // Temporary ID for new vehicles
      year: new Date().getFullYear(),
      make: '',
      model: '',
      vin: '',
      condition: 'running',
      transport_type: 'open'
    }
    setEditVehicles(prev => [...prev, newVehicle])
  }

  const removeVehicle = (index: number) => {
    if (editVehicles.length <= 1) {
      toast({
        title: "Warning",
        description: "At least one vehicle must remain in the quote.",
        variant: "destructive",
      })
      return
    }
    setEditVehicles(prev => prev.filter((_, i) => i !== index))
  }

  const updateVehicle = (index: number, field: string, value: any) => {
    setEditVehicles(prev => prev.map((vehicle, i) => 
      i === index ? { ...vehicle, [field]: value } : vehicle
    ))
  }

  const handleVehiclesUpdate = async () => {
    try {
      setSaving(true)
      console.log('Updating vehicles for quote:', quoteId)
      console.log('Vehicle data being sent:', editVehicles)
      
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_vehicles',
          vehicles: editVehicles
        })
      })

      console.log('API response status:', response.status)
      const result = await response.json()
      console.log('API response result:', result)
      
      if (result.success) {
        setQuote(result.quote)
        setEditVehicles(result.quote.vehicles || [])
        setEditSections(prev => ({ ...prev, vehicles: false }))
        console.log('Vehicles updated successfully')
        toast({
          title: "Success",
          description: "Vehicles updated successfully!",
        })
      } else {
        console.error('API returned error:', result.error)
        toast({
          title: "Error",
          description: 'Failed to update vehicles: ' + (result.error || 'Unknown error'),
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Vehicles update failed:', error)
      toast({
        title: "Error",
        description: 'Failed to update vehicles: ' + error.message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSectionUpdate = async (section: string, updateFunction: () => Promise<void>) => {
    try {
      setSaving(true)
      await updateFunction()
      setEditSections(prev => ({
        ...prev,
        [section]: false
      }))
    } catch (error) {
      console.error(`${section} update failed:`, error)
    } finally {
      setSaving(false)
    }
  }

  const handleFullUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'full_update',
          quote: {
            status: editData.status,
            price_per_vehicle: parseFloat(editData.price_per_vehicle) || null,
            total_price: parseFloat(editData.total_price) || null,
            valid_until: editData.valid_until || null,
            internal_notes: editData.internal_notes,
            pickup_address: editData.pickup_address,
            pickup_city: editData.pickup_city,
            pickup_state: editData.pickup_state,
            pickup_zip: editData.pickup_zip,
            pickup_contact_name: editData.pickup_contact_name,
            pickup_contact_phone: editData.pickup_contact_phone,
            delivery_address: editData.delivery_address,
            delivery_city: editData.delivery_city,
            delivery_state: editData.delivery_state,
            delivery_zip: editData.delivery_zip,
            delivery_contact_name: editData.delivery_contact_name,
            delivery_contact_phone: editData.delivery_contact_phone,
            special_instructions: editData.special_instructions
          }
        })
      })

      const result = await response.json()
      if (result.success) {
        setQuote(result.quote)
        setEditMode(false)
        toast({
          title: "Success",
          description: "Quote updated successfully!",
        })
      }
    } catch (error) {
      console.error('Full update failed:', error)
      toast({
        title: "Error",
        description: "Failed to update quote",
        variant: "destructive",
      })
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
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => router.push('/admin/quotes')}
                className="hover:bg-gray-100 -ml-2"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Button>
              <div className="h-8 w-px bg-gray-300"></div>
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-3xl font-bold text-gray-900">{quote.quote_id}</h1>
                  <Badge className={`${getStatusColor(quote.status)} flex items-center space-x-1 px-3 py-1`}>
                    {getStatusIcon(quote.status)}
                    <span className="capitalize font-medium">{quote.status}</span>
                  </Badge>
                </div>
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
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <Clock className="h-4 w-4" />
                <span>Last updated {formatDate(quote.updated_at)}</span>
              </div>
              
              <div className="h-8 w-px bg-gray-300"></div>
              
              {quote.status === 'accepted' && (
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => {
                    if (confirm('Convert this quote to an order?')) {
                      router.push(`/admin/orders/create?quote_id=${quote.id}`)
                    }
                  }}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Convert to Order
                </Button>
              )}
              
              <Button
                variant="destructive"
                onClick={handleDeleteQuote}
                className="hover:bg-red-600"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Quote
              </Button>
            </div>
          </div>
          
          {/* Quick Actions Bar */}
          <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center space-x-4">
              <div className="text-sm">
                <span className="text-gray-500">Customer:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {quote.customer?.first_name} {quote.customer?.last_name}
                </span>
                <span className="ml-2 text-gray-500">({quote.customer?.company})</span>
              </div>
              <div className="h-4 w-px bg-gray-300"></div>
              <div className="text-sm">
                <span className="text-gray-500">Route:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {quote.pickup_city}, {quote.pickup_state} → {quote.delivery_city}, {quote.delivery_state}
                </span>
              </div>
              <div className="h-4 w-px bg-gray-300"></div>
              <div className="text-sm">
                <span className="text-gray-500">Value:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {formatCurrency(quote.total_price)}
                </span>
              </div>
            </div>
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
                    <Label className="text-sm font-medium text-gray-600">Phone</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-900">Available in contact details</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    <span>Route Information</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.route ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('route')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSectionUpdate('route', handleRouteUpdate)}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Changes'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('route')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Route
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Pickup Information */}
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <div className="flex items-center space-x-2 mb-4">
                      <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                        <Package className="h-4 w-4 text-green-600" />
                      </div>
                      <h3 className="text-lg font-semibold text-green-900">Pickup Location</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-green-700">Address</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_address}
                            onChange={(e) => setEditData({...editData, pickup_address: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup address"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_address || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">City</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_city}
                            onChange={(e) => setEditData({...editData, pickup_city: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup city"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_city || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">State</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_state}
                            onChange={(e) => setEditData({...editData, pickup_state: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup state"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_state || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">ZIP Code</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_zip}
                            onChange={(e) => setEditData({...editData, pickup_zip: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup ZIP"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_zip || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">Contact Name</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_contact_name}
                            onChange={(e) => setEditData({...editData, pickup_contact_name: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup contact name"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_contact_name || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">Contact Phone</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.pickup_contact_phone}
                            onChange={(e) => setEditData({...editData, pickup_contact_phone: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter pickup contact phone"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{quote.pickup_contact_phone || 'Not specified'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Delivery Information */}
                  <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                    <div className="flex items-center space-x-2 mb-4">
                      <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                        <Truck className="h-4 w-4 text-red-600" />
                      </div>
                      <h3 className="text-lg font-semibold text-red-900">Delivery Location</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-red-700">Address</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_address}
                            onChange={(e) => setEditData({...editData, delivery_address: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery address"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_address || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-red-700">City</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_city}
                            onChange={(e) => setEditData({...editData, delivery_city: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery city"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_city || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-red-700">State</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_state}
                            onChange={(e) => setEditData({...editData, delivery_state: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery state"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_state || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-red-700">ZIP Code</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_zip}
                            onChange={(e) => setEditData({...editData, delivery_zip: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery ZIP"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_zip || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-red-700">Contact Name</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_contact_name}
                            onChange={(e) => setEditData({...editData, delivery_contact_name: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery contact name"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_contact_name || 'Not specified'}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-red-700">Contact Phone</Label>
                        {editSections.route ? (
                          <Input
                            value={editData.delivery_contact_phone}
                            onChange={(e) => setEditData({...editData, delivery_contact_phone: e.target.value})}
                            className="mt-1 border-red-300 focus:border-red-500"
                            placeholder="Enter delivery contact phone"
                          />
                        ) : (
                          <p className="text-sm text-red-900 mt-1">{quote.delivery_contact_phone || 'Not specified'}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Vehicles Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Car className="h-5 w-5 text-blue-600" />
                    <span>Vehicles ({editSections.vehicles ? editVehicles.length : (quote.vehicles?.length || 0)})</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.vehicles ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('vehicles')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleVehiclesUpdate}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Vehicles'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('vehicles')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Vehicles
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {editSections.vehicles ? (
                    <>
                      {editVehicles.map((vehicle, index) => (
                        <div key={vehicle.id || index} className="bg-blue-50 rounded-lg p-4 border border-blue-200 relative">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-lg font-semibold text-blue-900">Vehicle {index + 1}</h4>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => removeVehicle(index)}
                              disabled={editVehicles.length <= 1}
                              className="h-8 w-8 p-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Year</Label>
                              <Input
                                type="number"
                                value={vehicle.year}
                                onChange={(e) => updateVehicle(index, 'year', parseInt(e.target.value))}
                                className="mt-1 border-blue-300 focus:border-blue-500"
                                placeholder="Enter year"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Make</Label>
                              <Input
                                value={vehicle.make}
                                onChange={(e) => updateVehicle(index, 'make', e.target.value)}
                                className="mt-1 border-blue-300 focus:border-blue-500"
                                placeholder="Enter make"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Model</Label>
                              <Input
                                value={vehicle.model}
                                onChange={(e) => updateVehicle(index, 'model', e.target.value)}
                                className="mt-1 border-blue-300 focus:border-blue-500"
                                placeholder="Enter model"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">VIN</Label>
                              <Input
                                value={vehicle.vin || ''}
                                onChange={(e) => updateVehicle(index, 'vin', e.target.value)}
                                className="mt-1 border-blue-300 focus:border-blue-500 font-mono"
                                placeholder="Enter VIN"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Condition</Label>
                              <Select value={vehicle.condition || 'running'} onValueChange={(value) => updateVehicle(index, 'condition', value)}>
                                <SelectTrigger className="mt-1 border-blue-300 focus:border-blue-500">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="running">Running</SelectItem>
                                  <SelectItem value="non-running">Non-Running</SelectItem>
                                  <SelectItem value="inoperable">Inoperable</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Transport Type</Label>
                              <Select value={vehicle.transport_type || 'open'} onValueChange={(value) => updateVehicle(index, 'transport_type', value)}>
                                <SelectTrigger className="mt-1 border-blue-300 focus:border-blue-500">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="open">Open Transport</SelectItem>
                                  <SelectItem value="enclosed">Enclosed Transport</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-center">
                        <Button
                          onClick={addVehicle}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Car className="h-4 w-4 mr-2" />
                          Add Another Vehicle
                        </Button>
                      </div>
                    </>
                  ) : (
                    quote.vehicles && quote.vehicles.length > 0 ? (
                      quote.vehicles.map((vehicle, index) => (
                        <div key={vehicle.id || index} className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Vehicle</Label>
                              <p className="text-sm font-semibold text-blue-900 mt-1">
                                {vehicle.year} {vehicle.make} {vehicle.model}
                              </p>
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">VIN</Label>
                              <p className="text-sm text-blue-900 mt-1 font-mono">
                                {vehicle.vin || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Condition</Label>
                              <div className="mt-1">
                                <Badge variant="secondary" className="text-xs capitalize">
                                  {vehicle.condition || 'Unknown'}
                                </Badge>
                              </div>
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-700">Transport Type</Label>
                              <div className="mt-1">
                                <Badge variant="outline" className="text-xs capitalize">
                                  {vehicle.transport_type || 'Standard'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                        <Car className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-sm text-gray-500">No vehicles added to this quote</p>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Special Instructions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="h-5 w-5 text-purple-600" />
                    <span>Special Instructions</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.instructions ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('instructions')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSectionUpdate('instructions', handleInstructionsUpdate)}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Changes'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('instructions')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Instructions
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                  <Label className="text-sm font-medium text-purple-700">Customer Instructions</Label>
                  {editSections.instructions ? (
                    <Textarea
                      value={editData.special_instructions}
                      onChange={(e) => setEditData({...editData, special_instructions: e.target.value})}
                      className="mt-1 border-purple-300 focus:border-purple-500"
                      placeholder="Enter special instructions from customer"
                      rows={4}
                    />
                  ) : (
                    <p className="text-sm text-purple-900 mt-1 whitespace-pre-wrap">
                      {quote.special_instructions || 'No special instructions provided'}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status Management */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Settings className="h-5 w-5 text-indigo-600" />
                    <span>Status Management</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.status ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('status')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSectionUpdate('status', () => handleStatusUpdate(editData.status))}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Status'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('status')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Status
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
                    <Label className="text-sm font-medium text-indigo-700">Current Status</Label>
                    {editSections.status ? (
                      <Select value={editData.status} onValueChange={(value) => setEditData({...editData, status: value})}>
                        <SelectTrigger className="mt-1 border-indigo-300 focus:border-indigo-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="requested">Requested</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge className={`${getStatusColor(quote.status)} flex items-center space-x-1`}>
                          {getStatusIcon(quote.status)}
                          <span className="capitalize">{quote.status}</span>
                        </Badge>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    <p>Created: {formatDate(quote.created_at)}</p>
                    <p>Updated: {formatDate(quote.updated_at)}</p>
                    {quote.sent_at && <p>Sent: {formatDate(quote.sent_at)}</p>}
                    {quote.responded_at && <p>Responded: {formatDate(quote.responded_at)}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pricing Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    <span>Pricing</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.pricing ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('pricing')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSectionUpdate('pricing', handlePricingUpdate)}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Pricing'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('pricing')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Pricing
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-green-700">Price per Vehicle</Label>
                        {editSections.pricing ? (
                          <Input
                            type="number"
                            value={editData.price_per_vehicle}
                            onChange={(e) => setEditData({...editData, price_per_vehicle: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter price per vehicle"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{formatCurrency(quote.price_per_vehicle)}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">Total Price</Label>
                        {editSections.pricing ? (
                          <Input
                            type="number"
                            value={editData.total_price}
                            onChange={(e) => setEditData({...editData, total_price: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                            placeholder="Enter total price"
                          />
                        ) : (
                          <p className="text-lg font-semibold text-green-900 mt-1">{formatCurrency(quote.total_price)}</p>
                        )}
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-green-700">Valid Until</Label>
                        {editSections.pricing ? (
                          <Input
                            type="date"
                            value={editData.valid_until ? editData.valid_until.split('T')[0] : ''}
                            onChange={(e) => setEditData({...editData, valid_until: e.target.value})}
                            className="mt-1 border-green-300 focus:border-green-500"
                          />
                        ) : (
                          <p className="text-sm text-green-900 mt-1">{formatDate(quote.valid_until)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Admin Notes */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5 text-gray-600" />
                    <span>Admin Notes</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.notes ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('notes')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSectionUpdate('notes', () => handleStatusUpdate(quote.status))}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Notes'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('notes')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Notes
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <Label className="text-sm font-medium text-gray-700">Internal Notes</Label>
                  {editSections.notes ? (
                    <Textarea
                      value={editData.internal_notes}
                      onChange={(e) => setEditData({...editData, internal_notes: e.target.value})}
                      className="mt-1 border-gray-300 focus:border-gray-500"
                      placeholder="Enter internal notes (not visible to customer)"
                      rows={4}
                    />
                  ) : (
                    <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">
                      {quote.internal_notes || 'No internal notes'}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}