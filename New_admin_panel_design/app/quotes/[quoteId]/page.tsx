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
  X,
  Edit,
  Share,
} from "lucide-react"
import "react-datepicker/dist/react-datepicker.css"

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
  carrierQuotes?: Array<{
    carrierId: string
    carrierName: string
    quote: number
    responseTime: string
    status: "pending" | "received" | "expired"
    validUntil: string
    rating: number
    onTimeRate: number
  }>
  communications?: Array<{
    id: string
    type: "email" | "call" | "sms"
    direction: "inbound" | "outbound"
    subject: string
    content: string
    timestamp: string
    recipient: string
  }>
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
  status: "available" | "busy" | "unavailable"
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
}

interface CarrierQuote {
  id: string
  carrierId: string
  carrierName: string
  quoteAmount: number
  requestDate: string
  responseTime: string
  status: "pending" | "received" | "expired" | "declined"
  validUntil: string
  rating: number
  onTimeRate: number
  ageDays: number
  ageStatus: "fresh" | "aging" | "expired"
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
    carrierQuotes: [
      {
        carrierId: "CAR-001",
        carrierName: "Premium Transport Co.",
        quote: 1850,
        responseTime: "2.5 hours",
        status: "received",
        validUntil: "2025-01-17",
        rating: 4.8,
        onTimeRate: 96,
      },
      {
        carrierId: "CAR-002",
        carrierName: "Cross Country Logistics",
        quote: 1750,
        responseTime: "1.8 hours",
        status: "received",
        validUntil: "2025-01-16",
        rating: 4.6,
        onTimeRate: 94,
      },
      {
        carrierId: "CAR-003",
        carrierName: "Reliable Carriers Inc.",
        quote: 0,
        responseTime: "4.2 hours",
        status: "pending",
        validUntil: "",
        rating: 4.7,
        onTimeRate: 98,
      },
    ],
  },
  // FIXED: QT-2025-001236 - Should be "Awaiting Response" (sent_to_customer)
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
    status: "sent_to_customer", // FIXED: Changed from ready_for_review to sent_to_customer
    statusLabel: "Awaiting Response", // FIXED: Changed from "Ready for Review" to "Awaiting Response"
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    assignedVA: "Sarah Johnson",
    priority: "low",
    specialRequirements: ["Standard Transport"],
  },
  // FIXED: QT-2025-001237 - Should be "Accepted" (quote_accepted)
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
    status: "quote_accepted", // FIXED: Changed from sent_to_customer to quote_accepted
    statusLabel: "Accepted", // FIXED: Changed from "Awaiting Response" to "Accepted"
    requestDate: "2025-01-07",
    responseDate: "2025-01-08",
    acceptedDate: "2025-01-09", // FIXED: Added accepted date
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

