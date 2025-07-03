"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
import {
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Download,
  RefreshCw,
  Calendar,
  MapPin,
  Car,
  User,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Settings,
  Mail,
  Phone,
  Building,
} from "lucide-react"
import { useRouter } from "next/navigation"

interface AdminQuote {
  id: number
  quote_id: string
  user_id: number
  status: 'requested' | 'sent' | 'accepted' | 'rejected'
  
  pickup_address: string
  pickup_city: string
  pickup_state: string
  pickup_zip: string
  pickup_contact_name?: string
  pickup_contact_phone?: string
  
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_zip: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  
  price_per_vehicle?: number
  total_price?: number
  valid_until?: string
  
  special_instructions?: string
  internal_notes?: string
  
  requested_at: string
  sent_at?: string
  responded_at?: string
  created_at: string
  updated_at: string
  
  vehicles?: any[]
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
}

interface QuoteStats {
  total_quotes: number
  pending_quotes: number
  sent_quotes: number
  accepted_quotes: number
  rejected_quotes: number
  total_revenue: number
  avg_quote_value: number
  quotes_this_month: number
  revenue_this_month: number
}

export default function AdminQuotesPage() {
  const [quotes, setQuotes] = useState<AdminQuote[]>([])
  const [stats, setStats] = useState<QuoteStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedQuotes, setSelectedQuotes] = useState<number[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [sortBy, setSortBy] = useState("created_at")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [totalQuotes, setTotalQuotes] = useState(0)
  const router = useRouter()

  const itemsPerPage = 20

  // Load quotes and stats
  useEffect(() => {
    loadQuotes()
    loadStats()
  }, [statusFilter, searchTerm, sortBy, sortOrder, currentPage])

  const loadQuotes = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        limit: itemsPerPage.toString(),
        offset: ((currentPage - 1) * itemsPerPage).toString(),
        sort_by: sortBy,
        sort_order: sortOrder
      })

      if (statusFilter !== 'all') {
        params.append('status', statusFilter)
      }
      if (searchTerm) {
        params.append('search', searchTerm)
      }

      const response = await fetch(`/api/admin/quotes?${params}`)
      const result = await response.json()

      if (result.success) {
        setQuotes(result.quotes)
        setTotalQuotes(result.total)
      }
    } catch (error) {
      console.error('Failed to load quotes:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const response = await fetch('/api/admin/quotes?stats=true')
      const result = await response.json()
      if (result.success) {
        setStats(result.stats)
      }
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleSelectQuote = (quoteId: number) => {
    setSelectedQuotes(prev => 
      prev.includes(quoteId) 
        ? prev.filter(id => id !== quoteId)
        : [...prev, quoteId]
    )
  }

  const handleSelectAll = () => {
    setSelectedQuotes(
      selectedQuotes.length === quotes.length 
        ? [] 
        : quotes.map(q => q.id)
    )
  }

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedQuotes.length === 0) return

    try {
      const response = await fetch('/api/admin/quotes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk_update_status',
          quote_ids: selectedQuotes,
          status
        })
      })

      const result = await response.json()
      if (result.success) {
        setSelectedQuotes([])
        loadQuotes()
        loadStats()
      }
    } catch (error) {
      console.error('Bulk update failed:', error)
    }
  }

  const handleDeleteQuote = async (quoteId: number) => {
    if (!confirm('Are you sure you want to delete this quote? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        loadQuotes()
        loadStats()
      }
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
        return "bg-orange-100 text-orange-800"
      case "sent":
        return "bg-blue-100 text-blue-800"
      case "accepted":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "requested":
        return <Clock className="h-4 w-4" />
      case "sent":
        return <FileText className="h-4 w-4" />
      case "accepted":
        return <CheckCircle className="h-4 w-4" />
      case "rejected":
        return <XCircle className="h-4 w-4" />
      default:
        return <AlertCircle className="h-4 w-4" />
    }
  }

  const formatCurrency = (amount?: number) => {
    return amount ? `$${amount.toLocaleString()}` : 'Pending'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) return <ArrowUpDown className="h-4 w-4 text-gray-400" />
    return sortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
  }

  const totalPages = Math.ceil(totalQuotes / itemsPerPage)

  return (
    <AdminLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Quotes Management</h1>
            <p className="text-gray-600 mt-1">Manage and track all customer quote requests</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={loadQuotes}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Quotes</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total_quotes}</p>
                    <p className="text-xs text-gray-500 mt-1">{stats.quotes_this_month} this month</p>
                  </div>
                  <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Pending Quotes</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.pending_quotes}</p>
                    <p className="text-xs text-gray-500 mt-1">Need attention</p>
                  </div>
                  <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Clock className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total_revenue)}</p>
                    <p className="text-xs text-gray-500 mt-1">{formatCurrency(stats.revenue_this_month)} this month</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Acceptance Rate</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.total_quotes > 0 ? Math.round((stats.accepted_quotes / stats.total_quotes) * 100) : 0}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{stats.accepted_quotes} accepted</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters and Actions */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by quote ID, customer, email, route..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="requested">Requested</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              {/* Bulk Actions */}
              {selectedQuotes.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    {selectedQuotes.length} selected
                  </span>
                  <Select onValueChange={handleBulkStatusUpdate}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Set Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sent">Mark as Sent</SelectItem>
                      <SelectItem value="accepted">Accept</SelectItem>
                      <SelectItem value="rejected">Reject</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quotes Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Quotes ({totalQuotes})</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages}
                </span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="w-8 py-3 px-6">
                      <Checkbox 
                        checked={selectedQuotes.length === quotes.length && quotes.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="text-left py-3 px-6">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => toggleSort('quote_id')}
                        className="font-medium text-gray-500 uppercase tracking-wider text-xs hover:text-gray-700"
                      >
                        Quote ID
                        <SortIcon field="quote_id" />
                      </Button>
                    </th>
                    <th className="text-left py-3 px-6">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => toggleSort('created_at')}
                        className="font-medium text-gray-500 uppercase tracking-wider text-xs hover:text-gray-700"
                      >
                        Customer
                        <SortIcon field="created_at" />
                      </Button>
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Route
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vehicles
                    </th>
                    <th className="text-left py-3 px-6">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => toggleSort('status')}
                        className="font-medium text-gray-500 uppercase tracking-wider text-xs hover:text-gray-700"
                      >
                        Status
                        <SortIcon field="status" />
                      </Button>
                    </th>
                    <th className="text-left py-3 px-6">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => toggleSort('total_price')}
                        className="font-medium text-gray-500 uppercase tracking-wider text-xs hover:text-gray-700"
                      >
                        Amount
                        <SortIcon field="total_price" />
                      </Button>
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={`loading-${index}`} className="h-16">
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 w-4 bg-gray-200 rounded"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 bg-gray-200 rounded w-24"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 bg-gray-200 rounded w-32"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 bg-gray-200 rounded w-40"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 bg-gray-200 rounded w-16"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-6 bg-gray-200 rounded w-20"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-4 bg-gray-200 rounded w-16"></div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse h-8 bg-gray-200 rounded w-24"></div>
                        </td>
                      </tr>
                    ))
                  ) : quotes.map((quote) => (
                    <tr key={quote.id} className="hover:bg-gray-50">
                      <td className="py-3 px-6">
                        <Checkbox 
                          checked={selectedQuotes.includes(quote.id)}
                          onCheckedChange={() => handleSelectQuote(quote.id)}
                        />
                      </td>
                      <td className="py-3 px-6">
                        <div>
                          <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer">
                            {quote.quote_id}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatDate(quote.created_at)}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {quote.customer?.first_name} {quote.customer?.last_name}
                          </p>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <Mail className="h-3 w-3" />
                            <span>{quote.customer?.email}</span>
                          </div>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <Building className="h-3 w-3" />
                            <span>{quote.customer?.company}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-1">
                          <div className="flex items-center text-sm text-gray-600">
                            <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                            <span className="truncate max-w-[200px]">
                              {quote.pickup_city}, {quote.pickup_state} → {quote.delivery_city}, {quote.delivery_state}
                            </span>
                          </div>
                          {quote.pickup_contact_name && (
                            <div className="flex items-center text-xs text-gray-500">
                              <User className="h-3 w-3 mr-1" />
                              <span>{quote.pickup_contact_name}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center text-sm text-gray-900">
                          <Car className="h-4 w-4 mr-1 text-gray-400" />
                          {quote.vehicles?.length || 0} vehicle{(quote.vehicles?.length || 0) !== 1 ? 's' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <Badge className={`${getStatusColor(quote.status)} flex items-center space-x-1`}>
                          {getStatusIcon(quote.status)}
                          <span className="capitalize">{quote.status}</span>
                        </Badge>
                      </td>
                      <td className="py-3 px-6">
                        <div className="text-sm text-gray-900">
                          {formatCurrency(quote.total_price)}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/admin/quotes/${quote.id}`)}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteQuote(quote.id)}
                            title="Delete Quote"
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
                <div className="text-sm text-gray-700">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalQuotes)} of {totalQuotes} quotes
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!loading && quotes.length === 0 && (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
                <p className="text-gray-500">
                  {searchTerm || statusFilter !== 'all' 
                    ? 'Try adjusting your search or filter criteria.'
                    : 'No quotes have been created yet.'
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}