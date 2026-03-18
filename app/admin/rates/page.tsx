"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/admin-layout"
import { useAdminRates, useRateStats, type AdminRate } from "@/lib/api/admin-rates"
import { UploadRatesModal } from "@/components/admin/upload-rates-modal"
import { AddRateModal } from "@/components/admin/add-rate-modal"
import { EditRateModal } from "@/components/admin/edit-rate-modal"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import {
  Search,
  MapPin,
  Eye,
  Package,
  X,
  CheckCircle,
  AlertCircle,
  XCircle,
  TrendingUp,
  Clock,
  Target,
  Zap,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react"

function getStatusColorClass(status: string) {
  switch (status) {
    case "active":
      return "bg-green-100 text-green-800 border-green-200"
    case "expiring_soon":
      return "bg-orange-100 text-orange-800 border-orange-200"
    case "expired":
      return "bg-gray-100 text-gray-800 border-gray-200"
    default:
      return "bg-gray-100 text-gray-800 border-gray-200"
  }
}

function getSourceLabel(source: string): string {
  const s = String(source || "").toUpperCase()
  if (s === "QUOTE" || s === "CUSTOMER RFQ" || s === "CARRIER QUOTE") return "Quote Request"
  if (s === "PRICE_SHEET" || s === "PRICE SHEET") return "Price Sheet"
  if (s === "MANUAL_UPLOAD" || s === "MANUAL ENTRY") return "Manual Entry"
  return source || "—"
}

function getValidUntilDisplay(validUntil: string | null, daysLeft: number | null) {
  if (!validUntil) return { text: "No expiry", daysText: "—", isUrgent: false }
  if (daysLeft === null || daysLeft < 0) return { text: new Date(validUntil).toLocaleDateString(), daysText: "Expired", isUrgent: true }
  if (daysLeft === 0) return { text: new Date(validUntil).toLocaleDateString(), daysText: "Expires today", isUrgent: true }
  if (daysLeft === 1) return { text: new Date(validUntil).toLocaleDateString(), daysText: "1 day left", isUrgent: true }
  return {
    text: new Date(validUntil).toLocaleDateString(),
    daysText: `${daysLeft} days left`,
    isUrgent: daysLeft <= 7,
  }
}

function AdminRatesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const initialFilters = {
    page: parseInt(searchParams?.get("page") || "1", 10),
    limit: parseInt(searchParams?.get("limit") || "10", 10),
    search: searchParams?.get("search") || "",
    status: searchParams?.get("status") || "all",
    carrier_id: searchParams?.get("carrier") || "",
    route: searchParams?.get("route") || "",
  }

  const { rates, pagination, counts, loading, error, updateFilters, goToPage, clearFilters: apiClearFilters, refresh } = useAdminRates(initialFilters)
  const { stats, loading: statsLoading, error: statsError, refresh: refreshStats } = useRateStats()

  const [searchTerm, setSearchTerm] = useState(initialFilters.search)
  const [statusFilter, setStatusFilter] = useState(initialFilters.status)
  const [carrierFilter, setCarrierFilter] = useState(initialFilters.carrier_id)
  const [routeFilter, setRouteFilter] = useState(initialFilters.route)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showAddRateModal, setShowAddRateModal] = useState(false)
  const [rateToEdit, setRateToEdit] = useState<AdminRate | null>(null)
  const [selectedRates, setSelectedRates] = useState<string[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteIds, setDeleteIds] = useState<string[]>([])
  const [deleteMode, setDeleteMode] = useState<"single" | "bulk">("bulk")

  // Use filtered counts from list API when available (matches search/carrier/route); else use global stats
  const filterCounts = {
    all: counts?.all ?? pagination?.total_items ?? rates.length,
    active: counts?.active ?? stats?.active_rates ?? 0,
    expiring_soon: counts?.expiring_soon ?? stats?.expiring_soon_rates ?? 0,
    expired: counts?.expired ?? stats?.expired_rates ?? 0,
  }

  const uniqueCarriers = Array.from(new Set(rates.map((r) => r.carrier.name))).filter(Boolean).sort()
  const uniqueRoutes = Array.from(new Set(rates.map((r) => `${r.route.from} → ${r.route.to}`))).sort()

  const toggleRateSelected = (id: string) => {
    setSelectedRates((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }
  const clearSelectedRates = () => setSelectedRates([])

  const openBulkDelete = () => {
    if (selectedRates.length === 0) return
    setDeleteMode("bulk")
    setDeleteIds(selectedRates)
    setDeleteOpen(true)
  }

  const openSingleDelete = (id: string) => {
    setDeleteMode("single")
    setDeleteIds([id])
    setDeleteOpen(true)
  }

  const updateUrlParams = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams?.toString() || "")
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") params.delete(key)
      else params.set(key, String(value))
    })
    router.replace(`/admin/rates?${params.toString()}`, { scroll: false })
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    updateFilters({ search: term, page: 1 })
    updateUrlParams({ search: term || null, page: 1 })
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    updateFilters({ status: status === "all" ? undefined : status, page: 1 })
    updateUrlParams({ status, page: 1 })
  }

  const handleCarrierFilter = (carrier: string) => {
    setCarrierFilter(carrier)
    updateFilters({ carrier_id: carrier || undefined, page: 1 })
    updateUrlParams({ carrier: carrier || null, page: 1 })
  }

  const handleRouteFilter = (route: string) => {
    setRouteFilter(route)
    updateFilters({ route: route || undefined, page: 1 })
    updateUrlParams({ route: route || null, page: 1 })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCarrierFilter("")
    setRouteFilter("")
    apiClearFilters()
    updateUrlParams({ search: null, status: null, carrier: null, route: null, page: 1 })
  }

  const handlePageChange = (page: number) => {
    goToPage(page)
    updateUrlParams({ page })
  }

  const handlePageSizeChange = (size: number) => {
    updateFilters({ page: 1, limit: size })
    updateUrlParams({ page: 1, limit: size })
  }

  const hasFilters = searchTerm || statusFilter !== "all" || carrierFilter || routeFilter

  if (error && !loading) {
    return (
      <DashboardLayout currentPage="rates">
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-gray-500 mb-4">{error}</p>
              <Button onClick={refresh} className="bg-blue-600 hover:bg-blue-700 text-white">
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="rates">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={deleteMode === "bulk" ? `Delete ${deleteIds.length} rate(s)?` : "Delete rate?"}
          description="This will soft-delete (hide) the selected rate(s)."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            if (deleteIds.length === 0) return
            if (deleteMode === "bulk") {
              const res = await fetch("/api/admin/rates/bulk-delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: deleteIds }),
              })
              const data = await res.json()
              if (!res.ok || !data.success) {
                toast({ title: "Delete failed", description: data?.error || "Failed to delete rates", variant: "destructive" })
                return
              }
              toast({ title: "Deleted", description: `${deleteIds.length} rate(s) deleted.` })
            } else {
              const id = deleteIds[0]
              const res = await fetch(`/api/admin/rates/${id}`, { method: "DELETE" })
              const data = await res.json()
              if (!res.ok || !data.success) {
                toast({ title: "Delete failed", description: data?.error || "Failed to delete rate", variant: "destructive" })
                return
              }
              toast({ title: "Deleted", description: "Rate deleted." })
            }
            clearSelectedRates()
            setDeleteIds([])
            refresh()
            refreshStats()
          }}
        />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
            <p className="text-gray-600 mt-1">Manage carrier rates and pricing intelligence</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="bg-transparent" onClick={() => setShowAddRateModal(true)}>
              Add Rate
            </Button>
            <Button variant="outline" className="bg-transparent" onClick={() => setShowUploadModal(true)}>
              Upload Rates
            </Button>
          </div>
        </div>

        <AddRateModal
          isOpen={showAddRateModal}
          onClose={() => setShowAddRateModal(false)}
          onSaved={() => {
            refresh()
            refreshStats()
          }}
        />

        <UploadRatesModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onUploaded={() => {
            refresh()
            refreshStats()
          }}
        />

        <EditRateModal
          open={!!rateToEdit}
          onOpenChange={(open) => !open && setRateToEdit(null)}
          rate={rateToEdit ? { id: rateToEdit.id, base_price: rateToEdit.base_price, fuel_surcharge: rateToEdit.fuel_surcharge ?? undefined, route: rateToEdit.route, vehicle_type: rateToEdit.vehicle_type ?? undefined } : null}
          onSaved={() => { refresh(); refreshStats(); setRateToEdit(null) }}
        />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Rates</p>
                  {statsLoading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600 mt-1" /> : <p className="text-2xl font-bold text-gray-900">{stats?.active_rates ?? 0}</p>}
                  <p className="text-xs text-gray-500 mt-1">Available now</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Fresh Quotes</p>
                  {statsLoading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600 mt-1" /> : <p className="text-2xl font-bold text-gray-900">{stats?.fresh_quotes ?? 0}</p>}
                  <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Zap className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Response Time</p>
                  {statsLoading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600 mt-1" /> : <p className="text-2xl font-bold text-gray-900">{stats?.avg_response_time ?? 0}hrs</p>}
                  <p className="text-xs text-gray-500 mt-1">Target: 2hrs</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Success Rate</p>
                  {statsLoading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600 mt-1" /> : <p className="text-2xl font-bold text-gray-900">{stats?.success_rate ?? 0}%</p>}
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Target className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="card">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: filterCounts.all, icon: Package },
                { key: "active", label: "Active", count: filterCounts.active, icon: CheckCircle },
                { key: "expiring_soon", label: "Expiring Soon", count: filterCounts.expiring_soon, icon: AlertCircle },
                { key: "expired", label: "Expired", count: filterCounts.expired, icon: XCircle },
              ].map(({ key, label, count, icon: Icon }) => (
                <Button
                  key={key}
                  variant="outline"
                  size="sm"
                  onClick={() => handleStatusFilter(key)}
                  disabled={loading}
                  className={`flex items-center space-x-2 ${statusFilter === key ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  <Badge variant="secondary" className="ml-1">{count}</Badge>
                </Button>
              ))}
            </div>
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by Rate ID, carrier, route, vehicle type, or equipment..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchTerm && (
                    <button type="button" onClick={() => handleSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" aria-label="Clear search">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="Filter by carrier"
                  value={carrierFilter}
                  onChange={(e) => handleCarrierFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  disabled={loading}
                >
                  <option value="">All Carriers</option>
                  {uniqueCarriers.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by route"
                  value={routeFilter}
                  onChange={(e) => handleRouteFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  disabled={loading}
                >
                  <option value="">All Routes</option>
                  {uniqueRoutes.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {hasFilters && (
                  <Button variant="outline" onClick={clearFilters} disabled={loading} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
            {hasFilters && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {pagination?.total_items ?? rates.length} rates
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {carrierFilter && ` from "${carrierFilter}"`}
                {routeFilter && ` for route "${routeFilter}"`}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="card">
          <CardHeader className="pb-2">
            <CardTitle>Rates {!loading && pagination ? `(${pagination.total_items})` : ""}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {selectedRates.length > 0 && (
              <div className="p-4 border-b border-gray-200 bg-blue-50 flex items-center justify-between">
                <div className="text-sm font-medium text-blue-900">{selectedRates.length} rates selected</div>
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
                  <Button variant="outline" size="sm" onClick={clearSelectedRates}>
                    <X className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </div>
            )}
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : rates.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No rates found</h3>
                <p className="text-gray-500 mb-4">
                  {hasFilters ? "Try adjusting your search or filters." : "Rates will appear here as they are added."}
                </p>
                {hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}><X className="h-4 w-4 mr-2" />Clear Filters</Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setShowUploadModal(true)}>Upload Rates</Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1280px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap w-[36px]">
                        <input
                          type="checkbox"
                          checked={rates.length > 0 && selectedRates.length === rates.length}
                          onChange={() => {
                            if (selectedRates.length === rates.length) clearSelectedRates()
                            else setSelectedRates(rates.map((r) => r.id))
                          }}
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Rate ID</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Carrier</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Route</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Vehicle Type</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Equipment</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Price</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Valid Until</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Source</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Status</th>
                      <th className="relative py-3 px-6"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rates.map((rate) => {
                      const validInfo = getValidUntilDisplay(rate.valid_until, rate.days_left)
                      return (
                        <tr key={rate.id} className="hover:bg-gray-50">
                          <td className="py-3 px-6">
                            <input
                              type="checkbox"
                              checked={selectedRates.includes(rate.id)}
                              onChange={() => toggleRateSelected(rate.id)}
                            />
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-blue-600 leading-tight">{rate.rate_id}</span>
                              <span className="text-xs text-gray-400 mt-0.5">{new Date(rate.received_at).toLocaleDateString()}</span>
                            </div>
                          </td>
                          <td className="py-3 px-6 min-w-[140px] whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">{rate.carrier.name}</span>
                          </td>
                          <td className="py-3 px-6 whitespace-nowrap">
                            <span className="text-sm text-gray-600">{rate.route.from} → {rate.route.to}</span>
                          </td>
                          <td className="py-3 px-6 min-w-[100px] whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">
                              {((rate as AdminRate & { vehicleType?: string | null }).vehicle_type ?? (rate as AdminRate & { vehicleType?: string | null }).vehicleType ?? (rate.vehicle ? `${rate.vehicle.year} ${rate.vehicle.make} ${rate.vehicle.model}` : null)) || "—"}
                            </span>
                          </td>
                          <td className="py-3 px-6 min-w-[90px] whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">{rate.equipment || "—"}</span>
                          </td>
                          <td className="py-3 px-6 whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">${rate.price.toLocaleString()}</span>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex flex-col">
                              <span className={`text-sm ${validInfo.isUrgent ? "text-orange-600" : "text-gray-900"}`}>{validInfo.text}</span>
                              <span className={`text-xs mt-0.5 ${rate.days_left !== null && rate.days_left < 0 ? "text-red-500" : "text-gray-500"}`}>{validInfo.daysText}</span>
                            </div>
                          </td>
                          <td className="py-3 px-6 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-gray-50 text-gray-700 border-gray-200">
                              {getSourceLabel(rate.source)}
                            </span>
                          </td>
                          <td className="py-3 px-6 whitespace-nowrap">
                            <Badge className={`${getStatusColorClass(rate.status)} text-xs px-2 py-1 whitespace-nowrap min-w-[72px] justify-center`}>
                              {rate.status === "expiring_soon" ? "Expiring Soon" : rate.status.charAt(0).toUpperCase() + rate.status.slice(1)}
                            </Badge>
                          </td>
                          <td className="py-3 px-6 whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                onClick={() => setRateToEdit(rate)}
                                title="Edit rate"
                              >
                                <Pencil className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                onClick={() => router.push(`/admin/rates/${rate.id}`)}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs border-red-200 text-red-700 hover:bg-red-50"
                                onClick={() => openSingleDelete(rate.id)}
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {pagination && pagination.total_items > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600">
                    Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total_items)} of {pagination.total_items} rates
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={String(pagination.per_page)} onValueChange={(v) => handlePageSizeChange(parseInt(v))} disabled={loading}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-gray-600">per page</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(pagination.current_page - 1)} disabled={!pagination.has_prev_page || loading} className="h-8 px-3">
                    <ChevronLeft className="h-3 w-3" /> Previous
                  </Button>
                  {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                    const pageNum = pagination.total_pages <= 5 ? i + 1 : pagination.current_page <= 3 ? i + 1 : pagination.current_page >= pagination.total_pages - 2 ? pagination.total_pages - 4 + i : pagination.current_page - 2 + i
                    return (
                      <Button key={pageNum} variant={pagination.current_page === pageNum ? "default" : "outline"} size="sm" onClick={() => handlePageChange(pageNum)} disabled={loading} className="h-8 w-8 p-0 text-xs">
                        {pageNum}
                      </Button>
                    )
                  })}
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(pagination.current_page + 1)} disabled={!pagination.has_next_page || loading} className="h-8 px-3">
                    Next <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}

function RatesPageLoading() {
  return (
    <DashboardLayout currentPage="rates">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
          <p className="text-gray-600 mt-1">Loading...</p>
        </div>
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    </DashboardLayout>
  )
}

export default function AdminRatesPage() {
  return (
    <Suspense fallback={<RatesPageLoading />}>
      <AdminRatesContent />
    </Suspense>
  )
}
