"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import RouteMap from "@/components/ui/route-map"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Plus,
  MessageCircle,
  Download,
  Package,
  FileText,
  Phone,
  Mail,
  Map,
  Search,
  Send,
  Users,
  User,
  CalendarIcon,
  Star,
  Share,
  Truck,
  AlertCircle,
  Edit3,
  StarIcon,
  Edit,
} from "lucide-react"
import { format } from "date-fns"

interface Quote {
  id: string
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
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin: string
    condition: string
    transportType: string
  }>
  pricing?: {
    pricePerVehicle: number
    totalPrice: number
    validUntil: string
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
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  assignedVA: string
  priority: "low" | "medium" | "high" | "urgent"
  specialRequirements?: string[]
  orderId?: string
  isManualQuote?: boolean
}

interface Carrier {
  id: string
  name: string
  dotNumber: string
  contactPerson: string
  contactPhone: string
  contactEmail: string
  performanceRate: number
  loadCount: number
  responseTime: string
  lastQuote?: {
    amount: number
    date: string
  }
  requestStatus: "not_contacted" | "sent" | "responded" | "expired" | "follow_up_sent"
  requestTime?: string
  followUpCount?: number
  lastFollowUp?: string
  isFavorite?: boolean
  isRecommended?: boolean
  coverage: string[]
  activeLoads: number
}

interface ReceivedQuote {
  id: string
  carrierId: string
  carrierName: string
  quoteAmount: number
  originalAmount?: number
  transitTime: string
  transitDays: number
  receivedTime: string
  rating: number
  onTimeRate: number
  isEdited: boolean
  editReason?: string
  notes?: string
  indicators: string[]
}

interface ManualQuoteData {
  carrierId: string
  carrierName: string
  quoteAmount: number
  transitTime: string
  notes?: string
}

interface EditQuoteData {
  customerPrice: number
  validUntil: Date | undefined
}

interface EditReceivedQuoteData {
  quoteAmount: number
  transitDays: number
  notes: string
}

