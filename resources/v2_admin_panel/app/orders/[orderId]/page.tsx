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
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import RouteMap from "@/components/ui/route-map"
import DispatchInterfaceModal from "@/components/modals/dispatch-interface-modal"
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Phone,
  Truck,
  Download,
  MessageCircle,
  CheckCircle,
  Clock,
  Package,
  FileText,
  Upload,
  Map,
  Edit,
  Star,
  User,
  Send,
  Plus,
  Building,
  Mail,
  X,
  Share2,
} from "lucide-react"

interface Order {
  id: string
  customer: {
    name: string
    type: string
    contact: string
    phone: string
    email: string
    billingContacts?: Array<{
      name: string
      email: string
      role: string
    }>
  }
  vehicle: {
    year: string
    make: string
    model: string
    vin: string
    condition?: string
    transportType?: string
  }
  route: {
    from: string
    to: string
    distance: string
    pickup?: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery?: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  status: "order_received" | "dispatched" | "awaiting_pickup" | "in_transit" | "delivered" | "cancelled"
  statusLabel: string
  priority: "high" | "medium" | "low"
  customerPrice: number
  carrierCost?: number
  margin?: number
  marginPercent?: number
  requestDate: string
  pickupDate: string | null
  deliveryDate: string | null
  actualPickupDate?: string | null
  actualPickupTime?: string | null
  actualDeliveryDate?: string | null
  actualDeliveryTime?: string | null
  assignedVA: string
  createdDate: string
  carrier?: {
    id: string
    name: string
    rating: number
    onTimeRate: number
    dotNumber: string
    contactPhone: string
    contactEmail: string
    contactPerson: string
  }
  invoice?: {
    id: string
    number: string
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue"
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue"
    amountDue: number
    amountPaid?: number
    dueDate: string
    sentDate?: string
    paidDate?: string
    paymentMethod?: string
    paymentNotes?: string
  }
  timeline?: Array<{
    step: string
    completed: boolean
    date: string | null
    time: string | null
    current?: boolean
    notes?: string
  }>
  internalNotes?: Array<{
    id: string
    author: string
    content: string
    timestamp: string
    type:
      | "note"
      | "status_change"
      | "communication"
      | "dispatch"
      | "customer_call"
      | "carrier_contact"
      | "order_creation"
      | "pickup_confirmed"
      | "delivery_confirmed"
  }>
  dispatchInfo?: {
    dispatchedDate?: string
    dispatchedTime?: string
    instructions?: string
    carrierAcknowledged?: boolean
  }
  transitInfo?: {
    pickedUpDate?: string
    pickedUpTime?: string
    currentLocation?: string
    eta?: string
  }
  deliveryInfo?: {
    deliveredDate?: string
    deliveredTime?: string
    signatureReceived?: boolean
    photos?: string[]
  }
}

// Update sampleOrderData to include enhanced carrier and notes information
const sampleOrderData: Record<string, Order> = {
  "CF-2025-001235": {
    id: "CF-2025-001235",
    customer: {
      name: "Downtown Auto Sales",
      type: "Dealership",
      contact: "Pierre Dubois",
      phone: "(514) 555-1500",
      email: "pierre@downtownauto.com",
      billingContacts: [
        { name: "Pierre Dubois", email: "pierre@downtownauto.com", role: "Primary" },
        { name: "John Smith", email: "john@downtownauto.com", role: "Billing" },
        { name: "Sarah Wilson", email: "sarah@downtownauto.com", role: "Manager" },
      ],
    },
    vehicle: {
      year: "2024",
      make: "Honda",
      model: "Civic",
      vin: "2HGCV1F36PA123457",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      distance: "3,500 km",
      pickup: {
        address: "1500 Rue Saint-Catherine, Montreal, QC H3G 1M8",
        date: "March 26, 2025",
        contact: "Pierre Dubois",
        phone: "(514) 555-1500",
      },
      delivery: {
        address: "789 17th Avenue SW, Calgary, AB T2S 0B5",
        date: "March 30, 2025",
        contact: "Sarah Calgary",
        phone: "(403) 555-0789",
      },
    },
    status: "order_received",
    statusLabel: "Order Received",
    priority: "medium",
    customerPrice: 1950,
    requestDate: "2025-03-15",
    pickupDate: "2025-03-26",
    deliveryDate: "2025-03-29",
    assignedVA: "Maria Rodriguez",
    createdDate: "2025-03-15",
    timeline: [
      { step: "Order Received", completed: true, date: "March 15, 2025", time: "2:15 PM", current: true },
      { step: "Awaiting Pickup", completed: false, date: null, time: null },
      { step: "In Transit", completed: false, date: null, time: null },
      { step: "Delivered", completed: false, date: null, time: null },
    ],
    internalNotes: [
      {
        id: "1",
        author: "Maria Rodriguez",
        content: "Customer confirmed vehicle availability for pickup on March 26th.",
        timestamp: "March 15, 2025 at 3:30 PM",
        type: "note",
      },
      {
        id: "2",
        author: "System",
        content: "Order created from accepted quote QT-2025-001234",
        timestamp: "March 15, 2025 at 2:15 PM",
        type: "order_creation",
      },
    ],
  },
  "CF-2025-001236": {
    id: "CF-2025-001236",
    customer: {
      name: "Premium Auto Dealership",
      type: "Dealership",
      contact: "John Smith",
      phone: "(416) 555-0123",
      email: "john@premiumauto.com",
      billingContacts: [
        { name: "John Smith", email: "john@premiumauto.com", role: "Primary" },
        { name: "Lisa Manager", email: "lisa@premiumauto.com", role: "Manager" },
        { name: "Bob Billing", email: "billing@premiumauto.com", role: "Billing" },
      ],
    },
    vehicle: {
      year: "2023",
      make: "Ford",
      model: "F-150",
      vin: "3HGCV1F36PA123458",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      distance: "4,400 km",
      pickup: {
        address: "1234 Spring Garden Road, Halifax, NS B3J 1A6",
        date: "March 24, 2025",
        contact: "Mike Atlantic",
        phone: "(902) 555-1234",
      },
      delivery: {
        address: "567 Bay Street, Toronto, ON M5G 2C2",
        date: "March 28, 2025",
        contact: "Lisa Central",
        phone: "(416) 555-0567",
      },
    },
    status: "awaiting_pickup",
    statusLabel: "Awaiting Pickup",
    priority: "high",
    customerPrice: 1850,
    carrierCost: 1425,
    margin: 425,
    marginPercent: 23,
    requestDate: "2025-03-16",
    pickupDate: "2025-03-24",
    deliveryDate: "2025-03-28",
    assignedVA: "Maria Rodriguez",
    createdDate: "2025-03-16",
    carrier: {
      id: "carrier-247",
      name: "Elite Vehicle Logistics",
      rating: 4.9,
      onTimeRate: 96,
      dotNumber: "DOT-123456",
      contactPhone: "(647) 555-0505",
      contactEmail: "dispatch@elitevehicle.com",
      contactPerson: "Sarah Wilson",
    },
    timeline: [
      { step: "Order Received", completed: true, date: "March 16, 2025", time: "3:45 PM" },
      { step: "Dispatched", completed: true, date: "March 16, 2025", time: "9:30 AM" },
      { step: "Awaiting Pickup", completed: true, date: "Est. March 24, 2025", time: null, current: true },
      { step: "In Transit", completed: false, date: null, time: null },
      { step: "Delivered", completed: false, date: null, time: null },
    ],
    invoice: {
      id: "INV-2025-001236",
      number: "INV-2025-001236",
      paymentStatus: "unpaid",
      invoiceStatus: "sent",
      amountDue: 1850,
      dueDate: "2025-04-15",
      sentDate: "2025-03-20",
    },
    dispatchInfo: {
      dispatchedDate: "March 20, 2025",
      dispatchedTime: "2:30 PM",
      instructions: "Customer requested expedited pickup. Vehicle ready at front lot.",
      carrierAcknowledged: true,
    },
    internalNotes: [
      {
        id: "1",
        author: "Maria Rodriguez",
        content: "Customer requested expedited pickup. Carrier confirmed availability.",
        timestamp: "March 20, 2025 at 2:30 PM",
        type: "note",
      },
      {
        id: "2",
        author: "System",
        content: "Order dispatched to Elite Vehicle Logistics. Invoice sent to customer.",
        timestamp: "March 20, 2025 at 11:30 AM",
        type: "dispatch",
      },
      {
        id: "3",
        author: "System",
        content: "Status changed from Order Received to Awaiting Pickup",
        timestamp: "March 20, 2025 at 11:30 AM",
        type: "status_change",
      },
      {
        id: "4",
        author: "Maria Rodriguez",
        content: "Customer called to confirm pickup location details.",
        timestamp: "March 20, 2025 at 10:15 AM",
        type: "customer_call",
      },
      {
        id: "5",
        author: "System",
        content: "Order created from accepted quote QT-2025-001234",
        timestamp: "March 19, 2025 at 4:45 PM",
        type: "order_creation",
      },
    ],
  },
  "CF-2025-001238": {
    id: "CF-2025-001238",
    customer: {
      name: "Metro Motors",
      type: "Dealership",
      contact: "Alex Capital",
      phone: "(613) 555-0100",
      email: "alex@metromotors.com",
    },
    vehicle: {
      year: "2024",
      make: "Tesla",
      model: "Model 3",
      vin: "5HGCV1F36PA123460",
      condition: "Running",
      transportType: "Enclosed Transport",
    },
    route: {
      from: "Ottawa, ON",
      to: "Saskatoon, SK",
      distance: "3,200 km",
      pickup: {
        address: "100 Wellington Street, Ottawa, ON K1A 0A6",
        date: "March 22, 2025",
        contact: "Alex Capital",
        phone: "(613) 555-0100",
      },
      delivery: {
        address: "654 Broadway Avenue, Saskatoon, SK S7N 1B1",
        date: "March 26, 2025",
        contact: "Jordan Prairie",
        phone: "(306) 555-0654",
      },
    },
    status: "in_transit",
    statusLabel: "In Transit",
    priority: "medium",
    customerPrice: 1650,
    carrierCost: 1350,
    margin: 300,
    marginPercent: 18,
    requestDate: "2025-03-12",
    pickupDate: "2025-03-26",
    deliveryDate: "2025-03-26",
    actualPickupDate: "2025-03-22",
    actualPickupTime: "10:15 AM",
    assignedVA: "David Kim",
    createdDate: "2025-03-12",
    carrier: {
      id: "carrier-249",
      name: "Express Logistics",
      rating: 4.7,
      onTimeRate: 94,
      dotNumber: "DOT-789012",
      contactPhone: "(416) 555-0202",
      contactEmail: "dispatch@expresslogistics.com",
      contactPerson: "Jennifer Lee",
    },
    timeline: [
      { step: "Order Received", completed: true, date: "March 12, 2025", time: "1:15 PM" },
      { step: "Dispatched", completed: true, date: "March 18, 2025", time: "9:45 AM" },
      { step: "Picked Up", completed: true, date: "March 22, 2025", time: "10:15 AM" },
      { step: "In Transit", completed: true, date: "Est. delivery March 26, 2025", time: null, current: true },
      { step: "Delivered", completed: false, date: null, time: null },
    ],
    invoice: {
      id: "INV-2025-001238",
      number: "INV-2025-001238",
      paymentStatus: "unpaid",
      invoiceStatus: "sent",
      amountDue: 1650,
      dueDate: "2025-04-12",
      sentDate: "2025-03-18",
    },
    transitInfo: {
      pickedUpDate: "March 22, 2025",
      pickedUpTime: "10:15 AM",
      currentLocation: "Winnipeg, MB",
      eta: "March 26, 2025",
    },
    internalNotes: [
      {
        id: "1",
        author: "David Kim",
        content: "Vehicle picked up successfully. Driver confirmed secure loading.",
        timestamp: "March 22, 2025 at 10:30 AM",
        type: "pickup_confirmed",
      },
      {
        id: "2",
        author: "System",
        content: "Status changed from Awaiting Pickup to In Transit",
        timestamp: "March 22, 2025 at 10:15 AM",
        type: "status_change",
      },
    ],
  },
  "CF-2025-001239": {
    id: "CF-2025-001239",
    customer: {
      name: "Premium Auto Group",
      type: "Dealership",
      contact: "Rachel Pacific",
      phone: "(250) 555-0777",
      email: "rachel@premiumautogroup.com",
    },
    vehicle: {
      year: "2023",
      make: "Mercedes",
      model: "C-Class",
      vin: "6HGCV1F36PA123461",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Victoria, BC",
      to: "Montreal, QC",
      distance: "4,600 km",
      pickup: {
        address: "777 Government Street, Victoria, BC V8W 1W5",
        date: "March 20, 2025",
        contact: "Rachel Pacific",
        phone: "(250) 555-0777",
      },
      delivery: {
        address: "888 Sherbrooke Street, Montreal, QC H3A 0G1",
        date: "March 24, 2025",
        contact: "Marc Quebec",
        phone: "(514) 555-0888",
      },
    },
    status: "delivered",
    statusLabel: "Delivered",
    priority: "low",
    customerPrice: 2100,
    carrierCost: 1575,
    margin: 525,
    marginPercent: 25,
    requestDate: "2025-03-10",
    pickupDate: "2025-03-20",
    deliveryDate: "2025-03-24",
    actualPickupDate: "2025-03-20",
    actualPickupTime: "8:30 AM",
    actualDeliveryDate: "2025-03-24",
    actualDeliveryTime: "3:45 PM",
    assignedVA: "Sarah Johnson",
    createdDate: "2025-03-10",
    carrier: {
      id: "carrier-250",
      name: "Coast to Coast Transport",
      rating: 4.8,
      onTimeRate: 97,
      dotNumber: "DOT-345678",
      contactPhone: "(604) 555-0303",
      contactEmail: "dispatch@coasttocoast.com",
      contactPerson: "Robert Chen",
    },
    timeline: [
      { step: "Order Received", completed: true, date: "March 10, 2025", time: "4:20 PM" },
      { step: "Dispatched", completed: true, date: "March 15, 2025", time: "2:10 PM" },
      { step: "Picked Up", completed: true, date: "March 20, 2025", time: "8:30 AM" },
      { step: "Delivered", completed: true, date: "March 24, 2025", time: "3:45 PM" },
      { step: "Completed", completed: true, date: "March 24, 2025", time: "4:00 PM", current: true },
    ],
    invoice: {
      id: "INV-2025-001239",
      number: "INV-2025-001239",
      paymentStatus: "paid",
      invoiceStatus: "completed",
      amountDue: 2100,
      amountPaid: 2100,
      dueDate: "2025-04-20",
      sentDate: "2025-03-15",
      paidDate: "2025-03-25",
      paymentMethod: "Bank Transfer",
      paymentNotes: "Payment received via wire transfer. Reference #12345",
    },
    deliveryInfo: {
      deliveredDate: "March 24, 2025",
      deliveredTime: "3:45 PM",
      signatureReceived: true,
      photos: ["delivery_photo_1.jpg", "delivery_photo_2.jpg"],
    },
    internalNotes: [
      {
        id: "1",
        author: "Sarah Johnson",
        content: "Delivery completed successfully. Customer very satisfied with service.",
        timestamp: "March 24, 2025 at 4:00 PM",
        type: "delivery_confirmed",
      },
      {
        id: "2",
        author: "System",
        content: "Status changed from In Transit to Delivered",
        timestamp: "March 24, 2025 at 3:45 PM",
        type: "status_change",
      },
    ],
  },
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "awaiting_pickup":
      return "bg-orange-100 text-orange-800"
    case "dispatched":
      return "bg-blue-100 text-blue-800"
    case "order_received":
      return "bg-blue-100 text-blue-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getInvoiceStatusColor = (status: string) => {
  switch (status) {
    case "unsent":
      return "bg-gray-100 text-gray-800"
    case "sent":
      return "bg-blue-100 text-blue-800"
    case "completed":
      return "bg-green-100 text-green-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getPaymentStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

// Helper functions for dynamic date labeling
const getPickupLabel = (orderStatus: string, isPickedUp: boolean) => {
  return isPickedUp ? "Pickup Date" : "Est. Pickup Date"
}

const getDeliveryLabel = (orderStatus: string, isDelivered: boolean) => {
  return isDelivered ? "Delivery Date" : "Est. Delivery Date"
}

const getNoteTypeLabel = (type: string) => {
  switch (type) {
    case "note":
      return "note"
    case "dispatch":
      return "dispatch"
    case "status_change":
      return "status change"
    case "customer_call":
      return "customer call"
    case "carrier_contact":
      return "carrier contact"
    case "order_creation":
      return "order creation"
    case "pickup_confirmed":
      return "pickup confirmed"
    case "delivery_confirmed":
      return "delivery confirmed"
    default:
      return type.replace("_", " ")
  }
}

export default function AdminOrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(false) // Hidden by default
  const [newNote, setNewNote] = useState("")

  // Inline editing states
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Record<string, any>>({})

  // Dispatch modal state
  const [showDispatchModal, setShowDispatchModal] = useState(false)

  // New state for pickup and delivery modals
  const [showPickupModal, setShowPickupModal] = useState(false)
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)
  const [showPickupSuccess, setShowPickupSuccess] = useState(false)
  const [showDeliverySuccess, setShowDeliverySuccess] = useState(false)
  const [pickupDate, setPickupDate] = useState("")
  const [pickupTime, setPickupTime] = useState("")
  const [pickupNotes, setPickupNotes] = useState("")
  const [deliveryDate, setDeliveryDate] = useState("")
  const [deliveryTime, setDeliveryTime] = useState("")
  const [deliveryNotes, setDeliveryNotes] = useState("")

  // Communication modal states
  const [showSendUpdateModal, setShowSendUpdateModal] = useState(false)
  const [showEmailCustomerModal, setShowEmailCustomerModal] = useState(false)
  const [showContactCarrierModal, setShowContactCarrierModal] = useState(false)
  const [showShareOrderModal, setShowShareOrderModal] = useState(false)
  const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false)
  const [showSendInvoiceModal, setShowSendInvoiceModal] = useState(false)

