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
  type: 'order' | 'quote' | 'invoice' | 'customer' | 'carrier' | 'customer_info' | 'carrier_info'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
  relatedData?: {
    customer?: {
      id: string
      name: string
      email: string
      company?: string
      phone?: string
    }
    carrier?: {
      id: string
      name: string
      email?: string
      phone?: string
      dot_number?: string
    }
    quote?: {
      id: string
      quote_id: string
      pickup_city: string
      delivery_city: string
      status: string
      total_price?: number
    }
    orders?: Array<{
      id: string
      order_id: string
      status: string
      created_at: string
    }>
  }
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
  },
  customer_info: {
    icon: Users,
    bgColor: 'bg-orange-50',
    color: 'text-orange-500',
    label: 'Customer Info'
  },
  carrier_info: {
    icon: Truck,
    bgColor: 'bg-indigo-50',
    color: 'text-indigo-500',
    label: 'Carrier Info'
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

  const handleResultClick = (result: AdminSearchResult | { href: string }) => {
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
              <div key={`${result.type}-${result.id}`}>
                {/* Main result card */}
                <div
                  onClick={() => handleResultClick(result)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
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

                {/* Related Customer Information Card - Separate Clickable Card */}
                {result.relatedData?.customer && (
                  <div
                    onClick={() => handleResultClick({ href: `/admin/customers/${result.relatedData?.customer?.id}` })}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {result.relatedData.customer.name}
                        </p>
                        <Badge 
                          variant="secondary" 
                          className="text-xs bg-orange-100 text-orange-800"
                        >
                          customer
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        {result.relatedData.customer.company || result.relatedData.customer.email}
                      </p>
                    </div>
                  </div>
                )}

                {/* Related Carrier Information Card - Separate Clickable Card */}
                {result.relatedData?.carrier && (
                  <div
                    onClick={() => handleResultClick({ href: `/admin/carriers/${result.relatedData?.carrier?.id}` })}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {result.relatedData.carrier.name}
                        </p>
                        <Badge 
                          variant="secondary" 
                          className="text-xs bg-indigo-100 text-indigo-800"
                        >
                          carrier
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        {result.relatedData.carrier.email || result.relatedData.carrier.phone || `DOT: ${result.relatedData.carrier.dot_number}`}
                      </p>
                    </div>
                  </div>
                )}

                {/* Related Quote Information Card - Separate Clickable Card */}
                {result.relatedData?.quote && (
                  <div
                    onClick={() => handleResultClick({ href: `/admin/quotes/${result.relatedData?.quote?.id}` })}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          Quote #{result.relatedData.quote.quote_id}
                        </p>
                        <Badge 
                          variant="secondary" 
                          className="text-xs bg-green-100 text-green-800"
                        >
                          quote
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        {result.relatedData.quote.pickup_city && result.relatedData.quote.delivery_city 
                          ? `${result.relatedData.quote.pickup_city} → ${result.relatedData.quote.delivery_city}`
                          : result.relatedData.quote.pickup_city || result.relatedData.quote.delivery_city || 'Quote Request'
                        }
                        {result.relatedData.quote.total_price && ` • $${result.relatedData.quote.total_price.toFixed(2)}`}
                      </p>
                    </div>
                  </div>
                )}

                {/* Related Orders Information Cards - Display All Orders */}
                {result.relatedData?.orders && result.relatedData.orders.map((order, index) => (
                  <div
                    key={`order-${order.id}-${index}`}
                    onClick={() => handleResultClick({ href: `/admin/orders/${order.id}` })}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          Order #{order.order_id}
                        </p>
                        <Badge 
                          variant="secondary" 
                          className="text-xs bg-blue-100 text-blue-800"
                        >
                          order
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        {order.status} • {order.created_at ? new Date(order.created_at).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