// Enhanced sample data - QT-2025-001234 is now properly a "New Request"
const sampleQuoteData: Record<string, Quote> = {
  "QT-2025-001234": {
    id: "QT-2025-001234",
    customer: {
      id: "CUST-001",
      name: "Premium Auto Dealership",
      contact: "John Smith",
      phone: "(416) 555-0123",
      email: "john@premiumauto.com",
    },
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      distance: "4,400 km",
      pickup: {
        address: "123 Main St, Toronto, ON M5V 3A8",
        date: "2025-01-15",
        contact: "John Smith",
        phone: "(416) 555-0123",
      },
      delivery: {
        address: "456 Oak Ave, Vancouver, BC V6B 1A1",
        date: "2025-01-20",
        contact: "Jane Doe",
        phone: "(604) 555-0456",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "BMW",
        model: "X5",
        vin: "5UXCR6C0XL9123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    status: "new_request",
    statusLabel: "New Request",
    requestDate: "2025-01-10",
    assignedVA: "Maria Rodriguez",
    priority: "high",
    specialRequirements: ["Enclosed Transport", "Door-to-Door", "Insurance Required"],
  },
  "QT-2025-001235": {
    id: "QT-2025-001235",
    customer: {
      id: "CUST-002",
      name: "Metro Motors",
      contact: "Sarah Wilson",
      phone: "(514) 555-0789",
      email: "sarah@metromotors.com",
    },
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      distance: "3,500 km",
      pickup: {
        address: "789 Rue Saint-Denis, Montreal, QC H2X 3L4",
        date: "2025-01-18",
        contact: "Pierre Dubois",
        phone: "(514) 555-0789",
      },
      delivery: {
        address: "321 17th Ave SW, Calgary, AB T2S 0A1",
        date: "2025-01-25",
        contact: "Sarah Wilson",
        phone: "(403) 555-0321",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "BMW",
        model: "X5",
        vin: "5UXCR6C0XL9123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    status: "sourcing_rates",
    statusLabel: "Sourcing Rates",
    requestDate: "2025-01-09",
    assignedVA: "David Kim",
    priority: "medium",
    specialRequirements: ["Enclosed Transport", "Expedited Delivery"],
  },
  "QT-2025-001240": {
    id: "QT-2025-001240",
    customer: {
      id: "CUST-006",
      name: "Luxury Auto Gallery",
      contact: "Amanda Foster",
      phone: "(778) 555-0888",
      email: "amanda@luxuryauto.com",
    },
    route: {
      from: "Vancouver, BC",
      to: "Montreal, QC",
      distance: "4,600 km",
      pickup: {
        address: "888 Robson St, Vancouver, BC V6Z 2E7",
        date: "2025-01-16",
        contact: "Amanda Foster",
        phone: "(778) 555-0888",
      },
      delivery: {
        address: "777 Sherbrooke St, Montreal, QC H3A 0E9",
        date: "2025-01-22",
        contact: "Marc Dubois",
        phone: "(514) 555-0777",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "Porsche",
        model: "911 Turbo",
        vin: "WP0AB2A99PS123456",
        condition: "running",
        transportType: "enclosed",
      },
      {
        id: "2",
        year: "2024",
        make: "BMW",
        model: "M4 Competition",
        vin: "WBS8M9C09PC123457",
        condition: "running",
        transportType: "enclosed",
      },
      {
        id: "3",
        year: "2023",
        make: "Mercedes-AMG",
        model: "GT 63 S",
        vin: "WDDYJ7JA5PA123458",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 2850,
      totalPrice: 8550,
      validUntil: "2025-01-18",
      margin: 32,
      carrierCost: 5814,
    },
    status: "ready_for_review",
    statusLabel: "Ready for Review",
    requestDate: "2025-01-08",
    responseDate: "2025-01-10",
    assignedVA: "Operations Manager",
    priority: "high",
    specialRequirements: ["Enclosed Transport", "White Glove Service", "High-Value Vehicle"],
  },
  "QT-2025-001236": {
    id: "QT-2025-001236",
    customer: {
      id: "CUST-003",
      name: "Premium Auto Group",
      contact: "Mike Johnson",
      phone: "(902) 555-0555",
      email: "mike@premiumauto.com",
    },
    route: {
      from: "Halifax, NS",
      to: "Winnipeg, MB",
      distance: "2,800 km",
      pickup: {
        address: "555 Spring Garden Rd, Halifax, NS B3J 3R4",
        date: "2025-01-12",
        contact: "Mike Johnson",
        phone: "(902) 555-0555",
      },
      delivery: {
        address: "888 Portage Ave, Winnipeg, MB R3G 0P1",
        date: "2025-01-18",
        contact: "Lisa Chen",
        phone: "(204) 555-0888",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2023",
        make: "Ford",
        model: "F-150",
        vin: "1FTFW1E50NFA12345",
        condition: "running",
        transportType: "open",
      },
    ],
    pricing: {
      pricePerVehicle: 1650,
      totalPrice: 1650,
      validUntil: "2025-01-15",
      margin: 18,
      carrierCost: 1353,
    },
    status: "sent_to_customer",
    statusLabel: "Awaiting Response",
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    assignedVA: "Sarah Johnson",
    priority: "low",
    specialRequirements: ["Standard Transport"],
  },
  "QT-2025-001237": {
    id: "QT-2025-001237",
    customer: {
      id: "CUST-004",
      name: "Elite Auto Sales",
      contact: "Robert Chen",
      phone: "(604) 555-0777",
      email: "robert@eliteauto.com",
    },
    route: {
      from: "Vancouver, BC",
      to: "Toronto, ON",
      distance: "4,400 km",
      pickup: {
        address: "777 Granville St, Vancouver, BC V6Z 1G3",
        date: "2025-01-14",
        contact: "Robert Chen",
        phone: "(604) 555-0777",
      },
      delivery: {
        address: "999 Bay St, Toronto, ON M5S 3A9",
        date: "2025-01-19",
        contact: "Jennifer Liu",
        phone: "(416) 555-0999",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "Mercedes-Benz",
        model: "S-Class",
        vin: "WDDUG8CB0LA123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 2250,
      totalPrice: 2250,
      validUntil: "2025-01-14",
      margin: 28,
      carrierCost: 1620,
    },
    status: "quote_accepted",
    statusLabel: "Accepted",
    requestDate: "2025-01-07",
    responseDate: "2025-01-08",
    acceptedDate: "2025-01-09",
    assignedVA: "Maria Rodriguez",
    priority: "high",
    specialRequirements: ["Enclosed Transport", "White Glove Service"],
    orderId: "OR-2025-001237",
  },
  "QT-2025-001238": {
    id: "QT-2025-001238",
    customer: {
      id: "CUST-005",
      name: "Budget Auto Lot",
      contact: "Steve Wilson",
      phone: "(613) 555-0444",
      email: "steve@budgetauto.com",
    },
    route: {
      from: "Ottawa, ON",
      to: "Edmonton, AB",
      distance: "3,200 km",
      pickup: {
        address: "444 Rideau St, Ottawa, ON K1N 5Y4",
        date: "2025-01-11",
        contact: "Steve Wilson",
        phone: "(613) 555-0444",
      },
      delivery: {
        address: "222 Jasper Ave, Edmonton, AB T5J 1Y4",
        date: "2025-01-16",
        contact: "Mary Johnson",
        phone: "(780) 555-0222",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2022",
        make: "Honda",
        model: "Civic",
        vin: "2HGFC2F59NH123456",
        condition: "running",
        transportType: "open",
      },
    ],
    pricing: {
      pricePerVehicle: 1150,
      totalPrice: 1150,
      validUntil: "2025-01-12",
      margin: 15,
      carrierCost: 977,
    },
    status: "quote_rejected",
    statusLabel: "Declined",
    requestDate: "2025-01-05",
    responseDate: "2025-01-06",
    rejectedDate: "2025-01-07",
    rejectionReason: "Price too high for budget",
    assignedVA: "David Kim",
    priority: "medium",
    specialRequirements: ["Budget Option"],
  },
}

// Enhanced carrier data with recommendation logic
const sampleCarriers: Carrier[] = [
  {
    id: "CAR-001",
    name: "Elite Vehicle Logistics",
    dotNumber: "DOT-123456",
    contactPerson: "Mike Johnson",
    contactPhone: "(647) 555-0505",
    contactEmail: "mike@elitevehicle.com",
    performanceRate: 99,
    loadCount: 87,
    responseTime: "1.5 hours",
    lastQuote: { amount: 2100, date: "Dec 28, 2024" },
    requestStatus: "not_contacted",
    isFavorite: true,
    isRecommended: true,
    followUpCount: 0,
    coverage: ["ON", "BC", "AB", "QC"],
    activeLoads: 4,
  },
  {
    id: "CAR-002",
    name: "Premium Transport Co.",
    dotNumber: "DOT-789012",
    contactPerson: "Sarah Wilson",
    contactPhone: "(416) 555-0101",
    contactEmail: "sarah@premiumtransport.com",
    performanceRate: 96,
    loadCount: 245,
    responseTime: "2.5 hours",
    lastQuote: { amount: 1850, date: "Dec 15, 2024" },
    requestStatus: "not_contacted",
    isFavorite: true,
    isRecommended: true,
    followUpCount: 0,
    coverage: ["ON", "BC", "AB"],
    activeLoads: 8,
  },
  {
    id: "CAR-003",
    name: "Reliable Carriers Inc.",
    dotNumber: "DOT-345678",
    contactPerson: "David Chen",
    contactPhone: "(613) 555-0303",
    contactEmail: "david@reliablecarriers.com",
    performanceRate: 98,
    loadCount: 156,
    responseTime: "3.2 hours",
    requestStatus: "not_contacted",
    followUpCount: 0,
    isFavorite: false,
    isRecommended: true,
    coverage: ["ON", "QC"],
    activeLoads: 6,
  },
  {
    id: "CAR-004",
    name: "Cross Country Logistics",
    dotNumber: "DOT-901234",
    contactPerson: "Jennifer Liu",
    contactPhone: "(514) 555-0202",
    contactEmail: "jennifer@crosscountry.com",
    performanceRate: 94,
    loadCount: 189,
    responseTime: "1.8 hours",
    lastQuote: { amount: 1750, date: "Jan 5, 2025" },
    requestStatus: "not_contacted",
    isFavorite: false,
    isRecommended: false,
    followUpCount: 0,
    coverage: ["ON", "QC", "BC", "AB"],
    activeLoads: 12,
  },
  {
    id: "CAR-005",
    name: "Swift Auto Transport",
    dotNumber: "DOT-567890",
    contactPerson: "Robert Martinez",
    contactPhone: "(905) 555-0404",
    contactEmail: "robert@swiftauto.com",
    performanceRate: 92,
    loadCount: 298,
    responseTime: "4.1 hours",
    lastQuote: { amount: 1950, date: "Nov 23, 2024" },
    requestStatus: "not_contacted",
    isFavorite: false,
    isRecommended: false,
    followUpCount: 0,
    coverage: ["ON", "BC"],
    activeLoads: 10,
  },
  {
    id: "CAR-006",
    name: "National Auto Movers",
    dotNumber: "DOT-234567",
    contactPerson: "Lisa Thompson",
    contactPhone: "(403) 555-0606",
    contactEmail: "lisa@nationalauto.com",
    performanceRate: 91,
    loadCount: 134,
    responseTime: "3.5 hours",
    requestStatus: "not_contacted",
    isFavorite: true,
    isRecommended: false,
    followUpCount: 0,
    coverage: ["AB", "BC", "SK"],
    activeLoads: 7,
  },
  {
    id: "CAR-007",
    name: "Express Vehicle Solutions",
    dotNumber: "DOT-678901",
    contactPerson: "Mark Davis",
    contactPhone: "(514) 555-0707",
    contactEmail: "mark@vehiclesolutions.com",
    performanceRate: 93,
    loadCount: 167,
    responseTime: "2.8 hours",
    requestStatus: "not_contacted",
    isFavorite: false,
    isRecommended: false,
    followUpCount: 0,
    coverage: ["QC", "ON", "NB"],
    activeLoads: 5,
  },
]

// Sample received quotes with enhanced data
const sampleReceivedQuotes: ReceivedQuote[] = [
  {
    id: "RQ-001",
    carrierId: "CAR-002",
    carrierName: "Premium Transport Co.",
    quoteAmount: 5550,
    originalAmount: 5550,
    transitTime: "4-5 days",
    transitDays: 5,
    receivedTime: "3hr ago",
    rating: 4.8,
    onTimeRate: 96,
    isEdited: false,
    indicators: ["FASTEST"],
  },
  {
    id: "RQ-002",
    carrierId: "CAR-004",
    carrierName: "Cross Country Logistics",
    quoteAmount: 5250,
    originalAmount: 5400,
    transitTime: "5-6 days",
    transitDays: 6,
    receivedTime: "2hr ago",
    rating: 4.6,
    onTimeRate: 94,
    isEdited: true,
    editReason: "Negotiated rate",
    notes: "Negotiated 3% discount for repeat customer. Includes fuel surcharge protection.",
    indicators: ["CHEAPEST"],
  },
  {
    id: "RQ-003",
    carrierId: "CAR-001",
    carrierName: "Elite Vehicle Logistics",
    quoteAmount: 6300,
    transitTime: "3-4 days",
    transitDays: 4,
    receivedTime: "1hr ago",
    rating: 4.9,
    onTimeRate: 99,
    isEdited: false,
    indicators: ["PREMIUM", "RECOMMENDED"],
  },
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "new_request":
      return "bg-blue-100 text-blue-800"
    case "sourcing_rates":
      return "bg-orange-100 text-orange-800"
    case "ready_for_review":
      return "bg-purple-100 text-purple-800"
    case "sent_to_customer":
      return "bg-[#FEF3C7] text-[#D97706]"
    case "quote_accepted":
      return "bg-green-100 text-green-800"
    case "quote_rejected":
      return "bg-red-100 text-red-800"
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

const getRequestStatusColor = (status: string) => {
  switch (status) {
    case "responded":
      return "bg-green-100 text-green-800"
    case "sent":
      return "bg-orange-100 text-orange-800"
    case "follow_up_sent":
      return "bg-blue-100 text-blue-800"
    case "expired":
      return "bg-red-100 text-red-800"
    case "not_contacted":
      return "bg-gray-100 text-gray-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getIndicatorColor = (indicator: string) => {
  switch (indicator) {
    case "RECOMMENDED":
      return "bg-blue-600 text-white"
    case "CHEAPEST":
      return "bg-green-600 text-white"
    case "FASTEST":
      return "bg-orange-600 text-white"
    case "PREMIUM":
      return "bg-purple-600 text-white"
    default:
      return "bg-gray-600 text-white"
  }
}

const getStatusSpecificQuotes = (
  status: string,
  quoteId: string,
  quote: Quote | null,
  carrierCost: number,
): ReceivedQuote[] => {
  if (status === "new_request") {
    return []
  }

  if (quoteId === "QT-2025-001234" && status === "new_request") {
    return []
  }

  if (quote && quote.pricing?.totalPrice && carrierCost === 0 && status === "ready_for_review") {
    return []
  }

  switch (status) {
    case "sourcing_rates":
      return sampleReceivedQuotes.slice(0, 2)
    case "ready_for_review":
      if (carrierCost > 0) {
        return sampleReceivedQuotes.map((quote, index) => ({
          ...quote,
          indicators: index === 0 ? ["RECOMMENDED", "SELECTED"] : quote.indicators,
        }))
      }
      return []
    case "sent_to_customer":
    case "quote_accepted":
    case "quote_rejected":
      return carrierCost > 0 ? sampleReceivedQuotes : []
    default:
      return []
  }
}

const getSourcingMetrics = (status: string, quoteId: string) => {
  if (status === "sourcing_rates") {
    if (quoteId === "QT-2025-001235") {
      return {
        contacted: 5,
        responded: 3,
        pending: 2,
        bestQuote: 1750,
      }
    }
  }

  if (status === "ready_for_review") {
    if (quoteId === "QT-2025-001240") {
      return {
        contacted: 6,
        responded: 6,
        pending: 0,
        bestQuote: 1938,
      }
    }
  }

  if (status === "new_request") {
    return {
      contacted: 0,
      responded: 0,
      pending: 0,
      bestQuote: 0,
    }
  }

  return null
}

const getProgressSteps = (status: string, carrierCost: number, quote: Quote) => {
  const currentQuotes = getStatusSpecificQuotes(status, quote.id, quote, carrierCost)
  const hasCarrierRates = carrierCost > 0 || currentQuotes.length > 0
  const isManualQuoteSent = quote.isManualQuote && status === "sent_to_customer"
  const isManualQuoteReady = quote.pricing?.totalPrice && carrierCost === 0 && status === "ready_for_review"
  const isManualQuoteAccepted =
    quote.pricing?.totalPrice && carrierCost === 0 && (status === "quote_accepted" || status === "quote_rejected")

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
      completed: hasCarrierRates || !["new_request"].includes(status),
      date: hasCarrierRates ? quote.requestDate : null,
      current: status === "sourcing_rates",
      skipped: isManualQuoteSent || isManualQuoteReady || isManualQuoteAccepted,
      warning: isManualQuoteSent || isManualQuoteReady || isManualQuoteAccepted,
      metrics: getSourcingMetrics(status, quote.id),
    },
    {
      id: "ready_for_review",
      label: "Ready for Review",
      completed: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected"].includes(status),
      date: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected"].includes(status)
        ? quote.responseDate
        : null,
      current: status === "ready_for_review",
    },
    {
      id: "sent_to_customer",
      label: "Sent to Customer",
      completed: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status),
      date: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status) ? quote.responseDate : null,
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
  }

  return steps
}

// Get next step action button based on status
const getNextStepAction = (status: string, quote: Quote) => {
  switch (status) {
    case "new_request":
      return {
        label: "Source Rates",
        action: "source_rates",
        variant: "primary" as const,
        icon: Search,
      }
    case "sourcing_rates":
      return {
        label: "Prepare Customer Quote",
        action: "prepare_quote",
        variant: "primary" as const,
        icon: DollarSign,
      }
    case "ready_for_review":
      return [
        {
          label: "Send to Customer",
          action: "send_to_customer",
          variant: "primary" as const,
          icon: Send,
        },
        {
          label: "Request Changes",
          action: "request_changes",
          variant: "secondary" as const,
          icon: Edit3,
        },
      ]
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
          label: "Follow Up",
          action: "follow_up",
          variant: "secondary" as const,
          icon: MessageCircle,
        },
        {
          label: "Extend Validity",
          action: "extend_validity",
          variant: "secondary" as const,
          icon: CalendarIcon,
        },
      ]
    default:
      return null
  }
}

export default function QuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.quoteId as string
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(false)

  // Inline editing states
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Record<string, any>>({})

  // Rate sourcing state
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([])
  const [carriers, setCarriers] = useState<Carrier[]>(sampleCarriers)
  const [receivedQuotes, setReceivedQuotes] = useState<ReceivedQuote[]>(sampleReceivedQuotes)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [carriersPerPage] = useState(10)
  const [sortBy, setSortBy] = useState<"name" | "performance" | "responseTime">("performance")
  const [sortOrder] = useState<"asc" | "desc">("desc")

  // Modal states
  const [showEditQuoteModal, setShowEditQuoteModal] = useState(false)
  const [showEditReceivedQuoteModal, setShowEditReceivedQuoteModal] = useState(false)
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [showQuoteRequestConfirmation, setShowQuoteRequestConfirmation] = useState(false)
  const [showSendQuoteConfirmation, setShowSendQuoteConfirmation] = useState(false)
  const [selectedCarrierForFollowUp, setSelectedCarrierForFollowUp] = useState<Carrier | null>(null)
  const [selectedQuoteForEdit, setSelectedQuoteForEdit] = useState<ReceivedQuote | null>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showManualDatePicker, setShowManualDatePicker] = useState(false)
  const [requestedCarrierNames, setRequestedCarrierNames] = useState<string[]>([])

  // Carrier search state for manual quote
  const [carrierSearchTerm, setCarrierSearchTerm] = useState("")
  const [showCarrierDropdown, setShowCarrierDropdown] = useState(false)

  // Auto-calculated fields
  const [carrierCost, setCarrierCost] = useState<number>(0)

  // Form states
  const [editQuoteData, setEditQuoteData] = useState<EditQuoteData>({
    customerPrice: 0,
    validUntil: undefined,
  })

  const [editReceivedQuoteData, setEditReceivedQuoteData] = useState<EditReceivedQuoteData>({
    quoteAmount: 0,
    transitDays: 0,
    notes: "",
  })

  const [manualQuoteData, setManualQuoteData] = useState<ManualQuoteData>({
    carrierId: "",
    carrierName: "",
    quoteAmount: 0,
    transitTime: "",
    notes: "",
  })

  const [followUpData, setFollowUpData] = useState({
    subject: "",
    message: "",
    template: "standard",
  })

  // Tabs state
  const [activeTab, setActiveTab] = useState<"overview" | "rate-sourcing" | "communication" | "documents">("overview")

  const [showAcceptQuoteModal, setShowAcceptQuoteModal] = useState(false)
  const [showDeclineQuoteModal, setShowDeclineQuoteModal] = useState(false)
  const [acceptQuoteData, setAcceptQuoteData] = useState({
    notifyEmail: true,
    notifySMS: false,
    scheduleFollowUp: false,
  })
  const [declineQuoteData, setDeclineQuoteData] = useState({
    reason: "",
    notes: "",
    notifyEmail: true,
    notifySMS: false,
    scheduleFollowUp: false,
    offerReQuote: false,
  })

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const quoteData = sampleQuoteData[quoteId]
      setQuote(quoteData || null)

      if (quoteData?.pricing) {
        setEditQuoteData({
          customerPrice: quoteData.pricing.totalPrice,
          validUntil: new Date(quoteData.pricing.validUntil),
        })
        setCarrierCost(quoteData.pricing.carrierCost)
      }

      setIsLoading(false)
    }

    fetchQuote()
  }, [quoteId])

  useEffect(() => {
    if (quote && !quote.isManualQuote) {
      const currentQuotes = getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost)
      if (currentQuotes.length > 0) {
        const cheapestQuote = Math.min(...currentQuotes.map((q) => q.quoteAmount))
        setCarrierCost(cheapestQuote)

        if (quote.pricing?.totalPrice && cheapestQuote > 0 && quote.status === "sourcing_rates") {
          setQuote((prev) =>
            prev
              ? {
                  ...prev,
                  status: "ready_for_review",
                  statusLabel: "Ready for Review",
                  pricing: prev.pricing
                    ? {
                        ...prev.pricing,
                        carrierCost: cheapestQuote,
                        margin: calculateMargin(prev.pricing.totalPrice, cheapestQuote),
                      }
                    : undefined,
                  responseDate: new Date().toISOString().split("T")[0],
                }
              : null,
          )
        }
      } else if (quote.pricing?.carrierCost) {
        setCarrierCost(quote.pricing.carrierCost)
      } else {
        setCarrierCost(0)
      }
    }
  }, [quote, quote?.isManualQuote, quote?.status, quote?.id, receivedQuotes, carrierCost])

  const handleBack = () => {
    router.push("/quotes")
  }

  // Inline editing functions
  const startEditing = (section: string, field?: string) => {
    setEditingSection(section)
    setEditingField(field || null)

    // Initialize edit values with current data
    if (quote) {
      switch (section) {
        case "vehicle":
          setEditValues({
            year: quote.vehicles[0]?.year || "",
            make: quote.vehicles[0]?.make || "",
            model: quote.vehicles[0]?.model || "",
            vin: quote.vehicles[0]?.vin || "",
            condition: quote.vehicles[0]?.condition || "",
            transportType: quote.vehicles[0]?.transportType || "",
          })
          break
        case "customer":
          setEditValues({
            name: quote.customer.name,
            contact: quote.customer.contact,
            phone: quote.customer.phone,
            email: quote.customer.email,
          })
          break
        case "route":
          setEditValues({
            pickupAddress: quote.route.pickup.address,
            pickupDate: quote.route.pickup.date,
            pickupContact: quote.route.pickup.contact,
            pickupPhone: quote.route.pickup.phone,
            deliveryAddress: quote.route.delivery.address,
            deliveryDate: quote.route.delivery.date,
            deliveryContact: quote.route.delivery.contact,
            deliveryPhone: quote.route.delivery.phone,
          })
          break
        case "pricing":
          setEditValues({
            customerPrice: quote.pricing?.totalPrice || 0,
            validUntil: quote.pricing?.validUntil || "",
          })
          break
      }
    }
  }

  const saveEditing = () => {
    if (!quote || !editingSection) return

    const updatedQuote = { ...quote }

    switch (editingSection) {
      case "vehicle":
        if (updatedQuote.vehicles[0]) {
          updatedQuote.vehicles[0] = {
            ...updatedQuote.vehicles[0],
            year: editValues.year,
            make: editValues.make,
            model: editValues.model,
            vin: editValues.vin,
            condition: editValues.condition,
            transportType: editValues.transportType,
          }
        }
        break
      case "customer":
        updatedQuote.customer = {
          ...updatedQuote.customer,
          name: editValues.name,
          contact: editValues.contact,
          phone: editValues.phone,
          email: editValues.email,
        }
        break
      case "route":
        updatedQuote.route = {
          ...updatedQuote.route,
          pickup: {
            ...updatedQuote.route.pickup,
            address: editValues.pickupAddress,
            date: editValues.pickupDate,
            contact: editValues.pickupContact,
            phone: editValues.pickupPhone,
          },
          delivery: {
            ...updatedQuote.route.delivery,
            address: editValues.deliveryAddress,
            date: editValues.deliveryDate,
            contact: editValues.deliveryContact,
            phone: editValues.deliveryPhone,
          },
        }
        break
      case "pricing":
        updatedQuote.pricing = {
          ...updatedQuote.pricing!,
          totalPrice: editValues.customerPrice,
          pricePerVehicle: editValues.customerPrice,
          validUntil: editValues.validUntil,
          margin: calculateMargin(editValues.customerPrice, carrierCost),
        }
        break
    }

    setQuote(updatedQuote)
    cancelEditing()
  }

  const cancelEditing = () => {
    setEditingSection(null)
    setEditingField(null)
    setEditValues({})
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      saveEditing()
    } else if (e.key === "Escape") {
      cancelEditing()
    }
  }

  // Auto-calculate margin and profit
  const calculateMargin = (customerPrice: number, carrierCost: number) => {
    if (customerPrice === 0 || carrierCost === 0) return 0
    return Math.round(((customerPrice - carrierCost) / customerPrice) * 100)
  }

  const calculateProfit = (customerPrice: number, carrierCost: number) => {
    if (carrierCost === 0) return 0
    return customerPrice - carrierCost
  }

  // Handle next step actions
  const handleNextStepAction = (action: string) => {
    switch (action) {
      case "source_rates":
        setActiveTab("rate-sourcing")
        break
      case "prepare_quote":
        setShowEditQuoteModal(true)
        break
      case "send_to_customer":
        handleSendQuoteToCustomer()
        break
      case "request_changes":
        alert("Request Changes functionality would open a modal to request quote modifications")
        break
      case "accept_quote":
        setShowAcceptQuoteModal(true)
        break
      case "decline_quote":
        setShowDeclineQuoteModal(true)
        break
      case "follow_up":
        alert("Follow Up functionality would open customer communication modal")
        break
      case "extend_validity":
        alert("Extend Validity functionality would open date picker to extend quote validity")
        break
    }
  }

  // Rate sourcing functions
  const filteredCarriers = carriers.filter((carrier) => {
    const matchesSearch = searchTerm ? carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) : true
    return matchesSearch
  })

  const filteredCarriersForManual = carriers.filter((carrier) =>
    carrier.name.toLowerCase().includes(carrierSearchTerm.toLowerCase()),
  )

  const sortedCarriers = [...filteredCarriers].sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1
    if (!a.isFavorite && b.isFavorite) return 1

    let comparison = 0
    switch (sortBy) {
      case "name":
        comparison = a.name.localeCompare(b.name)
        break
      case "performance":
        comparison = b.performanceRate - a.performanceRate
        break
      case "responseTime":
        const aTime = Number.parseFloat(a.responseTime)
        const bTime = Number.parseFloat(b.responseTime)
        comparison = aTime - bTime
        break
    }

    return sortOrder === "desc" ? comparison : -comparison
  })

  const totalPages = Math.ceil(sortedCarriers.length / carriersPerPage)
  const startIndex = (currentPage - 1) * carriersPerPage
  const paginatedCarriers = sortedCarriers.slice(startIndex, startIndex + carriersPerPage)

  const recommendedCarriers = sortedCarriers.filter((c) => c.isRecommended).slice(0, 5)
  const favoriteCarriers = sortedCarriers.filter((c) => c.isFavorite)

  const handleCarrierSelect = (carrierId: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(carrierId) ? prev.filter((id) => id !== carrierId) : [...prev, carrierId],
    )
  }

  const handleQuoteSelect = (quoteId: string) => {
    setSelectedQuotes((prev) => (prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [...prev, quoteId]))
  }

  const handleToggleFavorite = (carrierId: string) => {
    setCarriers((prev) =>
      prev.map((carrier) => (carrier.id === carrierId ? { ...carrier, isFavorite: !carrier.isFavorite } : carrier)),
    )
  }

  const handleSelectAllRecommended = () => {
    const recommendedIds = recommendedCarriers.map((c) => c.id)
    setSelectedCarriers(recommendedIds)
  }

  const handleSelectFavorites = () => {
    const favoriteIds = favoriteCarriers.map((c) => c.id)
    setSelectedCarriers(favoriteIds)
  }

  const handleRequestQuotes = () => {
    if (selectedCarriers.length === 0) {
      return
    }

    const carrierNames = selectedCarriers
      .map((id) => {
        const carrier = carriers.find((c) => c.id === id)
        return carrier?.name || ""
      })
      .filter(Boolean)

    setRequestedCarrierNames(carrierNames)

    setCarriers((prev) =>
      prev.map((carrier) =>
        selectedCarriers.includes(carrier.id)
          ? { ...carrier, requestStatus: "sent" as const, requestTime: "Just now" }
          : carrier,
      ),
    )

    setShowQuoteRequestConfirmation(true)
    setSelectedCarriers([])
  }

  const handleRequestQuoteFromCarrier = (carrierId: string) => {
    const carrier = carriers.find((c) => c.id === carrierId)
    if (!carrier) return

    setRequestedCarrierNames([carrier.name])

    setCarriers((prev) =>
      prev.map((c) => (c.id === carrierId ? { ...c, requestStatus: "sent" as const, requestTime: "Just now" } : c)),
    )

    setShowQuoteRequestConfirmation(true)
  }

  const handleUseSelectedQuote = () => {
    if (selectedQuotes.length === 0) {
      return
    }

    const selectedQuote = receivedQuotes.find((q) => selectedQuotes.includes(q.id))
    if (!selectedQuote) return

    if (quote) {
      const customerPrice = quote.pricing?.totalPrice || Math.round(selectedQuote.quoteAmount * 1.3)
      setQuote({
        ...quote,
        status: "ready_for_review",
        statusLabel: "Ready for Review",
        pricing: {
          pricePerVehicle: customerPrice,
          totalPrice: customerPrice,
          validUntil: quote.pricing?.validUntil || format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
          margin: calculateMargin(customerPrice, selectedQuote.quoteAmount),
          carrierCost: selectedQuote.quoteAmount,
        },
        responseDate: new Date().toISOString().split("T")[0],
      })

      setCarrierCost(selectedQuote.quoteAmount)
    }

    setSelectedQuotes([])
  }

  const handleEditReceivedQuote = (receivedQuote: ReceivedQuote) => {
    setSelectedQuoteForEdit(receivedQuote)
    setEditReceivedQuoteData({
      quoteAmount: receivedQuote.quoteAmount,
      transitDays: receivedQuote.transitDays,
      notes: receivedQuote.notes || "",
    })
    setShowEditReceivedQuoteModal(true)
  }

  const handleSaveEditedQuote = () => {
    if (!selectedQuoteForEdit) return

    setReceivedQuotes((prev) =>
      prev.map((quote) =>
        quote.id === selectedQuoteForEdit.id
          ? {
              ...quote,
              quoteAmount: editReceivedQuoteData.quoteAmount,
              transitDays: editReceivedQuoteData.transitDays,
              transitTime: `${editReceivedQuoteData.transitDays} days`,
              notes: editReceivedQuoteData.notes,
              isEdited: true,
              editReason: "Quote modified",
            }
          : quote,
      ),
    )

    setShowEditReceivedQuoteModal(false)
    setSelectedQuoteForEdit(null)
  }

  const handleAddManualQuote = () => {
    if (!manualQuoteData.carrierId || !manualQuoteData.quoteAmount || !manualQuoteData.transitTime) {
      return
    }

    const selectedCarrier = carriers.find((c) => c.id === manualQuoteData.carrierId)
    if (!selectedCarrier) return

    const newQuote: ReceivedQuote = {
      id: `RQ-${Date.now()}`,
      carrierId: manualQuoteData.carrierId,
      carrierName: manualQuoteData.carrierName,
      quoteAmount: manualQuoteData.quoteAmount,
      transitTime: manualQuoteData.transitTime,
      transitDays: Number.parseInt(manualQuoteData.transitTime.split("-")[0]) || 5,
      receivedTime: "Just now",
      rating: 4.5,
      onTimeRate: selectedCarrier.performanceRate,
      isEdited: false,
      indicators: ["MANUAL"],
    }

    setReceivedQuotes((prev) => [...prev, newQuote])
    setShowManualQuoteModal(false)
    setManualQuoteData({
      carrierId: "",
      carrierName: "",
      quoteAmount: 0,
      transitTime: "",
      notes: "",
    })
    setCarrierSearchTerm("")
  }

  const handleEditQuote = () => {
    if (!editQuoteData.customerPrice) {
      return
    }

    if (quote) {
      const currentQuotes = getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost)
      const actualCarrierCost = currentQuotes.length > 0 ? carrierCost : 0

      const newStatus = "ready_for_review"
      const newStatusLabel = "Ready for Review"

      setQuote({
        ...quote,
        status: newStatus,
        statusLabel: newStatusLabel,
        pricing: {
          pricePerVehicle: editQuoteData.customerPrice,
          totalPrice: editQuoteData.customerPrice,
          validUntil: editQuoteData.validUntil ? format(editQuoteData.validUntil, "yyyy-MM-dd") : "",
          margin: calculateMargin(editQuoteData.customerPrice, actualCarrierCost),
          carrierCost: actualCarrierCost,
        },
        responseDate: new Date().toISOString().split("T")[0],
        isManualQuote: actualCarrierCost === 0,
      })

      setCarrierCost(actualCarrierCost)
    }

    setShowEditQuoteModal(false)
  }

  const handleSendQuoteToCustomer = () => {
    if (!quote?.pricing) {
      return
    }

    setShowSendQuoteConfirmation(true)
  }

  const handleConfirmSendQuote = () => {
    if (quote) {
      const currentQuotes = getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost)
      const isManualQuote = currentQuotes.length === 0 && carrierCost === 0

      setQuote({
        ...quote,
        status: "sent_to_customer",
        statusLabel: "Awaiting Response",
        isManualQuote: isManualQuote,
      })
    }
    setShowSendQuoteConfirmation(false)
  }

  const handleFollowUp = (carrier: Carrier) => {
    setSelectedCarrierForFollowUp(carrier)
    setFollowUpData({
      subject: `Follow-up: Quote Request for ${quote?.id} - ${quote?.route.from} to ${quote?.route.to}`,
      message: getFollowUpTemplate("standard", carrier, quote),
      template: "standard",
    })
    setShowFollowUpModal(true)
  }

  const handleSendFollowUp = () => {
    if (!selectedCarrierForFollowUp) return

    setCarriers((prev) =>
      prev.map((carrier) =>
        carrier.id === selectedCarrierForFollowUp.id
          ? {
              ...carrier,
              requestStatus: "follow_up_sent" as const,
              followUpCount: (carrier.followUpCount || 0) + 1,
              lastFollowUp: "Just now",
            }
          : carrier,
      ),
    )

    setShowFollowUpModal(false)
    setSelectedCarrierForFollowUp(null)
  }

  const getFollowUpTemplate = (template: string, carrier: Carrier, quote: Quote | null) => {
    const templates = {
      standard: `Hi ${carrier.name} team,

I hope this message finds you well. I wanted to follow up on the quote request we sent earlier for:

Quote ID: ${quote?.id}
Route: ${quote?.route.from} → ${quote?.route.to}
Vehicle: ${quote?.vehicles[0]?.year} ${quote?.vehicles[0]?.make} ${quote?.vehicles[0]?.model}
Pickup Date: ${quote?.route.pickup.date}

We're still looking for competitive rates for this shipment and would appreciate your quote at your earliest convenience.

If you need any additional information or have questions about the shipment details, please don't hesitate to reach out.

Thank you for your time and we look forward to hearing from you soon.

Best regards,
Central Fleet Team`,
      urgent: `Hi ${carrier.name} team,

URGENT FOLLOW-UP - Quote Request ${quote?.id}

We need your quote for this time-sensitive shipment:
• Route: ${quote?.route.from} → ${quote?.route.to}
• Pickup: ${quote?.route.pickup.date}
• Vehicle: ${quote?.vehicles[0]?.year} ${quote?.vehicles[0]?.make} ${quote?.vehicles[0]?.model}

Please respond within the next 2 hours if possible.

Thanks,
Central Fleet Team`,
      friendly: `Hello ${carrier.name}!

Just checking in on the quote request we sent for ${quote?.id}. 

No rush, but when you get a chance, we'd love to get your rates for the ${quote?.route.from} to ${quote?.route.to} shipment.

Thanks and have a great day!

Central Fleet Team`,
    }

    return templates[template as keyof typeof templates] || templates.standard
  }

  const getCarrierActionButton = (carrier: Carrier) => {
    switch (carrier.requestStatus) {
      case "responded":
        return null
      case "not_contacted":
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleRequestQuoteFromCarrier(carrier.id)}
            className="text-xs bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            Request Quote
          </Button>
        )
      case "sent":
      case "follow_up_sent":
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleFollowUp(carrier)}
            className="text-xs bg-transparent"
          >
            Follow Up
          </Button>
        )
      default:
        return null
    }
  }

  const handleCarrierSelection = (carrierId: string, carrierName: string) => {
    setManualQuoteData({
      ...manualQuoteData,
      carrierId,
      carrierName,
    })
    setCarrierSearchTerm(carrierName)
    setShowCarrierDropdown(false)
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="quotes">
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

  if (!quote) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Quotes", href: "/quotes" },
              { label: quoteId, href: `/quotes/${quoteId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Quote Not Found</h1>
            <p className="text-gray-600 mb-6">The quote you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quotes
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const handleConfirmAcceptQuote = () => {
    const orderId = `OR-2025-${quote.id.split("-")[2]}`
    setQuote((prev) =>
      prev
        ? {
            ...prev,
            status: "quote_accepted",
            statusLabel: "Accepted",
            acceptedDate: new Date().toISOString().split("T")[0],
            orderId: orderId,
          }
        : null,
    )
    setShowAcceptQuoteModal(false)
  }

  const handleConfirmDeclineQuote = () => {
    setQuote((prev) =>
      prev
        ? {
            ...prev,
            status: "quote_rejected",
            statusLabel: "Declined",
            rejectedDate: new Date().toISOString().split("T")[0],
            rejectionReason: declineQuoteData.reason || "Admin override",
          }
        : null,
    )
    setShowDeclineQuoteModal(false)
  }

  const getSelectedCarrierName = () => {
    const currentQuotes = getStatusSpecificQuotes(quote?.status || "", quote?.id || "", quote, carrierCost)
    if (currentQuotes.length > 0) {
      return currentQuotes[0].carrierName
    }
    return "Selected Carrier"
  }

  const nextStepActions = getNextStepAction(quote.status, quote)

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

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                <Badge className={`${getStatusColor(quote.status)} text-sm px-3 py-1`}>{quote.statusLabel}</Badge>
                <Badge className={`${getPriorityColor(quote.priority)} text-xs px-2 py-1`}>
                  {quote.priority.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span
                    className="hover:text-blue-600 cursor-pointer"
                    onClick={() => router.push(`/customers/${quote.customer.id}`)}
                  >
                    {quote.customer.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  <span>VA: {quote.assignedVA}</span>
                </div>
                <div className="flex items-center gap-1">
                  <CalendarIcon className="h-4 w-4" />
                  <span>Created: {quote.requestDate}</span>
                </div>
              </div>

              <p className="text-lg text-gray-700">
                {quote.vehicles.length === 1
                  ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                  : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {quote.route.from} → {quote.route.to}
                </span>
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="rate-sourcing">Rate Sourcing</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Progress Timeline */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quote Progress</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {getProgressSteps(quote.status, carrierCost, quote).map((step, index, steps) => (
                        <div key={step.id} className="flex items-start">
                          <div className="flex flex-col items-center mr-4">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                                step.warning
                                  ? "bg-orange-100 border-orange-400 text-orange-600"
                                  : step.completed
                                    ? step.current
                                      ? "bg-blue-600 border-blue-600 text-white"
                                      : "bg-green-600 border-green-600 text-white"
                                    : "bg-white border-gray-300 text-gray-400"
                              }`}
                            >
                              {step.warning ? (
                                <AlertCircle className="h-4 w-4" />
                              ) : step.completed ? (
                                <CheckCircle className="h-4 w-4" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                            </div>
                            {index < steps.length - 1 && (
                              <div
                                className={`w-0.5 h-8 mt-2 ${
                                  steps[index + 1].completed || steps[index + 1].warning
                                    ? "bg-green-600"
                                    : "bg-gray-300"
                                }`}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p
                              className={`text-sm font-medium ${
                                step.warning
                                  ? "text-orange-600"
                                  : step.completed
                                    ? step.current
                                      ? "text-blue-600"
                                      : "text-gray-900"
                                    : "text-gray-400"
                              }`}
                            >
                              {step.label}
                              {step.warning && " (skipped)"}
                            </p>
                            {step.date && <p className="text-xs text-gray-500 mt-1">{step.date}</p>}
                            {step.warning && (
                              <p className="text-xs text-orange-600 mt-1">
                                {quote.isManualQuote || (quote.pricing?.totalPrice && carrierCost === 0)
                                  ? quote.status === "quote_accepted" || quote.status === "quote_rejected"
                                    ? "Manual quote accepted - rates were not sourced"
                                    : quote.status === "sent_to_customer"
                                      ? "Manual quote sent - rates not yet sourced"
                                      : "Manual quote created - rates not yet sourced"
                                  : "Manual quote created - rates not yet sourced"}
                              </p>
                            )}
                            {step.id === "sourcing_rates" && step.metrics && step.current && (
                              <p className="text-xs text-blue-600 mt-1">
                                {step.metrics.contacted === 0
                                  ? "Rate sourcing in progress"
                                  : step.metrics.responded === 0
                                    ? `Contacted: ${step.metrics.contacted} carriers • Awaiting responses`
                                    : step.metrics.pending === 0
                                      ? `Contacted: ${step.metrics.contacted} carriers • All responded • Best quote: $${step.metrics.bestQuote.toLocaleString()}`
                                      : `Contacted: ${step.metrics.contacted} carriers • Responded: ${step.metrics.responded} • Pending: ${step.metrics.pending} • Best quote: $${step.metrics.bestQuote.toLocaleString()}`}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Next Step Actions */}
                    {nextStepActions && (
                      <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t">
                        {Array.isArray(nextStepActions) ? (
                          nextStepActions.map((action, index) => (
                            <Button
                              key={index}
                              onClick={() => handleNextStepAction(action.action)}
                              size="sm"
                              variant={action.variant === "primary" ? "default" : "outline"}
                              className={
                                action.variant === "primary"
                                  ? "bg-blue-600 hover:bg-blue-700"
                                  : action.variant === "accept"
                                    ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
                                    : action.variant === "decline"
                                      ? "bg-red-600 hover:bg-red-700 text-white border-red-600"
                                      : "bg-transparent"
                              }
                            >
                              <action.icon className="h-4 w-4 mr-2" />
                              {action.label}
                            </Button>
                          ))
                        ) : (
                          <Button
                            onClick={() => handleNextStepAction(nextStepActions.action)}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <nextStepActions.icon className="h-4 w-4 mr-2" />
                            {nextStepActions.label}
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Vehicle Information */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <Package className="h-5 w-5 mr-2" />
                        Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing("vehicle")}
                        className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                      >
                        <Edit className="h-4 w-4 text-gray-400" />
                      </Button>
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
                            <p className="text-lg font-semibold text-gray-900">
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
                        {quote.vehicles.map((vehicle, index) => (
                          <div key={vehicle.id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-medium text-gray-900">
                                Vehicle #{index + 1}: {vehicle.year} {vehicle.make} {vehicle.model}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                {vehicle.transportType}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                              <div>
                                <p className="font-medium text-gray-500">VIN</p>
                                <p className="text-gray-900 font-mono">{vehicle.vin}</p>
                              </div>
                              <div>
                                <p className="font-medium text-gray-500">Condition</p>
                                <p className="text-gray-900 capitalize">{vehicle.condition}</p>
                              </div>
                            </div>
                          </div>
                        ))}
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
                        <MapPin className="h-5 w-5 mr-2" />
                        Route Information
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {quote.route.distance}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowMap(!showMap)}
                          className="bg-transparent"
                        >
                          <Map className="h-4 w-4 mr-2" />
                          Show Map
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing("route")}
                          className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                        >
                          <Edit className="h-4 w-4 text-gray-400" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {showMap && (
                      <div className="mb-6">
                        <RouteMap
                          pickup={{
                            address: quote.route.pickup.address,
                            city: quote.route.from,
                          }}
                          delivery={{
                            address: quote.route.delivery.address,
                            city: quote.route.to,
                          }}
                        />
                      </div>
                    )}

                    <div className="border-l-4 border-green-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                      {editingSection === "route" ? (
                        <div className="space-y-2">
                          <Input
                            value={editValues.pickupAddress || ""}
                            onChange={(e) => setEditValues({ ...editValues, pickupAddress: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Pickup address"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              value={editValues.pickupDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                              type="date"
                            />
                            <Input
                              value={editValues.pickupPhone || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupPhone: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="Phone"
                            />
                          </div>
                          <Input
                            value={editValues.pickupContact || ""}
                            onChange={(e) => setEditValues({ ...editValues, pickupContact: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Contact person"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-gray-600 mb-2">{quote.route.pickup.address}</p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <CalendarIcon className="h-4 w-4 mr-2" />
                              Pickup Date: {quote.route.pickup.date}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {quote.route.pickup.contact} - {quote.route.pickup.phone}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="border-l-4 border-blue-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                      {editingSection === "route" ? (
                        <div className="space-y-2">
                          <Input
                            value={editValues.deliveryAddress || ""}
                            onChange={(e) => setEditValues({ ...editValues, deliveryAddress: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Delivery address"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              value={editValues.deliveryDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                              type="date"
                            />
                            <Input
                              value={editValues.deliveryPhone || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryPhone: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="Phone"
                            />
                          </div>
                          <Input
                            value={editValues.deliveryContact || ""}
                            onChange={(e) => setEditValues({ ...editValues, deliveryContact: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Contact person"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-gray-600 mb-2">{quote.route.delivery.address}</p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <CalendarIcon className="h-4 w-4 mr-2" />
                              Delivery Date: {quote.route.delivery.date}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}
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

                {/* Special Requirements */}
                {quote.specialRequirements && quote.specialRequirements.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Special Requirements</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {quote.specialRequirements.map((requirement, index) => (
                          <Badge key={index} variant="outline" className="text-sm">
                            {requirement}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Quote Information - CLEANED UP */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <DollarSign className="h-5 w-5 mr-2" />
                        Quote Information
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing("pricing")}
                        className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                      >
                        <Edit className="h-4 w-4 text-gray-400" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Customer Price</p>
                        {editingSection === "pricing" ? (
                          <Input
                            type="number"
                            value={editValues.customerPrice || ""}
                            onChange={(e) =>
                              setEditValues({ ...editValues, customerPrice: Number.parseFloat(e.target.value) || 0 })
                            }
                            onKeyDown={handleKeyDown}
                            placeholder="Enter customer price"
                            autoFocus
                          />
                        ) : (
                          <p className="text-2xl font-bold text-gray-900">
                            {quote.pricing?.totalPrice ? `$${quote.pricing.totalPrice.toLocaleString()}` : "--"}
                            {quote.vehicles.length > 1 && quote.pricing?.pricePerVehicle && (
                              <span className="text-sm font-normal text-gray-600 ml-2">
                                (${quote.pricing.pricePerVehicle.toLocaleString()} per vehicle)
                              </span>
                            )}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-medium text-gray-500">Valid Until</p>
                        {editingSection === "pricing" ? (
                          <Input
                            type="date"
                            value={editValues.validUntil || ""}
                            onChange={(e) => setEditValues({ ...editValues, validUntil: e.target.value })}
                            onKeyDown={handleKeyDown}
                          />
                        ) : (
                          <p className="text-sm text-gray-900">{quote.pricing?.validUntil || "--"}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-500">Carrier Cost</p>
                          <p className="text-gray-900 font-semibold">
                            {carrierCost > 0 ? `$${carrierCost.toLocaleString()}` : "--"}
                            {quote.vehicles.length > 1 && carrierCost > 0 && (
                              <span className="text-xs text-gray-600 block">
                                (${Math.round(carrierCost / quote.vehicles.length).toLocaleString()} per vehicle)
                              </span>
                            )}
                          </p>
                          {carrierCost > 0 && <p className="text-xs text-gray-500">Auto-updated from cheapest quote</p>}
                        </div>
                        <div>
                          <p className="font-medium text-gray-500">Margin</p>
                          <p className="text-green-600 font-semibold">
                            {quote.pricing?.totalPrice && carrierCost > 0
                              ? `${calculateMargin(quote.pricing.totalPrice, carrierCost)}%`
                              : "--"}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-500">Profit</p>
                          <p className="text-green-600 font-semibold">
                            {quote.pricing?.totalPrice && carrierCost > 0
                              ? `$${calculateProfit(quote.pricing.totalPrice, carrierCost).toLocaleString()}`
                              : "--"}
                          </p>
                        </div>
                      </div>

                      {editingSection === "pricing" && (
                        <div className="flex gap-2 mt-4 pt-4 border-t">
                          <Button onClick={saveEditing} size="sm" className="bg-blue-600 hover:bg-blue-700">
                            Save
                          </Button>
                          <Button onClick={cancelEditing} size="sm" variant="outline">
                            Cancel
                          </Button>
                        </div>
                      )}

                      {/* Status-specific content - CLEANED UP */}
                      {quote.status === "sent_to_customer" && (
                        <div className="pt-4 border-t">
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="h-4 w-4 text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-900">Awaiting Customer Response</span>
                            </div>
                            <p className="text-sm text-yellow-700">
                              Quote sent to customer. Waiting for acceptance or decline.
                            </p>
                          </div>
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
                          <Button
                            className="w-full bg-blue-600 hover:bg-blue-700"
                            onClick={() => router.push(`/orders?quote=${quote.id}`)}
                          >
                            <Truck className="h-4 w-4 mr-2" />
                            {quote.vehicles.length > 1 ? "View Orders" : `View Order ${quote.orderId}`}
                          </Button>
                        </div>
                      )}

                      {quote.status === "quote_rejected" && (
                        <div className="pt-4 border-t">
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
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
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <User className="h-5 w-5 mr-2" />
                        Customer Information
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing("customer")}
                        className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                      >
                        <Edit className="h-4 w-4 text-gray-400" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Company</p>
                        {editingSection === "customer" ? (
                          <Input
                            value={editValues.name || ""}
                            onChange={(e) => setEditValues({ ...editValues, name: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Company name"
                            autoFocus
                          />
                        ) : (
                          <p
                            className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer"
                            onClick={() => router.push(`/customers/${quote.customer.id}`)}
                          >
                            {quote.customer.name}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Contact Person</p>
                        {editingSection === "customer" ? (
                          <Input
                            value={editValues.contact || ""}
                            onChange={(e) => setEditValues({ ...editValues, contact: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="Contact person"
                          />
                        ) : (
                          <p className="text-sm text-gray-900">{quote.customer.contact}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-500">Phone</p>
                          {editingSection === "customer" ? (
                            <Input
                              value={editValues.phone || ""}
                              onChange={(e) => setEditValues({ ...editValues, phone: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="Phone number"
                            />
                          ) : (
                            <p className="text-sm text-gray-900">{quote.customer.phone}</p>
                          )}
                        </div>
                        {editingSection !== "customer" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `tel:${quote.customer.phone}`)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-500">Email</p>
                          {editingSection === "customer" ? (
                            <Input
                              value={editValues.email || ""}
                              onChange={(e) => setEditValues({ ...editValues, email: e.target.value })}
                              onKeyDown={handleKeyDown}
                              placeholder="Email address"
                              type="email"
                            />
                          ) : (
                            <p className="text-sm text-gray-900">{quote.customer.email}</p>
                          )}
                        </div>
                        {editingSection !== "customer" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `mailto:${quote.customer.email}`)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {editingSection === "customer" && (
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

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Button variant="outline" className="w-full justify-start bg-transparent">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Send Message
                      </Button>
                      <Button variant="outline" className="w-full justify-start bg-transparent">
                        <Download className="h-4 w-4 mr-2" />
                        Export Quote
                      </Button>
                      <Button variant="outline" className="w-full justify-start bg-transparent">
                        <Share className="h-4 w-4 mr-2" />
                        Share Quote
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rate-sourcing" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Carrier Directory */}
              <div className="lg:col-span-2 space-y-6">
                {/* Carrier Search and Filters */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Carrier Directory</CardTitle>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSelectAllRecommended}
                          disabled={recommendedCarriers.length === 0}
                          className="bg-transparent"
                        >
                          <Star className="h-4 w-4 mr-2" />
                          Select Recommended ({recommendedCarriers.length})
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSelectFavorites}
                          disabled={favoriteCarriers.length === 0}
                          className="bg-transparent"
                        >
                          <StarIcon className="h-4 w-4 mr-2" />
                          Select Favorites ({favoriteCarriers.length})
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Search and Sort */}
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Search carriers..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="pl-10"
                            />
                          </div>
                        </div>
                        <Select value={sortBy} onValueChange={(value) => setSortBy(value as any)}>
                          <SelectTrigger className="w-48">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="performance">Performance Rate</SelectItem>
                            <SelectItem value="responseTime">Response Time</SelectItem>
                            <SelectItem value="name">Name</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Bulk Actions */}
                      {selectedCarriers.length > 0 && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-blue-900">
                              {selectedCarriers.length} carrier{selectedCarriers.length !== 1 ? "s" : ""} selected
                            </span>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={handleRequestQuotes} className="bg-blue-600 hover:bg-blue-700">
                                <Send className="h-4 w-4 mr-2" />
                                Request Quotes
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
                                    selectedCarriers.length === paginatedCarriers.length && paginatedCarriers.length > 0
                                  }
                                  onChange={() => {
                                    if (selectedCarriers.length === paginatedCarriers.length) {
                                      setSelectedCarriers([])
                                    } else {
                                      setSelectedCarriers(paginatedCarriers.map((c) => c.id))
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
                                Last Quote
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
                            {paginatedCarriers.map((carrier) => (
                              <tr key={carrier.id} className="hover:bg-gray-50">
                                <td className="py-3 px-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedCarriers.includes(carrier.id)}
                                    onChange={() => handleCarrierSelect(carrier.id)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium text-gray-900">{carrier.name}</p>
                                        {carrier.isFavorite && (
                                          <StarIcon className="h-4 w-4 text-yellow-500 fill-current" />
                                        )}
                                        {carrier.isRecommended && (
                                          <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-0">REC</Badge>
                                        )}
                                      </div>
                                      <p className="text-xs text-gray-500">{carrier.dotNumber}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    <div className="w-12 bg-gray-200 rounded-full h-2">
                                      <div
                                        className="bg-green-600 h-2 rounded-full"
                                        style={{ width: `${carrier.performanceRate}%` }}
                                      />
                                    </div>
                                    <span className="text-sm text-gray-900">{carrier.performanceRate}%</span>
                                  </div>
                                  <p className="text-xs text-gray-500">{carrier.loadCount} loads</p>
                                </td>
                                <td className="py-3 px-4">
                                  <p className="text-sm text-gray-900">{carrier.responseTime}</p>
                                </td>
                                <td className="py-3 px-4">
                                  {carrier.lastQuote ? (
                                    <div>
                                      <p className="text-sm font-medium text-gray-900">
                                        ${carrier.lastQuote.amount.toLocaleString()}
                                      </p>
                                      <p className="text-xs text-gray-500">{carrier.lastQuote.date}</p>
                                    </div>
                                  ) : (
                                    <span className="text-sm text-gray-400">No history</span>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  <Badge
                                    className={`${getRequestStatusColor(carrier.requestStatus)} text-xs px-2 py-1`}
                                  >
                                    {carrier.requestStatus === "not_contacted"
                                      ? "Not Contacted"
                                      : carrier.requestStatus === "sent"
                                        ? "Sent"
                                        : carrier.requestStatus === "responded"
                                          ? "Responded"
                                          : carrier.requestStatus === "follow_up_sent"
                                            ? "Follow-up Sent"
                                            : "Expired"}
                                  </Badge>
                                  {carrier.requestTime && (
                                    <p className="text-xs text-gray-500 mt-1">{carrier.requestTime}</p>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    {getCarrierActionButton(carrier)}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleToggleFavorite(carrier.id)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <StarIcon
                                        className={`h-4 w-4 ${
                                          carrier.isFavorite
                                            ? "text-yellow-500 fill-current"
                                            : "text-gray-400 hover:text-yellow-500"
                                        }`}
                                      />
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
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-700">
                            Showing {startIndex + 1} to{" "}
                            {Math.min(startIndex + carriersPerPage, filteredCarriers.length)} of{" "}
                            {filteredCarriers.length} carriers
                          </p>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                              disabled={currentPage === 1}
                              className="bg-transparent"
                            >
                              Previous
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                              disabled={currentPage === totalPages}
                              className="bg-transparent"
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Received Quotes */}
              <div className="space-y-6">
                {/* Received Quotes */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        Received Quotes ({getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length})
                      </CardTitle>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowManualQuoteModal(true)}
                        className="bg-transparent"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Manual
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length === 0 ? (
                        <div className="text-center py-8">
                          <div className="text-gray-400 mb-4">
                            <FileText className="h-12 w-12 mx-auto" />
                          </div>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes received yet</h3>
                          <p className="text-gray-500 mb-4">
                            {quote.status === "new_request"
                              ? "Start by requesting quotes from carriers."
                              : "Quotes will appear here as carriers respond."}
                          </p>
                        </div>
                      ) : (
                        <>
                          {getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).map((receivedQuote) => (
                            <div
                              key={receivedQuote.id}
                              className="border rounded-lg p-4 transition-all border-gray-200 hover:border-gray-300"
                            >
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h4 className="font-medium text-gray-900">{receivedQuote.carrierName}</h4>
                                  <p className="text-xs text-gray-500">Received {receivedQuote.receivedTime}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                  {receivedQuote.indicators.map((indicator) => (
                                    <Badge
                                      key={indicator}
                                      className={`${getIndicatorColor(indicator)} text-xs px-2 py-0`}
                                    >
                                      {indicator}
                                    </Badge>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-gray-600">Quote Amount:</span>
                                  <div className="text-right">
                                    <span className="text-lg font-bold text-gray-900">
                                      ${receivedQuote.quoteAmount.toLocaleString()}
                                    </span>
                                    {quote.vehicles.length > 1 && (
                                      <span className="text-sm text-gray-600 block">
                                        ($
                                        {Math.round(receivedQuote.quoteAmount / quote.vehicles.length).toLocaleString()}{" "}
                                        per vehicle)
                                      </span>
                                    )}
                                    {receivedQuote.isEdited && receivedQuote.originalAmount && (
                                      <p className="text-xs text-gray-500 line-through">
                                        ${receivedQuote.originalAmount.toLocaleString()}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-gray-600">Transit Time:</span>
                                  <span className="text-sm text-gray-900">{receivedQuote.transitTime}</span>
                                </div>

                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-gray-600">Rating:</span>
                                  <div className="flex items-center gap-1">
                                    <span className="text-sm text-gray-900">{receivedQuote.rating}</span>
                                    <div className="flex">
                                      {[...Array(5)].map((_, i) => (
                                        <StarIcon
                                          key={i}
                                          className={`h-3 w-3 ${
                                            i < Math.floor(receivedQuote.rating)
                                              ? "text-yellow-400 fill-current"
                                              : "text-gray-300"
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-gray-600">On-Time Rate:</span>
                                  <span className="text-sm text-gray-900">{receivedQuote.onTimeRate}%</span>
                                </div>

                                {receivedQuote.isEdited && receivedQuote.notes && (
                                  <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-blue-700">
                                    <strong>Notes:</strong> {receivedQuote.notes}
                                  </div>
                                )}
                              </div>

                              <div className="flex gap-2 mt-3 pt-3 border-t">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditReceivedQuote(receivedQuote)}
                                  className="flex-1 bg-transparent"
                                >
                                  <Edit3 className="h-4 w-4 mr-2" />
                                  Edit
                                </Button>
                                {receivedQuote.indicators.includes("SELECTED") ? (
                                  <Button
                                    size="sm"
                                    disabled
                                    className="flex-1 bg-gray-100 text-gray-500 cursor-not-allowed"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Quote Selected
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      if (quote) {
                                        const customerPrice =
                                          quote.pricing?.totalPrice || Math.round(receivedQuote.quoteAmount * 1.3)
                                        setQuote({
                                          ...quote,
                                          status: "ready_for_review",
                                          statusLabel: "Ready for Review",
                                          pricing: {
                                            pricePerVehicle: Math.round(customerPrice / quote.vehicles.length),
                                            totalPrice: customerPrice,
                                            validUntil:
                                              quote.pricing?.validUntil ||
                                              format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
                                            margin: calculateMargin(customerPrice, receivedQuote.quoteAmount),
                                            carrierCost: receivedQuote.quoteAmount,
                                          },
                                          responseDate: new Date().toISOString().split("T")[0],
                                        })
                                        setCarrierCost(receivedQuote.quoteAmount)
                                      }
                                    }}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Use This Quote
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Rate Sourcing Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Sourcing Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Carriers Contacted:</span>
                        <span className="text-sm font-medium text-gray-900">
                          {carriers.filter((c) => c.requestStatus !== "not_contacted").length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Quotes Received:</span>
                        <span className="text-sm font-medium text-gray-900">
                          {getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Response Rate:</span>
                        <span className="text-sm font-medium text-gray-900">
                          {carriers.filter((c) => c.requestStatus !== "not_contacted").length > 0
                            ? Math.round(
                                (getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length /
                                  carriers.filter((c) => c.requestStatus !== "not_contacted").length) *
                                  100,
                              )
                            : 0}
                          %
                        </span>
                      </div>
                      {getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length > 0 && (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Best Quote:</span>
                            <span className="text-sm font-medium text-green-600">
                              $
                              {Math.min(
                                ...getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).map(
                                  (q) => q.quoteAmount,
                                ),
                              ).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Average Quote:</span>
                            <span className="text-sm font-medium text-gray-900">
                              $
                              {Math.round(
                                getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).reduce(
                                  (sum, q) => sum + q.quoteAmount,
                                  0,
                                ) / getStatusSpecificQuotes(quote.status, quote.id, quote, carrierCost).length,
                              ).toLocaleString()}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="communication" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Communication History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <MessageCircle className="h-12 w-12 mx-auto" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No communications yet</h3>
                  <p className="text-gray-500 mb-4">
                    All emails, calls, and messages related to this quote will appear here.
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Documents & Files</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <FileText className="h-12 w-12 mx-auto" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No documents uploaded</h3>
                  <p className="text-gray-500 mb-4">
                    Upload contracts, photos, or other documents related to this quote.
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Quote Modal */}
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
                <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editQuoteData.validUntil ? format(editQuoteData.validUntil, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={editQuoteData.validUntil}
                      onSelect={(date) => {
                        setEditQuoteData({ ...editQuoteData, validUntil: date })
                        setShowDatePicker(false)
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowEditQuoteModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleEditQuote} className="bg-blue-600 hover:bg-blue-700">
                  Save Changes
                </Button>
              </div>
            </div>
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
              <div>
                <Label htmlFor="editTransitDays">Transit Days</Label>
                <Input
                  id="editTransitDays"
                  type="number"
                  value={editReceivedQuoteData.transitDays || ""}
                  onChange={(e) =>
                    setEditReceivedQuoteData({
                      ...editReceivedQuoteData,
                      transitDays: Number.parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="Enter transit days"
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
                <Button onClick={handleSaveEditedQuote} className="bg-blue-600 hover:bg-blue-700">
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Manual Quote Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={setShowManualQuoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Manual Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="carrierSearch">Carrier</Label>
                <div className="relative">
                  <Input
                    id="carrierSearch"
                    value={carrierSearchTerm}
                    onChange={(e) => {
                      setCarrierSearchTerm(e.target.value)
                      setShowCarrierDropdown(true)
                    }}
                    onFocus={() => setShowCarrierDropdown(true)}
                    placeholder="Search and select carrier..."
                  />
                  {showCarrierDropdown && carrierSearchTerm && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {filteredCarriersForManual.length > 0 ? (
                        filteredCarriersForManual.map((carrier) => (
                          <div
                            key={carrier.id}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => handleCarrierSelection(carrier.id, carrier.name)}
                          >
                            <div className="font-medium text-gray-900">{carrier.name}</div>
                            <div className="text-sm text-gray-500">{carrier.dotNumber}</div>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-gray-500">No carriers found</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="manualQuoteAmount">Quote Amount ($)</Label>
                <Input
                  id="manualQuoteAmount"
                  type="number"
                  value={manualQuoteData.quoteAmount || ""}
                  onChange={(e) =>
                    setManualQuoteData({ ...manualQuoteData, quoteAmount: Number.parseFloat(e.target.value) || 0 })
                  }
                  placeholder="Enter quote amount"
                />
              </div>
              <div>
                <Label htmlFor="manualTransitTime">Transit Time</Label>
                <Input
                  id="manualTransitTime"
                  value={manualQuoteData.transitTime}
                  onChange={(e) => setManualQuoteData({ ...manualQuoteData, transitTime: e.target.value })}
                  placeholder="e.g., 3-5 days"
                />
              </div>
              <div>
                <Label htmlFor="manualNotes">Notes (Optional)</Label>
                <Textarea
                  id="manualNotes"
                  value={manualQuoteData.notes}
                  onChange={(e) => setManualQuoteData({ ...manualQuoteData, notes: e.target.value })}
                  placeholder="Add any notes about this manual quote..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowManualQuoteModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddManualQuote} className="bg-blue-600 hover:bg-blue-700">
                  Add Quote
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Follow-up Modal */}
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
                <Button onClick={handleSendFollowUp} className="bg-blue-600 hover:bg-blue-700">
                  <Send className="h-4 w-4 mr-2" />
                  Send Follow-up
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Quote Request Confirmation Modal */}
        <Dialog open={showQuoteRequestConfirmation} onOpenChange={setShowQuoteRequestConfirmation}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Quote Requests Sent</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center justify-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-gray-900 mb-2">
                  Quote requests have been sent to {requestedCarrierNames.length} carrier
                  {requestedCarrierNames.length !== 1 ? "s" : ""}:
                </p>
                <div className="space-y-1 mb-4">
                  {requestedCarrierNames.map((name, index) => (
                    <p key={index} className="text-sm text-gray-600">
                      • {name}
                    </p>
                  ))}
                </div>
                <p className="text-sm text-gray-500">You'll be notified when carriers respond with their quotes.</p>
              </div>
              <div className="flex justify-center">
                <Button
                  onClick={() => setShowQuoteRequestConfirmation(false)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Got it
                </Button>
              </div>
            </div>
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
                    <span className="text-blue-900 font-medium">{quote.customer.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Quote Amount:</span>
                    <span className="text-blue-900 font-medium">${quote.pricing?.totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Valid Until:</span>
                    <span className="text-blue-900 font-medium">{quote.pricing?.validUntil}</span>
                  </div>
                  {quote.pricing?.totalPrice && carrierCost === 0 && (
                    <div className="mt-2 p-2 bg-orange-50 border border-orange-200 rounded text-xs text-orange-700">
                      <strong>Note:</strong> This is a manual quote - carrier rates have not been sourced yet.
                    </div>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-600">
                The quote will be sent to {quote.customer.email} and the status will be updated to "Awaiting Response".
              </p>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowSendQuoteConfirmation(false)}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmSendQuote} className="bg-blue-600 hover:bg-blue-700">
                  <Send className="h-4 w-4 mr-2" />
                  Send Quote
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
                    <span className="text-green-900 font-medium">${quote.pricing?.totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Carrier:</span>
                    <span className="text-green-900 font-medium">{getSelectedCarrierName()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Margin:</span>
                    <span className="text-green-900 font-medium">
                      {quote.pricing?.totalPrice && carrierCost > 0
                        ? `${calculateMargin(quote.pricing.totalPrice, carrierCost)}%`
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
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="notifySMS"
                    checked={acceptQuoteData.notifySMS}
                    onChange={(e) => setAcceptQuoteData({ ...acceptQuoteData, notifySMS: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="notifySMS" className="text-sm">
                    Send SMS notification
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="scheduleFollowUp"
                    checked={acceptQuoteData.scheduleFollowUp}
                    onChange={(e) => setAcceptQuoteData({ ...acceptQuoteData, scheduleFollowUp: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="scheduleFollowUp" className="text-sm">
                    Schedule follow-up call
                  </Label>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowAcceptQuoteModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmAcceptQuote} className="bg-green-600 hover:bg-green-700">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Accept Quote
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
                <Button variant="outline" onClick={() => setShowDeclineQuoteModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmDeclineQuote}
                  className="bg-red-600 hover:bg-red-700 text-white border-red-600"
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Decline Quote
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
