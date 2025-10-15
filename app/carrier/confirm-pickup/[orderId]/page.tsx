"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from "lucide-react"

export default function CarrierConfirmPickupPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  
  const [loading, setLoading] = useState(true)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (orderId) {
      confirmPickup()
    }
  }, [orderId])

  const confirmPickup = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`/api/carrier/confirm-pickup/${orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}), // Empty body since we use current date/time
      })

      const result = await response.json()

      if (result.success) {
        setSuccess(true)
      } else {
        setError(result.message || 'Failed to confirm pickup')
      }
    } catch (err) {
      console.error('Failed to confirm pickup:', err)
      setError('Failed to confirm pickup. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Confirming Pickup...</h2>
          <p className="text-gray-600">Please wait while we confirm the vehicle pickup.</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
          <div className="flex justify-center gap-3">
            <Button 
              onClick={() => window.close()} 
              variant="outline"
            >
              Close Window
            </Button>
            <Button 
              onClick={() => confirmPickup()} 
              className="bg-green-600 hover:bg-green-700"
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Pickup Confirmed Successfully!</h2>
          <p className="text-gray-600 mb-4">
            The vehicle pickup has been confirmed and the order status has been updated to "In Transit".
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Order #{orderId} is now marked as picked up. You can close this window.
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

  return null
}