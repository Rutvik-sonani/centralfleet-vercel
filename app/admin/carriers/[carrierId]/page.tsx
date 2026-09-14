"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Phone,
  Mail,
  MapPin,
  Truck,
  Star,
  CheckCircle,
  Edit,
  MessageSquare,
  FileText,
  ArrowLeft,
  ExternalLink,
  Clock,
  RefreshCw,
  Package,
  Eye,
  Plus,
  Filter,
  User,
  Save,
  X,
  Pencil,
  DollarSign,
  TrendingUp,
  Calendar,
  History,
  Search,
  Upload,
  Loader2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react"
import DashboardLayout from "@/components/layout/admin-layout"
import { ActivityTimelineCard } from "@/components/admin/activity-timeline-card"
import { mapGenericInternalNoteToActivityItem } from "@/lib/utils/activity-timeline"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import { CarrierAPI } from "@/lib/api/carriers"
import { getAllOrders } from "@/lib/api/orders"
import DocumentsManager from "@/components/carrier/DocumentsManager"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"
import { UploadRatesModal } from "@/components/admin/upload-rates-modal"
import { AddRateModal } from "@/components/admin/add-rate-modal"
import { EditRateModal } from "@/components/admin/edit-rate-modal"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
}

interface Carrier {
  id: string
  name: string
  dotNumber: string
  mcNumber: string
  status: "active" | "inactive" | "pending" | "suspended"
  businessType?: string
  rating: number
  totalShipments: number
  onTimeRate: number
  damageRate: number
  contactPerson: string
  phone: string
  email: string
  address: string
  insuranceExpiry: string
  equipmentTypes: string[]
  coverageAreas: string[]
  preferredRoutes: string[]
  ratePerMile: number
  lastActive: string
  joinedDate: string
  activeLoads: number
  availableCapacity: number
  contacts: Contact[]
  fuel_surcharge_type?: "NA" | "PERCENTAGE_BASED" | "INCLUDED_IN_BASE"
  fuel_surcharge?: number
  fuel_surcharge_effective_date?: string
  fuel_surcharge_notes?: string
  include_fuel_surcharge_in_base_price?: boolean
  last_pricing_updated_at?: string
  last_pricing_updated_by_name?: string
}

interface QuoteHistory {
  id: string
  quoteId: string
  route: string
  requestDate: string
  responseTime: string
  amount: number
  status: "pending" | "accepted" | "rejected" | "expired"
  orderId?: string
  vehicleCount: number
  // Enhanced status fields
  quoteStatus?: string
  carrierResponseStatus?: string
  statusDescription?: string
  statusType?: 'order' | 'carrier_quote' | 'pending_request'
  timeWaiting?: number
}

interface ActiveLoad {
  id: string
  orderId: string
  route: string
  vehicle: string
  status: "pickup_scheduled" | "in_transit" | "delivered"
  pickupDate: string
  deliveryDate: string
  eta?: string
  customer: string
}

interface CarrierPerformance {
  month: string
  shipments: number
  onTime: number
  revenue: number
  avgResponseTime: number
}

