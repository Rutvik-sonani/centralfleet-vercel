"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { format, isValid } from "date-fns"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import GoogleMapsRoute from "@/components/ui/google-maps-route"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import QuoteDocuments from "@/components/quotes/quote-documents"
import EditableField from "@/components/admin/editable-field"
import OrganizationContactPicker from "@/components/ui/organization-contact-picker"
// import DashboardLayout from "@/components/layout/dashboard-layout"

import DashboardLayout from "@/components/layout/admin-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import { useToast } from "@/hooks/use-toast"
import { useIsMobile } from "@/hooks/use-mobile"
import useCarrierRequests from "@/hooks/useCarrierRequests"
import useCarrierQuotes, { CarrierQuoteSummary } from "@/hooks/useCarrierQuotes"
import useCarriers, { Carrier } from "@/hooks/useCarriers"
import useManualQuotes from "@/hooks/useManualQuotes"
import { useCarrierCost } from "@/hooks/useCarrierCost"
import { MAX_CARRIER_REQUESTS_PER_SEND } from "@/lib/constants/carrier-request"
import QuoteTimelineWrapper from "@/components/admin/QuoteTimelineWrapper"
import { ActivityTimelineCard } from "@/components/admin/activity-timeline-card"
import { quoteNoteToActivityItem, buildQuoteResendPayload } from "@/lib/utils/activity-timeline"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Check,
  Plus,
  MessageCircle,
  Download,
  Package,
  Upload,
  FileText,
  Phone,
  Mail,
  Map,
  Search,
  Send,
  Users,
  User,
  Calendar as CalendarIcon,
  Star,
  X,
  Edit,
  Share,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Target,
  BookmarkPlus,
  MessageSquare,
  FileCheck,
  ThumbsUp,
  ThumbsDown,
  ArrowUpDown,
  Heart,
  StarIcon,
  Globe,
  Navigation,
  Filter,
  SortDesc,
  Eye,
  TrendingUp,
  MoreHorizontal,
  AlertCircle,
  Info,
  RefreshCw,
  Truck,
  Building,
  XCircle,
  CheckCircle2,
  ArrowRight,
  Edit3,
  Loader2,
  Shield,
  AlertTriangle,
  Copy,
  Trash2
} from "lucide-react"

import { getQuoteExpirationStatus } from "@/lib/utils/quote-expiration"

// Enhanced timeline utilities
import {
  getStepStyles,
  getConnectorStyles,
  getStepTextStyles,
  formatMetricsText,
  getWarningMessage,
  calculateProgress,
  type Step as TimelineStep,
} from "./timeline-utilities"

interface Quote {
  id: string
  userId?: number
  customer: {
    id: string
    name: string
    contact: string
    phone: string
    email: string
  }
  route: {
    from: string
    to: string
    distance: string
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
      notes: string
      city: string
      state: string
      zip?: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
      notes: string
      city: string
      state: string
      zip?: string
    }
  }
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    type?: string
    vin: string
    condition: string
    transportType: string
  }>
  pricing?: {
    pricePerVehicle: number
    totalPrice: number
    validUntil: string
    transitDays?: string
    margin: number
    carrierCost: number
  }
  status:
  | "new_request"
  | "sourcing_rates"
  | "ready_for_review"
  | "sent_to_customer"
  | "quote_accepted"
  | "quote_rejected"
  | "quote_cancelled"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  assignedVA: string
  assignedVaUserId?: number | null
  priority: "low" | "medium" | "high" | "urgent"
  specialRequirements?: string[]
  dealerName?: string
  specialInstructions?: string
  carrierCost?: number
  transitDays?: string
}

// Enhanced interfaces for carrier management
interface CarrierPreference {
  carrierId: string
  carrierName: string
  rating: number
  preferredMargin: number
  lastUsed: string
  performanceScore: number
  totalJobs: number
  successRate: number
  avgResponseTime: string
  specialties: string[]
  notes: string
  isPreferred: boolean
  status: 'active' | 'inactive' | 'blocked'
  location: string
  contactPerson: string
  contactPhone: string
  contactEmail: string
}

interface CarrierRequest {
  id: string
  carrierId: string
  carrierName: string
  requestDate: string
  status: 'pending' | 'responded' | 'declined' | 'expired'
  responseDate?: string
  quoteAmount?: number
  validUntil?: string
  specialTerms?: string
  margin?: number
  notes?: string
  estimatedDays?: number
  lastFollowUp?: string
  followUpCount: number
  // Enhanced deadline tracking fields
  responseDeadline: string
  priority: 'standard' | 'urgent' | 'rush'
  bonusIncentive?: number
  isOverdue?: boolean
  hoursRemaining?: number
  adminNotes?: string
}

interface ReceivedQuote {
  id: string
  carrierId: string
  carrierName: string
  carrierRating: number
  quoteAmount: number
  customerPrice: number
  margin: number
  marginPercentage: number
  validUntil: string
  responseTime: string
  specialTerms: string
  insuranceIncluded: boolean
  trackingAvailable: boolean
  estimatedDelivery: string
  notes: string
  attachments: string[]
  isSelected: boolean
  competitiveScore: number
  recommendationReason: string
  estimatedDays: number
  services: string[]
  contactInfo: {
    name: string
    phone: string
    email: string
  }
}

interface HistoricalRateSignal {
  id: string
  carrierId?: string | null
  carrierName: string
  totalRate: number
  basePrice: number | null
  fuelSurcharge: number | null
  vehicleType: string
  equipmentType?: string
  from: string
  to: string
  updatedAt: string
  matchType: "exact" | "near" | "reverse"
  pickupDistanceKm: number | null
  dropoffDistanceKm: number | null
}

interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
  category: 'initial_request' | 'follow_up' | 'reminder' | 'selected' | 'declined'
  isDefault: boolean
}

interface EditQuoteData {
  customerPrice: number
  validUntil: Date | undefined | null
}

// Utility function to get status-specific quotes
const getStatusSpecificQuotes = (
  status: string,
  quoteId: string,
  quote: Quote | null,
  carrierCost: number,
): ReceivedQuote[] => {
  // For new requests, return empty array
  if (status === "new_request") {
    return []
  }

  // Mock data based on status for demonstration
  // In a real app, this would fetch from your API
  const mockQuotes: ReceivedQuote[] = []

  if (status === "sourcing_rates" || status === "ready_for_review" || status === "sent_to_customer") {
    // Return mock quotes if carrierCost > 0, indicating quotes were received
    if (carrierCost > 0) {
      mockQuotes.push({
        id: `quote-${quoteId}-1`,
        carrierId: "carrier-1",
        carrierName: "Swift Transport",
        carrierRating: 4.8,
        quoteAmount: carrierCost,
        customerPrice: quote?.pricing?.totalPrice || carrierCost * 1.25,
        margin: quote?.pricing?.totalPrice ? quote.pricing.totalPrice - carrierCost : carrierCost * 0.25,
        marginPercentage: quote?.pricing?.totalPrice ? ((quote.pricing.totalPrice - carrierCost) / quote.pricing.totalPrice) * 100 : 25,
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        responseTime: "2h",
        specialTerms: "",
        insuranceIncluded: true,
        trackingAvailable: true,
        estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        notes: "Standard transport service",
        attachments: [],
        isSelected: true,
        competitiveScore: 85,
        recommendationReason: "Best value with reliable service",
        estimatedDays: 5,
        services: ["Door-to-door", "Insurance included"],
        contactInfo: {
          name: "John Smith",
          phone: "(555) 123-4567",
          email: "john@swifttransport.com"
        }
      })
    }
  }

  return mockQuotes
}

const cleanValue = (value?: string | null): string => (value || "").trim()

const buildVehicleName = (vehicle?: {
  year?: string
  make?: string
  model?: string
  type?: string
} | null): string => {
  if (!vehicle) return "N/A"
  const name = [cleanValue(vehicle.year), cleanValue(vehicle.make), cleanValue(vehicle.model), cleanValue(vehicle.type)]
    .filter(Boolean)
    .join(" ")
  return name || "N/A"
}

const buildCityState = (city?: string | null, state?: string | null): string => {
  const value = [cleanValue(city), cleanValue(state)].filter(Boolean).join(", ")
  return value || "N/A"
}

function extractCityFromPlace(place?: google.maps.places.PlaceResult): string {
  const components = place?.address_components
  if (!components?.length) return ""
  const locality = components.find((component) => component.types.includes("locality"))
  const postalTown = components.find((component) => component.types.includes("postal_town"))
  const sublocality = components.find((component) =>
    component.types.includes("sublocality") || component.types.includes("administrative_area_level_2")
  )
  return locality?.long_name || postalTown?.long_name || sublocality?.long_name || ""
}

function extractProvinceFromPlace(place?: google.maps.places.PlaceResult): string {
  const province = place?.address_components?.find((component) =>
    component.types.includes("administrative_area_level_1")
  )
  return (province?.short_name || "").toUpperCase()
}