// Enhanced sample carrier data with transit times
const sampleCarriers: Carrier[] = [
  {
    id: "CAR-001",
    name: "Elite Vehicle Logistics",
    rating: 4.9,
    onTimeRate: 99,
    responseTime: "1.5 hours",
    lastQuote: { amount: 2100, date: "Dec 28, 2024" },
    status: "available",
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
  },
  {
    id: "CAR-002",
    name: "Premium Transport Co.",
    rating: 4.8,
    onTimeRate: 96,
    responseTime: "2.5 hours",
    lastQuote: { amount: 1850, date: "Dec 15, 2024" },
    status: "available",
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
  },
  {
    id: "CAR-003",
    name: "Reliable Carriers Inc.",
    rating: 4.7,
    onTimeRate: 98,
    responseTime: "3.2 hours",
    status: "busy",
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
  },
  {
    id: "CAR-004",
    name: "Cross Country Logistics",
    rating: 4.6,
    onTimeRate: 94,
    responseTime: "1.8 hours",
    lastQuote: { amount: 1750, date: "Jan 5, 2025" },
    status: "available",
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
  },
  {
    id: "CAR-005",
    name: "Swift Auto Transport",
    rating: 4.4,
    onTimeRate: 92,
    responseTime: "4.1 hours",
    lastQuote: { amount: 1950, date: "Nov 23, 2024" },
    status: "available",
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

const getCarrierStatusColor = (status: string) => {
  switch (status) {
    case "available":
      return "bg-green-100 text-green-800"
    case "busy":
      return "bg-orange-100 text-orange-800"
    case "unavailable":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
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
  const [showUseQuoteModal, setShowUseQuoteModal] = useState(false)
  const [selectedQuoteForUse, setSelectedQuoteForUse] = useState<CarrierQuote | null>(null)
  const [useQuoteData, setUseQuoteData] = useState<UseQuoteData>({
    carrierId: "",
    carrierName: "",
    carrierQuoteAmount: 0,
    customerPrice: 0,
    marginPercentage: 30,
    quoteValidityDays: 7,
    specialTerms: "",
  })

  // Add these state variables after the existing ones
  const [showEditQuoteModal, setShowEditQuoteModal] = useState(false)
  const [editingQuote, setEditingQuote] = useState<any>(null)
  const [editQuoteData, setEditQuoteData] = useState({
    amount: 0,
    transitTime: "",
    reason: "",
  })

  // Add manual quote state
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [manualQuoteData, setManualQuoteData] = useState({
    carrierId: "",
    carrierName: "",
    quoteAmount: 0,
    transitTime: "",
    source: "phone",
    notes: "",
  })

  // Quote editing state
  const [isEditingQuote, setIsEditingQuote] = useState(false)
  const [editQuotePrice, setEditQuotePrice] = useState(0)
  const [editValidDate, setEditValidDate] = useState("")

  // Track which quote was used for customer quote
  const [usedQuoteId, setUsedQuoteId] = useState<string | null>("rq-001") // Premium Transport Co. is used by default

  // Helper functions for dynamic rate sourcing
  const getReceivedQuotesForStatus = (status: string) => {
    const baseQuotes = [
      {
        id: "rq-001",
        carrierId: "CAR-002",
        carrierName: "Premium Transport Co.",
        quoteAmount: 1850,
        originalAmount: 1850,
        transitTime: "4-5 days",
        isSelected: usedQuoteId === "rq-001",
        isEdited: false,
        editReason: null,
        indicators: usedQuoteId === "rq-001" ? ["USED", "FASTEST"] : ["FASTEST"],
        receivedTime: "3hr ago",
      },
      {
        id: "rq-002",
        carrierId: "CAR-004",
        carrierName: "Cross Country Logistics",
        quoteAmount: 1750,
        originalAmount: 1800,
        transitTime: "4-5 days",
        isSelected: usedQuoteId === "rq-002",
        isEdited: true,
        editReason: "carrier-negotiation",
        indicators: ["CHEAPEST"],
        receivedTime: "2hr ago",
      },
    ]

    if (status === "new_request") {
      return []
    } else if (status === "sourcing_rates") {
      return baseQuotes
    } else {
      // For ready_for_review, sent_to_customer, accepted, declined - show all received quotes
      return [
        ...baseQuotes,
        {
          id: "rq-003",
          carrierId: "CAR-001",
          carrierName: "Elite Vehicle Logistics",
          quoteAmount: 2100,
          originalAmount: 2100,
          transitTime: "3-4 days",
          isSelected: usedQuoteId === "rq-003",
          isEdited: false,
          editReason: null,
          indicators: ["PREMIUM"],
          receivedTime: "1hr ago",
        },
      ]
    }
  }

  const getIndicatorColor = (indicator: string) => {
    switch (indicator) {
      case "USED":
        return "bg-blue-600 text-white"
      case "CHEAPEST":
        return "bg-green-600 text-white"
      case "FASTEST":
        return "bg-orange-600 text-white"
      case "PREMIUM":
        return "bg-purple-600 text-white"
      case "RECOMMENDED":
        return "bg-indigo-600 text-white"
      default:
        return "bg-gray-600 text-white"
    }
  }

  // Get dynamic carrier status based on quote workflow
  const getCarrierWorkflowStatus = (carrier: Carrier, quoteStatus: string) => {
    // Mock data for demonstration - in real app this would come from API
    const mockCarrierData: Record<string, any> = {
      "CAR-001": {
        hasQuote: false,
        wasContacted: false,
        status: "Ready to contact",
        statusTag: "Ready to contact",
        action: "Contact",
      },
      "CAR-002": {
        hasQuote: true,
        quoteAmount: 1850,
        wasContacted: true,
        status: "Quote: $1,850",
        statusTag: "Quote received",
        action: "View Quote",
      },
      "CAR-003": {
        hasQuote: false,
        wasContacted: true,
        timeSent: "3hr ago",
        status: "Sent 3hr ago",
        statusTag: "Sent 3hr ago",
        action: "Follow Up",
      },
      "CAR-004": {
        hasQuote: true,
        quoteAmount: 1750,
        wasContacted: true,
        status: "Quote: $1,750",
        statusTag: "Quote received",
        action: "View Quote",
      },
      "CAR-005": {
        hasQuote: false,
        wasContacted: true,
        timeSent: "1 day ago",
        status: "Sent 1 day ago",
        statusTag: "Sent 1 day ago",
        action: "Follow Up",
      },
    }

    return (
      mockCarrierData[carrier.id] || {
        hasQuote: false,
        wasContacted: false,
        status: "Ready to contact",
        statusTag: "Ready to contact",
        action: "Contact",
      }
    )
  }

  const getCarrierBadges = (carrier: Carrier) => {
    const badges = []
    if (carrier.rating >= 4.8) {
      badges.push("RECOMMENDED")
    } else if (carrier.rating >= 4.6) {
      badges.push("TOP-RATED")
    } else if (carrier.rating >= 4.4) {
      badges.push("GOOD VALUE")
    }
    return badges
  }

  const getBadgeColor = (badge: string) => {
    switch (badge) {
      case "RECOMMENDED":
        return "bg-blue-100 text-blue-800"
      case "TOP-RATED":
        return "bg-purple-100 text-purple-800"
      case "GOOD VALUE":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  // Handler functions
  const handleEditQuote = (quote: any) => {
    setEditingQuote(quote)
    setEditQuoteData({
      amount: quote.quoteAmount,
      transitTime: quote.transitTime,
      reason: quote.editReason || "",
    })
    setShowEditQuoteModal(true)
  }

  const handleSaveEditedQuote = () => {
    alert(
      `Quote edited successfully!\nCarrier: ${editingQuote.carrierName}\nNew Amount: $${editQuoteData.amount}\nReason: ${editQuoteData.reason}`,
    )
    setShowEditQuoteModal(false)
    setEditingQuote(null)
  }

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

  // Initialize edit values when quote loads
  useEffect(() => {
    if (quote?.pricing) {
      setEditQuotePrice(quote.pricing.totalPrice)
      setEditValidDate(quote.pricing.validUntil)
    }
  }, [quote])

  const handleBack = () => {
    router.push("/quotes")
  }

  const handleSendToCustomer = () => {
    alert("Quote sent to customer successfully!")
    if (quote) {
      setQuote({
        ...quote,
        status: "sent_to_customer",
        statusLabel: "Awaiting Response",
        responseDate: new Date().toISOString().split("T")[0],
      })
    }
  }

  // Rate sourcing functions
  const filteredCarriers = sampleCarriers.filter((carrier) => {
    const matchesSearch = searchTerm
      ? carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        carrier.specialties.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()))
      : true

    return matchesSearch
  })

  const recommendedCarriers = filteredCarriers
    .filter((c) => c.status === "available")
    .sort((a, b) => b.rating * b.onTimeRate - a.rating * a.onTimeRate)
    .slice(0, 6)

  const handleCarrierSelect = (carrierId: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(carrierId) ? prev.filter((id) => id !== carrierId) : [...prev, carrierId],
    )
  }

  const handleRequestQuotes = () => {
    if (selectedCarriers.length === 0) {
      alert("Please select at least one carrier")
      return
    }

    alert(`Quote requests sent to ${selectedCarriers.length} carriers!`)
    setSelectedCarriers([])
  }

  const handleUseQuote = (carrierQuote: CarrierQuote) => {
    const suggestedPrice = Math.round(carrierQuote.quoteAmount * 1.3) // 30% markup
    setSelectedQuoteForUse(carrierQuote)
    setUseQuoteData({
      carrierId: carrierQuote.carrierId,
      carrierName: carrierQuote.carrierName,
      carrierQuoteAmount: carrierQuote.quoteAmount,
      customerPrice: suggestedPrice,
      marginPercentage: 30,
      quoteValidityDays: 7,
      specialTerms: "",
    })
    setShowUseQuoteModal(true)
  }

  const handleCreateCustomerQuote = () => {
    const quoteId = `QT-2025-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`
    alert(
      `Customer quote created successfully!\nQuote ID: ${quoteId}\nCarrier: ${useQuoteData.carrierName}\nCustomer Price: $${useQuoteData.customerPrice.toLocaleString()}\nMargin: ${useQuoteData.marginPercentage}%`,
    )
    setShowUseQuoteModal(false)
    setSelectedQuoteForUse(null)

    // Set this quote as used
    if (selectedQuoteForUse) {
      setUsedQuoteId(selectedQuoteForUse.id)
    }

    // Update quote status
    const updatedQuote = {
      ...quote,
      status: "ready_for_review",
      statusLabel: "Ready for Review",
      pricing: {
        pricePerVehicle: useQuoteData.customerPrice,
        totalPrice: useQuoteData.customerPrice,
        validUntil: new Date(Date.now() + useQuoteData.quoteValidityDays * 24 * 60 * 60 * 1000).toLocaleDateString(),
        margin: useQuoteData.marginPercentage,
        carrierCost: useQuoteData.carrierQuoteAmount,
      },
    }
    setQuote(updatedQuote)
  }

  const calculateMargin = (customerPrice: number, carrierCost: number) => {
    if (carrierCost === 0) return 0
    return Math.round(((customerPrice - carrierCost) / customerPrice) * 100)
  }

  const updateCustomerPrice = (newPrice: number) => {
    const margin = calculateMargin(newPrice, useQuoteData.carrierQuoteAmount)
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
      customerPrice,
      marginPercentage: newMargin,
    }))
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

  const handleAddManualQuote = () => {
    if (!manualQuoteData.carrierId || !manualQuoteData.quoteAmount) {
      alert("Please select a carrier and enter a quote amount.")
      return
    }

    alert(`Manual quote added for ${manualQuoteData.carrierName}!`)
    setShowManualQuoteModal(false)
  }

  const handleSaveQuoteEdit = () => {
    if (quote?.pricing) {
      const newMargin = Math.round(((editQuotePrice - quote.pricing.carrierCost) / editQuotePrice) * 100)

      setQuote({
        ...quote,
        pricing: {
          ...quote.pricing,
          totalPrice: editQuotePrice,
          pricePerVehicle: editQuotePrice,
          validUntil: editValidDate,
          margin: newMargin,
        },
      })

      setIsEditingQuote(false)
      alert(
        `Quote updated successfully!\nNew Price: $${editQuotePrice.toLocaleString()}\nValid Until: ${editValidDate}\nMargin: ${newMargin}%`,
      )
    }
  }

  // FIXED: Get progress steps with proper sync to header status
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
        completed: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status), // FIXED: Include sent_to_customer
        date: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status) ? quote.responseDate : null,
        current: status === "sent_to_customer", // FIXED: Show as current when sent_to_customer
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
                    {quote.vehicles.length === 1 ? (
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
                    ) : (
                      <div className="space-y-4">
                        {quote.vehicles.map((vehicle, index) => (
                          <div key={vehicle.id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-lg font-semibold text-gray-900">
                                {vehicle.year} {vehicle.make} {vehicle.model}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                Vehicle #{index + 1}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                              <div>
                                <p className="font-medium text-gray-500">VIN</p>
                                <p className="text-gray-900 font-mono">{vehicle.vin}</p>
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
                          </div>
                        ))}
                      </div>
                    )}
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
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <DollarSign className="h-5 w-5 mr-2" />
                        Quote Information
                      </CardTitle>
                      {quote.pricing && quote.status === "ready_for_review" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsEditingQuote(!isEditingQuote)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* FIXED: Status-specific content based on synchronization rules */}
                    {quote.status === "new_request" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">Ready to Begin</span>
                        </div>
                        <p className="text-sm text-orange-700">Use 'Rate Sourcing' tab to request carrier quotes</p>
                      </div>
                    ) : quote.status === "sourcing_rates" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">Sourcing Rates</span>
                        </div>
                        <p className="text-sm text-orange-700">Waiting for carrier quotes to be received</p>
                      </div>
                    ) : quote.pricing ? (
                      <div className="space-y-4">
                        {isEditingQuote ? (
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="edit-price">Customer Price</Label>
                              <Input
                                id="edit-price"
                                type="number"
                                value={editQuotePrice}
                                onChange={(e) => setEditQuotePrice(Number(e.target.value))}
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label htmlFor="edit-valid-date">Valid Until</Label>
                              <Input
                                id="edit-valid-date"
                                type="date"
                                value={editValidDate}
                                onChange={(e) => setEditValidDate(e.target.value)}
                                className="mt-1"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={handleSaveQuoteEdit}>
                                Save
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setIsEditingQuote(false)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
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

                            {/* FIXED: Status-specific action buttons */}
                            {quote.status === "ready_for_review" && (
                              <div className="pt-4 border-t border-gray-200">
                                <Button
                                  onClick={handleSendToCustomer}
                                  className="w-full bg-green-600 hover:bg-green-700"
                                >
                                  <Send className="h-4 w-4 mr-2" />
                                  Send to Customer
                                </Button>
                              </div>
                            )}

                            {quote.status === "sent_to_customer" && (
                              <div className="pt-4 border-t border-gray-200 space-y-2">
                                <Button
                                  onClick={() => {
                                    alert("Quote accepted on customer's behalf. Converting to order...")
                                    if (quote) {
                                      setQuote({
                                        ...quote,
                                        status: "quote_accepted",
                                        statusLabel: "Accepted",
                                        acceptedDate: new Date().toISOString().split("T")[0],
                                      })
                                    }
                                  }}
                                  className="w-full bg-green-600 hover:bg-green-700"
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Accept Quote
                                </Button>
                                <Button
                                  onClick={() => {
                                    const reason = prompt("Reason for declining:")
                                    if (reason) {
                                      alert(`Quote declined on customer's behalf. Reason: ${reason}`)
                                      if (quote) {
                                        setQuote({
                                          ...quote,
                                          status: "quote_rejected",
                                          statusLabel: "Declined",
                                          rejectedDate: new Date().toISOString().split("T")[0],
                                          rejectionReason: reason,
                                        })
                                      }
                                    }
                                  }}
                                  variant="destructive"
                                  className="w-full"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Decline Quote
                                </Button>
                              </div>
                            )}

                            {quote.status === "quote_accepted" && (
                              <div className="pt-4 border-t border-gray-200">
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                                  <div className="flex items-center gap-2 mb-2">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    <span className="text-sm font-medium text-green-900">Quote Accepted</span>
                                  </div>
                                  <p className="text-sm text-green-700">
                                    Accepted on {quote.acceptedDate}. Ready to convert to order.
                                  </p>
                                </div>
                                <Button
                                  onClick={() => {
                                    alert("Converting quote to order...")
                                    router.push("/orders")
                                  }}
                                  className="w-full bg-blue-600 hover:bg-blue-700"
                                >
                                  <Package className="h-4 w-4 mr-2" />
                                  Convert to Order
                                </Button>
                              </div>
                            )}

                            {quote.status === "quote_rejected" && (
                              <div className="pt-4 border-t border-gray-200">
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                                  <div className="flex items-center gap-2 mb-2">
                                    <X className="h-4 w-4 text-red-600" />
                                    <span className="text-sm font-medium text-red-900">Quote Declined</span>
                                  </div>
                                  <p className="text-sm text-red-700">
                                    Declined on {quote.rejectedDate}
                                    {quote.rejectionReason && `: ${quote.rejectionReason}`}
                                  </p>
                                </div>
                                <Button
                                  onClick={() => {
                                    alert("Creating new quote...")
                                    router.push("/quote-request")
                                  }}
                                  className="w-full bg-blue-600 hover:bg-blue-700"
                                >
                                  <Plus className="h-4 w-4 mr-2" />
                                  Create New Quote
                                </Button>
                              </div>
                            )}
                          </>
                        )}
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
                      <p className="text-sm font-medium text-gray-500">Primary Contact</p>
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
                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full bg-transparent"
                        onClick={() => router.push(`/customers/${quote.customer.id}`)}
                      >
                        View Customer Profile
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Send Message
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <Download className="h-4 w-4 mr-2" />
                      Download Quote PDF
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <Share className="h-4 w-4 mr-2" />
                      Share Quote
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rate-sourcing" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Received Quotes */}
              <div className="lg:col-span-2 space-y-6">
                {/* Received Quotes */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Received Quotes</CardTitle>
                      <div className="flex items-center gap-2">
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
                  </CardHeader>
                  <CardContent>
                    {getReceivedQuotesForStatus(quote.status).length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-gray-400 mb-4">
                          <Clock className="h-12 w-12 mx-auto" />
                        </div>
                        <p className="text-gray-500 mb-2">No quotes received yet</p>
                        <p className="text-sm text-gray-400">
                          {quote.status === "new_request"
                            ? "Start by requesting quotes from carriers"
                            : "Waiting for carriers to respond"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {getReceivedQuotesForStatus(quote.status).map((receivedQuote) => (
                          <div
                            key={receivedQuote.id}
                            className={`border rounded-lg p-4 ${
                              receivedQuote.isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200"
                            }`}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold text-gray-900">{receivedQuote.carrierName}</h4>
                                  {receivedQuote.indicators.map((indicator) => (
                                    <Badge
                                      key={indicator}
                                      className={`${getIndicatorColor(indicator)} text-xs px-2 py-0.5`}
                                    >
                                      {indicator}
                                    </Badge>
                                  ))}
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <span>Received {receivedQuote.receivedTime}</span>
                                  <span>Transit: {receivedQuote.transitTime}</span>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="flex items-center gap-2">
                                  {receivedQuote.isEdited && (
                                    <Badge variant="outline" className="text-xs">
                                      Edited
                                    </Badge>
                                  )}
                                  <p className="text-2xl font-bold text-gray-900">
                                    ${receivedQuote.quoteAmount.toLocaleString()}
                                  </p>
                                </div>
                                {receivedQuote.isEdited && (
                                  <p className="text-sm text-gray-500 line-through">
                                    ${receivedQuote.originalAmount.toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>

                            {receivedQuote.isEdited && receivedQuote.editReason && (
                              <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                                <span className="font-medium text-yellow-800">Edit Reason:</span>
                                <span className="text-yellow-700 ml-1">
                                  {receivedQuote.editReason === "carrier-negotiation"
                                    ? "Negotiated with carrier"
                                    : receivedQuote.editReason}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditQuote(receivedQuote)}
                                  className="bg-transparent"
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                              </div>
                              <div className="flex items-center gap-2">
                                {!receivedQuote.isSelected && quote.status === "sourcing_rates" && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleUseQuote(receivedQuote as any)}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    Use Quote
                                  </Button>
                                )}
                                {receivedQuote.isSelected && (
                                  <Badge className="bg-blue-600 text-white">Used for Customer Quote</Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Carrier Directory */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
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
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {filteredCarriers.map((carrier) => {
                        const workflowStatus = getCarrierWorkflowStatus(carrier, quote.status)
                        const badges = getCarrierBadges(carrier)
                        const isSelected = selectedCarriers.includes(carrier.id)

                        return (
                          <div
                            key={carrier.id}
                            className={`border rounded-lg p-4 transition-colors ${
                              isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold text-gray-900">{carrier.name}</h4>
                                  {badges.map((badge) => (
                                    <Badge key={badge} className={`${getBadgeColor(badge)} text-xs px-2 py-0.5`}>
                                      {badge}
                                    </Badge>
                                  ))}
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 text-yellow-500" />
                                    <span>{carrier.rating}</span>
                                  </div>
                                  <span>{carrier.onTimeRate}% on-time</span>
                                  <span>Avg response: {carrier.responseTime}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge className={`${getCarrierStatusColor(carrier.status)} text-xs px-2 py-1`}>
                                    {carrier.status}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">
                                    {workflowStatus.statusTag}
                                  </Badge>
                                </div>
                              </div>
                              <div className="text-right">
                                {workflowStatus.hasQuote && (
                                  <p className="text-lg font-bold text-green-600 mb-1">
                                    ${workflowStatus.quoteAmount?.toLocaleString()}
                                  </p>
                                )}
                                {carrier.lastQuote && !workflowStatus.hasQuote && (
                                  <div className="text-sm text-gray-500">
                                    <p>Last: ${carrier.lastQuote.amount.toLocaleString()}</p>
                                    <p>{carrier.lastQuote.date}</p>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleCarrierSelect(carrier.id)}
                                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm text-gray-600">Select for quote request</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => router.push(`/carriers/${carrier.id}`)}
                                  className="bg-transparent"
                                >
                                  <User className="h-4 w-4 mr-1" />
                                  View Profile
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    if (workflowStatus.hasQuote) {
                                      alert(`Viewing quote from ${carrier.name}`)
                                    } else if (workflowStatus.wasContacted) {
                                      alert(`Following up with ${carrier.name}`)
                                    } else {
                                      alert(`Contacting ${carrier.name}`)
                                    }
                                  }}
                                  className={
                                    workflowStatus.hasQuote
                                      ? "bg-green-600 hover:bg-green-700"
                                      : workflowStatus.wasContacted
                                        ? "bg-orange-600 hover:bg-orange-700"
                                        : "bg-blue-600 hover:bg-blue-700"
                                  }
                                >
                                  {workflowStatus.action}
                                </Button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Actions */}
              <div className="space-y-6">
                {/* Request Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Request Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-sm">
                      <p className="font-medium text-gray-900 mb-2">Selected Carriers</p>
                      {selectedCarriers.length === 0 ? (
                        <p className="text-gray-500">No carriers selected</p>
                      ) : (
                        <div className="space-y-1">
                          {selectedCarriers.map((carrierId) => {
                            const carrier = sampleCarriers.find((c) => c.id === carrierId)
                            return (
                              <div key={carrierId} className="flex items-center justify-between">
                                <span className="text-gray-900">{carrier?.name}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCarrierSelect(carrierId)}
                                  className="h-6 w-6 p-0 text-gray-400 hover:text-red-600"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        onClick={handleRequestQuotes}
                        disabled={selectedCarriers.length === 0}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Request Quotes ({selectedCarriers.length})
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quote Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="text-center p-3 bg-blue-50 rounded-lg">
                        <p className="text-2xl font-bold text-blue-600">
                          {getReceivedQuotesForStatus(quote.status).length}
                        </p>
                        <p className="text-blue-800">Quotes Received</p>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded-lg">
                        <p className="text-2xl font-bold text-orange-600">3</p>
                        <p className="text-orange-800">Pending</p>
                      </div>
                    </div>

                    {getReceivedQuotesForStatus(quote.status).length > 0 && (
                      <div className="pt-4 border-t border-gray-200">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Lowest Quote:</span>
                            <span className="font-semibold text-green-600">
                              $
                              {Math.min(
                                ...getReceivedQuotesForStatus(quote.status).map((q) => q.quoteAmount),
                              ).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Highest Quote:</span>
                            <span className="font-semibold text-red-600">
                              $
                              {Math.max(
                                ...getReceivedQuotesForStatus(quote.status).map((q) => q.quoteAmount),
                              ).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Average:</span>
                            <span className="font-semibold text-gray-900">
                              $
                              {Math.round(
                                getReceivedQuotesForStatus(quote.status).reduce((sum, q) => sum + q.quoteAmount, 0) /
                                  getReceivedQuotesForStatus(quote.status).length,
                              ).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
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
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">No communications yet</p>
                  <p className="text-sm text-gray-400">All emails, calls, and messages will appear here</p>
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
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">No documents uploaded</p>
                  <p className="text-sm text-gray-400">
                    Upload contracts, photos, or other files related to this quote
                  </p>
                  <Button variant="outline" className="mt-4 bg-transparent">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Use Quote Modal */}
        <Dialog open={showUseQuoteModal} onOpenChange={setShowUseQuoteModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Customer Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-900 mb-1">Using Quote From:</p>
                <p className="text-lg font-semibold text-blue-600">{useQuoteData.carrierName}</p>
                <p className="text-sm text-gray-600">
                  Carrier Cost: ${useQuoteData.carrierQuoteAmount.toLocaleString()}
                </p>
              </div>

              <div>
                <Label htmlFor="customer-price">Customer Price</Label>
                <Input
                  id="customer-price"
                  type="number"
                  value={useQuoteData.customerPrice}
                  onChange={(e) => updateCustomerPrice(Number(e.target.value))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="margin">Margin (%)</Label>
                <Input
                  id="margin"
                  type="number"
                  value={useQuoteData.marginPercentage}
                  onChange={(e) => updateMargin(Number(e.target.value))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="validity">Quote Valid For (days)</Label>
                <Input
                  id="validity"
                  type="number"
                  value={useQuoteData.quoteValidityDays}
                  onChange={(e) => setUseQuoteData((prev) => ({ ...prev, quoteValidityDays: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-sm">
                <div className="flex justify-between mb-1">
                  <span>Carrier Cost:</span>
                  <span>${useQuoteData.carrierQuoteAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between mb-1">
                  <span>Customer Price:</span>
                  <span>${useQuoteData.customerPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-1">
                  <span>Profit Margin:</span>
                  <span className="text-green-600">
                    ${(useQuoteData.customerPrice - useQuoteData.carrierQuoteAmount).toLocaleString()} (
                    {useQuoteData.marginPercentage}%)
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={handleCreateCustomerQuote} className="flex-1 bg-green-600 hover:bg-green-700">
                  Create Quote
                </Button>
                <Button variant="outline" onClick={() => setShowUseQuoteModal(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Quote Modal */}
        <Dialog open={showEditQuoteModal} onOpenChange={setShowEditQuoteModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-900 mb-1">Editing Quote From:</p>
                <p className="text-lg font-semibold text-blue-600">{editingQuote?.carrierName}</p>
                <p className="text-sm text-gray-600">Original: ${editingQuote?.originalAmount?.toLocaleString()}</p>
              </div>

              <div>
                <Label htmlFor="edit-amount">New Quote Amount</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  value={editQuoteData.amount}
                  onChange={(e) => setEditQuoteData((prev) => ({ ...prev, amount: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-transit">Transit Time</Label>
                <Input
                  id="edit-transit"
                  value={editQuoteData.transitTime}
                  onChange={(e) => setEditQuoteData((prev) => ({ ...prev, transitTime: e.target.value }))}
                  placeholder="e.g., 4-5 days"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="edit-reason">Reason for Edit</Label>
                <Input
                  id="edit-reason"
                  value={editQuoteData.reason}
                  onChange={(e) => setEditQuoteData((prev) => ({ ...prev, reason: e.target.value }))}
                  placeholder="e.g., Negotiated with carrier"
                  className="mt-1"
                />
              </div>

              <div className="flex gap-3">
                <Button onClick={handleSaveEditedQuote} className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setShowEditQuoteModal(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Manual Quote Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={setShowManualQuoteModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Manual Quote</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="manual-carrier">Select Carrier</Label>
                <select
                  id="manual-carrier"
                  value={manualQuoteData.carrierId}
                  onChange={(e) => {
                    const carrier = sampleCarriers.find((c) => c.id === e.target.value)
                    setManualQuoteData((prev) => ({
                      ...prev,
                      carrierId: e.target.value,
                      carrierName: carrier?.name || "",
                    }))
                  }}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Choose a carrier...</option>
                  {sampleCarriers.map((carrier) => (
                    <option key={carrier.id} value={carrier.id}>
                      {carrier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="manual-amount">Quote Amount</Label>
                <Input
                  id="manual-amount"
                  type="number"
                  value={manualQuoteData.quoteAmount}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, quoteAmount: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="manual-transit">Transit Time</Label>
                <Input
                  id="manual-transit"
                  value={manualQuoteData.transitTime}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, transitTime: e.target.value }))}
                  placeholder="e.g., 4-5 days"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="manual-source">Quote Source</Label>
                <select
                  id="manual-source"
                  value={manualQuoteData.source}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, source: e.target.value }))}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="phone">Phone Call</option>
                  <option value="email">Email</option>
                  <option value="text">Text Message</option>
                  <option value="portal">Carrier Portal</option>
                </select>
              </div>

              <div>
                <Label htmlFor="manual-notes">Notes (Optional)</Label>
                <Input
                  id="manual-notes"
                  value={manualQuoteData.notes}
                  onChange={(e) => setManualQuoteData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional details..."
                  className="mt-1"
                />
              </div>

              <div className="flex gap-3">
                <Button onClick={handleAddManualQuote} className="flex-1 bg-green-600 hover:bg-green-700">
                  Add Quote
                </Button>
                <Button variant="outline" onClick={() => setShowManualQuoteModal(false)} className="flex-1">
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
