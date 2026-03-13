"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Truck,
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Package,
  ArrowLeft,
} from "lucide-react"

interface Order {
  id: string
  orderId: string
  status: string
  estimatedPickupDate: string
  estimatedDeliveryDate: string
  actualPickupDate?: string
  actualDeliveryDate?: string
  carrierName: string
  carrierEmail: string
  quote: {
    vehicles: Array<{
      year: string
      make: string
      model: string
      condition: string
    }>
    pickupCity: string
    pickupState: string
    deliveryCity: string
    deliveryState: string
    pickupAddress: string
    deliveryAddress: string
  }
}

interface UpdateDatesData {
  newPickupDate: string
  newDeliveryDate: string
  reason: string
  notes?: string
}

export default function CarrierUpdateDatesPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [updateData, setUpdateData] = useState<UpdateDatesData>({
    newPickupDate: '',
    newDeliveryDate: '',
    reason: '',
    notes: ''
  })

  useEffect(() => {
    if (orderId) {
      loadOrder()
    }
  }, [orderId])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/carrier/update-dates/${orderId}`)
      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setOrder(result.data)
          
          // Pre-fill current dates
          setUpdateData(prev => ({
            ...prev,
            newPickupDate: result.data.estimatedPickupDate ? 
              new Date(result.data.estimatedPickupDate).toISOString().split('T')[0] : '',
            newDeliveryDate: result.data.estimatedDeliveryDate ? 
              new Date(result.data.estimatedDeliveryDate).toISOString().split('T')[0] : ''
          }))
        } else {
          setError(result.message || 'Failed to load order')
        }
      } else {
        setError('Order not found')
      }
    } catch (err) {
      console.error('Failed to load order:', err)
      setError('Failed to load order details')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Check required fields based on order status
    if (order?.status === 'IN_TRANSIT') {
      // For IN_TRANSIT, only delivery date and reason are required
      if (!updateData.newDeliveryDate || !updateData.reason) {
        setError('Please fill in all required fields')
        return
      }
    } else {
      // For other statuses, both pickup and delivery dates are required
      if (!updateData.newPickupDate || !updateData.newDeliveryDate || !updateData.reason) {
        setError('Please fill in all required fields')
        return
      }
    }

    // Validate dates
    const today = new Date()
    today.setHours(0, 0, 0, 0) // Reset time to start of day
    
    const deliveryDate = new Date(updateData.newDeliveryDate)
    
    // Check if delivery date is not in the past
    if (deliveryDate < today) {
      setError('Delivery date cannot be in the past. Please select today or a future date.')
      return
    }
    
    // For non-IN_TRANSIT orders, also validate pickup date
    if (order?.status !== 'IN_TRANSIT') {
      const pickupDate = new Date(updateData.newPickupDate)
      
      // Check if pickup date is not in the past
      if (pickupDate < today) {
        setError('Pickup date cannot be in the past. Please select today or a future date.')
        return
      }
      
      // Check if delivery date is not before pickup date
      if (deliveryDate < pickupDate) {
        setError('Delivery date cannot be before the pickup date.')
        return
      }
    }

    try {
      setSubmitting(true)
      setError(null)
      
      // Prepare data based on order status
      const submitData = order?.status === 'IN_TRANSIT' 
        ? {
            newDeliveryDate: updateData.newDeliveryDate,
            reason: updateData.reason,
            notes: updateData.notes
          }
        : updateData

      const response = await fetch(`/api/carrier/update-dates/${orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      })

      const result = await response.json()

      if (result.success) {
        setSuccess(true)
        // Stay on the same page with success message
        // No redirect needed - user can close the tab or navigate away
      } else {
        setError(result.message || 'Failed to update dates')
      }
    } catch (err) {
      console.error('Failed to update dates:', err)
      setError('Failed to update dates. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleInputChange = (field: keyof UpdateDatesData, value: string) => {
    setUpdateData(prev => {
      const newData = {
        ...prev,
        [field]: value
      }
      
      // If pickup date is changed, automatically adjust delivery date if needed
      if (field === 'newPickupDate' && value) {
        const pickupDate = new Date(value)
        const currentDeliveryDate = new Date(prev.newDeliveryDate)
        
        // If current delivery date is before new pickup date, set it to pickup date
        if (prev.newDeliveryDate && currentDeliveryDate < pickupDate) {
          newData.newDeliveryDate = value
        }
      }
      
      return newData
    })
    
    // Clear error when user starts typing/selecting
    if (error) {
      setError(null)
    }
  }

  // Get today's date in YYYY-MM-DD format for min attribute
  const getTodayString = () => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  }

  // Get minimum delivery date (same as pickup date or later)
  const getMinDeliveryDate = () => {
    if (!updateData.newPickupDate) return getTodayString()
    
    // Allow same day delivery, so minimum is the pickup date
    return updateData.newPickupDate
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (error && !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Dates Updated Successfully!</h2>
          <p className="text-gray-600 mb-4">
            Your updated pickup and delivery dates have been submitted and will be reviewed by our dispatch team.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            You can now close this window or navigate away from this page.
          </p>
          <Button 
            onClick={() => window.close()} 
            variant="outline"
            className="mr-3"
          >
            Close Window
          </Button>
          <Button 
            onClick={() => setSuccess(false)} 
            className="bg-blue-600 hover:bg-blue-700"
          >
            Update Another Date
          </Button>
        </div>
      </div>
    )
  }

  // Show delivered message if order is delivered
  if (order?.status === 'DELIVERED') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Vehicle Delivered</h2>
          <p className="text-gray-600 mb-4">
            This order has been completed and delivered. No further updates are needed.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Order #{order.orderId} is now closed.
          </p>
          <Button 
            onClick={() => window.close()} 
            className="bg-green-600 hover:bg-green-700"
          >
            Close Window
          </Button>
        </div>
      </div>
    )
  }

  // Show cancelled message if order is cancelled
  if (order?.status === 'CANCELLED') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Order Cancelled</h2>
          <p className="text-gray-600 mb-4">
            This order has been cancelled and cannot be updated.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Order #{order.orderId} is no longer active.
          </p>
          <Button 
            onClick={() => window.close()} 
            className="bg-red-600 hover:bg-red-700"
          >
            Close Window
          </Button>
        </div>
      </div>
    )
  }

  if (!order) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="bg-white rounded-lg border p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Truck className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Central Fleet</h1>
                <p className="text-gray-600">Update Pickup & Delivery Dates</p>
              </div>
            </div>
            <Badge variant="outline" className="text-sm px-3 py-1">
              Order #{order.orderId}
            </Badge>
          </div>
        </div>

        {/* Order Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Order Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Order ID</Label>
                <p className="text-lg font-semibold">{order.orderId}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-500">Vehicle(s)</Label>
                <div className="space-y-1">
                  {order.quote?.vehicles?.length > 0 ? (
                    order.quote.vehicles.map((vehicle, index) => (
                      <p key={index} className="text-sm">
                        {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''} ({vehicle.condition})
                      </p>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No vehicle details available</p>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Pickup Location</Label>
                <p className="text-sm">{order.quote?.pickupAddress || 'Not available'}</p>
                <p className="text-sm text-gray-500">
                  {order.quote?.pickupCity || 'Unknown'}, {order.quote?.pickupState || 'Unknown'}
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Delivery Location</Label>
                <p className="text-sm">{order.quote?.deliveryAddress || 'Not available'}</p>
                <p className="text-sm text-gray-500">
                  {order.quote?.deliveryCity || 'Unknown'}, {order.quote?.deliveryState || 'Unknown'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Current Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Current Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Current Pickup Date</Label>
                <p className="text-sm">
                  {order.estimatedPickupDate ? 
                    new Date(order.estimatedPickupDate).toLocaleDateString() : 
                    'Not set'
                  }
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Current Delivery Date</Label>
                <p className="text-sm">
                  {order.estimatedDeliveryDate ? 
                    new Date(order.estimatedDeliveryDate).toLocaleDateString() : 
                    'Not set'
                  }
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Status</Label>
                <Badge variant="outline" className="ml-2">
                  {order.status}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Update Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Update Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert className="mb-6 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {order.status === 'IN_TRANSIT' ? (
                // Only show delivery date for IN_TRANSIT status
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-5 w-5 text-blue-600" />
                      <h4 className="font-medium text-blue-900">Vehicle Already Picked Up</h4>
                    </div>
                    <p className="text-sm text-blue-700">
                      This order is currently in transit. You can only update the delivery date since the vehicle has already been picked up.
                    </p>
                  </div>
                  
                  <div>
                    <Label htmlFor="newDeliveryDate" className="text-sm font-medium">
                      New Delivery Date *
                    </Label>
                    <Input
                      id="newDeliveryDate"
                      type="date"
                      value={updateData.newDeliveryDate}
                      onChange={(e) => handleInputChange('newDeliveryDate', e.target.value)}
                      min={getTodayString()}
                      required
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Cannot select a past date
                    </p>
                  </div>
                </div>
              ) : (
                // Show both pickup and delivery dates for other statuses
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="newPickupDate" className="text-sm font-medium">
                      New Pickup Date *
                    </Label>
                    <Input
                      id="newPickupDate"
                      type="date"
                      value={updateData.newPickupDate}
                      onChange={(e) => handleInputChange('newPickupDate', e.target.value)}
                      min={getTodayString()}
                      required
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Cannot select a past date
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="newDeliveryDate" className="text-sm font-medium">
                      New Delivery Date *
                    </Label>
                    <Input
                      id="newDeliveryDate"
                      type="date"
                      value={updateData.newDeliveryDate}
                      onChange={(e) => handleInputChange('newDeliveryDate', e.target.value)}
                      min={getMinDeliveryDate()}
                      required
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Must be on or after pickup date
                    </p>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="reason" className="text-sm font-medium">
                  Reason for Change *
                </Label>
                <Select
                  value={updateData.reason}
                  onValueChange={(value) => handleInputChange('reason', value)}
                  required
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weather">Weather conditions</SelectItem>
                    <SelectItem value="equipment">Equipment issues</SelectItem>
                    <SelectItem value="driver">Driver availability</SelectItem>
                    <SelectItem value="traffic">Traffic delays</SelectItem>
                    <SelectItem value="customer">Customer request</SelectItem>
                    <SelectItem value="other">Other (specify in notes)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes" className="text-sm font-medium">
                  Additional Notes
                </Label>
                <Textarea
                  id="notes"
                  value={updateData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  placeholder="Provide any additional details about the schedule change..."
                  rows={4}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={submitting}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Update Dates
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
