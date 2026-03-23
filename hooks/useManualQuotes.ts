import { useState, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'

export interface ManualQuoteData {
  quoteId: string | number
  carrierId: string
  carrierAmount: number
  customerAmount: number
  baseRate?: number
  totalRate?: number
  includeFuelSurcharge?: boolean
  fuelSurchargePercent?: number
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  transitDays?: string
  transportType?: string
  paymentTerms?: string
  validUntil?: string
  responseMessage?: string
  adminId?: number
  adminNotes?: string
}

export const useManualQuotes = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createManualQuote = useCallback(async (data: ManualQuoteData) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/manual-quotes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to create manual quote')
      }

      toast({ 
        title: 'Success', 
        description: result.message || 'Manual quote created successfully' 
      })
      
      return result.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create manual quote'
      setError(errorMessage)
      toast({ 
        title: 'Error', 
        description: errorMessage,
        variant: 'destructive'
      })
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    createManualQuote,
    loading,
    error
  }
}

export default useManualQuotes