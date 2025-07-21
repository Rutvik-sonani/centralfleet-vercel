"use client"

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
  Upload,
  FileText,
  Phone,
  Mail,
  Map,
  Search,
  Send,
  Users,
  User,
  Calendar,
  Star,
  Share,
  Truck,
  Calculator,
  AlertCircle,
} from "lucide-react"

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
}

interface Carrier {
  id: string
  name: string
  rating: number
  onTimeRate: number
  responseTime: string
  lastQuote?: {
    amount: number
    date: string
  }
  capacity: string
  coverage: string[]
  specialties: string[]
  insurance: string
  equipment: string[]
  contact: {
    phone: string
    email: string
  }
  performance: {
    totalJobs: number
    avgResponseTime: string
    customerRating: number
  }
  requestStatus: "not_contacted" | "sent" | "responded" | "expired" | "follow_up_sent"
  requestTime?: string
  followUpCount?: number
  lastFollowUp?: string
  isPreferred?: boolean
  preferredPriority?: "high" | "medium" | "low"
  autoRequest?: boolean
}

interface ReceivedQuote {
  id: string
  carrierId: string
  carrierName: string
  quoteAmount: number
  originalAmount?: number
  transitTime: string
  receivedTime: string
  rating: number
  onTimeRate: number
  isEdited: boolean
  editReason?: string
  indicators: string[]
}

interface UseQuoteData {
  carrierId: string
  carrierName: string
  carrierQuoteAmount: number
  customerPrice: number
  marginPercentage: number
  quoteValidityDays: number
  specialTerms: string
}

// Enhanced sample data with FIXED statuses to match quote list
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