export default function AdminQuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.id as string
  const { toast } = useToast()
  const isMobile = useIsMobile()
  const { user } = useAuth()
  const [recommendationStats, setRecommendationStats] = useState(false)
  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [recommendedCarrierIds, setRecommendedCarrierIds] = useState<Set<string>>(new Set())

  // Enhanced state management
  const [quote, setQuote] = useState<Quote | null>(null)
  const [availableVaUsers, setAvailableVaUsers] = useState<Array<{ id: number; name: string; email: string }>>([])
  const [isSavingVa, setIsSavingVa] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncingToNewApp, setIsSyncingToNewApp] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [emptyApiCallCount, setEmptyApiCallCount] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [quoteNeighbors, setQuoteNeighbors] = useState<{
    prev: string | null
    next: string | null
  }>({ prev: null, next: null })
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [carrierSearchTerm, setCarrierSearchTerm] = useState('')
  const carrierSearchTermRef = useRef('')
  const [showCarrierDropdown, setShowCarrierDropdown] = useState(false)
  const [modalCarriers, setModalCarriers] = useState<Carrier[]>([])
  const [modalCarrierLoading, setModalCarrierLoading] = useState(false)
  const [activeCarrierActionMenuId, setActiveCarrierActionMenuId] = useState<string | null>(null)
  const [manualQuoteForm, setManualQuoteForm] = useState({
    carrier: '',
    quoteAmount: '',
    includeFuelSurcharge: false,
    fuelSurchargePercent: '',
    transitTime: '',
    validUntil: '',
    notes: ''
  })
  const [sourcingMetrics, setSourcingMetrics] = useState<{
    contacted: number
    responded: number
    pending: number
    bestQuote: number | null
  } | null>(null)
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(false)
  const [isSavingQuote, setIsSavingQuote] = useState(false)
  const [showEditQuoteModal, setShowEditQuoteModal] = useState(false)
  const [editingQuote, setEditingQuote] = useState<any>(null)
  const [showMap, setShowMap] = useState(false)
  const [showSendQuoteConfirmation, setShowSendQuoteConfirmation] = useState(false)
  const [isSendingQuote, setIsSendingQuote] = useState(false)
  const [sendQuoteNotifyEmail, setSendQuoteNotifyEmail] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [showChangeCustomerModal, setShowChangeCustomerModal] = useState(false)
  const [changeCustomerPickerKey, setChangeCustomerPickerKey] = useState(0)
  const [selectedContactUserId, setSelectedContactUserId] = useState<number | null>(null)
  const [isChangingCustomer, setIsChangingCustomer] = useState(false)
  const [isCancellingQuote, setIsCancellingQuote] = useState(false)
  const [isAddingActivityNote, setIsAddingActivityNote] = useState(false)
  const [carrierCost, setCarrierCost] = useState<number>(0)
  const [editQuoteData, setEditQuoteData] = useState<EditQuoteData>({
    customerPrice: 0,
    validUntil: undefined,
  })

  // Inline editing state
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [isClient, setIsClient] = useState(false)
  const [editingVehicleIndex, setEditingVehicleIndex] = useState<number>(0)
  const [validationErrors, setValidationErrors] = useState<{
    customerPrice?: string;
    transitDays?: string;
  }>({})
  const [editValues, setEditValues] = useState({
    customerPrice: 0,
    validUntil: "",
    // Vehicle fields
    year: "",
    make: "",
    model: "",
    type: "",
    vin: "",
    condition: "",
    transportType: "",
    // Route fields
    pickupAddress: "",
    pickupCity: "",
    pickupState: "",
    pickupDate: "",
    pickupContact: "",
    pickupPhone: "",
    deliveryAddress: "",
    deliveryCity: "",
    deliveryState: "",
    deliveryDate: "",
    deliveryContact: "",
    deliveryPhone: "",
  })
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [editQuoteForm, setEditQuoteForm] = useState({
    carrierAmount: '',
    customerAmount: '',
    transitDays: '',
    transportType: '',
    paymentTerms: '',
    responseMessage: '',
    adminNotes: ''
  })

  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({
        title: "Success",
        description: "Copied successfully",
      })
      return true
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = text
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      textarea.style.pointerEvents = "none"

      document.body.appendChild(textarea)
      textarea.focus()
      textarea.select()

      try {
        const copied = document.execCommand("copy")
        if (!copied) throw new Error("execCommand copy returned false")
        toast({
          title: "Success",
          description: "Copied successfully",
        })
        return true
      } catch {
        toast({
          title: "Copy failed",
          description: "Could not copy details automatically. Please copy manually.",
          variant: "destructive",
        })
        return false
      } finally {
        document.body.removeChild(textarea)
      }
    }
  }, [toast])

  const handleCopyDetails = useCallback(async () => {
    if (!quote) return

    const vehicles = Array.isArray(quote.vehicles) ? quote.vehicles : []
    const pickupAddress = cleanValue(quote.route?.pickup?.address) || cleanValue((quote as any)?.pickup_address) || "N/A"
    const dropoffAddress = cleanValue(quote.route?.delivery?.address) || cleanValue((quote as any)?.delivery_address) || "N/A"

    const vehicleSection =
      vehicles.length <= 1
        ? [
            `Vehicle: ${buildVehicleName(vehicles[0])}`,
            `VIN: ${cleanValue(vehicles[0]?.vin) || "N/A"}`,
          ].join("\n")
        : vehicles
            .map(
              (vehicle, index) =>
                `Vehicle ${index + 1}: ${buildVehicleName(vehicle)}\nVIN: ${cleanValue(vehicle?.vin) || "N/A"}`
            )
            .join("\n\n")

    const copyText = [
      vehicleSection,
      "",
      "Pickup Address:",
      pickupAddress,
      "",
      "Drop-off Address:",
      dropoffAddress,
    ].join("\n")

    await copyToClipboard(copyText.trim())
  }, [copyToClipboard, quote])

  const getCustomerContactName = (currentQuote: Quote) => {
    const contact = currentQuote.customer?.contact as string | { name?: string } | undefined
    if (typeof contact === "string" && contact.trim()) return contact
    if (contact && typeof contact === "object" && contact.name) return contact.name
    return currentQuote.customer?.name || "-"
  }

  // Edit Received Quote Modal States
  const [showEditReceivedQuoteModal, setShowEditReceivedQuoteModal] = useState(false)
  const [currentEditingQuoteId, setCurrentEditingQuoteId] = useState<string | null>(null)
  const [isSavingEditedQuote, setIsSavingEditedQuote] = useState(false)
  const [deletingReceivedQuoteId, setDeletingReceivedQuoteId] = useState<string | null>(null)
  const [showDeleteReceivedQuoteDialog, setShowDeleteReceivedQuoteDialog] = useState(false)
  const [pendingDeleteReceivedQuote, setPendingDeleteReceivedQuote] = useState<any | null>(null)
  const [editReceivedQuoteData, setEditReceivedQuoteData] = useState({
    quoteAmount: 0,
    includeFuelSurcharge: false,
    fuelSurchargePercent: 0,
    transitDays: 0,
    validUntil: '',
    notes: ''
  })
  const [showHistoricalRateEditModal, setShowHistoricalRateEditModal] = useState(false)
  const [editingHistoricalRateSignal, setEditingHistoricalRateSignal] = useState<HistoricalRateSignal | null>(null)
  const [isSavingHistoricalRateEdit, setIsSavingHistoricalRateEdit] = useState(false)
  const [historicalRateEditData, setHistoricalRateEditData] = useState({
    baseRate: 0,
    fuelSurchargePercent: 0,
    totalRate: 0,
  })

  const [showFollowUpDialog, setShowFollowUpDialog] = useState(false)
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [selectedCarrierForFollowUp, setSelectedCarrierForFollowUp] = useState<any>(null)
  const [followUpData, setFollowUpData] = useState({
    template: 'standard',
    subject: '',
    message: ''
  })
  const [showCreateQuoteResponseModal, setShowCreateQuoteResponseModal] = useState(false)
  const [selectedRequestForQuote, setSelectedRequestForQuote] = useState<string | null>(null)
  const [showCarrierPreferencesDialog, setShowCarrierPreferencesDialog] = useState(false)
  const [showSendRequestDialog, setShowSendRequestDialog] = useState(false)
  const [showQuoteRequestsSuccessModal, setShowQuoteRequestsSuccessModal] = useState(false)
  const [sentCarrierNames, setSentCarrierNames] = useState<string[]>([])
  const [carrierRequestStatuses, setCarrierRequestStatuses] = useState<
    Record<
      string,
      {
        status: string
        requestId: string
        sentAt: string
        internalNotes?: string | null
        isAvailabilityRequest?: boolean
      }
    >
  >({})

  // Accept/Decline Quote Modal States
  const [showAcceptQuoteModal, setShowAcceptQuoteModal] = useState(false)
  const [showDeclineQuoteModal, setShowDeclineQuoteModal] = useState(false)
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [acceptQuoteData, setAcceptQuoteData] = useState({
    notifyEmail: false
  })
  const [declineQuoteData, setDeclineQuoteData] = useState({
    reason: '',
    notes: '',
    notifyEmail: false,
    offerReQuote: false
  })
  const [userProfile, setUserProfile] = useState<any>(null)

  // Send Request form states
  const [requestDeadline, setRequestDeadline] = useState('')
  const [requestPriority, setRequestPriority] = useState<'standard' | 'urgent' | 'rush'>('standard')
  const [requestNotes, setRequestNotes] = useState('')
  const [includeBonusIncentive, setIncludeBonusIncentive] = useState(false)
  const [bonusAmount, setBonusAmount] = useState('')

  // Tab state for navigation
  const [activeTab, setActiveTab] = useState("overview")

  // Handle URL hash for tab navigation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1) // Remove the # symbol
      if (hash === 'rate' || hash === 'rate-sourcing') {
        setActiveTab('rate-sourcing')
      } else if (hash === 'overview') {
        setActiveTab('overview')
      }
    }

    // Set initial tab based on URL hash
    handleHashChange()

    // Listen for hash changes (browser back/forward)
    window.addEventListener('hashchange', handleHashChange)

    return () => {
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  // Update URL hash when tab changes
  const handleTabChange = (value: string) => {
    const hash = value === 'rate-sourcing' ? 'rate' : value
    // Update URL first, then the hashchange event will update the state
    window.location.hash = hash
  }

  // Loading states for modal operations
  const [isSendingQuoteRequests, setIsSendingQuoteRequests] = useState(false)
  const [isSubmittingQuoteResponse, setIsSubmittingQuoteResponse] = useState(false)
  // Get admin ID from authenticated user
  const adminId = user?.id ? parseInt(user.id) : null

  // Initialize hooks for carrier requests and quotes management
  const carrierRequestsHook = useCarrierRequests({
    quoteId: quoteId || undefined
  })
  const carrierQuotesHook = useCarrierQuotes({
    quote_id: quoteId || undefined
  })

  // Sync selected quote state with the quote's selectedCarrierQuoteId
  useEffect(() => {
    // Only sync when quote is loaded and we have the selectedCarrierQuoteId
    if (quote?.selectedCarrierQuoteId && !isLoading) {
      console.log('🔍 SELECTEDRECEIVEDQUOTE: Setting selectedReceivedQuote from quote data:', quote.selectedCarrierQuoteId)
      setSelectedReceivedQuote(quote.selectedCarrierQuoteId)
    } else if (quote && !quote.selectedCarrierQuoteId && !isLoading) {
      console.log('🔍 SELECTEDRECEIVEDQUOTE: No selectedCarrierQuoteId found, clearing selectedReceivedQuote')
      setSelectedReceivedQuote(null)
    }
  }, [quote?.selectedCarrierQuoteId, isLoading, quote])

  // Pagination state for rate sourcing
  const [carrierCurrentPage, setCarrierCurrentPage] = useState(1)
  const [carrierPageSize, setCarrierPageSize] = useState(20)
  const [carrierFilters, setCarrierFilters] = useState({
    preferred: false,
    verified: false,
    search: ''
  })
  type LaneInsightFilter =
    | "all"
    | "quote_received"
    | "has_history"
    | "recommended"
    | "not_contacted"
    | "quote_requested"
  const [laneInsightFilter, setLaneInsightFilter] = useState<LaneInsightFilter>("all")
  const [laneSortMode, setLaneSortMode] = useState<"best_match" | "performance">("best_match")

  const [historicalRateSignals, setHistoricalRateSignals] = useState<HistoricalRateSignal[]>([])
  const [historicalRatesLoading, setHistoricalRatesLoading] = useState(false)
  const [historicalRatesReloadKey, setHistoricalRatesReloadKey] = useState(0)
  const [showAvailabilityDialog, setShowAvailabilityDialog] = useState(false)
  const [availabilitySignal, setAvailabilitySignal] = useState<HistoricalRateSignal | null>(null)
  const [availabilityCarrierId, setAvailabilityCarrierId] = useState<string>('')
  const [availabilityProposedRate, setAvailabilityProposedRate] = useState<string>('')
  const [availabilityMessage, setAvailabilityMessage] = useState<string>('')
  // Hidden advanced controls (kept for compatibility with existing JSX block)
  const [availabilityRequestDeadline, setAvailabilityRequestDeadline] = useState<string>('')
  const [availabilityRequestPriority, setAvailabilityRequestPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal')
  const [availabilityConfirmOnly, setAvailabilityConfirmOnly] = useState<boolean>(false)
  const [isSendingAvailabilityRequest, setIsSendingAvailabilityRequest] = useState(false)

  // Initialize live carriers hook with pagination
  const carriersHook = useCarriers({
    status: 'active',
    limit: carrierPageSize,
    offset: (carrierCurrentPage - 1) * carrierPageSize,
    sort_by: 'performance_score',
    sort_order: 'desc',
    preferred: carrierFilters.preferred || undefined,
    verified: carrierFilters.verified || undefined,
    search: carrierFilters.search || undefined
  })

  const historicalVehicleType = quote?.vehicles?.[0]?.type || ""
  const historicalRouteFrom = quote?.route?.from || ""
  const historicalRouteTo = quote?.route?.to || ""
  const historicalPickupCity = quote?.route?.pickup?.city || ""
  const historicalPickupState = quote?.route?.pickup?.state || ""
  const historicalDeliveryCity = quote?.route?.delivery?.city || ""
  const historicalDeliveryState = quote?.route?.delivery?.state || ""

  const receivedCarrierIds = useMemo(() => {
    const set = new Set<string>()
    for (const q of carrierQuotesHook.quotes || []) {
      const id = q?.carrierId ?? q?.carrier?.id ?? null
      if (id != null) set.add(String(id))
    }
    return set
  }, [carrierQuotesHook.quotes])

  const historicalCarrierIds = useMemo(() => {
    const set = new Set<string>()
    for (const s of historicalRateSignals || []) {
      if (s?.carrierId != null) set.add(String(s.carrierId))
    }
    return set
  }, [historicalRateSignals])

  const historicalTotalRange = (() => {
    const historicalTotals = (historicalRateSignals || [])
      .map((s) => (s?.totalRate != null ? Number(s.totalRate) : NaN))
      .filter((n) => Number.isFinite(n) && n > 0)

    // Received quotes can have different field names depending on API shape.
    const receivedTotals = (carrierQuotesHook.quotes || [])
      .map((q: any) => {
        const v = q?.carrierAmount ?? q?.quoteAmount ?? q?.carrier?.quoteAmount ?? null
        return v != null ? Number(v) : NaN
      })
      .filter((n: number) => Number.isFinite(n) && n > 0)

    const totals = [...historicalTotals, ...receivedTotals]
    if (totals.length === 0) return null
    const min = Math.min(...totals)
    const max = Math.max(...totals)
    return { min, max }
  })()

  // Price Board often contains multiple historical signals for the same carrier.
  // For the UI we want a single card per carrier (id when available, otherwise name).
  const priceBoardHistoricalSignals = useMemo(() => {
    const normalizeName = (name: any) =>
      (name ?? "")
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()

    const matchRank = (m: HistoricalRateSignal["matchType"]) =>
      m === "exact" ? 0 : m === "near" ? 1 : m === "reverse" ? 2 : 99

    const bestByKey = new globalThis.Map<string, HistoricalRateSignal>()
    for (const s of historicalRateSignals || []) {
      // Dedupe primarily by carrier name.
      // In your data, `carrierId` can be missing on some historical signals; users still expect one card per carrier name.
      const nameKey = normalizeName(s.carrierName)
      const key = nameKey.length > 0 ? `name:${nameKey}` : `sig:${s.id}`

      const prev = bestByKey.get(key)
      if (!prev) {
        bestByKey.set(key, s)
        continue
      }

      const curRank = matchRank(s.matchType)
      const prevRank = matchRank(prev.matchType)

      const curUpdated = s.updatedAt ? new Date(s.updatedAt).getTime() : 0
      const prevUpdated = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0

      // Prefer exact > near > reverse, then most recently updated.
      if (curRank < prevRank || (curRank === prevRank && curUpdated > prevUpdated)) {
        bestByKey.set(key, s)
      }
    }

    return Array.from(bestByKey.values()).sort((a, b) => {
      const rA = matchRank(a.matchType)
      const rB = matchRank(b.matchType)
      if (rA !== rB) return rA - rB
      const tA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
      const tB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
      return tB - tA
    })
  }, [historicalRateSignals])

  const avgTransitDays = useMemo(() => {
    const days = (carrierQuotesHook.quotes || [])
      .map((q: any) => (q?.transitDays != null ? Number(q.transitDays) : null))
      .filter((d: any) => d != null && Number.isFinite(d) && d > 0)
    if (days.length === 0) return null
    return Math.round(days.reduce((a: number, b: number) => a + b, 0) / days.length)
  }, [carrierQuotesHook.quotes])

  const laneCarriers = useMemo(() => {
    const baseList = carriersHook.carriers || []

    const isQuoteReceived = (c: any) => receivedCarrierIds.has(String(c.id))
    const isHasHistory = (c: any) => historicalCarrierIds.has(String(c.id))
    const isRecommended = (c: any) => recommendedCarrierIds.has(String(c.id))
    const isNotContacted = (c: any) => !carrierRequestStatuses[c.id]
    const isQuoteRequested = (c: any) => !!carrierRequestStatuses[c.id]

    let filtered = baseList
    switch (laneInsightFilter) {
      case "quote_received":
        filtered = baseList.filter(isQuoteReceived)
        break
      case "has_history":
        filtered = baseList.filter(isHasHistory)
        break
      case "recommended":
        filtered = baseList.filter(isRecommended)
        break
      case "not_contacted":
        filtered = baseList.filter(isNotContacted)
        break
      case "quote_requested":
        filtered = baseList.filter(isQuoteRequested)
        break
      case "all":
      default:
        filtered = baseList
        break
    }

    if (laneSortMode === "best_match") {
      const rankForCarrier = (carrierId: string) => {
        const signals = (historicalRateSignals || []).filter((s) => s?.carrierId != null && String(s.carrierId) === carrierId)
        if (!signals.length) return { rank: 999, dist: Infinity, updated: 0 }
        const weight = (m: any) => (m === "exact" ? 0 : m === "near" ? 1 : 2)
        let best = { rank: Infinity, dist: Infinity, updated: 0 }
        for (const s of signals) {
          const r = weight(s.matchType)
          const distCandidates = [s.pickupDistanceKm, s.dropoffDistanceKm].filter((x) => x != null) as number[]
          const dist = distCandidates.length ? Math.min(...distCandidates) : 0
          const updated = s.updatedAt ? new Date(s.updatedAt).getTime() : 0
          if (r < best.rank || (r === best.rank && dist < best.dist) || (r === best.rank && dist === best.dist && updated > best.updated)) {
            best = { rank: r, dist, updated }
          }
        }
        return best
      }

      filtered = [...filtered].sort((a: any, b: any) => {
        const ar = rankForCarrier(String(a.id))
        const br = rankForCarrier(String(b.id))
        if (ar.rank !== br.rank) return ar.rank - br.rank
        if (ar.dist !== br.dist) return ar.dist - br.dist
        return br.updated - ar.updated
      })
    }

    return filtered
  }, [carriersHook.carriers, laneInsightFilter, laneSortMode, receivedCarrierIds, historicalCarrierIds, carrierRequestStatuses, historicalRateSignals, recommendedCarrierIds])

  useEffect(() => {
    const loadHistoricalRateSignals = async () => {
      if (!historicalRouteFrom || !historicalRouteTo) {
        setHistoricalRateSignals([])
        return
      }

      setHistoricalRatesLoading(true)
      try {
        const params = new URLSearchParams({
          pickup_city: historicalPickupCity,
          pickup_state: historicalPickupState,
          delivery_city: historicalDeliveryCity,
          delivery_state: historicalDeliveryState,
          limit: "12",
          min_km: "30",
          max_km: "40",
        })

        if (historicalVehicleType) {
          params.set("vehicle_type", historicalVehicleType)
        }

        const response = await fetch(`/api/admin/rates/signals?${params.toString()}`)
        const data = await response.json()

        if (!response.ok || !data?.success) {
          setHistoricalRateSignals([])
          return
        }

        const nextSignals: HistoricalRateSignal[] = (data?.data?.signals || []).slice(0, 8).map((signal: any) => ({
          id: signal.id,
          carrierId: signal.carrierId ?? null,
          carrierName: signal.carrierName || "Unknown Carrier",
          totalRate: Number(signal.totalRate || 0),
          basePrice: typeof signal.basePrice === "number" ? signal.basePrice : null,
          fuelSurcharge: typeof signal.fuelSurcharge === "number" ? signal.fuelSurcharge : null,
          vehicleType: signal.vehicleType || "N/A",
          from: signal.from || "",
          to: signal.to || "",
          updatedAt: signal.updatedAt || "",
          matchType: signal.matchType || "near",
          pickupDistanceKm: typeof signal.pickupDistanceKm === "number" ? signal.pickupDistanceKm : null,
          dropoffDistanceKm: typeof signal.dropoffDistanceKm === "number" ? signal.dropoffDistanceKm : null,
        }))

        setHistoricalRateSignals(nextSignals)
      } catch (error) {
        console.error("Failed to load historical rate signals:", error)
        setHistoricalRateSignals([])
      } finally {
        setHistoricalRatesLoading(false)
      }
    }

    loadHistoricalRateSignals()
  }, [
    historicalRouteFrom,
    historicalRouteTo,
    historicalPickupCity,
    historicalPickupState,
    historicalDeliveryCity,
    historicalDeliveryState,
    historicalVehicleType,
    historicalRatesReloadKey,
  ])

  // Keep ref in sync so we can ignore stale carrier search responses
  useEffect(() => {
    carrierSearchTermRef.current = carrierSearchTerm
  }, [carrierSearchTerm])

  // Search all carriers for manual quote modal (not limited to paginated results). Only apply result if still the current search.
  const searchCarriersForModal = useCallback(async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setModalCarriers([])
      return
    }

    setModalCarrierLoading(true)
    try {
      const response = await fetch(`/api/admin/carriers?search=${encodeURIComponent(searchTerm)}&limit=50&status=active`)
      const data = await response.json()

      if (carrierSearchTermRef.current !== searchTerm) return
      if (data.success) {
        setModalCarriers(data.carriers || [])
      } else {
        console.error('Failed to fetch carriers for modal:', data.error)
        setModalCarriers([])
      }
    } catch (error) {
      if (carrierSearchTermRef.current !== searchTerm) return
      console.error('Error searching carriers:', error)
      setModalCarriers([])
    } finally {
      if (carrierSearchTermRef.current === searchTerm) setModalCarrierLoading(false)
    }
  }, [])

  // Debounced carrier search for modal
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchCarriersForModal(carrierSearchTerm)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [carrierSearchTerm, searchCarriersForModal])

  // Filter carriers for manual quote modal
  const filteredCarriers = useMemo(() => {
    return modalCarriers
  }, [modalCarriers]);

  // Toggle carrier favorite/preferred status
  const toggleCarrierFavorite = useCallback(async (carrierId: string, currentPreferred: boolean) => {
    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          preferred: !currentPreferred
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update carrier preference');
      }

      const result = await response.json();
      if (result.success) {
        // Update only the specific carrier in local state instead of full reload
        const updatedCarriers = carriersHook.carriers.map(carrier =>
          carrier.id === carrierId
            ? { ...carrier, preferred: !currentPreferred }
            : carrier
        );
        // Use internal state update instead of expensive refresh
        carriersHook.setCarriers(updatedCarriers);

        toast({
          title: "Success",
          description: `Carrier ${!currentPreferred ? 'added to' : 'removed from'} favorites`
        });
      } else {
        throw new Error(result.error || 'Failed to update carrier preference');
      }
    } catch (error) {
      console.error('Error toggling carrier favorite:', error);
      toast({
        title: "Error",
        description: "Failed to update carrier preference",
        variant: "destructive"
      });
    }
  }, [carriersHook, toast]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showCarrierDropdown && !target.closest('[data-carrier-dropdown]')) {
        setShowCarrierDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showCarrierDropdown]);

  // Transit time validation function
  const validateTransitTime = (value: string) => {
    // Allow empty, single numbers, or number-number format, plus intermediate states while typing
    const pattern = /^$|^\d*$|^\d*-$|^\d+-\d*$/;
    return pattern.test(value);
  };

  // Helper function to parse transit days from string format (handles "6" and "6-7")
  const parseTransitDays = (transitDays: string | null | undefined): number | null => {
    if (!transitDays || typeof transitDays !== 'string') return null;

    // Handle ranges like "6-7" - take minimum for "fastest" comparison
    if (transitDays.includes('-')) {
      const [min] = transitDays.split('-').map(s => parseInt(s.trim(), 10));
      return isNaN(min) ? null : min;
    }

    // Handle single numbers like "6"
    const parsed = parseInt(transitDays, 10);
    return isNaN(parsed) ? null : parsed;
  };

  const manualQuotesHook = useManualQuotes()

  // Carrier cost hook for enhanced display logic
  const carrierCostHook = useCarrierCost({
    quoteId: quoteId,
    autoRefresh: quote?.status === 'sourcing_rates',
    refreshInterval: 30000
  })

  // Pre-calculate minimum transit days for performance
  const minTransitDays = useMemo(() => {
    const validTransitDays = carrierQuotesHook.quotes
      .map(q => parseTransitDays(q.transitDays))
      .filter(days => days != null && days > 0);
    return validTransitDays.length > 0 ? Math.min(...validTransitDays) : null;
  }, [carrierQuotesHook.quotes]);

  // Carrier management states (legacy - keeping for gradual migration)
  const [carrierPreferences, setCarrierPreferences] = useState<CarrierPreference[]>([])
  const [sortBy, setSortBy] = useState<'rating' | 'responseTime' | 'successRate' | 'lastUsed'>('rating')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Handle sorting changes
  const handleSortChange = useCallback((newSortBy: string) => {
    const newSortOrder = sortBy === newSortBy && sortOrder === 'desc' ? 'asc' : 'desc'
    setSortBy(newSortBy as any)
    setSortOrder(newSortOrder)
    carriersHook.sortCarriers(newSortBy, newSortOrder)
  }, [sortBy, sortOrder, carriersHook])

  // Local carrier sorting function to replace broken API sorting
  const sortCarriersLocally = useCallback((carriers: Carrier[], sortBy: string, sortOrder: 'asc' | 'desc' = 'desc') => {
    const sorted = [...carriers].sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'performance':
        case 'performance_score':
          aValue = a.performanceScore || 0;
          bValue = b.performanceScore || 0;
          break;
        case 'response':
        case 'avg_response_time':
          // avgResponseTime is already a number in the Carrier interface
          aValue = a.avgResponseTime || 999999;
          bValue = b.avgResponseTime || 999999;
          // For response time, lower is better, so we'll handle this in the comparison
          break;
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'rating':
          aValue = a.rating || 0;
          bValue = b.rating || 0;
          break;
        default:
          return 0;
      }

      // Handle string comparisons
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        if (sortOrder === 'desc') {
          return bValue.localeCompare(aValue);
        }
        return aValue.localeCompare(bValue);
      }

      // Handle numeric comparisons
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        if (sortOrder === 'desc') {
          return bValue - aValue;
        }
        return aValue - bValue;
      }

      return 0;
    });

    return sorted;
  }, [])
  const [expandedCarriers, setExpandedCarriers] = useState<string[]>([])
  const [activeCarrierTab, setActiveCarrierTab] = useState<'directory' | 'requests' | 'received'>('directory')

  // Email and communication states
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [customEmailBody, setCustomEmailBody] = useState('')
  const [emailSubject, setEmailSubject] = useState('')

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(isMobile ? 5 : 10)

  // Quote comparison and selection states
  const [selectedQuote, setSelectedQuote] = useState<string | null>(null)
  const [selectedReceivedQuote, setSelectedReceivedQuote] = useState<string | null>(null)
  const [processingReceivedQuoteId, setProcessingReceivedQuoteId] = useState<string | null>(null)
  const [compareMode, setCompareMode] = useState(false)
  const [quotesToCompare, setQuotesToCompare] = useState<string[]>([])

  // Sync selected quote state with carrier quotes data changes
  useEffect(() => {
    if (carrierQuotesHook.quotes && carrierQuotesHook.quotes.length > 0) {
      // Check if the currently selected quote still exists in the quotes list
      if (selectedReceivedQuote && !carrierQuotesHook.quotes.find(q => q.id === selectedReceivedQuote)) {
        console.log('🔍 SELECTEDRECEIVEDQUOTE: Selected quote no longer exists, clearing selection')
        setSelectedReceivedQuote(null)
      }
    }
  }, [carrierQuotesHook.quotes, selectedReceivedQuote])

  // Quote response form states
  const [quoteResponseData, setQuoteResponseData] = useState({
    carrierAmount: '',
    customerAmount: '',
    estimatedDeliveryDate: '',
    transitDays: '',
    paymentTerms: '',
    validUntil: '',
    responseMessage: '',
    adminNotes: ''
  })

  // Rate sourcing sample data states (legacy - keeping for gradual migration)
  const [carrierRequests, setCarrierRequests] = useState<CarrierRequest[]>([])
  const [receivedQuotes, setReceivedQuotes] = useState<ReceivedQuote[]>([])

  // Enhanced carrier sample data
  const sampleCarrierPreferences: CarrierPreference[] = [
    {
      carrierId: "CAR-001",
      carrierName: "Elite Auto Transport",
      rating: 4.8,
      preferredMargin: 25,
      lastUsed: "2025-01-05",
      performanceScore: 95,
      totalJobs: 127,
      successRate: 98.4,
      avgResponseTime: "2.3 hours",
      specialties: ["Enclosed Transport", "Luxury Vehicles", "Long Distance"],
      notes: "Excellent for high-value vehicles. Always on time.",
      isPreferred: true,
      status: 'active',
      location: "Toronto, ON",
      contactPerson: "Mike Thompson",
      contactPhone: "(416) 555-0120",
      contactEmail: "mike@eliteautotransport.ca"
    },
    {
      carrierId: "CAR-002",
      carrierName: "TransCanada Logistics",
      rating: 4.5,
      preferredMargin: 22,
      lastUsed: "2025-01-08",
      performanceScore: 87,
      totalJobs: 89,
      successRate: 94.4,
      avgResponseTime: "4.1 hours",
      specialties: ["Cross Country", "Multi-Vehicle", "Commercial"],
      notes: "Reliable for bulk shipments across Canada.",
      isPreferred: false,
      status: 'active',
      location: "Calgary, AB",
      contactPerson: "Sarah Chen",
      contactPhone: "(403) 555-0189",
      contactEmail: "sarah@transcanada.ca"
    },
    {
      carrierId: "CAR-003",
      carrierName: "Premium Vehicle Services",
      rating: 4.9,
      preferredMargin: 27,
      lastUsed: "2025-01-03",
      performanceScore: 98,
      totalJobs: 156,
      successRate: 99.4,
      avgResponseTime: "1.8 hours",
      specialties: ["White Glove Service", "Classic Cars", "Motorsport"],
      notes: "Best choice for rare and classic vehicles.",
      isPreferred: true,
      status: 'active',
      location: "Vancouver, BC",
      contactPerson: "David Rodriguez",
      contactPhone: "(604) 555-0167",
      contactEmail: "david@premiumvehicle.ca"
    }
  ]

  const sampleCarrierRequests: CarrierRequest[] = [
    {
      id: "REQ-001",
      carrierId: "CAR-001",
      carrierName: "Elite Auto Transport",
      requestDate: "2025-01-10 09:15",
      status: 'responded',
      responseDate: "2025-01-10 11:45",
      quoteAmount: 1620,
      validUntil: "2025-01-15",
      specialTerms: "Enclosed transport included",
      margin: 25,
      notes: "Quick response, competitive pricing",
      estimatedDays: 5,
      lastFollowUp: "2025-01-10 11:45",
      followUpCount: 0,
      responseDeadline: "2025-01-11 17:00",
      priority: 'urgent',
      bonusIncentive: 50,
      isOverdue: false,
      hoursRemaining: 0,
      adminNotes: "Rush order, customer requested ASAP"
    },
    {
      id: "REQ-002",
      carrierId: "CAR-002",
      carrierName: "TransCanada Logistics",
      requestDate: "2025-01-10 09:20",
      status: 'pending',
      estimatedDays: 6,
      lastFollowUp: "2025-01-10 14:30",
      followUpCount: 1,
      responseDeadline: "2025-01-12 17:00",
      priority: 'standard',
      isOverdue: true,
      hoursRemaining: -8,
      adminNotes: "Standard shipping, follow up needed"
    },
    {
      id: "REQ-003",
      carrierId: "CAR-003",
      carrierName: "Premium Vehicle Services",
      requestDate: "2025-01-10 09:25",
      status: 'responded',
      responseDate: "2025-01-10 10:30",
      quoteAmount: 1580,
      validUntil: "2025-01-17",
      specialTerms: "White glove service, door-to-door",
      margin: 27,
      notes: "Fastest response, premium service",
      estimatedDays: 4,
      lastFollowUp: "2025-01-10 10:30",
      followUpCount: 0,
      responseDeadline: "2025-01-11 12:00",
      priority: 'rush',
      bonusIncentive: 75,
      isOverdue: false,
      hoursRemaining: 0,
      adminNotes: "Premium service, quick turnaround needed"
    }
  ]

  const sampleReceivedQuotes: ReceivedQuote[] = [
    {
      id: "QUOTE-001",
      carrierId: "CAR-001",
      carrierName: "Elite Auto Transport",
      carrierRating: 4.8,
      quoteAmount: 1620,
      customerPrice: 2025,
      margin: 405,
      marginPercentage: 25,
      validUntil: "2025-01-15",
      responseTime: "2.5 hours",
      specialTerms: "Enclosed transport, full insurance coverage",
      insuranceIncluded: true,
      trackingAvailable: true,
      estimatedDelivery: "5 business days",
      notes: "Premium service with real-time tracking",
      attachments: [],
      isSelected: false,
      competitiveScore: 8.5,
      recommendationReason: "High rating, competitive price, fast response",
      estimatedDays: 5,
      services: ["Enclosed Transport", "Door-to-Door", "Insurance", "Tracking"],
      contactInfo: {
        name: "Mike Thompson",
        phone: "(416) 555-0120",
        email: "mike@eliteautotransport.ca"
      }
    },
    {
      id: "QUOTE-002",
      carrierId: "CAR-003",
      carrierName: "Premium Vehicle Services",
      carrierRating: 4.9,
      quoteAmount: 1580,
      customerPrice: 2167,
      margin: 587,
      marginPercentage: 37,
      validUntil: "2025-01-17",
      responseTime: "1.2 hours",
      specialTerms: "White glove service, climate controlled",
      insuranceIncluded: true,
      trackingAvailable: true,
      estimatedDelivery: "4 business days",
      notes: "Fastest delivery, premium white glove service",
      attachments: [],
      isSelected: true,
      competitiveScore: 9.2,
      recommendationReason: "Highest rating, best margin, fastest delivery",
      estimatedDays: 4,
      services: ["White Glove", "Climate Control", "Door-to-Door", "Insurance", "Tracking"],
      contactInfo: {
        name: "David Rodriguez",
        phone: "(604) 555-0167",
        email: "david@premiumvehicle.ca"
      }
    }
  ]

  const sampleEmailTemplates: EmailTemplate[] = [
    {
      id: "TEMP-001",
      name: "Initial Request - Standard",
      subject: "Transport Quote Request - {quoteId}",
      body: "Hello {carrierName},\n\nWe have a new transport request for your consideration:\n\nRoute: {route}\nVehicle: {vehicle}\nPickup Date: {pickupDate}\n\nPlease provide your best quote by {deadline}.\n\nBest regards,\n{vaName}",
      category: 'initial_request',
      isDefault: true
    },
    {
      id: "TEMP-002",
      name: "Follow-up Reminder",
      subject: "Reminder: Quote Request - {quoteId}",
      body: "Hello {carrierName},\n\nThis is a friendly reminder about the quote request sent on {requestDate}.\n\nWe would appreciate your response by {newDeadline}.\n\nThank you,\n{vaName}",
      category: 'follow_up',
      isDefault: true
    }
  ]

  // Initialize sample data (keeping minimal sample data for fallback)
  useEffect(() => {
    setEmailTemplates(sampleEmailTemplates)
  }, [])

  const handleCarrierSelection = (carrierId: string) => {
    setSelectedCarriers(prev =>
      prev.includes(carrierId)
        ? prev.filter(id => id !== carrierId)
        : [...prev, carrierId]
    )
  }

  // Live carriers data with local sorting (replacing broken API sorting)
  const [localSortBy, setLocalSortBy] = useState('performance_score')
  const [localSortOrder, setLocalSortOrder] = useState<'asc' | 'desc'>('desc')

  // Add isRecommended property to carriers based on stored IDs
  const carriersWithRecommendedFlag = useMemo(() => {
    return carriersHook.carriers.map(carrier => ({
      ...carrier,
      isRecommended: recommendedCarrierIds.has(carrier.id)
    }))
  }, [carriersHook.carriers, recommendedCarrierIds])

  const filteredAndSortedCarriers = useMemo(() => {
    return sortCarriersLocally(carriersWithRecommendedFlag, localSortBy, localSortOrder)
  }, [carriersWithRecommendedFlag, localSortBy, localSortOrder, sortCarriersLocally])

  // Handle search with debouncing via the carriers hook
  const handleCarrierSearch = useCallback((searchTerm: string) => {
    setCarrierSearchTerm(searchTerm)
    carriersHook.searchCarriers(searchTerm)
  }, [carriersHook])

  const handleToggleCarrierExpansion = (carrierId: string) => {
    setExpandedCarriers(prev =>
      prev.includes(carrierId)
        ? prev.filter(id => id !== carrierId)
        : [...prev, carrierId]
    )
  }

  // Handle carrier recommendations toggle
  const handleToggleRecommendations = useCallback(async () => {
    if (!quote) return;

    const newRecommendationStats = !recommendationStats;
    setRecommendationStats(newRecommendationStats);

    if (newRecommendationStats) {
      // Load recommendations
      setLoadingRecommendations(true);
      try {
        const pickup = quote.route?.pickup;
        const delivery = quote.route?.delivery;

        if (!pickup?.city || !pickup?.state || !delivery?.city || !delivery?.state) {
          throw new Error("Route data missing (pickup/delivery).");
        }

        const response = await fetch(
          `/api/carrier-recommendations?pickup_city=${encodeURIComponent(pickup.city)}&pickup_province=${encodeURIComponent(pickup.state)}&dropoff_city=${encodeURIComponent(delivery.city)}&dropoff_province=${encodeURIComponent(delivery.state)}`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.success && data.data.carriers) {
          const recommendedCarriers = data.data.carriers.map((c: any) => ({ ...c, isRecommended: true }));
          const recommendedIds = new Set(recommendedCarriers.map(c => c.id));
          setRecommendedCarrierIds(recommendedIds);
          carriersHook.setCarriersWithTotal(recommendedCarriers, recommendedCarriers.length);
          setCarrierCurrentPage(1);
          toast({
            title: "Recommendations Loaded",
            description: `Found ${recommendedCarriers.length} recommended carriers for this route.`,
          });
        } else {
          throw new Error(data.message || 'Failed to load recommendations');
        }
      } catch (error) {
        console.error('Error loading recommendations:', error);
        setRecommendationStats(false); // Reset state on error
        toast({
          title: "Error Loading Recommendations",
          description: error instanceof Error ? error.message : "Failed to load carrier recommendations",
          variant: "destructive",
        });
      } finally {
        setLoadingRecommendations(false);
      }
    } else {
      // Show all carriers again (but keep recommended IDs for persistent tagging)
      carriersHook.refresh();
      setCarrierCurrentPage(1);
    }
  }, [quote, recommendationStats, carriersHook, toast]);

  const handleSendFollowUp = async () => {
    if (selectedCarriers.length === 0 || !emailSubject || !customEmailBody || !quote?.id) {
      toast({
        title: "Validation Error",
        description: "Please ensure carriers are selected and all fields are filled.",
        variant: "destructive"
      })
      return
    }

    try {
      const response = await fetch(`/api/admin/quotes/${quote.id}/send-follow-up`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          carrierIds: selectedCarriers,
          subject: emailSubject,
          message: customEmailBody
        })
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Follow-up emails sent",
          description: result.message || `Successfully sent follow-up emails to ${selectedCarriers.length} carriers.`
        })

        // Clear the form and close dialog
        setShowFollowUpDialog(false)
        setSelectedCarriers([])
        setEmailSubject('')
        setCustomEmailBody('')

        // Log success details
        if (result.summary) {
          console.log('Follow-up email summary:', result.summary)
        }
      } else {
        toast({
          title: "Error sending follow-up emails",
          description: result.error || "An unknown error occurred.",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error sending follow-up emails:', error)
      toast({
        title: "Network Error",
        description: "Failed to send follow-up emails. Please check your connection and try again.",
        variant: "destructive"
      })
    }
  }

  const handleFollowUp = (carrier: any) => {
    setSelectedCarrierForFollowUp(carrier)
    setFollowUpData({
      template: 'standard',
      subject: `Follow-up: Quote Request ${quote?.id}`,
      message: getFollowUpTemplate('standard', carrier, quote),
    })
    setShowFollowUpModal(true)
  }

  const openManualQuoteForCarrier = (carrier: any) => {
    setManualQuoteForm((prev) => ({
      ...prev,
      carrier: String(carrier.id)
    }))
    setCarrierSearchTerm(carrier.name || "")
    setShowCarrierDropdown(false)
    setShowManualQuoteModal(true)
  }

  const handleSendFollowUpToCarrier = async () => {
    if (!selectedCarrierForFollowUp || !adminId) return

    try {
      // Find the carrier request for this carrier
      const carrierRequest = carrierRequestsHook.requests.find(
        request => request.carrier.id === selectedCarrierForFollowUp.id
      )

      if (carrierRequest) {
        // Send the actual follow-up email
        const response = await fetch(`/api/admin/carriers/${selectedCarrierForFollowUp.id}/send-follow-up`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            subject: followUpData.subject,
            message: followUpData.message,
            recipientEmail: selectedCarrierForFollowUp.contactEmail || selectedCarrierForFollowUp.email,
            quoteId: quote?.id,
            carrierQuoteId: carrierRequest.id
          })
        })

        const result = await response.json()

        if (response.ok && result.success) {
          toast({
            title: "Follow-up sent",
            description: result.skipped
              ? `Follow-up email was already sent recently to ${selectedCarrierForFollowUp.name}`
              : `Follow-up email sent to ${selectedCarrierForFollowUp.name}`
          })
        } else {
          throw new Error(result.error || 'Failed to send follow-up email')
        }
      }

      setShowFollowUpModal(false)
      setSelectedCarrierForFollowUp(null)
    } catch (error) {
      console.error('Error sending follow-up:', error)
      toast({
        title: "Error",
        description: "Failed to send follow-up email. Please try again."
      })
    }
  }

  const getFollowUpTemplate = (template: string, carrier: any, quote: Quote | null) => {
    const templates = {
      standard: `Hi ${carrier.name} team,

I hope this message finds you well. I wanted to follow up on the quote request we sent earlier for:

Quote ID: ${quote?.id}
Route: ${quote?.route.pickup.address}, ${quote?.route.pickup.city}, ${quote?.route.pickup.state} ${quote?.route.pickup.zip} → ${quote?.route.delivery.address}, ${quote?.route.delivery.city}, ${quote?.route.delivery.state} ${quote?.route.delivery.zip}
Vehicle: ${quote?.vehicles[0]?.year} ${quote?.vehicles[0]?.make} ${quote?.vehicles[0]?.model}${quote?.vehicles[0]?.type ? ` ${quote.vehicles[0].type}` : ''}
Pickup Date: ${quote?.route.pickup.date}

We're still looking for competitive rates for this shipment and would appreciate your quote at your earliest convenience.

If you need any additional information or have questions about the shipment details, please don't hesitate to reach out.

Thank you for your time and we look forward to hearing from you soon.

Best regards,
Central Fleet Team`,
      urgent: `Hi ${carrier.name} team,

URGENT FOLLOW-UP - Quote Request ${quote?.id}

We need your quote for this time-sensitive shipment:
• Route: ${quote?.route.pickup.address}, ${quote?.route.pickup.city}, ${quote?.route.pickup.state} ${quote?.route.pickup.zip} → ${quote?.route.delivery.address}, ${quote?.route.delivery.city}, ${quote?.route.delivery.state} ${quote?.route.delivery.zip}
• Pickup: ${quote?.route.pickup.date}
• Vehicle: ${quote?.vehicles[0]?.year} ${quote?.vehicles[0]?.make} ${quote?.vehicles[0]?.model}${quote?.vehicles[0]?.type ? ` ${quote.vehicles[0].type}` : ''}${quote?.vehicles[0]?.type ? ` ${quote.vehicles[0].type}` : ''}

Please respond within the next 2 hours if possible.

Thanks,
Central Fleet Team`,
      friendly: `Hello ${carrier.name}!

Just checking in on the quote request we sent for ${quote?.id}. 

No rush, but when you get a chance, we'd love to get your rates for the ${quote?.route.pickup.address}, ${quote?.route.pickup.city}, ${quote?.route.pickup.state} ${quote?.route.pickup.zip} to ${quote?.route.delivery.address}, ${quote?.route.delivery.city}, ${quote?.route.delivery.state} ${quote?.route.delivery.zip} shipment.

Thanks and have a great day!

Central Fleet Team`,
    }

    return templates[template as keyof typeof templates] || templates.standard
  }

  const handleDirectQuoteRequest = async () => {
    if (selectedCarriers.length === 0 || isSendingQuoteRequests || !adminId) return

    if (selectedCarriers.length > MAX_CARRIER_REQUESTS_PER_SEND) {
      toast({
        title: "Too many carriers",
        description: `You can send quote request emails to at most ${MAX_CARRIER_REQUESTS_PER_SEND} carriers at a time. You selected ${selectedCarriers.length}. Please deselect some and try again.`,
        variant: "destructive",
      })
      return
    }

    setIsSendingQuoteRequests(true)
    try {
      // Store carrier names from API data before clearing selection
      const currentCarrierNames = selectedCarriers.map(carrierId => {
        const carrier = carriersHook.carriers.find(c => c.id === carrierId)
        return carrier ? carrier.name : carrierId
      })
      setSentCarrierNames(currentCarrierNames)

      // Create default request configuration with correct API field names
      const requestConfig = {
        carrierIds: selectedCarriers, // API expects carrierIds, not selectedCarriers
        requestDeadline: new Date(Date.now() + (24 * 3600000)).toISOString(), // 24 hours from now
        priority: 'NORMAL' as const, // API expects uppercase values
        requestMessage: 'Standard quote request', // API expects requestMessage, not notes
        sendByEmail: false
      }

      console.log(requestConfig, "CONFIG", "Carrier Request Config", quote?.id)

      if (quote) {
        await carrierRequestsHook.sendRequests((quote.id), requestConfig, adminId)
      }

      // Refresh carrier request statuses after sending
      if (quote?.id) {
        const response = await fetch(`/api/admin/carrier-requests?quote_id=${quote.id}`);
        const data = await response.json();

        if (data.success && data.data.requests) {
          const statusMap: Record<string, { status: string, requestId: string, sentAt: string, internalNotes?: string | null, isAvailabilityRequest?: boolean }> = {};
          data.data.requests.forEach((request: any) => {
            statusMap[request.carrier.id] = {
              status: request.status,
              requestId: request.requestId,
              sentAt: request.sentAt,
              internalNotes: request.internalNotes,
              isAvailabilityRequest: request.isAvailabilityRequest
            };
          });
          setCarrierRequestStatuses(statusMap);

          // Force a small delay to ensure state updates
          await new Promise(resolve => setTimeout(resolve, 100));

          // No need to refresh carriers list - only request statuses changed

          setRetryCount(prev => prev + 1);

          // Refresh sourcing metrics to update timeline
          await refreshSourcingMetrics();
        }
      }

      // Show success modal and clear selection
      setSelectedCarriers([])
      setShowQuoteRequestsSuccessModal(true)

    } catch (error) {
      console.error('Error sending quote requests:', error)
      toast({
        title: 'Error',
        description: 'Failed to send quote requests. Please try again.'
      })
    } finally {
      setIsSendingQuoteRequests(false)
    }
  }

  // Handler for sending quote to customer
  const handleSendQuoteToCustomer = () => {
    if (!quote?.pricing) {
      return
    }

    // Show confirmation modal first
    setSendQuoteNotifyEmail(false)
    setShowSendQuoteConfirmation(true)
  }

  const handleConfirmSendQuote = async () => {
    if (!quote) return

    try {
      setIsSendingQuote(true)
      // Call the API to update the quote status to "sent"
      const response = await fetch(`/api/admin/quotes/${quote.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'sent',
          notifyEmail: sendQuoteNotifyEmail
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to send quote to customer')
      }

      const result = await response.json()

      // Update local state after successful API call using the updated quote from API response
      if (result.quote) {
        setQuote(result.quote)
        setRetryCount(prev => prev + 1)
      } else {
        // Fallback: update local state manually
        const currentQuotes = getStatusSpecificQuotes(quote.status, quote.id, quote, quote.carrierCost || 0)
        const isManualQuote = currentQuotes.length === 0 && (!quote.carrierCost || !quote.selectedCarrierQuoteId)

        setQuote({
          ...quote,
          status: "sent",
          statusLabel: "Awaiting Response",
          isManualQuote: isManualQuote,
        })
      }

      toast({
        title: "Quote sent to customer",
        description: "The quote has been successfully sent to the customer.",
      })
    } catch (error) {
      console.error('Error sending quote to customer:', error)
      toast({
        title: "Error",
        description: "Failed to send quote to customer. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingQuote(false)
    }

    setShowSendQuoteConfirmation(false)
  }

  // Handler for editing quote
  const handleEditQuote = async () => {
    if (!editQuoteData.customerPrice) {
      return
    }

    if (!quote) {
      return
    }

    try {
      if(emptyApiCallCount == 0) {
        setIsLoading(true)
      }

      const currentQuotes = getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost)
      // Don't auto-generate carrier cost for manual quotes
      const actualCarrierCost = currentQuotes.length > 0 ? carrierCost : 0

      // When customer price is set, always move to ready_for_review regardless of carrier cost
      const newStatus = "ready_for_review"

      // Only customerPrice is required, validUntil is optional
      if (!editQuoteData.customerPrice) {
        toast({
          title: "Error",
          description: "Customer price is required.",
          variant: "destructive",
        })
        return
      }

      // Prepare pricing data for API
      // Treat customerPrice as total price, calculate per-vehicle price
      const transitDaysForPricing = getSelectedCarrierTransitDaysValue();
      const pricingData = {
        price_per_vehicle: editQuoteData.customerPrice / quote.vehicles.length,
        total_price: editQuoteData.customerPrice,
        valid_until: editQuoteData.validUntil?.toISOString() || null,
        ...(transitDaysForPricing ? { transit_days: transitDaysForPricing } : {})
      }

      // Make API call to update pricing and status
      const response = await fetch(`/api/admin/quotes/${quote.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update_pricing',
          pricing: pricingData,
          status: newStatus
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update quote')
      }

      const result = await response.json()

      if (result.success && result.quote) {
        // Transform API response to match our Quote interface
        const transformedQuote = transformApiQuoteToInterface(result.quote)

        // Update local state with properly transformed data
        setQuote({
          ...transformedQuote,
          statusLabel: "Ready for Review"
        })

        // Update carrier cost state with real data from API
        setCarrierCost(transformedQuote.carrierCost || actualCarrierCost)

        // Force re-render of financial calculations and transit days
        await carrierCostHook.refreshData()

        // Close modal and reset form state
        setShowEditQuoteModal(false)
        setEditQuoteData({
          customerPrice: 0,
          validUntil: null
        })
        setShowDatePicker(false)

        toast({
          title: "Quote updated",
          description: "Quote pricing has been updated and saved successfully.",
        })

        retryQuoteFetch();
      } else {
        throw new Error('Failed to update quote')
      }
    } catch (error) {
      console.error('Error updating quote:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update quote. Please try again.",
        variant: "destructive"
      })
    } finally {
      if(emptyApiCallCount == 0) {
        setIsLoading(false)
      }
    }

    setShowEditQuoteModal(false)
  }

  // Handlers for editing instructions
  const handleSavePickupInstructions = async (newValue: string): Promise<boolean> => {
    if (!quote?.id) return false

    try {
      const response = await fetch(`/api/quotes/${quote.id}/instructions`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pickup_instructions: newValue })
      })

      const data = await response.json()

      if (data.success) {
        // Update local quote state
        setQuote(prev => prev ? {
          ...prev,
          route: {
            ...prev.route,
            pickup: {
              ...prev.route.pickup,
              notes: newValue || 'No notes'
            }
          }
        } : null)
        return true
      }
      return false
    } catch (error) {
      console.error('Error saving pickup instructions:', error)
      return false
    }
  }

  const handleSaveDeliveryInstructions = async (newValue: string): Promise<boolean> => {
    if (!quote?.id) return false

    try {
      const response = await fetch(`/api/quotes/${quote.id}/instructions`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ delivery_instructions: newValue })
      })

      const data = await response.json()

      if (data.success) {
        // Update local quote state
        setQuote(prev => prev ? {
          ...prev,
          route: {
            ...prev.route,
            delivery: {
              ...prev.route.delivery,
              notes: newValue || 'No notes'
            }
          }
        } : null)
        return true
      }
      return false
    } catch (error) {
      console.error('Error saving delivery instructions:', error)
      return false
    }
  }

  const handleCreateQuoteResponse = (requestId: string) => {
    setSelectedRequestForQuote(requestId)
    setShowCreateQuoteResponseModal(true)
    // Reset form
    setQuoteResponseData({
      carrierAmount: '',
      customerAmount: '',
      estimatedDeliveryDate: '',
      transitDays: '',
      paymentTerms: '',
      validUntil: '',
      responseMessage: '',
      adminNotes: ''
    })
  }

  const handleSubmitQuoteResponse = async () => {
    if (!selectedRequestForQuote || isSubmittingQuoteResponse) return

    setIsSubmittingQuoteResponse(true)
    try {
      // Calculate margin if both amounts are provided
      const carrierAmt = parseFloat(quoteResponseData.carrierAmount) || 0
      const customerAmt = parseFloat(quoteResponseData.customerAmount) || 0
      const margin = customerAmt - carrierAmt
      const marginPercentage = carrierAmt > 0 ? (margin / carrierAmt) * 100 : 0

      const quoteData = {
        carrierRequestId: selectedRequestForQuote,
        carrierAmount: carrierAmt,
        customerAmount: customerAmt,
        margin,
        marginPercentage,
        estimatedDeliveryDate: quoteResponseData.estimatedDeliveryDate || undefined,
        transitDays: quoteResponseData.transitDays || null,
        paymentTerms: quoteResponseData.paymentTerms || null,
        validUntil: quoteResponseData.validUntil || null,
        responseMessage: quoteResponseData.responseMessage || null,
        adminNotes: quoteResponseData.adminNotes || null
      }

      // Check if user is authenticated
      if (!adminId) {
        toast({
          title: "Authentication required",
          description: "Please log in to create quotes.",
          variant: "destructive",
        })
        return
      }

      await carrierQuotesHook.createManualQuote(quoteData, adminId)

      // Update request status to "responded"
      await carrierRequestsHook.updateRequestStatus(selectedRequestForQuote, 'responded', adminId)

      // Refresh carrier cost hook to update margin and profit calculations
      await carrierCostHook.refreshData()

      setShowCreateQuoteResponseModal(false)
      setSelectedRequestForQuote(null)

      toast({ title: 'Success', description: 'Quote response created successfully' })
    } catch (error) {
      console.error('Error creating quote response:', error)
      toast({ title: 'Error', description: 'Failed to create quote response' })
    } finally {
      setIsSubmittingQuoteResponse(false)
    }
  }

  const handleQuoteSelection = async (carrierQuoteId: string) => {
    try {
      console.log('Selecting quote for customer:', { quoteId: quote.id, carrierQuoteId })

      // Check if user is authenticated
      if (!user || !user.id) {
        toast({
          title: "Authentication required",
          description: "Please log in to select quotes.",
          variant: "destructive",
        })
        return
      }

      console.log('User ID:', user.id)

      // Call API to mark quote as selected for customer using authenticated user ID
      await carrierQuotesHook.selectQuoteForCustomer(carrierQuoteId, parseInt(user.id))

      console.log('Carrier Quote ID:', carrierQuoteId)

      // Update local selected quote state for immediate UI feedback
      setSelectedQuote(carrierQuoteId)

      // Refresh quotes to get updated data from server
      await carrierQuotesHook.refresh()

      toast({
        title: "Quote selected",
        description: "Quote has been marked as selected for customer review."
      })
    } catch (error) {
      console.error('Error selecting quote:', error)
      toast({
        title: "Error",
        description: "Failed to select quote for customer review."
      })
    }
  }

  // Assignment handlers
  const handleAssignCarrier = async (carrierQuoteId: string, priority: 'primary' | 'backup') => {
    console.log('Assignment Handler Called:', { quoteId: quote?.id, carrierQuoteId, priority })

    if (!quote?.id) {
      console.error('No quote ID available for assignment')
      return
    }

    try {
      console.log('Calling assignCarrier with:', { quoteId: quote.id, carrierQuoteId, priority })
      const result = await carrierQuotesHook.assignCarrier(quote.id, carrierQuoteId, priority)
      console.log('Assignment result:', result)

      // Refresh the assigned carriers list after assignment
      await carrierQuotesHook.fetchAssignedCarriers(quote.id)
    } catch (error) {
      console.error('Error assigning carrier:', error)
      toast({
        title: "Error",
        description: `Failed to assign carrier: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    }
  }

  const handleUnassignCarrier = async (carrierQuoteId: string) => {
    console.log('Unassign Handler Called:', { quoteId: quote?.id, carrierQuoteId })

    if (!quote?.id) {
      console.error('No quote ID available for unassignment')
      return
    }

    try {
      console.log('Calling unassignCarrier with:', { quoteId: quote.id, carrierQuoteId })
      const result = await carrierQuotesHook.unassignCarrier(quote.id, carrierQuoteId)
      console.log('Unassignment result:', result)

      // Refresh the assigned carriers list after unassignment
      await carrierQuotesHook.fetchAssignedCarriers(quote.id)
    } catch (error) {
      console.error('Error unassigning carrier:', error)
      toast({
        title: "Error",
        description: `Failed to unassign carrier: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    }
  }

  // Handle selecting/deselecting received quotes
  const handleSelectReceivedQuote = async (carrierQuoteId: string) => {
    if (!quote?.id) {
      console.error('No quote ID available for selection')
      return
    }

    if (processingReceivedQuoteId) {
      return
    }
    setProcessingReceivedQuoteId(carrierQuoteId)

    try {
      if (selectedReceivedQuote === carrierQuoteId) {
        // Cancel/deselect the current quote
        await carrierQuotesHook.unassignCarrier(quote.id, carrierQuoteId)
        setSelectedReceivedQuote(null)
        toast({
          title: "Quote deselected",
          description: "The quote assignment has been cancelled."
        })
      } else {
        // Assign the new quote (if there was a previous selection, it will be replaced)
        await carrierQuotesHook.assignCarrier(quote.id, carrierQuoteId, 'primary')
        setSelectedReceivedQuote(carrierQuoteId)
        toast({
          title: "Quote selected",
          description: "The quote has been assigned successfully."
        })
      }

      // Refresh the assigned carriers list and quotes
      await carrierQuotesHook.fetchAssignedCarriers(quote.id)
      await carrierQuotesHook.refresh()
      
      // Refresh carrier cost hook to update margin and profit calculations
      await carrierCostHook.refreshData()
      
      router.refresh()

    } catch (error) {
      console.error('Error handling quote selection:', error)
      const action = selectedReceivedQuote === carrierQuoteId ? 'deselect' : 'select'
      toast({
        title: "Error",
        description: `Failed to ${action} quote: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    } finally {
      setProcessingReceivedQuoteId(null)
    }
  }

  const handleToggleCompareQuote = (quoteId: string) => {
    setQuotesToCompare(prev =>
      prev.includes(quoteId)
        ? prev.filter(id => id !== quoteId)
        : prev.length < 3 ? [...prev, quoteId] : prev
    )
  }

  // Edit received quote handler
  const handleEditReceivedQuote = (quote: any) => {
    console.log('Editing received quote:', quote)
    const carrierIdStr = String(quote?.carrierId ?? quote?.carrier?.id ?? '')
    const normalizeName = (name: any) =>
      (name ?? "")
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    const quoteCarrierName = normalizeName(quote?.carrier?.name ?? quote?.carrierName ?? "")
    const matchedSignal = historicalRateSignals.find((signal) => {
      const signalId = signal?.carrierId != null ? String(signal.carrierId) : ""
      const signalName = normalizeName(signal?.carrierName ?? "")
      if (carrierIdStr && signalId && carrierIdStr === signalId) return true
      return !!quoteCarrierName && !!signalName && (
        quoteCarrierName === signalName ||
        quoteCarrierName.includes(signalName) ||
        signalName.includes(quoteCarrierName)
      )
    })
    const currentFuel = matchedSignal?.fuelSurcharge != null ? Number(matchedSignal.fuelSurcharge) : 0
    const currentBase = matchedSignal?.basePrice != null ? Number(matchedSignal.basePrice) : Number(quote.carrierAmount || 0)

    setCurrentEditingQuoteId(quote.id || quote.carrierQuoteId)
    setEditReceivedQuoteData({
      quoteAmount: currentBase,
      includeFuelSurcharge: currentFuel === 0,
      fuelSurchargePercent: currentFuel,
      transitDays: quote.transitDays || 0,
      validUntil: quote.validUntil ? new Date(quote.validUntil).toISOString().slice(0, 10) : '',
      notes: quote.adminNotes || ''
    })
    setShowEditReceivedQuoteModal(true)
  }

  const handleOpenHistoricalRateEdit = (signal: HistoricalRateSignal) => {
    const baseRate = Number(signal.basePrice ?? signal.totalRate ?? 0)
    const fuelSurchargePercent = Number(signal.fuelSurcharge ?? 0)
    const totalRate = Math.round(baseRate * (1 + fuelSurchargePercent / 100) * 100) / 100

    setEditingHistoricalRateSignal(signal)
    setHistoricalRateEditData({
      baseRate,
      fuelSurchargePercent,
      totalRate,
    })
    setShowHistoricalRateEditModal(true)
  }

  const handleSaveHistoricalRateEdit = async () => {
    if (!editingHistoricalRateSignal) return

    const baseRate = Number(historicalRateEditData.baseRate || 0)
    const fuelSurchargePercent = Number(historicalRateEditData.fuelSurchargePercent || 0)
    const totalRate = Math.round(baseRate * (1 + fuelSurchargePercent / 100) * 100) / 100

    if (!Number.isFinite(baseRate) || baseRate < 0) {
      toast({
        title: "Validation error",
        description: "Base rate must be a non-negative number.",
        variant: "destructive",
      })
      return
    }
    if (!Number.isFinite(fuelSurchargePercent) || fuelSurchargePercent < 0) {
      toast({
        title: "Validation error",
        description: "Fuel surcharge must be a non-negative number.",
        variant: "destructive",
      })
      return
    }
    if (!Number.isFinite(totalRate) || totalRate <= 0) {
      toast({
        title: "Validation error",
        description: "Total rate must be greater than zero.",
        variant: "destructive",
      })
      return
    }

    setIsSavingHistoricalRateEdit(true)
    try {
      const response = await fetch("/api/admin/rates/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carrierName: editingHistoricalRateSignal.carrierName,
          originCity: editingHistoricalRateSignal.from,
          destinationCity: editingHistoricalRateSignal.to,
          vehicleType: editingHistoricalRateSignal.vehicleType,
          equipment: editingHistoricalRateSignal.equipmentType || "OPEN",
          baseRate,
          fuelSurcharge: fuelSurchargePercent,
          totalRate,
          sourceRateId: editingHistoricalRateSignal.id,
          versioningMode: "historical_edit",
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to update historical rate")
      }

      toast({
        title: "Historical rate updated",
        description: "A new rate version was created and the old one was disabled.",
      })
      setShowHistoricalRateEditModal(false)
      setEditingHistoricalRateSignal(null)
      setHistoricalRatesReloadKey((prev) => prev + 1)
      await fetchQuote()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update historical rate.",
        variant: "destructive",
      })
    } finally {
      setIsSavingHistoricalRateEdit(false)
    }
  }

  // Save edited received quote handler
  const handleSaveEditedQuote = async () => {
    if (!currentEditingQuoteId || !adminId) {
      toast({
        title: "Error",
        description: "Missing required information. Please try again.",
        variant: "destructive",
      })
      return
    }

    setIsSavingEditedQuote(true)
    try {
      console.log('Saving edited received quote:', editReceivedQuoteData)
      if (!editReceivedQuoteData.includeFuelSurcharge) {
        const fuel = Number(editReceivedQuoteData.fuelSurchargePercent)
        if (Number.isNaN(fuel) || fuel < 0) {
          throw new Error('Please enter a valid fuel surcharge (%)')
        }
      }

      const response = await fetch(`/api/admin/carrier-quotes/${currentEditingQuoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'edit_received_quote',
          adminId: adminId,
          pricing: {
            quoteAmount: editReceivedQuoteData.quoteAmount,
            baseRate: editReceivedQuoteData.quoteAmount,
            includeFuelSurcharge: editReceivedQuoteData.includeFuelSurcharge,
            fuelSurchargePercent: editReceivedQuoteData.includeFuelSurcharge ? 0 : editReceivedQuoteData.fuelSurchargePercent,
            totalRate: editReceivedQuoteData.includeFuelSurcharge
              ? Math.round(Number(editReceivedQuoteData.quoteAmount || 0) * 100) / 100
              : Math.round(Number(editReceivedQuoteData.quoteAmount || 0) * (1 + Number(editReceivedQuoteData.fuelSurchargePercent || 0) / 100) * 100) / 100,
            transitDays: editReceivedQuoteData.transitDays,
            validUntil: editReceivedQuoteData.validUntil || null,
            notes: editReceivedQuoteData.notes
          }
        })
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to update received quote')
      }

      toast({
        title: "Quote Updated",
        description: "Received quote has been updated successfully.",
      })

      setShowEditReceivedQuoteModal(false)
      setCurrentEditingQuoteId(null)

      // Refresh the carrier quotes to show updated data
      if (carrierQuotesHook) {
        await carrierQuotesHook.refresh()
      }
      
      // Refresh carrier cost hook to update margin and profit calculations
      await carrierCostHook.refreshData()
      // Refresh historical price board cards to reflect updated base/fuel/total immediately
      setHistoricalRatesReloadKey(prev => prev + 1)
      // Refresh quote details as a final sync step
      await fetchQuote()

    } catch (error) {
      console.error('Error saving edited quote:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update received quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSavingEditedQuote(false)
    }
  }

  const handleDeleteReceivedQuote = async (receivedQuote: any) => {
    if (!receivedQuote?.id || !adminId) {
      toast({
        title: "Error",
        description: "Missing quote information. Please refresh and try again.",
        variant: "destructive",
      })
      return
    }

    if (quote && isQuoteReadonly(quote.status)) {
      return
    }
    setPendingDeleteReceivedQuote(receivedQuote)
    setShowDeleteReceivedQuoteDialog(true)
  }

  const handleConfirmDeleteReceivedQuote = async () => {
    if (!pendingDeleteReceivedQuote?.id || !adminId) return
    const receivedQuote = pendingDeleteReceivedQuote
    setDeletingReceivedQuoteId(receivedQuote.id)
    try {
      const response = await fetch(
        `/api/admin/carrier-quotes/${receivedQuote.id}?adminId=${adminId}`,
        { method: "DELETE" }
      )
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to delete received quote")
      }

      if (selectedReceivedQuote === receivedQuote.id) {
        setSelectedReceivedQuote(null)
      }

      setShowDeleteReceivedQuoteDialog(false)
      setPendingDeleteReceivedQuote(null)

      toast({
        title: "Received quote deleted",
        description: result?.data?.deletedRateCount
          ? `Quote deleted with ${result.data.deletedRateCount} associated rate(s).`
          : "Quote deleted successfully.",
      })

      if (carrierQuotesHook?.refresh) {
        await carrierQuotesHook.refresh()
      }
      await carrierCostHook.refreshData()
      setHistoricalRatesReloadKey((prev) => prev + 1)
      await fetchQuote()
    } catch (error) {
      console.error("Error deleting received quote:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete received quote.",
        variant: "destructive",
      })
    } finally {
      setDeletingReceivedQuoteId(null)
    }
  }

  // Edit quote information handler
  const handleEditQuoteInformation = () => {
    if (!quote) return

    // Initialize editQuoteData with current quote values
    setEditQuoteData({
      customerPrice: quote.pricing?.totalPrice || 0,
      validUntil: (quote.pricing?.validUntil && quote.pricing.validUntil !== "--") ? new Date(quote.pricing.validUntil) : null,
    })

    setShowEditQuoteModal(true)
  }

  // Inline editing functions
  const startEditing = (section: string) => {
    if (!quote) return

    setEditingSection(section)
    // Clear validation errors when starting to edit
    setValidationErrors({})

    if (section === "pricing") {
      setEditValues({
        ...editValues,
        customerPrice: quote.pricing?.totalPrice || 0,
        validUntil: quote.pricing?.validUntil || "",
      })
    } else if (section === "vehicle" && quote.vehicles.length > 0) {
      // Use editingVehicleIndex for multiple vehicles, default to first vehicle
      const vehicleIndex = editingVehicleIndex || 0
      const vehicle = quote.vehicles[vehicleIndex]
      if (vehicle) {
        setEditValues({
          ...editValues,
          year: vehicle.year || "",
          make: vehicle.make || "",
          model: vehicle.model || "",
          type: vehicle.type || "",
          vin: vehicle.vin || "",
          condition: vehicle.condition || "",
          transportType: vehicle.transportType || "",
        })
      }
    } else if (section === "route") {
      setEditValues({
        ...editValues,
        pickupAddress: quote.route?.pickup?.address || "",
        pickupCity: quote.route?.pickup?.city || "",
        pickupState: quote.route?.pickup?.state || "",
        pickupDate: quote.route?.pickup?.date || "",
        pickupContact: quote.route?.pickup?.contact || "",
        pickupPhone: quote.route?.pickup?.phone || "",
        deliveryAddress: quote.route?.delivery?.address || "",
        deliveryCity: quote.route?.delivery?.city || "",
        deliveryState: quote.route?.delivery?.state || "",
        deliveryDate: quote.route?.delivery?.date || "",
        deliveryContact: quote.route?.delivery?.contact || "",
        deliveryPhone: quote.route?.delivery?.phone || "",
      })
    }
  }

  const saveEditing = async () => {
    if (!quote || !editingSection) return

    setIsSavingQuote(true)

    try {
      if (editingSection === "pricing") {
        // Clear previous validation errors
        const errors: { customerPrice?: string; } = {}

        // Validate required fields for pricing
        if (!editValues.customerPrice || editValues.customerPrice <= 0) {
          errors.customerPrice = "Customer price is required and must be greater than 0."
        }


        // If there are validation errors, set them and return
        if (Object.keys(errors).length > 0) {
          setValidationErrors(errors)
          return
        }

        // Clear errors if validation passes
        setValidationErrors({})

        // Convert date string to ISO format if provided, otherwise leave undefined/null
        let validUntilISO = null
        if (editValues.validUntil && editValues.validUntil.trim() !== '') {
          const date = new Date(editValues.validUntil)
          if (!isNaN(date.getTime())) {
            validUntilISO = date.toISOString()
          }
        }

        // Prepare pricing data for API (matching the working pattern)
        // Treat customerPrice as total price, calculate per-vehicle price
        const transitDaysForPricing = getSelectedCarrierTransitDaysValue();
        const pricingData = {
          price_per_vehicle: editValues.customerPrice / quote.vehicles.length,
          total_price: editValues.customerPrice,
          valid_until: validUntilISO,
          ...(transitDaysForPricing ? { transit_days: transitDaysForPricing } : {})
        }

        // When customer price is set, always move to ready_for_review regardless of carrier cost
        const newStatus = "ready_for_review"

        // Make API call to update pricing (matching the working pattern)
        const response = await fetch(`/api/admin/quotes/${quote.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'update_pricing',  // This was missing!
            pricing: pricingData,
            status: newStatus
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update quote')
        }

        const result = await response.json()

        // Update local state with properly transformed data
        if (result.quote) {
          const transformedQuote = transformApiQuoteToInterface(result.quote)
          setQuote({
            ...transformedQuote,
            statusLabel: "Ready for Review"
          })

          // Refresh carrier cost hook to update margin and profit calculations
          await carrierCostHook.refreshData()

          // Trigger quote reload to get latest status and data from server
          setRetryCount(prev => prev + 1)
        }

        toast({
          title: "Quote updated",
          description: "Quote information has been successfully updated.",
        })
        setEditingSection(null)
      } else if (editingSection === "vehicle") {
        // Determine if we're adding a new vehicle or updating an existing one
        const isAddingNew = editingVehicleIndex === -1
        const action = isAddingNew ? 'add_vehicle' : 'update_vehicle'

        // Prepare vehicle data
        const vehicleData = {
          year: editValues.year,
          make: editValues.make,
          model: editValues.model,
          type: editValues.type ?? "",
          vin: editValues.vin,
          condition: editValues.condition,
          transport_type: editValues.transportType
        }

        // Add vehicle ID for updates, but not for new vehicles
        if (!isAddingNew) {
          vehicleData.id = quote.vehicles[editingVehicleIndex]?.id
        }

        // Make API call to update or add vehicle information
        const response = await fetch(`/api/admin/quotes/${quote.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: action,
            vehicle: vehicleData
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update vehicle information')
        }

        const result = await response.json()

        // Update local state with properly transformed data
        if (result.quote) {
          const transformedQuote = transformApiQuoteToInterface(result.quote)
          setQuote(transformedQuote)
        }

        toast({
          title: isAddingNew ? "Vehicle added" : "Vehicle updated",
          description: isAddingNew
            ? "New vehicle has been successfully added to the quote."
            : "Vehicle information has been successfully updated.",
        })
        setEditingSection(null)
      } else if (editingSection === "route") {
        // Make API call to update route information
        const response = await fetch(`/api/admin/quotes/${quote.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'update_route',
            route: {
              pickup: {
                address: editValues.pickupAddress,
                city: editValues.pickupCity,
                state: editValues.pickupState,
                date: editValues.pickupDate,
                contact: editValues.pickupContact,
                phone: editValues.pickupPhone
              },
              delivery: {
                address: editValues.deliveryAddress,
                city: editValues.deliveryCity,
                state: editValues.deliveryState,
                date: editValues.deliveryDate,
                contact: editValues.deliveryContact,
                phone: editValues.deliveryPhone
              }
            }
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update route information')
        }

        const result = await response.json()

        // Update local state with properly transformed data
        if (result.quote) {
          const transformedQuote = transformApiQuoteToInterface(result.quote)
          setQuote(transformedQuote)
        }

        toast({
          title: "Route updated",
          description: "Route information has been successfully updated.",
        })
        setEditingSection(null)
      }
    } catch (error) {
      console.error('Error updating quote:', error)
      toast({
        title: "Error",
        description: "Failed to update quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSavingQuote(false)
    }
  }

  const cancelEditing = () => {
    setEditingSection(null)
    setEditValues({
      customerPrice: 0,
      validUntil: "",
      // Vehicle fields
      year: "",
      make: "",
      model: "",
      type: "",
      vin: "",
      condition: "",
      transportType: "",
      // Route fields
      pickupAddress: "",
      pickupCity: "",
      pickupState: "",
      pickupDate: "",
      pickupContact: "",
      pickupPhone: "",
      deliveryAddress: "",
      deliveryCity: "",
      deliveryState: "",
      deliveryDate: "",
      deliveryContact: "",
      deliveryPhone: "",
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEditing()
    } else if (e.key === 'Escape') {
      cancelEditing()
    }
  }


  // Submit edit quote handler
  const handleSubmitEditQuote = async () => {
    if (!editingQuote) return

    try {
      // Check if user is authenticated
      if (!user || !user.id) {
        toast({
          title: "Authentication required",
          description: "Please log in to edit quotes.",
          variant: "destructive",
        })
        return
      }

      const updateData = {
        carrierAmount: parseFloat(editQuoteForm.carrierAmount),
        customerAmount: parseFloat(editQuoteForm.customerAmount),
        paymentTerms: editQuoteForm.paymentTerms,
        validUntil: editingQuote.validUntil
      }

      await carrierQuotesHook.updatePricing(
        editingQuote.id,
        parseInt(user.id),
        updateData,
        editQuoteForm.adminNotes
      )

      setShowEditQuoteModal(false)
      setEditingQuote(null)

      // Refresh quotes to show updated data
      await carrierQuotesHook.refresh()
      
      // Refresh carrier cost hook to update margin and profit calculations
      await carrierCostHook.refreshData()

      toast({ title: 'Success', description: 'Quote updated successfully' })
    } catch (error) {
      console.error('Error updating quote:', error)
      toast({
        title: 'Error',
        description: 'Failed to update quote',
        variant: 'destructive'
      })
    }
  }

  // Fetch user profile for billing address
  const fetchUserProfile = async (customerId?: string) => {
    const customerIdToUse = customerId || quote?.customer?.id
    if (!customerIdToUse) return
    
    try {
      const response = await fetch(`/api/admin/customers/${customerIdToUse}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.customer) {
          setUserProfile(data.customer)
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }


  // Proceed with quote acceptance after company address is validated
  const proceedWithQuoteAcceptance = async () => {
    if (!quote) return

    try {
      setIsAcceptingQuote(true)
      const response = await fetch(`/api/admin/quotes/${quote.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'quote_accepted',
          acceptanceData: {
            notifyEmail: acceptQuoteData.notifyEmail,
            acceptedBy: 'admin',
            acceptedAt: new Date().toISOString()
          }
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to accept quote')
      }

      const result = await response.json()

      // Update local state
      if (result.quote) {
        setQuote(result.quote)
      } else {
        setQuote({
          ...quote,
          status: "quote_accepted",
          statusLabel: "Quote Accepted",
          acceptedDate: new Date().toISOString()
        })
      }

      toast({
        title: "Quote accepted",
        description: "The quote has been successfully accepted.",
      })

      // Close modal and reset form
      setShowAcceptQuoteModal(false)
      setAcceptQuoteData({
        notifyEmail: false
      })

      setRetryCount(prev => prev + 1);

    } catch (error) {
      console.error('Error accepting quote:', error)
      toast({
        title: "Error",
        description: "Failed to accept quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsAcceptingQuote(false)
    }
  }

  // Accept Quote Handler with company address validation
  const handleConfirmAcceptQuote = async () => {
    // Check if user has a main company address


    // Proceed with quote acceptance
    await proceedWithQuoteAcceptance()
  }

  // Decline Quote Handler
  const handleConfirmDeclineQuote = async () => {
    if (!quote) return

    if (!declineQuoteData.reason) {
      toast({
        title: "Validation Error",
        description: "Please select a reason for declining the quote.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsDecliningQuote(true)
      const response = await fetch(`/api/admin/quotes/${quote.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'quote_rejected',
          rejectionData: {
            reason: declineQuoteData.reason,
            notes: declineQuoteData.notes,
            notifyEmail: declineQuoteData.notifyEmail,
            offerReQuote: declineQuoteData.offerReQuote,
            declinedBy: 'admin',
            declinedAt: new Date().toISOString()
          }
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to decline quote')
      }

      const result = await response.json()

      // Update local state
      if (result.quote) {
        setQuote(result.quote)
      } else {
        setQuote({
          ...quote,
          status: "quote_rejected",
          statusLabel: "Quote Declined",
          rejectedDate: new Date().toISOString(),
          rejectionReason: declineQuoteData.reason
        })
      }

      toast({
        title: "Quote declined",
        description: "The quote has been successfully declined.",
      })

      // Close modal and reset form
      setShowDeclineQuoteModal(false)
      setDeclineQuoteData({
        reason: '',
        notes: '',
        notifyEmail: false,
        offerReQuote: false
      })

      setRetryCount(prev => prev + 1);

    } catch (error) {
      console.error('Error declining quote:', error)
      toast({
        title: "Error",
        description: "Failed to decline quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsDecliningQuote(false)
    }
  }

  // Cancel Quote Handler
  const handleCancelQuote = async () => {
    if (!quote) return

    console.log('🔍 [Admin UI] Starting quote cancellation for quoteId:', quoteId)
    try {
      setIsCancellingQuote(true)
      console.log('🔍 [Admin UI] Sending PATCH request to /api/admin/quotes/' + quoteId)
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'cancelled',
          admin_notes: 'Quote cancelled by admin'
        }),
      })

      console.log('🔍 [Admin UI] Response status:', response.status)
      if (!response.ok) {
        throw new Error('Failed to cancel quote')
      }

      const result = await response.json()
      console.log('🔍 [Admin UI] Response data:', result)

      // Update local state
      if (result.quote) {
        console.log('🔍 [Admin UI] Success! Quote status:', result.quote.status)
        setQuote(result.quote)
      } else {
        console.log('🔍 [Admin UI] No quote in response, using fallback status')
        setQuote({
          ...quote,
          status: "quote_cancelled",
          statusLabel: "Quote Cancelled"
        })
      }

      toast({
        title: "Quote cancelled",
        description: "The quote has been successfully cancelled.",
      })

      setRetryCount(prev => prev + 1);

    } catch (error) {
      console.error('Error cancelling quote:', error)
      toast({
        title: "Error",
        description: "Failed to cancel quote. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsCancellingQuote(false)
    }
  }

  // Add Note Handler (Activity Timeline dialog)
  const handleAddNote = async (content: string) => {
    if (!content.trim() || !quote) throw new Error("Invalid note")

    setIsAddingActivityNote(true)
    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_note',
          content: content.trim(),
          author_id: 1, // TODO: Get from auth context
          author_name: 'Admin User' // TODO: Get from auth context
        })
      })

      const result = await response.json()
      if (result.success && result.note) {
        if (quote.quoteNotes) {
          setQuote({
            ...quote,
            quoteNotes: [result.note, ...quote.quoteNotes]
          })
        } else {
          setQuote({
            ...quote,
            quoteNotes: [result.note]
          })
        }

        toast({
          title: "Success",
          description: "Note added successfully!",
        })
        return
      }
      throw new Error(result.error || 'Failed to add note')
    } catch (error) {
      console.error('Failed to add note:', error)
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      })
      throw error
    } finally {
      setIsAddingActivityNote(false)
    }
  }

  const activityTimelineItems = useMemo(() => {
    if (!quote?.quoteNotes?.length) return []
    return quote.quoteNotes.map((n) => {
      const item = quoteNoteToActivityItem({
        id: n.id,
        content: n.content,
        authorName: n.authorName,
        createdAt: n.createdAt,
        type: n.type,
        activityType: (n as { activityType?: string }).activityType,
      })
      if (item.variant === "email" && quote.route?.pickup?.city && quote.route?.delivery?.city) {
        const resend = buildQuoteResendPayload(
          n,
          quote as Parameters<typeof buildQuoteResendPayload>[1]
        )
        if (resend) return { ...item, resend }
      }
      return item
    })
  }, [quote])

  // Enhanced API integration with proper data transformation and error handling
  const fetchQuote = useCallback(async () => {
    if (!quoteId) return;
    if(emptyApiCallCount == 0) {
      setIsLoading(true);
    }

    try {
      console.log('Backend: Fetching quote data for ID:', quoteId);

      // API call with proper error handling
      const response = await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        cache: 'no-store', // Ensure fresh data for admin panel
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Backend: Raw API response:', data);

      if (!data.success || !data.quote) {
        throw new Error('Invalid API response structure');
      }

      // Transform API data to match our Quote interface
      const transformedQuote = transformApiQuoteToInterface(data.quote);
      console.log('Backend: Transformed quote data:', transformedQuote);

      setQuote(transformedQuote);
      if (Array.isArray(data.available_va_users)) {
        setAvailableVaUsers(data.available_va_users)
      }

      // Only set carrier cost if there's actually an assigned carrier
      // Check the database fields that indicate a carrier is actually assigned
      if (transformedQuote.carrierCost && transformedQuote.selectedCarrierQuoteId) {
        setCarrierCost(transformedQuote.carrierCost);
      } else {
        setCarrierCost(0); // No carrier assigned, show no cost
      }

      // Fetch user profile for billing address validation
      await fetchUserProfile(transformedQuote.customer.id);

    } catch (error) {
      console.error('Backend: Quote fetch failed:', {
        quoteId,
        error: error.message,
        timestamp: new Date().toISOString(),
        retryCount
      });

      let errorMessage = 'Failed to load quote data';

      // Categorize errors for better user experience
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        console.error('Backend: Network connectivity issue detected');
        errorMessage = 'Network connection failed. Please check your internet connection.';
      } else if (error.message.includes('404')) {
        console.error('Backend: Quote not found in database');
        errorMessage = `Quote ${quoteId} not found. It may have been deleted or moved.`;
      } else if (error.message.includes('500')) {
        console.error('Backend: Server error, check database connection');
        errorMessage = 'Server error. Please try again in a moment.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Request timed out. Please try again.';
      } else if (error.message.includes('transformation')) {
        errorMessage = 'Data format error. Please contact support.';
      }

      setApiError(errorMessage);
      setQuote(null);

      // Auto-retry logic for transient errors (except 404)
      if (!error.message.includes('404') && retryCount < 2) {
        console.log('Backend: Scheduling retry in 3 seconds...');
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, 3000);
      }
    } finally {
      if(emptyApiCallCount == 0) {
        setIsLoading(false);
      }
    }
  }, [quoteId, retryCount, emptyApiCallCount]);

  const handleOpenChangeCustomerModal = () => {
    setSelectedContactUserId(null)
    setChangeCustomerPickerKey((key) => key + 1)
    setShowChangeCustomerModal(true)
  }

  const handleConfirmChangeCustomer = async () => {
    if (!quote || !selectedContactUserId) return

    if (quote.userId && selectedContactUserId === quote.userId) {
      toast({
        title: "Same customer",
        description: "This quote is already assigned to the selected customer.",
        variant: "destructive",
      })
      return
    }

    setIsChangingCustomer(true)
    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}/change-customer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: selectedContactUserId }),
      })
      const result = await response.json()

      if (result.success) {
        setShowChangeCustomerModal(false)
        setSelectedContactUserId(null)
        await fetchQuote()
        toast({
          title: "Success",
          description: result.message || "Customer updated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to change customer",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to change customer:", error)
      toast({
        title: "Error",
        description: "Failed to change customer",
        variant: "destructive",
      })
    } finally {
      setIsChangingCustomer(false)
    }
  }

  // Initial fetch with polling
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setEmptyApiCallCount(prev => prev + 1)
    }, 5000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  useEffect(() => {
    fetchQuote();
  }, [quoteId, retryCount, emptyApiCallCount, fetchQuote]);

  useEffect(() => {
    if (!quoteId) return
    let cancelled = false
    ;(async () => {
      try {
        const response = await fetch(`/api/admin/quotes/${quoteId}/neighbors`, {
          cache: 'no-store',
        })
        const data = await response.json()
        if (!cancelled && data.success) {
          setQuoteNeighbors({
            prev: data.prevQuoteId ?? null,
            next: data.nextQuoteId ?? null,
          })
        }
      } catch {
        if (!cancelled) setQuoteNeighbors({ prev: null, next: null })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [quoteId])

  // Fetch carrier request statuses for this quote
  useEffect(() => {
    const fetchCarrierRequestStatuses = async () => {
      if (!quote?.id || isLoading) {
        console.log('Skipping carrier request status fetch - quote not ready:', {
          hasQuote: !!quote,
          quoteId: quote?.id,
          isLoading
        });
        return;
      }

      try {
        const response = await fetch(`/api/admin/carrier-requests?quote_id=${quote.id}`);
        const data = await response.json();

        if (data.success && data.data.requests) {
          const statusMap: Record<string, { status: string, requestId: string, sentAt: string, internalNotes?: string | null, isAvailabilityRequest?: boolean }> = {};
          data.data.requests.forEach((request: any) => {
            statusMap[request.carrier.id] = {
              status: request.status,
              requestId: request.requestId,
              sentAt: request.sentAt,
              internalNotes: request.internalNotes,
              isAvailabilityRequest: request.isAvailabilityRequest
            };
          });
          setCarrierRequestStatuses(statusMap);
        }
      } catch (error) {
        console.error('Error fetching carrier request statuses:', error);
      }
    };

    fetchCarrierRequestStatuses();
  }, [quote?.id, isLoading]); // Run when quote loads and loading completes

  // Fetch sourcing metrics for timeline display
  useEffect(() => {
    const fetchSourcingMetrics = async () => {
      if (!quote?.id || isLoading) {
        return;
      }

      setIsLoadingMetrics(true);

      try {
        // Fetch carrier requests data
        const requestsResponse = await fetch(`/api/admin/carrier-requests?quote_id=${quote.id}`);
        const requestsData = await requestsResponse.json();

        // Fetch carrier quotes data
        const quotesResponse = await fetch(`/api/admin/carrier-quotes?quote_id=${quote.id}`);
        const quotesData = await quotesResponse.json();

        if (requestsData.success && quotesData.success) {
          const requests = requestsData.data.requests || [];
          const carrierQuotes = quotesData.data.carrierQuotes || [];

          // Calculate metrics
          const contacted = requests.length;
          const responded = carrierQuotes.filter((cq: any) => cq.status === 'received').length;
          const pending = contacted - responded;

          // Find best (lowest) quote amount
          const receivedQuotes = carrierQuotes.filter((cq: any) =>
            cq.status === 'received' && cq.carrierAmount
          );
          const bestQuote = receivedQuotes.length > 0
            ? Math.min(...receivedQuotes.map((cq: any) => cq.carrierAmount))
            : null;

          setSourcingMetrics({
            contacted,
            responded,
            pending,
            bestQuote
          });
        }
      } catch (error) {
        console.error('Error fetching sourcing metrics:', error);
      } finally {
        setIsLoadingMetrics(false);
      }
    };

    fetchSourcingMetrics();
  }, [quote?.id, isLoading, carrierRequestStatuses]); // Re-fetch when carrier statuses change

  // Clear errors when quote loads successfully
  useEffect(() => {
    if (quote && apiError) {
      setApiError(null);
      setRetryCount(0);
    }
  }, [quote, apiError]);

  // Manual retry function for user-initiated retries
  const retryQuoteFetch = () => {
    console.log('Backend: Manual retry initiated by user');
    setApiError(null);
    setRetryCount(0);
    if(emptyApiCallCount == 0) {
      setIsLoading(true);
    }
    // This will trigger the useEffect to fetch again
    setRetryCount(prev => prev + 1);
  };

  // Manual refresh function for sourcing metrics
  const refreshSourcingMetrics = async () => {
    if (!quote?.id) return;

    setIsLoadingMetrics(true);

    try {
      // Fetch carrier requests data
      const requestsResponse = await fetch(`/api/admin/carrier-requests?quote_id=${quote.id}`);
      const requestsData = await requestsResponse.json();

      // Fetch carrier quotes data
      const quotesResponse = await fetch(`/api/admin/carrier-quotes?quote_id=${quote.id}`);
      const quotesData = await quotesResponse.json();

      if (requestsData.success && quotesData.success) {
        const requests = requestsData.data.requests || [];
        const carrierQuotes = quotesData.data.carrierQuotes || [];

        // Calculate metrics
        const contacted = requests.length;
        const responded = carrierQuotes.filter((cq: any) => cq.status === 'received').length;
        const pending = contacted - responded;

        // Find best (lowest) quote amount
        const receivedQuotes = carrierQuotes.filter((cq: any) =>
          cq.status === 'received' && cq.carrierAmount
        );
        const bestQuote = receivedQuotes.length > 0
          ? Math.min(...receivedQuotes.map((cq: any) => cq.carrierAmount))
          : null;

        setSourcingMetrics({
          contacted,
          responded,
          pending,
          bestQuote
        });
      }
    } catch (error) {
      console.error('Error refreshing sourcing metrics:', error);
    } finally {
      setIsLoadingMetrics(false);
    }
  };

  // Backend data transformation function
  const transformApiQuoteToInterface = (apiQuote: any): Quote => {
    console.log('Backend: Transforming API data:', apiQuote);

    try {
      // Ensure required fields are present
      if (!apiQuote.id && !apiQuote.quote_id) {
        throw new Error('Quote ID is missing from API response');
      }

      // Transform the API response to match our Quote interface
      const transformedQuote: Quote = {
        id: apiQuote.quote_id || `QT-${String(apiQuote.id).padStart(10, '0')}`,
        userId: apiQuote.user_id ?? apiQuote.userId ?? undefined,
        customer: {
          // Use organizationId for admin customer detail routing (organization-scoped view).
          id: apiQuote.organizationId || apiQuote.organization_id || apiQuote.user_id || apiQuote.customer?.id || 'UNKNOWN',
          name: apiQuote.customer?.name ||
            apiQuote.customer?.company ||
            apiQuote.organization?.name ||
            `${apiQuote.customer?.first_name || apiQuote.user?.firstName || ''} ${apiQuote.customer?.last_name || apiQuote.user?.lastName || ''}`.trim() ||
            'Unknown Customer',
          contact: apiQuote.customer?.contact ||
            `${apiQuote.customer?.first_name || apiQuote.user?.firstName || ''} ${apiQuote.customer?.last_name || apiQuote.user?.lastName || ''}`.trim() ||
            apiQuote.customer?.name ||
            'Unknown Contact',
          phone: apiQuote.customer?.phone || apiQuote.user?.phone || '',
          email: apiQuote.customer?.email || apiQuote.user?.email || ''
        },
        assignedVA: apiQuote.assigned_va || 'Unassigned',
        assignedVaUserId: apiQuote.assigned_va_user_id ?? apiQuote.assignedVaUserId ?? null,
        route: {
          from: `${apiQuote.pickup_city || ''}, ${apiQuote.pickup_state || ''}`,
          to: `${apiQuote.delivery_city || ''}, ${apiQuote.delivery_state || ''}`,
          distance: calculateDistance(apiQuote) || '',
          pickup: {
            address: apiQuote.pickup_address || 'No address provided',
            date: formatDate(apiQuote.pickup_date) || 'TBD',
            contact: apiQuote.pickup_contact_name || 'No contact',
            phone: apiQuote.pickup_contact_phone || 'No phone',
            notes: apiQuote.pickup_instructions || 'No notes',
            city: apiQuote.pickup_city || '',
            state: apiQuote.pickup_state || '',
            zip: apiQuote.pickup_zip || ''
          },
          delivery: {
            address: apiQuote.delivery_address || 'No address provided',
            date: formatDate(apiQuote.delivery_date) || 'TBD',
            contact: apiQuote.delivery_contact_name || 'No contact',
            phone: apiQuote.delivery_contact_phone || 'No phone',
            notes: apiQuote.delivery_instructions || 'No notes',
            city: apiQuote.delivery_city || '',
            state: apiQuote.delivery_state || '',
            zip: apiQuote.delivery_zip || ''
          }
        },
        vehicles: transformVehicles(apiQuote.vehicles) || [],
        pricing: {
          pricePerVehicle: apiQuote.price_per_vehicle || (apiQuote.total_price ? apiQuote.total_price / (apiQuote.vehicles?.length || 1) : null),
          totalPrice: apiQuote.total_price,
          validUntil: formatDate(apiQuote.valid_until) || '--',
          margin: calculateMargin(apiQuote) || 0,
          carrierCost: calculateCarrierCost(apiQuote) || 0
        },
        carrierCost: calculateCarrierCost(apiQuote) || 0,
        selectedCarrierQuoteId: apiQuote.selectedCarrierQuoteId || apiQuote.selected_carrier_quote_id,
        status: mapApiStatusToInterface(apiQuote.status) || 'new_request',
        statusLabel: getStatusLabel(apiQuote.status) || 'New Request',
        requestDate: apiQuote.created_at ? new Date(apiQuote.created_at).toISOString() : new Date().toISOString(),
        responseDate: apiQuote.updated_at ? new Date(apiQuote.updated_at).toISOString() : undefined,
        acceptedDate: apiQuote.status === 'accepted' && apiQuote.updated_at ? new Date(apiQuote.updated_at).toISOString() : undefined,
        rejectedDate: apiQuote.status === 'rejected' && apiQuote.updated_at ? new Date(apiQuote.updated_at).toISOString() : undefined,
        rejectionReason: apiQuote.rejection_reason,
        priority: mapApiPriorityToInterface(apiQuote.priority) || 'medium',
        dealerName: apiQuote.dealer_name || apiQuote.dealerName || undefined,
        specialRequirements: apiQuote.special_instructions ? [apiQuote.special_instructions] : [],
        specialInstructions: apiQuote.special_instructions || 'No special instructions'
      };

      // Carry over internal notes (quoteNotes) from backend to UI
      // Expecting apiQuote.quoteNotes array when included by API
      if (Array.isArray(apiQuote.quoteNotes)) {
        // Normalize minimal shape used by UI renderer
        (transformedQuote as any).quoteNotes = apiQuote.quoteNotes.map((n: any) => ({
          id: n.id,
          content: n.content,
          type: n.type || 'SYSTEM',
          authorName: n.authorName || n.author || 'System',
          createdAt: n.createdAt || n.created_at || n.timestamp || undefined,
          activityType: n.activityType || n.activity_type || undefined,
        }))
      }

      console.log('Backend: Successfully transformed quote data');
      return transformedQuote;

    } catch (transformError) {
      console.error('Backend: Data transformation failed:', transformError);
      throw new Error(`Data transformation failed: ${transformError.message}`);
    }
  };

  // Next Step Actions Functions
  const getNextStepActions = (status: string) => {
    switch (status) {
      case "new_request":
        return [
          {
            label: "Source Rates",
            action: "source_rates",
            variant: "primary" as const,
            icon: Search,
          },
          {
            label: "Cancel Quote",
            action: "cancel_quote",
            variant: "cancel" as const,
            icon: X,
          }
        ]
      case "sourcing_rates":
        return [
          {
            label: "Source More Rates",
            action: "source_rates",
            variant: "outline" as const,
            icon: Search,
          },
          {
            label: "Prepare Customer Quote",
            action: "prepare_quote",
            variant: "primary" as const,
            icon: DollarSign,
          },
          {
            label: "Cancel Quote",
            action: "cancel_quote",
            variant: "cancel" as const,
            icon: X,
          }
        ]
      case "ready_for_review":
        const actions = []

        // Only show Send to Customer button if pricing is complete
        if (quote && quote.pricing?.totalPrice && quote.pricing?.totalPrice > 0) {
          actions.push({
            label: "Send to Customer",
            action: "send_to_customer",
            variant: "primary" as const,
            icon: Send,
          })
        }

        // Add Prepare Customer Quote button if pricing is incomplete
        if (quote && (!quote.pricing?.totalPrice || quote.pricing?.totalPrice <= 0)) {
          actions.push({
            label: "Prepare Customer Quote",
            action: "prepare_quote",
            variant: "outline" as const,
            icon: Edit3,
          })
        }

        // Add Cancel Quote button
        actions.push({
          label: "Cancel Quote",
          action: "cancel_quote",
          variant: "cancel" as const,
          icon: X,
        })

        return actions
      case "sent_to_customer":
        return [
          {
            label: "Accept Quote",
            action: "accept_quote",
            variant: "accept" as const,
            icon: CheckCircle,
          },
          {
            label: "Decline Quote",
            action: "decline_quote",
            variant: "decline" as const,
            icon: AlertCircle,
          },
          {
            label: "Cancel Quote",
            action: "cancel_quote",
            variant: "cancel" as const,
            icon: X,
          },
          // {
          //   label: "Follow Up",
          //   action: "follow_up",
          //   variant: "secondary" as const,
          //   icon: MessageCircle,
          // },
          // {
          //   label: "Extend Validity",
          //   action: "extend_validity",
          //   variant: "secondary" as const,
          //   icon: Calendar,
          // },
        ]
      default:
        return []
    }
  }

  const handleNextStepAction = (action: string) => {
    switch (action) {
      case "source_rates":
        // Navigate to the rate sourcing tab
        handleTabChange("rate-sourcing")
        break
      case "prepare_quote":
        // Open the edit quote modal with current values
        handleEditQuoteInformation()
        break
      case "send_to_customer":
        // Handle sending quote to customer
        handleSendQuoteToCustomer()
        break
      case "request_changes":
        // Show alert for request changes functionality
        toast({
          title: "Request Changes",
          description: "Quote modification request functionality would open here.",
        })
        break
      case "accept_quote":
        // Open accept quote modal
        setShowAcceptQuoteModal(true)
        break
      case "decline_quote":
        // Open decline quote modal
        setShowDeclineQuoteModal(true)
        break
      case "cancel_quote":
        // Cancel quote directly
        handleCancelQuote()
        break
      case "follow_up":
        // Show alert for follow up functionality
        toast({
          title: "Follow Up",
          description: "Customer communication functionality would open here.",
        })
        break
      case "extend_validity":
        // Show alert for extend validity functionality
        toast({
          title: "Extend Validity",
          description: "Date picker to extend quote validity would open here.",
        })
        break
      default:
        break
    }
  }

  // Helper functions for backend data processing
  const calculateDistance = (apiQuote: any): string => {
    // Calculate distance based on pickup/delivery locations
    // This could integrate with a mapping service in production
    return "";
  };

  const formatDate = (dateString: string | null | undefined): string | undefined => {
    if (!dateString) return undefined;
    try {
      return new Date(dateString).toISOString().split('T')[0];
    } catch {
      return undefined;
    }
  };

  const transformVehicles = (apiVehicles: any[]): Quote['vehicles'] => {
    if (!Array.isArray(apiVehicles)) return [];

    return apiVehicles.map((vehicle, index) => ({
      id: String(vehicle.id || index + 1),
      year: String(vehicle.year || 'Unknown'),
      make: vehicle.make || 'Unknown',
      model: vehicle.model || 'Unknown',
      type: vehicle.type ?? '',
      vin: vehicle.vin || 'No VIN',
      condition: vehicle.condition || 'unknown',
      transportType: vehicle.transport_type || vehicle.transportType || 'open'
    }));
  };

  const calculateMargin = (apiQuote: any): number => {
    if (!apiQuote.total_price || !apiQuote.carrier_cost) return 0;
    return Math.round(((apiQuote.total_price - apiQuote.carrier_cost) / apiQuote.total_price) * 100);
  };

  const calculateCarrierCost = (apiQuote: any): number => {
    // Use actual carrier cost from database if available
    if (apiQuote.carrier_cost || apiQuote.carrierCost) {
      return parseFloat(apiQuote.carrier_cost || apiQuote.carrierCost);
    }
    // Return 0 instead of fallback calculation - let the API handle carrier cost calculation
    return 0;
  };

  // Get selected carrier name for display purposes
  const getSelectedCarrierName = (): string => {
    if (!quote?.selectedCarrierQuoteId) return "No carrier selected";

    // Try to find from carrier quotes
    const selectedQuote = carrierQuotesHook.quotes?.find(
      q => q.id === quote.selectedCarrierQuoteId
    );
    if (selectedQuote) return selectedQuote.carrier.name;

    // Try to find from assigned carriers
    const assignedCarrier = carrierQuotesHook.assignedCarriers?.primary;
    if (assignedCarrier) return assignedCarrier.carrierName;

    return "Selected carrier";
  };

  // Get selected carrier transit days for display purposes
  const getSelectedCarrierTransitDays = (): string => {
    if (!quote?.selectedCarrierQuoteId) return "--";

    // Try to find from carrier quotes
    const selectedQuote = carrierQuotesHook.quotes?.find(
      q => q.id === quote.selectedCarrierQuoteId
    );
    if (selectedQuote && selectedQuote.transitDays) {
      return `${selectedQuote.transitDays} days`;
    }

    // Try to find from assigned carriers
    const assignedCarrier = carrierQuotesHook.assignedCarriers?.primary;
    if (assignedCarrier && assignedCarrier.transitDays) {
      return `${assignedCarrier.transitDays} days`;
    }

    return "--";
  };

  // Get raw selected carrier transit days value (without "days" suffix) for saving to API
  const getSelectedCarrierTransitDaysValue = (): string | null => {
    if (!quote?.selectedCarrierQuoteId) return null;

    // Try to find from carrier quotes
    const selectedQuote = carrierQuotesHook.quotes?.find(
      q => q.id === quote.selectedCarrierQuoteId
    );
    if (selectedQuote && selectedQuote.transitDays) {
      return selectedQuote.transitDays.toString();
    }

    // Try to find from assigned carriers
    const assignedCarrier = carrierQuotesHook.assignedCarriers?.primary;
    if (assignedCarrier && assignedCarrier.transitDays) {
      return assignedCarrier.transitDays.toString();
    }

    return null;
  };

  // UI utility functions for margin and profit calculations
  const calculateMarginPercentage = (customerPrice: number, carrierCost: number): number => {
    if (!customerPrice || customerPrice <= 0 || !carrierCost || carrierCost <= 0) {
      return 0;
    }
    const profit = customerPrice - carrierCost;
    const marginPercentage = (profit / customerPrice) * 100;
    return Math.round(marginPercentage * 100) / 100; // Round to 2 decimal places
  };

  const calculateProfit = (customerPrice: number, carrierCost: number): number => {
    if (!customerPrice || customerPrice <= 0 || !carrierCost || carrierCost <= 0) {
      return 0;
    }
    return customerPrice - carrierCost;
  };

  const mapApiStatusToInterface = (apiStatus: string): Quote['status'] => {
    const statusMap: Record<string, Quote['status']> = {
      'requested': 'new_request',
      'new': 'new_request',
      'pending': 'new_request',
      'sourcing': 'sourcing_rates',
      'sourcing_rates': 'sourcing_rates',
      'ready_for_review': 'ready_for_review',
      'ready': 'ready_for_review',
      'carrier_assigned': 'ready_for_review', // Map to ready_for_review for now
      'sent': 'sent_to_customer',
      'sent_to_customer': 'sent_to_customer',
      'accepted': 'quote_accepted',
      'quote_accepted': 'quote_accepted',
      'rejected': 'quote_rejected',
      'quote_rejected': 'quote_rejected',
      'cancelled': 'quote_cancelled',
      'quote_cancelled': 'quote_cancelled'
    };
    return statusMap[apiStatus?.toLowerCase()] || 'new_request';
  };

  const getStatusLabel = (apiStatus: string): string => {
    const labelMap: Record<string, string> = {
      'requested': 'New Request',
      'new': 'New Request',
      'pending': 'New Request',
      'sourcing': 'Sourcing Rates',
      'sourcing_rates': 'Sourcing Rates',
      'ready_for_review': 'Ready for Review',
      'ready': 'Ready for Review',
      'carrier_assigned': 'Carrier Assigned',
      'sent': 'Sent to Customer',
      'sent_to_customer': 'Sent to Customer',
      'accepted': 'Quote Accepted',
      'quote_accepted': 'Quote Accepted',
      'rejected': 'Quote Rejected',
      'quote_rejected': 'Quote Rejected',
      'cancelled': 'Quote Cancelled',
      'quote_cancelled': 'Quote Cancelled'
    };
    return labelMap[apiStatus?.toLowerCase()] || 'New Request';
  };

  const mapApiPriorityToInterface = (apiPriority: string | number): Quote['priority'] => {
    if (typeof apiPriority === 'number') {
      if (apiPriority >= 4) return 'urgent';
      if (apiPriority >= 3) return 'high';
      if (apiPriority >= 2) return 'medium';
      return 'low';
    }

    const priorityMap: Record<string, Quote['priority']> = {
      'urgent': 'urgent',
      'high': 'high',
      'medium': 'medium',
      'low': 'low',
      '4': 'urgent',
      '3': 'high',
      '2': 'medium',
      '1': 'low',
      '0': 'low'
    };
    return priorityMap[String(apiPriority).toLowerCase()] || 'medium';
  };

  const parseSpecialRequirements = (instructions: string): string[] => {
    if (!instructions) return [];

    // Parse special instructions into requirements array
    const keywords = ['enclosed', 'door-to-door', 'insurance', 'expedited', 'white glove'];
    return keywords.filter(keyword =>
      instructions.toLowerCase().includes(keyword)
    ).map(keyword =>
      keyword.charAt(0).toUpperCase() + keyword.slice(1)
    );
  };

  // Auto-adjust items per page for mobile
  useEffect(() => {
    setItemsPerPage(isMobile ? 5 : 10)
  }, [isMobile])

  // Prevent hydration mismatch by only calculating expiration on client
  useEffect(() => {
    setIsClient(true)
  }, [])

  const getStatusColor = (status: string, isExpired?: boolean, isUrgent?: boolean) => {
    // Override with expired styling if quote is expired
    if (isExpired) {
      return "bg-red-100 text-red-800 border-red-200"
    }

    // Show urgent styling if quote is urgent but not expired
    if (isUrgent) {
      return "bg-orange-100 text-orange-800 border-orange-200"
    }

    switch (status) {
      case "new_request":
        return "bg-blue-100 text-blue-800"
      case "sourcing_rates":
        return "bg-orange-100 text-orange-800"
      case "ready_for_review":
        return "bg-purple-100 text-purple-800"
      case "sent_to_customer":
        return "bg-yellow-100 text-yellow-800"
      case "quote_accepted":
        return "bg-green-100 text-green-800"
      case "quote_rejected":
        return "bg-red-100 text-red-800"
      case "quote_cancelled":
        return "bg-red-100 text-red-800 border border-red-200"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800"
      case "high":
        return "bg-orange-100 text-orange-800"
      case "medium":
        return "bg-blue-100 text-blue-800"
      case "low":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleBack = () => {
    router.push("/admin/quotes")
  }

  const handleSyncToNewApp = async () => {
    if (!quoteId) return
    setIsSyncingToNewApp(true)
    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}/sync-bridge`, {
        method: 'POST',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to sync quote')
      }
      toast({
        title: 'Synced',
        description:
          data.action === 'update'
            ? 'Quote was already in the new app and was updated.'
            : 'Quote was sent to the new app.',
      })
    } catch (error) {
      toast({
        title: 'Sync failed',
        description: error instanceof Error ? error.message : 'Failed to sync quote to the new app',
        variant: 'destructive',
      })
    } finally {
      setIsSyncingToNewApp(false)
    }
  }

  // Helper function to check if quote should be readonly
  const isQuoteReadonly = (status: string) => {
    return status === 'quote_rejected' || status === 'quote_cancelled'
  }

  const getProgressSteps = (status: string) => {
    const steps = [
      {
        id: "new_request",
        label: "New Request",
        completed: true,
        date: quote.requestDate,
        current: status === "new_request",
      },
      {
        id: "sourcing_rates",
        label: "Sourcing Rates",
        completed: !["new_request"].includes(status),
        date: !["new_request"].includes(status) ? quote.requestDate : null,
        current: status === "sourcing_rates",
        metrics: !["new_request"].includes(status) && sourcingMetrics ? {
          contacted: sourcingMetrics.contacted,
          responded: sourcingMetrics.responded,
          pending: sourcingMetrics.pending,
          bestQuote: sourcingMetrics.bestQuote || 0
        } : undefined,
      },
      {
        id: "ready_for_review",
        label: "Ready for Review",
        completed: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected", "quote_cancelled"].includes(status),
        date: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected", "quote_cancelled"].includes(status)
          ? quote.responseDate
          : null,
        current: status === "ready_for_review",
      },
      {
        id: "sent_to_customer",
        label: "Sent to Customer",
        completed: ["sent_to_customer", "quote_accepted", "quote_rejected", "quote_cancelled"].includes(status),
        date: ["sent_to_customer", "quote_accepted", "quote_rejected", "quote_cancelled"].includes(status) ? quote.responseDate : null,
        current: status === "sent_to_customer",
      },
    ]

    if (status === "quote_accepted") {
      steps.push({
        id: "quote_accepted",
        label: "Quote Accepted",
        completed: true,
        date: quote.acceptedDate,
        current: true,
      })
    } else if (status === "quote_rejected") {
      steps.push({
        id: "quote_rejected",
        label: "Quote Declined",
        completed: true,
        date: quote.rejectedDate,
        current: true,
      })
    } else if (status === "quote_cancelled") {
      steps.push({
        id: "quote_cancelled",
        label: "Quote Cancelled",
        completed: true,
        date: quote.updatedAt || quote.requestDate,
        current: true,
        cancelled: true,
      })
    }

    return steps
  }

  // Enhanced loading state with backend status indicators
  if (isLoading) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="space-y-6">
          {/* Loading Header */}
          <div className="flex items-center justify-between">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-64 mb-2"></div>
              <div className="h-4 bg-gray-100 rounded w-32"></div>
            </div>
          </div>

          {/* API Status Indicator */}
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-blue-900">
                    {retryCount === 0 ? 'Loading quote data...' : `Loading quote data...`}
                  </span>
                  <span className="text-xs text-blue-700">
                    Connecting to database • Quote ID: {quoteId}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skeleton Content */}
          <div className="animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-48 bg-gray-200 rounded-lg"></div>
                <div className="h-32 bg-gray-200 rounded-lg"></div>
                <div className="h-64 bg-gray-200 rounded-lg"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded-lg"></div>
                <div className="h-24 bg-gray-200 rounded-lg"></div>
                <div className="h-40 bg-gray-200 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Enhanced error state with specific error handling and retry options
  if (!quote && !isLoading) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Quotes", href: "/quotes" },
              { label: quoteId, href: `/quotes/${quoteId}` },
            ]}
          />

          {/* API Error Display */}
          {apiError ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-red-900 mb-2">
                      Backend Connection Error
                    </h3>
                    <p className="text-red-800 mb-4">
                      {apiError}
                    </p>

                    {/* Technical Details for Debugging */}
                    <details className="mb-4">
                      <summary className="text-sm text-red-700 cursor-pointer hover:text-red-900">
                        Technical Details
                      </summary>
                      <div className="mt-2 p-3 bg-red-100 rounded text-xs font-mono text-red-800">
                        <div>Quote ID: {quoteId}</div>
                        <div>API Endpoint: /api/admin/quotes/{quoteId}</div>
                        <div>Retry Count: {retryCount}/2</div>
                        <div>Timestamp: {new Date().toISOString()}</div>
                      </div>
                    </details>

                    <div className="flex gap-3">
                      <Button
                        onClick={retryQuoteFetch}
                        className="bg-red-600 hover:bg-red-700 text-white"
                        disabled={isLoading}
                      >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                        Retry Connection
                      </Button>
                      <Link
                        href="/admin/quotes"
                        className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
                      >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Quotes
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            /* Fallback for generic not found */
            <div className="text-center py-12">
              <div className="flex flex-col items-center">
                <FileText className="h-16 w-16 text-gray-400 mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Quote Not Found</h1>
                <p className="text-gray-600 mb-6 max-w-md">
                  The quote you're looking for doesn't exist, has been removed, or there was an error loading the data.
                </p>
                <div className="flex gap-3">
                  <Button
                    onClick={retryQuoteFetch}
                    variant="outline"
                    className="bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again
                  </Button>
                  <Link
                    href="/admin/quotes"
                    className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Quotes
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Quotes", href: "/quotes" },
            { label: quote.id, href: `/quotes/${quote.id}` },
          ]}
        />

        {/* Enhanced API-Integrated Page Header */}
        <div className="bg-white rounded-lg border p-6 quote-header">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              {/* Header with API Status Indicator */}
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                {(() => {
                  const expirationStatus = isClient && quote.pricing?.validUntil
                    ? getQuoteExpirationStatus(quote.pricing.validUntil, quote.status)
                    : null
                  return (
                    <Badge className={`${getStatusColor(quote.status, isClient ? expirationStatus?.isExpired : false, isClient ? expirationStatus?.isUrgent : false)} text-sm px-3 py-1`}>
                      {isClient && expirationStatus?.isExpired ? 'Expired' : quote.statusLabel}
                    </Badge>
                  )
                })()}
                {quote.priority && (
                  <Badge className={`${getPriorityColor(quote.priority)} text-xs px-2 py-1`}>
                    {quote.priority.toUpperCase()}
                  </Badge>
                )}
                {/* API Integration Status */}
                <div className="flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs text-green-700">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  Live Data
                </div>
              </div>

              {/* Customer and Meta Information from API */}
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <Link
                    href={`/admin/customers/${quote.customer.id}`}
                    className="hover:text-blue-600 cursor-pointer"
                    title="Click to view customer details"
                  >
                    {quote.customer.name}
                  </Link>
                </div>
                {quote.dealerName && (
                  <div className="flex items-center gap-1">
                    <Building className="h-4 w-4" />
                    <span>Dealer: {quote.dealerName}</span>
                  </div>
                )}


                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 shrink-0" />
                  <span className="shrink-0">VA:</span>
                  <select
                    value={quote.assignedVaUserId ?? ''}
                    disabled={isSavingVa}
                    onChange={async (e) => {
                      const nextValue = e.target.value
                      const nextId = nextValue === '' ? null : Number(nextValue)
                      const previousId = quote.assignedVaUserId ?? null
                      const previousName = quote.assignedVA
                      const nextName =
                        nextId == null
                          ? 'Unassigned'
                          : availableVaUsers.find((u) => u.id === nextId)?.name || 'Unassigned'

                      setQuote((prev) =>
                        prev
                          ? {
                              ...prev,
                              assignedVaUserId: nextId,
                              assignedVA: nextName,
                            }
                          : prev
                      )
                      setIsSavingVa(true)
                      try {
                        const response = await fetch(`/api/admin/quotes/${quoteId}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'assign_va',
                            assigned_va_user_id: nextId,
                          }),
                        })
                        const result = await response.json().catch(() => ({}))
                        if (!response.ok || !result.success) {
                          throw new Error(result.error || 'Failed to save VA')
                        }
                        if (result.quote) {
                          const refreshed = transformApiQuoteToInterface(result.quote)
                          setQuote((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  assignedVA: refreshed.assignedVA,
                                  assignedVaUserId: refreshed.assignedVaUserId,
                                }
                              : refreshed
                          )
                        }
                      } catch (err) {
                        console.error('VA assign failed:', err)
                        setQuote((prev) =>
                          prev
                            ? {
                                ...prev,
                                assignedVaUserId: previousId,
                                assignedVA: previousName,
                              }
                            : prev
                        )
                        alert(err instanceof Error ? err.message : 'Failed to save VA')
                      } finally {
                        setIsSavingVa(false)
                      }
                    }}
                    className="h-7 max-w-[180px] rounded border border-gray-300 bg-white px-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    <option value="">Unassigned</option>
                    {availableVaUsers.map((va) => (
                      <option key={va.id} value={va.id}>
                        {va.name}
                      </option>
                    ))}
                  </select>
                  {isSavingVa && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />}
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Created:{' '}
                    {quote.requestDate
                      ? new Date(quote.requestDate).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        })
                      : '-'}
                  </span>
                </div>
                {quote.responseDate && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>
                      Updated:{' '}
                      {quote.responseDate
                        ? new Date(quote.responseDate).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })
                        : '-'}
                    </span>
                  </div>
                )}
              </div>

              {/* Vehicle and Route Information from API */}
              <p className="text-lg text-gray-700">
                {quote.vehicles && quote.vehicles.length > 0 ? (
                  quote.vehicles.length === 1
                    ? `${quote.vehicles[0].year} ${quote.vehicles[0].make} ${quote.vehicles[0].model}${quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}`.trim()
                    : `${quote.vehicles[0].year} ${quote.vehicles[0].make} ${quote.vehicles[0].model}${quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}`.trim() + ` +${quote.vehicles.length - 1} more`
                ) : 'No vehicles specified'}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {quote?.route?.from} → {quote?.route?.to}
                  {/* {quote?.route?.distance !== 'Unknown' && (
                    <span className="text-gray-500 ml-2">({quote?.route?.distance})</span>
                  )} */}
                </span>
              </p>

              {/* Special Requirements from API */}
              {quote.specialRequirements && quote.specialRequirements.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {quote.specialRequirements.map((req, index) => (
                    <Badge key={index} variant="outline" className="text-xs bg-blue-50 border-blue-200 text-blue-700">
                      {req}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <TooltipProvider delayDuration={200}>
                <div className="flex items-center gap-1 sm:mr-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md">
                        <button
                          type="button"
                          disabled={!quoteNeighbors.prev}
                          onClick={() =>
                            quoteNeighbors.prev &&
                            router.push(`/admin/quotes/${quoteNeighbors.prev}`)
                          }
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors ${
                            quoteNeighbors.prev
                              ? "text-gray-800 hover:bg-gray-100 hover:text-gray-900"
                              : "cursor-not-allowed text-gray-300 hover:bg-transparent"
                          } ${!quoteNeighbors.prev ? "pointer-events-none" : ""}`}
                          aria-label="Previous Quote"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p>Previous Quote</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-md">
                        <button
                          type="button"
                          disabled={!quoteNeighbors.next}
                          onClick={() =>
                            quoteNeighbors.next &&
                            router.push(`/admin/quotes/${quoteNeighbors.next}`)
                          }
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors ${
                            quoteNeighbors.next
                              ? "text-gray-800 hover:bg-gray-100 hover:text-gray-900"
                              : "cursor-not-allowed text-gray-300 hover:bg-transparent"
                          } ${!quoteNeighbors.next ? "pointer-events-none" : ""}`}
                          aria-label="Next Quote"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p>Next Quote</p>
                    </TooltipContent>
                  </Tooltip>
                  <Separator orientation="vertical" className="h-8 hidden sm:block" />
                </div>
              </TooltipProvider>
              <Button
                onClick={() => retryQuoteFetch()}
                variant="outline"
                size="sm"
                className="bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                title="Refresh data from API"
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh
              </Button>
              {/* Regenerate Quote Button - Only show for expired quotes */}
              {isClient && quote?.pricing?.validUntil && (() => {
                const expirationStatus = getQuoteExpirationStatus(quote.pricing.validUntil, quote.status)
                return expirationStatus?.isExpired ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/admin/quote-request/regenerate/${quoteId}`)}
                    className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                    title="Create a new quote based on this expired quote"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Regenerate Quote
                  </Button>
                ) : null
              })()}
              <Button
                onClick={handleCopyDetails}
                variant="outline"
                size="sm"
                className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Details
              </Button>
              <Link
                href="/admin/quotes"
                className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="rate-sourcing">Rate Sourcing</TabsTrigger>
            {/* <TabsTrigger value="communication">Communication</TabsTrigger> */}
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Enhanced Progress Timeline */}
                <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">
                      Quote Progress
                    </CardTitle>
                  </CardHeader>

                  <CardContent>
                    <div
                      className="space-y-6"
                      role="list"
                      aria-label="Quote progress timeline"
                    >
                      {quote && getProgressSteps(quote.status).map((step, index, array) => {
                        const isLast = index === array.length - 1;
                        const nextStep = array[index + 1];

                        return (
                          <div key={step.id} className="flex items-start group" role="listitem">
                            {/* Step Icon and Connector */}
                            <div className="flex flex-col items-center mr-5">
                              <button
                                className={getStepStyles(step)}
                                aria-label={`${step.label} - ${step.completed ? 'completed' : step.current ? 'current' : 'pending'}`}
                                tabIndex={0}
                              >
                                {step.cancelled ? (
                                  <X className="h-5 w-5" />
                                ) : step.warning ? (
                                  <AlertCircle className="h-5 w-5" />
                                ) : step.completed ? (
                                  <CheckCircle className="h-5 w-5" />
                                ) : (
                                  <Clock className="h-5 w-5" />
                                )}
                              </button>

                              {!isLast && nextStep && (
                                <div
                                  className={getConnectorStyles(step, nextStep)}
                                  aria-hidden="true"
                                />
                              )}
                            </div>

                            {/* Step Content */}
                            <div className="flex-1 min-w-0 pb-2">
                              <div className="bg-white group-hover:border-gray-200 transition-all duration-200">
                                {/* Step Header */}
                                <div className="flex align-start justify-between flex-col mb-3">
                                  <div className="flex items-center">
                                    <h3 className={`text-base ${getStepTextStyles(step)}`}>
                                      {step.label}
                                    </h3>
                                    {step.warning && (
                                      <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-orange-100 text-orange-800 font-medium">
                                        <Info className="h-3 w-3 mr-1" />
                                        Skipped
                                      </span>
                                    )}
                                  </div>
                                  {step.date && (
                                    <time
                                      className="text-sm text-gray-500 font-medium"
                                      dateTime={step.date}
                                    >
                                      {new Date(step.date).toLocaleString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        hour: 'numeric',
                                        minute: '2-digit',
                                        hour12: true
                                      })}
                                    </time>
                                  )}
                                </div>

                                {/* Warning Alert */}
                                {step.warning && quote && (
                                  <div className="mb-4 p-3 bg-orange-50 border-l-4 border-orange-400 rounded-r-md">
                                    <div className="flex items-start">
                                      <AlertCircle className="h-4 w-4 text-orange-600 mr-2 mt-0.5 flex-shrink-0" />
                                      <p className="text-sm text-orange-800">
                                        {getWarningMessage(quote, carrierCost)}
                                      </p>
                                    </div>
                                  </div>
                                )}

                                {/* Sourcing Metrics */}
                                {step.id === "sourcing_rates" && (
                                  <div className="mt-1">
                                    {isLoadingMetrics ? (
                                      <p className="text-sm text-gray-500 animate-pulse">
                                        Loading sourcing metrics...
                                      </p>
                                    ) : step.metrics && formatMetricsText(step.metrics) ? (
                                      <p className="text-sm text-blue-600">
                                        {formatMetricsText(step.metrics)}
                                      </p>
                                    ) : step.completed && !step.metrics ? (
                                      <p className="text-sm text-gray-500">
                                        No carrier requests sent yet
                                      </p>
                                    ) : null}
                                  </div>
                                )}



                                {/* Progress Bar for Active Steps */}
                                {step.current && !step.completed && (
                                  <div className="mt-4">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-xs font-medium text-blue-600">In Progress</span>
                                      <span className="text-xs text-gray-500">Estimated completion varies</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                      <div
                                        className="bg-blue-600 h-2 rounded-full animate-pulse transition-all duration-1000"
                                        style={{ width: '65%' }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {getNextStepActions(quote.status) && (
                      <div className="space-y-4 mt-4">

                        <div className={`flex flex-wrap gap-2 mt-6 pt-4 border-t ${quote.status === "quote_cancelled" ? "hidden" : ""}`}>
                            {getNextStepActions(quote.status).map((nextAction, index) => {
                              const isLoading = nextAction.action === "send_to_customer" && isSendingQuote;
                              const isCancelling = nextAction.action === "cancel_quote" && isCancellingQuote;
                              const StepIcon = nextAction.icon
                              return (
                              <Button
                                key={index}
                                onClick={() => handleNextStepAction(nextAction.action)}
                                size="default"
                                // variant={nextAction.variant === "primary" ? "default" : "outline"}
                                variant={nextAction.variant}
                                disabled={isLoading || isCancelling}
                                className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 text-primary-foreground h-9 rounded-md px-3 ${nextAction.variant === "primary"
                                  ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-blue-200"
                                  : nextAction.variant === "accept"
                                    ? "bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-md hover:shadow-green-200"
                                    : nextAction.variant === "decline"
                                      ? "bg-red-600 hover:bg-red-700 text-white border-red-600 shadow-md hover:shadow-red-200"
                                        : nextAction.variant === "cancel"
                                          ? "text-red-600"
                                      : "bg-white hover:bg-gray-50 text-gray-700 border-gray-300 hover:border-blue-400 shadow-sm hover:shadow-md"
                                  }`}
                              >
                                {isLoading ? (
                                  <>
                                    <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 animate-spin" />
                                    <span className="text-xs sm:text-sm leading-tight break-words">Sending...</span>
                                  </>
                                ) : isCancelling ? (
                                  <>
                                    <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 animate-spin" />
                                    <span className="text-xs sm:text-sm leading-tight break-words">Cancelling...</span>
                                  </>
                                ) : (
                                  <>
                                    {StepIcon ? (
                                      <StepIcon className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 group-hover:scale-110 transition-transform duration-200" />
                                    ) : null}
                                    <span className="text-xs sm:text-sm leading-tight break-words">{nextAction.label}</span>
                                  </>
                                )}
                              </Button>
                            );
                          })}
                        </div>


                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enhanced Action Buttons Section */}


                {/* Vehicle Information */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <Package className="h-5 w-5 mr-2" />
                        Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                      </CardTitle>
                      {!isQuoteReadonly(quote.status) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing("vehicle")}
                          className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                        >
                          <Edit className="h-4 w-4 text-gray-400" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {quote.vehicles.length === 1 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Vehicle</p>
                          {editingSection === "vehicle" ? (
                            <div className="flex gap-2">
                              <Input
                                value={editValues.year || ""}
                                onChange={(e) => setEditValues({ ...editValues, year: e.target.value })}
                                onKeyDown={handleKeyDown}
                                placeholder="Year"
                                className="w-20"
                                autoFocus
                              />
                              <Input
                                value={editValues.make || ""}
                                onChange={(e) => setEditValues({ ...editValues, make: e.target.value })}
                                onKeyDown={handleKeyDown}
                                placeholder="Make"
                                className="flex-1"
                              />
                              <Input
                                value={editValues.model || ""}
                                onChange={(e) => setEditValues({ ...editValues, model: e.target.value })}
                                onKeyDown={handleKeyDown}
                                placeholder="Model"
                                className="flex-1"
                              />
                            </div>
                          ) : (
                            <p className="text-lg">
                              {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">VIN</p>
                          {editingSection === "vehicle" ? (
                            <Input
                              value={editValues.vin || ""}
                              onChange={(e) => setEditValues({ ...editValues, vin: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="VIN"
                              className="font-mono"
                            />
                          ) : (
                            <p className="text-sm text-gray-900 font-mono">{quote.vehicles[0]?.vin}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                          {editingSection === "vehicle" ? (
                            <Input
                              value={editValues.type || ""}
                              onChange={(e) => setEditValues({ ...editValues, type: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="e.g. SUV, Truck, Sedan"
                            />
                          ) : (
                            <p className="text-sm text-gray-900">{quote.vehicles[0]?.type || "—"}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Condition</p>
                          {editingSection === "vehicle" ? (
                            <Select
                              value={editValues.condition || ""}
                              onValueChange={(value) => setEditValues({ ...editValues, condition: value })}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select condition" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="running">Running</SelectItem>
                                <SelectItem value="non-running">Non-Running</SelectItem>
                                <SelectItem value="inoperable">Inoperable</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.condition}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Transport Type</p>
                          {editingSection === "vehicle" ? (
                            <Select
                              value={editValues.transportType || ""}
                              onValueChange={(value) => setEditValues({ ...editValues, transportType: value })}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select transport type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open Transport</SelectItem>
                                <SelectItem value="enclosed">Enclosed Transport</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.transportType}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {editingSection === "vehicle" && (
                          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm font-medium text-blue-900 mb-2">Select vehicle to edit:</p>
                            <div className="flex gap-2 flex-wrap">
                              {quote.vehicles.map((vehicle, index) => (
                                <label key={vehicle.id} className="flex items-center cursor-pointer">
                                  <input
                                    type="radio"
                                    name="editingVehicle"
                                    value={index}
                                    checked={editingVehicleIndex === index}
                                    onChange={() => {
                                      setEditingVehicleIndex(index)
                                      // Load the selected vehicle's data into editValues
                                      const selectedVehicle = quote.vehicles[index]
                                      setEditValues({
                                        ...editValues,
                                        year: selectedVehicle.year || "",
                                        make: selectedVehicle.make || "",
                                        model: selectedVehicle.model || "",
                                        type: selectedVehicle.type || "",
                                        vin: selectedVehicle.vin || "",
                                        condition: selectedVehicle.condition || "",
                                        transportType: selectedVehicle.transportType || "",
                                      })
                                    }}
                                    className="mr-2"
                                  />
                                  <span className="text-sm text-blue-800">
                                    Vehicle #{index + 1}: {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                  </span>
                                </label>
                              ))}
                              <label className="flex items-center cursor-pointer">
                                <input
                                  type="radio"
                                  name="editingVehicle"
                                  value={-1}
                                  checked={editingVehicleIndex === -1}
                                  onChange={() => {
                                    setEditingVehicleIndex(-1)
                                    // Clear form for new vehicle
                                    setEditValues({
                                      ...editValues,
                                      year: "",
                                      make: "",
                                      model: "",
                                      type: "",
                                      vin: "",
                                      condition: "",
                                      transportType: "",
                                    })
                                  }}
                                  className="mr-2"
                                />
                                <span className="text-sm text-green-800 font-medium">
                                  + Add New Vehicle
                                </span>
                              </label>
                            </div>
                          </div>
                        )}
                        {quote.vehicles.map((vehicle, index) => (
                          <div key={vehicle.id} className={`border rounded-lg p-4 ${editingSection === "vehicle" && editingVehicleIndex === index
                            ? "bg-blue-50 border-blue-300"
                            : "bg-gray-50"
                            }`}>
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-medium text-gray-900">
                                Vehicle #{index + 1}: {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                {vehicle.transportType}
                              </Badge>
                            </div>
                            {editingSection === "vehicle" && editingVehicleIndex === index ? (
                              // Inline editing UI for selected vehicle
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Vehicle</p>
                                  <div className="flex gap-2">
                                    <Input
                                      value={editValues.year || ""}
                                      onChange={(e) => setEditValues({ ...editValues, year: e.target.value })}
                                      placeholder="Year"
                                      className="w-20"
                                    />
                                    <Input
                                      value={editValues.make || ""}
                                      onChange={(e) => setEditValues({ ...editValues, make: e.target.value })}
                                      placeholder="Make"
                                      className="flex-1"
                                    />
                                    <Input
                                      value={editValues.model || ""}
                                      onChange={(e) => setEditValues({ ...editValues, model: e.target.value })}
                                      placeholder="Model"
                                      className="flex-1"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">VIN</p>
                                  <Input
                                    value={editValues.vin || ""}
                                    onChange={(e) => setEditValues({ ...editValues, vin: e.target.value })}
                                    placeholder="VIN"
                                    className="font-mono"
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                                  <Input
                                    value={editValues.type || ""}
                                    onChange={(e) => setEditValues({ ...editValues, type: e.target.value })}
                                    placeholder="e.g. SUV, Truck, Sedan"
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Condition</p>
                                  <Select
                                    value={editValues.condition || ""}
                                    onValueChange={(value) => setEditValues({ ...editValues, condition: value })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select condition" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="running">Running</SelectItem>
                                      <SelectItem value="non-running">Non-Running</SelectItem>
                                      <SelectItem value="inoperable">Inoperable</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Transport Type</p>
                                  <Select
                                    value={editValues.transportType || ""}
                                    onValueChange={(value) => setEditValues({ ...editValues, transportType: value })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select transport type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="open">Open Transport</SelectItem>
                                      <SelectItem value="enclosed">Enclosed Transport</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            ) : (
                              // Static display for non-selected vehicles
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                <div>
                                  <p className="font-medium text-gray-500">VIN</p>
                                  <p className="text-gray-900 font-mono">{vehicle.vin}</p>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-500">Vehicle Type</p>
                                  <p className="text-gray-900">{vehicle.type || "—"}</p>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-500">Condition</p>
                                  <p className="text-gray-900 capitalize">{vehicle.condition}</p>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-500">Transport Type</p>
                                  <p className="text-gray-900 capitalize">{vehicle.transportType}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        {editingSection === "vehicle" && editingVehicleIndex === -1 && (
                          <div className="border rounded-lg p-4 bg-green-50 border-green-300">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-medium text-gray-900">
                                New Vehicle #{quote.vehicles.length + 1}
                              </h4>
                              <Badge variant="outline" className="text-xs bg-green-100 text-green-800">
                                Adding New
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <p className="text-sm font-medium text-gray-500">Vehicle</p>
                                <div className="flex gap-2">
                                  <Input
                                    value={editValues.year || ""}
                                    onChange={(e) => setEditValues({ ...editValues, year: e.target.value })}
                                    placeholder="Year"
                                    className="w-20"
                                  />
                                  <Input
                                    value={editValues.make || ""}
                                    onChange={(e) => setEditValues({ ...editValues, make: e.target.value })}
                                    placeholder="Make"
                                    className="flex-1"
                                  />
                                  <Input
                                    value={editValues.model || ""}
                                    onChange={(e) => setEditValues({ ...editValues, model: e.target.value })}
                                    placeholder="Model"
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-500">VIN</p>
                                <Input
                                  value={editValues.vin || ""}
                                  onChange={(e) => setEditValues({ ...editValues, vin: e.target.value })}
                                  placeholder="VIN (optional)"
                                  className="font-mono"
                                />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                                <Input
                                  value={editValues.type || ""}
                                  onChange={(e) => setEditValues({ ...editValues, type: e.target.value })}
                                  placeholder="e.g. SUV, Truck, Sedan"
                                />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-500">Condition</p>
                                <Select
                                  value={editValues.condition || ""}
                                  onValueChange={(value) => setEditValues({ ...editValues, condition: value })}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select condition" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="running">Running</SelectItem>
                                    <SelectItem value="non-running">Non-Running</SelectItem>
                                    <SelectItem value="inoperable">Inoperable</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-500">Transport Type</p>
                                <Select
                                  value={editValues.transportType || ""}
                                  onValueChange={(value) => setEditValues({ ...editValues, transportType: value })}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select transport type" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="open">Open Transport</SelectItem>
                                    <SelectItem value="enclosed">Enclosed Transport</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {editingSection === "vehicle" && (
                      <div className="flex gap-2 mt-4 pt-4 border-t">
                        <Button onClick={saveEditing} size="sm" className="bg-blue-600 hover:bg-blue-700">
                          Save
                        </Button>
                        <Button onClick={cancelEditing} size="sm" variant="outline">
                          Cancel
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Route Information */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <MapPin className="h-4 w-4 mr-2 text-lg" />
                        Route Information
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        {/* <Badge variant="outline" className="text-xs">
                          {quote?.route?.distance}
                        </Badge> */}
                        {!isQuoteReadonly(quote.status) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditing("route")}
                            className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                          >
                            <Edit className="h-4 w-4 text-gray-400" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowMap(!showMap)}
                          className="bg-transparent hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Map className="h-4 w-4 mr-2" />
                          {showMap ? "Hide Map" : "Show Map"}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {showMap && (
                      <div className="mb-6">
                        <GoogleMapsRoute
                          pickupAddress={`${quote?.route?.pickup.address || ''}, ${quote?.route?.pickup.city || ''}, ${quote?.route?.pickup.state || ''} ${quote?.route?.pickup.zip || ''}`}
                          deliveryAddress={`${quote?.route?.delivery.address || ''}, ${quote?.route?.delivery.city || ''}, ${quote?.route?.delivery.state || ''} ${quote?.route?.delivery.zip || ''}`}
                          height="400px"
                        />
                      </div>
                    )}

                    <div className="border-l-4 border-green-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                      {editingSection === "route" ? (
                        <div className="space-y-2">
                          <GoogleMapsAutocomplete
                            id="pickup-address"
                            label=""
                            placeholder="Pickup address"
                            value={editValues.pickupAddress || ""}
                            onChange={(value, placeDetails) => {
                              const cityFromPlace = extractCityFromPlace(placeDetails)
                              const provinceFromPlace = extractProvinceFromPlace(placeDetails)
                              setEditValues({
                                ...editValues,
                                pickupAddress: value,
                                ...(cityFromPlace ? { pickupCity: cityFromPlace } : {}),
                                ...(provinceFromPlace ? { pickupState: provinceFromPlace } : {}),
                              })
                            }}
                            className="w-full"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <Input
                              value={editValues.pickupCity || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupCity: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="City"
                              className="col-span-2"
                            />
                            <Input
                              value={editValues.pickupState || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupState: e.target.value.toUpperCase() })}
                              onKeyDown={handleKeyDown}
                              placeholder="Prov"
                              maxLength={2}
                            />
                          </div>
                          <Input
                            value={editValues.pickupPhone || ""}
                            onChange={(e) => setEditValues({ ...editValues, pickupPhone: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Phone"
                          />
                          <Input
                            value={editValues.pickupContact || ""}
                            onChange={(e) => setEditValues({ ...editValues, pickupContact: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Contact person"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-gray-600 mb-2">
                            {[
                              quote?.route?.pickup?.address,
                              quote?.route?.pickup?.city,
                              quote?.route?.pickup?.state,
                              quote?.route?.pickup?.zip
                            ].filter(Boolean).join(', ')}
                          </p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {quote?.route?.pickup?.contact} - {quote?.route?.pickup?.phone}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <FileText className="h-4 w-4 mr-2" />
                              {isQuoteReadonly(quote?.status || '') ? (
                                <span className="text-gray-700">
                                  {quote?.route?.pickup?.notes || 'No pickup notes'}
                                </span>
                              ) : (
                                <EditableField
                                  value={quote?.route?.pickup?.notes}
                                  onSave={handleSavePickupInstructions}
                                  placeholder="Add pickup notes..."
                                  displayPrefix=""
                                  multiline={true}
                                />
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="border-l-4 border-blue-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                      {editingSection === "route" ? (
                        <div className="space-y-2">
                          <GoogleMapsAutocomplete
                            id="delivery-address"
                            label=""
                            placeholder="Delivery address"
                            value={editValues.deliveryAddress || ""}
                            onChange={(value, placeDetails) => {
                              const cityFromPlace = extractCityFromPlace(placeDetails)
                              const provinceFromPlace = extractProvinceFromPlace(placeDetails)
                              setEditValues({
                                ...editValues,
                                deliveryAddress: value,
                                ...(cityFromPlace ? { deliveryCity: cityFromPlace } : {}),
                                ...(provinceFromPlace ? { deliveryState: provinceFromPlace } : {}),
                              })
                            }}
                            className="w-full"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <Input
                              value={editValues.deliveryCity || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryCity: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="City"
                              className="col-span-2"
                            />
                            <Input
                              value={editValues.deliveryState || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryState: e.target.value.toUpperCase() })}
                              onKeyDown={handleKeyDown}
                              placeholder="Prov"
                              maxLength={2}
                            />
                          </div>
                          <Input
                            value={editValues.deliveryPhone || ""}
                            onChange={(e) => setEditValues({ ...editValues, deliveryPhone: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Phone"
                          />
                          <Input
                            value={editValues.deliveryContact || ""}
                            onChange={(e) => setEditValues({ ...editValues, deliveryContact: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Contact person"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-gray-600 mb-2">
                            {[
                              quote?.route?.delivery?.address,
                              quote?.route?.delivery?.city,
                              quote?.route?.delivery?.state,
                              quote?.route?.delivery?.zip
                            ].filter(Boolean).join(', ')}
                          </p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {quote?.route?.delivery.contact} - {quote?.route?.delivery.phone}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <FileText className="h-4 w-4 mr-2" />
                              {isQuoteReadonly(quote?.status || '') ? (
                                <span className="text-gray-700">
                                  {quote?.route?.delivery?.notes || 'No delivery notes'}
                                </span>
                              ) : (
                                <EditableField
                                  value={quote?.route?.delivery?.notes}
                                  onSave={handleSaveDeliveryInstructions}
                                  placeholder="Add delivery notes..."
                                  displayPrefix=""
                                  multiline={true}
                                />
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {editingSection === "route" && (
                      <div className="flex gap-2 mt-4 pt-4 border-t">
                        <Button onClick={saveEditing} size="sm" className="bg-blue-600 hover:bg-blue-700">
                          Save
                        </Button>
                        <Button onClick={cancelEditing} size="sm" variant="outline">
                          Cancel
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Special Instructions */}
                {quote.specialInstructions && quote.specialInstructions !== 'No special instructions' && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center text-lg">
                        <FileText className="h-4 w-4 mr-2 text-lg" />
                        Special Instructions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-900">{quote.specialInstructions}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quote Documents */}
                <QuoteDocuments
                  quoteId={quoteId.toString()}
                  showUploadButton={true}
                  onUpload={() => {
                    // Refresh quote data if needed
                    fetchQuote()
                  }}
                />

                

            <ActivityTimelineCard
              formIdPrefix="quote-activity"
              items={activityTimelineItems}
              onAddNote={handleAddNote}
              isSubmitting={isAddingActivityNote}
              resendRelatedEntityType="quote"
              resendRelatedEntityId={String(quote?.id ?? quoteId)}
              emptyMessage={
                <>
                  No activity yet. Use <span className="font-semibold text-[#001F3F]">Add note</span> above or
                  perform quote actions to build this timeline.
                </>
              }
            />



                {/* Special Requirements - HIDDEN per business requirements */}
                {/* {quote.specialRequirements && quote.specialRequirements.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Special Requirements</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {quote.specialRequirements.map((requirement, index) => (
                          <Badge key={index} variant="outline" className="text-sm bg-gray-50 text-gray-700 border-gray-300">
                            {requirement}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )} */}
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Quote Information */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <DollarSign className="h-4 w-4 mr-2 text-lg" />
                        Quote Information
                      </CardTitle>
                      {!isQuoteReadonly(quote.status) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing("pricing")}
                          className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                        >
                          <Edit className="h-4 w-4 text-gray-400" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Customer Price</p>
                        {editingSection === "pricing" ? (
                          <>
                            <div>
                              <Input
                                type="number"
                                value={editValues.customerPrice || ""}
                                onChange={(e) => {
                                  setEditValues({ ...editValues, customerPrice: Number.parseFloat(e.target.value) || 0 })
                                  // Clear error when user starts typing
                                  if (validationErrors.customerPrice) {
                                    setValidationErrors({ ...validationErrors, customerPrice: undefined })
                                  }
                                }}
                                onKeyDown={handleKeyDown}
                                placeholder="Enter customer price"
                                autoFocus
                                className={validationErrors.customerPrice ? "border-red-500" : ""}
                              />
                              {validationErrors.customerPrice && (
                                <p className="text-red-500 text-sm mt-1">{validationErrors.customerPrice}</p>
                              )}
                            </div>
                          </>
                        ) : (
                          <p className="text-2xl font-bold text-gray-900">
                            {(quote.vehicles.length > 1 ? (
                              quote.pricing?.totalPrice ? (
                                <>
                                  {quote.vehicles.length > 1 && quote.pricing?.pricePerVehicle && (
                                    <>${quote.pricing.pricePerVehicle.toLocaleString()}</>
                                  )}
                                  <span className="text-sm font-normal text-gray-600 ml-2">
                                    ({quote.pricing?.totalPrice ? `$${quote.pricing.totalPrice.toLocaleString()}` : "--"} total)
                                  </span>

                                </>
                              ) : (
                                <>--</>
                              ))
                              : (
                                <>
                                  {quote.pricing?.totalPrice ? `$${quote.pricing.totalPrice.toLocaleString()}` : "--"}
                                </>
                              )
                            )}

                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-medium text-gray-500">Valid Until</p>
                        {editingSection === "pricing" ? (
                          <div>
                            <Input
                              type="date"
                              value={editValues.validUntil || ""}
                              onChange={(e) => {
                                setEditValues({ ...editValues, validUntil: e.target.value })
                              }}
                              onKeyDown={handleKeyDown}
                            />
                          </div>
                        ) : (
                          <p className="text-sm text-gray-900">{quote.pricing?.validUntil || "No expiry set"}</p>
                        )}
                        {/* Expiration status display */}
                        {/* {!editingSection?.includes("pricing") && isClient && quote.pricing?.validUntil && (() => {
                          const expirationStatus = getQuoteExpirationStatus(quote.pricing.validUntil, quote.status)
                          if (expirationStatus.timeLeft !== 'No expiry set' && expirationStatus.timeLeft !== 'Quote finalized') {
                            return (
                              <div className="bg-gray-50 rounded p-2 mt-2">
                                <div className={`flex items-center text-xs ${expirationStatus.isExpired ? 'text-red-600' : expirationStatus.isUrgent ? 'text-orange-600' : 'text-gray-600'}`}>
                                  <Clock className="h-3 w-3 mr-1" />
                                  <span className="font-medium">
                                    {expirationStatus.isExpired ? 'Expired' : expirationStatus.timeLeft}
                                  </span>
                                  {expirationStatus.isExpired && <AlertTriangle className="h-3 w-3 ml-1" />}
                                </div>
                              </div>
                            )
                          }
                          return null
                        })()} */}

                      </div>

                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div className="col-span-2">
                          <p className="font-medium text-gray-500">Carrier Cost</p>
                          <p className="text-gray-900 font-semibold">
                            {quote.vehicles.length > 1 ? (
                              <>

                                {carrierCostHook.displayValues.carrierCost && Number(carrierCostHook.displayValues.carrierCost.replace('$', '')) ? (
                                  <>
                                    ${((Number(carrierCostHook.displayValues.carrierCost.replace('$', ''))) / quote.vehicles.length).toLocaleString()}
                                    {quote.vehicles.length > 1 && carrierCostHook.displayValues.carrierCost && (
                                      <span className="text-xs text-gray-600 block">
                                        ({carrierCostHook.displayValues.carrierCost.toLocaleString()} total)
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    --
                                  </>
                                )}
                              </>
                            ) : (
                              <>
                                {carrierCostHook.displayValues.carrierCost} 
                              </>
                            )}
                          </p>
                        </div>
                        <div className="col-span-1">
                          <p className="font-medium text-gray-500">Margin</p>
                          <p className="text-green-600 font-semibold">
                            {carrierCostHook.displayValues.margin}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-sm mt-4">
                        <div className="col-span-2">
                          <p className="font-medium text-gray-500">Transit Days</p>
                          <p className="text-gray-900 font-semibold">
                            {getSelectedCarrierTransitDays()}
                          </p>

                        </div>
                        <div className="col-span-1">
                          <p className="font-medium text-gray-500">Profit</p>
                          <p className="text-green-600 font-semibold">
                            {carrierCostHook.displayValues.profit}
                          </p>
                        </div>
                      </div>

                      {editingSection === "pricing" && (
                        <div className="flex gap-2 mt-4 pt-4 border-t">
                          <Button
                            onClick={saveEditing}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={isSavingQuote}
                          >
                            {isSavingQuote ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              'Save'
                            )}
                          </Button>
                          <Button onClick={cancelEditing} size="sm" variant="outline" disabled={isSavingQuote}>
                            Cancel
                          </Button>
                        </div>
                      )}

                      {/* Status-specific content */}
                      {false && quote.status === "new_request" && (
                        <div className="pt-4 border-t">
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-medium text-blue-900">Ready to Begin</span>
                            </div>
                            <p className="text-sm text-blue-700">
                              Set customer price and valid until date to send quote to customer.
                            </p>
                          </div>

                        </div>
                      )}

                      {false && quote.status === "sourcing_rates" && (
                        <div className="pt-4 border-t">
                          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="h-4 w-4 text-orange-600" />
                              <span className="text-sm font-medium text-orange-900">Sourcing in Progress</span>
                            </div>
                            <p className="text-sm text-orange-700">
                              Carrier cost will auto-update as quotes are received.
                            </p>
                          </div>

                        </div>
                      )}

                      {false && quote.status === "ready_for_review" && (
                        <div className="pt-4 border-t">
                          {quote.pricing?.totalPrice && (!quote.carrierCost || !quote.selectedCarrierQuoteId) ? (
                            // Manual Quote Warning
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <AlertCircle className="h-4 w-4 text-orange-600" />
                                <span className="text-sm font-medium text-orange-900">
                                  Ready for Review - Manual Quote
                                </span>
                              </div>
                              <p className="text-sm text-orange-700">
                                Rates not sourced. Check carrier costs before sending to customer.
                              </p>
                            </div>
                          ) : (
                            // Normal Ready for Review
                            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <CheckCircle className="h-4 w-4 text-purple-600" />
                                <span className="text-sm font-medium text-purple-900">Ready for Review</span>
                              </div>
                              <p className="text-sm text-purple-700">Quote prepared and ready to send to customer.</p>
                            </div>
                          )}

                        </div>
                      )}

                      {quote.status === "quote_accepted" && (
                        <div className="pt-4 border-t">
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span className="text-sm font-medium text-green-900">Quote Accepted</span>
                            </div>
                            <p className="text-sm text-green-700">
                              Customer accepted the quote on {quote.acceptedDate}
                            </p>
                            {quote.vehicles.length > 1 && (
                              <p className="text-sm text-green-600 mt-1">
                                {quote.vehicles.length} separate orders have been created (one per vehicle)
                              </p>
                            )}
                          </div>
                          <Link
                            href={`/admin/orders?quote=${quote.id}`}
                            className="inline-flex items-center justify-center w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                          >
                            <Truck className="h-4 w-4 mr-2" />
                            {quote.vehicles.length > 1 ? "View Orders" : `View Order`}
                          </Link>
                        </div>
                      )}

                      {quote.status === "quote_rejected" && (
                        <div className="pt-4 border-t">
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <AlertCircle className="h-4 w-4 text-red-600" />
                              <span className="text-sm font-medium text-red-900">Quote Declined</span>
                            </div>
                            <p className="text-sm text-red-700">Customer declined the quote on {quote.rejectedDate}</p>
                            {quote.rejectionReason && (
                              <p className="text-sm text-red-600 mt-1">Reason: {quote.rejectionReason}</p>
                            )}
                          </div>
                          <Button variant="outline" className="w-full bg-transparent">
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Quote
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Customer Information */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <User className="h-5 w-5 mr-2" />
                        Customer Information
                      </CardTitle>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleOpenChangeCustomerModal}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Change Customer
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Customer Name</p>
                      <Link
                        href={`/admin/customers/${quote.customer.id}`}
                        className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer block"
                      >
                        {quote.customer.name}
                      </Link>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Primary Contact</p>
                      <p className="text-sm text-gray-900">
                        {getCustomerContactName(quote)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        {quote?.customer?.phone ? (
                          <a href={`tel:${quote.customer.phone}`} className="hover:text-blue-600">
                            {quote.customer.phone}
                          </a>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        {quote?.customer?.email ? (
                          <a href={`mailto:${quote.customer.email}`} className="hover:text-blue-600">
                            {quote.customer.email}
                          </a>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <Link
                        href={`/admin/customers/${quote.customer.id}`}
                        className="inline-flex items-center justify-center w-full px-3 py-2 text-sm border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                      >
                        View Customer Profile
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">New app</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-gray-500">
                      Use this if the quote was not created in the new app automatically.
                    </p>
                    <Button
                      onClick={handleSyncToNewApp}
                      variant="outline"
                      className="w-full"
                      disabled={isSyncingToNewApp}
                    >
                      {isSyncingToNewApp ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Sync to new app
                    </Button>
                  </CardContent>
                </Card>
            </div>
            </div>
          </TabsContent>

          <TabsContent value="rate-sourcing" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    Price Board ({priceBoardHistoricalSignals.length + (() => {
                      const receivedQuotes = carrierQuotesHook.quotes || []
                      const matchedCarrierIds = new Set(
                        priceBoardHistoricalSignals
                          .map((s) => s.carrierId)
                          .filter((id) => id != null)
                          .map((id) => String(id))
                      )
                      return receivedQuotes.filter((q: any) => {
                        const qCarrierId = q?.carrierId ?? q?.carrier?.id ?? null
                        if (qCarrierId != null && matchedCarrierIds.has(String(qCarrierId))) return false
                        return true
                      }).length
                    })()} cards)
                  </CardTitle>
                  {quote && !isQuoteReadonly(quote.status) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setShowManualQuoteModal(true)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add Manual
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {historicalRatesLoading ? (
                  <div className="flex items-center justify-center py-6 text-sm text-gray-600">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Loading historical rates...
                  </div>
                ) : priceBoardHistoricalSignals.length === 0 && (carrierQuotesHook.quotes?.length ?? 0) === 0 ? (
                  <div className="py-6 text-sm text-gray-500">
                    No historical rates or received quotes found for this lane yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {priceBoardHistoricalSignals.map((signal) => {
                      const matchBadgeClass =
                        signal.matchType === "exact"
                          ? "bg-green-100 text-green-800"
                          : signal.matchType === "reverse"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                      const matchLabel =
                        signal.matchType === "exact"
                          ? "Exact Match"
                          : signal.matchType === "reverse"
                            ? "Reverse Route"
                            : "Near Match"
                      const pickupDistanceText =
                        signal.pickupDistanceKm != null ? `Pickup +${signal.pickupDistanceKm.toFixed(1)} km` : null
                      const dropoffDistanceText =
                        signal.dropoffDistanceKm != null ? `Dropoff +${signal.dropoffDistanceKm.toFixed(1)} km` : null
                      const nearDistanceText = [pickupDistanceText, dropoffDistanceText].filter(Boolean).join(" • ")

                      const receivedQuoteForSignal = (carrierQuotesHook.quotes || [])
                        .filter((q: any) => {
                        const qCarrierId = q?.carrierId ?? q?.carrier?.id ?? null
                        const normalizeName = (name: any) =>
                          (name ?? "")
                            .toString()
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, " ")
                            .replace(/\s+/g, " ")
                            .trim()

                        const qCarrierName = normalizeName(q?.carrier?.name ?? q?.carrierName ?? "")
                        const sCarrierName = normalizeName(signal.carrierName ?? "")

                        const tokenMatch = (needle: string, haystack: string) => {
                          if (!needle || !haystack) return false
                          const nTokens = needle.split(" ").filter(Boolean)
                          const h = haystack
                          if (nTokens.length === 0) return false
                          // If the historical name is short, require full include;
                          // otherwise require each token to be found.
                          if (nTokens.length <= 2) return h.includes(needle) || needle.includes(h)
                          return nTokens.every((t) => h.includes(t))
                        }

                        const matchById =
                          signal.carrierId != null &&
                          qCarrierId != null &&
                          String(qCarrierId) === String(signal.carrierId)

                        const matchByName =
                          !!qCarrierName &&
                          !!sCarrierName &&
                          (qCarrierName === sCarrierName ||
                            qCarrierName.includes(sCarrierName) ||
                            sCarrierName.includes(qCarrierName) ||
                            tokenMatch(sCarrierName, qCarrierName) ||
                            tokenMatch(qCarrierName, sCarrierName))

                        // Merge received quotes into the right price cards.
                        // If IDs don't match (or are missing), carrier name is a safe fallback.
                        return matchById || matchByName
                        })
                        .sort((a: any, b: any) => {
                          const aTime = a?.receivedAt ? new Date(a.receivedAt).getTime() : 0
                          const bTime = b?.receivedAt ? new Date(b.receivedAt).getTime() : 0
                          return bTime - aTime
                        })[0]
                      const hasReceivedQuote = !!receivedQuoteForSignal
                      const liveAmount =
                        receivedQuoteForSignal?.carrierAmount != null
                          ? Number(receivedQuoteForSignal.carrierAmount)
                          : null
                      const matchLabelEffective = hasReceivedQuote ? "Live Quote" : matchLabel
                      const matchBadgeClassEffective = hasReceivedQuote
                        ? "bg-blue-100 text-blue-800"
                        : matchBadgeClass
                      const availabilitySent =
                        signal.carrierId != null && carrierRequestStatuses[String(signal.carrierId)]?.isAvailabilityRequest
                      const isSelected = hasReceivedQuote && selectedReceivedQuote === receivedQuoteForSignal.id
                      const historicalRate =
                        signal.basePrice != null && signal.fuelSurcharge != null
                          ? Math.round(Number(signal.basePrice) * (1 + Number(signal.fuelSurcharge) / 100) * 100) / 100
                          : Number(signal.totalRate || 0)
                      const displayRate =
                        hasReceivedQuote && liveAmount != null && Number.isFinite(liveAmount)
                          ? liveAmount
                          : historicalRate
                      const receivedUpdatedAtText =
                        hasReceivedQuote
                          ? receivedQuoteForSignal?.receivedAt
                            ? format(new Date(receivedQuoteForSignal.receivedAt), "MMM d, yyyy")
                            : "Received"
                          : signal.updatedAt
                            ? format(new Date(signal.updatedAt), "MMM d, yyyy")
                            : "Unknown"

                      return (
                        <div
                          key={signal.id}
                          className={`rounded-lg p-4 ${
                            isSelected ? "border-2 border-gray-300 bg-gray-50" : "border border-gray-200 bg-white"
                          }`}
                        >
                          <p className="text-base font-semibold text-gray-900">{signal.carrierName}</p>
                          <p className="text-3xl font-bold text-gray-900 mt-2">${displayRate.toLocaleString()}</p>
                          <p className="mt-1 text-sm text-gray-600">
                            Base ${signal.basePrice?.toLocaleString() ?? "N/A"} • Fuel{" "}
                            {signal.fuelSurcharge != null ? `${signal.fuelSurcharge}%` : "N/A"}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">Vehicle: {signal.vehicleType}</p>
                          <p className="mt-1 text-sm text-gray-700">{signal.from} → {signal.to}</p>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <Badge className={matchBadgeClassEffective}>{matchLabelEffective}</Badge>
                            <span className="text-xs text-gray-500">
                              {receivedUpdatedAtText}
                            </span>
                          </div>
                          {signal.matchType === "near" && nearDistanceText && (
                            <p className="mt-2 text-xs text-blue-700">{nearDistanceText}</p>
                          )}
                          {signal.matchType === "near" && !nearDistanceText && (
                            <p className="mt-2 text-xs text-blue-700">Within 30-40 km nearby band</p>
                          )}
                          <div className="mt-3">
                            {hasReceivedQuote ? (
                              <div className="grid grid-cols-3 gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs bg-transparent border-gray-300"
                                  disabled={quote ? isQuoteReadonly(quote.status) : false}
                                  onClick={() => handleEditReceivedQuote(receivedQuoteForSignal)}
                                >
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit
                                </Button>
                                <Button
                                  variant={isSelected ? "outline" : "default"}
                                  size="sm"
                                  className="h-8 text-xs w-full"
                                  disabled={
                                    processingReceivedQuoteId === receivedQuoteForSignal.id ||
                                    (quote && isQuoteReadonly(quote.status))
                                  }
                                  onClick={() => handleSelectReceivedQuote(receivedQuoteForSignal.id)}
                                >
                                  {processingReceivedQuoteId === receivedQuoteForSignal.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Updating...
                                    </>
                                  ) : isSelected ? (
                                    <>
                                      <X className="w-4 h-4 mr-2" />
                                      Cancel
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-4 h-4 mr-2" />
                                      Select
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs px-2 border-red-200 text-red-600 hover:bg-red-50"
                                  aria-label="Delete quote"
                                  disabled={
                                    deletingReceivedQuoteId === receivedQuoteForSignal.id ||
                                    processingReceivedQuoteId === receivedQuoteForSignal.id ||
                                    (quote && isQuoteReadonly(quote.status))
                                  }
                                  onClick={() => handleDeleteReceivedQuote(receivedQuoteForSignal)}
                                >
                                  {deletingReceivedQuoteId === receivedQuoteForSignal.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Deleting...
                                    </>
                                  ) : (
                                    <>
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Delete
                                    </>
                                  )}
                                </Button>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs bg-transparent border-gray-300"
                                  disabled={quote ? isQuoteReadonly(quote.status) : false}
                                  onClick={() => handleOpenHistoricalRateEdit(signal)}
                                >
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs bg-transparent"
                                  disabled={availabilitySent}
                                  onClick={async () => {
                                    setAvailabilitySignal(signal)
                                    setAvailabilityCarrierId(signal.carrierId ? String(signal.carrierId) : '')
                                    setAvailabilityProposedRate(String(signal.totalRate))
                                    setAvailabilityMessage('')
                                    setShowAvailabilityDialog(true)
                                  }}
                                >
                                  {availabilitySent ? 'Availability Sent' : 'Request Availability'}
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    {(() => {
                      const receivedQuotes = carrierQuotesHook.quotes || []
                      const matchedCarrierIds = new Set(
                        priceBoardHistoricalSignals
                          .map((s) => s.carrierId)
                          .filter((id) => id != null)
                          .map((id) => String(id))
                      )

                      const normalizeName = (name: any) =>
                        (name ?? "")
                          .toString()
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, " ")
                          .replace(/\s+/g, " ")
                          .trim()

                      const historicalNameNorms = priceBoardHistoricalSignals
                        .map((s) => normalizeName(s.carrierName))
                        .filter((n) => n.length > 0)

                      const extraReceivedQuotes = receivedQuotes.filter((q: any) => {
                        const qCarrierId = q?.carrierId ?? q?.carrier?.id ?? null

                        // Exclude quotes already shown in historical-signal cards by carrier id only.
                        // Name-based matching is intentionally avoided here to prevent false positives
                        // like "Free Test" being treated as the same carrier as "Test".
                        if (qCarrierId != null && matchedCarrierIds.has(String(qCarrierId))) return false
                        return true
                      })

                      return extraReceivedQuotes.map((receivedQuote: any) => {
                        const isSelected = selectedReceivedQuote === receivedQuote.id
                        const displayRate =
                          receivedQuote?.carrierAmount != null ? Number(receivedQuote.carrierAmount) : 0
                        const carrierIdStr = String(receivedQuote?.carrierId ?? receivedQuote?.carrier?.id ?? '')
                        const normalizeName = (name: any) =>
                          (name ?? "")
                            .toString()
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, " ")
                            .replace(/\s+/g, " ")
                            .trim()
                        const rqCarrierName = normalizeName(receivedQuote?.carrier?.name ?? receivedQuote?.carrierName ?? "")
                        const matchedSignal = historicalRateSignals.find((signal) => {
                          const sCarrierId = signal?.carrierId != null ? String(signal.carrierId) : ""
                          const sCarrierName = normalizeName(signal?.carrierName ?? "")
                          if (carrierIdStr && sCarrierId && carrierIdStr === sCarrierId) return true
                          return !!rqCarrierName && !!sCarrierName && (
                            rqCarrierName === sCarrierName ||
                            rqCarrierName.includes(sCarrierName) ||
                            sCarrierName.includes(rqCarrierName)
                          )
                        })
                        const baseDisplay = matchedSignal?.basePrice != null
                          ? Number(matchedSignal.basePrice).toLocaleString()
                          : "N/A"
                        const fuelDisplay = matchedSignal?.fuelSurcharge != null
                          ? `${matchedSignal.fuelSurcharge}%`
                          : "N/A"
                        const receivedUpdatedAtText = receivedQuote?.receivedAt
                          ? format(new Date(receivedQuote.receivedAt), "MMM d, yyyy")
                          : "Received"
                        const extraMatchLabel = "Live Quote"
                        const extraMatchBadgeClass = "bg-blue-100 text-blue-800"
                        const extraMatchType = matchedSignal?.matchType
                        const extraPickupDistanceText =
                          matchedSignal?.pickupDistanceKm != null
                            ? `Pickup +${matchedSignal.pickupDistanceKm.toFixed(1)} km`
                            : null
                        const extraDropoffDistanceText =
                          matchedSignal?.dropoffDistanceKm != null
                            ? `Dropoff +${matchedSignal.dropoffDistanceKm.toFixed(1)} km`
                            : null
                        const extraNearDistanceText = [extraPickupDistanceText, extraDropoffDistanceText]
                          .filter(Boolean)
                          .join(" • ")

                        return (
                          <div
                            key={`received-${receivedQuote.id}`}
                            className={`rounded-lg p-4 ${
                              isSelected ? "border-2 border-gray-300 bg-gray-50" : "border border-gray-200 bg-white"
                            }`}
                          >
                            <p className="text-base font-semibold text-gray-900">{receivedQuote.carrier?.name || receivedQuote.carrierName || "Unknown Carrier"}</p>
                            <p className="text-3xl font-bold text-gray-900 mt-2">${displayRate.toLocaleString()}</p>
                            <p className="mt-1 text-sm text-gray-600">
                              Base ${baseDisplay} • Fuel {fuelDisplay}
                            </p>
                            <p className="mt-1 text-sm text-gray-600">Vehicle: {historicalVehicleType || "N/A"}</p>
                            <p className="mt-1 text-sm text-gray-700">{historicalRouteFrom} → {historicalRouteTo}</p>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={extraMatchBadgeClass}>{extraMatchLabel}</Badge>
                              </div>
                              <span className="text-xs text-gray-500">{receivedUpdatedAtText}</span>
                            </div>
                            {extraMatchType === "near" && extraNearDistanceText && (
                              <p className="mt-2 text-xs text-blue-700">{extraNearDistanceText}</p>
                            )}
                            {extraMatchType === "near" && !extraNearDistanceText && (
                              <p className="mt-2 text-xs text-blue-700">Within 30-40 km nearby band</p>
                            )}

                            <div className="mt-3">
                              <div className="grid grid-cols-3 gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs bg-transparent border-gray-300"
                                  disabled={quote ? isQuoteReadonly(quote.status) : false}
                                  onClick={() => handleEditReceivedQuote(receivedQuote)}
                                >
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit
                                </Button>
                                <Button
                                  variant={isSelected ? "outline" : "default"}
                                  size="sm"
                                  className="h-8 text-xs w-full"
                                  disabled={
                                    processingReceivedQuoteId === receivedQuote.id ||
                                    (quote && isQuoteReadonly(quote.status))
                                  }
                                  onClick={() => handleSelectReceivedQuote(receivedQuote.id)}
                                >
                                  {processingReceivedQuoteId === receivedQuote.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Updating...
                                    </>
                                  ) : isSelected ? (
                                    <>
                                      <X className="w-4 h-4 mr-2" />
                                      Cancel
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-4 h-4 mr-2" />
                                      Select
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 text-xs px-2 border-red-200 text-red-600 hover:bg-red-50"
                                  aria-label="Delete quote"
                                  disabled={
                                    deletingReceivedQuoteId === receivedQuote.id ||
                                    processingReceivedQuoteId === receivedQuote.id ||
                                    (quote && isQuoteReadonly(quote.status))
                                  }
                                  onClick={() => handleDeleteReceivedQuote(receivedQuote)}
                                >
                                  {deletingReceivedQuoteId === receivedQuote.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Deleting...
                                    </>
                                  ) : (
                                    <>
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Delete
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
            <div className="space-y-6">
              {/* Main Content - Left Side (3/4 width) */}
              <div className="w-full">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Carrier Directory</CardTitle>
                      <div className="flex items-center gap-2">
                        <Button
                          variant={carrierFilters.preferred ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            const newPreferred = !carrierFilters.preferred
                            setRecommendationStats(false);
                            setRecommendedCarrierIds(new Set()); // Clear recommendations when switching to other filters
                            setCarrierFilters(prev => ({ ...prev, preferred: newPreferred }))
                            setCarrierCurrentPage(1)
                            if (newPreferred) {
                              // When filtering to favorites, select all visible favorites
                              const availableRecommended = carriersHook.carriers.filter(c => c.preferred && !carrierRequestStatuses[c.id])
                              setSelectedCarriers(availableRecommended.map(c => c.id))
                            } else {
                              // When showing all, clear selection
                              setSelectedCarriers([])
                            }
                          }}
                        >
                          <Star className="h-4 w-4 mr-2" />
                          Select Favorites
                        </Button>
                        {/* <Button
                          variant={carrierFilters.verified ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            const newVerified = !carrierFilters.verified
                            setCarrierFilters(prev => ({ ...prev, verified: newVerified }))
                            setCarrierCurrentPage(1)
                            if (newVerified) {
                              // When filtering to verified, select all visible verified carriers
                              const availableFavorites = carriersHook.carriers.filter(c => c.verified && !carrierRequestStatuses[c.id])
                              setSelectedCarriers(availableFavorites.map(c => c.id))
                            } else {
                              // When showing all, clear selection
                              setSelectedCarriers([])
                            }
                          }}
                        >
                          <Shield className="h-4 w-4 mr-2" />
                          {carrierFilters.verified ? "Show All" : "Show Verified"}
                        </Button> */}
                        <Button
                          variant={recommendationStats ? "default" : "outline"}
                          size="sm"
                          onClick={handleToggleRecommendations}
                          disabled={loadingRecommendations}
                        >
                          {loadingRecommendations ? (
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Star className="h-4 w-4 mr-2" />
                          )}
                          {recommendationStats ? "Show All" : "Recommendations"}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Lane Insights Header */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 text-xs text-gray-600 border border-gray-200 bg-gray-50 rounded-md px-3 py-2">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span>Typical price:</span>
                            <span className="font-medium text-gray-900">
                              {historicalTotalRange
                                ? `$${historicalTotalRange.min.toLocaleString()} – $${historicalTotalRange.max.toLocaleString()}`
                                : "N/A"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="text-gray-300">|</span>
                            <span>Avg transit:</span>
                            <span className="font-medium text-gray-900">{avgTransitDays ?? "N/A"} days</span>
                            <span className="text-gray-300">|</span>
                            <span>Historical rates:</span>
                            <span className="font-medium text-gray-900">{historicalRateSignals.length}</span>
                            <span className="text-gray-300">|</span>
                            <span>Active carriers:</span>
                            <span className="font-medium text-gray-900">{carriersHook.total}</span>
                          </div>
                        </div>

                        {/* Filter Pills */}
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: "all" as const, label: "All" },
                            { key: "quote_received" as const, label: "Quote Received" },
                            { key: "has_history" as const, label: "Has History" },
                            { key: "recommended" as const, label: "Recommended" },
                            { key: "not_contacted" as const, label: "Not Contacted" },
                            { key: "quote_requested" as const, label: "Quote Requested" },
                          ].map((pill) => {
                            const allCount = carriersHook.total || carriersHook.carriers.length
                            const receivedCount = receivedCarrierIds.size
                            const historyCount = historicalCarrierIds.size
                            const recommendedCount = carriersHook.carriers.filter((c) => recommendedCarrierIds.has(String(c.id))).length
                            const notContactedCount = carriersHook.carriers.filter((c) => !carrierRequestStatuses[c.id]).length
                            const quoteRequestedCount = carriersHook.carriers.filter((c) => !!carrierRequestStatuses[c.id]).length

                            const count =
                              pill.key === "all"
                                ? allCount
                                : pill.key === "quote_received"
                                  ? receivedCount
                                  : pill.key === "has_history"
                                    ? historyCount
                                    : pill.key === "recommended"
                                      ? recommendedCount
                                      : pill.key === "not_contacted"
                                        ? notContactedCount
                                        : quoteRequestedCount

                            return (
                              <Button
                                key={pill.key}
                                variant={laneInsightFilter === pill.key ? "default" : "outline"}
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => {
                                  setLaneInsightFilter(pill.key)
                                  setCarrierCurrentPage(1)
                                }}
                              >
                                {pill.label} ({count})
                              </Button>
                            )
                          })}
                        </div>

                        {/* Search + Controls */}
                        <div className="flex items-center gap-3">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Search carriers by name, DOT, number, location..."
                              value={carrierFilters.search}
                              onChange={(e) => {
                                setCarrierFilters((prev) => ({ ...prev, search: e.target.value }))
                                setCarrierCurrentPage(1)
                              }}
                              className="pl-10"
                            />
                          </div>

                          <Select
                            value={laneSortMode}
                            onValueChange={(v: any) => setLaneSortMode(v)}
                          >
                            <SelectTrigger className="w-44">
                              <SelectValue placeholder="Best Match" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="best_match">Best Match</SelectItem>
                              <SelectItem value="performance">Performance</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => {
                              const availableRecommended = carriersHook.carriers.filter(
                                (c) => recommendedCarrierIds.has(String(c.id)) && !carrierRequestStatuses[c.id]
                              )
                              setSelectedCarriers(availableRecommended.map((c) => c.id))
                            }}
                            disabled={loadingRecommendations}
                          >
                            Select Recommended
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => {
                              const availableFavorites = carriersHook.carriers.filter(
                                (c) => c.preferred && !carrierRequestStatuses[c.id]
                              )
                              setSelectedCarriers(availableFavorites.map((c) => c.id))
                            }}
                          >
                            Select Favorites
                          </Button>
                        </div>
                      </div>

                      {/* Bulk Actions */}
                      {selectedCarriers.length > 0 && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-sm font-medium text-blue-900">
                                {selectedCarriers.length} carrier{selectedCarriers.length !== 1 ? "s" : ""} selected
                              </span>
                              {selectedCarriers.length > MAX_CARRIER_REQUESTS_PER_SEND && (
                                <p className="text-xs text-red-600 mt-1">
                                  Max {MAX_CARRIER_REQUESTS_PER_SEND} carriers per email batch. Deselect{" "}
                                  {selectedCarriers.length - MAX_CARRIER_REQUESTS_PER_SEND} to continue.
                                </p>
                              )}
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <Button
                                size="sm"
                                onClick={handleDirectQuoteRequest}
                                disabled={
                                  isSendingQuoteRequests ||
                                  selectedCarriers.length > MAX_CARRIER_REQUESTS_PER_SEND
                                }
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                {isSendingQuoteRequests ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 mr-2 border-b-2 border-white"></div>
                                    Sending...
                                  </>
                                ) : (
                                  <>
                                    <Send className="h-4 w-4 mr-2" />
                                    Request Quotes
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedCarriers([])}
                                className="bg-transparent"
                              >
                                Clear
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Carriers Table */}
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                <input
                                  type="checkbox"
                                  checked={
                                    laneCarriers.filter((c: any) => !carrierRequestStatuses[c.id]).length === selectedCarriers.length &&
                                    laneCarriers.filter((c: any) => !carrierRequestStatuses[c.id]).length > 0
                                  }
                                  onChange={() => {
                                    const availableCarriers = laneCarriers.filter((c: any) => !carrierRequestStatuses[c.id])
                                    if (selectedCarriers.length === availableCarriers.length) {
                                      setSelectedCarriers([])
                                    } else {
                                      setSelectedCarriers(availableCarriers.map((c) => c.id))
                                    }
                                  }}
                                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Carrier
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Performance
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Response Time
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Pricing Info
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Status
                              </th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {carriersHook.loading ? (
                              <tr>
                                <td colSpan={7} className="text-center py-8">
                                  <div className="flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                    <span className="ml-2 text-gray-600">Loading carriers...</span>
                                  </div>
                                </td>
                              </tr>
                            ) : carriersHook.error ? (
                              <tr>
                                <td colSpan={7} className="text-center py-8">
                                  <div className="text-red-600">
                                    <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                                    Error loading carriers: {carriersHook.error}
                                  </div>
                                  <Button
                                    onClick={() => carriersHook.refresh()}
                                    variant="outline"
                                    size="sm"
                                    className="mt-2"
                                  >
                                    <RefreshCw className="h-4 w-4 mr-2" />
                                    Retry
                                  </Button>
                                </td>
                              </tr>
                            ) : laneCarriers.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="text-center py-8">
                                  <div className="text-gray-500">
                                    <Building className="h-8 w-8 mx-auto mb-2" />
                                    No carriers found
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              laneCarriers.map((carrier: any) => {
                                // Helper function to get performance color
                                const getPerformanceColor = (score: number) => {
                                  if (score >= 95) return { bg: 'bg-green-500', text: 'text-green-700' }
                                  if (score >= 85) return { bg: 'bg-yellow-500', text: 'text-yellow-700' }
                                  return { bg: 'bg-orange-500', text: 'text-orange-700' }
                                }

                                // Helper function to format response time
                                const formatResponseTime = (responseTime: any) => {
                                  if (!responseTime || responseTime === 'N/A') return "N/A"


                                  // If it's already formatted as a string (e.g., "50.8hrs"), return as is
                                  if (typeof responseTime === 'string' && !responseTime.includes('hrs')) {
                                    return responseTime
                                  }

                                  if (typeof responseTime === 'string' && responseTime.includes('hrs')) {
                                    responseTime = Number(responseTime.replace('hrs', '')) * 60 || 'N/A'
                                  }

                                  // Legacy handling for raw numbers (assumed to be in minutes)
                                  if (typeof responseTime === 'number') {
                                    const hours = Math.floor(responseTime / 60)
                                    const mins = responseTime % 60
                                    if (hours > 0) {
                                      return `${hours}.${Math.round(mins / 6)}hrs`
                                    }
                                    return `${responseTime}mins`
                                  }

                                  return "N/A"
                                }

                                // Helper function to get request status color
                                const getRequestStatusColor = (status: string) => {
                                  switch (status) {
                                    case "not_contacted":
                                      return "bg-gray-100 text-gray-800"
                                    case "sent":
                                      return "bg-blue-100 text-blue-800"
                                    case "responded":
                                      return "bg-green-100 text-green-800"
                                    case "follow_up_sent":
                                      return "bg-yellow-100 text-yellow-800"
                                    case "expired":
                                      return "bg-red-100 text-red-800"
                                    default:
                                      return "bg-gray-100 text-gray-800"
                                  }
                                }

                                const performanceColor = getPerformanceColor(carrier.performanceScore || 0)
                                const requestStatus = carrierRequestStatuses[carrier.id]
                                const hasBeenSent = !!requestStatus

                                return (
                                  <tr key={carrier.id} className="hover:bg-gray-50">
                                    <td className="py-3 px-4">
                                      {hasBeenSent ? (
                                        <div className="text-xs text-gray-500"></div>
                                      ) : (
                                        <input
                                          type="checkbox"
                                          checked={selectedCarriers.includes(carrier.id)}
                                          onChange={() => handleCarrierSelection(carrier.id)}
                                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className="flex items-center gap-2">
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <Link
                                              href={`/admin/carriers/${carrier.id}`}
                                              className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700"
                                            >
                                              {carrier.name}
                                            </Link>
                                            {carrier.preferred && (
                                              <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                            )}

                                            {carrier.verified && (
                                              <Badge className="bg-green-100 text-green-800 text-xs px-2 py-0">VER</Badge>
                                            )}

                                            {carrier.isRecommended && (
                                              <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-0">REC</Badge>
                                            )}
                                          </div>
                                          <p className="text-xs text-gray-500">{carrier.dot_number}</p>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className="flex items-center gap-2">
                                        <div className="w-12 bg-gray-200 rounded-full h-2">
                                          <div
                                            className={`${performanceColor.bg} h-2 rounded-full`}
                                            style={{ width: `${Math.min(carrier.performanceScore || 0, 100)}%` }}
                                          />
                                        </div>
                                        <span className="text-sm text-gray-900">{carrier.performanceScore || 0}%</span>
                                      </div>
                                      <p className="text-xs text-gray-500">{carrier.totalLoads || 0} loads</p>
                                    </td>
                                    <td className="py-3 px-4">
                                      <p className="text-sm text-gray-900">
                                        {carrier.avgResponseTime && carrier.avgResponseTime !== 'N/A'
                                          ? formatResponseTime(carrier.avgResponseTime)
                                          : 'N/A'
                                        }
                                      </p>
                                    </td>
                                    <td className="py-3 px-4">
                                      {(() => {
                                        const carrierIdStr = String(carrier.id)
                                        const receivedQuoteForCarrier = (carrierQuotesHook.quotes || []).find((q: any) => {
                                          const qCarrierId = q?.carrierId ?? q?.carrier?.id ?? null
                                          return qCarrierId != null && String(qCarrierId) === carrierIdStr
                                        })

                                        const signalForCarrier = historicalRateSignals.find((s) => {
                                          const sCarrierId = s?.carrierId ?? null
                                          return sCarrierId != null && String(sCarrierId) === carrierIdStr
                                        })

                                        const hasSignal = !!signalForCarrier
                                        const matchBadgeClass =
                                          signalForCarrier?.matchType === "exact"
                                            ? "bg-green-100 text-green-800"
                                            : signalForCarrier?.matchType === "reverse"
                                              ? "bg-amber-100 text-amber-800"
                                              : "bg-blue-100 text-blue-800"

                                        const matchLabel =
                                          signalForCarrier?.matchType === "exact"
                                            ? "Exact Match"
                                            : signalForCarrier?.matchType === "reverse"
                                              ? "Reverse Route"
                                              : "Near Match"

                                        const baseText =
                                          signalForCarrier?.basePrice != null
                                            ? `Base ${Number(signalForCarrier.basePrice).toLocaleString()}`
                                            : `Base N/A`
                                        const fuelText =
                                          signalForCarrier?.fuelSurcharge != null
                                            ? `Fuel ${signalForCarrier.fuelSurcharge}%`
                                            : `Fuel N/A`
                                        const vehicleText = signalForCarrier?.vehicleType ? `Vehicle: ${signalForCarrier.vehicleType}` : `Vehicle: N/A`

                                        const amountToShow = receivedQuoteForCarrier?.carrierAmount != null
                                          ? Number(receivedQuoteForCarrier.carrierAmount)
                                          : signalForCarrier?.totalRate != null
                                            ? Number(signalForCarrier.totalRate)
                                            : null

                                        if (amountToShow == null) {
                                          return <span className="text-sm text-gray-400">No history</span>
                                        }

                                        return (
                                          <div className="space-y-1">
                                            <p className="text-xs font-medium text-gray-900">
                                              {(receivedQuoteForCarrier ? "Total" : "Historical Total")}: ${amountToShow.toLocaleString()}
                                            </p>
                                            <p className="text-[11px] text-gray-600">
                                              {baseText} • {fuelText}
                                            </p>
                                            <p className="text-[11px] text-gray-600">{vehicleText}</p>
                                            {hasSignal && (
                                              <Badge className={`mt-1 ${matchBadgeClass}`}>{matchLabel}</Badge>
                                            )}
                                          </div>
                                        )
                                      })()}
                                    </td>
                                    <td className="py-3 px-4">
                                      {hasBeenSent ? (
                                        <div className="space-y-1">
                                          <Badge className={
                                            requestStatus.status === 'sent' ? "bg-blue-100 text-blue-800" :
                                              requestStatus.status === 'pending' ? "bg-yellow-100 text-yellow-800" :
                                                requestStatus.status === 'responded' ? "bg-green-100 text-green-800" :
                                                  "bg-gray-100 text-gray-800"
                                          }>
                                            {requestStatus.status === 'sent' ? 'Quote Sent' :
                                              requestStatus.status === 'pending' ? 'Pending Response' :
                                                requestStatus.status === 'responded' ? 'Response Received' :
                                                  requestStatus.status}
                                          </Badge>
                                          <div className="text-xs text-gray-500">
                                            {requestStatus.requestId}
                                          </div>
                                        </div>
                                      ) : (
                                        <Badge className="bg-gray-100 text-gray-800">
                                          {carrier.status === 'active' ? 'Available' : carrier.status}
                                        </Badge>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className="flex items-center gap-2">
                                        {hasBeenSent ? (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="text-xs px-2 py-1 h-auto"
                                            onClick={() => handleFollowUp(carrier)}
                                          >
                                            Follow Up
                                          </Button>
                                        ) : (
                                          <>
                                            {selectedCarriers.includes(carrier.id) ? (
                                              <Button
                                                size="sm"
                                                className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:text-accent-foreground border h-9 rounded-md px-3 text-xs bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                                onClick={() => handleCarrierSelection(carrier.id)}
                                              >
                                                Remove
                                              </Button>
                                            ) : (
                                              <Button
                                                size="sm"
                                                className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:text-accent-foreground border h-9 rounded-md px-3 text-xs bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                                onClick={() => handleCarrierSelection(carrier.id)}
                                              >
                                                Request Quote
                                              </Button>
                                            )}
                                          </>
                                        )}
                                        <DropdownMenu
                                          modal={false}
                                          open={activeCarrierActionMenuId === String(carrier.id)}
                                          onOpenChange={(open) =>
                                            setActiveCarrierActionMenuId(open ? String(carrier.id) : null)
                                          }
                                        >
                                          <DropdownMenuTrigger asChild>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              className="h-8 w-8 p-0"
                                            >
                                              <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                              onSelect={() => {
                                                setActiveCarrierActionMenuId(null)
                                                openManualQuoteForCarrier(carrier)
                                              }}
                                            >
                                              <Plus className="h-3 w-3 mr-2" />
                                              Add Manual
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                              onSelect={() => {
                                                setActiveCarrierActionMenuId(null)
                                                const portalQuoteId = quote?.id ?? quoteId
                                                const carrierPortalId = String(carrier.id)
                                                const baseUrl =
                                                  process.env.NEXT_PUBLIC_BASE_URL || "https://centralfleet.ca"

                                                const url = `${baseUrl}/carrier-quote/${portalQuoteId}/${carrierPortalId}`
                                                copyToClipboard(url)
                                                toast({
                                                  title: "Copied URL",
                                                  description: "Carrier portal link copied to clipboard.",
                                                })
                                              }}
                                            >
                                              <Copy className="h-3 w-3 mr-2" />
                                              Copy URL
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            toggleCarrierFavorite(carrier.id, carrier.preferred)
                                          }}
                                          className="h-8 w-8 p-0"
                                        >
                                          <Star
                                            className={`h-4 w-4 ${carrier.preferred
                                              ? "text-yellow-500 fill-current"
                                              : "text-gray-400 hover:text-yellow-500"
                                              }`}
                                          />
                                        </Button>
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Controls */}
                      {carriersHook.total > 0 && (
                        <div className="flex items-center justify-between mt-4 px-2">
                          <div className="text-sm text-gray-700">
                            Showing {((carrierCurrentPage - 1) * carrierPageSize) + 1} to {Math.min(carrierCurrentPage * carrierPageSize, carriersHook.total)} of {carriersHook.total} carriers
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCarrierCurrentPage(prev => Math.max(prev - 1, 1))}
                              disabled={carrierCurrentPage === 1}
                              className="h-8 px-3"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </Button>

                            {/* Page Numbers */}
                            <div className="flex items-center gap-1">
                              {Array.from({ length: Math.min(5, Math.ceil(carriersHook.total / carrierPageSize)) }, (_, i) => {
                                const totalPages = Math.ceil(carriersHook.total / carrierPageSize)
                                let pageNum
                                if (totalPages <= 5) {
                                  pageNum = i + 1
                                } else if (carrierCurrentPage <= 3) {
                                  pageNum = i + 1
                                } else if (carrierCurrentPage >= totalPages - 2) {
                                  pageNum = totalPages - 4 + i
                                } else {
                                  pageNum = carrierCurrentPage - 2 + i
                                }

                                return (
                                  <Button
                                    key={pageNum}
                                    variant={carrierCurrentPage === pageNum ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setCarrierCurrentPage(pageNum)}
                                    className="h-8 w-8 p-0"
                                  >
                                    {pageNum}
                                  </Button>
                                )
                              })}
                            </div>

                            {/* Show ellipsis and last page if needed */}
                            {Math.ceil(carriersHook.total / carrierPageSize) > 5 && carrierCurrentPage < Math.ceil(carriersHook.total / carrierPageSize) - 2 && (
                              <>
                                <span className="text-gray-500">...</span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setCarrierCurrentPage(Math.ceil(carriersHook.total / carrierPageSize))}
                                  className="h-8 w-8 p-0"
                                >
                                  {Math.ceil(carriersHook.total / carrierPageSize)}
                                </Button>
                              </>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCarrierCurrentPage(prev => Math.min(prev + 1, Math.ceil(carriersHook.total / carrierPageSize)))}
                              disabled={carrierCurrentPage === Math.ceil(carriersHook.total / carrierPageSize)}
                              className="h-8 px-3"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>

                            {/* Page Size Selector */}
                            <Select value={carrierPageSize.toString()} onValueChange={(value) => {
                              setCarrierPageSize(Number(value))
                              setCarrierCurrentPage(1)
                            }}>
                              <SelectTrigger className="w-20 h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar - Right Side (moved into Price Board grid) */}
              <div className="hidden">
                {/* Received Quotes Section */}
                <Card className="bg-white border border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-900 flex items-center justify-between">
                      <span>Received Quotes ({carrierQuotesHook.quotes.length})</span>
                      {quote && !isQuoteReadonly(quote.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => setShowManualQuoteModal(true)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add Manual
                        </Button>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {carrierQuotesHook.quotes.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                          <FileText className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-sm font-medium text-gray-900 mb-1">No quotes received yet</h3>
                        <p className="text-xs text-gray-500">Start by requesting quotes from carriers.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {carrierQuotesHook.quotes.map((receivedQuote, index) => {
                          const receivedTime = new Date(receivedQuote.receivedAt);
                          const now = new Date();
                          const diffInHours = Math.floor((now.getTime() - receivedTime.getTime()) / (1000 * 60 * 60));
                          const timeAgo = diffInHours < 1 ? 'just now' : `${diffInHours}hr ago`;

                          // Determine badge type based on price ranking
                          const allPrices = carrierQuotesHook.quotes.map(q => parseFloat(q.carrierAmount));
                          const minPrice = Math.min(...allPrices);
                          const currentPrice = parseFloat(receivedQuote.carrierAmount);
                          const isCheapest = currentPrice === minPrice;
                          const currentTransitDays = parseTransitDays(receivedQuote.transitDays);
                          const isFastest = currentTransitDays && minTransitDays && currentTransitDays === minTransitDays;
                          const isSelected = selectedReceivedQuote === receivedQuote.id;

                          return (
                            <div key={receivedQuote.id} className={`${isSelected ? 'border-2 border-gray-300 bg-gray-50' : 'border border-gray-200 bg-white'} rounded-lg p-4`}>
                              {/* Header with company name and badge */}
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-gray-900">{receivedQuote.carrier.name}</h3>
                                  {isSelected && (
                                    <Badge className="inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 bg-gray-600 text-white text-xs px-2 py-0">
                                      SELECTED
                                    </Badge>
                                  )}
                                  {isFastest && (
                                    <Badge className="inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 bg-orange-600 text-white text-xs px-2 py-0">
                                      FASTEST
                                    </Badge>
                                  )}
                                  {isCheapest && (
                                    <Badge className="inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 bg-green-600 text-white text-xs px-2 py-0">
                                      CHEAPEST
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {/* Timestamp */}
                              <p className="text-blue-600 text-sm mb-4">Received {timeAgo}</p>

                              {/* Quote details and price */}
                              <div className="flex justify-between mb-4">
                                <div className="space-y-2">
                                  <div className="flex items-center gap-8">
                                    <div>
                                      <span className="text-gray-600 text-sm">Quote Amount:</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-8">
                                    <div>
                                      <span className="text-gray-600 text-sm">Transit Time:</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-8">
                                    <div>
                                      <span className="text-gray-600 text-sm">Rating:</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-8">
                                    <div>
                                      <span className="text-gray-600 text-sm">On-Time Rate:</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right space-y-2">
                                  <div>
                                    <span className="text-2xl font-bold text-gray-900">
                                      ${parseFloat(receivedQuote.carrierAmount).toLocaleString()}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-sm text-gray-900">
                                      {receivedQuote.transitDays ? `${receivedQuote.transitDays} days` : '4-5 days'}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-end gap-1">
                                    <span className="text-sm font-medium text-gray-900">
                                      {receivedQuote.carrier.rating || '4.8'}
                                    </span>
                                    <div className="flex text-yellow-400">
                                      {[...Array(5)].map((_, i) => (
                                        <Star key={i} className="w-3 h-3 fill-current" />
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <span className="text-sm text-gray-900">
                                      {receivedQuote.carrier.onTimeRate || '96'}%
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Notes section */}
                              {receivedQuote.responseMessage && receivedQuote.responseMessage !== 'Manual entry by admin' && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                                  <p className="text-blue-800 text-sm">
                                    <span className="font-medium">Notes:</span> {receivedQuote.responseMessage}
                                  </p>
                                </div>
                              )}

                              {/* Action buttons */}
                              <div className="flex gap-3">
                                {quote && !isQuoteReadonly(quote.status) && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 h-10 border-gray-300"
                                    onClick={() => handleEditReceivedQuote(receivedQuote)}
                                  >
                                    <Edit className="w-4 h-4 mr-2" />
                                    Edit
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  className={`flex-1 h-10 ${isSelected
                                    ? 'hover:bg-white-700 border-gray-300'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                    }`}
                                  disabled={processingReceivedQuoteId === receivedQuote.id || (quote && isQuoteReadonly(quote.status))}
                                  onClick={() => handleSelectReceivedQuote(receivedQuote.id)}
                                >
                                  {processingReceivedQuoteId === quote.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      {/* {isSelected ? 'Cancelling...' : 'Selecting...'} */}
                                      {isSelected ? 'Updating...' : 'Updating...'}
                                    </>
                                  ) : isSelected ? (
                                    <>
                                      <X className="w-4 h-4 mr-2" />
                                      Cancel
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-4 h-4 mr-2" />
                                      Use This Quote
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Sourcing Summary Section */}
                {/* <Card className="bg-white border border-gray-200">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-900">Sourcing Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Carriers Contacted:</span>
                        <span className="text-sm font-medium text-gray-900">2</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Quotes Received:</span>
                        <span className="text-sm font-medium text-gray-900">{receivedQuotes.length}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Response Rate:</span>
                        <span className="text-sm font-medium text-gray-900">{receivedQuotes.length > 0 ? Math.round((receivedQuotes.length / 2) * 100) : 0}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card> */}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="communication" className="space-y-4">
            {/* Communication Header */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Communication Center</h2>
                  <p className="text-gray-600 mt-1">Manage all communications for this quote</p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="bg-transparent">
                    <Phone className="h-4 w-4 mr-2" />
                    Call Customer
                  </Button>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Communication History */}
              <div className="lg:col-span-2 space-y-6">
                {/* Communication Timeline */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Communication Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      {[
                        {
                          id: 1,
                          type: "email",
                          direction: "outgoing",
                          contact: quote.customer.contact,
                          subject: "Quote Request Received",
                          message: "Thank you for your quote request. We're sourcing rates from our carrier network and will have a quote ready within 24 hours.",
                          timestamp: "2 hours ago",
                          status: "sent"
                        },
                        {
                          id: 2,
                          type: "phone",
                          direction: "incoming",
                          contact: quote.customer.contact,
                          subject: "Follow-up Call",
                          message: "Customer called to inquire about timeline and special handling requirements.",
                          timestamp: "1 day ago",
                          status: "completed",
                          duration: "8 min"
                        },
                        {
                          id: 3,
                          type: "email",
                          direction: "incoming",
                          contact: quote.customer.contact,
                          subject: "Vehicle Details Update",
                          message: "Updated vehicle specifications and provided additional photos of the vehicle condition.",
                          timestamp: "2 days ago",
                          status: "received"
                        }
                      ].map((comm) => (
                        <div key={comm.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex-shrink-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${comm.type === 'email' ? 'bg-blue-100' : 'bg-green-100'
                              }`}>
                              {comm.type === 'email' ? (
                                <Mail className="h-4 w-4 text-blue-600" />
                              ) : (
                                <Phone className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-gray-900">{comm.subject}</p>
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${comm.direction === 'outgoing'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-green-50 text-green-700 border-green-200'
                                    }`}
                                >
                                  {comm.direction === 'outgoing' ? 'Sent' : 'Received'}
                                </Badge>
                              </div>
                              <span className="text-xs text-gray-500">{comm.timestamp}</span>
                            </div>

                            <p className="text-sm text-gray-600 mb-2">{comm.message}</p>

                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <div className="flex items-center gap-2">
                                <User className="h-3 w-3" />
                                <span>{comm.contact}</span>
                                {comm.duration && (
                                  <>
                                    <span>•</span>
                                    <span>Duration: {comm.duration}</span>
                                  </>
                                )}
                              </div>
                              <Button size="sm" variant="ghost" className="h-6 text-xs">
                                Reply
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick Actions */}
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Mail className="h-4 w-4 mr-1" />
                          Quote Update
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Phone className="h-4 w-4 mr-1" />
                          Schedule Call
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <MessageCircle className="h-4 w-4 mr-1" />
                          Send SMS
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Calendar className="h-4 w-4 mr-1" />
                          Follow-up Reminder
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Communication Tools */}
              <div className="space-y-6">
                {/* Quick Contact */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Quick Contact</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">{quote.customer.contact}</span>
                      </div>
                      <div className="space-y-1 text-sm text-blue-700">
                        <div className="flex items-center gap-2">
                          <Phone className="h-3 w-3" />
                          <a href={`tel:${quote.customer.phone}`} className="hover:underline">
                            {quote.customer.phone}
                          </a>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3" />
                          <a href={`mailto:${quote.customer.email}`} className="hover:underline">
                            {quote.customer.email}
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700">
                        <Phone className="h-4 w-4 mr-2" />
                        Call Now
                      </Button>
                      <Button size="sm" variant="outline" className="w-full bg-transparent">
                        <Mail className="h-4 w-4 mr-2" />
                        Send Email
                      </Button>
                      <Button size="sm" variant="outline" className="w-full bg-transparent">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Text Message
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Email Templates */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Email Templates</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-2">
                    {[
                      "Quote Ready for Review",
                      "Quote Accepted - Next Steps",
                      "Additional Information Needed",
                      "Delivery Update",
                      "Follow-up Reminder"
                    ].map((template, index) => (
                      <Button
                        key={index}
                        size="sm"
                        variant="outline"
                        className="w-full justify-start bg-transparent text-left"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        {template}
                      </Button>
                    ))}
                  </CardContent>
                </Card>

                {/* Communication Stats */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Communication Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Last Contact:</span>
                      <span className="font-medium text-gray-900">2 hours ago</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Response Time:</span>
                      <span className="font-medium text-green-600">&lt; 4 hours</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Total Emails:</span>
                      <span className="font-medium text-gray-900">6</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Total Calls:</span>
                      <span className="font-medium text-gray-900">2</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

        </Tabs>

        {/* Add Manual Quote Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={(open) => {
          setShowManualQuoteModal(open)
          if (!open) {
            setCarrierSearchTerm('')
            setShowCarrierDropdown(false)
            setModalCarriers([]) // Clear modal carriers when closing
            // Reset form when closing
            setManualQuoteForm({
              carrier: '',
              quoteAmount: '',
              includeFuelSurcharge: false,
              fuelSurchargePercent: '',
              transitTime: '',
              validUntil: '',
              notes: ''
            })
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="pb-4">
              <DialogTitle className="text-xl font-semibold">Add Manual Quote</DialogTitle>
              <DialogDescription className="text-gray-600">
                Create a manual quote from a carrier for this shipment
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              {/* Carrier Selection */}
              <div className="space-y-3">
                <Label htmlFor="carrier-select" className="text-sm font-medium text-gray-700">
                  Carrier <span className="text-red-500">*</span>
                </Label>
                <div className="relative" data-carrier-dropdown>
                  <Input
                    id="carrier-select"
                    placeholder="Search and select a carrier..."
                    value={carrierSearchTerm}
                    onChange={(e) => setCarrierSearchTerm(e.target.value)}
                    onFocus={() => setShowCarrierDropdown(true)}
                    className={`h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500`}
                    autoComplete="off"
                  />
                  {showCarrierDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {modalCarrierLoading ? (
                        <div className="text-center text-gray-500 py-6">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2"></div>
                          <div className="text-sm">Searching carriers...</div>
                        </div>
                      ) : !carrierSearchTerm.trim() ? (
                        <div className="text-center text-gray-500 py-6">
                          <div className="text-sm">Start typing to search carriers</div>
                          <div className="text-xs text-gray-400 mt-1">
                            Search across all 512 carriers by name, location, or DOT number
                          </div>
                        </div>
                      ) : filteredCarriers.length > 0 ? (
                        filteredCarriers.map((carrier) => (
                          <div
                            key={carrier.id}
                            className="px-3 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors duration-150"
                            onClick={() => {
                              setManualQuoteForm(prev => ({ ...prev, carrier: carrier.id }))
                              setCarrierSearchTerm(carrier.name)
                              setShowCarrierDropdown(false)
                            }}
                          >
                            <div className="flex flex-col text-left">
                              <span className="font-medium text-gray-900">{carrier.name}</span>
                              <span className="text-xs text-gray-500">DOT: {carrier.dot_number || carrier.dotNumber}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-gray-500 py-6">
                          <div className="text-sm">No carriers found</div>
                          <div className="text-xs text-gray-400 mt-1">
                            Try a different search term or check spelling
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Quote Amount and Transit Time - Side by Side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Quote Amount */}
                <div className="space-y-3">
                  <Label htmlFor="quote-amount" className="text-sm font-medium text-gray-700">
                    Quote Amount <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</div>
                    <Input
                      id="quote-amount"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={manualQuoteForm.quoteAmount}
                      onChange={(e) => setManualQuoteForm(prev => ({ ...prev, quoteAmount: e.target.value }))}
                      className={`pl-8 h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500`}
                    />
                  </div>
                  {manualQuoteForm.quoteAmount && parseFloat(manualQuoteForm.quoteAmount) <= 0 && (
                    <p className="text-red-500 text-sm">Amount must be greater than $0</p>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <input
                      id="include-fuel"
                      type="checkbox"
                      checked={manualQuoteForm.includeFuelSurcharge}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setManualQuoteForm(prev => ({
                          ...prev,
                          includeFuelSurcharge: checked,
                          fuelSurchargePercent: checked ? '' : prev.fuelSurchargePercent
                        }))
                      }}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Label htmlFor="include-fuel" className="text-sm text-gray-700 cursor-pointer">
                      Include fuel in quote amount (no separate surcharge)
                    </Label>
                  </div>
                </div>

                {/* Transit Time */}
                <div className="space-y-3">
                  <Label htmlFor="transit-time" className="text-sm font-medium text-gray-700">
                    Transit Time
                  </Label>
                  <div className="relative">
                    <Input
                      id="transit-time"
                      placeholder="e.g., 3 or 2-3"
                      value={manualQuoteForm.transitTime}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (validateTransitTime(value)) {
                          setManualQuoteForm(prev => ({ ...prev, transitTime: value }))
                        }
                      }}
                      className="pr-12 h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <span className="text-gray-500 text-sm">days</span>
                    </div>
                  </div>
                  {manualQuoteForm.transitTime && !validateTransitTime(manualQuoteForm.transitTime) && (
                    <p className="text-red-500 text-sm">
                      Please enter a valid format (e.g., 3 or 2-3)
                    </p>
                  )}
                  <p className="text-xs text-gray-500">
                    Enter estimated delivery time in business days
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {!manualQuoteForm.includeFuelSurcharge && (
                  <div className="space-y-3">
                    <Label htmlFor="fuel-surcharge" className="text-sm font-medium text-gray-700">
                      Fuel Surcharge (%)
                    </Label>
                    <div className="relative">
                      <Input
                        id="fuel-surcharge"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={manualQuoteForm.fuelSurchargePercent}
                        onChange={(e) => setManualQuoteForm(prev => ({ ...prev, fuelSurchargePercent: e.target.value }))}
                        className="pr-8 h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <span className="text-gray-500 text-sm">%</span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="space-y-3">
                  <Label htmlFor="manual-valid-until" className="text-sm font-medium text-gray-700">
                    Valid Until
                  </Label>
                  <Input
                    id="manual-valid-until"
                    type="date"
                    value={manualQuoteForm.validUntil}
                    onChange={(e) => setManualQuoteForm(prev => ({ ...prev, validUntil: e.target.value }))}
                    className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>


              {/* Notes */}
              <div className="space-y-3">
                <Label htmlFor="notes" className="text-sm font-medium text-gray-700">
                  Notes (Optional)
                </Label>
                <div className="relative">
                  <Textarea
                    id="notes"
                    placeholder="Add any additional notes about this manual quote..."
                    rows={3}
                    value={manualQuoteForm.notes}
                    onChange={(e) => setManualQuoteForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="resize-none border-gray-300 focus:border-blue-500 focus:ring-blue-500 pr-10"
                  />
                  <div className="absolute top-3 right-3 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Add any additional details or special instructions for this quote
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowManualQuoteModal(false)
                  }}
                  className="px-6 py-2 h-10 border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="bg-blue-600 hover:bg-blue-700 px-6 py-2 h-10 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={
                    !manualQuoteForm.carrier ||
                    !manualQuoteForm.quoteAmount ||
                    parseFloat(manualQuoteForm.quoteAmount) <= 0 ||
                    (
                      !manualQuoteForm.includeFuelSurcharge &&
                      (manualQuoteForm.fuelSurchargePercent === '' || Number.isNaN(parseFloat(manualQuoteForm.fuelSurchargePercent)) || parseFloat(manualQuoteForm.fuelSurchargePercent) < 0)
                    ) ||
                    manualQuotesHook.loading
                  }
                  onClick={async () => {
                    // Validate required fields
                    if (!manualQuoteForm.carrier || !manualQuoteForm.quoteAmount) {
                      toast({
                        title: "Validation Error",
                        description: "Please select a carrier and enter a quote amount",
                        variant: "destructive"
                      })
                      return;
                    }

                    if (parseFloat(manualQuoteForm.quoteAmount) <= 0) {
                      toast({
                        title: "Validation Error",
                        description: "Quote amount must be greater than $0",
                        variant: "destructive"
                      })
                      return;
                    }

                    if (!manualQuoteForm.includeFuelSurcharge) {
                      const fuelVal = parseFloat(manualQuoteForm.fuelSurchargePercent)
                      if (Number.isNaN(fuelVal) || fuelVal < 0) {
                        toast({
                          title: "Validation Error",
                          description: "Please enter a valid fuel surcharge (%)",
                          variant: "destructive"
                        })
                        return;
                      }
                    }

                    if (!quote?.id) {
                      toast({
                        title: "Error",
                        description: "Quote ID not found",
                        variant: "destructive"
                      })
                      return;
                    }

                    try {
                      // Extract transit days from transit time string - keep as string for API
                      const transitDays = manualQuoteForm.transitTime || '5';
                      const baseRate = parseFloat(manualQuoteForm.quoteAmount)
                      const fuelSurchargePercent = manualQuoteForm.includeFuelSurcharge
                        ? 0
                        : parseFloat(manualQuoteForm.fuelSurchargePercent || '0')
                      const totalRate = manualQuoteForm.includeFuelSurcharge
                        ? Math.round(baseRate * 100) / 100
                        : Math.round((baseRate * (1 + fuelSurchargePercent / 100)) * 100) / 100

                      // Create manual quote via API
                      await manualQuotesHook.createManualQuote({
                        quoteId: quote.id, // Use the numeric quote ID
                        carrierId: manualQuoteForm.carrier,
                        carrierAmount: totalRate,
                        customerAmount: totalRate,
                        baseRate,
                        totalRate,
                        includeFuelSurcharge: manualQuoteForm.includeFuelSurcharge,
                        fuelSurchargePercent,
                        transitDays: transitDays,
                        transportType: 'OPEN',
                        paymentTerms: 'Net 30',
                        validUntil: manualQuoteForm.validUntil,
                        responseMessage: manualQuoteForm.notes || 'Manual entry by admin',
                        adminId: adminId,
                        adminNotes: `Manual quote entry - Transit: ${manualQuoteForm.transitTime || '5'} days${manualQuoteForm.notes ? ` - Notes: ${manualQuoteForm.notes}` : ''}`
                      });


                      // Success toast
                      toast({
                        title: "Manual Quote Added",
                        description: "The manual quote has been successfully added to this shipment.",
                      })

                      // Reset form and close modal
                      setManualQuoteForm({
                        carrier: '',
                        quoteAmount: '',
                        includeFuelSurcharge: false,
                        fuelSurchargePercent: '',
                        transitTime: '',
                        validUntil: '',
                        notes: ''
                      });
                      setCarrierSearchTerm('');
                      setShowManualQuoteModal(false)
                      router.refresh()
                      
                      // Refresh received quotes to show the new manual quote
                      if (carrierQuotesHook?.refresh) {
                        await carrierQuotesHook.refresh()
                      }
                      
                      // Refresh carrier cost hook to update margin and profit calculations
                      await carrierCostHook.refreshData()
                      // Refresh historical signals so lane cards reflect rate upsert changes
                      setHistoricalRatesReloadKey(prev => prev + 1)

                      setRetryCount(prev => prev + 1);
                    } catch (error) {
                      console.error('Failed to create manual quote:', error)
                      toast({
                        title: "Error",
                        description: "Failed to create manual quote. Please try again.",
                        variant: "destructive"
                      })
                    }
                  }}
                >
                  {manualQuotesHook.loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Adding...
                    </>
                  ) : (
                    "Add Manual Quote"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Request Availability Dialog */}
        <Dialog
          open={showAvailabilityDialog}
          onOpenChange={(open) => {
            setShowAvailabilityDialog(open)
            if (!open) {
              setAvailabilitySignal(null)
              setAvailabilityCarrierId('')
              setAvailabilityProposedRate('')
              setAvailabilityMessage('')
              setIsSendingAvailabilityRequest(false)
            }
          }}
        >
          <DialogContent className="w-[95vw] max-w-xl p-0 overflow-hidden flex flex-col">
            <DialogHeader className="px-4 sm:px-6 pt-5 pb-2 shrink-0">
              <DialogTitle className="text-xl font-semibold">Request Availability</DialogTitle>
              <DialogDescription className="text-gray-600">
                Send this route to the carrier to confirm if they can complete the shipment at this price or provide an updated quote.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 px-4 sm:px-6">
              {/* Carrier */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Carrier</Label>
                  <div className="relative">
                    <Truck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <div className="h-11 border border-gray-200 rounded-md bg-white pl-10 pr-3 flex items-center text-sm font-medium text-gray-900">
                      {availabilitySignal?.carrierName || '-'}
                    </div>
                  </div>
              </div>

              {/* Current Route */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Current Route</Label>
                <div className="border border-gray-200 rounded-lg p-2.5 bg-gray-50">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <span>
                      {quote?.route?.pickup?.city && quote?.route?.pickup?.state && quote?.route?.delivery?.city && quote?.route?.delivery?.state
                        ? `${quote.route.pickup.city}, ${quote.route.pickup.state} → ${quote.route.delivery.city}, ${quote.route.delivery.state}`
                        : '-'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-gray-600">
                    {quote?.vehicles?.[0]
                      ? `${quote.vehicles[0].year} ${quote.vehicles[0].make} ${quote.vehicles[0].model}${quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}`
                      : ''}
                  </div>
                </div>
              </div>

              {/* Historical Reference */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Historical Reference</Label>
                <div className="border border-blue-100 bg-blue-50 rounded-lg p-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-blue-800 text-sm">$</span>
                        <span className="text-blue-900 font-semibold text-lg">
                          {availabilitySignal ? availabilitySignal.totalRate.toLocaleString() : '-'}
                        </span>
                      </div>
                      {availabilitySignal && (
                        <div className="text-xs text-gray-600">
                          {availabilitySignal.from} → {availabilitySignal.to}
                        </div>
                      )}
                    </div>

                    {availabilitySignal && (
                      <Badge
                        className={
                          availabilitySignal.matchType === 'exact'
                            ? 'bg-green-100 text-green-800'
                            : availabilitySignal.matchType === 'reverse'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                        }
                      >
                        {availabilitySignal.matchType === 'exact'
                          ? 'Exact Match'
                          : availabilitySignal.matchType === 'reverse'
                            ? 'Reverse Route'
                            : 'Near Match'}
                      </Badge>
                    )}
                  </div>

                  {availabilitySignal?.updatedAt && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-gray-700">
                      <Clock className="h-3.5 w-3.5 text-gray-600" />
                      Received {format(new Date(availabilitySignal.updatedAt), 'MMM d, yyyy')}
                    </div>
                  )}
                </div>
              </div>

              {/* Request Controls (same as Request Quote) */}
              <div className="space-y-4 hidden">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-600" />
                  <h3 className="text-sm font-medium text-gray-900">Response Deadline</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="availability-response-deadline">Deadline Date & Time</Label>
                    <Input
                      id="availability-response-deadline"
                      type="datetime-local"
                      value={availabilityRequestDeadline}
                      onChange={(e) => setAvailabilityRequestDeadline(e.target.value)}
                      className="w-full"
                      min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)}
                    />
                    <p className="text-xs text-gray-500">
                      Minimum 1 hour from now. Recommended: 24 hours.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="availability-request-priority">Request Priority</Label>
                    <Select
                      value={availabilityRequestPriority}
                      onValueChange={(value: 'low' | 'normal' | 'high' | 'urgent') =>
                        setAvailabilityRequestPriority(value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">
                          Low (48+ hours)
                        </SelectItem>
                        <SelectItem value="normal">
                          Normal (24+ hours)
                        </SelectItem>
                        <SelectItem value="high">
                          High (24 hours)
                        </SelectItem>
                        <SelectItem value="urgent">
                          Urgent (Same day)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox
                    id="availability-confirm-only"
                    checked={availabilityConfirmOnly}
                    onCheckedChange={(checked) => setAvailabilityConfirmOnly(Boolean(checked))}
                  />
                  <Label htmlFor="availability-confirm-only" className="text-sm">
                    Carrier must confirm the exact proposed rate (no updated quote)
                  </Label>
                </div>
              </div>

              {/* Proposed Rate */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Proposed Rate</Label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</div>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    className="pl-8"
                    value={availabilityProposedRate}
                    onChange={(e) => setAvailabilityProposedRate(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Message to Carrier (optional)</Label>
                <Textarea
                  value={availabilityMessage}
                  onChange={(e) => setAvailabilityMessage(e.target.value)}
                  placeholder="Can you confirm if you can complete this shipment at the rate above? If not, please provide an updated quote."
                  rows={2}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="px-4 sm:px-6 py-3 border-t border-gray-200 bg-white shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button variant="outline" onClick={() => setShowAvailabilityDialog(false)}>
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                disabled={
                  isSendingAvailabilityRequest ||
                  !adminId ||
                  !quote?.id ||
                  !availabilitySignal ||
                  (availabilityCarrierId && carrierRequestStatuses[availabilityCarrierId]?.isAvailabilityRequest) ||
                  !availabilityProposedRate ||
                  Number.isNaN(parseFloat(availabilityProposedRate)) ||
                  parseFloat(availabilityProposedRate) <= 0
                }
                onClick={async () => {
                  if (!adminId || !quote?.id || !availabilitySignal) return

                  // Prefer carrierId from rate API. If missing (null in DB), resolve once by carrierName.
                  let carrierIdToUse = availabilityCarrierId
                  if (!carrierIdToUse && availabilitySignal.carrierName) {
                    const normalized = availabilitySignal.carrierName.trim().toLowerCase()
                    const matchInLoaded = carriersHook.carriers.find(c => c.name?.trim().toLowerCase() === normalized)
                    carrierIdToUse = matchInLoaded?.id || ''

                    if (!carrierIdToUse) {
                      try {
                        const response = await fetch(
                          `/api/admin/carriers?search=${encodeURIComponent(availabilitySignal.carrierName)}&limit=50&status=active`
                        )
                        const data = await response.json()
                        if (data?.success && Array.isArray(data.carriers)) {
                          const exact = (data.carriers as Carrier[]).find(
                            c => c.name?.trim().toLowerCase() === normalized
                          )
                          carrierIdToUse = exact?.id || data.carriers[0]?.id || ''
                        }
                      } catch (e) {
                        console.error('Failed to resolve carrierId for availability request:', e)
                      }
                    }
                  }

                  if (!carrierIdToUse) {
                    toast({
                      title: 'Carrier not found',
                      description: 'Could not resolve the carrier ID for this historical rate signal.',
                      variant: 'destructive',
                    })
                    return
                  }

                  const proposed = parseFloat(availabilityProposedRate)
                  if (!Number.isFinite(proposed) || proposed <= 0) {
                    toast({ title: 'Validation Error', description: 'Please enter a valid proposed rate.', variant: 'destructive' })
                    return
                  }

                  setIsSendingAvailabilityRequest(true)
                  try {
                    const received = availabilitySignal.updatedAt
                      ? format(new Date(availabilitySignal.updatedAt), 'MMM d, yyyy')
                      : ''

                    const matchLabel =
                      availabilitySignal.matchType === 'exact'
                        ? 'Exact Match'
                        : availabilitySignal.matchType === 'reverse'
                          ? 'Reverse Route'
                          : 'Near Match'

                    const defaultMessage =
                      `Can you confirm if you can complete this shipment at the rate above ($${proposed.toLocaleString()})? ` +
                      `If not, please provide an updated quote. ` +
                      `Historical reference: ${availabilitySignal.from} → ${availabilitySignal.to} (${matchLabel}, received ${received}).`

                    const requestConfig = {
                      carrierIds: [carrierIdToUse],
                      requestedAmount: proposed,
                      requestDeadline: new Date(Date.now() + (24 * 3600000)).toISOString(),
                      priority: 'NORMAL' as const,
                      pickupFlexibility: 1,
                      deliveryFlexibility: 1,
                      requestMessage: availabilityMessage.trim() ? availabilityMessage : defaultMessage,
                      internalNotes: '[REQUEST_TYPE:AVAILABILITY_CHECK]',
                      sendByEmail: false,
                    }

                    await carrierRequestsHook.sendRequests(
                      quote.id as any,
                      requestConfig as any,
                      adminId
                    )

                    // Refresh request statuses so the Price Board can show "Availability Sent"
                    if (quote?.id) {
                      const response = await fetch(`/api/admin/carrier-requests?quote_id=${quote.id}`)
                      const data = await response.json()

                      if (data?.success && Array.isArray(data?.data?.requests)) {
                        const statusMap: Record<
                          string,
                          {
                            status: string
                            requestId: string
                            sentAt: string
                            internalNotes?: string | null
                            isAvailabilityRequest?: boolean
                          }
                        > = {}

                        data.data.requests.forEach((request: any) => {
                          statusMap[request.carrier.id] = {
                            status: request.status,
                            requestId: request.requestId,
                            sentAt: request.sentAt,
                            internalNotes: request.internalNotes ?? null,
                            isAvailabilityRequest: request.isAvailabilityRequest
                          }
                        })

                        setCarrierRequestStatuses(statusMap)
                      }
                    }

                    setShowAvailabilityDialog(false)
                  } catch (e) {
                    console.error('Error sending availability request:', e)
                    toast({ title: 'Error', description: 'Failed to send availability request.', variant: 'destructive' })
                  } finally {
                    setIsSendingAvailabilityRequest(false)
                  }
                }}
              >
                {isSendingAvailabilityRequest ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Availability Request
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Follow-up Email Dialog */}
        <Dialog open={showFollowUpDialog} onOpenChange={setShowFollowUpDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Send Follow-up Email</DialogTitle>
              <DialogDescription>
                Send follow-up emails to carriers who haven't responded to quote requests
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {/* Recipients */}
              <div>
                <Label>Recipients ({selectedCarriers.length} selected)</Label>
                <div className="mt-2 space-y-2">
                  {selectedCarriers.map((carrierId) => {
                    const carrier = carrierPreferences.find(c => c.carrierId === carrierId)
                    return carrier ? (
                      <div key={carrierId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{carrier.carrierName}</p>
                          <p className="text-sm text-gray-500">{carrier.contactEmail}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCarrierSelection(carrierId)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null
                  })}
                </div>
              </div>

              {/* Email Template Selection */}
              <div>
                <Label htmlFor="email-template">Email Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template" />
                  </SelectTrigger>
                  <SelectContent>
                    {emailTemplates.filter(t => t.category === 'follow_up').map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Email Subject */}
              <div>
                <Label htmlFor="email-subject">Subject</Label>
                <Input
                  id="email-subject"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Follow-up: Quote Request - {quote.id}"
                />
              </div>

              {/* Email Body */}
              <div>
                <Label htmlFor="email-body">Message</Label>
                <Textarea
                  id="email-body"
                  value={customEmailBody}
                  onChange={(e) => setCustomEmailBody(e.target.value)}
                  placeholder="Enter your follow-up message..."
                  rows={6}
                  className="mt-2"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button variant="outline" onClick={() => setShowFollowUpDialog(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={handleSendFollowUp}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Follow-up ({selectedCarriers.length})
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Enhanced Follow-up Modal */}
        <Dialog open={showFollowUpModal} onOpenChange={setShowFollowUpModal}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Send Follow-up to {selectedCarrierForFollowUp?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="followUpTemplate">Template</Label>
                <Select
                  value={followUpData.template}
                  onValueChange={(value) =>
                    setFollowUpData({
                      ...followUpData,
                      template: value,
                      message: getFollowUpTemplate(value, selectedCarrierForFollowUp!, quote),
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard Follow-up</SelectItem>
                    <SelectItem value="urgent">Urgent Follow-up</SelectItem>
                    <SelectItem value="friendly">Friendly Reminder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="followUpSubject">Subject</Label>
                <Input
                  id="followUpSubject"
                  value={followUpData.subject}
                  onChange={(e) => setFollowUpData({ ...followUpData, subject: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="followUpMessage">Message</Label>
                <Textarea
                  id="followUpMessage"
                  value={followUpData.message}
                  onChange={(e) => setFollowUpData({ ...followUpData, message: e.target.value })}
                  rows={8}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowFollowUpModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSendFollowUpToCarrier} className="bg-blue-600 hover:bg-blue-700">
                  <Send className="h-4 w-4 mr-2" />
                  Send Follow-up
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Carrier Preferences Dialog */}
        <Dialog open={showCarrierPreferencesDialog} onOpenChange={setShowCarrierPreferencesDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Manage Carrier Preferences</DialogTitle>
              <DialogDescription>
                Configure preferred carriers, margins, and performance tracking
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="text-center py-8">
                <Building className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">Carrier preferences management coming soon</p>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Enhanced Send Request Dialog with Manual Deadline Control */}
        <Dialog open={showSendRequestDialog} onOpenChange={setShowSendRequestDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-blue-600" />
                Send Quote Requests
              </DialogTitle>
              <DialogDescription>
                Configure request parameters and response deadlines for {selectedCarriers.length} selected carrier{selectedCarriers.length !== 1 ? 's' : ''}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Carrier Selection */}
              <div className="space-y-4 hidden">
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-gray-600" />
                  <h3 className="text-sm font-medium text-gray-900">Select Carriers</h3>
                </div>

                {/* Carrier Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search carriers by name, location, or specialty..."
                    value={carrierSearchTerm}
                    onChange={(e) => handleCarrierSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Available Carriers List */}
                <div className="border border-gray-200 rounded-lg max-h-64 overflow-y-auto">
                  <div className="divide-y divide-gray-100">
                    {carriersHook.loading ? (
                      <div className="p-4 text-center text-gray-500">
                        <RefreshCw className="h-4 w-4 animate-spin mx-auto mb-2" />
                        Loading carriers...
                      </div>
                    ) : filteredAndSortedCarriers.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No carriers found matching your search
                      </div>
                    ) : (
                      filteredAndSortedCarriers.slice(0, 10).map((carrier) => {
                        const isSelected = selectedCarriers.includes(carrier.id)
                        return (
                          <div
                            key={carrier.id}
                            className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${isSelected ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                              }`}
                            onClick={() => handleCarrierSelection(carrier.id)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium text-sm text-gray-900">{carrier.name}</h4>
                                  {carrier.preferred && (
                                    <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                                      <Star className="h-3 w-3 mr-1" />
                                      Preferred
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                    <span>{carrier.rating || 'N/A'}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <TrendingUp className="h-3 w-3 text-green-500" />
                                    <span>{carrier.onTimeRate || 0}%</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3 text-blue-500" />
                                    <span>{carrier.location || 'N/A'}</span>
                                  </div>
                                </div>
                              </div>
                              <Checkbox
                                checked={isSelected}
                                onChange={() => { }} // Handled by onClick above
                                className="ml-2"
                              />
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Quick Selection Actions */}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedCarriers(carriersHook.carriers.filter(c => c.preferred).map(c => c.id))}
                    className="text-xs"
                  >
                    Select Preferred ({carriersHook.carriers.filter(c => c.preferred).length})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedCarriers([])}
                    className="text-xs"
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>

              {/* Selected Carriers Summary */}
              {selectedCarriers.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">
                      Selected Carriers ({selectedCarriers.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedCarriers.map((carrierId) => {
                      const carrier = carriersHook.carriers.find(c => c.id === carrierId)
                      return (
                        <Badge
                          key={carrierId}
                          variant="outline"
                          className="bg-white border-blue-300 text-blue-800"
                        >
                          {carrier?.name || carrierId}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCarrierSelection(carrierId)
                            }}
                            className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Response Deadline Configuration */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-600" />
                  <h3 className="text-sm font-medium text-gray-900">Response Deadline</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="response-deadline">Deadline Date & Time</Label>
                    <Input
                      id="response-deadline"
                      type="datetime-local"
                      value={requestDeadline}
                      onChange={(e) => setRequestDeadline(e.target.value)}
                      className="w-full"
                      min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)} // Minimum 1 hour from now
                    />
                    <p className="text-xs text-gray-500">
                      Minimum 1 hour from now. Recommended: 24-48 hours for best response rates.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="request-priority">Request Priority</Label>
                    <Select value={requestPriority} onValueChange={(value: 'standard' | 'urgent' | 'rush') => setRequestPriority(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            Low (48+ hours)
                          </div>
                        </SelectItem>
                        <SelectItem value="normal">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            Normal (24+ hours)
                          </div>
                        </SelectItem>
                        <SelectItem value="high">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                            High (24 hours)
                          </div>
                        </SelectItem>
                        <SelectItem value="urgent">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            Urgent (Same day)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Quick Deadline Presets */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">Quick Presets</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: '6 Hours', hours: 6, priority: 'urgent' },
                    { label: '24 Hours', hours: 24, priority: 'high' },
                    { label: '48 Hours', hours: 48, priority: 'normal' },
                    { label: '72 Hours', hours: 72, priority: 'low' }
                  ].map((preset) => (
                    <Button
                      key={preset.label}
                      variant="outline"
                      size="sm"
                      className="justify-center"
                      onClick={() => {
                        const deadlineDate = new Date(Date.now() + (preset.hours * 3600000))
                        setRequestDeadline(deadlineDate.toISOString().slice(0, 16))
                        setRequestPriority(
                          preset.priority as "urgent" | "high" | "normal" | "low"
                        );
                      }}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Bonus Incentive Option */}
              <div className="space-y-3 border-t border-gray-200 pt-4">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-yellow-500" />
                  <h3 className="text-sm font-medium text-gray-900">Incentives (Optional)</h3>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="bonus-incentive"
                    checked={includeBonusIncentive}
                    onCheckedChange={(checked) => setIncludeBonusIncentive(checked as boolean)}
                  />
                  <Label htmlFor="bonus-incentive" className="text-sm">
                    Include bonus incentive for quick response
                  </Label>
                </div>

                {includeBonusIncentive && (
                  <div className="ml-6 space-y-2">
                    <Label htmlFor="bonus-amount">Bonus Amount ($)</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="bonus-amount"
                        type="number"
                        placeholder="50"
                        value={bonusAmount}
                        onChange={(e) => setBonusAmount(e.target.value)}
                        className="w-32"
                        min="10"
                        max="500"
                      />
                      <span className="text-sm text-gray-500">for responses within deadline</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Additional Notes */}
              <div className="space-y-2">
                <Label htmlFor="request-notes">Additional Notes</Label>
                <Textarea
                  id="request-notes"
                  placeholder="Add any special instructions, route details, or requirements for carriers..."
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  className="min-h-20 resize-y"
                />
                <p className="text-xs text-gray-500">
                  Include pickup/delivery requirements, vehicle specifics, or timeline constraints
                </p>
              </div>

              {/* Request Summary */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Request Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Recipients:</span>
                    <span className="font-medium">{selectedCarriers.length} carriers</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Response Deadline:</span>
                    <span className="font-medium">
                      {requestDeadline ?
                        new Date(requestDeadline).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit'
                        }) :
                        '--'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Priority:</span>
                    <Badge className={`text-xs ${requestPriority === 'rush' ? 'bg-red-100 text-red-800' :
                      requestPriority === 'urgent' ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                      {requestPriority.charAt(0).toUpperCase() + requestPriority.slice(1)}
                    </Badge>
                  </div>
                  {includeBonusIncentive && bonusAmount && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bonus Incentive:</span>
                      <span className="font-medium text-green-600">${bonusAmount}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSendRequestDialog(false)
                  // Reset form
                  setRequestDeadline('')
                  setRequestPriority('standard')
                  setRequestNotes('')
                  setIncludeBonusIncentive(false)
                  setBonusAmount('')
                }}
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                disabled={
                  !requestDeadline ||
                  isSendingQuoteRequests ||
                  selectedCarriers.length === 0 ||
                  selectedCarriers.length > MAX_CARRIER_REQUESTS_PER_SEND
                }
                onClick={async () => {
                  if (isSendingQuoteRequests) return

                  if (selectedCarriers.length > MAX_CARRIER_REQUESTS_PER_SEND) {
                    toast({
                      title: "Too many carriers",
                      description: `You can send quote request emails to at most ${MAX_CARRIER_REQUESTS_PER_SEND} carriers at a time. You selected ${selectedCarriers.length}.`,
                      variant: "destructive",
                    })
                    return
                  }

                  setIsSendingQuoteRequests(true)
                  try {
                    if (!quote?.id) return

                    // Check if user is authenticated
                    if (!adminId) {
                      toast({
                        title: "Authentication required",
                        description: "Please log in to send requests.",
                        variant: "destructive",
                      })
                      return
                    }

                    const requestConfig = {
                      carrierIds: selectedCarriers,
                      requestDeadline: requestDeadline ? new Date(requestDeadline).toISOString() : undefined,
                      priority: requestPriority.toUpperCase() as 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT',
                      requestMessage: requestNotes,
                      pickupFlexibility: 1, // Default flexibility
                      deliveryFlexibility: 1
                    }

                    console.log(requestConfig, 'requestConfig', quote.id, adminId)

                    await carrierRequestsHook.sendRequests(parseInt(quote.id), requestConfig, adminId)

                    setShowSendRequestDialog(false)
                    setSelectedCarriers([])
                    // Reset form
                    setRequestDeadline('')
                    setRequestPriority('standard')
                    setRequestNotes('')
                    setIncludeBonusIncentive(false)
                    setBonusAmount('')
                  } catch (error) {
                    console.error('Failed to send requests:', error)
                  } finally {
                    setIsSendingQuoteRequests(false)
                  }
                }}
              >
                {isSendingQuoteRequests ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 mr-2 border-b-2 border-white"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Requests ({selectedCarriers.length})
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Manual Quote Response Dialog */}
        <Dialog open={showCreateQuoteResponseModal} onOpenChange={setShowCreateQuoteResponseModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Send Quote to Received Quotes</DialogTitle>
              <DialogDescription>
                Enter the carrier's quote details to move this request to the Received Quotes section where you can compare and select quotes.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Pricing Information */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Pricing Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="carrierAmount">Carrier Amount ($)</Label>
                    <Input
                      id="carrierAmount"
                      type="number"
                      placeholder="1500.00"
                      value={quoteResponseData.carrierAmount}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, carrierAmount: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="customerAmount">Customer Amount ($)</Label>
                    <Input
                      id="customerAmount"
                      type="number"
                      placeholder="1800.00"
                      value={quoteResponseData.customerAmount}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, customerAmount: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Margin Calculation Display */}
                {quoteResponseData.carrierAmount && quoteResponseData.customerAmount && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-blue-700">Margin:</span>
                      <span className="font-semibold text-blue-900">
                        ${(parseFloat(quoteResponseData.customerAmount) - parseFloat(quoteResponseData.carrierAmount)).toFixed(2)}
                        ({((parseFloat(quoteResponseData.customerAmount) - parseFloat(quoteResponseData.carrierAmount)) / parseFloat(quoteResponseData.carrierAmount) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Delivery Information */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Delivery Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="estimatedDeliveryDate">Delivery Date</Label>
                    <Input
                      id="estimatedDeliveryDate"
                      type="date"
                      value={quoteResponseData.estimatedDeliveryDate}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, estimatedDeliveryDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="transitDays">Transit Time</Label>
                    <div className="relative">
                      <Input
                        id="transitDays"
                        type="text"
                        placeholder="e.g., 3 or 2-3"
                        value={quoteResponseData.transitDays}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (validateTransitTime(value)) {
                            setQuoteResponseData(prev => ({ ...prev, transitDays: value }));
                          }
                        }}
                        className="pr-12 h-11"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <span className="text-gray-500 text-sm">days</span>
                      </div>
                    </div>
                    {quoteResponseData.transitDays && !validateTransitTime(quoteResponseData.transitDays) && (
                      <p className="text-red-500 text-sm">
                        Please enter a valid format (e.g., 3 or 2-3)
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Terms & Conditions</h4>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="paymentTerms">Payment Terms</Label>
                    <Input
                      id="paymentTerms"
                      placeholder="Net 30 days"
                      value={quoteResponseData.paymentTerms}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, paymentTerms: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="validUntil">Quote Valid Until</Label>
                    <Input
                      id="validUntil"
                      type="date"
                      value={quoteResponseData.validUntil}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, validUntil: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* Response Message */}
              <div>
                <Label htmlFor="responseMessage">Carrier Response Message</Label>
                <Textarea
                  id="responseMessage"
                  placeholder="Enter the carrier's response message or any special notes from their quote..."
                  value={quoteResponseData.responseMessage}
                  onChange={(e) => setQuoteResponseData(prev => ({ ...prev, responseMessage: e.target.value }))}
                  rows={3}
                />
              </div>

              {/* Admin Notes */}
              <div>
                <Label htmlFor="adminNotes">Internal Notes</Label>
                <Textarea
                  id="adminNotes"
                  placeholder="Add internal notes for this quote response..."
                  value={quoteResponseData.adminNotes}
                  onChange={(e) => setQuoteResponseData(prev => ({ ...prev, adminNotes: e.target.value }))}
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowCreateQuoteResponseModal(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitQuoteResponse}
                disabled={!quoteResponseData.carrierAmount || !quoteResponseData.customerAmount || isSubmittingQuoteResponse}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isSubmittingQuoteResponse ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 mr-2 border-b-2 border-white"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Send to Received Quotes
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Received Quote Modal */}
        <Dialog open={showEditQuoteModal} onOpenChange={setShowEditQuoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Quote Information</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="customerPrice">Customer Price ($)</Label>
                <Input
                  id="customerPrice"
                  type="number"
                  value={editQuoteData.customerPrice || ""}
                  onChange={(e) =>
                    setEditQuoteData({ ...editQuoteData, customerPrice: Number.parseFloat(e.target.value) || 0 })
                  }
                  placeholder="Enter customer price"
                />
              </div>
              <div>
                <Label htmlFor="validUntil">Valid Until</Label>
                <Input
                  type="date"
                  value={editQuoteData.validUntil && isValid(editQuoteData.validUntil) ? format(editQuoteData.validUntil, "yyyy-MM-dd") : ""}
                  onChange={(e) => {
                    const date = e.target.value ? new Date(e.target.value) : null
                    setEditQuoteData({ ...editQuoteData, validUntil: date })
                  }}
                  className="w-full"
                  placeholder="Optional - Leave empty for no expiration"
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowEditQuoteModal(false)} disabled={isLoading}>
                  Cancel
                </Button>
                <Button onClick={handleEditQuote} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Received Quote Confirmation Modal */}
        <Dialog
          open={showDeleteReceivedQuoteDialog}
          onOpenChange={(open) => {
            if (deletingReceivedQuoteId) return
            setShowDeleteReceivedQuoteDialog(open)
            if (!open) {
              setPendingDeleteReceivedQuote(null)
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Received Quote</DialogTitle>
              <DialogDescription>
                Delete received quote from{" "}
                <span className="font-medium text-gray-900">
                  {pendingDeleteReceivedQuote?.carrier?.name || pendingDeleteReceivedQuote?.carrierName || "this carrier"}
                </span>
                ?
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              This will also delete associated rates created with this quote.
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteReceivedQuoteDialog(false)
                  setPendingDeleteReceivedQuote(null)
                }}
                disabled={!!deletingReceivedQuoteId}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmDeleteReceivedQuote}
                disabled={!!deletingReceivedQuoteId}
              >
                {deletingReceivedQuoteId ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Quote"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Received Quote Modal */}
        <Dialog open={showEditReceivedQuoteModal} onOpenChange={setShowEditReceivedQuoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Received Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="editQuoteAmount">Quote Amount ($)</Label>
                <Input
                  id="editQuoteAmount"
                  type="number"
                  value={editReceivedQuoteData.quoteAmount || ""}
                  onChange={(e) =>
                    setEditReceivedQuoteData({
                      ...editReceivedQuoteData,
                      quoteAmount: Number.parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="Enter quote amount"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="editIncludeFuel"
                  type="checkbox"
                  checked={editReceivedQuoteData.includeFuelSurcharge}
                  onChange={(e) =>
                    setEditReceivedQuoteData({
                      ...editReceivedQuoteData,
                      includeFuelSurcharge: e.target.checked,
                      fuelSurchargePercent: e.target.checked ? 0 : editReceivedQuoteData.fuelSurchargePercent,
                    })
                  }
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="editIncludeFuel" className="text-sm cursor-pointer">
                  Include fuel in amount (no separate surcharge)
                </Label>
              </div>
              {!editReceivedQuoteData.includeFuelSurcharge && (
                <div>
                  <Label htmlFor="editFuelPercent">Fuel Surcharge (%)</Label>
                  <Input
                    id="editFuelPercent"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editReceivedQuoteData.fuelSurchargePercent || ""}
                    onChange={(e) =>
                      setEditReceivedQuoteData({
                        ...editReceivedQuoteData,
                        fuelSurchargePercent: Number.parseFloat(e.target.value) || 0,
                      })
                    }
                    placeholder="Enter fuel surcharge %"
                  />
                </div>
              )}
              <div className="rounded-md bg-gray-50 p-3 text-sm text-gray-700">
                <div>
                  Base: ${Number(editReceivedQuoteData.quoteAmount || 0).toLocaleString()} • Fuel: {editReceivedQuoteData.includeFuelSurcharge ? 0 : Number(editReceivedQuoteData.fuelSurchargePercent || 0)}%
                </div>
                <div className="font-medium mt-1">
                  Total: $
                  {(
                    editReceivedQuoteData.includeFuelSurcharge
                      ? Math.round(Number(editReceivedQuoteData.quoteAmount || 0) * 100) / 100
                      : Math.round(Number(editReceivedQuoteData.quoteAmount || 0) * (1 + Number(editReceivedQuoteData.fuelSurchargePercent || 0) / 100) * 100) / 100
                  ).toLocaleString()}
                </div>
              </div>
              <div>
                <Label htmlFor="editTransitDays">Transit Time</Label>
                <div className="relative">
                  <Input
                    id="editTransitDays"
                    type="text"
                    value={editReceivedQuoteData.transitDays?.toString() || ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (validateTransitTime(value)) {
                        setEditReceivedQuoteData({
                          ...editReceivedQuoteData,
                          transitDays: value,
                        });
                      }
                    }}
                    placeholder="e.g., 3 or 2-3"
                    className="pr-12 h-11"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <span className="text-gray-500 text-sm">days</span>
                  </div>
                </div>
                {editReceivedQuoteData.transitDays && !validateTransitTime(editReceivedQuoteData.transitDays.toString()) && (
                  <p className="text-red-500 text-sm">
                    Please enter a valid format (e.g., 3 or 2-3)
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="editValidUntil">Valid Until</Label>
                <Input
                  id="editValidUntil"
                  type="date"
                  value={editReceivedQuoteData.validUntil}
                  onChange={(e) => setEditReceivedQuoteData({ ...editReceivedQuoteData, validUntil: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="editNotes">Notes</Label>
                <Textarea
                  id="editNotes"
                  value={editReceivedQuoteData.notes}
                  onChange={(e) => setEditReceivedQuoteData({ ...editReceivedQuoteData, notes: e.target.value })}
                  placeholder="Add notes about this quote edit..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowEditReceivedQuoteModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEditedQuote}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isSavingEditedQuote}
                >
                  {isSavingEditedQuote ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showHistoricalRateEditModal} onOpenChange={setShowHistoricalRateEditModal}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit Historical Rate</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="rounded-md bg-gray-50 p-3 text-sm text-gray-700 space-y-1">
                <div><span className="font-medium">Carrier:</span> {editingHistoricalRateSignal?.carrierName || "N/A"}</div>
                <div><span className="font-medium">Route:</span> {editingHistoricalRateSignal?.from || "N/A"} → {editingHistoricalRateSignal?.to || "N/A"}</div>
                <div><span className="font-medium">Vehicle:</span> {editingHistoricalRateSignal?.vehicleType || "N/A"}</div>
                <div><span className="font-medium">Equipment:</span> {editingHistoricalRateSignal?.equipmentType || "N/A"}</div>
              </div>

              <div>
                <Label htmlFor="historicalBaseRate">Base Rate ($)</Label>
                <Input
                  id="historicalBaseRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={historicalRateEditData.baseRate || ""}
                  onChange={(e) => {
                    const baseRate = Number.parseFloat(e.target.value) || 0
                    const totalRate = Math.round(baseRate * (1 + Number(historicalRateEditData.fuelSurchargePercent || 0) / 100) * 100) / 100
                    setHistoricalRateEditData((prev) => ({
                      ...prev,
                      baseRate,
                      totalRate,
                    }))
                  }}
                />
              </div>

              <div>
                <Label htmlFor="historicalFuelRate">Fuel Surcharge (%)</Label>
                <Input
                  id="historicalFuelRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={historicalRateEditData.fuelSurchargePercent || ""}
                  onChange={(e) => {
                    const fuelSurchargePercent = Number.parseFloat(e.target.value) || 0
                    const totalRate = Math.round(Number(historicalRateEditData.baseRate || 0) * (1 + fuelSurchargePercent / 100) * 100) / 100
                    setHistoricalRateEditData((prev) => ({
                      ...prev,
                      fuelSurchargePercent,
                      totalRate,
                    }))
                  }}
                />
              </div>

              <div className="rounded-md border border-gray-200 p-3 text-sm">
                <div className="text-gray-700">Computed Total Rate</div>
                <div className="mt-1 text-lg font-semibold text-gray-900">
                  ${Number(historicalRateEditData.totalRate || 0).toLocaleString()}
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowHistoricalRateEditModal(false)
                    setEditingHistoricalRateSignal(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveHistoricalRateEdit}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isSavingHistoricalRateEdit}
                >
                  {isSavingHistoricalRateEdit ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Historical Rate"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Quote Requests Success Modal */}
        <Dialog open={showQuoteRequestsSuccessModal} onOpenChange={setShowQuoteRequestsSuccessModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Quote Requests Sent
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-gray-600 mb-4">
                Quote requests have been sent to {sentCarrierNames.length} carrier{sentCarrierNames.length !== 1 ? 's' : ''}:
              </p>
              <div className="bg-gray-50 rounded-lg p-3 mb-4">
                <ul className="space-y-1">
                  {sentCarrierNames.map((carrierName, index) => (
                    <li key={index} className="flex items-center text-sm text-gray-700">
                      <span className="w-2 h-2 bg-blue-600 rounded-full mr-3"></span>
                      {carrierName}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-sm text-gray-500">
                You'll be notified when carriers respond with their quotes.
              </p>
            </div>
            <DialogFooter>
              <Button
                onClick={() => setShowQuoteRequestsSuccessModal(false)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                Got it
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Send Quote Confirmation Modal */}
        <Dialog open={showSendQuoteConfirmation} onOpenChange={setShowSendQuoteConfirmation}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Send Quote to Customer</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Quote Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Customer:</span>
                    <span className="text-blue-900 font-medium">{quote?.customer?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Quote Amount:</span>
                    <span className="text-blue-900 font-medium">${quote?.pricing?.totalPrice?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Valid Until:</span>
                    <span className="text-blue-900 font-medium">{quote?.pricing?.validUntil || "No expiry set"}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="sendQuoteNotifyEmail"
                  checked={sendQuoteNotifyEmail}
                  onChange={(e) => setSendQuoteNotifyEmail(e.target.checked)}
                  disabled={isSendingQuote}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="sendQuoteNotifyEmail" className="text-sm text-gray-700">
                  Send email notification to customer
                </Label>
              </div>
              <p className="text-sm text-gray-600">The quote will be sent to {quote?.customer?.email} and the status will be updated to "Awaiting Response".</p>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowSendQuoteConfirmation(false)} disabled={isSendingQuote}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmSendQuote} className="bg-blue-600 hover:bg-blue-700" disabled={isSendingQuote}>
                  {isSendingQuote ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Quote
                    </>
                  )}
                </Button>
              </div>
            </div>

          </DialogContent>
        </Dialog>

        {/* Accept Quote Modal */}
        <Dialog open={showAcceptQuoteModal} onOpenChange={setShowAcceptQuoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Accept Quote (Admin Override)</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-2">Quote Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-700">Quote Amount:</span>
                    <span className="text-green-900 font-medium">${quote?.pricing?.totalPrice?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Carrier:</span>
                    <span className="text-green-900 font-medium">{getSelectedCarrierName()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Margin:</span>
                    <span className="text-green-900 font-medium">
                      {quote?.pricing?.totalPrice && carrierCost > 0
                        ? `${calculateMarginPercentage(quote.pricing.totalPrice, carrierCost)}%`
                        : "Manual Quote"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="notifyEmail"
                    checked={acceptQuoteData.notifyEmail}
                    onChange={(e) => setAcceptQuoteData({ ...acceptQuoteData, notifyEmail: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="notifyEmail" className="text-sm">
                    Send confirmation email to customer
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowAcceptQuoteModal(false)} disabled={isAcceptingQuote}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmAcceptQuote} className="bg-green-600 hover:bg-green-700" disabled={isAcceptingQuote}>
                  {isAcceptingQuote ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Accepting...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Accept Quote
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Decline Quote Modal */}
        <Dialog open={showDeclineQuoteModal} onOpenChange={setShowDeclineQuoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Decline Quote (Admin Override)</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="declineReason">Reason for Decline</Label>
                <Select
                  value={declineQuoteData.reason}
                  onValueChange={(value) => setDeclineQuoteData({ ...declineQuoteData, reason: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select reason..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price_too_high">Price too high</SelectItem>
                    <SelectItem value="timeline_too_long">Timeline too long</SelectItem>
                    <SelectItem value="found_alternative">Found alternative carrier</SelectItem>
                    <SelectItem value="customer_cancelled">Customer cancelled</SelectItem>
                    <SelectItem value="admin_override">Admin override</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="declineNotes">Additional Notes</Label>
                <Textarea
                  id="declineNotes"
                  value={declineQuoteData.notes}
                  onChange={(e) => setDeclineQuoteData({ ...declineQuoteData, notes: e.target.value })}
                  placeholder="Add any additional notes..."
                  rows={3}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="declineNotifyEmail"
                    checked={declineQuoteData.notifyEmail}
                    onChange={(e) => setDeclineQuoteData({ ...declineQuoteData, notifyEmail: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="declineNotifyEmail" className="text-sm">
                    Send notification email to customer
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="offerReQuote"
                    checked={declineQuoteData.offerReQuote}
                    onChange={(e) => setDeclineQuoteData({ ...declineQuoteData, offerReQuote: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="offerReQuote" className="text-sm">
                    Offer to re-quote with different parameters
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowDeclineQuoteModal(false)} disabled={isDecliningQuote}>
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmDeclineQuote}
                  className="bg-red-600 hover:bg-red-700 text-white border-red-600"
                  disabled={isDecliningQuote}
                >
                  {isDecliningQuote ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Declining...
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Decline Quote
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog
          open={showChangeCustomerModal}
          onOpenChange={(open) => {
            setShowChangeCustomerModal(open)
            if (!open) setSelectedContactUserId(null)
          }}
        >
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Change Customer</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-gray-600">
                Reassign this quote&apos;s customer contact. This updates the organization and contact
                on the quote, all related orders, and their invoices — no other data is changed.
              </p>
              {quote && (
                <div className="rounded-md border bg-gray-50 p-3 text-sm">
                  <p className="font-medium text-gray-700">Current customer</p>
                  <p className="text-gray-900">{quote.customer.name}</p>
                  <p className="text-gray-600">{getCustomerContactName(quote)}</p>
                </div>
              )}
              <OrganizationContactPicker
                key={changeCustomerPickerKey}
                selectedContactUserId={selectedContactUserId}
                onContactUserIdChange={setSelectedContactUserId}
                disabled={isChangingCustomer}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowChangeCustomerModal(false)
                    setSelectedContactUserId(null)
                  }}
                  disabled={isChangingCustomer}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmChangeCustomer}
                  disabled={!selectedContactUserId || isChangingCustomer}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isChangingCustomer ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Customer"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </DashboardLayout>
  )
}