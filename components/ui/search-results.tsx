"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  FileText,
  Package,
  Receipt,
  Clock,
  Search,
  Loader2,
  ChevronRight
} from "lucide-react"

interface SearchResult {
  id: string
  type: 'order' | 'quote' | 'invoice'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
}

interface SearchResultsProps {
  query: string
  isVisible: boolean
  onClose: () => void
  onNavigate: () => void
}

const typeConfig = {
  order: {
    icon: Package,
    label: "Orders",
    color: "text-blue-600",
    bgColor: "bg-blue-50"
  },
  quote: {
    icon: FileText,
    label: "Quotes", 
    color: "text-green-600",
    bgColor: "bg-green-50"
  },
  invoice: {
    icon: Receipt,
    label: "Invoices",
    color: "text-purple-600",
    bgColor: "bg-purple-50"
  }
}

const getStatusColor = (status: string, type: string) => {
  const normalizedStatus = status.toLowerCase()
  
  if (type === 'order') {
    switch (normalizedStatus) {
      case 'delivered': return 'bg-green-100 text-green-800'
      case 'in_transit': return 'bg-blue-100 text-blue-800'
      case 'confirmed': return 'bg-yellow-100 text-yellow-800'
      case 'pending': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }
  
  if (type === 'quote') {
    switch (normalizedStatus) {
      case 'accepted': return 'bg-green-100 text-green-800'
      case 'sent': return 'bg-blue-100 text-blue-800'
      case 'requested': return 'bg-yellow-100 text-yellow-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }
  
  if (type === 'invoice') {
    switch (normalizedStatus) {
      case 'paid': return 'bg-green-100 text-green-800'
      case 'unpaid': return 'bg-red-100 text-red-800'
      case 'overdue': return 'bg-red-100 text-red-800'
      case 'processing': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }
  
  return 'bg-gray-100 text-gray-800'
}

export default function SearchResults({ query, isVisible, onClose, onNavigate }: SearchResultsProps) {
  const [results, setResults] = useState<SearchResult[]>([])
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
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await response.json()
        
        if (data.success) {
          setResults(data.results || [])
          setTotalFound(data.totalFound || 0)
        } else {
          setResults([])
          setTotalFound(0)
        }
      } catch (error) {
        console.error('Search error:', error)
        setResults([])
        setTotalFound(0)
      } finally {
        setIsLoading(false)
      }
    }, 300) // Debounce search by 300ms

    return () => clearTimeout(searchTimeout)
  }, [query])

  const handleResultClick = (result: SearchResult) => {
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
  }, {} as Record<string, SearchResult[]>)

  return (
    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
      {isLoading ? (
        <div className="p-4 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400 mr-2" />
          <span className="text-sm text-gray-600">Searching...</span>
        </div>
      ) : results.length === 0 ? (
        <div className="p-4 text-center">
          <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">No results found for "{query}"</p>
          <p className="text-xs text-gray-500 mt-1">Try searching by ID, location, or status</p>
        </div>
      ) : (
        <div className="py-2">
          {/* Search Header */}
          <div className="px-4 py-2 border-b border-gray-100">
            <p className="text-xs text-gray-500 font-medium">
              Found {totalFound} result{totalFound !== 1 ? 's' : ''} for "{query}"
            </p>
          </div>

          {/* Results by Category */}
          {Object.entries(groupedResults).map(([type, typeResults]) => {
            const config = typeConfig[type as keyof typeof typeConfig]
            const Icon = config.icon

            return (
              <div key={type} className="border-b border-gray-50 last:border-b-0">
                <div className="px-4 py-2 bg-gray-50">
                  <div className="flex items-center gap-2">
                    <div className={`p-1 rounded ${config.bgColor}`}>
                      <Icon className={`h-3 w-3 ${config.color}`} />
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      {config.label} ({typeResults.length})
                    </span>
                  </div>
                </div>
                
                {typeResults.map((result) => (
                  <div
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleResultClick(result)}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-b-0 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${config.bgColor}`}>
                            <Icon className={`h-4 w-4 ${config.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {result.title}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {result.subtitle}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 ml-4">
                        <div className="text-right">
                          <Badge 
                            variant="secondary" 
                            className={`text-xs ${getStatusColor(result.status, result.type)}`}
                          >
                            {result.status}
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {result.date}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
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