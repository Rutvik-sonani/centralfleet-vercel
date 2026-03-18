"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import AdminLayout from "@/components/layout/admin-layout"
import EditableField from "@/components/admin/editable-field"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Package,
  Truck,
  DollarSign,
  FileText,
  Loader2,
  MessageSquare,
  FileStack,
  Clock,
  Phone,
  Mail,
  Star,
  Car,
  Trash2,
} from "lucide-react"

interface RateDetail {
  id: string
  rate_id: string
  carrier_id: string | null
  carrier_name: string
  source_type: string
  route: {
    from: string
    to: string
    from_city: string
    from_state: string
    to_city: string
    to_state: string
  }
  vehicle_type: string | null
  equipment_type: string
  base_price: number
  fuel_surcharge: number
  total_rate: number
  valid_until: string | null
  days_left: number | null
  status: "active" | "expiring_soon" | "expired"
  created_at: string
  updated_at: string
}

interface CarrierInfo {
  id: string
  name: string
  mc_number: string
  contact_info: { name?: string; email?: string; phone?: string }
  rating: number
  on_time_rate: number
  insurance: { liability?: string; cargo?: string; auto?: string; company?: string }
}

interface RateHistoryEntry {
  id: string
  rateId: string
  changedAt: string
  route: string
  prevTotalRate: number | null
  newTotalRate: number
  updatedBy: string
}

interface OrderSummary {
  id: number
  orderId: string
  status: string
  createdAt: string
  customerName?: string
  vehicleInfo?: string
}

function getStatusColor(status: string) {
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
  if (s === "QUOTE" || s === "CARRIER_QUOTE") return "Quote"
  if (s === "PRICE_SHEET") return "Price Sheet"
  if (s === "MANUAL_UPLOAD") return "Manual Upload"
  if (s === "CUSTOMER_RFQ") return "Customer RFQ"
  return source || "—"
}

// Fuel surcharge display: prefer dollar amount (total - base); fallback to percentage
function fuelSurchargeDisplay(rate: RateDetail): { label: string; amount: number } {
  const fuelAmount = rate.total_rate - rate.base_price
  if (fuelAmount >= 0) {
    return { label: "Fuel Surcharge", amount: fuelAmount }
  }
  return {
    label: `Fuel Surcharge (${rate.fuel_surcharge}%)`,
    amount: (rate.base_price * rate.fuel_surcharge) / 100,
  }
}