export default function CarrierDetailPage() {
  const params = useParams()
  const carrierId = params.carrierId as string
  const [carrier, setCarrier] = useState<Carrier | null>(null)
  const [quoteHistory, setQuoteHistory] = useState<QuoteHistory[]>([])
  const [activeLoads, setActiveLoads] = useState<ActiveLoad[]>([])
  const [performance, setPerformance] = useState<CarrierPerformance[]>([])
  const [loading, setLoading] = useState(true)

  // Edit states
  const [editingContact, setEditingContact] = useState<string | null>(null)
  const [editingCompany, setEditingCompany] = useState(false)
  const [editingCoverage, setEditingCoverage] = useState(false)
  const [editingStatus, setEditingStatus] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)

  // Notes state
  const [notes, setNotes] = useState<any[]>([])
  const [isAddingCarrierNote, setIsAddingCarrierNote] = useState(false)

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)
  const [companyForm, setCompanyForm] = useState<any>({})
  const [nameForm, setNameForm] = useState<any>({})
  const [newContactForm, setNewContactForm] = useState({
    name: '',
    email: '',
    role: 'Primary Contact',
    phone: '',
    isPrimary: false
  })
  const [coverageForm, setCoverageForm] = useState<any>({})
  const [statusForm, setStatusForm] = useState<any>({})
  const [newEquipment, setNewEquipment] = useState("")
  const [newArea, setNewArea] = useState("") // Declare the setNewArea variable
  const [avgResponseTime, setAvgResponseTime] = useState<string>('2.1hrs')

  const [editPricingOpen, setEditPricingOpen] = useState(false)
  const [pricingStats, setPricingStats] = useState<{
    current_fuel_surcharge: number | null
    effective_date: string | null
    avg_base_rate: number | null
    rates_count: number
    rate_updates_this_quarter: number
    last_pricing_update: string | null
    last_pricing_updated_by_name: string | null
  } | null>(null)
  const [pricingHistory, setPricingHistory] = useState<Array<{
    id: string
    fuel_surcharge_type: string
    fuel_surcharge: number | null
    effective_date: string
    notes: string | null
    updated_by_name: string | null
    created_at: string
  }>>([])
  const [rateChangeHistory, setRateChangeHistory] = useState<Array<{
    id: string
    changedAt: string
    route: string
    vehicleType: string | null
    prevBasePrice: number | null
    newBasePrice: number
    prevFuelSurcharge: number | null
    newFuelSurcharge: number
    prevTotalRate: number | null
    newTotalRate: number
    updatedBy: string
  }>>([])
  const [rateChangeHistoryLoading, setRateChangeHistoryLoading] = useState(false)
  const [rateChangeHistoryPage, setRateChangeHistoryPage] = useState(1)
  const [rateChangeHistoryPagination, setRateChangeHistoryPagination] = useState<{
    current_page: number
    per_page: number
    total_items: number
    total_pages: number
    has_next_page: boolean
    has_prev_page: boolean
  } | null>(null)
  const [pricingForm, setPricingForm] = useState({
    fuelSurchargeType: "PERCENTAGE_BASED" as "NA" | "PERCENTAGE_BASED" | "INCLUDED_IN_BASE",
    fuelSurcharge: "",
    effectiveDate: "",
    notes: "",
  })
  const [savingPricing, setSavingPricing] = useState(false)

  const [carrierRates, setCarrierRates] = useState<any[]>([])
  const [carrierRatesLoading, setCarrierRatesLoading] = useState(false)
  const [ratesSearch, setRatesSearch] = useState("")
  const [ratesSearchDebounced, setRatesSearchDebounced] = useState("")
  const [ratesVehicleFilter, setRatesVehicleFilter] = useState("all")
  const [ratesPage, setRatesPage] = useState(1)
  const [ratesPagination, setRatesPagination] = useState<{
    current_page: number
    per_page: number
    total_items: number
    total_pages: number
    has_next_page: boolean
    has_prev_page: boolean
  } | null>(null)
  const [showRatesUploadModal, setShowRatesUploadModal] = useState(false)
  const [showRatesAddModal, setShowRatesAddModal] = useState(false)
  const [rateToEdit, setRateToEdit] = useState<any>(null)

  const router = useRouter()
  const { toast } = useToast()
  const [deleteCarrierOpen, setDeleteCarrierOpen] = useState(false)
  const [isSyncingToNewApp, setIsSyncingToNewApp] = useState(false)

  const handleBack = () => {
    router.push("/admin/carriers")
  }

  const handleDeleteCarrier = async () => {
    setDeleteCarrierOpen(true)
  }

  const handleSyncToNewApp = async () => {
    setIsSyncingToNewApp(true)
    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/sync-bridge`, {
        method: 'POST',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to sync carrier')
      }
      toast({
        title: 'Synced',
        description: 'Carrier, contacts, and locations were sent to the new app.',
      })
    } catch (error) {
      toast({
        title: 'Sync failed',
        description: error instanceof Error ? error.message : 'Failed to sync carrier to the new app',
        variant: 'destructive',
      })
    } finally {
      setIsSyncingToNewApp(false)
    }
  }

  const handleViewAllOrders = () => {
    router.push(`/admin/orders?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/admin/quotes?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleRequestQuote = () => {
    router.push(`/admin/quote-request?carrier=${carrierId}`)
  }

  const handleViewQuoteDetails = (quoteId: string) => {
    router.push(`/admin/quotes/${quoteId}`)
  }

  const loadPricing = useCallback(async () => {
    if (!carrierId) return
    try {
      const res = await fetch(`/api/admin/carriers/${carrierId}/pricing`)
      const data = await res.json()
      if (data.success && data.stats) setPricingStats(data.stats)
    } catch {
      setPricingStats(null)
    }
  }, [carrierId])

  const loadPricingHistory = useCallback(async () => {
    if (!carrierId) return
    try {
      const res = await fetch(`/api/admin/carriers/${carrierId}/pricing/history`)
      const data = await res.json()
      if (data.success && data.history) setPricingHistory(data.history)
    } catch {
      setPricingHistory([])
    }
  }, [carrierId])

  const loadRateChangeHistory = useCallback(async () => {
    if (!carrier?.name) return
    setRateChangeHistoryLoading(true)
    try {
      const res = await fetch(`/api/admin/rates/history?carrier_id=${encodeURIComponent(carrier.name)}&limit=20&page=${rateChangeHistoryPage}`)
      const data = await res.json()
      if (data.success && data.data?.history) {
        setRateChangeHistory(data.data.history)
        setRateChangeHistoryPagination(data.data.pagination ?? null)
      } else {
        setRateChangeHistory([])
        setRateChangeHistoryPagination(null)
      }
    } catch {
      setRateChangeHistory([])
      setRateChangeHistoryPagination(null)
    } finally {
      setRateChangeHistoryLoading(false)
    }
  }, [carrier?.name, rateChangeHistoryPage])

  useEffect(() => {
    if (carrier?.name) loadRateChangeHistory()
  }, [carrier?.name, loadRateChangeHistory])

  const openEditPricing = () => {
    if (!carrier) return
    setPricingForm({
      fuelSurchargeType: (carrier.fuel_surcharge_type || "PERCENTAGE_BASED") as "NA" | "PERCENTAGE_BASED" | "INCLUDED_IN_BASE",
      fuelSurcharge: carrier.fuel_surcharge != null ? String(carrier.fuel_surcharge) : "",
      effectiveDate: carrier.fuel_surcharge_effective_date || new Date().toISOString().split("T")[0],
      notes: carrier.fuel_surcharge_notes || "",
    })
    setEditPricingOpen(true)
  }

  const savePricing = async () => {
    if (!carrierId) return
    setSavingPricing(true)
    try {
      const res = await fetch(`/api/admin/carriers/${carrierId}/pricing`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fuelSurchargeType: pricingForm.fuelSurchargeType,
          fuelSurcharge: pricingForm.fuelSurcharge ? parseFloat(pricingForm.fuelSurcharge) : null,
          effectiveDate: pricingForm.effectiveDate || undefined,
          notes: pricingForm.notes || undefined,
        }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error || "Failed to save")
      setEditPricingOpen(false)
      loadPricing()
      loadPricingHistory()
      const carrierRes = await CarrierAPI.getCarrierAdmin(carrierId)
      if (carrierRes.success && carrier) {
        const c = carrierRes.carrier
        setCarrier({
          ...carrier,
          fuel_surcharge_type: c.fuel_surcharge_type,
          fuel_surcharge: c.fuel_surcharge,
          fuel_surcharge_effective_date: c.fuel_surcharge_effective_date,
          fuel_surcharge_notes: c.fuel_surcharge_notes,
          include_fuel_surcharge_in_base_price: c.include_fuel_surcharge_in_base_price,
          last_pricing_updated_at: c.last_pricing_updated_at,
          last_pricing_updated_by_name: c.last_pricing_updated_by_name,
        })
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to save pricing")
    } finally {
      setSavingPricing(false)
    }
  }

  const [ratesPerPage, setRatesPerPage] = useState(20)

  const loadCarrierRates = useCallback(async () => {
    if (!carrier?.name) return
    setCarrierRatesLoading(true)
    try {
      const params = new URLSearchParams()
      params.set("carrier_id", carrier.name)
      params.set("limit", String(ratesPerPage))
      params.set("page", String(ratesPage))
      if (ratesSearchDebounced.trim()) params.set("search", ratesSearchDebounced.trim())
      if (ratesVehicleFilter && ratesVehicleFilter !== "all") params.set("vehicle_type", ratesVehicleFilter)
      const res = await fetch(`/api/admin/rates?${params.toString()}`)
      const data = await res.json()
      if (data.success && data.data?.rates) {
        setCarrierRates(data.data.rates)
        setRatesPagination(data.data.pagination ?? null)
      } else {
        setCarrierRates([])
        setRatesPagination(null)
      }
    } catch {
      setCarrierRates([])
      setRatesPagination(null)
    } finally {
      setCarrierRatesLoading(false)
    }
  }, [carrier?.name, ratesSearchDebounced, ratesVehicleFilter, ratesPage, ratesPerPage])

  useEffect(() => {
    const t = setTimeout(() => setRatesSearchDebounced(ratesSearch), 300)
    return () => clearTimeout(t)
  }, [ratesSearch])

  useEffect(() => {
    setRatesPage(1)
  }, [ratesSearchDebounced, ratesVehicleFilter])

  const handleRatesPageChange = (page: number) => {
    setRatesPage(Math.max(1, page))
  }

  const handleRatesPageSizeChange = (size: number) => {
    setRatesPerPage(size)
    setRatesPage(1)
  }

  useEffect(() => {
    if (carrier?.name) loadCarrierRates()
  }, [carrier?.name, loadCarrierRates])

  const getRateSourceLabel = (source: string) => {
    const s = String(source || "").toUpperCase()
    if (s === "PRICE_SHEET") return "Price Sheet"
    if (s === "MANUAL_UPLOAD") return "Manual Upload"
    if (s === "QUOTE") return "Quote"
    return source || "—"
  }

  const handleAddContact = () => {
    setNewContactForm({
      name: '',
      email: '',
      role: 'Primary Contact',
      phone: '',
      isPrimary: false
    })
    setAddContactModalOpen(true)
  }

  const handleSaveNewContact = async () => {
    if (!newContactForm.name || !newContactForm.email) {
      alert('Name and email are required')
      return
    }

    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newContactForm.name,
          email: newContactForm.email,
          role: newContactForm.role,
          phone: newContactForm.phone,
          isPrimary: newContactForm.isPrimary
        }),
      })

      if (response.ok) {
        const result = await response.json()
        // Reload carrier data to ensure all contacts have correct primary status
        // since backend handles primary contact logic automatically
        const carrierResponse = await CarrierAPI.getCarrierAdmin(carrierId)
        if (carrierResponse.success && carrier) {
          setCarrier({ ...carrier, contacts: carrierResponse.carrier.contacts })
        }
        setAddContactModalOpen(false)
        setNewContactForm({
          name: '',
          email: '',
          role: 'Primary Contact',
          phone: '',
          isPrimary: false
        })
      } else {
        const error = await response.json()
        alert(`Failed to add contact: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error adding contact:', error)
      alert('Error adding contact')
    }
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  // Contact editing functions
  const startEditingContact = (contact: Contact) => {
    setEditingContact(contact.id)
    setContactForm({ ...contact })
  }

  const cancelEditingContact = () => {
    setEditingContact(null)
    setContactForm({} as Contact)
  }

  const saveContact = async () => {
    if (!contactForm.name || !contactForm.email) {
      alert('Name and email are required')
      return
    }

    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/contacts/${contactForm.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: contactForm.name,
          role: contactForm.role,
          email: contactForm.email,
          phone: contactForm.phone,
          isPrimary: contactForm.isPrimary
        }),
      })

      if (response.ok) {
        const result = await response.json()
        // Reload carrier data to ensure all contacts have correct primary status
        // since backend handles primary contact logic automatically
        const carrierResponse = await CarrierAPI.getCarrierAdmin(carrierId)
        if (carrierResponse.success && carrier) {
          setCarrier({ ...carrier, contacts: carrierResponse.carrier.contacts })
        }
        setEditingContact(null)
        setContactForm({} as Contact)
      } else {
        const error = await response.json()
        alert(`Error updating contact: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error updating contact:', error)
      alert('Error updating contact. Please try again.')
    }
  }

  // Company editing functions
  const startEditingCompany = () => {
    setEditingCompany(true)
    setCompanyForm({
      dotNumber: carrier?.dotNumber,
      mcNumber: carrier?.mcNumber,
      businessType: carrier?.businessType,
      insuranceExpiry: carrier?.insuranceExpiry,
      ratePerMile: carrier?.ratePerMile,
      address: carrier?.address,
    })
  }

  const cancelEditingCompany = () => {
    setEditingCompany(false)
    setCompanyForm({})
  }

  const saveCompany = async () => {
    if (carrier && companyForm) {
      try {
        const response = await fetch(`/api/admin/carriers/${carrier.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            dot_number: companyForm.dotNumber,
            mc_number: companyForm.mcNumber,
            business_type: companyForm.businessType,
            insurance_expiry: companyForm.insuranceExpiry,
            rate_per_mile: companyForm.ratePerMile,
            address: companyForm.address
          }),
        })

        if (response.ok) {
          const result = await response.json()
          setCarrier({ 
            ...carrier, 
            dotNumber: companyForm.dotNumber,
            mcNumber: companyForm.mcNumber,
            businessType: companyForm.businessType,
            insuranceExpiry: companyForm.insuranceExpiry,
            ratePerMile: companyForm.ratePerMile,
            address: companyForm.address
          })
          setEditingCompany(false)
          setCompanyForm({})
        } else {
          console.error('Failed to update carrier company details')
          alert('Failed to update carrier company details')
        }
      } catch (error) {
        console.error('Error updating carrier company details:', error)
        alert('Error updating carrier company details')
      }
    }
  }

  // Coverage editing functions
  const startEditingCoverage = () => {
    setEditingCoverage(true)
    setCoverageForm({
      equipmentTypes: [...(carrier?.equipmentTypes || [])],
      coverageAreas: [...(carrier?.coverageAreas || [])],
    })
  }

  const cancelEditingCoverage = () => {
    setEditingCoverage(false)
    setCoverageForm({})
    setNewEquipment("")
    setNewArea("")
  }

  const saveCoverage = async () => {
    if (carrier && coverageForm) {
      try {
        const response = await fetch(`/api/admin/carriers/${carrier.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            equipment_types: coverageForm.equipmentTypes,
            coverage_areas: coverageForm.coverageAreas,
          }),
        })

        if (response.ok) {
          const result = await response.json()
          setCarrier({
            ...carrier,
            equipmentTypes: coverageForm.equipmentTypes,
            coverageAreas: coverageForm.coverageAreas,
          })
          setEditingCoverage(false)
          setCoverageForm({})
          setNewEquipment("")
          setNewArea("")
        } else {
          console.error('Failed to update coverage areas and equipment')
          alert('Failed to update coverage areas and equipment')
        }
      } catch (error) {
        console.error('Error updating coverage areas and equipment:', error)
        alert('Error updating coverage areas and equipment')
      }
    }
  }

  // Status editing functions
  const startEditingStatus = () => {
    setEditingStatus(true)
    setStatusForm({
      status: carrier?.status,
      businessType: carrier?.businessType,
    })
  }

  const cancelEditingStatus = () => {
    setEditingStatus(false)
    setStatusForm({})
  }

  const saveStatus = async () => {
    if (carrier && statusForm.status) {
      try {
        const previousStatus = carrier.status
        const response = await fetch(`/api/admin/carriers/${carrier.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: statusForm.status,
            business_type: statusForm.businessType
          }),
        })

        if (response.ok) {
          const result = await response.json()
          setCarrier({
            ...carrier,
            status: statusForm.status,
            businessType: statusForm.businessType
          })
          setEditingStatus(false)
          setStatusForm({})

          // Debug: log Zoho vendor sync outcome in browser console.
          // This reads from our server-side zoho-sync log file via admin endpoint.
          try {
            const statusChanged = previousStatus !== statusForm.status
            const activatedNow = statusChanged && String(statusForm.status).toLowerCase() === "active"

            const qs = new URLSearchParams({
              entity: "carrier_vendor_create",
              carrierId: carrier.id,
              limit: "5",
            })
            const logsRes = await fetch(`/api/admin/zoho-sync?${qs.toString()}`)
            const logsJson = await logsRes.json().catch(() => ({}))
            const events = Array.isArray((logsJson as any).events) ? (logsJson as any).events : []

            if (activatedNow) {
              console.groupCollapsed(
                `[ZOHO DEBUG] Carrier activated → vendor sync events (${carrier.id})`
              )
            } else {
              console.groupCollapsed(
                `[ZOHO DEBUG] Carrier updated → vendor sync events (${carrier.id})`
              )
            }
            console.log("carrierId:", carrier.id)
            console.log("previousStatus:", previousStatus)
            console.log("newStatus:", statusForm.status)
            console.log("apiResult:", result)
            console.table(
              events.map((e: any) => ({
                timestamp: e.timestamp,
                status: e.status,
                message: e.message,
                mode: e?.metadata?.mode,
                zohoVendorId: e?.metadata?.zohoVendorId,
                nextStatus: e?.metadata?.nextStatus,
                error: e?.metadata?.error,
              }))
            )
            console.groupEnd()
          } catch (e) {
            console.warn("[ZOHO DEBUG] Failed to fetch/log Zoho sync events:", e)
          }
        } else {
          console.error('Failed to update carrier status')
          alert('Failed to update carrier status')
        }
      } catch (error) {
        console.error('Error updating carrier status:', error)
        alert('Error updating carrier status')
      }
    }
  }

  // Name editing functions
  const startEditingName = () => {
    setEditingName(true)
    setNameForm({
      name: carrier?.name,
    })
  }

  const cancelEditingName = () => {
    setEditingName(false)
    setNameForm({})
  }

  const saveName = async () => {
    if (carrier && nameForm.name && nameForm.name.trim()) {
      try {
        const response = await fetch(`/api/admin/carriers/${carrier.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: nameForm.name.trim()
          }),
        })

        if (response.ok) {
          const result = await response.json()
          setCarrier({
            ...carrier,
            name: nameForm.name.trim()
          })
          setEditingName(false)
          setNameForm({})
        } else {
          console.error('Failed to update carrier name')
          alert('Failed to update carrier name')
        }
      } catch (error) {
        console.error('Error updating carrier name:', error)
        alert('Error updating carrier name')
      }
    }
  }

  const addEquipmentType = () => {
    if (newEquipment.trim() && !coverageForm.equipmentTypes.includes(newEquipment.trim())) {
      setCoverageForm({
        ...coverageForm,
        equipmentTypes: [...coverageForm.equipmentTypes, newEquipment.trim()],
      })
      setNewEquipment("")
    }
  }

  const removeEquipmentType = (equipment: string) => {
    setCoverageForm({
      ...coverageForm,
      equipmentTypes: coverageForm.equipmentTypes.filter((e: string) => e !== equipment),
    })
  }

  const addCoverageArea = () => {
    if (newArea.trim() && !coverageForm.coverageAreas.includes(newArea.trim())) {
      setCoverageForm({
        ...coverageForm,
        coverageAreas: [...coverageForm.coverageAreas, newArea.trim()],
      })
      setNewArea("")
    }
  }

  const removeCoverageArea = (area: string) => {
    setCoverageForm({
      ...coverageForm,
      coverageAreas: coverageForm.coverageAreas.filter((a: string) => a !== area),
    })
  }

  useEffect(() => {
    const loadCarrierData = async () => {
      setLoading(true)
      try {
        // Load all data in parallel for better performance
        const [carrierResponse, ordersResponse, quotesResponse] = await Promise.all([
          CarrierAPI.getCarrierAdmin(carrierId),
          getAllOrders({ limit: 500 }), // Get more orders for accurate calculations
          CarrierAPI.getCarrierQuotes(carrierId, { limit: 100 }) // Get more quotes for better avg calculation
        ])

        // Calculate metrics from real data
        let calculatedMetrics = {
          totalShipments: 0,
          onTimeRate: 95, // Default for new carriers
          activeLoads: 0,
          avgResponseTime: '2.1hrs'
        }

        // Calculate metrics from orders data
        if (ordersResponse.orders && ordersResponse.orders.length > 0) {
          // Find orders for this carrier by matching carrier name or ID
          const carrierOrders = ordersResponse.orders.filter(order => {
            const carrierName = carrierResponse.carrier?.name?.toLowerCase() || carrierId.toLowerCase()
            return (
              order.carrier_name?.toLowerCase().includes(carrierName) ||
              order.carrier_name?.toLowerCase() === carrierId.toLowerCase() ||
              order.id.toString().includes(carrierId) ||
              order.order_id?.includes(carrierId)
            )
          })
          
          // Total completed shipments - include confirmed orders as completed
          const completedStatuses = ['delivered', 'completed', 'confirmed']
          const completedOrders = carrierOrders.filter(order => 
            completedStatuses.includes(order.status.toLowerCase())
          )
          calculatedMetrics.totalShipments = completedOrders.length
          
          // On-Time Rate calculation
          const ordersWithDates = completedOrders.filter(order => 
            order.actual_delivery_date && order.estimated_delivery_date
          )
          
          if (ordersWithDates.length > 0) {
            const onTimeDeliveries = ordersWithDates.filter(order => {
              try {
                const actualDate = new Date(order.actual_delivery_date!)
                const estimatedDate = new Date(order.estimated_delivery_date!)
                return actualDate <= estimatedDate
              } catch {
                return false // Skip invalid dates
              }
            })
            calculatedMetrics.onTimeRate = Math.round((onTimeDeliveries.length / ordersWithDates.length) * 100)
          }
          
          // Active Loads calculation
          const activeStatuses = ['dispatched', 'pickup_scheduled', 'in_transit']
          const activeOrders = carrierOrders.filter(order => 
            activeStatuses.includes(order.status.toLowerCase())
          )
          calculatedMetrics.activeLoads = activeOrders.length
        }

        // Calculate Average Response Time from quotes
        if (quotesResponse.success && quotesResponse.quotes?.length > 0) {
          // Look for actual response time values that are already calculated
          const quotesWithResponseTime = quotesResponse.quotes.filter((quote: any) => {
            return quote.responseTime !== undefined || quote.response_time !== undefined
          })
          
          if (quotesWithResponseTime.length > 0) {
            let validResponseTimes: number[] = []
            
            quotesWithResponseTime.forEach((quote: any) => {
              const responseTime = quote.responseTime || quote.response_time
              if (typeof responseTime === 'number' && responseTime > 0 && responseTime <= 720) {
                validResponseTimes.push(responseTime)
              } else if (typeof responseTime === 'string') {
                // Try to extract number from string like "12.7 hours"
                const match = responseTime.match(/(\d+\.?\d*)/);
                if (match) {
                  const numericTime = parseFloat(match[1])
                  if (numericTime > 0 && numericTime <= 720) {
                    validResponseTimes.push(numericTime)
                  }
                }
              }
            })
            
            if (validResponseTimes.length > 0) {
              const avgResponseTimeHours = validResponseTimes.reduce((sum, time) => sum + time, 0) / validResponseTimes.length
              calculatedMetrics.avgResponseTime = `${avgResponseTimeHours.toFixed(1)}hrs`
            }
          }
          
          // Fallback: Try multiple field combinations for timestamps
          if (calculatedMetrics.avgResponseTime === '2.1hrs') {
            const quotesWithTiming = quotesResponse.quotes.filter((quote: any) => {
              const hasValidTiming = (
                (quote.created_at && quote.updated_at) ||
                (quote.request_date && quote.response_date) ||
                (quote.requestedAt && quote.respondedAt)
              )
              return hasValidTiming
            })
          
            if (quotesWithTiming.length > 0) {
              let validResponseTimes: number[] = []
              
              quotesWithTiming.forEach((quote: any) => {
                try {
                  let responseTimeHours = 0
                  
                  // Try different timestamp field combinations
                  if (quote.created_at && quote.updated_at) {
                    const createdAt = new Date(quote.created_at)
                    const updatedAt = new Date(quote.updated_at)
                    responseTimeHours = (updatedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60)
                  } else if (quote.request_date && quote.response_date) {
                    const requestDate = new Date(quote.request_date)
                    const responseDate = new Date(quote.response_date)
                    responseTimeHours = (responseDate.getTime() - requestDate.getTime()) / (1000 * 60 * 60)
                  } else if (quote.requestedAt && quote.respondedAt) {
                    const requestedAt = new Date(quote.requestedAt)
                    const respondedAt = new Date(quote.respondedAt)
                    responseTimeHours = (respondedAt.getTime() - requestedAt.getTime()) / (1000 * 60 * 60)
                  }
                  
                  // Only include reasonable response times (0.1 to 720 hours = 30 days max)
                  if (responseTimeHours >= 0.1 && responseTimeHours <= 720) {
                    validResponseTimes.push(responseTimeHours)
                  }
                } catch (error) {
                  // Skip invalid timestamps
                }
              })
              
              if (validResponseTimes.length > 0) {
                const avgResponseTimeHours = validResponseTimes.reduce((sum, time) => sum + time, 0) / validResponseTimes.length
                calculatedMetrics.avgResponseTime = `${avgResponseTimeHours.toFixed(1)}hrs`
              }
            }
          }
        }

        // Store calculated response time for the metric card
        setAvgResponseTime(calculatedMetrics.avgResponseTime)

        // Load carrier basic info
        if (carrierResponse.success) {
          // Transform the API response to match our UI interface
          const apiCarrier = carrierResponse.carrier
          const transformedCarrier: Carrier = {
            id: apiCarrier.id,
            name: apiCarrier.name,
            dotNumber: apiCarrier.dotNumber || apiCarrier.dot_number || "DOT123456",
            mcNumber: apiCarrier.mcNumber || apiCarrier.mc_number || "MC789456",
            status: apiCarrier.status || "active",
            businessType: apiCarrier.businessType || apiCarrier.business_type,
            rating: apiCarrier.rating || 4.8,
            totalShipments: calculatedMetrics.totalShipments,
            onTimeRate: calculatedMetrics.onTimeRate,
            damageRate: apiCarrier.damageRate || apiCarrier.damage_claim_rate || 0.2,
            contactPerson: apiCarrier.contactName || apiCarrier.contact_name || "John Smith",
            phone: apiCarrier.contactPhone || apiCarrier.contact_phone || "(555) 123-4567",
            email: apiCarrier.contactEmail || apiCarrier.contact_email || "contact@carrier.com",
            address: apiCarrier.address || `${apiCarrier.streetAddress || apiCarrier.street_address || "123 Main St"}, ${apiCarrier.city || "Toronto"}, ${apiCarrier.province || "ON"} ${apiCarrier.postalCode || apiCarrier.postal_code || "M5V 3A8"}`,
            insuranceExpiry: apiCarrier.insuranceExpiry || apiCarrier.insurance_expiry || "2024-12-31",
            equipmentTypes: apiCarrier.equipmentTypes || apiCarrier.equipment_types || ["Open Trailer", "Enclosed Trailer"],
            coverageAreas: apiCarrier.coverageAreas || apiCarrier.coverage_areas || ["Ontario", "Quebec"],
            preferredRoutes: apiCarrier.preferredRoutes || ["Toronto-Montreal", "Toronto-Vancouver"],
            ratePerMile: apiCarrier.ratePerMile || apiCarrier.rate_per_mile || 1.85,
            lastActive: apiCarrier.lastActive || apiCarrier.last_active || new Date().toISOString(),
            joinedDate: apiCarrier.joinedDate || apiCarrier.joined_date || apiCarrier.created_at || "2022-03-15",
            activeLoads: calculatedMetrics.activeLoads,
            availableCapacity: Math.max((apiCarrier.available_capacity || 12) - calculatedMetrics.activeLoads, 0),
            contacts: apiCarrier.contacts.map((contact: any) => ({
              id: contact.id,
              name: contact.name,
              role: contact.role,
              title: contact.title,
              phone: contact.phone,
              email: contact.email,
              isPrimary: contact.type === 'primary' ? true : false,
            })) || [
              {
                id: "1",
                name: apiCarrier.contactName || apiCarrier.contact_name || "Primary Contact",
                role: "Primary Contact",
                phone: apiCarrier.contactPhone || apiCarrier.contact_phone || "(555) 123-4567",
                email: apiCarrier.contactEmail || apiCarrier.contact_email || "contact@carrier.com",
                isPrimary: true,
              },
            ],
            fuel_surcharge_type: apiCarrier.fuel_surcharge_type,
            fuel_surcharge: apiCarrier.fuel_surcharge,
            fuel_surcharge_effective_date: apiCarrier.fuel_surcharge_effective_date,
            fuel_surcharge_notes: apiCarrier.fuel_surcharge_notes,
            include_fuel_surcharge_in_base_price: apiCarrier.include_fuel_surcharge_in_base_price,
            last_pricing_updated_at: apiCarrier.last_pricing_updated_at,
            last_pricing_updated_by_name: apiCarrier.last_pricing_updated_by_name,
          }
          setCarrier(transformedCarrier)
          const [pricingRes, historyRes] = await Promise.all([
            fetch(`/api/admin/carriers/${carrierId}/pricing`),
            fetch(`/api/admin/carriers/${carrierId}/pricing/history`),
          ])
          const pricingData = await pricingRes.json()
          const historyData = await historyRes.json()
          if (pricingData.success && pricingData.stats) setPricingStats(pricingData.stats)
          if (historyData.success && historyData.history) setPricingHistory(historyData.history)
        }

        // Transform quote history (quotesResponse already loaded in parallel above)
        if (quotesResponse.success && quotesResponse.quotes) {
          const transformedQuotes = quotesResponse.quotes.map((quote: any) => ({
            id: quote.id.toString(),
            quoteId: quote.quote_id || quote.quoteId || `QT-${quote.id}`,
            route: quote.route || `${quote.pickup_city || "Toronto"}, ${quote.pickup_state || "ON"} → ${quote.delivery_city || "Montreal"}, ${quote.delivery_state || "QC"}`,
            requestDate: quote.request_date || quote.requestedAt || quote.created_at || new Date().toISOString().split('T')[0],
            responseTime: quote.responseTime !== undefined ? `${quote.responseTime} hours` : (quote.response_time !== undefined ? `${quote.response_time} hours` : "2.1 hours"),
            amount: quote.totalPrice || quote.amount || quote.total_price || quote.carrier_amount || 485,
            status: quote.status || "pending",
            orderId: quote.order_id || quote.orderId || undefined,
            vehicleCount: quote.vehicleCount || quote.vehicle_count || quote.vehicles?.length || 1,
            // Enhanced status fields from backend
            quoteStatus: quote.quoteStatus,
            carrierResponseStatus: quote.carrierResponseStatus,
            statusDescription: quote.statusDescription,
            statusType: quote.statusType,
            timeWaiting: quote.timeWaiting
          }))
          setQuoteHistory(transformedQuotes)
        }

        // Transform active loads from the orders data we already loaded
        if (ordersResponse.orders && ordersResponse.orders.length > 0) {
          const carrierName = carrierResponse.carrier?.name?.toLowerCase() || carrierId.toLowerCase()
          const carrierOrders = ordersResponse.orders.filter(order => {
            return (
              order.carrier_name?.toLowerCase().includes(carrierName) ||
              order.carrier_name?.toLowerCase() === carrierId.toLowerCase() ||
              order.id.toString().includes(carrierId) ||
              order.order_id?.includes(carrierId)
            )
          })
          
          // Filter for active orders only
          const activeStatuses = ['dispatched', 'pickup_scheduled', 'in_transit']
          const activeOrders = carrierOrders.filter(order => 
            activeStatuses.includes(order.status.toLowerCase())
          )
          
          // Transform orders to match ActiveLoad interface
          const transformedLoads = activeOrders.map((order: any) => ({
            id: order.id.toString(),
            orderId: order.order_id || order.orderId || `ORD-${order.id}`,
            route: order.quote ? 
              `${order.quote.pickupCity || ''}, ${order.quote.pickupState || ''} → ${order.quote.deliveryCity || ''}, ${order.quote.deliveryState || ''}` :
              `Pickup → Delivery`,
            vehicle: order.quote?.vehicles?.[0] ? 
              `${order.quote.vehicles[0].year || ''} ${order.quote.vehicles[0].make || ''} ${order.quote.vehicles[0].model || ''}`.trim() :
              order.vehicle ? `${order.vehicle.year || ''} ${order.vehicle.make || ''} ${order.vehicle.model || ''}`.trim() : 
              "Vehicle Info N/A",
            status: order.status === 'dispatched' ? 'pickup_scheduled' : order.status.toLowerCase() as 'pickup_scheduled' | 'in_transit' | 'delivered',
            pickupDate: order.estimated_pickup_date || new Date().toISOString().split('T')[0],
            deliveryDate: order.estimated_delivery_date || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            eta: order.status === 'in_transit' ? order.estimated_delivery_date : undefined,
            customer: order.customer ? 
              `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() || order.customer.company || 'Customer' :
              'Customer Name',
          }))
          
          setActiveLoads(transformedLoads)
        } else {
          // Fallback to carrier API if no orders data
          try {
            const loadsResponse = await CarrierAPI.getCarrierActiveLoads(carrierId, { 
              status: 'dispatched,in_transit',
              limit: 20 
            })
            if (loadsResponse.success) {
              const transformedLoads = loadsResponse.loads.map((load: any) => ({
                id: load.id.toString(),
                orderId: load.order_id || load.orderId || `ORD-${load.id}`,
                route: load.route || `${load.pickup_city || ""} → ${load.delivery_city || ""}`,
                vehicle: load.vehicle || load.vehicle_info || "Vehicle Info N/A",
                status: load.status === 'dispatched' ? 'pickup_scheduled' : 'in_transit',
                pickupDate: load.pickup_date || load.pickupDate || new Date().toISOString().split('T')[0],
                deliveryDate: load.delivery_date || load.deliveryDate || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                eta: load.eta || undefined,
                customer: load.customer || load.customer_name || "Customer Name",
              }))
              setActiveLoads(transformedLoads)
            } else {
              setActiveLoads([])
            }
          } catch (error) {
            console.error('Failed to load active loads:', error)
            setActiveLoads([])
          }
        }

        // Load performance data
        const performanceResponse = await CarrierAPI.getCarrierPerformance(carrierId, { period: 'monthly', months: 6 })
        if (performanceResponse.success) {
          const transformedPerformance = performanceResponse.performance?.map((perf: any) => ({
            month: perf.month || perf.period || "Jan",
            shipments: perf.shipments || perf.load_count || 45,
            onTime: perf.onTime || perf.on_time_percentage || 97,
            revenue: perf.revenue || perf.total_revenue || 12500,
            avgResponseTime: perf.avgResponseTime || perf.avg_response_time || 2.1,
          })) || [
            { month: "Jan", shipments: 45, onTime: 97, revenue: 12500, avgResponseTime: 2.1 },
            { month: "Feb", shipments: 52, onTime: 95, revenue: 14200, avgResponseTime: 2.3 },
            { month: "Mar", shipments: 48, onTime: 98, revenue: 13100, avgResponseTime: 1.9 },
            { month: "Apr", shipments: 55, onTime: 96, revenue: 15300, avgResponseTime: 2.0 },
            { month: "May", shipments: 61, onTime: 94, revenue: 16800, avgResponseTime: 2.4 },
            { month: "Jun", shipments: 58, onTime: 97, revenue: 15900, avgResponseTime: 1.8 },
          ]
          setPerformance(transformedPerformance)
        }

        // Load notes
        const notesRes = await fetch(`/api/admin/carriers/${carrierId}/notes`)
        const notesData = await notesRes.json()
        if (notesData.success) {
          setNotes(notesData.notes)
        }

      } catch (error) {
        console.error('Error loading carrier data:', error)
        // Fallback to mock data if API fails
        setCarrier({
          id: carrierId,
          name: "Test Carrier Inc",
          dotNumber: "DOT123456",
          mcNumber: "MC789456",
          status: "active",
          rating: 4.8,
          totalShipments: 1247,
          onTimeRate: 96.5,
          damageRate: 0.2,
          contactPerson: "John Smith",
          phone: "(555) 123-4567",
          email: "john@testcarrier.com",
          address: "123 Main Street, Toronto, ON M5V 3A8",
          insuranceExpiry: "2024-12-31",
          equipmentTypes: ["Open Trailer", "Enclosed Trailer", "Single Car Trailer"],
          coverageAreas: ["Ontario", "Quebec", "British Columbia", "Alberta"],
          preferredRoutes: ["Toronto-Montreal", "Toronto-Vancouver", "Calgary-Edmonton"],
          ratePerMile: 1.85,
          lastActive: "2024-01-15T10:30:00Z",
          joinedDate: "2022-03-15",
          activeLoads: 8,
          availableCapacity: 12,
          contacts: [
            {
              id: "1",
              name: "John Smith",
              role: "Primary Contact",
              phone: "(555) 123-4567",
              email: "john@testcarrier.com",
              isPrimary: true,
            },
          ],
        })
        setQuoteHistory([])
        setActiveLoads([])
        setPerformance([])
      } finally {
        setLoading(false)
      }
    }

    loadCarrierData()
  }, [carrierId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "suspended":
        return "bg-red-100 text-red-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleAddCarrierTimelineNote = async (content: string) => {
    if (!content.trim()) throw new Error("Invalid")

    setIsAddingCarrierNote(true)
    try {
      const res = await fetch(`/api/admin/carriers/${carrierId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          author_id: 1,
          author_name: "Admin"
        })
      })
      const data = await res.json()
      if (data.success) {
        setNotes([data.note, ...notes])
        toast({ title: "Note added", description: "Your note was saved." })
        return
      }
      throw new Error(data.error || "Failed to add note")
    } catch (e) {
      console.error("Failed to add note", e)
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      })
      throw e
    } finally {
      setIsAddingCarrierNote(false)
    }
  }

  const carrierActivityTimelineItems = useMemo(() => {
    if (!notes?.length) return []
    return notes.map((n) =>
      mapGenericInternalNoteToActivityItem({
        id: String(n.id),
        content: n.content,
        authorName: n.authorName,
        type: n.type,
        timestamp: n.timestamp,
        createdAt: n.createdAt,
      })
    )
  }, [notes])

  const getQuoteStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "expired":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getCarrierResponseStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "order confirmed":
        return "bg-green-100 text-green-800"
      case "quote selected":
        return "bg-green-100 text-green-800"
      case "quote approved":
        return "bg-blue-100 text-blue-800"
      case "quote received":
        return "bg-purple-100 text-purple-800"
      case "under review":
        return "bg-yellow-100 text-yellow-800"
      case "waiting for response":
        return "bg-orange-100 text-orange-800"
      case "quote rejected":
        return "bg-red-100 text-red-800"
      case "quote expired":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-blue-100 text-blue-800"
    }
  }

  const getLoadStatusColor = (status: string) => {
    switch (status) {
      case "pickup_scheduled":
        return "bg-blue-100 text-blue-800"
      case "in_transit":
        return "bg-purple-100 text-purple-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600"
    if (rating >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  if (loading || !carrier) {
    return (
      <DashboardLayout currentPage="carriers">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-48 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="carriers">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteCarrierOpen}
          onOpenChange={setDeleteCarrierOpen}
          title="Delete carrier?"
          description="This will soft-delete (hide) the carrier and all its rates."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            const res = await fetch(`/api/admin/carriers/${carrierId}`, { method: "DELETE" })
            const data = await res.json()
            if (!res.ok || !data.success) {
              toast({ title: "Delete failed", description: data?.error || "Failed to delete carrier", variant: "destructive" })
              return
            }
            toast({ title: "Deleted", description: "Carrier deleted." })
            router.push("/admin/carriers")
          }}
        />
        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={nameForm.name || ''}
                      onChange={(e) => setNameForm({ ...nameForm, name: e.target.value })}
                      className="text-2xl font-bold"
                      placeholder="Carrier name"
                    />
                    <Button variant="outline" size="sm" onClick={saveName}>
                      <Save className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEditingName}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-gray-900">{carrier.name}</h1>
                    <Button variant="ghost" size="sm" onClick={startEditingName}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {editingStatus ? (
                    <div className="flex items-center gap-2">
                      <Select
                        value={statusForm.status}
                        onValueChange={(value) => setStatusForm({ ...statusForm, status: value })}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="suspended">Suspended</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" onClick={saveStatus}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={cancelEditingStatus}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Badge className={`${getStatusColor(carrier.status)} text-sm px-3 py-1`}>
                        {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                      </Badge>
                      <Button variant="ghost" size="sm" onClick={startEditingStatus}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  <Star className={`h-4 w-4 ${getRatingColor(carrier.rating)}`} fill="currentColor" />
                  <span className={`font-medium ${getRatingColor(carrier.rating)}`}>{carrier.rating}</span>
                </div>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                DOT: {carrier.dotNumber} | MC: {carrier.mcNumber}
              </p>
              <p className="text-sm text-gray-500">
                {carrier.totalShipments.toLocaleString()} shipments • {carrier.onTimeRate}% on-time rate •{" "}
                {carrier.activeLoads} active loads
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Carriers
              </Button>
              <Button
                onClick={handleSyncToNewApp}
                variant="outline"
                disabled={isSyncingToNewApp}
              >
                {isSyncingToNewApp ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Sync to new app
              </Button>
              <Button
                onClick={handleDeleteCarrier}
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllQuotes}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Shipments</p>
                  <p className="text-2xl font-bold">{carrier.totalShipments.toLocaleString()}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all quotes <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <Truck className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-green-600">{carrier.onTimeRate}%</p>
                  <p className="text-xs text-gray-500 mt-1">Industry avg: 92%</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Loads</p>
                  <p className="text-2xl font-bold text-purple-600">{carrier.activeLoads}</p>
                  <p className="text-xs text-gray-500 mt-1">Capacity: {carrier.availableCapacity}</p>
                </div>
                <Package className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg Response</p>
                  <p className="text-2xl font-bold text-orange-600">{avgResponseTime}</p>
                  <p className="text-xs text-gray-500 mt-1">Target: 4hrs</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="quote-history">Quote History</TabsTrigger>
            <TabsTrigger value="active-loads">Active Loads</TabsTrigger>
            <TabsTrigger value="rates">Rates</TabsTrigger>
            <TabsTrigger value="pricing-history">Pricing History</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Contact Information</CardTitle>
                    <Button variant="outline" size="sm" onClick={handleAddContact}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {carrier.contacts.map((contact) => (
                    <div key={contact.id} className="border rounded-lg p-4">
                      {editingContact === contact.id ? (
                        // Edit mode
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div className="flex-1">
                                <Input
                                  value={contactForm.name}
                                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                  className="font-medium"
                                />
                                <div className="mt-2">
                                  <Select
                                    value={contactForm.title}
                                    onValueChange={(value) => setContactForm({ ...contactForm, role: value })}
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Primary Contact">Primary Contact</SelectItem>
                                      <SelectItem value="Dispatch">Dispatch</SelectItem>
                                      <SelectItem value="Accounting">Accounting</SelectItem>
                                      <SelectItem value="Operations">Operations</SelectItem>
                                      <SelectItem value="Sales">Sales</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={saveContact}>
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={cancelEditingContact}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <Label htmlFor="phone">Phone</Label>
                              <Input
                                id="phone"
                                value={contactForm.phone}
                                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                              />
                            </div>
                            <div>
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                value={contactForm.email}
                                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                              />
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="isPrimaryEdit"
                                checked={contactForm.isPrimary || false}
                                onCheckedChange={(checked) => setContactForm({ ...contactForm, isPrimary: checked as boolean })}
                              />
                              <Label htmlFor="isPrimaryEdit" className="text-sm font-normal">
                                Set as Primary Contact
                              </Label>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="font-medium text-gray-900">
                                  {contact.name}
                                  {contact.isPrimary && (
                                    <span className="ml-2 text-xs text-blue-600 font-medium">• PRIMARY</span>
                                  )}
                                </p>
                                <Badge
                                  variant={contact.isPrimary ? "secondary" : "outline"}
                                  className="text-xs mt-1 px-2 py-0.5"
                                >
                                  {contact.title} {contact.isPrimary}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => handleMessageContact(contact)}>
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Message
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => startEditingContact(contact)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center space-x-2">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.phone}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.email}</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}

                  {/* Company Address */}
                  <div className="pt-3 border-t">
                    <div className="flex items-start space-x-3">
                      <MapPin className="h-4 w-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Company Address</p>
                        <p className="text-sm text-gray-600 mt-1">{carrier.address}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Company Details */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Company Details</CardTitle>
                    {!editingCompany ? (
                      <Button variant="ghost" size="sm" onClick={startEditingCompany}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={saveCompany}>
                          <Save className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={cancelEditingCompany}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editingCompany ? (
                    // Edit mode
                    <>
                      <div>
                        <Label htmlFor="dotNumber">DOT Number</Label>
                        <Input
                          id="dotNumber"
                          value={companyForm.dotNumber}
                          onChange={(e) => setCompanyForm({ ...companyForm, dotNumber: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="mcNumber">MC Number</Label>
                        <Input
                          id="mcNumber"
                          value={companyForm.mcNumber}
                          onChange={(e) => setCompanyForm({ ...companyForm, mcNumber: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="businessType">Business Type</Label>
                        <Select
                          value={companyForm.businessType || ""}
                          onValueChange={(value) => setCompanyForm({ ...companyForm, businessType: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select business type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="llc">LLC</SelectItem>
                            <SelectItem value="corporation">Corporation</SelectItem>
                            <SelectItem value="partnership">Partnership</SelectItem>
                            <SelectItem value="sole_proprietorship">Sole Proprietorship</SelectItem>
                            <SelectItem value="carrier">Carrier</SelectItem>
                            <SelectItem value="broker">Broker</SelectItem>
                            <SelectItem value="freight_forwarder">Freight Forwarder</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="insuranceExpiry">Insurance Expiry</Label>
                        <Input
                          id="insuranceExpiry"
                          type="date"
                          value={companyForm.insuranceExpiry}
                          onChange={(e) => setCompanyForm({ ...companyForm, insuranceExpiry: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="ratePerMile">Rate Per Mile ($)</Label>
                        <Input
                          id="ratePerMile"
                          type="number"
                          step="0.01"
                          value={companyForm.ratePerMile}
                          onChange={(e) => setCompanyForm({ ...companyForm, ratePerMile: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="address">Company Address</Label>
                        <Input
                          id="address"
                          value={companyForm.address}
                          placeholder="123 Main St, City, Province/State, Postal Code"
                          onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    // View mode
                    <>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">DOT Number:</span>
                        <span className="text-sm font-medium">{carrier.dotNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">MC Number:</span>
                        <span className="text-sm font-medium">{carrier.mcNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Business Type:</span>
                        <span className="text-sm font-medium">{carrier.businessType || 'Not specified'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Insurance Expiry:</span>
                        <span className="text-sm font-medium">{carrier.insuranceExpiry}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Joined:</span>
                        <span className="text-sm font-medium">{carrier.joinedDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Last Active:</span>
                        <span className="text-sm font-medium">{new Date(carrier.lastActive).toLocaleDateString()}</span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Pricing Settings - full width after Contact | Company row (match reference design) */}
            <Card className="border border-gray-200 bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-gray-900">Pricing Settings</CardTitle>
                  <Button variant="outline" size="sm" onClick={openEditPricing} className="bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100">
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit Pricing Settings
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Fuel Surcharge Type</p>
                    <p className="text-base font-medium text-gray-900">
                      {carrier?.fuel_surcharge_type === "NA"
                        ? "N/A"
                        : carrier?.fuel_surcharge_type === "INCLUDED_IN_BASE"
                          ? "Included In Base"
                          : carrier?.fuel_surcharge_type === "PERCENTAGE_BASED"
                            ? "Percentage Based"
                            : "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Current Fuel Surcharge %</p>
                    <p className="text-base font-medium text-gray-900">
                      {carrier?.fuel_surcharge != null ? `${carrier.fuel_surcharge}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Effective Date</p>
                    <p className="text-base font-medium text-gray-900">
                      {carrier?.fuel_surcharge_effective_date || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Last Updated</p>
                    <p className="text-base font-medium text-gray-900">
                      {carrier?.last_pricing_updated_at
                        ? `${new Date(carrier.last_pricing_updated_at).toLocaleDateString()}${carrier.last_pricing_updated_by_name ? ` by ${carrier.last_pricing_updated_by_name}` : ""}`
                        : "—"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Notes</p>
                  <div className="rounded-md border border-gray-200 bg-blue-50/80 px-3 py-2.5">
                    <p className="text-sm text-gray-800">{carrier?.fuel_surcharge_notes || "—"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Coverage Areas */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Coverage Areas &amp; Equipment</CardTitle>
                  {!editingCoverage ? (
                    <Button variant="ghost" size="sm" onClick={startEditingCoverage}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={saveCoverage}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={cancelEditingCoverage}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingCoverage ? (
                  // Edit mode
                  <div className="space-y-6">
                    <div>
                      <Label className="text-base font-medium">Equipment Types</Label>
                      <div className="flex flex-wrap gap-2 mt-2 mb-3">
                        {coverageForm.equipmentTypes?.map((equipment: string) => (
                          <Badge key={equipment} variant="outline" className="flex items-center gap-1">
                            {equipment}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeEquipmentType(equipment)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add equipment type"
                          value={newEquipment}
                          onChange={(e) => setNewEquipment(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && addEquipmentType()}
                        />
                        <Button type="button" onClick={addEquipmentType}>
                          Add
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-base font-medium">Coverage Areas</Label>
                      <div className="flex flex-wrap gap-2 mt-2 mb-3">
                        {coverageForm.coverageAreas?.map((area: string) => (
                          <Badge key={area} variant="secondary" className="flex items-center gap-1">
                            {area}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeCoverageArea(area)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add coverage area"
                          value={newArea}
                          onChange={(e) => setNewArea(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && addCoverageArea()}
                        />
                        <Button type="button" onClick={addCoverageArea}>
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  // View mode
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">Service Areas</h4>
                      <div className="flex flex-wrap gap-2">
                        {carrier.coverageAreas.map((area) => (
                          <Badge key={area} variant="secondary">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-medium mb-2">Equipment Types</h4>
                      <div className="flex flex-wrap gap-2">
                        {carrier.equipmentTypes.map((equipment) => (
                          <Badge key={equipment} variant="outline">
                            {equipment}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Documents Section - in Overview only */}
            <div className="mt-4">
              <DocumentsManager carrierId={carrierId} />
            </div>

            <ActivityTimelineCard
              formIdPrefix={`carrier-${carrierId}-activity`}
              items={carrierActivityTimelineItems}
              onAddNote={handleAddCarrierTimelineNote}
              isSubmitting={isAddingCarrierNote}
              textareaPlaceholder="Write a note about this carrier…"
              emptyMessage={
                <>
                  No activity yet. Use <span className="font-semibold text-[#001F3F]">Add note</span> above to record
                  internal notes about this carrier.
                </>
              }
            />
          </TabsContent>

          <TabsContent value="quote-history" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Quote History</CardTitle>
                    <CardDescription>Recent quotes submitted by this carrier</CardDescription>
                  </div>
                  <Button onClick={handleViewAllQuotes} variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    View All Quotes
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {quoteHistory.map((quote) => (
                    <div key={quote.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <h4 
                            className="font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                            onClick={() => handleViewQuoteDetails(quote.quoteId)}
                          >
                            {quote.quoteId}
                          </h4>
                          
                          {/* Primary Status Badge - Shows carrier-specific response status */}
                          <Badge className={getCarrierResponseStatusColor(quote.carrierResponseStatus || quote.status)}>
                            {quote.carrierResponseStatus || quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
                          </Badge>
                          
                          {/* Status Type Indicator */}
                          {quote.statusType === 'order' && (
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                              Confirmed Order
                            </Badge>
                          )}
                          {quote.statusType === 'pending_request' && (
                            <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700">
                              Awaiting Response
                            </Badge>
                          )}
                          {quote.statusType === 'carrier_quote' && (
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                              Quote Response
                            </Badge>
                          )}
                          
                          {/* Order ID Badge */}
                          {quote.orderId && (
                            <Badge variant="outline" className="text-xs">
                              Order: {quote.orderId}
                            </Badge>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${quote.amount.toLocaleString()}</p>
                          <p className="text-xs text-gray-500">{quote.vehicleCount} vehicle(s)</p>
                        </div>
                      </div>
                      
                      {/* Status Description */}
                      {quote.statusDescription && (
                        <div className="mb-3 p-2 bg-gray-50 rounded text-sm text-gray-700">
                          <p className="italic">{quote.statusDescription}</p>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Route</p>
                          <p className="font-medium">{quote.route}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Request Date</p>
                          <p className="font-medium">{quote.requestDate}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Response Time</p>
                          <p className="font-medium">{quote.responseTime}</p>
                        </div>
                      </div>
                      <div className="flex justify-end mt-3">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleViewQuoteDetails(quote.quoteId)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="active-loads" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Active Loads</CardTitle>
                    <CardDescription>Orders dispatched (awaiting pickup) or in transit assigned to this carrier</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{activeLoads.length} Active Loads</Badge>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700">
                      {activeLoads.filter(load => load.status === 'pickup_scheduled').length} Dispatched
                    </Badge>
                    <Badge variant="outline" className="bg-purple-50 text-purple-700">
                      {activeLoads.filter(load => load.status === 'in_transit').length} In Transit
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {activeLoads.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Loads</h3>
                    <p className="text-gray-500">
                      This carrier currently has no orders that are dispatched or in transit.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeLoads.map((load) => (
                      <div key={load.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <h4 
                              className="font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                              onClick={() => router.push(`/admin/orders/${load.id}`)}
                            >
                              {load.orderId}
                            </h4>
                            <Badge className={getLoadStatusColor(load.status)}>
                              {load.status === 'pickup_scheduled' ? 'Dispatched (Awaiting Pickup)' : 'In Transit'}
                            </Badge>
                            {load.status === 'in_transit' && (
                              <Badge variant="outline" className="bg-green-50 text-green-700">
                                Moving
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => router.push(`/admin/orders/${load.id}`)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View Order
                            </Button>
                            <Button variant="outline" size="sm">
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Contact
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600 font-medium">Customer</p>
                            <p className="text-gray-900">{load.customer}</p>
                          </div>
                          <div>
                            <p className="text-gray-600 font-medium">Route</p>
                            <p className="text-gray-900">{load.route}</p>
                          </div>
                          <div>
                            <p className="text-gray-600 font-medium">Vehicle</p>
                            <p className="text-gray-900">{load.vehicle}</p>
                          </div>
                          <div>
                            <p className="text-gray-600 font-medium">
                              {load.status === "in_transit" ? "Estimated Delivery" : "Pickup Date"}
                            </p>
                            <p className="text-gray-900 font-medium">
                              {load.status === "in_transit" ? 
                                (load.eta ? new Date(load.eta).toLocaleDateString() : 'TBD') : 
                                new Date(load.pickupDate).toLocaleDateString()
                              }
                            </p>
                          </div>
                        </div>
                        
                        {/* Status-specific additional info */}
                        {load.status === 'pickup_scheduled' && (
                          <div className="mt-3 p-2 bg-blue-50 rounded text-sm">
                            <p className="text-blue-800">
                              <Clock className="h-4 w-4 inline mr-1" />
                              Ready for pickup - Carrier should schedule pickup with customer
                            </p>
                          </div>
                        )}
                        
                        {load.status === 'in_transit' && (
                          <div className="mt-3 p-2 bg-purple-50 rounded text-sm">
                            <p className="text-purple-800">
                              <Truck className="h-4 w-4 inline mr-1" />
                              Vehicle is currently in transit to delivery location
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rates" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search rates by route..."
                    value={ratesSearch}
                    onChange={(e) => setRatesSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={ratesVehicleFilter} onValueChange={setRatesVehicleFilter}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="All Vehicles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Vehicles</SelectItem>
                    {Array.from(new Set(carrierRates.map((r: any) => r.vehicle_type || r.vehicleType).filter(Boolean))).sort().map((vt: string) => (
                      <SelectItem key={vt} value={vt}>{vt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button variant="outline" onClick={() => setShowRatesUploadModal(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Import CSV
                </Button>
                <Button onClick={() => setShowRatesAddModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rate
                </Button>
              </div>
            </div>

            <Card>
              <div className="overflow-x-auto">
                {carrierRatesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-medium">ROUTE</TableHead>
                        <TableHead className="font-medium">PICKUP</TableHead>
                        <TableHead className="font-medium">DELIVERY</TableHead>
                        <TableHead className="font-medium">VEHICLE TYPE</TableHead>
                        <TableHead className="font-medium">BASE</TableHead>
                        <TableHead className="font-medium">FUEL %</TableHead>
                        <TableHead className="font-medium">TOTAL</TableHead>
                        <TableHead className="font-medium">VALID FROM</TableHead>
                        <TableHead className="font-medium">LAST UPDATED</TableHead>
                        <TableHead className="font-medium">SOURCE</TableHead>
                        <TableHead className="font-medium w-[140px]">ACTIONS</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {carrierRates.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                            No rates found. Use &quot;Add Rate&quot; or &quot;Import CSV&quot; to add rates.
                          </TableCell>
                        </TableRow>
                      ) : (
                        carrierRates.map((rate: any) => {
                          const from = (rate.route?.from ?? `${rate.fromCity ?? ""}, ${rate.fromState ?? ""}`.trim()) || "—"
                          const to = (rate.route?.to ?? `${rate.toCity ?? ""}, ${rate.toState ?? ""}`.trim()) || "—"
                          const routeLabel = `${from} → ${to}`
                          const vehicleType = rate.vehicle_type ?? rate.vehicleType ?? "—"
                          const base = rate.base_price ?? rate.basePrice ?? 0
                          const fuelPct = rate.fuel_surcharge ?? rate.fuelSurcharge ?? pricingStats?.current_fuel_surcharge ?? 0
                          const total = rate.price ?? rate.totalRate ?? 0
                          const validFrom = rate.received_at ? new Date(rate.received_at).toISOString().slice(0, 10) : "—"
                          const lastUpdated = rate.updated_at ? new Date(rate.updated_at).toISOString().slice(0, 10) : "—"
                          return (
                            <TableRow key={rate.id}>
                              <TableCell className="font-medium">{routeLabel}</TableCell>
                              <TableCell>{from}</TableCell>
                              <TableCell>{to}</TableCell>
                              <TableCell>
                                <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                                  {vehicleType}
                                </span>
                              </TableCell>
                              <TableCell>${Number(base).toLocaleString()}</TableCell>
                              <TableCell>{fuelPct != null ? `${fuelPct}%` : "—"}</TableCell>
                              <TableCell className="font-bold">${Number(total).toLocaleString()}</TableCell>
                              <TableCell>{validFrom}</TableCell>
                              <TableCell>{lastUpdated}</TableCell>
                              <TableCell>
                                <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                                  {getRateSourceLabel(rate.source ?? rate.sourceType ?? "")}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setRateToEdit({
                                      id: rate.id,
                                      base_price: rate.base_price ?? rate.basePrice,
                                      fuel_surcharge: rate.fuel_surcharge ?? rate.fuelSurcharge,
                                      route: rate.route,
                                      vehicle_type: rate.vehicle_type ?? rate.vehicleType,
                                    })}
                                    title="Edit rate"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                                    <Link
                                      href={`/admin/rates?carrier=${encodeURIComponent(carrier?.name ?? "")}&highlight=${rate.id}`}
                                      title="View rate"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Link>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })
                      )}
                    </TableBody>
                  </Table>
                )}
              </div>
              <CardFooter className="border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  % Fuel % is inherited from carrier pricing settings. Current: {pricingStats?.current_fuel_surcharge != null ? `${pricingStats.current_fuel_surcharge}%` : "—"}
                </p>
              </CardFooter>
            </Card>

            {ratesPagination && ratesPagination.total_items > 0 && (
              <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">
                        Showing {((ratesPagination.current_page - 1) * ratesPagination.per_page) + 1} to {Math.min(ratesPagination.current_page * ratesPagination.per_page, ratesPagination.total_items)} of {ratesPagination.total_items} rates
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">Show:</span>
                        <Select value={String(ratesPerPage)} onValueChange={(v) => handleRatesPageSizeChange(parseInt(v))} disabled={carrierRatesLoading}>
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
                      <Button variant="outline" size="sm" onClick={() => handleRatesPageChange(ratesPagination.current_page - 1)} disabled={!ratesPagination.has_prev_page || carrierRatesLoading} className="h-8 px-3">
                        <ChevronLeft className="h-3 w-3" /> Previous
                      </Button>
                      {Array.from({ length: Math.min(5, ratesPagination.total_pages) }, (_, i) => {
                        const pageNum = ratesPagination.total_pages <= 5 ? i + 1 : ratesPagination.current_page <= 3 ? i + 1 : ratesPagination.current_page >= ratesPagination.total_pages - 2 ? ratesPagination.total_pages - 4 + i : ratesPagination.current_page - 2 + i
                        return (
                          <Button key={pageNum} variant={ratesPagination.current_page === pageNum ? "default" : "outline"} size="sm" onClick={() => handleRatesPageChange(pageNum)} disabled={carrierRatesLoading} className="h-8 w-8 p-0 text-xs">
                            {pageNum}
                          </Button>
                        )
                      })}
                      <Button variant="outline" size="sm" onClick={() => handleRatesPageChange(ratesPagination.current_page + 1)} disabled={!ratesPagination.has_next_page || carrierRatesLoading} className="h-8 px-3">
                        Next <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <UploadRatesModal
              isOpen={showRatesUploadModal}
              onClose={() => setShowRatesUploadModal(false)}
              onUploaded={() => { setShowRatesUploadModal(false); loadCarrierRates() }}
              fixedCarrierName={carrier?.name ?? undefined}
              fixedCarrierId={carrier?.id ?? undefined}
            />
            <AddRateModal
              isOpen={showRatesAddModal}
              onClose={() => setShowRatesAddModal(false)}
              onSaved={() => { setShowRatesAddModal(false); loadCarrierRates(); loadRateChangeHistory() }}
              defaultCarrierName={carrier?.name ?? undefined}
              lockCarrier
            />
            <EditRateModal
              open={!!rateToEdit}
              onOpenChange={(open) => !open && setRateToEdit(null)}
              rate={rateToEdit}
              onSaved={() => { loadCarrierRates(); loadRateChangeHistory(); setRateToEdit(null) }}
            />
          </TabsContent>

          <TabsContent value="pricing-history" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-muted-foreground">Current Fuel Surcharge</p>
                  <p className="text-2xl font-bold">
                    {pricingStats?.current_fuel_surcharge != null ? `${pricingStats.current_fuel_surcharge}%` : "—"}
                  </p>
                  {pricingStats?.effective_date && (
                    <p className="text-xs text-muted-foreground mt-1">Effective {pricingStats.effective_date}</p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-muted-foreground">Avg Base Rate</p>
                  <p className="text-2xl font-bold">
                    {pricingStats?.avg_base_rate != null ? `$${Number(pricingStats.avg_base_rate).toLocaleString()}` : "—"}
                  </p>
                  {pricingStats && pricingStats.rates_count > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">Across {pricingStats.rates_count} rates</p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-muted-foreground">Rate Updates This Quarter</p>
                  <p className="text-2xl font-bold">{pricingStats?.rate_updates_this_quarter ?? "—"}</p>
                  <p className="text-xs text-muted-foreground mt-1">Q{Math.floor(new Date().getMonth() / 3) + 1} {new Date().getFullYear()}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-muted-foreground">Last Pricing Update</p>
                  <p className="text-2xl font-bold">{pricingStats?.last_pricing_update || "—"}</p>
                  {pricingStats?.last_pricing_updated_by_name && (
                    <p className="text-xs text-muted-foreground mt-1">By {pricingStats.last_pricing_updated_by_name}</p>
                  )}
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>% Fuel Surcharge History</CardTitle>
                <CardDescription>Changes to fuel surcharge over time</CardDescription>
              </CardHeader>
              <CardContent>
                {pricingHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No fuel surcharge history yet.</p>
                ) : (
                  <ul className="space-y-4">
                    {pricingHistory.map((entry, idx) => (
                      <li key={entry.id} className="flex gap-4">
                        <div className={`flex-shrink-0 w-3 h-3 rounded-full mt-1.5 ${idx === 0 ? "bg-blue-600" : "bg-gray-300"}`} />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">
                              {new Date(entry.effective_date).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                            </span>
                            {entry.fuel_surcharge != null && (
                              <Badge variant={idx === 0 ? "default" : "secondary"}>
                                {entry.fuel_surcharge}%
                              </Badge>
                            )}
                          </div>
                          {(entry.updated_by_name || entry.notes) && (
                            <p className="text-sm text-muted-foreground mt-0.5">
                              {entry.updated_by_name && `Updated by ${entry.updated_by_name}`}
                              {entry.updated_by_name && entry.notes && " • "}
                              {entry.notes}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <CardTitle>Rate Change History</CardTitle>
                </div>
                <CardDescription>Individual rate changes over time (base price, fuel %, total)</CardDescription>
              </CardHeader>
              <CardContent>
                {rateChangeHistoryLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : rateChangeHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No rate change history yet. Changes when you add or update manual rates will appear here.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="font-medium">DATE</TableHead>
                          <TableHead className="font-medium">ROUTE</TableHead>
                          <TableHead className="font-medium">VEHICLE</TableHead>
                          <TableHead className="font-medium">PREV BASE</TableHead>
                          <TableHead className="font-medium">NEW BASE</TableHead>
                          <TableHead className="font-medium">PREV FUEL %</TableHead>
                          <TableHead className="font-medium">NEW FUEL %</TableHead>
                          <TableHead className="font-medium">PREV TOTAL</TableHead>
                          <TableHead className="font-medium">NEW TOTAL</TableHead>
                          <TableHead className="font-medium">UPDATED BY</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rateChangeHistory.map((h) => (
                          <TableRow key={h.id}>
                            <TableCell>{new Date(h.changedAt).toISOString().slice(0, 10)}</TableCell>
                            <TableCell>{h.route}</TableCell>
                            <TableCell>
                              <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                                {h.vehicleType ?? "—"}
                              </span>
                            </TableCell>
                            <TableCell>{h.prevBasePrice != null ? `$${Number(h.prevBasePrice).toLocaleString()}` : "—"}</TableCell>
                            <TableCell className="font-bold">${Number(h.newBasePrice).toLocaleString()}</TableCell>
                            <TableCell>{h.prevFuelSurcharge != null ? `${h.prevFuelSurcharge}%` : "—"}</TableCell>
                            <TableCell className="font-bold">{h.newFuelSurcharge}%</TableCell>
                            <TableCell>{h.prevTotalRate != null ? `$${Number(h.prevTotalRate).toLocaleString()}` : "—"}</TableCell>
                            <TableCell className="font-bold">${Number(h.newTotalRate).toLocaleString()}</TableCell>
                            <TableCell>{h.updatedBy}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
                {rateChangeHistoryPagination && rateChangeHistoryPagination.total_items > 0 && rateChangeHistoryPagination.total_pages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
                    <p className="text-sm text-muted-foreground">
                      Showing {(rateChangeHistoryPagination.current_page - 1) * rateChangeHistoryPagination.per_page + 1}–
                      {Math.min(rateChangeHistoryPagination.current_page * rateChangeHistoryPagination.per_page, rateChangeHistoryPagination.total_items)} of {rateChangeHistoryPagination.total_items}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!rateChangeHistoryPagination.has_prev_page || rateChangeHistoryLoading}
                        onClick={() => setRateChangeHistoryPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-3 w-3 mr-1" /> Previous
                      </Button>
                      <span className="text-sm text-muted-foreground px-2">
                        Page {rateChangeHistoryPagination.current_page} of {rateChangeHistoryPagination.total_pages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!rateChangeHistoryPagination.has_next_page || rateChangeHistoryLoading}
                        onClick={() => setRateChangeHistoryPage((p) => p + 1)}
                      >
                        Next <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>

        {/* Edit Pricing Settings modal - image 2 & 3 */}
        <Dialog open={editPricingOpen} onOpenChange={setEditPricingOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Pricing Settings</DialogTitle>
              <CardDescription>
                Update fuel surcharge settings for {carrier?.name || "this carrier"}.
              </CardDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Fuel Surcharge Type</Label>
                <Select
                  value={pricingForm.fuelSurchargeType}
                  onValueChange={(v) => setPricingForm({ ...pricingForm, fuelSurchargeType: v as "NA" | "PERCENTAGE_BASED" | "INCLUDED_IN_BASE" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NA">N/A</SelectItem>
                    <SelectItem value="PERCENTAGE_BASED">Percentage Based</SelectItem>
                    <SelectItem value="INCLUDED_IN_BASE">Included In Base</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {pricingForm.fuelSurchargeType === "PERCENTAGE_BASED" && (
                <div>
                  <Label>Current Fuel Surcharge %</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      step={0.1}
                      value={pricingForm.fuelSurcharge}
                      onChange={(e) => setPricingForm({ ...pricingForm, fuelSurcharge: e.target.value })}
                      placeholder="e.g. 26"
                    />
                    <span className="text-muted-foreground">%</span>
                  </div>
                </div>
              )}
              <div>
                <Label>Effective Date</Label>
                <Input
                  type="date"
                  value={pricingForm.effectiveDate}
                  onChange={(e) => setPricingForm({ ...pricingForm, effectiveDate: e.target.value })}
                />
              </div>
              <div>
                <Label>Notes (optional)</Label>
                <Textarea
                  value={pricingForm.notes}
                  onChange={(e) => setPricingForm({ ...pricingForm, notes: e.target.value })}
                  placeholder="e.g. Standard fuel surcharge for Q1 2026"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditPricingOpen(false)} disabled={savingPricing}>
                Cancel
              </Button>
              <Button onClick={savePricing} disabled={savingPricing}>
                {savingPricing ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Add Contact Modal */}
      <Dialog open={addContactModalOpen} onOpenChange={setAddContactModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Contact</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="contactName">Name *</Label>
              <Input
                id="contactName"
                value={newContactForm.name}
                onChange={(e) => setNewContactForm({ ...newContactForm, name: e.target.value })}
                placeholder="John Smith"
              />
            </div>
            <div>
              <Label htmlFor="contactEmail">Email *</Label>
              <Input
                id="contactEmail"
                type="email"
                value={newContactForm.email}
                onChange={(e) => setNewContactForm({ ...newContactForm, email: e.target.value })}
                placeholder="john@carrier.com"
              />
            </div>
            <div>
              <Label htmlFor="contactRole">Role</Label>
              <Select
                value={newContactForm.role}
                onValueChange={(value) => setNewContactForm({ ...newContactForm, role: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Primary Contact">Primary Contact</SelectItem>
                  <SelectItem value="Dispatch">Dispatch</SelectItem>
                  <SelectItem value="Accounting">Accounting</SelectItem>
                  <SelectItem value="Operations">Operations</SelectItem>
                  <SelectItem value="Sales">Sales</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="contactPhone">Phone</Label>
              <Input
                id="contactPhone"
                value={newContactForm.phone}
                onChange={(e) => setNewContactForm({ ...newContactForm, phone: e.target.value })}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isPrimary"
                checked={newContactForm.isPrimary}
                onCheckedChange={(checked) => setNewContactForm({ ...newContactForm, isPrimary: checked as boolean })}
              />
              <Label htmlFor="isPrimary" className="text-sm font-normal">
                Primary Contact
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddContactModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveNewContact}>
              Add Contact
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  )
}