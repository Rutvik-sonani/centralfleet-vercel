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
  Navigation,
  MapPinIcon,
  Route,
} from "lucide-react"

interface AdminOrder {
  id: number
  order_id: string
  user_id: number
  quote_id?: number
  status: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled'
  
  // Carrier information
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  driver_name?: string
  driver_phone?: string
  
  // Tracking information
  tracking_number?: string
  pickup_date?: string
  delivery_date?: string
  estimated_delivery?: string
  
  // Pricing
  total_amount?: number
  payment_status?: string
  
  // Addresses (from quote)
  pickup_address?: string
  pickup_city?: string
  pickup_state?: string
  pickup_zip?: string
  delivery_address?: string
  delivery_city?: string
  delivery_state?: string
  delivery_zip?: string
  
  // Notes
  special_instructions?: string
  admin_notes?: string
  
  created_at: string
  updated_at: string
  
  // Relations
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  quote?: {
    id: number
    quote_id: string
    total_price?: number
  }
  vehicles?: any[]
}

export default function AdminOrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id as string
  const { toast } = useToast()
  
  const [order, setOrder] = useState<AdminOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editSections, setEditSections] = useState<{[key: string]: boolean}>({
    status: false,
    carrier: false,
    tracking: false,
    notes: false
  })
  
  // Edit form state
  const [editData, setEditData] = useState({
    status: '',
    carrier_name: '',
    carrier_contact: '',
    carrier_phone: '',
    driver_name: '',
    driver_phone: '',
    tracking_number: '',
    pickup_date: '',
    delivery_date: '',
    estimated_delivery: '',
    admin_notes: ''
  })

  useEffect(() => {
    loadOrder()
  }, [orderId])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/orders/${orderId}`)
      const result = await response.json()
      
      if (result.success) {
        setOrder(result.order)
        setEditData({
          status: result.order.status,
          carrier_name: result.order.carrier_name || '',
          carrier_contact: result.order.carrier_contact || '',
          carrier_phone: result.order.carrier_phone || '',
          driver_name: result.order.driver_name || '',
          driver_phone: result.order.driver_phone || '',
          tracking_number: result.order.tracking_number || '',
          pickup_date: result.order.pickup_date ? result.order.pickup_date.split('T')[0] : '',
          delivery_date: result.order.delivery_date ? result.order.delivery_date.split('T')[0] : '',
          estimated_delivery: result.order.estimated_delivery ? result.order.estimated_delivery.split('T')[0] : '',
          admin_notes: result.order.admin_notes || ''
        })
      }
    } catch (error) {
      console.error('Failed to load order:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_status',
          status: editData.status,
          tracking_data: {
            pickup_date: editData.pickup_date || null,
            delivery_date: editData.delivery_date || null,
            estimated_delivery: editData.estimated_delivery || null,
            admin_notes: editData.admin_notes
          }
        })
      })

      const result = await response.json()
      if (result.success) {
        setOrder(result.order)
        setEditSections(prev => ({ ...prev, status: false }))
        toast({
          title: "Success",
          description: "Order status updated successfully!",
        })
      } else {
        toast({
          title: "Error",
          description: 'Failed to update status: ' + (result.error || 'Unknown error'),
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Status update failed:', error)
      toast({
        title: "Error",
        description: 'Failed to update status: ' + error.message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCarrierUpdate = async () => {
    try {
      setSaving(true)
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_carrier',
          carrier_data: {
            carrier_name: editData.carrier_name,
            carrier_contact: editData.carrier_contact,
            carrier_phone: editData.carrier_phone,
            driver_name: editData.driver_name,
            driver_phone: editData.driver_phone,
            tracking_number: editData.tracking_number
          }
        })
      })

      const result = await response.json()
      if (result.success) {
        setOrder(result.order)
        setEditSections(prev => ({ ...prev, carrier: false }))
        toast({
          title: "Success",
          description: "Carrier information updated successfully!",
        })
      } else {
        toast({
          title: "Error",
          description: 'Failed to update carrier: ' + (result.error || 'Unknown error'),
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Carrier update failed:', error)
      toast({
        title: "Error",
        description: 'Failed to update carrier information',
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
    if (order) {
      setEditData({
        status: order.status,
        carrier_name: order.carrier_name || '',
        carrier_contact: order.carrier_contact || '',
        carrier_phone: order.carrier_phone || '',
        driver_name: order.driver_name || '',
        driver_phone: order.driver_phone || '',
        tracking_number: order.tracking_number || '',
        pickup_date: order.pickup_date ? order.pickup_date.split('T')[0] : '',
        delivery_date: order.delivery_date ? order.delivery_date.split('T')[0] : '',
        estimated_delivery: order.estimated_delivery ? order.estimated_delivery.split('T')[0] : '',
        admin_notes: order.admin_notes || ''
      })
    }
  }

  const handleDeleteOrder = async () => {
    if (!confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Order deleted successfully!",
        })
        router.push('/admin/orders')
      }
    } catch (error) {
      console.error('Delete failed:', error)
      toast({
        title: "Error",
        description: "Failed to delete order",
        variant: "destructive",
      })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "confirmed":
        return "bg-blue-100 text-blue-800"
      case "in_transit":
        return "bg-purple-100 text-purple-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />
      case "confirmed":
        return <CheckCircle className="h-4 w-4" />
      case "in_transit":
        return <Truck className="h-4 w-4" />
      case "delivered":
        return <Package className="h-4 w-4" />
      case "cancelled":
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

  if (!order) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Order not found</h3>
          <p className="text-gray-500 mb-4">The order you're looking for doesn't exist.</p>
          <Button onClick={() => router.push('/admin/orders')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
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
                onClick={() => router.push('/admin/orders')}
                className="hover:bg-gray-100 -ml-2"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Button>
              <div className="h-8 w-px bg-gray-300"></div>
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-3xl font-bold text-gray-900">{order.order_id}</h1>
                  <Badge className={`${getStatusColor(order.status)} flex items-center space-x-1 px-3 py-1`}>
                    {getStatusIcon(order.status)}
                    <span className="capitalize font-medium">{order.status.replace('_', ' ')}</span>
                  </Badge>
                </div>
                <Breadcrumbs 
                  items={[
                    { label: "Admin", href: "/admin" },
                    { label: "Orders", href: "/admin/orders" },
                    { label: order.order_id, href: "" }
                  ]}
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <Clock className="h-4 w-4" />
                <span>Last updated {formatDate(order.updated_at)}</span>
              </div>
              
              <div className="h-8 w-px bg-gray-300"></div>
              
              {order.quote && (
                <Button 
                  variant="outline"
                  onClick={() => router.push(`/admin/quotes/${order.quote?.id}`)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  View Quote
                </Button>
              )}
              
              <Button
                variant="destructive"
                onClick={handleDeleteOrder}
                className="hover:bg-red-600"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Order
              </Button>
            </div>
          </div>
          
          {/* Quick Info Bar */}
          <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center space-x-4">
              <div className="text-sm">
                <span className="text-gray-500">Customer:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {order.customer?.first_name} {order.customer?.last_name}
                </span>
                <span className="ml-2 text-gray-500">({order.customer?.company})</span>
              </div>
              <div className="h-4 w-px bg-gray-300"></div>
              <div className="text-sm">
                <span className="text-gray-500">Total:</span>
                <span className="ml-2 font-medium text-gray-900">
                  {formatCurrency(order.total_amount || order.quote?.total_price)}
                </span>
              </div>
              {order.tracking_number && (
                <>
                  <div className="h-4 w-px bg-gray-300"></div>
                  <div className="text-sm">
                    <span className="text-gray-500">Tracking:</span>
                    <span className="ml-2 font-medium text-gray-900 font-mono">
                      {order.tracking_number}
                    </span>
                  </div>
                </>
              )}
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
                      {order.customer?.first_name && order.customer?.last_name 
                        ? `${order.customer.first_name} ${order.customer.last_name}`
                        : 'Not available'
                      }
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Company</Label>
                    <p className="text-sm text-gray-900 mt-1">{order.customer?.company || 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Email</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <Mail className="h-4 w-4 text-gray-400" />
                      {order.customer?.email ? (
                        <a href={`mailto:${order.customer.email}`} className="text-sm text-blue-600 hover:text-blue-800">
                          {order.customer.email}
                        </a>
                      ) : (
                        <span className="text-sm text-gray-500">Not available</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Customer ID</Label>
                    <p className="text-sm text-gray-900 mt-1">#{order.customer?.id || order.user_id}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Route className="h-5 w-5 text-blue-600" />
                  <span>Route Information</span>
                </CardTitle>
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
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-green-900">
                        {order.quote?.pickupAddress || 'Address not available'}
                      </p>
                      <p className="text-sm text-green-700">
                        {order.quote?.pickupCity}, {order.quote?.pickupState} {order.quote?.pickupZip}
                      </p>
                      {(order.actual_pickup_date || order.estimated_pickup_date) && (
                        <div className="flex items-center space-x-2 mt-2">
                          <Calendar className="h-4 w-4 text-green-600" />
                          <span className="text-sm text-green-700">
                            {order.actual_pickup_date ? 'Picked up:' : 'Estimated Pickup:'} {formatDate(order.actual_pickup_date || order.estimated_pickup_date)}
                          </span>
                        </div>
                      )}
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
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-red-900">
                        {order.quote?.deliveryAddress || 'Address not available'}
                      </p>
                      <p className="text-sm text-red-700">
                        {order.quote?.deliveryCity}, {order.quote?.deliveryState} {order.quote?.deliveryZip}
                      </p>
                      {order.actual_delivery_date && (
                        <div className="flex items-center space-x-2 mt-2">
                          <Calendar className="h-4 w-4 text-red-600" />
                          <span className="text-sm text-red-700">
                            Delivered: {formatDate(order.actual_delivery_date)}
                          </span>
                        </div>
                      )}
                      {order.estimated_delivery_date && !order.actual_delivery_date && (
                        <div className="flex items-center space-x-2 mt-2">
                          <Clock className="h-4 w-4 text-red-600" />
                          <span className="text-sm text-red-700">
                            Estimated: {formatDate(order.estimated_delivery_date)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Carrier Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Truck className="h-5 w-5 text-purple-600" />
                    <span>Carrier Information</span>
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {editSections.carrier ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelSectionEdit('carrier')}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleCarrierUpdate}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save Carrier'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSectionEdit('carrier')}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Carrier
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Carrier Name</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.carrier_name}
                          onChange={(e) => setEditData({...editData, carrier_name: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500"
                          placeholder="Enter carrier name"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1">{order.carrier_name || 'Not assigned'}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Carrier Contact</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.carrier_contact}
                          onChange={(e) => setEditData({...editData, carrier_contact: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500"
                          placeholder="Enter contact person"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1">{order.carrier_contact || 'Not specified'}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Carrier Phone</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.carrier_phone}
                          onChange={(e) => setEditData({...editData, carrier_phone: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500"
                          placeholder="Enter carrier phone"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1">{order.carrier_phone || 'Not specified'}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Driver Name</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.driver_name}
                          onChange={(e) => setEditData({...editData, driver_name: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500"
                          placeholder="Enter driver name"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1">{order.driver_name || 'Not assigned'}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Driver Phone</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.driver_phone}
                          onChange={(e) => setEditData({...editData, driver_phone: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500"
                          placeholder="Enter driver phone"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1">{order.driver_phone || 'Not specified'}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-purple-700">Tracking Number</Label>
                      {editSections.carrier ? (
                        <Input
                          value={editData.tracking_number}
                          onChange={(e) => setEditData({...editData, tracking_number: e.target.value})}
                          className="mt-1 border-purple-300 focus:border-purple-500 font-mono"
                          placeholder="Enter tracking number"
                        />
                      ) : (
                        <p className="text-sm text-purple-900 mt-1 font-mono">{order.tracking_number || 'Not provided'}</p>
                      )}
                    </div>
                  </div>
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
                          onClick={handleStatusUpdate}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Update Status'}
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
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="confirmed">Confirmed</SelectItem>
                          <SelectItem value="in_transit">In Transit</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge className={`${getStatusColor(order.status)} flex items-center space-x-1`}>
                          {getStatusIcon(order.status)}
                          <span className="capitalize">{order.status.replace('_', ' ')}</span>
                        </Badge>
                      </div>
                    )}
                  </div>
                  
                  {editSections.status && (
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-indigo-700">Pickup Date</Label>
                        <Input
                          type="date"
                          value={editData.pickup_date}
                          onChange={(e) => setEditData({...editData, pickup_date: e.target.value})}
                          className="mt-1 border-indigo-300 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-indigo-700">Delivery Date</Label>
                        <Input
                          type="date"
                          value={editData.delivery_date}
                          onChange={(e) => setEditData({...editData, delivery_date: e.target.value})}
                          className="mt-1 border-indigo-300 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-indigo-700">Estimated Delivery</Label>
                        <Input
                          type="date"
                          value={editData.estimated_delivery}
                          onChange={(e) => setEditData({...editData, estimated_delivery: e.target.value})}
                          className="mt-1 border-indigo-300 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="text-xs text-gray-500">
                    <p>Created: {formatDate(order.created_at)}</p>
                    <p>Updated: {formatDate(order.updated_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Vehicles Information */}
            {order.vehicles && order.vehicles.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Car className="h-5 w-5 text-blue-600" />
                    <span>Vehicles ({order.vehicles.length})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {order.vehicles.map((vehicle, index) => (
                      <div key={vehicle.id || index} className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                        <div className="text-sm">
                          <p className="font-semibold text-blue-900">
                            {vehicle.year} {vehicle.make} {vehicle.model}
                          </p>
                          {vehicle.vin && (
                            <p className="text-blue-700 font-mono text-xs">{vehicle.vin}</p>
                          )}
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {vehicle.condition}
                            </Badge>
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
            )}

            {/* Pricing Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <span>Pricing</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-green-700">Total Amount:</span>
                      <span className="text-sm font-semibold text-green-900">
                        {formatCurrency(order.total_amount || order.quote?.total_price)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-green-700">Payment Status:</span>
                      <span className="text-sm font-medium text-green-900">
                        {order.payment_status || 'Pending'}
                      </span>
                    </div>
                    {order.quote && (
                      <div className="flex justify-between">
                        <span className="text-sm text-green-700">Quote ID:</span>
                        <span className="text-sm font-mono text-green-900">
                          {order.quote.quote_id}
                        </span>
                      </div>
                    )}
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
                          onClick={handleStatusUpdate}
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
                      value={editData.admin_notes}
                      onChange={(e) => setEditData({...editData, admin_notes: e.target.value})}
                      className="mt-1 border-gray-300 focus:border-gray-500"
                      placeholder="Enter internal notes (not visible to customer)"
                      rows={4}
                    />
                  ) : (
                    <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">
                      {order.admin_notes || 'No admin notes'}
                    </p>
                  )}
                </div>
                
                {order.special_instructions && (
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 mt-4">
                    <Label className="text-sm font-medium text-blue-700">Customer Instructions</Label>
                    <p className="text-sm text-blue-900 mt-1 whitespace-pre-wrap">
                      {order.special_instructions}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}