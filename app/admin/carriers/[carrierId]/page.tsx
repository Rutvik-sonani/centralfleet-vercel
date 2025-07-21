"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  Package,
  Eye,
  Plus,
  Filter,
  User,
  Save,
  X,
  Trash2,
  Building,
  Shield,
  DollarSign,
  TrendingUp,
  Briefcase,
  BarChart,
} from "lucide-react"
import AdminLayout from "@/components/layout/admin-layout"
import ContactManagement from "@/components/contacts/ContactManagement"
import CarrierStatusManager from "@/components/carrier/CarrierStatusManager"
import CarrierAddressManager from "@/components/carrier/CarrierAddressManager"
import CarrierBusinessInfo from "@/components/carrier/CarrierBusinessInfo"
import CarrierInsuranceInfo from "@/components/carrier/CarrierInsuranceInfo"
import CarrierFinancialInfo from "@/components/carrier/CarrierFinancialInfo"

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
  status: "active" | "inactive" | "suspended" | "pending"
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
  
  // Enhanced fields
  preferred?: boolean
  verified?: boolean
  businessType?: string
  yearEstablished?: number
  website?: string
  capacity?: number
  notes?: string
  
  // Enhanced address structure
  addressDetails?: {
    streetAddress: string
    city: string
    province: string
    postalCode: string
    country: string
  }
  
  // Enhanced insurance
  insuranceDetails?: {
    company?: string
    liabilityCoverage?: string
    cargoCoverage?: string
    autoCoverage?: string
    expiry: string
  }
  
  // Enhanced financial
  financialInfo?: {
    paymentTerms: string
    creditScore?: string
    ratePerMile?: number
    totalRevenue?: number
    averageInvoiceAmount?: number
    paymentHistory?: {
      onTime: number
      late: number
      outstanding: number
    }
  }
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
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)
  const [companyForm, setCompanyForm] = useState<any>({})
  const [coverageForm, setCoverageForm] = useState<any>({})
  const [newEquipment, setNewEquipment] = useState("")
  const [newArea, setNewArea] = useState("")

  const router = useRouter()

  const handleBack = () => {
    router.push("/admin/carriers")
  }

  const handleViewAllOrders = () => {
    router.push(`/admin/orders?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/admin/quotes?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleRequestQuote = () => {
    router.push(`/admin/quotes/new?carrier=${carrierId}`)
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  const sendMessage = async (messageData: { subject: string; content: string; type: 'email' | 'sms' }) => {
    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message_type: messageData.type,
          subject: messageData.subject,
          content: messageData.content,
          recipient_contact_id: selectedContact?.id,
          sender_id: 'admin-user', // Would come from auth context
          priority: 'normal'
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setMessageModalOpen(false)
        // Show success notification
        alert('Message sent successfully!')
      } else {
        alert('Failed to send message: ' + result.error)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      alert('Failed to send message')
    }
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
    if (!carrier || !contactForm.id) return
    
    try {
      // Update contact via specific contact API
      const { CarrierAPI } = await import('@/lib/api/carriers')
      
      const updateData = {
        name: contactForm.name,
        email: contactForm.email,
        phone: contactForm.phone,
        role: contactForm.role,
        isPrimary: contactForm.isPrimary
      }
      
      const response = await CarrierAPI.updateCarrierContact(carrierId, contactForm.id, updateData)
      
      if (response.success) {
        // Update local state with the updated contact
        const updatedContacts = carrier.contacts.map((c) => (c.id === contactForm.id ? contactForm : c))
        setCarrier({ ...carrier, contacts: updatedContacts })
        setEditingContact(null)
        setContactForm({} as Contact)
        alert('Contact updated successfully!')
      } else {
        alert('Failed to save contact: ' + response.message)
      }
    } catch (error) {
      console.error('Error saving contact:', error)
      alert('Failed to save contact')
    }
  }

  // Company editing functions
  const startEditingCompany = () => {
    setEditingCompany(true)
    setCompanyForm({
      dotNumber: carrier?.dotNumber,
      mcNumber: carrier?.mcNumber,
      insuranceExpiry: carrier?.insuranceExpiry,
      ratePerMile: carrier?.ratePerMile,
    })
  }

  const cancelEditingCompany = () => {
    setEditingCompany(false)
    setCompanyForm({})
  }

  const saveCompany = async () => {
    if (!carrier) return
    
    try {
      // Update carrier via API
      const { CarrierAPI } = await import('@/lib/api/carriers')
      
      const updateData = {
        dot_number: companyForm.dotNumber,
        mc_number: companyForm.mcNumber,
        insurance: {
          ...carrier.insuranceExpiry ? { expiry: companyForm.insuranceExpiry } : {}
        },
        rate_per_mile: parseFloat(companyForm.ratePerMile) || carrier.ratePerMile
      }
      
      const response = await CarrierAPI.patchCarrier(carrierId, updateData as any)
      
      if (response.success) {
        setCarrier({ ...carrier, ...companyForm })
        setEditingCompany(false)
        setCompanyForm({})
      } else {
        alert('Failed to save company details: ' + response.error)
      }
    } catch (error) {
      console.error('Error saving company details:', error)
      alert('Failed to save company details')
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
    if (!carrier) return
    
    try {
      // Update carrier via API
      const { CarrierAPI } = await import('@/lib/api/carriers')
      
      const updateData = {
        equipment_types: coverageForm.equipmentTypes,
        coverage_areas: coverageForm.coverageAreas
      }
      
      const response = await CarrierAPI.patchCarrier(carrierId, updateData as any)
      
      if (response.success) {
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
        alert('Failed to save coverage details: ' + response.error)
      }
    } catch (error) {
      console.error('Error saving coverage details:', error)
      alert('Failed to save coverage details')
    }
  }

  const addEquipmentType = () => {
    if (newEquipment.trim() && !coverageForm.equipmentTypes?.includes(newEquipment.trim())) {
      setCoverageForm({
        ...coverageForm,
        equipmentTypes: [...(coverageForm.equipmentTypes || []), newEquipment.trim()],
      })
      setNewEquipment("")
    }
  }

  const removeEquipmentType = (equipment: string) => {
    setCoverageForm({
      ...coverageForm,
      equipmentTypes: (coverageForm.equipmentTypes || []).filter((e: string) => e !== equipment),
    })
  }

  const addCoverageArea = () => {
    if (newArea.trim() && !coverageForm.coverageAreas?.includes(newArea.trim())) {
      setCoverageForm({
        ...coverageForm,
        coverageAreas: [...(coverageForm.coverageAreas || []), newArea.trim()],
      })
      setNewArea("")
    }
  }

  const removeCoverageArea = (area: string) => {
    setCoverageForm({
      ...coverageForm,
      coverageAreas: (coverageForm.coverageAreas || []).filter((a: string) => a !== area),
    })
  }

  // Add contact functions
  const saveNewContact = async () => {
    if (!carrier || !contactForm.name || !contactForm.email) return
    
    try {
      const { CarrierAPI } = await import('@/lib/api/carriers')
      
      const contactData = {
        name: contactForm.name,
        email: contactForm.email,
        phone: contactForm.phone || '',
        role: contactForm.role || 'Contact',
        isPrimary: contactForm.isPrimary || false
      }
      
      const response = await CarrierAPI.addCarrierContact(carrierId, contactData)
      
      if (response.success) {
        // Add new contact to local state
        const newContact: Contact = {
          id: response.contact.id,
          name: response.contact.name,
          role: response.contact.title || response.contact.role,
          phone: response.contact.phone,
          email: response.contact.email,
          isPrimary: response.contact.isPrimary || response.contact.type === 'primary'
        }
        
        setCarrier({ ...carrier, contacts: [...carrier.contacts, newContact] })
        setAddContactModalOpen(false)
        setContactForm({} as Contact)
        alert('Contact added successfully!')
      } else {
        alert('Failed to add contact: ' + response.message)
      }
    } catch (error) {
      console.error('Error adding contact:', error)
      alert('Failed to add contact')
    }
  }

  const cancelAddContact = () => {
    setAddContactModalOpen(false)
    setContactForm({} as Contact)
  }

  const deleteContact = async (contactId: string) => {
    if (!carrier) return
    
    const confirmed = window.confirm('Are you sure you want to delete this contact?')
    if (!confirmed) return
    
    try {
      const { CarrierAPI } = await import('@/lib/api/carriers')
      
      const response = await CarrierAPI.deleteCarrierContact(carrierId, contactId)
      
      if (response.success) {
        // Remove contact from local state
        const updatedContacts = carrier.contacts.filter(c => c.id !== contactId)
        setCarrier({ ...carrier, contacts: updatedContacts })
        alert('Contact deleted successfully!')
      } else {
        alert('Failed to delete contact: ' + response.message)
      }
    } catch (error) {
      console.error('Error deleting contact:', error)
      alert('Failed to delete contact')
    }
  }

  // Enhanced component handlers
  const handleBusinessInfoUpdate = async (updates: any) => {
    try {
      const { CarrierAPI } = await import('@/lib/api/carriers')
      const response = await CarrierAPI.patchCarrier(carrierId, updates as any)
      if (response.success) {
        setCarrier({ ...carrier, ...updates })
        return true
      }
      return false
    } catch (error) {
      console.error('Error updating business info:', error)
      return false
    }
  }

  const handleInsuranceUpdate = async (insurance: any) => {
    try {
      const { CarrierAPI } = await import('@/lib/api/carriers')
      const response = await CarrierAPI.patchCarrier(carrierId, { insurance } as any)
      if (response.success) {
        setCarrier({ 
          ...carrier, 
          insuranceDetails: { ...carrier.insuranceDetails, ...insurance }
        })
        return true
      }
      return false
    } catch (error) {
      console.error('Error updating insurance:', error)
      return false
    }
  }

  const handleFinancialUpdate = async (financial: any) => {
    try {
      const { CarrierAPI } = await import('@/lib/api/carriers')
      const response = await CarrierAPI.patchCarrier(carrierId, { financial } as any)
      if (response.success) {
        setCarrier({ 
          ...carrier, 
          financialInfo: { ...carrier.financialInfo, ...financial }
        })
        return true
      }
      return false
    } catch (error) {
      console.error('Error updating financial info:', error)
      return false
    }
  }

  useEffect(() => {
    const loadCarrierData = async () => {
      try {
        setLoading(true)
        // Import API client dynamically to avoid SSR issues
        const { CarrierAPI } = await import('@/lib/api/carriers')
        
        // Load carrier data and related information
        const [carrierResponse, quotesResponse, loadsResponse, performanceResponse] = await Promise.allSettled([
          CarrierAPI.getCarrier(carrierId),
          fetch(`/api/admin/carriers/${carrierId}/quotes?limit=10`).then(r => r.json()),
          fetch(`/api/admin/carriers/${carrierId}/loads?limit=10`).then(r => r.json()),
          fetch(`/api/admin/carriers/${carrierId}/performance?period=monthly&months=6`).then(r => r.json())
        ])
        
        // Handle carrier data
        if (carrierResponse.status === 'fulfilled' && carrierResponse.value.success) {
          const carrierData = carrierResponse.value.carrier
          setCarrier({
            id: carrierData.id,
            name: carrierData.name,
            dotNumber: carrierData.dot_number,
            mcNumber: carrierData.mc_number,
            status: carrierData.status as any,
            rating: carrierData.rating,
            totalShipments: carrierData.total_loads,
            onTimeRate: carrierData.on_time_rate,
            damageRate: carrierData.damage_claim_rate,
            contactPerson: carrierData.contact_info.name,
            phone: carrierData.contact_info.phone,
            email: carrierData.contact_info.email,
            address: carrierData.contact_info.address,
            insuranceExpiry: carrierData.insurance.expiry,
            equipmentTypes: carrierData.equipment_types,
            coverageAreas: carrierData.coverage_areas,
            preferredRoutes: ["Dallas-Houston", "Austin-San Antonio", "Fort Worth-Oklahoma City"], // Mock data
            ratePerMile: carrierData.rate_per_mile || 1.85,
            lastActive: carrierData.updated_at,
            joinedDate: carrierData.joined_date,
            activeLoads: carrierData.active_loads,
            availableCapacity: carrierData.available_capacity,
            contacts: carrierData.contacts.map((contact, index) => ({
              id: contact.id,
              name: contact.name,
              role: contact.title || contact.type,
              phone: contact.phone,
              email: contact.email,
              isPrimary: contact.type === 'primary'
            }))
          })
        } else {
          console.error('Failed to load carrier:', carrierResponse)
          loadMockData()
        }
        
        // Handle quotes data
        if (quotesResponse.status === 'fulfilled' && quotesResponse.value.success) {
          const quotesData = quotesResponse.value.quotes
          setQuoteHistory(quotesData.map((quote: any) => ({
            id: quote.id,
            quoteId: quote.quoteId,
            route: quote.route,
            requestDate: quote.requestedAt?.split('T')[0] || '',
            responseTime: `${Math.random() * 3 + 1}`.substring(0,3) + ' hours',
            amount: quote.totalPrice,
            status: quote.status,
            orderId: quote.orderId,
            vehicleCount: quote.vehicleCount
          })))
        }
        
        // Handle loads data
        if (loadsResponse.status === 'fulfilled' && loadsResponse.value.success) {
          const loadsData = loadsResponse.value.loads
          setActiveLoads(loadsData.map((load: any) => ({
            id: load.id,
            orderId: load.orderId,
            route: load.route,
            vehicle: load.vehicle,
            status: load.status,
            pickupDate: load.pickupDate,
            deliveryDate: load.deliveryDate,
            eta: load.eta,
            customer: load.customer
          })))
        }
        
        // Handle performance data
        if (performanceResponse.status === 'fulfilled' && performanceResponse.value.success) {
          const perfData = performanceResponse.value.metrics
          setPerformance(perfData.map((metric: any) => ({
            month: metric.period,
            shipments: metric.shipments,
            onTime: metric.onTimeRate,
            revenue: metric.revenue,
            avgResponseTime: metric.avgResponseTime
          })))
        }
        
      } catch (error) {
        console.error('Error loading carrier:', error)
        // Fallback to mock data
        loadMockData()
      } finally {
        setLoading(false)
      }
    }

    const loadMockData = () => {
      setCarrier({
        id: carrierId,
        name: "Reliable Transport Co.",
        dotNumber: "123456",
        mcNumber: "MC-789012",
        status: "active",
        rating: 4.8,
        totalShipments: 1247,
        onTimeRate: 96.5,
        damageRate: 0.2,
        contactPerson: "John Smith",
        phone: "(555) 123-4567",
        email: "john@reliabletransport.com",
        address: "123 Transport Ave, Dallas, TX 75201",
        insuranceExpiry: "2024-12-31",
        equipmentTypes: ["Open Trailer", "Enclosed Trailer", "Single Car Trailer"],
        coverageAreas: ["Texas", "Oklahoma", "Arkansas", "Louisiana"],
        preferredRoutes: ["Dallas-Houston", "Austin-San Antonio", "Fort Worth-Oklahoma City"],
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
            email: "john@reliabletransport.com",
            isPrimary: true,
          },
          {
            id: "2",
            name: "Mike Thompson",
            role: "Dispatch",
            phone: "(555) 123-4568",
            email: "dispatch@reliabletransport.com",
          },
          {
            id: "3",
            name: "Lisa Chen",
            role: "Accounting",
            phone: "(555) 123-4569",
            email: "billing@reliabletransport.com",
          },
        ],
      })

      setQuoteHistory([
        {
          id: "1",
          quoteId: "QT-2025-001234",
          route: "Dallas, TX → Houston, TX",
          requestDate: "2025-01-15",
          responseTime: "2.5 hours",
          amount: 485,
          status: "accepted",
          orderId: "ORD-2025-001236",
          vehicleCount: 1,
        },
        {
          id: "2",
          quoteId: "QT-2025-001235",
          route: "Austin, TX → San Antonio, TX",
          requestDate: "2025-01-14",
          responseTime: "1.8 hours",
          amount: 325,
          status: "pending",
          vehicleCount: 1,
        },
        {
          id: "3",
          quoteId: "QT-2025-001230",
          route: "Fort Worth, TX → Oklahoma City, OK",
          requestDate: "2025-01-12",
          responseTime: "3.2 hours",
          amount: 650,
          status: "rejected",
          vehicleCount: 2,
        },
      ])

      setActiveLoads([
        {
          id: "1",
          orderId: "ORD-2025-001236",
          route: "Dallas, TX → Houston, TX",
          vehicle: "2024 Honda Civic",
          status: "in_transit",
          pickupDate: "2025-01-16",
          deliveryDate: "2025-01-18",
          eta: "2025-01-18 14:00",
          customer: "Smith Auto Dealership",
        },
        {
          id: "2",
          orderId: "ORD-2025-001240",
          route: "Austin, TX → Dallas, TX",
          vehicle: "2023 Ford F-150",
          status: "pickup_scheduled",
          pickupDate: "2025-01-17",
          deliveryDate: "2025-01-19",
          customer: "Metro Motors",
        },
      ])

      setPerformance([
        { month: "Jan", shipments: 45, onTime: 97, revenue: 12500, avgResponseTime: 2.1 },
        { month: "Feb", shipments: 52, onTime: 95, revenue: 14200, avgResponseTime: 2.3 },
        { month: "Mar", shipments: 48, onTime: 98, revenue: 13100, avgResponseTime: 1.9 },
        { month: "Apr", shipments: 55, onTime: 96, revenue: 15300, avgResponseTime: 2.0 },
        { month: "May", shipments: 61, onTime: 94, revenue: 16800, avgResponseTime: 2.4 },
        { month: "Jun", shipments: 58, onTime: 97, revenue: 15900, avgResponseTime: 1.8 },
      ])

      // Mock performance data
      setPerformance([
        { month: "Jan", shipments: 45, onTime: 97, revenue: 12500, avgResponseTime: 2.1 },
        { month: "Feb", shipments: 52, onTime: 95, revenue: 14200, avgResponseTime: 2.3 },
        { month: "Mar", shipments: 48, onTime: 98, revenue: 13100, avgResponseTime: 1.9 },
        { month: "Apr", shipments: 55, onTime: 96, revenue: 15300, avgResponseTime: 2.0 },
        { month: "May", shipments: 61, onTime: 94, revenue: 16800, avgResponseTime: 2.4 },
        { month: "Jun", shipments: 58, onTime: 97, revenue: 15900, avgResponseTime: 1.8 },
      ])

      // Mock quote history
      setQuoteHistory([
        {
          id: "1",
          quoteId: "QT-2025-001234",
          route: "Dallas, TX → Houston, TX",
          requestDate: "2025-01-15",
          responseTime: "2.5 hours",
          amount: 485,
          status: "accepted",
          orderId: "ORD-2025-001236",
          vehicleCount: 1,
        },
        {
          id: "2",
          quoteId: "QT-2025-001235",
          route: "Austin, TX → San Antonio, TX",
          requestDate: "2025-01-14",
          responseTime: "1.8 hours",
          amount: 325,
          status: "pending",
          vehicleCount: 1,
        },
      ])

      // Mock active loads
      setActiveLoads([
        {
          id: "1",
          orderId: "ORD-2025-001236",
          route: "Dallas, TX → Houston, TX",
          vehicle: "2024 Honda Civic",
          status: "in_transit",
          pickupDate: "2025-01-16",
          deliveryDate: "2025-01-18",
          eta: "2025-01-18 14:00",
          customer: "Smith Auto Dealership",
        },
      ])
    }

    if (carrierId) {
      loadCarrierData()
    }
  }, [carrierId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "suspended":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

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
      <AdminLayout currentPage="carriers">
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
      </AdminLayout>
    )
  }

  return (
    <AdminLayout currentPage="carriers">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{carrier.name}</h1>
                <Badge className={`${getStatusColor(carrier.status)} text-sm px-3 py-1`}>
                  {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                </Badge>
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
              <Button onClick={handleRequestQuote} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Request Quote
              </Button>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllOrders}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Shipments</p>
                  <p className="text-2xl font-bold">{carrier.totalShipments.toLocaleString()}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all orders <ExternalLink className="h-3 w-3 ml-1" />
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
                  <p className="text-2xl font-bold text-orange-600">2.1hrs</p>
                  <p className="text-xs text-gray-500 mt-1">Target: 4hrs</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Building className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="business" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Business
            </TabsTrigger>
            <TabsTrigger value="financial" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Financial
            </TabsTrigger>
            <TabsTrigger value="operations" className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Operations
            </TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Documents
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Contact & Address */}
              <div className="lg:col-span-2 space-y-6">
                <ContactManagement 
                  carrierId={carrierId}
                  onMessageContact={handleMessageContact}
                />
                
                {carrier.addressDetails && (
                  <CarrierAddressManager
                    carrierId={carrierId}
                    address={carrier.addressDetails}
                    onAddressUpdate={async (address) => {
                      try {
                        const { CarrierAPI } = await import('@/lib/api/carriers')
                        const response = await CarrierAPI.patchCarrier(carrierId, { address } as any)
                        if (response.success) {
                          setCarrier({ ...carrier, addressDetails: address })
                          return true
                        }
                        return false
                      } catch (error) {
                        console.error('Error updating address:', error)
                        return false
                      }
                    }}
                  />
                )}
              </div>

              {/* Right Column - Status */}
              <div className="space-y-6">
                <CarrierStatusManager
                  carrierId={carrierId}
                  currentStatus={carrier.status}
                  preferred={carrier.preferred || false}
                  verified={carrier.verified || false}
                  rating={carrier.rating}
                  joinedDate={carrier.joinedDate}
                  lastActive={carrier.lastActive}
                  notes={carrier.notes}
                  onStatusUpdate={async (updates) => {
                    try {
                      const { CarrierAPI } = await import('@/lib/api/carriers')
                      const response = await CarrierAPI.patchCarrier(carrierId, updates as any)
                      if (response.success) {
                        setCarrier({ ...carrier, ...updates })
                        return true
                      }
                      return false
                    } catch (error) {
                      console.error('Error updating status:', error)
                      return false
                    }
                  }}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="business" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CarrierBusinessInfo
                carrierId={carrierId}
                businessInfo={{
                  businessType: carrier.businessType,
                  yearEstablished: carrier.yearEstablished,
                  website: carrier.website,
                  capacity: carrier.capacity || 0,
                  ratePerMile: carrier.ratePerMile,
                  totalLoads: carrier.totalShipments || 0,
                  activeLoads: carrier.activeLoads || 0,
                  availableCapacity: carrier.availableCapacity || 0
                }}
                onBusinessInfoUpdate={handleBusinessInfoUpdate}
              />
              
              <CarrierInsuranceInfo
                carrierId={carrierId}
                insurance={{
                  company: carrier.insuranceDetails?.company,
                  liabilityCoverage: carrier.insuranceDetails?.liabilityCoverage,
                  cargoCoverage: carrier.insuranceDetails?.cargoCoverage,
                  autoCoverage: carrier.insuranceDetails?.autoCoverage,
                  expiry: carrier.insuranceExpiry || new Date().toISOString().split('T')[0]
                }}
                onInsuranceUpdate={handleInsuranceUpdate}
              />
            </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-6">
            <CarrierFinancialInfo
              carrierId={carrierId}
              financial={{
                paymentTerms: carrier.financialInfo?.paymentTerms || "Net 30",
                creditScore: carrier.financialInfo?.creditScore,
                ratePerMile: carrier.ratePerMile,
                totalRevenue: carrier.financialInfo?.totalRevenue,
                averageInvoiceAmount: carrier.financialInfo?.averageInvoiceAmount,
                paymentHistory: carrier.financialInfo?.paymentHistory
              }}
              onFinancialUpdate={handleFinancialUpdate}
            />
          </TabsContent>

          <TabsContent value="operations" className="space-y-4">
            {/* Quote History */}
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
                          <h4 className="font-medium text-blue-600 cursor-pointer hover:text-blue-800">
                            {quote.quoteId}
                          </h4>
                          <Badge className={getQuoteStatusColor(quote.status)}>
                            {quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
                          </Badge>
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
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Active Loads */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Active Loads</CardTitle>
                    <CardDescription>Current shipments assigned to this carrier</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{activeLoads.length} Active</Badge>
                    <Badge variant="outline">{carrier.availableCapacity} Available</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activeLoads.map((load) => (
                    <div key={load.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <h4 className="font-medium text-blue-600 cursor-pointer hover:text-blue-800">
                            {load.orderId}
                          </h4>
                          <Badge className={getLoadStatusColor(load.status)}>
                            {load.status.replace("_", " ").charAt(0).toUpperCase() +
                              load.status.replace("_", " ").slice(1)}
                          </Badge>
                        </div>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          Track
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Customer</p>
                          <p className="font-medium">{load.customer}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Route</p>
                          <p className="font-medium">{load.route}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Vehicle</p>
                          <p className="font-medium">{load.vehicle}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">{load.status === "in_transit" ? "ETA" : "Pickup Date"}</p>
                          <p className="font-medium">{load.status === "in_transit" ? load.eta : load.pickupDate}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Performance</CardTitle>
                <CardDescription>Shipments and on-time delivery rate</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {performance.map((month) => (
                    <div key={month.month} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{month.month}</span>
                        <span>
                          {month.shipments} shipments • {month.onTime}% on-time • {month.avgResponseTime}h avg response
                        </span>
                      </div>
                      <Progress value={month.onTime} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    Performance Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">On-time Delivery:</span>
                      <span className="font-semibold text-green-600">{carrier.onTimeRate}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average Rating:</span>
                      <span className="font-semibold">{carrier?.rating || "N/A"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Loads:</span>
                      <span className="font-semibold">{carrier.totalShipments || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Damage Rate:</span>
                      <span className="font-semibold text-green-600">{carrier.damageRate}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart className="h-5 w-5 text-blue-600" />
                    Capacity Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Fleet Size:</span>
                      <span className="font-semibold">{carrier.capacity || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Active Loads:</span>
                      <span className="font-semibold">{carrier.activeLoads || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Available Capacity:</span>
                      <span className="font-semibold">{carrier.availableCapacity || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Utilization:</span>
                      <span className="font-semibold">
                        {carrier.capacity ? Math.round(((carrier.activeLoads || 0) / carrier.capacity) * 100) : 0}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Documents & Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Insurance Certificate</p>
                        <p className="text-sm text-gray-600">Expires: {carrier.insuranceExpiry}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">DOT Registration</p>
                        <p className="text-sm text-gray-600">DOT: {carrier.dotNumber}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">MC Authority</p>
                        <p className="text-sm text-gray-600">MC: {carrier.mcNumber}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Message Modal */}
        {messageModalOpen && selectedContact && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Send Message to {selectedContact.name}</h3>
                <Button variant="ghost" size="sm" onClick={() => setMessageModalOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <MessageForm 
                contact={selectedContact}
                onSend={sendMessage}
                onCancel={() => setMessageModalOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Add Contact Modal */}
        {addContactModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Add New Contact</h3>
                <Button variant="ghost" size="sm" onClick={cancelAddContact}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <AddContactForm 
                contact={contactForm}
                onSave={saveNewContact}
                onCancel={cancelAddContact}
                onChange={setContactForm}
              />
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

// Message Form Component
interface MessageFormProps {
  contact: any
  onSend: (data: { subject: string; content: string; type: 'email' | 'sms' }) => void
  onCancel: () => void
}

function MessageForm({ contact, onSend, onCancel }: MessageFormProps) {
  const [messageType, setMessageType] = useState<'email' | 'sms'>('email')
  const [subject, setSubject] = useState('')
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    setSending(true)
    try {
      await onSend({ subject, content, type: messageType })
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="messageType">Message Type</Label>
        <Select value={messageType} onValueChange={(value: 'email' | 'sms') => setMessageType(value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="sms">SMS</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {messageType === 'email' && (
        <div>
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter message subject"
            required
          />
        </div>
      )}

      <div>
        <Label htmlFor="content">Message</Label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={messageType === 'sms' ? 'Enter SMS message (160 characters max)' : 'Enter your message'}
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={messageType === 'sms' ? 3 : 5}
          maxLength={messageType === 'sms' ? 160 : undefined}
          required
        />
        {messageType === 'sms' && (
          <p className="text-sm text-gray-500 mt-1">{content.length}/160 characters</p>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={sending || !content.trim()} className="flex-1">
          {sending ? 'Sending...' : 'Send Message'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

// Add Contact Form Component
interface AddContactFormProps {
  contact: Contact
  onSave: () => void
  onCancel: () => void
  onChange: (contact: Contact) => void
}

function AddContactForm({ contact, onSave, onCancel, onChange }: AddContactFormProps) {
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!contact.name?.trim() || !contact.email?.trim()) return

    setSaving(true)
    try {
      await onSave()
    } finally {
      setSaving(false)
    }
  }

  const updateContact = (field: keyof Contact, value: string) => {
    onChange({ ...contact, [field]: value })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="contactName">Name *</Label>
        <Input
          id="contactName"
          value={contact.name || ''}
          onChange={(e) => updateContact('name', e.target.value)}
          placeholder="Enter contact name"
          required
        />
      </div>

      <div>
        <Label htmlFor="contactRole">Role</Label>
        <Select 
          value={contact.role || ''} 
          onValueChange={(value) => updateContact('role', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Primary Contact">Primary Contact</SelectItem>
            <SelectItem value="Dispatch">Dispatch</SelectItem>
            <SelectItem value="Accounting">Accounting</SelectItem>
            <SelectItem value="Operations">Operations</SelectItem>
            <SelectItem value="Sales">Sales</SelectItem>
            <SelectItem value="Driver">Driver</SelectItem>
            <SelectItem value="Manager">Manager</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="contactPhone">Phone</Label>
        <Input
          id="contactPhone"
          value={contact.phone || ''}
          onChange={(e) => updateContact('phone', e.target.value)}
          placeholder="(555) 123-4567"
          type="tel"
        />
      </div>

      <div>
        <Label htmlFor="contactEmail">Email *</Label>
        <Input
          id="contactEmail"
          value={contact.email || ''}
          onChange={(e) => updateContact('email', e.target.value)}
          placeholder="contact@company.com"
          type="email"
          required
        />
      </div>

      <div>
        <Label htmlFor="contactNotes">Notes</Label>
        <textarea
          id="contactNotes"
          value={(contact as any).notes || ''}
          onChange={(e) => updateContact('notes' as keyof Contact, e.target.value)}
          placeholder="Additional notes about this contact"
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={3}
        />
      </div>

      <div className="flex gap-3 pt-4">
        <Button 
          type="submit" 
          disabled={saving || !contact.name?.trim() || !contact.email?.trim()} 
          className="flex-1"
        >
          {saving ? 'Adding...' : 'Add Contact'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}