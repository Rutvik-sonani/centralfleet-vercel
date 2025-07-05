"use client"

import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CreditCard, CheckCircle, AlertTriangle, Shield, Lock } from 'lucide-react'

// Initialize Stripe with fallback and retry logic
const getStripePromise = () => {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || 
    'pk_test_51RhbNbRmjjUVnhGphDM47t8d4QM4C8YKqZvfRmtVpndYezLNQLEnSbCFdm0VDQPvOUzsdAi9geSX3cJilmadQ7rH00iLzRcnol'
  
  return loadStripe(publishableKey)
}

const stripePromise = getStripePromise()

// Debug log for Stripe key
console.log('Stripe publishable key:', process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'Using fallback')
console.log('Stripe promise initialized:', stripePromise)

interface StripePaymentFormProps {
  clientSecret: string
  amount: number
  currency: string
  invoiceId: string
  onSuccess: (paymentIntentId: string) => void
  onError: (error: string) => void
}

function StripePaymentForm({ 
  clientSecret, 
  amount, 
  currency, 
  invoiceId, 
  onSuccess, 
  onError 
}: StripePaymentFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [isProcessing, setIsProcessing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!stripe || !elements) {
      return
    }

    setIsProcessing(true)
    setErrorMessage(null)

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/invoices/${invoiceId}?payment=success`,
        },
        redirect: 'if_required'
      })

      if (error) {
        setErrorMessage(error.message || 'Payment failed')
        onError(error.message || 'Payment failed')
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        onSuccess(paymentIntent.id)
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'An unexpected error occurred'
      setErrorMessage(errorMsg)
      onError(errorMsg)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMessage && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">
            {errorMessage}
          </AlertDescription>
        </Alert>
      )}
      
      <div className="p-4 border rounded-lg bg-gray-50">
        <PaymentElement />
      </div>
      
      <div className="flex items-center justify-between pt-4 border-t">
        <div>
          <p className="text-sm text-gray-600">Total Amount</p>
          <p className="text-2xl font-bold text-gray-900">
            {currency} ${amount.toLocaleString()}
          </p>
        </div>
        
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="bg-blue-600 hover:bg-blue-700 text-white min-w-[140px]"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4 mr-2" />
              Pay Now
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

interface StripePaymentProps {
  invoiceId: string
  amount: number
  currency: string
  onSuccess: () => void
  onCancel: () => void
}

export default function StripePayment({ 
  invoiceId, 
  amount, 
  currency, 
  onSuccess, 
  onCancel 
}: StripePaymentProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'succeeded' | 'failed'>('idle')

  // Auto-initialize payment when component mounts
  useEffect(() => {
    initializePayment()
  }, [invoiceId])

  const initializePayment = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Check if Stripe.js loaded successfully with retry
      let stripe = await stripePromise
      if (!stripe) {
        console.warn('First attempt to load Stripe failed, retrying...')
        // Retry loading Stripe
        stripe = await getStripePromise()
        if (!stripe) {
          throw new Error('Failed to load Stripe.js after retry. Please check your internet connection and try again.')
        }
      }

      console.log('Stripe loaded successfully')
      console.log('Initializing payment for invoice:', invoiceId)

      const response = await fetch('/api/payments/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ invoiceId }),
      })

      const data = await response.json()
      console.log('Payment intent response:', { status: response.status, data })

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initialize payment')
      }

      setClientSecret(data.clientSecret)
      console.log('Client secret set successfully')
    } catch (err) {
      console.error('Payment initialization error:', err)
      const errorMsg = err instanceof Error ? err.message : 'Failed to initialize payment'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePaymentSuccess = async (paymentIntentId: string) => {
    setPaymentStatus('processing')

    try {
      // Confirm payment on the backend
      const response = await fetch('/api/payments/confirm-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ paymentIntentId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to confirm payment')
      }

      setPaymentStatus('succeeded')
      
      // Wait a moment to show success state, then call onSuccess
      setTimeout(() => {
        onSuccess()
      }, 2000)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Payment confirmation failed'
      setError(errorMsg)
      setPaymentStatus('failed')
    }
  }

  const handlePaymentError = (errorMsg: string) => {
    setError(errorMsg)
    setPaymentStatus('failed')
  }

  const appearance = {
    theme: 'stripe' as const,
    variables: {
      colorPrimary: '#2563eb',
      colorBackground: '#ffffff',
      colorText: '#374151',
      colorDanger: '#dc2626',
      fontFamily: 'system-ui, sans-serif',
      spacingUnit: '4px',
      borderRadius: '6px',
    },
  }

  // Success state
  if (paymentStatus === 'succeeded') {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Successful!</h3>
          <p className="text-gray-600 mb-6">
            Your payment for Invoice {invoiceId} has been processed successfully.
          </p>
          <p className="text-sm text-gray-500">
            You will be redirected shortly...
          </p>
        </CardContent>
      </Card>
    )
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">Payment Error</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-red-200 bg-red-50 mb-4">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              {error}
            </AlertDescription>
          </Alert>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => {
              setError(null)
              setPaymentStatus('idle')
              setClientSecret(null)
              initializePayment()
            }}>
              Try Again
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Loading or initialization state
  if (isLoading || !clientSecret) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Secure Payment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Initializing secure payment...</p>
            <p className="text-sm text-gray-500 mt-2">
              Setting up payment for ${amount.toLocaleString()} {currency}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Payment form
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <CreditCard className="h-5 w-5 mr-2" />
          Secure Payment
        </CardTitle>
        <p className="text-sm text-gray-600">
          Invoice {invoiceId} • Powered by Stripe
        </p>
      </CardHeader>
      <CardContent>
        <Elements 
          stripe={stripePromise} 
          options={{ 
            clientSecret,
            appearance
          }}
        >
          <StripePaymentForm
            clientSecret={clientSecret}
            amount={amount}
            currency={currency}
            invoiceId={invoiceId}
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
          />
        </Elements>
        
        <div className="mt-4 pt-4 border-t">
          <Button variant="outline" onClick={onCancel} className="w-full">
            Cancel Payment
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}