export default function RateDetailPage() {
  const router = useRouter()
  const params = useParams()
  const rateId = params?.rateId as string
  const { toast } = useToast()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [rate, setRate] = useState<RateDetail | null>(null)
  const [carrier, setCarrier] = useState<CarrierInfo | null>(null)
  const [history, setHistory] = useState<RateHistoryEntry[]>([])
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("overview")

  const handleDelete = async () => {
    setDeleteOpen(true)
  }

  const saveRatePricing = async (next: { basePrice?: number; fuelSurcharge?: number }) => {
    if (!rateId) return false
    const payload: any = {}
    if (next.basePrice !== undefined) payload.basePrice = next.basePrice
    if (next.fuelSurcharge !== undefined) payload.fuelSurcharge = next.fuelSurcharge
    try {
      const res = await fetch(`/api/admin/rates/${rateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.success) return false
      setRate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          base_price: data.data.base_price,
          fuel_surcharge: data.data.fuel_surcharge,
          total_rate: data.data.total_rate,
        }
      })
      return true
    } catch {
      return false
    }
  }

  useEffect(() => {
    if (!rateId) return
    let cancelled = false
    setLoading(true)
    setError(null)
    fetch(`/api/admin/rates/${rateId}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return
        if (!json.success) {
          setError(json.error || "Failed to load rate")
          setRate(null)
          return
        }
        setRate(json.data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load rate")
          setRate(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [rateId])

  // Fetch carrier when rate has carrier_id
  useEffect(() => {
    if (!rate?.carrier_id) {
      setCarrier(null)
      return
    }
    let cancelled = false
    fetch(`/api/admin/carriers/${rate.carrier_id}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !json.success) return
        setCarrier(json.carrier)
      })
      .catch(() => {
        if (!cancelled) setCarrier(null)
      })
    return () => {
      cancelled = true
    }
  }, [rate?.carrier_id])

  // Fetch rate history when Usage History tab is active
  useEffect(() => {
    if (activeTab !== "usage" || !rate?.rate_id) return
    let cancelled = false
    fetch(`/api/admin/rates/history?rate_id=${encodeURIComponent(rate.rate_id)}&limit=20`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !json.success) return
        setHistory(json.data?.history ?? [])
      })
      .catch(() => {
        if (!cancelled) setHistory([])
      })
    return () => {
      cancelled = true
    }
  }, [activeTab, rate?.rate_id])

  // Fetch orders by carrier when Usage History tab is active
  useEffect(() => {
    if (activeTab !== "usage" || !rate?.carrier_name) return
    let cancelled = false
    fetch(
      `/api/admin/orders?carrier_name=${encodeURIComponent(rate.carrier_name)}&limit=10&sort_by=created_at&sort_order=desc`
    )
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !json.success) return
        const list = (json.orders ?? []).map((o: any) => {
          const c = o.customer
          const name = c ? [c.first_name, c.last_name].filter(Boolean).join(" ").trim() : undefined
          const v = o.vehicle ?? o.quote?.vehicles?.[0]
          const vehicleStr = v ? `${v.year || ""} ${v.make || ""} ${v.model || ""}`.trim() : undefined
          return {
            id: o.id,
            orderId: o.order_id ?? o.orderId ?? String(o.id),
            status: o.status ?? "—",
            createdAt: o.created_at ?? o.createdAt ?? "",
            customerName: name,
            vehicleInfo: vehicleStr,
          }
        })
        setOrders(list)
      })
      .catch(() => {
        if (!cancelled) setOrders([])
      })
    return () => {
      cancelled = true
    }
  }, [activeTab, rate?.carrier_name])

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </AdminLayout>
    )
  }

  if (error || !rate) {
    return (
      <AdminLayout>
        <div className="space-y-4">
          <Button variant="ghost" onClick={() => router.push("/admin/rates")} className="flex items-center">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Rates
          </Button>
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-red-600">{error || "Rate not found."}</p>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    )
  }

  const statusLabel =
    rate.status === "expiring_soon" ? "Expiring soon" : rate.status === "expired" ? "Expired" : "Active"
  const validUntilDisplay = rate.valid_until
    ? new Date(rate.valid_until).toLocaleDateString()
    : "No expiry"
  const daysText =
    rate.days_left === null
      ? "—"
      : rate.days_left < 0
        ? "Expired"
        : rate.days_left === 0
          ? "Expires today"
          : rate.days_left === 1
            ? "1 day left"
            : `${rate.days_left} days left`
  const fuelDisplay = fuelSurchargeDisplay(rate)

  const SidebarRateInfo = () => (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center">
          <DollarSign className="h-5 w-5 mr-2 text-green-600" />
          Rate Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-500">Price</label>
          <p className="text-2xl font-bold text-gray-900">${rate.total_rate.toLocaleString()}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Valid Until</label>
          <p className="text-sm text-gray-900">{validUntilDisplay}</p>
          <p
            className={`text-xs mt-1 ${
              rate.days_left !== null && rate.days_left <= 1 ? "text-orange-600" : "text-gray-500"
            }`}
          >
            {daysText}
          </p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Equipment</label>
          <p className="text-sm text-gray-900">{rate.equipment_type}</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-500">Source</label>
          <p className="text-sm text-gray-900">{getSourceLabel(rate.source_type)}</p>
        </div>
      </CardContent>
    </Card>
  )

  const SidebarCarrierInfo = () => {
    if (!rate.carrier_id) return null
    const c = carrier
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center">
            <Truck className="h-5 w-5 mr-2 text-blue-600" />
            Carrier Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <button
            onClick={() => router.push(`/admin/carriers/${rate.carrier_id}`)}
            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline text-left"
          >
            {rate.carrier_name}
          </button>
          {c && (
            <>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Contact:</span> {c.contact_info?.name ?? "—"}
              </p>
              {c.contact_info?.phone && (
                <p className="text-sm text-gray-700 flex items-center gap-1">
                  <Phone className="h-4 w-4 text-gray-400" />
                  {c.contact_info.phone}
                </p>
              )}
              {c.contact_info?.email && (
                <p className="text-sm text-gray-700 flex items-center gap-1">
                  <Mail className="h-4 w-4 text-gray-400" />
                  {c.contact_info.email}
                </p>
              )}
              {c.rating != null && (
                <p className="text-sm text-gray-700 flex items-center gap-1">
                  <Star className="h-4 w-4 text-amber-500" />
                  {Number(c.rating).toFixed(1)} (rating)
                </p>
              )}
              {c.on_time_rate != null && (
                <p className="text-sm">
                  <span className="text-gray-500">On-Time Rate:</span>{" "}
                  <span className="text-gray-900">{Number(c.on_time_rate)}%</span>
                </p>
              )}
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-2"
            onClick={() => router.push(`/admin/carriers/${rate.carrier_id}`)}
          >
            View carrier
          </Button>
        </CardContent>
      </Card>
    )
  }

  const QuickActionsCard = () => (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button
          className="w-full"
          onClick={() => router.push("/admin/quotes?use_rate=" + encodeURIComponent(rate.rate_id))}
        >
          Use for Quote
        </Button>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => router.push("/admin/orders?create_from_rate=" + encodeURIComponent(rate.rate_id))}
        >
          Create Order
        </Button>
        <Button variant="outline" className="w-full" onClick={() => {}}>
          Request Update
        </Button>
        <Button variant="outline" className="w-full" onClick={() => {}}>
          Save as Template
        </Button>
      </CardContent>
    </Card>
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete rate?"
          description="This will soft-delete (hide) the rate."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            const res = await fetch(`/api/admin/rates/${rateId}`, { method: "DELETE" })
            const data = await res.json()
            if (!res.ok || !data.success) {
              toast({ title: "Delete failed", description: data?.error || "Failed to delete rate", variant: "destructive" })
              return
            }
            toast({ title: "Deleted", description: "Rate deleted." })
            router.push("/admin/rates")
          }}
        />
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/admin/rates")} className="flex items-center">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Rates
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleDelete}
              className="flex items-center border-red-200 text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <h1 className="text-2xl font-bold text-gray-900">{rate.rate_id}</h1>
                  <Badge className={`${getStatusColor(rate.status)} text-sm px-3 py-1`}>{statusLabel}</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Truck className="h-5 w-5 text-gray-400" />
                    <span className="text-sm text-gray-600">Carrier:</span>
                    {rate.carrier_id ? (
                      <button
                        onClick={() => router.push(`/admin/carriers/${rate.carrier_id}`)}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {rate.carrier_name}
                      </button>
                    ) : (
                      <span className="text-sm font-medium text-gray-900">{rate.carrier_name}</span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-5 w-5 text-gray-400" />
                    <span className="text-sm text-gray-600">Route:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {rate.route.from} → {rate.route.to}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Package className="h-5 w-5 text-gray-400" />
                    <span className="text-sm text-gray-600">Vehicle:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {rate.vehicle_type || "—"} / {rate.equipment_type}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-gray-400" />
                    <span className="text-sm text-gray-600">Created:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {new Date(rate.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 max-w-2xl">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="usage">
              <Clock className="h-4 w-4 mr-1.5 inline" />
              Usage History
            </TabsTrigger>
            <TabsTrigger value="communication">
              <MessageSquare className="h-4 w-4 mr-1.5 inline" />
              Communication
            </TabsTrigger>
            <TabsTrigger value="documents">
              <FileStack className="h-4 w-4 mr-1.5 inline" />
              Documents
            </TabsTrigger>
          </TabsList>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            <div className="lg:col-span-2 space-y-6">
              <TabsContent value="overview" className="mt-0 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center">
                      <Car className="h-5 w-5 mr-2 text-gray-600" />
                      Vehicle Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Vehicle Type</span>
                        <p className="font-medium text-gray-900">{rate.vehicle_type || "—"}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Equipment</span>
                        <p className="font-medium text-gray-900">{rate.equipment_type}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Route</span>
                        <p className="font-medium text-gray-900">
                          {rate.route.from} → {rate.route.to}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {carrier && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold">Carrier Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Company Name</span>
                          <p className="font-medium">
                            <button
                              type="button"
                              onClick={() => router.push(`/admin/carriers/${rate.carrier_id}`)}
                              className="text-blue-600 hover:underline"
                            >
                              {carrier.name}
                            </button>
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500">MC Number</span>
                          <p className="font-medium text-gray-900">{carrier.mc_number || "—"}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Contact Person</span>
                          <p className="font-medium text-gray-900">{carrier.contact_info?.name || "—"}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Insurance</span>
                          <p className="font-medium text-gray-900">
                            {carrier.insurance?.liability || carrier.insurance?.cargo || carrier.insurance?.auto || "—"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold flex items-center">
                      <DollarSign className="h-5 w-5 mr-2 text-green-600" />
                      Rate Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Base Rate</span>
                        <EditableField
                          value={String(rate.base_price)}
                          displayPrefix="$"
                          onSave={async (newValue) => {
                            const v = Number.parseFloat(newValue)
                            if (Number.isNaN(v) || v < 0) return false
                            return await saveRatePricing({ basePrice: v })
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">{fuelDisplay.label}</span>
                        <EditableField
                          value={String(rate.fuel_surcharge)}
                          displayPrefix=""
                          onSave={async (newValue) => {
                            const v = Number.parseFloat(newValue)
                            if (Number.isNaN(v) || v < 0) return false
                            return await saveRatePricing({ fuelSurcharge: v })
                          }}
                          placeholder="Fuel %"
                        />
                      </div>
                      <div className="border-t border-gray-200 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-base font-medium text-gray-900">Total Rate</span>
                          <span className="text-lg font-bold text-gray-900">
                            ${rate.total_rate.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="usage" className="mt-0 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold">Usage History</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Orders using this carrier</h4>
                      {orders.length === 0 ? (
                        <p className="text-sm text-gray-500">No orders found for this carrier.</p>
                      ) : (
                        <ul className="space-y-2">
                          {orders.map((o) => (
                            <li
                              key={o.id}
                              className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                            >
                              <div>
                                <button
                                  type="button"
                                  onClick={() => router.push(`/admin/orders/${o.id}`)}
                                  className="text-sm font-medium text-blue-600 hover:underline"
                                >
                                  {o.orderId}
                                </button>
                                {o.customerName && (
                                  <span className="text-sm text-gray-500 ml-2">{o.customerName}</span>
                                )}
                                {o.vehicleInfo && (
                                  <span className="text-sm text-gray-500 block">{o.vehicleInfo}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-500">
                                  {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}
                                </span>
                                <Badge variant="secondary" className="text-xs">
                                  {String(o.status)}
                                </Badge>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Activity timeline</h4>
                      {history.length === 0 ? (
                        <p className="text-sm text-gray-500">No rate change history for this rate.</p>
                      ) : (
                        <ul className="space-y-4">
                          {history.map((h) => (
                            <li key={h.id} className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="h-3 w-3 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                                <div className="w-px flex-1 bg-gray-200 min-h-[2rem]" />
                              </div>
                              <div className="pb-4">
                                <p className="text-sm font-medium text-gray-900">
                                  Rate updated — ${h.prevTotalRate?.toLocaleString() ?? "—"} → $
                                  {h.newTotalRate.toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(h.changedAt).toLocaleString()} · by {h.updatedBy}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="communication" className="mt-0">
                <Card>
                  <CardContent className="py-12 text-center">
                    <MessageSquare className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-500">No communication history for this rate.</p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="documents" className="mt-0">
                <Card>
                  <CardContent className="py-12 text-center">
                    <FileStack className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-500">No documents attached to this rate.</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>

            <div className="space-y-6">
              <SidebarRateInfo />
              <SidebarCarrierInfo />
              <QuickActionsCard />
            </div>
          </div>
        </Tabs>
      </div>

    </AdminLayout>
  )
}
