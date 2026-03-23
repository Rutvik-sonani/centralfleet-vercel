"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface SidebarCounts {
  orders: number
  quotes: number
  carriers: number
  customers: number
  invoices: number
  rates: number
}

interface SidebarCountsContextType {
  counts: SidebarCounts
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  lastUpdated: Date | null
}

const SidebarCountsContext = createContext<SidebarCountsContextType | undefined>(undefined)

export function SidebarCountsProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<SidebarCounts>({
    orders: 0,
    quotes: 0,
    carriers: 0,
    customers: 0,
    invoices: 0,
    rates: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [isClient, setIsClient] = useState(false)

  const fetchCounts = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/admin/dashboard/counts', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      if (data.success && data.counts) {
        setCounts(data.counts)
        setLastUpdated(new Date())
        setError(null)
        
        // Cache in localStorage with timestamp (client-side only)
        if (typeof window !== 'undefined') {
          localStorage.setItem('sidebar_counts', JSON.stringify({
            counts: data.counts,
            timestamp: Date.now()
          }))
        }
      } else {
        throw new Error('Invalid response format')
      }
    } catch (err) {
      console.error('Error fetching sidebar counts:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch counts')
      
      // Try to load from cache if available (client-side only)
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem('sidebar_counts')
        if (cached) {
          try {
            const { counts: cachedCounts } = JSON.parse(cached)
            setCounts(cachedCounts)
          } catch {
            // Ignore cache parse errors
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const loadFromCache = () => {
    if (typeof window === 'undefined') return false
    
    try {
      const cached = localStorage.getItem('sidebar_counts')
      if (cached) {
        const { counts: cachedCounts, timestamp } = JSON.parse(cached)
        const cacheAge = Date.now() - timestamp
        
        // Use cache if less than 5 minutes old
        if (cacheAge < 5 * 60 * 1000) {
          setCounts(cachedCounts)
          setLastUpdated(new Date(timestamp))
          setLoading(false)
          return true
        }
      }
    } catch {
      // Ignore cache errors
    }
    return false
  }

  // Prevent hydration mismatch
  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!isClient) return
    
    // Try to load from cache first
    if (!loadFromCache()) {
      // If no valid cache, fetch from API
      fetchCounts()
    }

    // Set up interval to refresh every 5 minutes
    const interval = setInterval(() => {
      fetchCounts()
    }, 5 * 60 * 1000) // 5 minutes

    return () => clearInterval(interval)
  }, [isClient])

  useEffect(() => {
    if (!isClient || typeof window === 'undefined') return

    const handleSidebarCountsRefresh = () => {
      fetchCounts()
    }

    window.addEventListener('sidebar-counts:refresh', handleSidebarCountsRefresh)
    return () => {
      window.removeEventListener('sidebar-counts:refresh', handleSidebarCountsRefresh)
    }
  }, [isClient])

  const value: SidebarCountsContextType = {
    counts,
    loading,
    error,
    refetch: fetchCounts,
    lastUpdated,
  }

  return (
    <SidebarCountsContext.Provider value={value}>
      {children}
    </SidebarCountsContext.Provider>
  )
}

export function useSidebarCounts() {
  const context = useContext(SidebarCountsContext)
  if (context === undefined) {
    throw new Error('useSidebarCounts must be used within a SidebarCountsProvider')
  }
  return context
}