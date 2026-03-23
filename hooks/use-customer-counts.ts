"use client"

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/auth-context'

interface CustomerCounts {
  quotes: number
  orders: number
  invoices: number
}

// Global cache to prevent unnecessary API calls
const countsCache = new Map<string, { counts: CustomerCounts; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

export function useCustomerCounts() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<CustomerCounts>({
    quotes: 0,
    orders: 0,
    invoices: 0,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastFetchRef = useRef<number>(0)

  const cacheKey = user ? `customer-${user.id}-org-${user.organizationId}` : ''

  const fetchCounts = async (forceRefresh = false) => {
    if (!user) {
      return
    }

    const now = Date.now()
    const cached = countsCache.get(cacheKey)

    // Check if we have valid cached data and don't need to force refresh
    if (!forceRefresh && cached && (now - cached.timestamp) < CACHE_DURATION) {
      setCounts(cached.counts)
      setError(null)
      return
    }

    // Prevent multiple simultaneous requests
    if (loading && !forceRefresh) {
      return
    }

    // Rate limiting - don't fetch more than once every 2 seconds
    if (!forceRefresh && (now - lastFetchRef.current) < 2000) {
      return
    }

    try {
      setLoading(true)
      setError(null)
      lastFetchRef.current = now

      const response = await fetch('/api/customer/counts', {
        headers: {
          'Cache-Control': 'no-cache',
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          const newCounts = {
            quotes: data.counts.quotes || 0,
            orders: data.counts.orders || 0,
            invoices: data.counts.invoices || 0,
          }
          
          setCounts(newCounts)
          setError(null)
          
          // Update cache
          countsCache.set(cacheKey, {
            counts: newCounts,
            timestamp: now
          })
        } else {
          setError('Failed to fetch counts')
        }
      } else {
        setError('Failed to fetch counts')
      }
    } catch (err) {
      console.error('Error fetching customer counts:', err)
      setError('Failed to fetch counts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      // Force refresh when organization changes so sidebar counts stay in sync.
      fetchCounts(true)
    }
  }, [user?.id, user?.organizationId])

  // Cleanup cache when user changes
  useEffect(() => {
    return () => {
      if (user) {
        // Keep only current user+organization cache, clear others
        const currentUserKey = `customer-${user.id}-org-${user.organizationId}`
        for (const [key] of countsCache) {
          if (key !== currentUserKey) {
            countsCache.delete(key)
          }
        }
      }
    }
  }, [user])

  return { 
    counts, 
    loading, 
    error, 
    refetch: () => fetchCounts(true) // Force refresh
  }
}
