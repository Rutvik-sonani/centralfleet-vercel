"use client"

import { useState, useEffect, useRef } from 'react'

interface SidebarCounts {
  orders: number
  quotes: number
  carriers: number
  customers: number
  invoices: number
  rates: number
}

// Global cache to prevent unnecessary API calls
const adminCountsCache = new Map<string, { counts: SidebarCounts; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

export function useSidebarCounts() {
  const [counts, setCounts] = useState<SidebarCounts>({
    orders: 0,
    quotes: 0,
    carriers: 0,
    customers: 0,
    invoices: 0,
    rates: 0,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastFetchRef = useRef<number>(0)
  const isInitializedRef = useRef(false)

  const fetchCounts = async (forceRefresh = false) => {
    const now = Date.now()
    const cacheKey = 'admin-counts'
    const cached = adminCountsCache.get(cacheKey)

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

      const response = await fetch('/api/admin/dashboard/counts', {
        headers: {
          'Cache-Control': 'no-cache',
        }
      })
      const data = await response.json()
      
      if (data.success) {
        setCounts(data.counts)
        setError(null)
        
        // Update cache
        adminCountsCache.set(cacheKey, {
          counts: data.counts,
          timestamp: now
        })
      } else {
        setError('Failed to fetch counts')
        // Keep previous counts if available
      }
    } catch (err) {
      console.error('Error fetching sidebar counts:', err)
      setError('Failed to fetch counts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isInitializedRef.current) {
      isInitializedRef.current = true
      fetchCounts()
    }
  }, [])

  return { 
    counts, 
    loading, 
    error, 
    refetch: () => fetchCounts(true) // Force refresh
  }
}