"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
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
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
// import DashboardLayout from "@/components/layout/dashboard-layout"

import DashboardLayout from "@/components/layout/admin-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import { useToast } from "@/hooks/use-toast"
import { useIsMobile } from "@/hooks/use-mobile"
import useCarrierRequests, { CarrierRequest } from "@/hooks/useCarrierRequests"
import useCarrierQuotes, { CarrierQuoteSummary } from "@/hooks/useCarrierQuotes"
import useCarriers, { Carrier } from "@/hooks/useCarriers"
import QuoteTimelineWrapper from "@/components/admin/QuoteTimelineWrapper"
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
  ArrowRight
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

interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
  category: 'initial_request' | 'follow_up' | 'reminder' | 'selected' | 'declined'
  isDefault: boolean
}

export default function AdminQuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.id as string
  const { toast } = useToast()
  const isMobile = useIsMobile()
  const { user } = useAuth()
  
  // Enhanced state management
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [showFollowUpDialog, setShowFollowUpDialog] = useState(false)
  const [showCreateQuoteResponseModal, setShowCreateQuoteResponseModal] = useState(false)
  const [selectedRequestForQuote, setSelectedRequestForQuote] = useState<string | null>(null)
  const [showCarrierPreferencesDialog, setShowCarrierPreferencesDialog] = useState(false)
  const [showSendRequestDialog, setShowSendRequestDialog] = useState(false)
  
  // Send Request form states
  const [requestDeadline, setRequestDeadline] = useState('')
  const [requestPriority, setRequestPriority] = useState<'standard' | 'urgent' | 'rush'>('standard')
  const [requestNotes, setRequestNotes] = useState('')
  const [includeBonusIncentive, setIncludeBonusIncentive] = useState(false)
  const [bonusAmount, setBonusAmount] = useState('')
  
  // Loading states for modal operations
  const [isSendingQuoteRequests, setIsSendingQuoteRequests] = useState(false)
  const [isSubmittingQuoteResponse, setIsSubmittingQuoteResponse] = useState(false)
  // Get admin ID from authenticated user
  const adminId = user?.id ? parseInt(user.id) : null
  
  // Initialize hooks for carrier requests and quotes management
  const carrierRequestsHook = useCarrierRequests({ 
    quote_id: quoteId || undefined 
  })
  const carrierQuotesHook = useCarrierQuotes({ 
    quote_id: quoteId || undefined 
  })

  // Initialize live carriers hook
  const carriersHook = useCarriers({
    status: 'active',
    limit: 50,
    sort_by: 'rating',
    sort_order: 'desc'
  })

  // Carrier management states (legacy - keeping for gradual migration)
  const [carrierPreferences, setCarrierPreferences] = useState<CarrierPreference[]>([])
  const [carrierSearchTerm, setCarrierSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<'rating' | 'responseTime' | 'successRate' | 'lastUsed'>('rating')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Handle sorting changes
  const handleSortChange = useCallback((newSortBy: string) => {
    const newSortOrder = sortBy === newSortBy && sortOrder === 'desc' ? 'asc' : 'desc'
    setSortBy(newSortBy as any)
    setSortOrder(newSortOrder)
    carriersHook.sortCarriers(newSortBy, newSortOrder)
  }, [sortBy, sortOrder, carriersHook])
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
  const [compareMode, setCompareMode] = useState(false)
  const [quotesToCompare, setQuotesToCompare] = useState<string[]>([])

  // Quote response form states
  const [quoteResponseData, setQuoteResponseData] = useState({
    carrierAmount: '',
    customerAmount: '',
    estimatedPickupDate: '',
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

  // Live carriers data - no more filtering needed as API handles it
  const filteredAndSortedCarriers = carriersHook.carriers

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

  const handleSendFollowUp = () => {
    // Implementation for sending follow-up emails
    toast({ title: "Follow-up sent", description: "Follow-up emails have been sent to selected carriers." })
    setShowFollowUpDialog(false)
  }

  const handleCreateQuoteResponse = (requestId: string) => {
    setSelectedRequestForQuote(requestId)
    setShowCreateQuoteResponseModal(true)
    // Reset form
    setQuoteResponseData({
      carrierAmount: '',
      customerAmount: '',
      estimatedPickupDate: '',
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
        estimatedPickupDate: quoteResponseData.estimatedPickupDate || null,
        estimatedDeliveryDate: quoteResponseData.estimatedDeliveryDate || null,
        transitDays: parseInt(quoteResponseData.transitDays) || null,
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
      toast.error(`Failed to assign carrier: ${error instanceof Error ? error.message : 'Unknown error'}`)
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
      toast.error(`Failed to unassign carrier: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const handleToggleCompareQuote = (quoteId: string) => {
    setQuotesToCompare(prev => 
      prev.includes(quoteId)
        ? prev.filter(id => id !== quoteId)
        : prev.length < 3 ? [...prev, quoteId] : prev
    )
  }

  // Enhanced API integration with proper data transformation and error handling
  useEffect(() => {
    const fetchQuote = async () => {
      if (!quoteId) return;
      setIsLoading(true);
      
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
        setIsLoading(false);
      }
    };

    fetchQuote();
  }, [quoteId, retryCount]);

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
    setIsLoading(true);
    // This will trigger the useEffect to fetch again
    setRetryCount(prev => prev + 1);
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
        customer: {
          id: apiQuote.user_id || apiQuote.customer?.id || 'UNKNOWN',
          name: apiQuote.customer?.name || 
                `${apiQuote.customer?.first_name || apiQuote.user?.firstName || ''} ${apiQuote.customer?.last_name || apiQuote.user?.lastName || ''}`.trim() ||
                apiQuote.customer?.company || 
                'Unknown Customer',
          contact: {
            name: apiQuote.pickup_contact_name || apiQuote.customer?.name || 'Unknown Contact',
            email: apiQuote.pickup_contact_email || apiQuote.customer?.email || apiQuote.user?.email || 'no-email@example.com',
            phone: apiQuote.pickup_contact_phone || apiQuote.customer?.phone || 'No phone provided'
          }
        },
        assignedVA: apiQuote.assigned_va || 'Unassigned',
        route: {
          from: `${apiQuote.pickup_city || 'Unknown'}, ${apiQuote.pickup_state || 'Unknown'}`,
          to: `${apiQuote.delivery_city || 'Unknown'}, ${apiQuote.delivery_state || 'Unknown'}`,
          distance: calculateDistance(apiQuote) || 'Unknown',
          pickup: {
            address: apiQuote.pickup_address || 'No address provided',
            date: formatDate(apiQuote.pickup_date) || 'TBD',
            contact: apiQuote.pickup_contact_name || 'No contact',
            phone: apiQuote.pickup_contact_phone || 'No phone'
          },
          delivery: {
            address: apiQuote.delivery_address || 'No address provided',
            date: formatDate(apiQuote.delivery_date) || 'TBD',
            contact: apiQuote.delivery_contact_name || 'No contact',
            phone: apiQuote.delivery_contact_phone || 'No phone'
          }
        },
        vehicles: transformVehicles(apiQuote.vehicles) || [],
        pricing: apiQuote.total_price ? {
          pricePerVehicle: apiQuote.price_per_vehicle || (apiQuote.total_price / (apiQuote.vehicles?.length || 1)),
          totalPrice: apiQuote.total_price,
          validUntil: formatDate(apiQuote.valid_until) || 'Not set',
          margin: calculateMargin(apiQuote) || 0,
          carrierCost: calculateCarrierCost(apiQuote) || 0
        } : undefined,
        status: mapApiStatusToInterface(apiQuote.status) || 'new_request',
        statusLabel: getStatusLabel(apiQuote.status) || 'New Request',
        requestDate: formatDate(apiQuote.created_at) || new Date().toISOString().split('T')[0],
        responseDate: formatDate(apiQuote.updated_at),
        acceptedDate: apiQuote.status === 'accepted' ? formatDate(apiQuote.updated_at) : undefined,
        rejectedDate: apiQuote.status === 'rejected' ? formatDate(apiQuote.updated_at) : undefined,
        rejectionReason: apiQuote.rejection_reason,
        priority: mapApiPriorityToInterface(apiQuote.priority) || 'medium',
        specialRequirements: parseSpecialRequirements(apiQuote.special_instructions)
      };

      console.log('Backend: Successfully transformed quote data');
      return transformedQuote;
      
    } catch (transformError) {
      console.error('Backend: Data transformation failed:', transformError);
      throw new Error(`Data transformation failed: ${transformError.message}`);
    }
  };

  // Helper functions for backend data processing
  const calculateDistance = (apiQuote: any): string => {
    // Calculate distance based on pickup/delivery locations
    // This could integrate with a mapping service in production
    return "Distance calculation TBD";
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
    return apiQuote.carrier_cost || (apiQuote.total_price ? apiQuote.total_price * 0.8 : 0);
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
      'quote_rejected': 'quote_rejected'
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
      'quote_rejected': 'Quote Rejected'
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

  const handleBack = () => {
    router.push("/admin/quotes")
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
            {retryCount > 0 && (
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
                Retry {retryCount}/2
              </Badge>
            )}
          </div>

          {/* API Status Indicator */}
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-blue-900">
                    {retryCount === 0 ? 'Loading quote data...' : `Retry attempt ${retryCount} in progress...`}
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
                      <Button onClick={handleBack} variant="outline">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Quotes
                      </Button>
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
                  <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Quotes
                  </Button>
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
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              {/* Header with API Status Indicator */}
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                <Badge className={`${getStatusColor(quote.status)} text-sm px-3 py-1`}>
                  {quote.statusLabel}
                </Badge>
                <Badge className={`${getPriorityColor(quote.priority)} text-xs px-2 py-1`}>
                  {quote.priority.toUpperCase()}
                </Badge>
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
                  <span
                    className="hover:text-blue-600 cursor-pointer"
                    onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
                    title="Click to view customer details"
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
                {quote.responseDate && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>Updated: {quote.responseDate}</span>
                  </div>
                )}
              </div>

              {/* Vehicle and Route Information from API */}
              <p className="text-lg text-gray-700">
                {quote.vehicles && quote.vehicles.length > 0 ? (
                  quote.vehicles.length === 1
                    ? `${quote.vehicles[0].year} ${quote.vehicles[0].make} ${quote.vehicles[0].model}`
                    : `${quote.vehicles[0].year} ${quote.vehicles[0].make} ${quote.vehicles[0].model} +${quote.vehicles.length - 1} more`
                ) : 'No vehicles specified'}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {quote.route.from} → {quote.route.to}
                  {quote.route.distance !== 'Unknown' && (
                    <span className="text-gray-500 ml-2">({quote.route.distance})</span>
                  )}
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
            <div className="flex flex-col sm:flex-row gap-2">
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
                {/* Enhanced Progress Timeline */}
                <QuoteTimelineWrapper 
                  quoteId={quoteId}
                  compact={isMobile}
                  autoRefresh={true}
                />

                {/* Enhanced Vehicle Information */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg font-semibold text-gray-900">
                        <Package className="h-5 w-5 mr-2 text-blue-600" />
                        Vehicle Information
                        {/* API Status Indicator */}
                        <div className="ml-2 flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs text-green-700">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          API
                        </div>
                      </CardTitle>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                        {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    {/* Main Vehicle Display */}
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-lg font-semibold text-gray-900">
                          {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                        </h4>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              quote.vehicles[0]?.transportType === 'enclosed' 
                                ? 'bg-purple-50 text-purple-700 border-purple-200' 
                                : 'bg-green-50 text-green-700 border-green-200'
                            }`}
                          >
                            {quote.vehicles[0]?.transportType}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              quote.vehicles[0]?.condition === 'running' 
                                ? 'bg-green-50 text-green-700 border-green-200' 
                                : 'bg-orange-50 text-orange-700 border-orange-200'
                            }`}
                          >
                            {quote.vehicles[0]?.condition}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center">
                          <span className="font-medium text-gray-500 w-16">VIN:</span>
                          <span className="font-mono text-gray-900">{quote.vehicles[0]?.vin}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="font-medium text-gray-500 w-20">Type:</span>
                          <span className="text-gray-900 capitalize">{quote.vehicles[0]?.transportType} transport</span>
                        </div>
                      </div>
                    </div>

                    {/* Vehicle Details Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Year</p>
                        <p className="text-lg font-bold text-gray-900 mt-1">{quote.vehicles[0]?.year}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Make</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{quote.vehicles[0]?.make}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Model</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{quote.vehicles[0]?.model}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Status</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1 capitalize">{quote.vehicles[0]?.condition}</p>
                      </div>
                    </div>

                    {quote.vehicles.length > 1 && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full bg-transparent text-gray-600 hover:text-gray-900"
                        >
                          View All {quote.vehicles.length} Vehicles
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enhanced Route Information */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg font-semibold text-gray-900">
                        <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                        Route Information
                        {/* API Status Indicator */}
                        <div className="ml-2 flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs text-green-700">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          API
                        </div>
                      </CardTitle>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 font-medium">
                        {quote?.route?.distance}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-6">
                    {/* Route Overview */}
                    <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>Origin</span>
                        <span className="text-gray-400">→</span>
                        <span>Destination</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-left">
                          <p className="font-semibold text-gray-900">{quote?.route?.from}</p>
                        </div>
                        <div className="mx-4 flex items-center">
                          <div className="w-8 h-0.5 bg-gradient-to-r from-blue-400 to-green-400"></div>
                          <div className="w-2 h-2 bg-blue-600 rounded-full mx-1"></div>
                          <div className="w-8 h-0.5 bg-gradient-to-r from-blue-400 to-green-400"></div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{quote?.route?.to}</p>
                        </div>
                      </div>
                    </div>

                    {/* Pickup Details */}
                    <div className="relative">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-sm font-semibold text-gray-900">Pickup Location</h4>
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                              Origin
                            </Badge>
                          </div>
                          <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                            <p className="text-sm text-gray-900 font-medium mb-2">{quote.route.pickup.address}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                              <div className="flex items-center">
                                <Calendar className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.date}</span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.phone}</span>
                              </div>
                              <div className="flex items-center sm:col-span-2">
                                <User className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.contact}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Connecting Line */}
                    <div className="flex justify-start ml-4">
                      <div className="w-0.5 h-8 bg-gradient-to-b from-green-300 to-blue-300"></div>
                    </div>

                    {/* Delivery Details */}
                    <div className="relative">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-sm font-semibold text-gray-900">Delivery Location</h4>
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                              Destination
                            </Badge>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                            <p className="text-sm text-gray-900 font-medium mb-2">{quote.route.delivery.address}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                              <div className="flex items-center">
                                <Calendar className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.date}</span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.phone}</span>
                              </div>
                              <div className="flex items-center sm:col-span-2">
                                <User className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.contact}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Route Summary */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center text-gray-600">
                          <Map className="h-4 w-4 mr-1" />
                          <span>Estimated transit time: 5-7 days</span>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-transparent text-gray-600 hover:text-gray-900"
                        >
                          View Map
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Special Requirements from API */}
                {quote.specialRequirements && quote.specialRequirements.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Special Requirements</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {quote.specialRequirements.map((requirement, index) => (
                          <Badge key={index} variant="outline" className="text-sm bg-purple-50 border-purple-200 text-purple-700">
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
                    {quote.status === "new_request" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">Ready to Begin</span>
                        </div>
                        <p className="text-sm text-orange-700">Use 'Rate Sourcing' tab to request carrier quotes</p>
                      </div>
                    ) : quote.pricing ? (
                      <div className="space-y-4">
                        {/* API Status Indicator for Pricing */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-green-700 font-medium">Live pricing from API</span>
                        </div>
                        
                        <div>
                          <p className="text-sm font-medium text-gray-500">Customer Price</p>
                          <p className="text-2xl font-bold text-gray-900">
                            ${quote.pricing.totalPrice.toLocaleString()}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            ${quote.pricing.pricePerVehicle.toLocaleString()} per vehicle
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

                        {quote.status === "sent_to_customer" && (
                          <div className="pt-4 border-t border-gray-200 space-y-2">
                            <Button
                              onClick={() => {
                                toast({
                                  title: "Quote Accepted",
                                  description: "Quote accepted on customer's behalf. Converting to order...",
                                })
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
                                  toast({
                                    title: "Quote Declined",
                                    description: `Quote declined on customer's behalf. Reason: ${reason}`,
                                  })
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
                                toast({
                                  title: "Converting to Order",
                                  description: "Converting quote to order...",
                                })
                                router.push("/admin/orders")
                              }}
                              className="w-full bg-blue-600 hover:bg-blue-700"
                            >
                              <Package className="h-4 w-4 mr-2" />
                              Convert to Order
                            </Button>
                          </div>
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
                      {/* API Status Indicator */}
                      <div className="ml-2 flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs text-green-700">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        API
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Customer Name</p>
                      <p
                        className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                        onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
                      >
                        {quote.customer.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Primary Contact</p>
                      <p className="text-sm text-gray-900">{quote.customer.contact.name}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        <a href={`tel:${quote.customer.contact.phone}`} className="hover:text-blue-600">
                          {quote.customer.contact.phone}
                        </a>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        <a href={`mailto:${quote.customer.contact.email}`} className="hover:text-blue-600">
                          {quote.customer.contact.email}
                        </a>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full bg-transparent"
                        onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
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
            {/* Enhanced Rate Sourcing Header with Better UX */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Building className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">Advanced Carrier Management</h2>
                      <p className="text-sm text-blue-600 mt-0.5">Intelligent rate sourcing platform</p>
                    </div>
                  </div>
                </div>
                <div className={`flex gap-3 ${
                  isMobile ? 'flex-col w-full' : 'flex-wrap'
                }`}>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowFollowUpDialog(true)} 
                    className="bg-white/80 backdrop-blur-sm border-white/50 hover:bg-white/90 transition-all duration-200"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Follow Up
                    {selectedCarriers.length > 0 && (
                      <Badge className="ml-2 bg-orange-100 text-orange-800 text-xs">
                        {selectedCarriers.length}
                      </Badge>
                    )}
                  </Button>
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                    onClick={() => setShowManualQuoteModal(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Manual Quote
                  </Button>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="mt-6 pt-4 border-t border-blue-200">
                <div className={`grid gap-4 ${
                  isMobile ? 'grid-cols-2' : 'grid-cols-4'
                }`}>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{carriersHook.total}</div>
                    <div className="text-xs text-blue-500 uppercase tracking-wide">Total Carriers</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{carriersHook.carriers.filter(c => c.preferred).length}</div>
                    <div className="text-xs text-green-500 uppercase tracking-wide">Preferred</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">{carrierRequestsHook.requests.filter(r => r.status === 'pending').length}</div>
                    <div className="text-xs text-orange-500 uppercase tracking-wide">Pending</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{carrierQuotesHook.quotes.length}</div>
                    <div className="text-xs text-purple-500 uppercase tracking-wide">Received</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Carrier Management Tabs */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="border-b border-gray-200">
                <div className={`flex px-6 py-3 ${
                  isMobile ? 'flex-col space-y-2' : 'space-x-8 overflow-x-auto'
                }`}>
                  {[
                    { id: 'directory', label: 'Carrier Directory', count: filteredAndSortedCarriers.length, icon: Building },
                    { id: 'requests', label: 'Sent Requests', count: carrierRequestsHook.requests.length, icon: Send },
                    { id: 'received', label: 'Received Quotes', count: carrierQuotesHook.quotes.length, icon: FileCheck }
                  ].map((tab) => {
                    const Icon = tab.icon
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveCarrierTab(tab.id as any)}
                        className={`flex items-center gap-2 pb-2 px-2 font-medium text-sm transition-colors whitespace-nowrap ${
                          isMobile
                            ? `w-full rounded-lg p-3 ${
                                activeCarrierTab === tab.id
                                  ? 'bg-blue-50 text-blue-600 border-blue-200 border'
                                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 border border-transparent'
                              }`
                            : `border-b-2 ${
                                activeCarrierTab === tab.id
                                  ? 'border-blue-500 text-blue-600'
                                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                              }`
                        }`}
                        aria-selected={activeCarrierTab === tab.id}
                        role="tab"
                      >
                        <Icon className="h-4 w-4" />
                        <span>{tab.label}</span>
                        <Badge variant="outline" className={`text-xs ${
                          isMobile ? 'ml-auto' : 'ml-2'
                        }`}>
                          {tab.count}
                        </Badge>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="p-6">
                {/* Enhanced Carrier Directory Tab */}
                {activeCarrierTab === 'directory' && (
                  <div className="space-y-6">
                    {/* Advanced Search and Filters */}
                    <div className={`grid gap-4 ${
                      isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-4'
                    }`}>
                      <div className={isMobile ? 'col-span-1' : 'lg:col-span-2'}>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search carriers by name, location, specialties..."
                            value={carrierSearchTerm}
                            onChange={(e) => handleCarrierSearch(e.target.value)}
                            className="pl-10 pr-10"
                            aria-label="Search carriers"
                          />
                          {carrierSearchTerm && (
                            <button
                              onClick={() => handleCarrierSearch('')}
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                              aria-label="Clear search"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <Select value={sortBy} onValueChange={setSortBy as any}>
                          <SelectTrigger>
                            <SelectValue placeholder="Sort by" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="rating">
                              <div className="flex items-center gap-2">
                                <Star className="h-4 w-4" />
                                Rating
                              </div>
                            </SelectItem>
                            <SelectItem value="responseTime">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                Response Time
                              </div>
                            </SelectItem>
                            <SelectItem value="successRate">
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4" />
                                Success Rate
                              </div>
                            </SelectItem>
                            <SelectItem value="lastUsed">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Last Used
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Button 
                          variant="outline" 
                          onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                          className="w-full"
                          aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
                        >
                          <ArrowUpDown className="h-4 w-4 mr-2" />
                          {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                        </Button>
                      </div>
                    </div>

                    {/* Filter Tags */}
                    <div className="flex flex-wrap gap-2">
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-blue-50 bg-blue-50 text-blue-700 border-blue-200 transition-colors"
                        onClick={() => setCarrierSearchTerm('')}
                      >
                        All Carriers ({filteredAndSortedCarriers.length})
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-yellow-50 hover:text-yellow-700 hover:border-yellow-200 transition-colors"
                        onClick={() => setCarrierSearchTerm('preferred')}
                      >
                        <Star className="h-3 w-3 mr-1" />
                        Preferred ({carrierPreferences.filter(c => c.isPreferred).length})
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-green-50 hover:text-green-700 hover:border-green-200 transition-colors"
                        onClick={() => setCarrierSearchTerm('active')}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Active ({carrierPreferences.filter(c => c.status === 'active').length})
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200 transition-colors"
                        onClick={() => setCarrierSearchTerm('Enclosed')}
                      >
                        <Package className="h-3 w-3 mr-1" />
                        Enclosed Transport ({carrierPreferences.filter(c => c.specialties.includes('Enclosed Transport')).length})
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className="cursor-pointer hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition-colors"
                        onClick={() => setCarrierSearchTerm('rating:4.5+')}
                      >
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Top Rated ({carriersHook.carriers.filter(c => c.rating >= 4.5).length})
                      </Badge>
                    </div>

                    {/* Carrier Cards Grid */}
                    <div className={`grid gap-4 ${
                      isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                    }`}>
                      {filteredAndSortedCarriers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((carrier) => {
                        const isExpanded = expandedCarriers.includes(carrier.id)
                        const isSelected = selectedCarriers.includes(carrier.id)
                        
                        return (
                          <Card
                            key={carrier.id}
                            className={`border-2 transition-all duration-200 hover:shadow-lg cursor-pointer ${
                              isSelected
                                ? "border-blue-500 bg-blue-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <CardContent className="p-4">
                              {/* Carrier Header */}
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <h4 className="font-semibold text-gray-900 text-sm leading-tight">
                                      {carrier.name}
                                    </h4>
                                    {carrier.preferred && (
                                      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 text-xs px-2 py-0.5">
                                        <Star className="h-3 w-3 mr-1" />
                                        Preferred
                                      </Badge>
                                    )}
                                  </div>
                                  {/* DOT and MC numbers */}
                                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                                    <div className="flex items-center gap-1">
                                      <span className="font-medium">
                                        {carrier?.dot_number || "N/A"}, 
                                      </span>
                                      <span className="font-medium">
                                        {carrier?.mc_number || "N/A"}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                                    <div className="flex items-center gap-1">
                                      <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                      <span className="font-medium">
                                        {carrier?.rating || 0}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <TrendingUp className="h-3 w-3 text-green-500" />
                                      <span>{carrier.onTimeRate || 0}%</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <Clock className="h-3 w-3 text-blue-500" />
                                      <span>
                                        {carrier.avgResponseTime || 0}h
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center text-xs text-gray-600 mb-2">
                                    <MapPin className="h-3 w-3 mr-1" />
                                    <span>
                                      {carrier.contact_info.city +
                                        ", " +
                                        carrier.contact_info.province}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 ml-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleToggleCarrierExpansion(carrier.id)
                                    }
                                    className="h-6 w-6 p-0 hover:bg-gray-100"
                                    aria-label={`${
                                      isExpanded ? "Collapse" : "Expand"
                                    } ${carrier.name} details`}
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="h-4 w-4" />
                                    ) : (
                                      <ChevronDown className="h-4 w-4" />
                                    )}
                                  </Button>
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() =>
                                      handleCarrierSelection(carrier.id)
                                    }
                                    aria-label={`${
                                      isSelected ? "Deselect" : "Select"
                                    } ${carrier.name}`}
                                  />
                                </div>
                              </div>

                              {/* Performance Metrics */}
                              <div
                                className={`grid gap-2 mb-3 text-xs ${
                                  isMobile ? "grid-cols-2" : "grid-cols-3"
                                }`}
                              >
                                <div className="bg-gray-50 rounded p-2 text-center">
                                  <div className="font-semibold text-gray-900">
                                    {carrier.totalLoads || 0}
                                  </div>
                                  <div className="text-gray-500">Loads</div>
                                </div>
                                <div className="bg-blue-50 rounded p-2 text-center">
                                  <div className="font-semibold text-blue-900">
                                    {carrier.performanceScore || 0}
                                  </div>
                                  <div className="text-blue-600">Score</div>
                                </div>
                                {!isMobile && (
                                  <div className="bg-green-50 rounded p-2 text-center">
                                    <div className="font-semibold text-green-900">
                                      {carrier.onTimeRate || 0}%
                                    </div>
                                    <div className="text-green-600">
                                      On Time
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Specialties */}
                              <div className="mb-3">
                                <div className="flex flex-wrap gap-1">
                                  {carrier.specialties
                                    .slice(0, isMobile ? 1 : 2)
                                    .map((specialty, index) => (
                                      <Badge
                                        key={index}
                                        variant="outline"
                                        className="text-xs px-2 py-0.5"
                                      >
                                        {specialty}
                                      </Badge>
                                    ))}
                                  {carrier.specialties.length >
                                    (isMobile ? 1 : 2) && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs px-2 py-0.5"
                                    >
                                      +
                                      {carrier.specialties.length -
                                        (isMobile ? 1 : 2)}{" "}
                                      more
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div
                                className={`flex gap-2 mb-3 ${
                                  isMobile ? "flex-col" : "flex-row"
                                }`}
                              >
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1 text-xs"
                                >
                                  <MessageCircle className="h-3 w-3 mr-1" />
                                  Contact
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1 text-xs"
                                >
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  Profile
                                </Button>
                              </div>

                              {/* Expanded Details */}
                              <Collapsible open={isExpanded}>
                                <CollapsibleContent className="space-y-3">
                                  <Separator />
                                  <div className="space-y-2 text-xs">
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="flex justify-between">
                                        <span className="text-gray-500">
                                          Contact:
                                        </span>
                                        <span className="font-medium truncate ml-1">
                                          {carrier.contact_info.name}
                                        </span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-500">
                                          Last Used:
                                        </span>
                                        <span className="font-medium">
                                          {carrier.lastUsed}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">
                                        Phone:
                                      </span>
                                      <a
                                        href={`tel:${carrier.contact_info.name}`}
                                        className="font-medium text-blue-600 hover:text-blue-800"
                                      >
                                        {carrier.contact_info.name}
                                      </a>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">
                                        Email:
                                      </span>
                                      <a
                                        href={`mailto:${carrier.contact_info.email}`}
                                        className="font-medium text-blue-600 hover:text-blue-800 truncate"
                                      >
                                        {carrier.contact_info.email}
                                      </a>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">
                                        Status:
                                      </span>
                                      <Badge
                                        className={`text-xs px-2 py-0.5 ${
                                          carrier.status === "active"
                                            ? "bg-green-100 text-green-800"
                                            : carrier.status === "inactive"
                                            ? "bg-gray-100 text-gray-800"
                                            : "bg-red-100 text-red-800"
                                        }`}
                                      >
                                        {carrier.status
                                          .charAt(0)
                                          .toUpperCase() +
                                          carrier.status.slice(1)}
                                      </Badge>
                                    </div>
                                  </div>
                                  {carrier.notes && (
                                    <div className="bg-blue-50 border border-blue-200 rounded p-2">
                                      <p className="text-xs text-blue-800 leading-relaxed">
                                        {carrier.notes}
                                      </p>
                                    </div>
                                  )}
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="flex-1 text-xs"
                                    >
                                      <Phone className="h-3 w-3 mr-1" />
                                      Call
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="flex-1 text-xs"
                                    >
                                      <Mail className="h-3 w-3 mr-1" />
                                      Email
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="flex-1 text-xs"
                                    >
                                      <BookmarkPlus className="h-3 w-3 mr-1" />
                                      Save
                                    </Button>
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>

                    {/* Enhanced Pagination */}
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div className="text-sm text-gray-500">
                        Showing {((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, filteredAndSortedCarriers.length)} of {filteredAndSortedCarriers.length} carriers
                        {carrierSearchTerm && (
                          <span className="ml-2 text-blue-600">• Filtered by "{carrierSearchTerm}"</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Select value={itemsPerPage.toString()} onValueChange={(value) => setItemsPerPage(Number(value))}>
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5</SelectItem>
                            <SelectItem value="10">10</SelectItem>
                            <SelectItem value="20">20</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                          </SelectContent>
                        </Select>
                        <span className="text-sm text-gray-500">per page</span>
                        <div className="flex gap-1">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(prev => prev - 1)}
                            aria-label="Previous page"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={currentPage * itemsPerPage >= filteredAndSortedCarriers.length}
                            onClick={() => setCurrentPage(prev => prev + 1)}
                            aria-label="Next page"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Bulk Actions for Selected Carriers */}
                    {selectedCarriers.length > 0 && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className={`flex gap-4 ${
                          isMobile ? 'flex-col' : 'items-center justify-between'
                        }`}>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <Checkbox 
                                checked={selectedCarriers.length === filteredAndSortedCarriers.length}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedCarriers(filteredAndSortedCarriers.map(c => c.id))
                                  } else {
                                    setSelectedCarriers([])
                                  }
                                }}
                                aria-label="Select all carriers"
                              />
                              <span className="text-sm font-medium text-blue-900">
                                {selectedCarriers.length} carrier{selectedCarriers.length !== 1 ? 's' : ''} selected
                              </span>
                            </div>
                          </div>
                          <div className={`flex gap-2 ${
                            isMobile ? 'flex-col' : 'flex-row'
                          }`}>
                            <Button 
                              size="sm" 
                              className="bg-blue-600 hover:bg-blue-700"
                              onClick={() => setShowSendRequestDialog(true)}
                              disabled={selectedCarriers.length === 0}
                            >
                              <Send className="h-4 w-4 mr-1" />
                              Send Requests ({selectedCarriers.length})
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setShowFollowUpDialog(true)}>
                              <MessageCircle className="h-4 w-4 mr-1" />
                              Follow Up
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setSelectedCarriers([])}>
                              <X className="h-4 w-4 mr-1" />
                              Clear
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Carrier Requests Tab */}
                {activeCarrierTab === 'requests' && (
                  <div className="space-y-4">
                    <div className={`flex gap-4 mb-6 ${
                      isMobile ? 'flex-col' : 'items-center justify-between'
                    }`}>
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          checked={selectedCarriers.length > 0 && selectedCarriers.length === carrierRequestsHook.requests.length}
                          indeterminate={selectedCarriers.length > 0 && selectedCarriers.length < carrierRequestsHook.requests.length}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedCarriers(carrierRequestsHook.requests.map(r => r.carrier.id))
                            } else {
                              setSelectedCarriers([])
                            }
                          }}
                          aria-label="Select all carriers in requests"
                        />
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-1">Sent Quote Requests</h3>
                          <p className="text-sm text-gray-600">Track and manage carrier quote requests</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => setShowSendRequestDialog(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          disabled={selectedCarriers.length === 0}
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Send to Selected Carriers ({selectedCarriers.length})
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => setSelectedCarriers([])}
                          disabled={selectedCarriers.length === 0}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Clear Selection
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {carrierRequestsHook.requests.map((request) => {
                        const statusConfig = {
                          responded: { 
                            color: 'bg-green-100 text-green-800 border-green-200', 
                            icon: CheckCircle, 
                            iconColor: 'text-green-600',
                            bgColor: 'bg-green-50'
                          },
                          pending: { 
                            color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
                            icon: Clock, 
                            iconColor: 'text-yellow-600',
                            bgColor: 'bg-yellow-50'
                          },
                          declined: { 
                            color: 'bg-red-100 text-red-800 border-red-200', 
                            icon: XCircle, 
                            iconColor: 'text-red-600',
                            bgColor: 'bg-red-50'
                          },
                          expired: { 
                            color: 'bg-gray-100 text-gray-800 border-gray-200', 
                            icon: AlertCircle, 
                            iconColor: 'text-gray-600',
                            bgColor: 'bg-gray-50'
                          }
                        }
                        const config = statusConfig[request.status] || statusConfig.expired
                        const StatusIcon = config.icon
                        
                        return (
                          <Card key={request.id} className={`border-l-4 transition-all duration-200 hover:shadow-md ${
                            request.status === 'responded' ? 'border-l-green-500' :
                            request.status === 'pending' ? 'border-l-yellow-500' :
                            request.status === 'declined' ? 'border-l-red-500' :
                            'border-l-gray-500'
                          }`}>
                            <CardContent className="p-4">
                              <div className={`flex gap-4 ${
                                isMobile ? 'flex-col' : 'items-start justify-between'
                              }`}>
                                <div className="flex-1">
                                  {/* Header with Status and Selection */}
                                  <div className="flex items-center gap-3 mb-3">
                                    <Checkbox 
                                      checked={selectedCarriers.includes(request.carrier.id)}
                                      onCheckedChange={() => handleCarrierSelection(request.carrier.id)}
                                      aria-label={`Select ${request.carrier.name}`}
                                    />
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${config.bgColor}`}>
                                      <StatusIcon className={`h-4 w-4 ${config.iconColor}`} />
                                    </div>
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-semibold text-gray-900 text-lg">{request.carrier.name}</h4>
                                        <Badge className={`${config.color} text-xs px-2 py-1 border`}>
                                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                                        </Badge>
                                      </div>
                                      <p className="text-sm text-gray-500">Request ID: {request.requestId}</p>
                                    </div>
                                  </div>
                                  
                                  {/* Enhanced Metrics Grid */}
                                  <div className={`grid gap-3 text-sm mb-4 ${
                                    isMobile ? 'grid-cols-1' : 'grid-cols-2 lg:grid-cols-4'
                                  }`}>
                                    <div className="bg-blue-50 rounded p-3">
                                      <div className="flex items-center gap-2 mb-1">
                                        <Calendar className="h-3 w-3 text-blue-600" />
                                        <span className="text-blue-600 text-xs font-medium">Requested</span>
                                      </div>
                                      <p className="font-semibold text-blue-900">{new Date(request.sentAt).toLocaleDateString()}</p>
                                    </div>
                                    {request.responseReceivedAt && (
                                      <div className="bg-green-50 rounded p-3">
                                        <div className="flex items-center gap-2 mb-1">
                                          <CheckCircle className="h-3 w-3 text-green-600" />
                                          <span className="text-green-600 text-xs font-medium">Responded</span>
                                        </div>
                                        <p className="font-semibold text-green-900">{new Date(request.responseReceivedAt).toLocaleDateString()}</p>
                                      </div>
                                    )}
                                    {request.quotes.length > 0 && (
                                      <div className="bg-purple-50 rounded p-3">
                                        <div className="flex items-center gap-2 mb-1">
                                          <DollarSign className="h-3 w-3 text-purple-600" />
                                          <span className="text-purple-600 text-xs font-medium">Quote</span>
                                        </div>
                                        <p className="font-semibold text-purple-900">${request.quotes[0].carrierAmount.toLocaleString()}</p>
                                      </div>
                                    )}
                                    <div className="bg-orange-50 rounded p-3">
                                      <div className="flex items-center gap-2 mb-1">
                                        <MessageCircle className="h-3 w-3 text-orange-600" />
                                        <span className="text-orange-600 text-xs font-medium">Follow-ups</span>
                                      </div>
                                      <p className="font-semibold text-orange-900">{request.followUpCount}</p>
                                    </div>
                                  </div>
                                  
                                  {/* Notes */}
                                  {request.notes && (
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-3">
                                      <div className="flex items-center gap-2 mb-2">
                                        <FileText className="h-4 w-4 text-gray-600" />
                                        <span className="text-sm font-medium text-gray-700">Notes</span>
                                      </div>
                                      <p className="text-sm text-gray-700 leading-relaxed">{request.notes}</p>
                                    </div>
                                  )}

                                  {/* Additional Details */}
                                  {request.estimatedDays && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                                      <Truck className="h-4 w-4" />
                                      <span>Estimated delivery: {request.estimatedDays} days</span>
                                    </div>
                                  )}
                                  {request.lastFollowUp && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                      <Clock className="h-4 w-4" />
                                      <span>Last follow-up: {request.lastFollowUp}</span>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Action Buttons */}
                                <div className={`flex gap-2 ${
                                  isMobile ? 'flex-row w-full' : 'flex-col'
                                }`}>
                                  <Button size="sm" variant="outline" className="flex items-center justify-center">
                                    <Eye className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                  
                                  {/* Send to Received Quotes - Available for all statuses */}
                                  <Button 
                                    size="sm" 
                                    onClick={() => handleCreateQuoteResponse(request.id)}
                                    className="bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                                  >
                                    <ArrowRight className="h-4 w-4 mr-1" />
                                    Send to Received
                                  </Button>
                                  
                                  {request.status === 'pending' && (
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                    >
                                      <Send className="h-4 w-4 mr-1" />
                                      Follow Up
                                    </Button>
                                  )}
                                  {request.status === 'responded' && (
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                    >
                                      <Target className="h-4 w-4 mr-1" />
                                      Review
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Received Quotes Tab */}
                {activeCarrierTab === 'received' && (
                  <div className="space-y-4">
                    {/* Assigned Carriers Summary */}
                    {(carrierQuotesHook.assignedCarriers.primary || carrierQuotesHook.assignedCarriers.backups.length > 0) && (
                      <Card className="border border-green-200 bg-green-50">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium text-green-800 flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4" />
                            Assigned Carriers ({carrierQuotesHook.assignedCarriers.total})
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-2">
                            {carrierQuotesHook.assignedCarriers.primary && (
                              <div className="flex items-center justify-between p-2 bg-green-100 rounded">
                                <div>
                                  <span className="font-medium text-green-900">{carrierQuotesHook.assignedCarriers.primary.carrier.name}</span>
                                  <Badge className="ml-2 bg-green-600 text-white">Primary</Badge>
                                </div>
                                <span className="text-sm text-green-700">${carrierQuotesHook.assignedCarriers.primary.carrierAmount.toLocaleString()}</span>
                              </div>
                            )}
                            {carrierQuotesHook.assignedCarriers.backups.map((backup, index) => (
                              <div key={backup.id} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                                <div>
                                  <span className="font-medium text-blue-900">{backup.carrier.name}</span>
                                  <Badge className="ml-2 bg-blue-600 text-white">Backup #{index + 1}</Badge>
                                </div>
                                <span className="text-sm text-blue-700">${backup.carrierAmount.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900">Received Quotes</h3>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setCompareMode(!compareMode)}
                          className={compareMode ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                        >
                          <ArrowUpDown className="h-4 w-4 mr-2" />
                          Compare Mode
                        </Button>
                        <Select value={selectedQuote || ''} onValueChange={setSelectedQuote}>
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select winning quote" />
                          </SelectTrigger>
                          <SelectContent>
                            {carrierQuotesHook.quotes.map((quote) => (
                              <SelectItem key={quote.id} value={quote.id}>
                                {quote.carrier.name} - ${quote.customerAmount.toLocaleString()}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {carrierQuotesHook.quotes.map((receivedQuote) => {
                        const isComparing = quotesToCompare.includes(receivedQuote.id)
                        const isWinner = receivedQuote.selectedForCustomer || selectedQuote === receivedQuote.id
                        
                        return (
                          <Card key={receivedQuote.id} className={`border-2 transition-all duration-200 ${
                            isWinner ? 'border-green-500 bg-green-50' :
                            isComparing ? 'border-blue-500 bg-blue-50' :
                            'border-gray-200 hover:border-gray-300'
                          }`}>
                            <CardContent className="p-4">
                              {/* Quote Header */}
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold text-gray-900">{receivedQuote.carrier.name}</h4>
                                    {isWinner && (
                                      <Badge className="bg-green-100 text-green-800">
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Selected
                                      </Badge>
                                    )}
                                    <div className="flex items-center gap-1">
                                      <Star className="h-4 w-4 text-yellow-500" />
                                      <span className="text-sm font-medium">{receivedQuote.carrier.rating}</span>
                                    </div>
                                  </div>
                                  <p className="text-xs text-gray-500">Received: {new Date(receivedQuote.receivedAt).toLocaleDateString()}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {compareMode && (
                                    <Checkbox 
                                      checked={isComparing}
                                      onCheckedChange={() => handleToggleCompareQuote(receivedQuote.id)}
                                      disabled={quotesToCompare.length >= 3 && !isComparing}
                                    />
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleQuoteSelection(receivedQuote.id)}
                                    className={isWinner ? 'bg-green-100 text-green-800 border-green-200' : ''}
                                  >
                                    <Target className="h-4 w-4 mr-1" />
                                    {isWinner ? 'Selected' : 'Select'}
                                  </Button>
                                </div>
                              </div>

                              {/* Pricing Grid */}
                              <div className="grid grid-cols-2 gap-3 mb-4">
                                <div className="bg-gray-50 rounded p-3">
                                  <p className="text-xs text-gray-500 mb-1">Carrier Cost</p>
                                  <p className="text-lg font-bold text-gray-900">${receivedQuote.carrierAmount.toLocaleString()}</p>
                                </div>
                                <div className="bg-blue-50 rounded p-3">
                                  <p className="text-xs text-blue-600 mb-1">Customer Price</p>
                                  <p className="text-lg font-bold text-blue-900">${receivedQuote.customerAmount.toLocaleString()}</p>
                                </div>
                                <div className="bg-green-50 rounded p-3">
                                  <p className="text-xs text-green-600 mb-1">Margin</p>
                                  <p className="text-lg font-bold text-green-900">${receivedQuote.margin.toLocaleString()}</p>
                                  <p className="text-xs text-green-600">({receivedQuote.marginPercentage}%)</p>
                                </div>
                                <div className="bg-orange-50 rounded p-3">
                                  <p className="text-xs text-orange-600 mb-1">Delivery</p>
                                  <p className="text-lg font-bold text-orange-900">{receivedQuote.transitDays || 'TBD'} days</p>
                                </div>
                              </div>

                              {/* Services & Features */}
                              <div className="mb-4">
                                <p className="text-xs font-medium text-gray-500 mb-2">Service Details:</p>
                                <div className="flex flex-wrap gap-1">
                                  {receivedQuote.transportType && (
                                    <Badge variant="outline" className="text-xs">
                                      {receivedQuote.transportType}
                                    </Badge>
                                  )}
                                  {receivedQuote.transitDays && (
                                    <Badge variant="outline" className="text-xs">
                                      {receivedQuote.transitDays} days
                                    </Badge>
                                  )}
                                  {receivedQuote.paymentTerms && (
                                    <Badge variant="outline" className="text-xs">
                                      {receivedQuote.paymentTerms}
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {/* Response Message */}
                              {receivedQuote.responseMessage && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded p-2 mb-4">
                                  <p className="text-xs text-yellow-800">
                                    <strong>Carrier Response:</strong> {receivedQuote.responseMessage}
                                  </p>
                                </div>
                              )}

                              {/* Performance Score */}
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-500">Performance:</span>
                                  <div className={`px-2 py-1 rounded font-medium ${
                                    receivedQuote.carrier.performanceScore >= 90 ? 'bg-green-100 text-green-800' :
                                    receivedQuote.carrier.performanceScore >= 70 ? 'bg-blue-100 text-blue-800' :
                                    'bg-orange-100 text-orange-800'
                                  }`}>
                                    {receivedQuote.carrier.performanceScore}%
                                  </div>
                                </div>
                                <p className="text-gray-500">Valid until: {receivedQuote.validUntil || 'TBD'}</p>
                              </div>

                              {/* Admin Notes */}
                              {receivedQuote.adminNotes && (
                                <div className="mt-2 p-2 bg-gray-50 rounded">
                                  <p className="text-xs text-gray-700">
                                    <strong>Admin Notes:</strong> {receivedQuote.adminNotes}
                                  </p>
                                </div>
                              )}

                              {/* Assignment Status */}
                              {receivedQuote.assignedToQuote && (
                                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                                  <div className="flex items-center gap-2 mb-2">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    <Badge className={`${
                                      receivedQuote.assignmentPriority === 1 
                                        ? 'bg-green-100 text-green-800 border-green-200' 
                                        : 'bg-blue-100 text-blue-800 border-blue-200'
                                    }`}>
                                      {receivedQuote.assignmentPriority === 1 ? 'Primary Carrier' : `Backup #${receivedQuote.assignmentPriority! - 1}`}
                                    </Badge>
                                  </div>
                                  {receivedQuote.assignedAt && (
                                    <p className="text-xs text-green-700">
                                      <strong>Assigned:</strong> {new Date(receivedQuote.assignedAt).toLocaleDateString()} by {receivedQuote.assignedBy?.firstName} {receivedQuote.assignedBy?.lastName}
                                    </p>
                                  )}
                                  {receivedQuote.assignmentNotes && (
                                    <p className="text-xs text-green-700 mt-1">
                                      <strong>Notes:</strong> {receivedQuote.assignmentNotes}
                                    </p>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleUnassignCarrier(receivedQuote.id)}
                                    className="mt-2 text-red-600 border-red-200 hover:bg-red-50"
                                  >
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Unassign
                                  </Button>
                                </div>
                              )}

                              {/* Assignment Actions */}
                              {!receivedQuote.assignedToQuote && receivedQuote.status === 'RECEIVED' && (
                                <div className="mt-3 border-t pt-3">
                                  <div className="flex gap-2">
                                    <Button 
                                      size="sm" 
                                      onClick={() => handleAssignCarrier(receivedQuote.id, 'primary')}
                                      className="bg-green-600 hover:bg-green-700 text-white flex-1"
                                    >
                                      <Truck className="h-4 w-4 mr-1" />
                                      Assign as Primary
                                    </Button>
                                    
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => handleAssignCarrier(receivedQuote.id, 'backup')}
                                      className="border-blue-200 text-blue-600 hover:bg-blue-50 flex-1"
                                    >
                                      <Heart className="h-4 w-4 mr-1" />
                                      Assign as Backup
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>

                    {/* Quote Comparison Panel */}
                    {compareMode && quotesToCompare.length > 1 && (
                      <Card className="border border-blue-200 bg-blue-50">
                        <CardHeader>
                          <CardTitle className="text-lg text-blue-900">Quote Comparison</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Carrier</TableHead>
                                  <TableHead>Price</TableHead>
                                  <TableHead>Margin</TableHead>
                                  <TableHead>Days</TableHead>
                                  <TableHead>Score</TableHead>
                                  <TableHead>Action</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {carrierQuotesHook.quotes.filter(q => quotesToCompare.includes(q.id)).map((comparedQuote) => (
                                  <TableRow key={comparedQuote.id}>
                                    <TableCell className="font-medium">{comparedQuote.carrier.name}</TableCell>
                                    <TableCell>${comparedQuote.customerAmount.toLocaleString()}</TableCell>
                                    <TableCell>
                                      <span className={`font-semibold ${
                                        comparedQuote.marginPercentage > 30 ? 'text-green-600' :
                                        comparedQuote.marginPercentage > 20 ? 'text-blue-600' :
                                        'text-orange-600'
                                      }`}>
                                        {comparedQuote.marginPercentage.toFixed(1)}%
                                      </span>
                                    </TableCell>
                                    <TableCell>{comparedQuote.transitDays || 'TBD'}</TableCell>
                                    <TableCell>
                                      <Badge className={`${
                                        comparedQuote.carrier.performanceScore >= 90 ? 'bg-green-100 text-green-800' :
                                        comparedQuote.carrier.performanceScore >= 70 ? 'bg-blue-100 text-blue-800' :
                                        'bg-orange-100 text-orange-800'
                                      }`}>
                                        {comparedQuote.carrier.performanceScore}%
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <Button size="sm" onClick={() => handleQuoteSelection(comparedQuote.id)}>
                                        Select
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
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
                    <CardTitle className="text-lg font-semibold text-gray-900">Communication Timeline</CardTitle>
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
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              comm.type === 'email' ? 'bg-blue-100' : 'bg-green-100'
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
                                  className={`text-xs ${
                                    comm.direction === 'outgoing' 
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
                    <CardTitle className="text-lg font-semibold text-gray-900">Quick Contact</CardTitle>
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
                    <CardTitle className="text-lg font-semibold text-gray-900">Email Templates</CardTitle>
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
                    <CardTitle className="text-lg font-semibold text-gray-900">Communication Stats</CardTitle>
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

        {/* Enhanced Manual Quote Entry Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={setShowManualQuoteModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Manual Quote Entry</DialogTitle>
              <DialogDescription>
                Add a manual quote from a carrier not in our directory
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="carrier-name">Carrier Name *</Label>
                  <Input id="carrier-name" placeholder="Enter carrier name" required />
                </div>
                <div>
                  <Label htmlFor="carrier-contact">Contact Person</Label>
                  <Input id="carrier-contact" placeholder="Contact name" />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="carrier-phone">Phone</Label>
                  <Input id="carrier-phone" placeholder="(555) 123-4567" />
                </div>
                <div>
                  <Label htmlFor="carrier-email">Email</Label>
                  <Input id="carrier-email" type="email" placeholder="contact@carrier.com" />
                </div>
                <div>
                  <Label htmlFor="carrier-location">Location</Label>
                  <Input id="carrier-location" placeholder="City, State" />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="carrier-cost">Carrier Cost *</Label>
                  <Input id="carrier-cost" type="number" placeholder="1500" required />
                </div>
                <div>
                  <Label htmlFor="customer-price">Customer Price *</Label>
                  <Input id="customer-price" type="number" placeholder="2000" required />
                </div>
                <div>
                  <Label htmlFor="margin-calc">Margin %</Label>
                  <Input id="margin-calc" type="number" placeholder="25" disabled />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="estimated-days">Estimated Days</Label>
                  <Input id="estimated-days" type="number" placeholder="5" />
                </div>
                <div>
                  <Label htmlFor="valid-until">Valid Until</Label>
                  <Input id="valid-until" type="date" />
                </div>
                <div>
                  <Label htmlFor="insurance-included">Insurance Included</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="services">Included Services</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Door-to-Door', 'Enclosed Transport', 'Tracking', 'Insurance', 'White Glove'].map((service) => (
                    <label key={service} className="flex items-center space-x-2">
                      <Checkbox />
                      <span className="text-sm">{service}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              <div>
                <Label htmlFor="special-terms">Special Terms & Conditions</Label>
                <Textarea id="special-terms" placeholder="Any special requirements, terms, or notes..." rows={3} />
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button variant="outline" onClick={() => setShowManualQuoteModal(false)}>
                  Cancel
                </Button>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => {
                    toast({
                      title: "Manual Quote Added",
                      description: "Quote has been successfully added to the comparison list",
                    })
                    setShowManualQuoteModal(false)
                  }}
                >
                  Add Quote
                </Button>
              </div>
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
              <div className="space-y-4">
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
                            className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                              isSelected ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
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
                                onChange={() => {}} // Handled by onClick above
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
                        'Not set'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Priority:</span>
                    <Badge className={`text-xs ${
                      requestPriority === 'rush' ? 'bg-red-100 text-red-800' :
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
                disabled={!requestDeadline || isSendingQuoteRequests}
                onClick={async () => {
                  if (isSendingQuoteRequests) return
                  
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

                    await carrierRequestsHook.sendRequests(quote.id, requestConfig, adminId)
                    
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
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="estimatedPickupDate">Pickup Date</Label>
                    <Input
                      id="estimatedPickupDate"
                      type="date"
                      value={quoteResponseData.estimatedPickupDate}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, estimatedPickupDate: e.target.value }))}
                    />
                  </div>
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
                    <Label htmlFor="transitDays">Transit Days</Label>
                    <Input
                      id="transitDays"
                      type="number"
                      placeholder="5"
                      value={quoteResponseData.transitDays}
                      onChange={(e) => setQuoteResponseData(prev => ({ ...prev, transitDays: e.target.value }))}
                    />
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
      </div>
    </DashboardLayout>
  )
}