// Enhanced carrier data with preferences and follow-up tracking
const sampleCarriers: Carrier[] = [
  {
    id: "CAR-001",
    name: "Elite Vehicle Logistics",
    rating: 4.9,
    onTimeRate: 99,
    responseTime: "1.5 hours",
    lastQuote: { amount: 2100, date: "Dec 28, 2024" },
    capacity: "4 vehicles",
    coverage: ["ON", "BC", "AB", "QC"],
    specialties: ["Luxury Vehicles", "Enclosed Transport", "White Glove Service"],
    insurance: "$3M Coverage",
    equipment: ["Enclosed Trailers", "Climate Controlled"],
    contact: {
      phone: "(647) 555-0505",
      email: "premium@elitevehicle.com",
    },
    performance: {
      totalJobs: 87,
      avgResponseTime: "1.2 hours",
      customerRating: 4.9,
    },
    requestStatus: "responded",
    requestTime: "1hr ago",
    isPreferred: true,
    preferredPriority: "high",
    autoRequest: true,
    followUpCount: 0,
  },
  {
    id: "CAR-002",
    name: "Premium Transport Co.",
    rating: 4.8,
    onTimeRate: 96,
    responseTime: "2.5 hours",
    lastQuote: { amount: 1850, date: "Dec 15, 2024" },
    capacity: "8 vehicles",
    coverage: ["ON", "BC", "AB"],
    specialties: ["Enclosed Transport", "Luxury Vehicles"],
    insurance: "$1M Coverage",
    equipment: ["Enclosed Trailers", "Open Trailers"],
    contact: {
      phone: "(416) 555-0101",
      email: "dispatch@premiumtransport.com",
    },
    performance: {
      totalJobs: 245,
      avgResponseTime: "2.1 hours",
      customerRating: 4.8,
    },
    requestStatus: "responded",
    requestTime: "3hr ago",
    isPreferred: true,
    preferredPriority: "medium",
    autoRequest: false,
    followUpCount: 0,
  },
  {
    id: "CAR-003",
    name: "Reliable Carriers Inc.",
    rating: 4.7,
    onTimeRate: 98,
    responseTime: "3.2 hours",
    capacity: "6 vehicles",
    coverage: ["ON", "QC"],
    specialties: ["Express Delivery", "High-Value Cargo"],
    insurance: "$1.5M Coverage",
    equipment: ["Enclosed Trailers"],
    contact: {
      phone: "(613) 555-0303",
      email: "service@reliablecarriers.com",
    },
    performance: {
      totalJobs: 156,
      avgResponseTime: "2.8 hours",
      customerRating: 4.7,
    },
    requestStatus: "follow_up_sent",
    requestTime: "2hr ago",
    followUpCount: 1,
    lastFollowUp: "1hr ago",
    isPreferred: false,
    preferredPriority: "low",
    autoRequest: false,
  },
  {
    id: "CAR-004",
    name: "Cross Country Logistics",
    rating: 4.6,
    onTimeRate: 94,
    responseTime: "1.8 hours",
    lastQuote: { amount: 1750, date: "Jan 5, 2025" },
    capacity: "12 vehicles",
    coverage: ["ON", "QC", "BC", "AB"],
    specialties: ["Long Distance", "Multi-Vehicle"],
    insurance: "$2M Coverage",
    equipment: ["Open Trailers", "Flatbeds"],
    contact: {
      phone: "(514) 555-0202",
      email: "quotes@crosscountry.com",
    },
    performance: {
      totalJobs: 189,
      avgResponseTime: "1.9 hours",
      customerRating: 4.6,
    },
    requestStatus: "responded",
    requestTime: "2hr ago",
    isPreferred: false,
    preferredPriority: "medium",
    autoRequest: false,
    followUpCount: 0,
  },
  {
    id: "CAR-005",
    name: "Swift Auto Transport",
    rating: 4.4,
    onTimeRate: 92,
    responseTime: "4.1 hours",
    lastQuote: { amount: 1950, date: "Nov 23, 2024" },
    capacity: "10 vehicles",
    coverage: ["ON", "BC"],
    specialties: ["Standard Transport", "Budget Options"],
    insurance: "$1M Coverage",
    equipment: ["Open Trailers"],
    contact: {
      phone: "(905) 555-0404",
      email: "dispatch@swiftauto.com",
    },
    performance: {
      totalJobs: 298,
      avgResponseTime: "3.8 hours",
      customerRating: 4.4,
    },
    requestStatus: "sent",
    requestTime: "1 day ago",
    isPreferred: false,
    preferredPriority: "low",
    autoRequest: false,
    followUpCount: 0,
  },
  // Additional carriers for pagination testing
  {
    id: "CAR-006",
    name: "National Auto Movers",
    rating: 4.3,
    onTimeRate: 91,
    responseTime: "3.5 hours",
    capacity: "15 vehicles",
    coverage: ["ON", "QC", "BC", "AB", "MB"],
    specialties: ["Cross Country", "Fleet Transport"],
    insurance: "$2M Coverage",
    equipment: ["Open Trailers", "Enclosed Trailers"],
    contact: {
      phone: "(403) 555-0606",
      email: "dispatch@nationalauto.com",
    },
    performance: {
      totalJobs: 412,
      avgResponseTime: "3.2 hours",
      customerRating: 4.3,
    },
    requestStatus: "not_contacted",
    isPreferred: false,
    preferredPriority: "low",
    autoRequest: false,
    followUpCount: 0,
  },
  {
    id: "CAR-007",
    name: "Express Vehicle Solutions",
    rating: 4.5,
    onTimeRate: 93,
    responseTime: "2.8 hours",
    capacity: "7 vehicles",
    coverage: ["ON", "QC"],
    specialties: ["Express Delivery", "Same Day"],
    insurance: "$1.5M Coverage",
    equipment: ["Enclosed Trailers"],
    contact: {
      phone: "(514) 555-0707",
      email: "express@vehiclesolutions.com",
    },
    performance: {
      totalJobs: 203,
      avgResponseTime: "2.5 hours",
      customerRating: 4.5,
    },
    requestStatus: "not_contacted",
    isPreferred: false,
    preferredPriority: "medium",
    autoRequest: false,
    followUpCount: 0,
  },
]

