"use client"

import { useState, useEffect, useCallback, useRef, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import AdminLayout from "@/components/layout/admin-layout"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import {
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  UserPlus,
  RefreshCw,
  Mail,
  Phone,
  Building,
  Calendar,
  User,
  MapPin,
  Download,
  FileText,
  AlertTriangle,
  DollarSign,
  Package,
  TrendingUp,
  Users,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react"

interface CustomerOrganizationSummary {
  id: number
  name: string
  slug: string | null
  status: string
  created_at: string
  updated_at: string
}

interface CustomerPrimaryUserSummary {
  id: number
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
}

interface Customer {
  id: number
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
  status: 'active' | 'inactive' | 'suspended'
  address?: string
  city?: string
  state?: string
  zip?: string
  total_quotes: number
  total_orders: number
  total_spent: number
  avg_order_value: number
  last_order_date?: string
  last_login?: string
  created_at: string
  updated_at: string
  customer_type: 'individual' | 'business'
  credit_limit?: number
  payment_method?: string
  organization_id?: number
  organization_name?: string
  organization?: CustomerOrganizationSummary
  primary_user?: CustomerPrimaryUserSummary
}

function customerRowKey(c: Customer): string {
  return c.organization_id != null ? `org-${c.organization_id}-user-${c.id}` : `user-${c.id}`
}

function AdminCustomersPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteIds, setDeleteIds] = useState<number[]>([])
  const [deleteMode, setDeleteMode] = useState<"single" | "bulk">("bulk")
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState(() => searchParams?.get("search") ?? "")
  /** Debounced value used for API/URL - avoids request per keystroke and prevents count flicker (507→49→37→2) */
  const [searchApplied, setSearchApplied] = useState(() => searchParams?.get("search") ?? "")
  const [statusFilter, setStatusFilter] = useState(() => searchParams?.get("status") ?? "all")
  const [customerTypeFilter, setCustomerTypeFilter] = useState(() => searchParams?.get("customer_type") ?? "all")
  const [currentPage, setCurrentPage] = useState(() => {
    const p = searchParams?.get("page")
    return p ? Math.max(1, parseInt(p, 10)) : 1
  })
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fetchAbortRef = useRef<AbortController | null>(null)

  const itemsPerPage = 20
  const totalPages = Math.ceil(totalCustomers / itemsPerPage)

  const toggleCustomerRowSelected = (key: string) => {
    setSelectedRowKeys((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]))
  }
  const clearSelectedCustomers = () => setSelectedRowKeys([])

  const openBulkDelete = () => {
    if (selectedRowKeys.length === 0) return
    setDeleteMode("bulk")
    const selectedRows = customers.filter((c) => selectedRowKeys.includes(customerRowKey(c)))
    setDeleteIds([...new Set(selectedRows.map((c) => c.id))])
    setDeleteDialogOpen(true)
  }

  const openSingleDelete = (id: number) => {
    setDeleteMode("single")
    setDeleteIds([id])
    setDeleteDialogOpen(true)
  }

  const updateUrlParams = useCallback((params: { search?: string | null; status?: string | null; customer_type?: string | null; page?: number }) => {
    const next = new URLSearchParams(searchParams?.toString() ?? "")
    if (params.search !== undefined) {
      if (params.search == null || params.search === "") next.delete("search")
      else next.set("search", params.search)
    }
    if (params.status !== undefined) {
      if (params.status == null || params.status === "all") next.delete("status")
      else next.set("status", params.status)
    }
    if (params.customer_type !== undefined) {
      if (params.customer_type == null || params.customer_type === "all") next.delete("customer_type")
      else next.set("customer_type", params.customer_type)
    }
    if (params.page !== undefined) {
      if (params.page <= 1) next.delete("page")
      else next.set("page", String(params.page))
    }
    const q = next.toString()
    router.push(`/admin/customers${q ? `?${q}` : ""}`, { scroll: false })
  }, [router, searchParams])

  // Debounce search: update searchApplied and URL after user stops typing (avoids 507→49→37→2 flicker)
  const SEARCH_DEBOUNCE_MS = 400
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current)
      searchDebounceRef.current = null
    }
    if (searchTerm === searchApplied) return
    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null
      setSearchApplied(searchTerm)
      updateUrlParams({ search: searchTerm || null, page: 1 })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    }
  }, [searchTerm])

  // Fetch customers when applied search/filters/page change. AbortController prevents stale responses.
  useEffect(() => {
    fetchAbortRef.current?.abort()
    const controller = new AbortController()
    fetchAbortRef.current = controller

    const load = async () => {
      try {
        setLoading(true)
        setError(null)

        const params = new URLSearchParams({
          limit: itemsPerPage.toString(),
          offset: ((currentPage - 1) * itemsPerPage).toString(),
          sort_by: 'created_at',
          sort_order: 'desc',
          _t: Date.now().toString(),
        })
        if (searchApplied) params.append('search', searchApplied)
        if (statusFilter !== 'all') params.append('status', statusFilter)
        if (customerTypeFilter !== 'all') params.append('customer_type', customerTypeFilter)

        const response = await fetch(`/api/admin/customers?${params}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        const data = await response.json()

        if (controller.signal.aborted) return
        if (!data.success) {
          throw new Error(data.error || 'Failed to fetch customers')
        }
        setCustomers(data.customers || [])
        setTotalCustomers(data.total || 0)
      } catch (err) {
        if (controller.signal.aborted) return
        const errorMessage = err instanceof Error ? err.message : 'An error occurred'
        setError(errorMessage)
        console.error('Failed to load customers:', err)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    load()
    return () => {
      controller.abort()
    }
  }, [statusFilter, customerTypeFilter, searchApplied, currentPage])

  useEffect(() => {
    loadStats()
  }, [])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams({
        limit: itemsPerPage.toString(),
        offset: ((currentPage - 1) * itemsPerPage).toString(),
        sort_by: 'created_at',
        sort_order: 'desc',
        _t: Date.now().toString(),
      })
      if (searchTerm) params.append('search', searchTerm)
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (customerTypeFilter !== 'all') params.append('customer_type', customerTypeFilter)

      const response = await fetch(`/api/admin/customers?${params}`, { cache: 'no-store' })
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch customers')
      }
      setCustomers(data.customers || [])
      setTotalCustomers(data.total || 0)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Failed to load customers:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const response = await fetch(`/api/admin/customers?stats=true&_t=${Date.now()}`, { cache: 'no-store' })
      const data = await response.json()

      if (data.success) {
        setStats(data.stats)
      }
    } catch (err) {
      console.error('Failed to load stats:', err)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'inactive': return 'bg-gray-100 text-gray-800'
      case 'suspended': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getCustomerTypeColor = (type: string) => {
    switch (type) {
      case 'business': return 'bg-blue-100 text-blue-800'
      case 'individual': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatCurrency = (amount: number) => `$${amount.toLocaleString()}`
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString()

  const clearFilters = () => {
    setSearchTerm("")
    setSearchApplied("")
    setStatusFilter("all")
    setCustomerTypeFilter("all")
    setCurrentPage(1)
    router.push("/admin/customers", { scroll: false })
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
    // URL and API update after debounce in useEffect
  }

  const handleStatusChange = (value: string) => {
    setStatusFilter(value)
    setCurrentPage(1)
    updateUrlParams({ status: value === "all" ? null : value, page: 1 })
  }

  const handleCustomerTypeChange = (value: string) => {
    setCustomerTypeFilter(value)
    setCurrentPage(1)
    updateUrlParams({ customer_type: value === "all" ? null : value, page: 1 })
  }

  // Pagination helper functions
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
      updateUrlParams({ page })
    }
  }

  const goToFirstPage = () => goToPage(1)
  const goToLastPage = () => goToPage(totalPages)
  const goToPreviousPage = () => goToPage(currentPage - 1)
  const goToNextPage = () => goToPage(currentPage + 1)

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = []
    const maxVisiblePages = 5

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      const startPage = Math.max(1, currentPage - 2)
      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i)
      }
    }

    return pages
  }

  // Since filtering is now done server-side, customers array is already filtered
  const filteredCustomers = customers

  return (
    <AdminLayout currentPage="customers">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={deleteMode === "bulk" ? `Delete ${deleteIds.length} customer(s)?` : "Delete customer?"}
          description="This will soft-delete (hide) the customer(s) and their organization users."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            if (deleteIds.length === 0) return
            if (deleteMode === "bulk") {
              const res = await fetch("/api/admin/customers/bulk-delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: deleteIds }),
              })
              const data = await res.json()
              if (!res.ok || !data.success) {
                toast({ title: "Delete failed", description: data?.error || "Failed to delete customers", variant: "destructive" })
                return
              }
              toast({ title: "Deleted", description: `${deleteIds.length} customer(s) deleted.` })
            } else {
              const id = deleteIds[0]
              const res = await fetch(`/api/admin/customers/${id}`, { method: "DELETE" })
              const data = await res.json()
              if (!res.ok || !data.success) {
                toast({ title: "Delete failed", description: data?.error || "Failed to delete customer", variant: "destructive" })
                return
              }
              toast({ title: "Deleted", description: "Customer deleted." })
            }
            clearSelectedCustomers()
            setDeleteIds([])
            await loadCustomers()
          }}
        />
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
            <p className="text-gray-600 mt-1">
              Organizations (one row per account) with primary contact details and activity
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => loadCustomers()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => router.push('/admin/quote-request')}>
              <FileText className="h-4 w-4 mr-2" />
              New Quote
            </Button>
            <Button onClick={() => router.push('/admin/customers/new')}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Customer
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Organizations</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.total_customers || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active accounts</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.active_customers || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <DollarSign className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.total_revenue || 0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Package className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.avg_order_value || 0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search org name, slug, contact name, email, company..."
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
              <Select value={customerTypeFilter} onValueChange={handleCustomerTypeChange}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                </SelectContent>
              </Select>
              {(searchTerm || statusFilter !== "all" || customerTypeFilter !== "all") && (
                <Button variant="outline" onClick={clearFilters} className="flex items-center gap-2">
                  Clear Filters
                </Button>
              )}
            </div>
            {(searchTerm || statusFilter !== "all" || customerTypeFilter !== "all") && (
              <p className="text-sm text-gray-600 mt-3">
                Showing {totalCustomers} result{totalCustomers !== 1 ? "s" : ""}
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` · status: ${statusFilter}`}
                {customerTypeFilter !== "all" && ` · type: ${customerTypeFilter}`}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Customers Table */}
        <Card>
          <CardHeader>
            <CardTitle>Customers ({totalCustomers})</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedRowKeys.length > 0 && (
              <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 flex items-center justify-between">
                <div className="text-sm font-medium text-blue-900">
                  {selectedRowKeys.length} customers selected
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-red-200 text-red-700 hover:bg-red-50"
                    onClick={openBulkDelete}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete selected
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearSelectedCustomers}>
                    <X className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </div>
            )}
            {error && (
              <div className="text-center py-8">
                <p className="text-red-600 mb-4">{error}</p>
                <Button onClick={loadCustomers} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            )}
            {!error && loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse flex space-x-4">
                    <div className="rounded-full bg-gray-200 h-10 w-10"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : !error && filteredCustomers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No customers found</p>
                <Button onClick={loadCustomers} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            ) : !error ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600 uppercase tracking-wide">
                      <th className="py-2 px-3 text-left w-[36px]">
                        <input
                          type="checkbox"
                          checked={filteredCustomers.length > 0 && selectedRowKeys.length === filteredCustomers.length}
                          onChange={() => {
                            if (selectedRowKeys.length === filteredCustomers.length) clearSelectedCustomers()
                            else setSelectedRowKeys(filteredCustomers.map((c) => customerRowKey(c)))
                          }}
                        />
                      </th>
                      <th className="py-2 px-3 text-left">Organization</th>
                      <th className="py-2 px-3 text-left">Contact</th>
                      <th className="py-2 px-3 text-left">Address</th>
                      <th className="py-2 px-3 text-right">Quotes / Orders</th>
                      <th className="py-2 px-3 text-right">Spend</th>
                      <th className="py-2 px-3 text-right">Joined</th>
                      <th className="py-2 px-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => {
                      const fullAddressParts = [
                        customer.address,
                        [customer.city, customer.state].filter(Boolean).join(", "),
                        customer.zip,
                      ].filter(Boolean)
                      const fullAddress = fullAddressParts.join(" · ")

                      return (
                        <tr key={customerRowKey(customer)} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-3 px-3 align-top">
                            <input
                              type="checkbox"
                              checked={selectedRowKeys.includes(customerRowKey(customer))}
                              onChange={() => toggleCustomerRowSelected(customerRowKey(customer))}
                            />
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-center space-x-3">
                              <div className="h-9 w-9 bg-blue-100 rounded-full flex items-center justify-center">
                                <Building className="h-4 w-4 text-blue-600" />
                              </div>
                              <div>
                                <div className="flex items-center space-x-2 flex-wrap">
                                  <span className="font-semibold text-gray-900">
                                    {customer.organization?.name ?? customer.organization_name ?? "—"}
                                  </span>
                                  {customer.organization?.slug ? (
                                    <span className="text-xs text-gray-400 font-normal">@{customer.organization.slug}</span>
                                  ) : null}
                                  <Badge className={getCustomerTypeColor(customer.customer_type)}>
                                    {customer.customer_type}
                                  </Badge>
                                  <Badge className={getStatusColor(customer.status)}>
                                    {customer.status}
                                  </Badge>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  ID {customer.organization_id ?? customer.organization?.id ?? "—"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="space-y-1 text-xs text-gray-700">
                              <div className="flex items-center">
                                <Mail className="h-3 w-3 mr-1 text-gray-400 shrink-0" />
                                <span className="truncate">{customer.email}</span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-3 w-3 mr-1 text-gray-400 shrink-0" />
                                <span>{customer.phone || "—"}</span>
                              </div>
                              {customer.first_name && customer.last_name && (
                                <div className="flex items-center">
                                  <User className="h-3 w-3 mr-1 text-gray-400 shrink-0" />
                                  <span>{customer.first_name} {customer.last_name}</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-start text-xs text-gray-700">
                              <MapPin className="h-3 w-3 mr-1 mt-0.5 text-gray-400" />
                              <span>{fullAddress || "—"}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-right text-xs">
                            <div className="font-medium text-gray-900">{customer.total_quotes} quotes</div>
                            <div className="text-gray-500">{customer.total_orders} orders</div>
                          </td>
                          <td className="py-3 px-3 align-top text-right text-xs">
                            <div className="font-medium text-gray-900">{formatCurrency(customer.total_spent)}</div>
                            <div className="text-gray-500">Avg {formatCurrency(customer.avg_order_value)}</div>
                          </td>
                          <td className="py-3 px-3 align-top text-right text-xs">
                            <div className="text-gray-500">Joined</div>
                            <div className="font-medium text-gray-900">{formatDate(customer.created_at)}</div>
                          </td>
                          <td className="py-3 px-3 align-top text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push("/admin/customers/" + (customer.organization_id ?? customer.organization?.id ?? customer.id))}
                                title="View"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openSingleDelete(customer.id)}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Pagination */}
        {!error && totalPages > 1 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm text-gray-700">
                  <span>
                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalCustomers)} of {totalCustomers} customers
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {/* First Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToFirstPage}
                    disabled={currentPage === 1}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>

                  {/* Previous Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  {/* Page Numbers */}
                  <div className="flex items-center space-x-1">
                    {getPageNumbers().map((page) => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(page)}
                        className="h-8 w-8 p-0"
                      >
                        {page}
                      </Button>
                    ))}
                  </div>

                  {/* Next Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>

                  {/* Last Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToLastPage}
                    disabled={currentPage === totalPages}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  )
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="text-gray-500">Loading customers...</div></div>}>
      <AdminCustomersPageContent />
    </Suspense>
  )
}