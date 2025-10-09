"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  FileText,
  Package,
  Receipt,
  Users,
  Truck,
  Clock,
  Search,
  Loader2
} from "lucide-react"

interface AdminSearchResult {
  id: string
  type: 'order' | 'quote' | 'invoice' | 'customer' | 'carrier'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
}

interface AdminSearchResultsProps {
  query: string
  isVisible: boolean
  onClose: () => void
  onNavigate: () => void
}

const typeConfig = {
  order: {
    icon: Package,
    bgColor: 'bg-blue-100',
    color: 'text-blue-600',
    label: 'Orders'
  },
  quote: {
    icon: FileText,
    bgColor: 'bg-green-100',
    color: 'text-green-600',
    label: 'Quotes'
  },
  invoice: {
    icon: Receipt,
    bgColor: 'bg-purple-100',
    color: 'text-purple-600',
    label: 'Invoices'
  },
  customer: {
    icon: Users,
    bgColor: 'bg-orange-100',
    color: 'text-orange-600',
    label: 'Customers'
  },
  carrier: {
    icon: Truck,
    bgColor: 'bg-indigo-100',
    color: 'text-indigo-600',
    label: 'Carriers'
  }
}

const getStatusColor = (status: string, type: string) => {
  const statusLower = status.toLowerCase()
  
  if (statusLower.includes('pending') || statusLower.includes('requested')) {
    return 'bg-yellow-100 text-yellow-800'
  }
  if (statusLower.includes('active') || statusLower.includes('confirmed') || statusLower.includes('in_transit')) {
    return 'bg-green-100 text-green-800'
  }
  if (statusLower.includes('completed') || statusLower.includes('delivered') || statusLower.includes('paid')) {
    return 'bg-blue-100 text-blue-800'
  }
  if (statusLower.includes('cancelled') || statusLower.includes('rejected') || statusLower.includes('overdue')) {
    return 'bg-red-100 text-red-800'
  }
  
  return 'bg-gray-100 text-gray-800'
}

export default function AdminSearchResults({ query, isVisible, onClose, onNavigate }: AdminSearchResultsProps) {
  const [results, setResults] = useState<AdminSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [totalFound, setTotalFound] = useState(0)
  const router = useRouter()

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([])
      setTotalFound(0)
      return
    }

    const searchTimeout = setTimeout(async () => {
      setIsLoading(true)
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`)
        const data = await response.json()
        
        if (data.success) {
          setResults(data.results || [])
          setTotalFound(data.totalFound || 0)
        } else {
          setResults([])
          setTotalFound(0)
        }
      } catch (error) {
        console.error('Admin search error:', error)
        setResults([])
        setTotalFound(0)
      } finally {
        setIsLoading(false)
      }
    }, 300) // Debounce search by 300ms

    return () => clearTimeout(searchTimeout)
  }, [query])

  const handleResultClick = (result: AdminSearchResult) => {
    router.push(result.href)
    onNavigate()
    onClose()
  }

  if (!isVisible || query.length < 2) {
    return null
  }

  // Group results by type
  const groupedResults = results.reduce((groups, result) => {
    const type = result.type
    if (!groups[type]) {
      groups[type] = []
    }
    groups[type].push(result)
    return groups
  }, {} as Record<string, AdminSearchResult[]>)

  return (
    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-hidden">
      {isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-blue-500 mr-2" />
          <span className="text-sm text-gray-600">Searching...</span>
        </div>
      ) : results.length === 0 ? (
        <div className="flex items-center justify-center py-6 px-4">
          <div className="text-center">
            <Search className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              No results found for <span className="font-medium">'{query}'</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto">
          {results.map((result) => {
            const config = typeConfig[result.type as keyof typeof typeConfig]
            const Icon = config.icon

            return (
              <div
                key={`${result.type}-${result.id}`}
                onClick={() => handleResultClick(result)}
                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              >
                <div className={`p-2 rounded-lg ${config.bgColor}`}>
                  <Icon className={`h-4 w-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {result.title}
                    </p>
                    <Badge 
                      variant="secondary" 
                      className={`text-xs ${getStatusColor(result.status, result.type)}`}
                    >
                      {result.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 truncate">
                    {result.subtitle}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