  // Success states
  const [showUpdateSuccess, setShowUpdateSuccess] = useState(false)
  const [showEmailSuccess, setShowEmailSuccess] = useState(false)
  const [showCarrierContactSuccess, setShowCarrierContactSuccess] = useState(false)
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false)
  const [showInvoiceSuccess, setShowInvoiceSuccess] = useState(false)

  // Communication form states
  const [updateSubject, setUpdateSubject] = useState("")
  const [updateMessage, setUpdateMessage] = useState("")
  const [updateTemplate, setUpdateTemplate] = useState("status_update")
  const [emailSubject, setEmailSubject] = useState("")
  const [emailMessage, setEmailMessage] = useState("")
  const [carrierSubject, setCarrierSubject] = useState("")
  const [carrierMessage, setCarrierMessage] = useState("")
  const [carrierTemplate, setCarrierTemplate] = useState("pickup_update")
  const [shareEmails, setShareEmails] = useState([""])
  const [shareIncludeNotes, setShareIncludeNotes] = useState(false)
  const [shareMessage, setShareMessage] = useState("")

  // Payment form states
  const [paymentDate, setPaymentDate] = useState("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("credit_card")
  const [paymentNotes, setPaymentNotes] = useState("")

  // Invoice form states
  const [selectedInvoiceRecipients, setSelectedInvoiceRecipients] = useState<string[]>([])
  const [additionalEmails, setAdditionalEmails] = useState<string[]>([])
  const [includePdfAttachment, setIncludePdfAttachment] = useState(true)
  const [sendCopyToMe, setSendCopyToMe] = useState(true)

  useEffect(() => {
    const fetchOrder = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const orderData = sampleOrderData[orderId]
      setOrder(orderData || null)
      setIsLoading(false)
    }

    fetchOrder()
  }, [orderId])

  // Initialize pickup/delivery modal dates
  useEffect(() => {
    if (order) {
      const today = new Date()
      const currentDate = today.toISOString().split("T")[0]
      const currentTime = today.toTimeString().slice(0, 5)

      setPickupDate(order.pickupDate || currentDate)
      setPickupTime(currentTime)
      setDeliveryDate(order.deliveryDate || currentDate)
      setDeliveryTime(currentTime)

      // Initialize communication form states
      setUpdateSubject(`Order Update - ${order.id}`)
      setUpdateMessage(
        `Your order ${order.id} has been updated.\n\nCurrent Status: ${order.statusLabel}\nEstimated Pickup: ${order.pickupDate || "TBD"}\nCarrier: ${order.carrier?.name || "TBD"}\n\nWe'll keep you updated on any changes.`,
      )
      setEmailSubject(`Regarding Your Transport Order ${order.id}`)
      setEmailMessage(
        `Hi ${order.customer.contact},\n\nI wanted to reach out regarding your transport order ${order.id} for the ${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}.\n\n[Add your message here]\n\nBest regards,\n${order.assignedVA}\nCentral Fleet Transport`,
      )
      setCarrierSubject(`Order ${order.id} - ${order.carrier?.name || "Carrier"}`)
      setCarrierMessage(`Please confirm pickup schedule for ${order.id}`)
      setShareMessage("Sharing order details for your reference.")

      // Initialize payment form
      setPaymentDate(currentDate)
      setPaymentAmount(order.invoice?.amountDue?.toString() || "0")

      // Initialize invoice recipients
      if (order.customer.billingContacts) {
        setSelectedInvoiceRecipients([order.customer.billingContacts[0].email])
      } else {
        setSelectedInvoiceRecipients([order.customer.email])
      }
    }
  }, [order])

  const handleBack = () => {
    router.push("/orders")
  }

  // Inline editing functions
  const startEditing = (section: string, field?: string) => {
    setEditingSection(section)
    setEditingField(field || null)

    // Initialize edit values with current data
    if (order) {
      switch (section) {
        case "vehicle":
          setEditValues({
            year: order.vehicle.year || "",
            make: order.vehicle.make || "",
            model: order.vehicle.model || "",
            vin: order.vehicle.vin || "",
            condition: order.vehicle.condition || "",
            transportType: order.vehicle.transportType || "",
          })
          break
        case "customer":
          setEditValues({
            name: order.customer.name,
            contact: order.customer.contact,
            phone: order.customer.phone,
            email: order.customer.email,
          })
          break
        case "route":
          setEditValues({
            pickupAddress: order.route.pickup?.address || "",
            pickupDate: order.route.pickup?.date || "",
            pickupContact: order.route.pickup?.contact || "",
            pickupPhone: order.route.pickup?.phone || "",
            deliveryAddress: order.route.delivery?.address || "",
            deliveryDate: order.route.delivery?.date || "",
            deliveryContact: order.route.delivery?.contact || "",
            deliveryPhone: order.route.delivery?.phone || "",
          })
          break
        case "summary":
          setEditValues({
            customerPrice: order.customerPrice || 0,
            carrierCost: order.carrierCost || 0,
            pickupDate: order.pickupDate || "",
            deliveryDate: order.deliveryDate || "",
          })
          break
      }
    }
  }

  const saveEditing = () => {
    if (!order || !editingSection) return

    const updatedOrder = { ...order }

    switch (editingSection) {
      case "vehicle":
        updatedOrder.vehicle = {
          ...updatedOrder.vehicle,
          year: editValues.year,
          make: editValues.make,
          model: editValues.model,
          vin: editValues.vin,
          condition: editValues.condition,
          transportType: editValues.transportType,
        }
        break
      case "customer":
        updatedOrder.customer = {
          ...updatedOrder.customer,
          name: editValues.name,
          contact: editValues.contact,
          phone: editValues.phone,
          email: editValues.email,
        }
        break
      case "route":
        updatedOrder.route = {
          ...updatedOrder.route,
          pickup: {
            ...updatedOrder.route.pickup!,
            address: editValues.pickupAddress,
            date: editValues.pickupDate,
            contact: editValues.pickupContact,
            phone: editValues.pickupPhone,
          },
          delivery: {
            ...updatedOrder.route.delivery!,
            address: editValues.deliveryAddress,
            date: editValues.deliveryDate,
            contact: editValues.deliveryContact,
            phone: editValues.deliveryPhone,
          },
        }
        break
      case "summary":
        updatedOrder.customerPrice = editValues.customerPrice
        updatedOrder.carrierCost = editValues.carrierCost
        updatedOrder.pickupDate = editValues.pickupDate
        updatedOrder.deliveryDate = editValues.deliveryDate
        // Recalculate margin
        if (editValues.customerPrice && editValues.carrierCost) {
          updatedOrder.margin = editValues.customerPrice - editValues.carrierCost
          updatedOrder.marginPercent = Math.round(
            ((editValues.customerPrice - editValues.carrierCost) / editValues.customerPrice) * 100,
          )
        }
        break
    }

    setOrder(updatedOrder)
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

  const handleAddNote = () => {
    if (!newNote.trim() || !order) return

    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: newNote.trim(),
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "note" as const,
    }

    setOrder({
      ...order,
      internalNotes: [note, ...(order.internalNotes || [])],
    })

    setNewNote("")
  }

  const handleDispatch = (dispatchData: any) => {
    if (!order) return

    const updatedOrder: Order = {
      ...order,
      status: "awaiting_pickup",
      statusLabel: "Awaiting Pickup",
      carrier: dispatchData.carrier,
      carrierCost: dispatchData.carrierCost,
      margin: order.customerPrice - dispatchData.carrierCost,
      marginPercent: Math.round(((order.customerPrice - dispatchData.carrierCost) / order.customerPrice) * 100),
      pickupDate: dispatchData.pickupDate,
      deliveryDate: dispatchData.deliveryDate,
      dispatchInfo: {
        dispatchedDate: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        dispatchedTime: new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
        instructions: dispatchData.instructions,
        carrierAcknowledged: false,
      },
      timeline: [
        { step: "Order Received", completed: true, date: order.createdDate, time: "2:15 PM" },
        {
          step: "Dispatched",
          completed: true,
          date: new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          time: new Date().toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
        },
        {
          step: "Awaiting Pickup",
          completed: true,
          date: `Est. ${dispatchData.pickupDate}`,
          time: null,
          current: true,
        },
        { step: "In Transit", completed: false, date: null, time: null },
        { step: "Delivered", completed: false, date: null, time: null },
      ],
      internalNotes: [
        {
          id: Date.now().toString(),
          author: order.assignedVA,
          content: `Order dispatched to ${dispatchData.carrier.name}. ${dispatchData.instructions ? `Instructions: ${dispatchData.instructions}` : ""}`,
          timestamp: new Date().toLocaleString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          type: "dispatch",
        },
        ...(order.internalNotes || []),
      ],
    }

    setOrder(updatedOrder)
    setShowDispatchModal(false)
  }

  const handleConfirmPickup = () => {
    if (!order) return

    const updatedOrder: Order = {
      ...order,
      status: "in_transit",
      statusLabel: "In Transit",
      actualPickupDate: pickupDate,
      actualPickupTime: pickupTime,
      timeline:
        order.timeline?.map((step) => {
          if (step.step === "Awaiting Pickup") {
            return { ...step, current: false }
          }
          if (step.step === "In Transit") {
            return {
              ...step,
              completed: true,
              current: true,
              date: `Est. delivery ${order.deliveryDate}`,
              time: null,
            }
          }
          return step
        }) || [],
      transitInfo: {
        pickedUpDate: pickupDate,
        pickedUpTime: pickupTime,
        currentLocation: order.route.from,
        eta: order.deliveryDate || "TBD",
      },
      internalNotes: [
        {
          id: Date.now().toString(),
          author: order.assignedVA,
          content: `Vehicle picked up successfully on ${pickupDate} at ${pickupTime}. ${pickupNotes ? `Notes: ${pickupNotes}` : ""}`,
          timestamp: new Date().toLocaleString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          type: "pickup_confirmed",
        },
        ...(order.internalNotes || []),
      ],
    }

    setOrder(updatedOrder)
    setShowPickupModal(false)
    setShowPickupSuccess(true)
  }

  const handleConfirmDelivery = () => {
    if (!order) return

    const updatedOrder: Order = {
      ...order,
      status: "delivered",
      statusLabel: "Delivered",
      actualDeliveryDate: deliveryDate,
      actualDeliveryTime: deliveryTime,
      timeline:
        order.timeline?.map((step) => {
          if (step.step === "In Transit") {
            return { ...step, current: false }
          }
          if (step.step === "Delivered") {
            return {
              ...step,
              completed: true,
              current: true,
              date: deliveryDate,
              time: deliveryTime,
            }
          }
          return step
        }) || [],
      deliveryInfo: {
        deliveredDate: deliveryDate,
        deliveredTime: deliveryTime,
        signatureReceived: true,
        photos: [],
      },
      internalNotes: [
        {
          id: Date.now().toString(),
          author: order.assignedVA,
          content: `Vehicle delivered successfully on ${deliveryDate} at ${deliveryTime}. ${deliveryNotes ? `Notes: ${deliveryNotes}` : ""}`,
          timestamp: new Date().toLocaleString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          type: "delivery_confirmed",
        },
        ...(order.internalNotes || []),
      ],
    }

    setOrder(updatedOrder)
    setShowDeliveryModal(false)
    setShowDeliverySuccess(true)
  }

  const handleSendUpdate = () => {
    if (!order) return

    // Add communication note
    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: `Sent status update to customer: "${updateSubject}"`,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "communication" as const,
    }

    setOrder({
      ...order,
      internalNotes: [note, ...(order.internalNotes || [])],
    })

    setShowSendUpdateModal(false)
    setShowUpdateSuccess(true)
  }

  const handleEmailCustomer = () => {
    if (!order) return

    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: `Sent email to customer: "${emailSubject}"`,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "communication" as const,
    }

    setOrder({
      ...order,
      internalNotes: [note, ...(order.internalNotes || [])],
    })

    setShowEmailCustomerModal(false)
    setShowEmailSuccess(true)
  }

  const handleContactCarrier = () => {
    if (!order) return

    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: `Contacted carrier ${order.carrier?.name}: "${carrierSubject}"`,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "carrier_contact" as const,
    }

    setOrder({
      ...order,
      internalNotes: [note, ...(order.internalNotes || [])],
    })

    setShowContactCarrierModal(false)
    setShowCarrierContactSuccess(true)
  }

  const handleMarkAsPaid = () => {
    if (!order || !order.invoice) return

    const updatedOrder: Order = {
      ...order,
      invoice: {
        ...order.invoice,
        paymentStatus: "paid",
        invoiceStatus: "completed",
        amountPaid: Number.parseFloat(paymentAmount),
        paidDate: paymentDate,
        paymentMethod: paymentMethod,
        paymentNotes: paymentNotes,
      },
    }

    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: `Payment received: $${paymentAmount} via ${paymentMethod.replace("_", " ")}. ${paymentNotes ? `Notes: ${paymentNotes}` : ""}`,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "note" as const,
    }

    updatedOrder.internalNotes = [note, ...(order.internalNotes || [])]

    setOrder(updatedOrder)
    setShowMarkAsPaidModal(false)
    setShowPaymentSuccess(true)
  }

  const handleSendInvoice = () => {
    if (!order || !order.invoice) return

    const updatedOrder: Order = {
      ...order,
      invoice: {
        ...order.invoice,
        invoiceStatus: "sent",
        sentDate: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      },
    }

    const recipientList = [...selectedInvoiceRecipients, ...additionalEmails.filter((email) => email.trim())]
    const note = {
      id: Date.now().toString(),
      author: order.assignedVA,
      content: `Invoice sent to: ${recipientList.join(", ")}${includePdfAttachment ? " (with PDF attachment)" : ""}`,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      type: "communication" as const,
    }

    updatedOrder.internalNotes = [note, ...(order.internalNotes || [])]

    setOrder(updatedOrder)
    setShowSendInvoiceModal(false)
    setShowInvoiceSuccess(true)
  }

  const getUpdateTemplate = (template: string) => {
    const templates = {
      status_update: `Your order ${order?.id} has been updated.\n\nCurrent Status: ${order?.statusLabel}\nEstimated Pickup: ${order?.pickupDate || "TBD"}\nCarrier: ${order?.carrier?.name || "TBD"}\n\nWe'll keep you updated on any changes.`,
      pickup_scheduled: `Great news! Your vehicle pickup has been scheduled.\n\nOrder: ${order?.id}\nPickup Date: ${order?.pickupDate}\nCarrier: ${order?.carrier?.name}\n\nThe carrier will contact you 24 hours before pickup to confirm the exact time and location.`,
      in_transit: `Your vehicle is now in transit!\n\nOrder: ${order?.id}\nPicked up: ${order?.actualPickupDate} at ${order?.actualPickupTime}\nEstimated Delivery: ${order?.deliveryDate}\n\nWe'll notify you when your vehicle is out for delivery.`,
      delivered: `Your vehicle has been delivered successfully!\n\nOrder: ${order?.id}\nDelivered: ${order?.actualDeliveryDate} at ${order?.actualDeliveryTime}\n\nThank you for choosing Central Fleet Transport. We hope to serve you again soon!`,
    }
    return templates[template as keyof typeof templates] || templates.status_update
  }

  const getCarrierTemplate = (template: string) => {
    const templates = {
      pickup_update: `Please confirm pickup schedule for ${order?.id}\n\nVehicle: ${order?.vehicle.year} ${order?.vehicle.make} ${order?.vehicle.model}\nPickup Location: ${order?.route.pickup?.address}\nScheduled Date: ${order?.pickupDate}\n\nPlease confirm availability and exact pickup time.`,
      delivery_update: `Delivery update required for ${order?.id}\n\nCurrent ETA: ${order?.deliveryDate}\nDelivery Location: ${order?.route.delivery?.address}\n\nPlease provide updated delivery timeline.`,
      general_inquiry: `Regarding order ${order?.id}\n\n[Add your message here]`,
    }
    return templates[template as keyof typeof templates] || templates.pickup_update
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="orders">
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

  if (!order) {
    return (
      <DashboardLayout currentPage="orders">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Orders", href: "/orders" },
              { label: orderId, href: `/orders/${orderId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h1>
            <p className="text-gray-600 mb-6">The order you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Orders
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Orders", href: "/orders" },
            { label: order.id, href: `/orders/${order.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{order.id}</h1>
                <Badge className={`${getStatusColor(order.status)} text-sm px-3 py-1`}>{order.statusLabel}</Badge>
                <Badge
                  className={`${
                    order.priority === "high"
                      ? "bg-red-100 text-red-800"
                      : order.priority === "medium"
                        ? "bg-orange-100 text-orange-800"
                        : "bg-gray-100 text-gray-800"
                  } text-xs px-2 py-1`}
                >
                  {order.priority.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <div className="flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  <span
                    className="hover:text-blue-600 cursor-pointer"
                    onClick={() => router.push(`/customers/${order.customer.name}`)}
                  >
                    {order.customer.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span>VA: {order.assignedVA}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>Created: {order.createdDate}</span>
                </div>
              </div>

              <p className="text-lg text-gray-700">
                {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {order.route.from} → {order.route.to}
                </span>
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Order Timeline */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Order Timeline</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {order.timeline?.map((step, index, steps) => (
                        <div key={step.step} className="flex items-start">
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
                                className={`w-0.5 h-8 mt-2 ${
                                  steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"
                                }`}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p
                              className={`text-sm font-medium ${
                                step.completed ? (step.current ? "text-blue-600" : "text-gray-900") : "text-gray-400"
                              }`}
                            >
                              {step.step}
                            </p>
                            {step.date && (
                              <p className="text-xs text-gray-500 mt-1">
                                {step.date}
                                {step.time && ` at ${step.time}`}
                              </p>
                            )}
                            {step.notes && <p className="text-xs text-gray-600 mt-1">{step.notes}</p>}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons Based on Status */}
                    <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t">
                      {order.status === "order_received" && (
                        <Button
                          onClick={() => setShowDispatchModal(true)}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Truck className="h-4 w-4 mr-2" />
                          Dispatch Order
                        </Button>
                      )}
                      {order.status === "awaiting_pickup" && (
                        <Button
                          onClick={() => setShowPickupModal(true)}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Confirm Pickup
                        </Button>
                      )}
                      {order.status === "in_transit" && (
                        <Button
                          onClick={() => setShowDeliveryModal(true)}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Confirm Delivery
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle Information */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <Package className="h-5 w-5 mr-2" />
                        Vehicle Information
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
                            {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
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
                          <p className="text-sm text-gray-900 font-mono">{order.vehicle.vin}</p>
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
                              <SelectItem value="Running">Running</SelectItem>
                              <SelectItem value="Non-Running">Non-Running</SelectItem>
                              <SelectItem value="Inoperable">Inoperable</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <p className="text-sm text-gray-900">{order.vehicle.condition}</p>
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
                              <SelectItem value="Open Transport">Open Transport</SelectItem>
                              <SelectItem value="Enclosed Transport">Enclosed Transport</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <p className="text-sm text-gray-900">{order.vehicle.transportType}</p>
                        )}
                      </div>
                    </div>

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
                          {order.route.distance}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowMap(!showMap)}
                          className="bg-transparent"
                        >
                          <Map className="h-4 w-4 mr-2" />
                          {showMap ? "Hide Map" : "Show Map"}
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
                            address: order.route.pickup?.address || "",
                            city: order.route.from,
                          }}
                          delivery={{
                            address: order.route.delivery?.address || "",
                            city: order.route.to,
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
                          <p className="text-sm text-gray-600 mb-2">{order.route.pickup?.address}</p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <Calendar className="h-4 w-4 mr-2" />
                              {getPickupLabel(order.status, !!order.actualPickupDate)}: {order.route.pickup?.date}
                              {order.actualPickupDate && order.actualPickupDate !== order.route.pickup?.date && (
                                <span className="ml-2 text-green-600 font-medium">
                                  (Actual: {order.actualPickupDate} at {order.actualPickupTime})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {order.route.pickup?.contact} - {order.route.pickup?.phone}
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
                          <p className="text-sm text-gray-600 mb-2">{order.route.delivery?.address}</p>
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <Calendar className="h-4 w-4 mr-2" />
                              {getDeliveryLabel(order.status, !!order.actualDeliveryDate)}: {order.route.delivery?.date}
                              {order.actualDeliveryDate && order.actualDeliveryDate !== order.route.delivery?.date && (
                                <span className="ml-2 text-green-600 font-medium">
                                  (Actual: {order.actualDeliveryDate} at {order.actualDeliveryTime})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <Phone className="h-4 w-4 mr-2" />
                              Contact: {order.route.delivery?.contact} - {order.route.delivery?.phone}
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

                {/* Carrier Information */}
                {order.carrier && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center text-lg">
                        <Truck className="h-5 w-5 mr-2" />
                        Carrier Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Carrier</p>
                          <p className="text-lg font-semibold text-gray-900">{order.carrier.name}</p>
                          <p className="text-sm text-gray-600">{order.carrier.dotNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Performance</p>
                          <div className="flex items-center gap-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${
                                    i < Math.floor(order.carrier!.rating)
                                      ? "text-yellow-400 fill-current"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm text-gray-900">{order.carrier.rating}</span>
                          </div>
                          <p className="text-sm text-gray-600">{order.carrier.onTimeRate}% on-time rate</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Contact Person</p>
                          <p className="text-sm text-gray-900">{order.carrier.contactPerson}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-500">Phone</p>
                            <p className="text-sm text-gray-900">{order.carrier.contactPhone}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `tel:${order.carrier?.contactPhone}`)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-500">Email</p>
                            <p className="text-sm text-gray-900">{order.carrier.contactEmail}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `mailto:${order.carrier?.contactEmail}`)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Internal Notes */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Internal Notes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Add Note Form */}
                      <div className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex gap-3">
                          <Textarea
                            placeholder="Add a note about this order..."
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            rows={3}
                            className="flex-1"
                          />
                          <Button
                            onClick={handleAddNote}
                            disabled={!newNote.trim()}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Note
                          </Button>
                        </div>
                      </div>

                      {/* Notes List */}
                      <div className="space-y-3">
                        {order.internalNotes && order.internalNotes.length > 0 ? (
                          order.internalNotes.map((note) => (
                            <div key={note.id} className="border rounded-lg p-4 bg-white">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900">{note.author}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {getNoteTypeLabel(note.type)}
                                  </Badge>
                                </div>
                                <span className="text-xs text-gray-500">{note.timestamp}</span>
                              </div>
                              <p className="text-sm text-gray-700">{note.content}</p>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-gray-500">
                            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                            <p>No notes yet. Add the first note above.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Order Summary */}
                <Card className="group">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Order Summary</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing("summary")}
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
                        {editingSection === "summary" ? (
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
                          <p className="text-2xl font-bold text-gray-900">${order.customerPrice.toLocaleString()}</p>
                        )}
                      </div>

                      {order.carrierCost && (
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-500">Carrier Cost</p>
                            {editingSection === "summary" ? (
                              <Input
                                type="number"
                                value={editValues.carrierCost || ""}
                                onChange={(e) =>
                                  setEditValues({ ...editValues, carrierCost: Number.parseFloat(e.target.value) || 0 })
                                }
                                onKeyDown={handleKeyDown}
                                placeholder="Enter carrier cost"
                              />
                            ) : (
                              <p className="text-gray-900 font-semibold">${order.carrierCost.toLocaleString()}</p>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Margin</p>
                            <p className="text-green-600 font-semibold">
                              ${order.margin?.toLocaleString()} ({order.marginPercent}%)
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-500">
                            {getPickupLabel(order.status, !!order.actualPickupDate)}
                          </p>
                          {editingSection === "summary" ? (
                            <Input
                              type="date"
                              value={editValues.pickupDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                            />
                          ) : (
                            <p className="text-gray-900">
                              {order.actualPickupDate || order.pickupDate}
                              {order.actualPickupTime && ` at ${order.actualPickupTime}`}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-500">
                            {getDeliveryLabel(order.status, !!order.actualDeliveryDate)}
                          </p>
                          {editingSection === "summary" ? (
                            <Input
                              type="date"
                              value={editValues.deliveryDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                            />
                          ) : (
                            <p className="text-gray-900">
                              {order.actualDeliveryDate || order.deliveryDate}
                              {order.actualDeliveryTime && ` at ${order.actualDeliveryTime}`}
                            </p>
                          )}
                        </div>
                      </div>

                      {editingSection === "summary" && (
                        <div className="flex gap-2 mt-4 pt-4 border-t">
                          <Button onClick={saveEditing} size="sm" className="bg-blue-600 hover:bg-blue-700">
                            Save
                          </Button>
                          <Button onClick={cancelEditing} size="sm" variant="outline">
                            Cancel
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
                            onClick={() => router.push(`/customers/${order.customer.name}`)}
                          >
                            {order.customer.name}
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
                          <p className="text-sm text-gray-900">{order.customer.contact}</p>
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
                            <p className="text-sm text-gray-900">{order.customer.phone}</p>
                          )}
                        </div>
                        {editingSection !== "customer" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `tel:${order.customer.phone}`)}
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
                            <p className="text-sm text-gray-900">{order.customer.email}</p>
                          )}
                        </div>
                        {editingSection !== "customer" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (window.location.href = `mailto:${order.customer.email}`)}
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

                {/* Invoice Information */}
                {order.invoice && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Invoice Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Invoice Number:</span>
                          <span
                            className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer"
                            onClick={() => router.push(`/invoices/${order.invoice?.id}`)}
                          >
                            {order.invoice.number}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Status:</span>
                          <Badge className={`${getInvoiceStatusColor(order.invoice.invoiceStatus)} text-xs px-2 py-1`}>
                            {order.invoice.invoiceStatus === "unsent"
                              ? "Not Sent"
                              : order.invoice.invoiceStatus === "sent"
                                ? "Sent"
                                : order.invoice.invoiceStatus === "completed"
                                  ? "Completed"
                                  : "Overdue"}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Payment Status:</span>
                          <Badge className={`${getPaymentStatusColor(order.invoice.paymentStatus)} text-xs px-2 py-1`}>
                            {order.invoice.paymentStatus === "paid"
                              ? "Paid"
                              : order.invoice.paymentStatus === "unpaid"
                                ? "Unpaid"
                                : order.invoice.paymentStatus === "processing"
                                  ? "Processing"
                                  : "Overdue"}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Amount Due:</span>
                          <span className="text-sm font-semibold text-gray-900">
                            ${order.invoice.amountDue.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Due Date:</span>
                          <span className="text-sm text-gray-900">{order.invoice.dueDate}</span>
                        </div>
                        {order.invoice.sentDate && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-500">Sent Date:</span>
                            <span className="text-sm text-gray-900">{order.invoice.sentDate}</span>
                          </div>
                        )}
                        {order.invoice.paidDate && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-500">Paid Date:</span>
                            <span className="text-sm text-gray-900">{order.invoice.paidDate}</span>
                          </div>
                        )}

                        {/* Invoice Actions */}
                        <div className="flex gap-2 pt-3 border-t">
                          {order.invoice.invoiceStatus === "unsent" && (
                            <Button
                              size="sm"
                              onClick={() => setShowSendInvoiceModal(true)}
                              className="flex-1 bg-blue-600 hover:bg-blue-700"
                            >
                              <Send className="h-4 w-4 mr-2" />
                              Send Invoice
                            </Button>
                          )}
                          {order.invoice.paymentStatus === "unpaid" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setShowMarkAsPaidModal(true)}
                              className="flex-1 bg-transparent"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Mark as Paid
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.push(`/invoices/${order.invoice?.id}`)}
                            className="bg-transparent"
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            View
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => setShowSendUpdateModal(true)}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Send Update
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => setShowEmailCustomerModal(true)}
                      >
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Email Customer
                      </Button>
                      {order.carrier && (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={() => setShowContactCarrierModal(true)}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          Contact Carrier
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => setShowShareOrderModal(true)}
                      >
                        <Share2 className="h-4 w-4 mr-2" />
                        Share Order
                      </Button>
                      <Button variant="outline" className="w-full justify-start bg-transparent">
                        <Download className="h-4 w-4 mr-2" />
                        Export Order
                      </Button>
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
                    All emails, calls, and messages related to this order will appear here.
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => setShowEmailCustomerModal(true)}>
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
                    Upload contracts, photos, or other documents related to this order.
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Dispatch Modal */}
        <DispatchInterfaceModal
          isOpen={showDispatchModal}
          onClose={() => setShowDispatchModal(false)}
          onDispatch={handleDispatch}
          order={order}
        />

        {/* Success Modals */}
        {showPickupSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Pickup Confirmed</h3>
                <p className="text-gray-600 mb-4">
                  The vehicle pickup has been confirmed and the order status has been updated to "In Transit".
                </p>
                <Button onClick={() => setShowPickupSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {showDeliverySuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Delivery Confirmed</h3>
                <p className="text-gray-600 mb-4">
                  The vehicle delivery has been confirmed and the order has been marked as completed.
                </p>
                <Button onClick={() => setShowDeliverySuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Pickup Confirmation Modal */}
        {showPickupModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Confirm Vehicle Pickup</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="pickupDate">Pickup Date</Label>
                  <Input
                    id="pickupDate"
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="pickupTime">Pickup Time</Label>
                  <Input
                    id="pickupTime"
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="pickupNotes">Notes (Optional)</Label>
                  <Textarea
                    id="pickupNotes"
                    value={pickupNotes}
                    onChange={(e) => setPickupNotes(e.target.value)}
                    placeholder="Add any notes about the pickup..."
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowPickupModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleConfirmPickup} className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Confirm Pickup
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delivery Confirmation Modal */}
        {showDeliveryModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Confirm Vehicle Delivery</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="deliveryDate">Delivery Date</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="deliveryTime">Delivery Time</Label>
                  <Input
                    id="deliveryTime"
                    type="time"
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="deliveryNotes">Notes (Optional)</Label>
                  <Textarea
                    id="deliveryNotes"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Add any notes about the delivery..."
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowDeliveryModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleConfirmDelivery} className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Confirm Delivery
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Send Update Modal */}
        {showSendUpdateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Send Status Update</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="updateTemplate">Template</Label>
                  <Select
                    value={updateTemplate}
                    onValueChange={(value) => {
                      setUpdateTemplate(value)
                      setUpdateMessage(getUpdateTemplate(value))
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="status_update">Status Update</SelectItem>
                      <SelectItem value="pickup_scheduled">Pickup Scheduled</SelectItem>
                      <SelectItem value="in_transit">In Transit</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="updateSubject">Subject</Label>
                  <Input id="updateSubject" value={updateSubject} onChange={(e) => setUpdateSubject(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="updateMessage">Message</Label>
                  <Textarea
                    id="updateMessage"
                    value={updateMessage}
                    onChange={(e) => setUpdateMessage(e.target.value)}
                    rows={8}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowSendUpdateModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSendUpdate} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Update
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Email Customer Modal */}
        {showEmailCustomerModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Email Customer</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="emailSubject">Subject</Label>
                  <Input id="emailSubject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="emailMessage">Message</Label>
                  <Textarea
                    id="emailMessage"
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    rows={8}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowEmailCustomerModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleEmailCustomer} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contact Carrier Modal */}
        {showContactCarrierModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Carrier</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="carrierTemplate">Template</Label>
                  <Select
                    value={carrierTemplate}
                    onValueChange={(value) => {
                      setCarrierTemplate(value)
                      setCarrierMessage(getCarrierTemplate(value))
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pickup_update">Pickup Update</SelectItem>
                      <SelectItem value="delivery_update">Delivery Update</SelectItem>
                      <SelectItem value="general_inquiry">General Inquiry</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="carrierSubject">Subject</Label>
                  <Input
                    id="carrierSubject"
                    value={carrierSubject}
                    onChange={(e) => setCarrierSubject(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="carrierMessage">Message</Label>
                  <Textarea
                    id="carrierMessage"
                    value={carrierMessage}
                    onChange={(e) => setCarrierMessage(e.target.value)}
                    rows={8}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowContactCarrierModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleContactCarrier} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Share Order Modal */}
        {showShareOrderModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Share Order Details</h3>
              <div className="space-y-4">
                <div>
                  <Label>Email Recipients</Label>
                  {shareEmails.map((email, index) => (
                    <div key={index} className="flex gap-2 mt-2">
                      <Input
                        value={email}
                        onChange={(e) => {
                          const newEmails = [...shareEmails]
                          newEmails[index] = e.target.value
                          setShareEmails(newEmails)
                        }}
                        placeholder="Enter email address"
                        type="email"
                      />
                      {shareEmails.length > 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newEmails = shareEmails.filter((_, i) => i !== index)
                            setShareEmails(newEmails)
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShareEmails([...shareEmails, ""])}
                    className="mt-2 bg-transparent"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Email
                  </Button>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="shareIncludeNotes"
                    checked={shareIncludeNotes}
                    onChange={(e) => setShareIncludeNotes(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="shareIncludeNotes" className="text-sm">
                    Include internal notes
                  </Label>
                </div>
                <div>
                  <Label htmlFor="shareMessage">Message (Optional)</Label>
                  <Textarea
                    id="shareMessage"
                    value={shareMessage}
                    onChange={(e) => setShareMessage(e.target.value)}
                    placeholder="Add a message to include with the order details..."
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowShareOrderModal(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      setShowShareOrderModal(false)
                      // Handle share logic here
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Share Order
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mark as Paid Modal */}
        {showMarkAsPaidModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Mark Invoice as Paid</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="paymentDate">Payment Date</Label>
                  <Input
                    id="paymentDate"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="paymentAmount">Payment Amount</Label>
                  <Input
                    id="paymentAmount"
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter payment amount"
                  />
                </div>
                <div>
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credit_card">Credit Card</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="check">Check</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="paymentNotes">Notes (Optional)</Label>
                  <Textarea
                    id="paymentNotes"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="Add any notes about the payment..."
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowMarkAsPaidModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleMarkAsPaid} className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark as Paid
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Send Invoice Modal */}
        {showSendInvoiceModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Send Invoice</h3>
              <div className="space-y-4">
                <div>
                  <Label>Recipients</Label>
                  <div className="space-y-2 mt-2">
                    {order.customer.billingContacts ? (
                      order.customer.billingContacts.map((contact) => (
                        <div key={contact.email} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={contact.email}
                            checked={selectedInvoiceRecipients.includes(contact.email)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedInvoiceRecipients([...selectedInvoiceRecipients, contact.email])
                              } else {
                                setSelectedInvoiceRecipients(
                                  selectedInvoiceRecipients.filter((email) => email !== contact.email),
                                )
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <Label htmlFor={contact.email} className="text-sm">
                            {contact.name} ({contact.email}) - {contact.role}
                          </Label>
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={order.customer.email}
                          checked={selectedInvoiceRecipients.includes(order.customer.email)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedInvoiceRecipients([...selectedInvoiceRecipients, order.customer.email])
                            } else {
                              setSelectedInvoiceRecipients(
                                selectedInvoiceRecipients.filter((email) => email !== order.customer.email),
                              )
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <Label htmlFor={order.customer.email} className="text-sm">
                          {order.customer.contact} ({order.customer.email})
                        </Label>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <Label>Additional Recipients</Label>
                  {additionalEmails.map((email, index) => (
                    <div key={index} className="flex gap-2 mt-2">
                      <Input
                        value={email}
                        onChange={(e) => {
                          const newEmails = [...additionalEmails]
                          newEmails[index] = e.target.value
                          setAdditionalEmails(newEmails)
                        }}
                        placeholder="Enter additional email address"
                        type="email"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const newEmails = additionalEmails.filter((_, i) => i !== index)
                          setAdditionalEmails(newEmails)
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAdditionalEmails([...additionalEmails, ""])}
                    className="mt-2 bg-transparent"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Email
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="includePdfAttachment"
                      checked={includePdfAttachment}
                      onChange={(e) => setIncludePdfAttachment(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Label htmlFor="includePdfAttachment" className="text-sm">
                      Include PDF attachment
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="sendCopyToMe"
                      checked={sendCopyToMe}
                      onChange={(e) => setSendCopyToMe(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Label htmlFor="sendCopyToMe" className="text-sm">
                      Send copy to me
                    </Label>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowSendInvoiceModal(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSendInvoice} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Invoice
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success Modals for Communication Actions */}
        {showUpdateSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Update Sent</h3>
                <p className="text-gray-600 mb-4">The status update has been sent to the customer successfully.</p>
                <Button onClick={() => setShowUpdateSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {showEmailSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Email Sent</h3>
                <p className="text-gray-600 mb-4">Your email has been sent to the customer successfully.</p>
                <Button onClick={() => setShowEmailSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {showCarrierContactSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Message Sent</h3>
                <p className="text-gray-600 mb-4">Your message has been sent to the carrier successfully.</p>
                <Button onClick={() => setShowCarrierContactSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {showPaymentSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Payment Recorded</h3>
                <p className="text-gray-600 mb-4">
                  The payment has been recorded and the invoice has been marked as paid.
                </p>
                <Button onClick={() => setShowPaymentSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}

        {showInvoiceSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Invoice Sent</h3>
                <p className="text-gray-600 mb-4">The invoice has been sent to the selected recipients successfully.</p>
                <Button onClick={() => setShowInvoiceSuccess(false)} className="bg-blue-600 hover:bg-blue-700">
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