// Sample received quotes - simplified
const sampleReceivedQuotes: ReceivedQuote[] = [
  {
    id: "RQ-001",
    carrierId: "CAR-002",
    carrierName: "Premium Transport Co.",
    quoteAmount: 1850,
    originalAmount: 1850,
    transitTime: "4-5 days",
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
    quoteAmount: 1750,
    originalAmount: 1800,
    transitTime: "5-6 days",
    receivedTime: "2hr ago",
    rating: 4.6,
    onTimeRate: 94,
    isEdited: true,
    editReason: "Negotiated rate",
    indicators: ["CHEAPEST"],
  },
  {
    id: "RQ-003",
    carrierId: "CAR-001",
    carrierName: "Elite Vehicle Logistics",
    quoteAmount: 2100,
    transitTime: "3-4 days",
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
      return "bg-yellow-100 text-yellow-800"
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

export default function QuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.quoteId as string
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(false)

  // Rate sourcing state
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([])
  const [carriers, setCarriers] = useState<Carrier[]>(sampleCarriers)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [carriersPerPage] = useState(10)
  const [sortBy, setSortBy] = useState<"rating" | "onTime" | "responseTime">("rating")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  // Modal states
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [showUseQuoteModal, setShowUseQuoteModal] = useState(false)
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [selectedCarrierForFollowUp, setSelectedCarrierForFollowUp] = useState<Carrier | null>(null)

  // Form states
  const [manualQuoteData, setManualQuoteData] = useState({
    carrierId: "",
    carrierName: "",
    quoteAmount: 0,
    transitTime: "",
    source: "phone",
    notes: "",
  })

  const [useQuoteData, setUseQuoteData] = useState<UseQuoteData>({
    carrierId: "",
    carrierName: "",
    carrierQuoteAmount: 0,
    customerPrice: 0,
    marginPercentage: 30,
    quoteValidityDays: 7,
    specialTerms: "",
  })

  const [followUpData, setFollowUpData] = useState({
    subject: "",
    message: "",
    template: "standard",
  })

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const quoteData = sampleQuoteData[quoteId]
      setQuote(quoteData || null)
      setIsLoading(false)
    }

    fetchQuote()
  }, [quoteId])

  const handleBack = () => {
    router.push("/quotes")
  }

  // Rate sourcing functions
  const filteredCarriers = carriers.filter((carrier) => {
    const matchesSearch = searchTerm
      ? carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        carrier.specialties.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()))
      : true

    return matchesSearch
  })

  // Enhanced sorting with preferred carriers priority
  const sortedCarriers = [...filteredCarriers].sort((a, b) => {
    // First, prioritize preferred carriers
    if (a.isPreferred && !b.isPreferred) return -1
    if (!a.isPreferred && b.isPreferred) return 1

    // Then sort by preferred priority if both are preferred
    if (a.isPreferred && b.isPreferred) {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      const aPriority = priorityOrder[a.preferredPriority || "low"]
      const bPriority = priorityOrder[b.preferredPriority || "low"]
      if (aPriority !== bPriority) return bPriority - aPriority
    }

    // Finally sort by selected criteria
    let comparison = 0
    switch (sortBy) {
      case "rating":
        comparison = b.rating - a.rating
        break
      case "onTime":
        comparison = b.onTimeRate - a.onTimeRate
        break
      case "responseTime":
        const aTime = Number.parseFloat(a.responseTime)
        const bTime = Number.parseFloat(b.responseTime)
        comparison = aTime - bTime
        break
    }

    return sortOrder === "desc" ? comparison : -comparison
  })

  // Pagination
  const totalPages = Math.ceil(sortedCarriers.length / carriersPerPage)
  const startIndex = (currentPage - 1) * carriersPerPage
  const paginatedCarriers = sortedCarriers.slice(startIndex, startIndex + carriersPerPage)

  // Get recommended carriers (preferred first, then top rated)
  const recommendedCarriers = sortedCarriers.filter((c) => c.isPreferred || c.rating >= 4.5).slice(0, 5)

  const handleCarrierSelect = (carrierId: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(carrierId) ? prev.filter((id) => id !== carrierId) : [...prev, carrierId],
    )
  }

  const handleQuoteSelect = (quoteId: string) => {
    setSelectedQuotes((prev) => (prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [...prev, quoteId]))
  }

  const handleSelectAllRecommended = () => {
    const recommendedIds = recommendedCarriers.map((c) => c.id)
    setSelectedCarriers(recommendedIds)
  }

  const handleSelectTop5 = () => {
    const top5Ids = sortedCarriers.slice(0, 5).map((c) => c.id)
    setSelectedCarriers(top5Ids)
  }

  const handleRequestQuotes = () => {
    if (selectedCarriers.length === 0) {
      alert("Please select at least one carrier")
      return
    }

    // Update carrier statuses to "sent"
    setCarriers((prev) =>
      prev.map((carrier) =>
        selectedCarriers.includes(carrier.id)
          ? { ...carrier, requestStatus: "sent" as const, requestTime: "Just now" }
          : carrier,
      ),
    )

    alert(`Quote requests sent to ${selectedCarriers.length} carriers!`)
    setSelectedCarriers([])
  }

  const handleAddManualQuote = () => {
    if (!manualQuoteData.carrierId || !manualQuoteData.quoteAmount) {
      alert("Please select a carrier and enter a quote amount.")
      return
    }

    alert(`Manual quote added for ${manualQuoteData.carrierName}!`)
    setShowManualQuoteModal(false)
    setManualQuoteData({
      carrierId: "",
      carrierName: "",
      quoteAmount: 0,
      transitTime: "",
      source: "phone",
      notes: "",
    })
  }

  const handleUseSelectedQuote = () => {
    if (selectedQuotes.length !== 1) {
      alert("Please select exactly one quote to use.")
      return
    }

    const selectedQuote = sampleReceivedQuotes.find((q) => selectedQuotes.includes(q.id))
    if (!selectedQuote) return

    const suggestedPrice = Math.round(selectedQuote.quoteAmount * 1.3)
    setUseQuoteData({
      carrierId: selectedQuote.carrierId,
      carrierName: selectedQuote.carrierName,
      carrierQuoteAmount: selectedQuote.quoteAmount,
      customerPrice: suggestedPrice,
      marginPercentage: 30,
      quoteValidityDays: 7,
      specialTerms: "",
    })
    setShowUseQuoteModal(true)
  }

  const handleCreateCustomerQuote = () => {
    alert(
      `Customer quote created!
Carrier: ${useQuoteData.carrierName}
Price: $${useQuoteData.customerPrice.toLocaleString()}
Margin: ${useQuoteData.marginPercentage}%`,
    )
    setShowUseQuoteModal(false)
    setSelectedQuotes([])

    // Update quote status
    if (quote) {
      setQuote({
        ...quote,
        status: "ready_for_review",
        statusLabel: "Ready for Review",
        pricing: {
          pricePerVehicle: useQuoteData.customerPrice,
          totalPrice: useQuoteData.customerPrice,
          validUntil: new Date(Date.now() + useQuoteData.quoteValidityDays * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0],
          margin: useQuoteData.marginPercentage,
          carrierCost: useQuoteData.carrierQuoteAmount,
        },
      })
    }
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

    // Update carrier status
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

    alert(`Follow-up sent to ${selectedCarrierForFollowUp.name}!`)
    setShowFollowUpModal(false)
    setSelectedCarrierForFollowUp(null)
  }

  const updateCustomerPrice = (newPrice: number) => {
    const margin = Math.round(((newPrice - useQuoteData.carrierQuoteAmount) / newPrice) * 100)
    setUseQuoteData((prev) => ({
      ...prev,
      customerPrice: newPrice,
      marginPercentage: margin,
    }))
  }

  const updateMargin = (newMargin: number) => {
    const customerPrice = Math.round(useQuoteData.carrierQuoteAmount / (1 - newMargin / 100))
    setUseQuoteData((prev) => ({
      ...prev,
      customerPrice: customerPrice,
      marginPercentage: newMargin,
    }))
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

  // Get progress steps with proper sync to header status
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

    // Add final step based on outcome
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
                  <Calendar className="h-4 w-4" />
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
        <Tabs defaultValue="overview" className="space-y-4">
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
                      {getProgressSteps(quote.status).map((step, index, steps) => (
                        <div key={step.id} className="flex items-start">
                          <div className="flex flex-col items-center mr-4">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                                step.completed
                                  ? step.current
                                    ? "bg-blue-600 border-blue-600 text-white"
                                    : "bg-green-600 border-green-600 text-white"
                                  : "bg-white border-gray-300 text-gray-400"
                              }`}
                            >
                              {step.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                            </div>
                            {index < steps.length - 1 && (
                              <div
                                className={`w-0.5 h-8 mt-2 ${steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"}`}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p
                              className={`text-sm font-medium ${
                                step.completed ? (step.current ? "text-blue-600" : "text-gray-900") : "text-gray-400"
                              }`}
                            >
                              {step.label}
                            </p>
                            {step.date && <p className="text-xs text-gray-500 mt-1">{step.date}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <Package className="h-5 w-5 mr-2" />
                      Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">VIN</p>
                        <p className="text-sm text-gray-900 font-mono">{quote.vehicles[0]?.vin}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Condition</p>
                        <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.condition}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Transport Type</p>
                        <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.transportType}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Route Information */}
                <Card>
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
                      <p className="text-sm text-gray-600 mb-2">{quote.route.pickup.address}</p>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2" />
                          Pickup Date: {quote.route.pickup.date}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact: {quote.route.pickup.contact} - {quote.route.pickup.phone}
                        </div>
                      </div>
                    </div>

                    <div className="border-l-4 border-blue-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                      <p className="text-sm text-gray-600 mb-2">{quote.route.delivery.address}</p>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2" />
                          Delivery Date: {quote.route.delivery.date}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}
                        </div>
                      </div>
                    </div>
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
                {/* Quote Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <DollarSign className="h-5 w-5 mr-2" />
                      Quote Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {quote.status === "new_request" || quote.status === "sourcing_rates" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">
                            {quote.status === "new_request" ? "Ready to Begin" : "Sourcing Rates"}
                          </span>
                        </div>
                        <p className="text-sm text-orange-700">
                          {quote.status === "new_request"
                            ? "Use 'Rate Sourcing' tab to request carrier quotes"
                            : "Waiting for carrier quotes to be received"}
                        </p>
                      </div>
                    ) : quote.pricing ? (
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Customer Price</p>
                          <p className="text-2xl font-bold text-gray-900">
                            ${quote.pricing.totalPrice.toLocaleString()}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-500">Carrier Cost</p>
                            <p className="text-gray-900">${quote.pricing.carrierCost.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Margin</p>
                            <p className="text-green-600 font-semibold">{quote.pricing.margin}%</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Valid Until</p>
                          <p className="text-sm text-gray-900">{quote.pricing.validUntil}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">Quote amount pending</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <User className="h-5 w-5 mr-2" />
                      Customer Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Company</p>
                      <p
                        className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                        onClick={() => router.push(`/customers/${quote.customer.id}`)}
                      >
                        {quote.customer.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Contact Person</p>
                      <p className="text-sm text-gray-900">{quote.customer.contact}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        <a href={`tel:${quote.customer.phone}`} className="hover:text-blue-600">
                          {quote.customer.phone}
                        </a>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        <a href={`mailto:${quote.customer.email}`} className="hover:text-blue-600">
                          {quote.customer.email}
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button variant="outline" className="w-full justify-start bg-transparent">
                      <Share className="h-4 w-4 mr-2" />
                      Share Quote
                    </Button>
                    <Button variant="outline" className="w-full justify-start bg-transparent">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Send Message
                    </Button>
                    <Button variant="outline" className="w-full justify-start bg-transparent">
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rate-sourcing" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Received Quotes & Carrier Directory */}
              <div className="lg:col-span-2 space-y-6">
                {/* Received Quotes Section - Enhanced with Selection */}
                {sampleReceivedQuotes.length > 0 && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Received Quotes ({sampleReceivedQuotes.length})</CardTitle>
                        <div className="flex items-center gap-2">
                          {selectedQuotes.length === 1 && (
                            <Button
                              onClick={handleUseSelectedQuote}
                              className="bg-green-600 hover:bg-green-700"
                              size="sm"
                            >
                              <Calculator className="h-4 w-4 mr-2" />
                              Use Selected Quote
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowManualQuoteModal(true)}
                            className="bg-transparent"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Manual Quote
                          </Button>
                        </div>
                      </div>
                      {selectedQuotes.length > 1 && (
                        <div className="flex items-center gap-2 mt-2 p-2 bg-orange-50 border border-orange-200 rounded">
                          <AlertCircle className="h-4 w-4 text-orange-600" />
                          <span className="text-sm text-orange-800">
                            Please select only one quote to create a customer quote.
                          </span>
                        </div>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {sampleReceivedQuotes.map((receivedQuote) => {
                          const isSelected = selectedQuotes.includes(receivedQuote.id)

                          return (
                            <div
                              key={receivedQuote.id}
                              className={`border rounded-lg p-4 transition-all duration-200 hover:shadow-sm ${
                                isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                {/* Checkbox */}
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleQuoteSelect(receivedQuote.id)}
                                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />

                                {/* Quote Icon */}
                                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                  <DollarSign className="h-5 w-5 text-green-600" />
                                </div>

                                {/* Quote Info */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold text-gray-900">{receivedQuote.carrierName}</h4>
                                    {receivedQuote.indicators.map((indicator) => (
                                      <Badge
                                        key={indicator}
                                        className={`${getIndicatorColor(indicator)} text-xs px-2 py-1`}
                                      >
                                        {indicator}
                                      </Badge>
                                    ))}
                                    {receivedQuote.isEdited && (
                                      <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-1">EDITED</Badge>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                    <div className="flex items-center gap-1">
                                      <Star className="h-4 w-4 text-yellow-500" />
                                      <span>{receivedQuote.rating}</span>
                                    </div>
                                    <span>{receivedQuote.onTimeRate}% on-time</span>
                                    <span>Transit: {receivedQuote.transitTime}</span>
                                    <span>Received: {receivedQuote.receivedTime}</span>
                                  </div>

                                  {receivedQuote.isEdited && receivedQuote.editReason && (
                                    <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded inline-block">
                                      {receivedQuote.editReason}
                                    </div>
                                  )}
                                </div>

                                {/* Quote Amount */}
                                <div className="text-right flex-shrink-0">
                                  <p className="text-xl font-bold text-gray-900">
                                    ${receivedQuote.quoteAmount.toLocaleString()}
                                  </p>
                                  {receivedQuote.isEdited && receivedQuote.originalAmount && (
                                    <p className="text-sm text-gray-500 line-through">
                                      ${receivedQuote.originalAmount.toLocaleString()}
                                    </p>
                                  )}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Button variant="outline" size="sm" className="bg-transparent">
                                    Edit
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Carrier Directory */}
                <Card>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <CardTitle className="text-lg">Carrier Directory</CardTitle>
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search carriers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 w-64"
                          />
                        </div>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as "rating" | "onTime" | "responseTime")}
                          className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                        >
                          <option value="rating">Sort by Rating</option>
                          <option value="onTime">Sort by On-Time %</option>
                          <option value="responseTime">Sort by Response Time</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAllRecommended}
                        className="bg-transparent"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Select All Recommended
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleSelectTop5} className="bg-transparent">
                        <Star className="h-4 w-4 mr-2" />
                        Select Top 5
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {paginatedCarriers.map((carrier) => {
                        const isSelected = selectedCarriers.includes(carrier.id)
                        const hasResponded = carrier.requestStatus === "responded"
                        const needsFollowUp =
                          carrier.requestStatus === "sent" || carrier.requestStatus === "follow_up_sent"
                        const notContacted = carrier.requestStatus === "not_contacted"

                        return (
                          <div
                            key={carrier.id}
                            className={`border rounded-lg p-4 transition-all duration-200 hover:shadow-sm ${
                              isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              {/* Checkbox */}
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleCarrierSelect(carrier.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />

                              {/* Carrier Icon */}
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Truck className="h-5 w-5 text-blue-600" />
                              </div>

                              {/* Carrier Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold text-gray-900">{carrier.name}</h4>
                                  {carrier.isPreferred && (
                                    <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-1">RECOMMENDED</Badge>
                                  )}
                                </div>

                                <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 text-yellow-500" />
                                    <span>{carrier.rating}</span>
                                  </div>
                                  <span>{carrier.onTimeRate}% on-time</span>
                                  <span>Avg: {carrier.responseTime}</span>
                                  <span>{carrier.capacity}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {hasResponded && (
                                    <Badge className="bg-green-100 text-green-800 text-xs px-2 py-1">
                                      Responded {carrier.requestTime}
                                    </Badge>
                                  )}
                                  {needsFollowUp && carrier.requestStatus === "sent" && (
                                    <Badge className="bg-orange-100 text-orange-800 text-xs px-2 py-1">
                                      Sent {carrier.requestTime}
                                    </Badge>
                                  )}
                                  {needsFollowUp && carrier.requestStatus === "follow_up_sent" && (
                                    <Badge className="bg-blue-100 text-blue-800 text-xs px-2 py-1">
                                      Follow-up sent {carrier.lastFollowUp}
                                    </Badge>
                                  )}
                                  {notContacted && (
                                    <Badge className="bg-gray-100 text-gray-800 text-xs px-2 py-1">Not contacted</Badge>
                                  )}

                                  {carrier.lastQuote && (
                                    <span className="text-sm text-gray-500">
                                      Last: ${carrier.lastQuote.amount.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <Button variant="outline" size="sm" className="bg-transparent">
                                  View Profile
                                </Button>

                                {hasResponded && (
                                  <Button size="sm" className="bg-green-600 hover:bg-green-700">
                                    View Quote
                                  </Button>
                                )}

                                {needsFollowUp && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleFollowUp(carrier)}
                                    className="bg-orange-600 hover:bg-orange-700 text-white border-orange-600"
                                  >
                                    Follow Up
                                  </Button>
                                )}

                                {notContacted && (
                                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                                    Contact
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between mt-6">
                        <p className="text-sm text-gray-600">
                          Showing {startIndex + 1}-{Math.min(startIndex + carriersPerPage, sortedCarriers.length)} of{" "}
                          {sortedCarriers.length} carriers
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="bg-transparent"
                          >
                            Previous
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="bg-transparent"
                          >
                            Next
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Request Quotes Button */}
                    {selectedCarriers.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-gray-200">
                        <Button
                          onClick={handleRequestQuotes}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          size="lg"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Request Quotes from Selected ({selectedCarriers.length})
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Quote Statistics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quote Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 text-sm">
                      <div className="text-center p-3 bg-green-50 rounded-lg">
                        <p className="text-2xl font-bold text-green-600">{sampleReceivedQuotes.length}</p>
                        <p className="text-green-800">Quotes Received</p>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded-lg">
                        <p className="text-2xl font-bold text-orange-600">
                          {carriers.filter((c) => c.requestStatus === "sent").length}
                        </p>
                        <p className="text-orange-800">Pending</p>
                      </div>
                    </div>

                    {sampleReceivedQuotes.length > 0 && (
                      <div className="pt-4 border-t border-gray-200">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Lowest Quote:</span>
                            <span className="font-semibold text-green-600">
                              ${Math.min(...sampleReceivedQuotes.map((q) => q.quoteAmount)).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Highest Quote:</span>
                            <span className="font-semibold text-red-600">
                              ${Math.max(...sampleReceivedQuotes.map((q) => q.quoteAmount)).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Average:</span>
                            <span className="font-semibold text-gray-900">
                              $
                              {Math.round(
                                sampleReceivedQuotes.reduce((sum, q) => sum + q.quoteAmount, 0) /
                                  sampleReceivedQuotes.length,
                              ).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Request Status */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Request Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Sent:</span>
                      <span className="font-medium">
                        {
                          carriers.filter((c) => ["sent", "responded", "follow_up_sent"].includes(c.requestStatus))
                            .length
                        }
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Responded:</span>
                      <span className="font-medium text-green-600">
                        {carriers.filter((c) => c.requestStatus === "responded").length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Pending:</span>
                      <span className="font-medium text-orange-600">
                        {carriers.filter((c) => c.requestStatus === "sent").length}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="communication" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Communication History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No communication history available</p>
                  <p className="text-sm text-gray-400 mt-1">Messages and emails will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No documents uploaded</p>
                  <p className="text-sm text-gray-400 mt-1">Upload documents related to this quote</p>
                  <Button variant="outline" className="mt-4 bg-transparent">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Manual Quote Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={setShowManualQuoteModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Manual Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="carrier-select">Select Carrier</Label>
                <select
                  id="carrier-select"
                  value={manualQuoteData.carrierId}
                  onChange={(e) => {
                    const carrier = carriers.find((c) => c.id === e.target.value)
                    setManualQuoteData((prev) => ({
                      ...prev,
                      carrierId: e.target.value,
                      carrierName: carrier?.name || "",
                    }))
                  }}
                  className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">Choose a carrier...</option>
                  {carriers.map((carrier) => (
                    <option key={carrier.id} value={carrier.id}>
                      {carrier.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="quote-amount">Quote Amount ($)</Label>
                <Input
                  id="quote-amount"
                  type="number"
                  value={manualQuoteData.quoteAmount || ""}
                  onChange={(e) =>
                    setManualQuoteData((prev) => ({ ...prev, quoteAmount: Number.parseFloat(e.target.value) || 0 }))
                  }
                  placeholder="Enter quote amount"
                />
              </div>
              <div>
                <Label htmlFor="transit-time">Transit Time</Label>
                <Input
                  id="transit-time"
                  value={manualQuoteData.transitTime}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, transitTime: e.target.value }))}
                  placeholder="e.g., 3-5 days"
                />
              </div>
              <div>
                <Label htmlFor="source">Source</Label>
                <select
                  id="source"
                  value={manualQuoteData.source}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, source: e.target.value }))}
                  className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="phone">Phone Call</option>
                  <option value="email">Email</option>
                  <option value="text">Text Message</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={manualQuoteData.notes}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about this quote..."
                  rows={3}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button onClick={handleAddManualQuote} className="flex-1">
                  Add Quote
                </Button>
                <Button variant="outline" onClick={() => setShowManualQuoteModal(false)} className="bg-transparent">
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Use Quote Modal */}
        <Dialog open={showUseQuoteModal} onOpenChange={setShowUseQuoteModal}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Customer Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Selected Carrier Quote</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Carrier:</span>
                    <span className="font-medium">{useQuoteData.carrierName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Carrier Quote:</span>
                    <span className="font-medium">${useQuoteData.carrierQuoteAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customer-price">Customer Price ($)</Label>
                  <Input
                    id="customer-price"
                    type="number"
                    value={useQuoteData.customerPrice || ""}
                    onChange={(e) => updateCustomerPrice(Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <Label htmlFor="margin">Margin (%)</Label>
                  <Input
                    id="margin"
                    type="number"
                    value={useQuoteData.marginPercentage || ""}
                    onChange={(e) => updateMargin(Number.parseFloat(e.target.value) || 0)}
                    min="0"
                    max="100"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="validity">Quote Validity (Days)</Label>
                <Input
                  id="validity"
                  type="number"
                  value={useQuoteData.quoteValidityDays || ""}
                  onChange={(e) =>
                    setUseQuoteData((prev) => ({ ...prev, quoteValidityDays: Number.parseInt(e.target.value) || 7 }))
                  }
                  min="1"
                  max="30"
                />
              </div>

              <div>
                <Label htmlFor="special-terms">Special Terms (Optional)</Label>
                <Textarea
                  id="special-terms"
                  value={useQuoteData.specialTerms}
                  onChange={(e) => setUseQuoteData((prev) => ({ ...prev, specialTerms: e.target.value }))}
                  placeholder="Any special terms or conditions..."
                  rows={3}
                />
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Quote Summary</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Customer Price:</span>
                    <span className="font-bold text-blue-900">${useQuoteData.customerPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Carrier Cost:</span>
                    <span className="text-blue-900">${useQuoteData.carrierQuoteAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Profit:</span>
                    <span className="font-medium text-green-600">
                      ${(useQuoteData.customerPrice - useQuoteData.carrierQuoteAmount).toLocaleString()} (
                      {useQuoteData.marginPercentage}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleCreateCustomerQuote} className="flex-1">
                  Create Customer Quote
                </Button>
                <Button variant="outline" onClick={() => setShowUseQuoteModal(false)} className="bg-transparent">
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Follow-Up Modal */}
        <Dialog open={showFollowUpModal} onOpenChange={setShowFollowUpModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Send Follow-Up Email</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-sm">
                  <span className="text-gray-600">To:</span>{" "}
                  <span className="font-medium">{selectedCarrierForFollowUp?.name}</span>
                  <span className="text-gray-500 ml-2">({selectedCarrierForFollowUp?.contact.email})</span>
                </div>
              </div>

              <div>
                <Label htmlFor="template-select">Email Template</Label>
                <select
                  id="template-select"
                  value={followUpData.template}
                  onChange={(e) => {
                    const template = e.target.value
                    setFollowUpData((prev) => ({
                      ...prev,
                      template,
                      message: getFollowUpTemplate(template, selectedCarrierForFollowUp!, quote),
                    }))
                  }}
                  className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="standard">Standard Follow-Up</option>
                  <option value="urgent">Urgent Follow-Up</option>
                  <option value="friendly">Friendly Reminder</option>
                </select>
              </div>

              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={followUpData.subject}
                  onChange={(e) => setFollowUpData((prev) => ({ ...prev, subject: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={followUpData.message}
                  onChange={(e) => setFollowUpData((prev) => ({ ...prev, message: e.target.value }))}
                  rows={12}
                  className="font-mono text-sm"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSendFollowUp} className="flex-1">
                  <Send className="h-4 w-4 mr-2" />
                  Send Follow-Up
                </Button>
                <Button variant="outline" onClick={() => setShowFollowUpModal(false)} className="bg-transparent">
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
