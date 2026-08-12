"use client"

import type React from "react"

import { useState, useEffect, useRef, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import DashboardLayout from "@/components/layout/admin-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import GoogleMapsRoute from "@/components/ui/google-maps-route"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import DispatchInterfaceModal from "@/resources/v2_admin_panel/components/modals/dispatch-interface-modal"
import OrderDocuments from "@/components/orders/order-documents"
import { ActivityTimelineCard } from "@/components/admin/activity-timeline-card"
import { mapGenericInternalNoteToActivityItem } from "@/lib/utils/activity-timeline"
import ConfirmationDialog from "@/components/modals/confirmation-dialog"
import OrganizationContactPicker from "@/components/ui/organization-contact-picker"
import { InvoiceViewPopup } from "@/components/invoice-view-popup"
import { useToast } from "@/hooks/use-toast"
import { formatDateTime, formatTimelineDate, formatTimelineTime, formatTime, formatForInput } from "@/lib/utils/date-time"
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
  CreditCard,
  Loader,
  RefreshCw,
  ChevronDown,
  Check,
  AlertTriangle,
  Copy,
} from "lucide-react"

// Interface for invoice email data
interface InvoiceEmailData {
  to: string[]
  cc: string[]
  subject: string
  templateData: any
}

// Utility function to format phone numbers for click-to-call
const formatPhoneForCall = (phoneNumber: string): string => {
  if (!phoneNumber) return '';
  
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // If the number doesn't start with a country code, add +1 (US/Canada)
  if (cleaned.length === 10) {
    return `+1${cleaned}`;
  }
  
  // If it already has a country code, add + if not present
  if (cleaned.length > 10 && !phoneNumber.startsWith('+')) {
    return `+${cleaned}`;
  }
  
  // Return as is if already properly formatted
  return phoneNumber.startsWith('+') ? phoneNumber : `+${cleaned}`;
};

// Enhanced interface that combines existing backend structure with new UI features
interface AdminOrder {
  id: number
  order_id: string
  user_id: number
  quote_id?: number
  status: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled'
  
  // Carrier information
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  driver_name?: string
  driver_phone?: string
  
  // Tracking information
  tracking_number?: string
  pickup_date?: string
  delivery_date?: string
  estimated_delivery?: string
  actual_pickup_date?: string
  actual_pickup_time?: string
  actual_delivery_date?: string
  actual_delivery_time?: string
  
  // Pricing
  total_amount?: number
  payment_status?: string
  
  // Addresses (from quote)
  pickup_address?: string
  pickup_city?: string
  pickup_state?: string
  pickup_zip?: string
  delivery_address?: string
  delivery_city?: string
  delivery_state?: string
  delivery_zip?: string
  
  // Notes
  special_instructions?: string
  admin_notes?: string
  
  // Dispatch information
  dispatch_instructions?: string
  
  created_at: string
  updated_at: string
  
  // Relations
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  quote?: {
    id: number
    quote_id: string
    total_price?: number
  }
  vehicles?: any[]
  invoices?: Array<{
    id: number
    invoiceId: string
    orderId: number
    userId: number
    status: string
    issueDate: string
    dueDate: string
    paidDate?: string
    subtotal: string
    taxRate: string
    taxAmount: string
    totalAmount: string
    paymentMethod?: string
    paymentReference?: string
    terms?: string
    notes?: string
    createdAt: string
    updatedAt: string
  }>
  draftInvoice?: {
    id: number
    draft_invoice_id: string
    order_id: number
    user_id: number
    status: string
    issue_date: string
    due_date: string
    subtotal: number
    tax_rate: number
    tax_amount: number
    total_amount: number
    terms?: string
    notes?: string
    created_at: string
    updated_at: string
    gst_amount?: number
    gst_rate?: number
    pst_amount?: number
    pst_rate?: number
    from_city?: string
    from_company_name?: string
    from_country?: string
    from_email?: string
    from_phone?: string
    from_postal_code?: string
    from_province?: string
    from_street_address?: string
    from_tax_id?: string
    qst_amount?: number
    qst_rate?: number
    hst_amount?: number
    hst_rate?: number
    line_items: Array<{
      id: number
      draft_invoice_id: number
      description: string
      details?: string
      quantity: number
      unit_price: number
      total_price: number
      created_at: string
    }>
  }
  
  // Email notification settings
  emailCustomerOnStatusChange?: boolean
  emailCarrierOnStatusChange?: boolean
  zohoPurchaseOrderId?: string | null
}

// Enhanced Order interface for new UI features
interface EnhancedOrder {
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
  quote?: {
    id?: number | string
    quoteId?: string
    selectedCarrierQuoteId?: string
    carrierQuotes?: any[]
  }
  invoice?: {
    id: string
    number: string
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue" | "draft"
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue" | "draft"
    amountDue: number
    amountPaid?: number
    dueDate: string
    sentDate?: string
    paidDate?: string
    paymentMethod?: string
    paymentNotes?: string
  }
  invoices?: Array<{
    id: number
    invoiceId: string
    orderId: number
    userId: number
    status: string
    issueDate: string
    dueDate: string
    paidDate?: string
    subtotal: string
    taxRate: string
    taxAmount: string
    totalAmount: string
    paymentMethod?: string
    paymentReference?: string
    terms?: string
    notes?: string
    createdAt: string
    updatedAt: string
  }>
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

// Parse YYYY-MM-DD as a local calendar date (avoids UTC weekend shift).
const parseLocalDate = (dateString: string): Date | null => {
  if (!dateString) return null
  const datePart = String(dateString).split('T')[0]
  const match = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 12, 0, 0, 0)
  return isNaN(date.getTime()) ? null : date
}

const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const getLocalTodayString = (): string => formatLocalDate(new Date())

// If date falls on Saturday/Sunday, move to next Monday.
const snapToBusinessDay = (dateString: string): string => {
  const date = parseLocalDate(dateString)
  if (!date) return dateString || ''
  const dayOfWeek = date.getDay()
  if (dayOfWeek === 6) {
    date.setDate(date.getDate() + 2) // Saturday → Monday
  } else if (dayOfWeek === 0) {
    date.setDate(date.getDate() + 1) // Sunday → Monday
  }
  return formatLocalDate(date)
}

// Helper function to add business days to a date (excluding Saturday & Sunday)
const addBusinessDaysToDate = (startDate: string, businessDays: number): string => {
  if (!startDate || isNaN(businessDays)) return '';
  
  try {
    const date = parseLocalDate(startDate);
    if (!date) return '';
    
    let daysAdded = 0;
    let currentDate = new Date(date);
    
    while (daysAdded < businessDays) {
      currentDate.setDate(currentDate.getDate() + 1);
      const dayOfWeek = currentDate.getDay();
      // Skip weekends (Saturday = 6, Sunday = 0)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        daysAdded++;
      }
    }
    
    return formatLocalDate(currentDate);
  } catch (error) {
    console.error('Error adding business days to date:', error);
    return '';
  }
}

// Helper function to calculate estimated pickup and delivery dates based on transit time.
// Delivery is always at least 4 business days after pickup.
// Saturday and Sunday are never used.
const calculateEstimatedDates = (transitDaysString: string): { pickupDate: string; deliveryDate: string } => {
  const todayString = getLocalTodayString();
  
  // Extract min and max transit days from string like "3-5 days" or "5 days"
  let minDays = 3;
  let maxDays = 5;
  
  try {
    const rangeMatch = transitDaysString.match(/(\d+)-(\d+)/);
    if (rangeMatch) {
      minDays = parseInt(rangeMatch[1]);
      maxDays = parseInt(rangeMatch[2]);
    } else {
      const singleMatch = transitDaysString.match(/(\d+)/);
      if (singleMatch) {
        const days = parseInt(singleMatch[1]);
        minDays = days;
        maxDays = days;
      }
    }
  } catch (error) {
    console.error('Error parsing transit days:', error);
  }
  
  // Pickup: today + minimum transit window start (business days only)
  const pickupDate = snapToBusinessDay(addBusinessDaysToDate(todayString, minDays));
  
  // Delivery: at least 4 business days after pickup (use transit max if larger)
  const MIN_PICKUP_TO_DELIVERY_DAYS = 4;
  const daysAfterPickup = Math.max(maxDays, MIN_PICKUP_TO_DELIVERY_DAYS);
  const deliveryDate = snapToBusinessDay(addBusinessDaysToDate(pickupDate, daysAfterPickup));
  
  return { pickupDate, deliveryDate };
}

// Helper function to extract time from datetime
const extractTimeFrom = (datetime: string | Date | null): string | null => {
  return formatTime(datetime)
}

// Helper function to convert time format for HTML time input (HH:MM AM/PM -> HH:MM)
const formatTimeForInput = (timeString: string | null | undefined): string => {
  if (!timeString) return ""
  
  try {
    // If it's already in HH:MM format, return as is
    if (/^\d{2}:\d{2}$/.test(timeString)) {
      return timeString
    }
    
    // Convert from HH:MM AM/PM to HH:MM
    const date = new Date(`2000-01-01 ${timeString}`)
    if (isNaN(date.getTime())) return ""
    
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  } catch (error) {
    console.warn('Time format conversion error:', error)
    return ""
  }
}

// Helper function to convert AdminOrder to EnhancedOrder
const convertToEnhancedOrder = (apiResponse: any): EnhancedOrder => {
  // Extract the order data from the API response
  const adminOrder = apiResponse.order || apiResponse
  
  const statusMapping = {
    'pending': { status: 'order_received' as const, label: 'Order Received' },
    'confirmed': { status: 'dispatched' as const, label: 'Dispatched' },
    'in_transit': { status: 'in_transit' as const, label: 'In Transit' },
    'delivered': { status: 'delivered' as const, label: 'Delivered' },
    'cancelled': { status: 'cancelled' as const, label: 'Cancelled' }
  }

  const statusInfo = statusMapping[adminOrder.status] || { status: 'order_received' as const, label: 'Order Received' }

  // Create timeline based on current status
  const createTimeline = (status: string, pickupDate?: string, deliveryDate?: string, createdAt?: string, actualPickupDate?: string, actualPickupTime?: string, actualDeliveryDate?: string, actualDeliveryTime?: string) => {
    // If order is cancelled, show only "Order Received" as completed and "Cancelled" as current
    if (status === 'cancelled') {
      return [
        { 
          step: "Order Received", 
          completed: true, 
          date: createdAt ? formatTimelineDate(createdAt) : null,
          time: createdAt ? formatTimelineTime(createdAt) : null,
          current: false
        },
        { 
          step: "Order Cancelled", 
          completed: true, 
          date: formatTimelineDate(adminOrder.updated_at),
          time: formatTimelineTime(adminOrder.updated_at),
          current: true
        }
      ]
    }

    const timeline = [
      { 
        step: "Order Received", 
        completed: true, 
        date: createdAt ? formatTimelineDate(createdAt) : null,
        time: createdAt ? formatTimelineTime(createdAt) : null,
        current: status === 'pending'
      },
      { 
        step: "Dispatched", 
        completed: ['confirmed', 'in_transit', 'delivered'].includes(status), 
        date: ['confirmed', 'in_transit', 'delivered'].includes(status) ? formatTimelineDate(new Date()) : null,
        time: ['confirmed', 'in_transit', 'delivered'].includes(status) ? formatTimelineTime(new Date()) : null,
        current: false  // Dispatched is never current - once dispatched, move to awaiting pickup
      },
      { 
        step: "Awaiting Pickup", 
        completed: ['in_transit', 'delivered'].includes(status), 
        date: (actualPickupDate || pickupDate)
          ? formatTimelineDate(actualPickupDate || pickupDate)
          : null,
        time: actualPickupTime || null,
        current: status === 'confirmed'  // Current when order is dispatched/confirmed and awaiting pickup
      },
      { 
        step: "In Transit", 
        completed: ['delivered'].includes(status), 
        date: ['in_transit', 'delivered'].includes(status)
          ? (actualPickupDate || pickupDate)
              ? `Picked up ${formatTimelineDate(actualPickupDate || pickupDate)}`
              : `Est. delivery ${deliveryDate ? formatTimelineDate(deliveryDate) : 'TBD'}`
          : null,
        time: actualPickupTime || null,
        current: status === 'in_transit'
      },
      { 
        step: "Delivered", 
        completed: status === 'delivered', 
        date: status === 'delivered' 
          ? (actualDeliveryDate 
              ? formatTimelineDate(actualDeliveryDate)
              : deliveryDate 
                ? formatTimelineDate(deliveryDate)
                : 'TBD')
          : null,
        time: status === 'delivered' 
          ? (actualDeliveryTime 
              || (deliveryDate ? formatTimelineTime(deliveryDate) : null))
          : null,
        current: false  // Delivered is final state - never current, only completed
      }
    ]
    return timeline
  }

  // Generate unique times based on order ID for realistic mock data
  const generateUniqueTime = (orderId: string, type: 'pickup' | 'delivery') => {
    const id = parseInt(orderId.toString()) || 1
    const baseHour = type === 'pickup' ? 8 : 14 // 8 AM for pickup, 2 PM for delivery
    const hourOffset = (id * 2) % 6 // Vary hours by 0-5
    const minuteOffset = (id * 15) % 60 // Vary minutes by 0-45 in 15min increments
    const finalHour = baseHour + hourOffset
    const finalMinute = minuteOffset
    
    // Format time as 12-hour format
    const hour12 = finalHour > 12 ? finalHour - 12 : finalHour
    const ampm = finalHour >= 12 ? 'PM' : 'AM'
    const minuteStr = finalMinute.toString().padStart(2, '0')
    
    return `${hour12}:${minuteStr} ${ampm}`
  }

  const generateUniqueDate = (orderId: string, baseDate: string, offsetDays: number = 0) => {
    const id = parseInt(orderId.toString()) || 1
    const date = new Date(baseDate)
    date.setDate(date.getDate() + offsetDays + (id % 3)) // Vary by 0-2 days based on order ID
    return date.toISOString().split('T')[0]
  }

  return {
    id: adminOrder.orderId || adminOrder.order_id,
    quoteId: adminOrder.quoteId || adminOrder.quote_id,
    customer: {
      name: adminOrder.user?.company || adminOrder.customer?.company || 'Unknown Company',
      type: 'Customer',
      contact: `${adminOrder.user?.firstName || adminOrder.customer?.first_name || ''} ${adminOrder.user?.lastName || adminOrder.customer?.last_name || ''}`.trim() || 'Unknown Contact',
      phone: adminOrder.user?.phone || adminOrder.customer?.phone || adminOrder.quote?.pickupContactPhone || adminOrder.quote?.deliveryContactPhone || '-',
      email: adminOrder.user?.email || adminOrder.customer?.email || '-',
    },
    vehicle: {
      year: String(adminOrder.vehicle?.year || adminOrder.quote?.vehicles?.[0]?.year || 'Unknown'),
      make: adminOrder.vehicle?.make || adminOrder.quote?.vehicles?.[0]?.make || 'Unknown',
      model: adminOrder.vehicle?.model || adminOrder.quote?.vehicles?.[0]?.model || 'Unknown',
      vin: adminOrder.vehicle?.vin || adminOrder.quote?.vehicles?.[0]?.vin || '-',
      condition: adminOrder.vehicle?.condition || adminOrder.quote?.vehicles?.[0]?.condition || 'Unknown',
      transportType: adminOrder.vehicle?.transportType || adminOrder.quote?.vehicles?.[0]?.transportType || 'Open Transport',
    },
    route: {
      from: `${adminOrder.quote?.pickupCity || ''}, ${adminOrder.quote?.pickupState || ''}`,
      to: `${adminOrder.quote?.deliveryCity || ''}, ${adminOrder.quote?.deliveryState || ''}`,
      distance: 'Not calculated',
      pickup: {
        address: `${adminOrder.quote?.pickupAddress || ''}, ${adminOrder.quote?.pickupCity || ''}, ${adminOrder.quote?.pickupState || ''} ${adminOrder.quote?.pickupZip || ''}`.replace(/,\s*,/g, ',').trim(),
        date: adminOrder.estimatedPickupDate ? formatTimelineDate(adminOrder.estimatedPickupDate) : 'TBD',
        contact: adminOrder.quote?.pickupContactName || `${adminOrder.user?.firstName || ''} ${adminOrder.user?.lastName || ''}`.trim() || 'Unknown',
        phone: adminOrder.quote?.pickupContactPhone || '-',
      },
      delivery: {
        address: `${adminOrder.quote?.deliveryAddress || ''}, ${adminOrder.quote?.deliveryCity || ''}, ${adminOrder.quote?.deliveryState || ''} ${adminOrder.quote?.deliveryZip || ''}`.replace(/,\s*,/g, ',').trim(),
        date: adminOrder.estimatedDeliveryDate ? formatTimelineDate(adminOrder.estimatedDeliveryDate) : 'TBD',
        contact: adminOrder.quote?.deliveryContactName || `${adminOrder.user?.firstName || ''} ${adminOrder.user?.lastName || ''}`.trim() || 'Unknown',
        phone: adminOrder.quote?.deliveryContactPhone || '-',
      },
    },
    status: statusInfo.status,
    statusLabel: statusInfo.label,
    priority: 'medium' as const,
    customerPrice: parseInt(adminOrder.customerPrice) || adminOrder.total_amount || 0,
    carrierCost: parseInt(adminOrder.carrierCost) || undefined,
    margin: parseInt(adminOrder.margin) == 0 ? 0 : parseInt(adminOrder.margin) || undefined,
    marginPercent: parseFloat(adminOrder.marginPercentage) == 0 ? 0 : parseFloat(adminOrder.marginPercentage) || undefined,
    requestDate: adminOrder.createdAt ? new Date(adminOrder.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    pickupDate: adminOrder.estimatedPickupDate ? formatForInput(adminOrder.estimatedPickupDate) : null,
    deliveryDate: adminOrder.estimatedDeliveryDate ? formatForInput(adminOrder.estimatedDeliveryDate) : null,
    actualPickupDate: adminOrder.actual_pickup_date 
      ? new Date(adminOrder.actual_pickup_date).toISOString().split('T')[0] 
      : adminOrder.status === 'in_transit' || adminOrder.status === 'delivered' 
        ? (adminOrder.estimatedPickupDate ? new Date(adminOrder.estimatedPickupDate).toISOString().split('T')[0] : generateUniqueDate(adminOrder.orderId || adminOrder.order_id, '2025-08-06'))
        : null,
    actualPickupTime: adminOrder.actual_pickup_date 
      ? extractTimeFrom(adminOrder.actual_pickup_date)
      : (adminOrder.status === 'in_transit' || adminOrder.status === 'delivered' ? generateUniqueTime(adminOrder.orderId || adminOrder.order_id, 'pickup') : null),
    actualDeliveryDate: adminOrder.actual_delivery_date 
      ? new Date(adminOrder.actual_delivery_date).toISOString().split('T')[0] 
      : adminOrder.status === 'delivered' 
        ? (adminOrder.estimatedDeliveryDate ? new Date(adminOrder.estimatedDeliveryDate).toISOString().split('T')[0] : generateUniqueDate(adminOrder.orderId || adminOrder.order_id, '2025-08-09'))
        : null,
    actualDeliveryTime: adminOrder.actual_delivery_date 
      ? extractTimeFrom(adminOrder.actual_delivery_date)
      : (adminOrder.status === 'delivered' ? generateUniqueTime(adminOrder.orderId || adminOrder.order_id, 'delivery') : null),
    assignedVA: adminOrder.assigned_va || adminOrder.assignedVA || 'Unassigned',
    createdDate: adminOrder.createdAt ? new Date(adminOrder.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    carrier: (() => {
      // Enhanced carrier selection logic:
      // 1. First priority: Use carrier from order if already assigned
      if (adminOrder.carrierId && adminOrder.Carrier) {
        return {
          id: adminOrder.carrierId,
          name: adminOrder.Carrier.name || 'Unknown Carrier',
          rating: 'Coming Soon', // Default rating as number
          onTimeRate: adminOrder.Carrier.onTimeRate || 95,
          dotNumber: adminOrder.Carrier.dotNumber || '-',
          contactPhone: adminOrder.Carrier.contactPhone || adminOrder.carrierPhone || '-',
          contactEmail: adminOrder.Carrier.contactEmail || adminOrder.carrierEmail || '-',
          contactPerson: adminOrder.Carrier.contactName || 'Unknown',
        };
      }
      
      // 2. Second priority: Use selected carrier from quote
      if (adminOrder.quote?.selectedCarrierQuoteId && adminOrder.quote?.carrierQuotes) {
        const selectedCarrierQuote = adminOrder.quote.carrierQuotes.find(
          (cq: any) => cq.carrierQuoteId === adminOrder.quote.selectedCarrierQuoteId || 
                       cq.id === adminOrder.quote.selectedCarrierQuoteId
        );
        if (selectedCarrierQuote?.carrier) {
          const primaryContact = selectedCarrierQuote.carrier.contacts?.find((c: any) => c.isPrimary) || 
                                 selectedCarrierQuote.carrier.contacts?.[0] || {};
          return {
            id: selectedCarrierQuote.carrier.id || selectedCarrierQuote.carrierId,
            name: selectedCarrierQuote.carrier.name || 'Unknown Carrier',
            rating: selectedCarrierQuote.carrier.rating || 4.5,
            onTimeRate: selectedCarrierQuote.carrier.onTimeRate || 95,
            dotNumber: selectedCarrierQuote.carrier.dotNumber || '-',
            contactPhone: primaryContact.phone || '-',
            contactEmail: primaryContact.email || '-',
            contactPerson: primaryContact.name || 'Unknown',
          };
        }
      }
      
      // 3. Third priority: Use cheapest available carrier from quote
      if (adminOrder.quote?.carrierQuotes && adminOrder.quote.carrierQuotes.length > 0) {
        const cheapestCarrierQuote = adminOrder.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
          const cheapestPrice = Number(cheapest.carrierAmount) || 0;
          const currentPrice = Number(current.carrierAmount) || 0;
          return currentPrice < cheapestPrice ? current : cheapest;
        });
        
        if (cheapestCarrierQuote?.carrier) {
          const primaryContact = cheapestCarrierQuote.carrier.contacts?.find((c: any) => c.isPrimary) || 
                                 cheapestCarrierQuote.carrier.contacts?.[0] || {};
          return {
            id: cheapestCarrierQuote.carrier.id || cheapestCarrierQuote.carrierId,
            name: cheapestCarrierQuote.carrier.name || 'Unknown Carrier',
            rating: cheapestCarrierQuote.carrier.rating || 4.5,
            onTimeRate: cheapestCarrierQuote.carrier.onTimeRate || 95,
            dotNumber: cheapestCarrierQuote.carrier.dotNumber || '-',
            contactPhone: primaryContact.phone || '-',
            contactEmail: primaryContact.email || '-',
            contactPerson: primaryContact.name || 'Unknown',
          };
        }
      }
      
      return undefined;
    })(),
    timeline: createTimeline(
      adminOrder.status, 
      adminOrder.estimatedPickupDate || adminOrder.estimated_pickup_date, 
      adminOrder.estimatedDeliveryDate || adminOrder.estimated_delivery_date, 
      adminOrder.created_at || adminOrder.createdAt, 
      adminOrder.actual_pickup_date || adminOrder.actualPickupDate
        ? new Date(adminOrder.actual_pickup_date || adminOrder.actualPickupDate).toISOString().split('T')[0] 
        : adminOrder.status === 'in_transit' || adminOrder.status === 'delivered' 
          ? (adminOrder.estimatedPickupDate || adminOrder.estimated_pickup_date
              ? new Date(adminOrder.estimatedPickupDate || adminOrder.estimated_pickup_date).toISOString().split('T')[0]
              : generateUniqueDate(adminOrder.orderId || adminOrder.order_id, '2025-08-06'))
          : null,
      adminOrder.actual_pickup_date || adminOrder.actualPickupDate
        ? extractTimeFrom(adminOrder.actual_pickup_date || adminOrder.actualPickupDate)
        : (adminOrder.status === 'in_transit' || adminOrder.status === 'delivered' ? generateUniqueTime(adminOrder.orderId || adminOrder.order_id, 'pickup') : null),
      adminOrder.actual_delivery_date || adminOrder.actualDeliveryDate, 
      adminOrder.actual_delivery_date || adminOrder.actualDeliveryDate
        ? extractTimeFrom(adminOrder.actual_delivery_date || adminOrder.actualDeliveryDate)
        : (adminOrder.status === 'delivered' ? generateUniqueTime(adminOrder.orderId || adminOrder.order_id, 'delivery') : null)
    ),
    quote: adminOrder.quote ? {
      id: adminOrder.quote.id,
      quoteId: adminOrder.quote.quoteId,
      selectedCarrierQuoteId: adminOrder.quote.selectedCarrierQuoteId,
      carrierQuotes: adminOrder.quote.carrierQuotes
    } : undefined,
    invoice: adminOrder.invoices && adminOrder.invoices.length > 0 ? {
      id: adminOrder.invoices[adminOrder.invoices.length - 1].id.toString(),
      number: adminOrder.invoices[adminOrder.invoices.length - 1].invoiceId,
      paymentStatus: adminOrder.invoices[adminOrder.invoices.length - 1].status.toLowerCase() as "unpaid" | "paid" | "processing" | "overdue" | "draft",
      invoiceStatus: adminOrder.invoices[adminOrder.invoices.length - 1].status.toLowerCase() as "unsent" | "sent" | "completed" | "overdue" | "draft",
      amountDue: parseFloat(adminOrder.invoices[adminOrder.invoices.length - 1].totalAmount) || 0,
      amountPaid: adminOrder.invoices[adminOrder.invoices.length - 1].paidDate ? parseFloat(adminOrder.invoices[adminOrder.invoices.length - 1].totalAmount) || 0 : undefined,
      dueDate: adminOrder.invoices[adminOrder.invoices.length - 1].dueDate ? new Date(adminOrder.invoices[adminOrder.invoices.length - 1].dueDate).toISOString().split('T')[0] : '',
      sentDate: adminOrder.invoices[adminOrder.invoices.length - 1].issueDate ? new Date(adminOrder.invoices[adminOrder.invoices.length - 1].issueDate).toISOString().split('T')[0] : undefined,
      paidDate: adminOrder.invoices[adminOrder.invoices.length - 1].paidDate ? new Date(adminOrder.invoices[adminOrder.invoices.length - 1].paidDate).toISOString().split('T')[0] : undefined,
      paymentMethod: adminOrder.invoices[adminOrder.invoices.length - 1].paymentMethod || undefined,
      paymentNotes: undefined
    } : adminOrder.draftInvoice ? {
      id: adminOrder.draftInvoice.id.toString(),
      number: adminOrder.draftInvoice.draft_invoice_id,
      paymentStatus: "draft" as "unpaid" | "paid" | "processing" | "overdue" | "draft",
      invoiceStatus: "draft" as "unsent" | "sent" | "completed" | "overdue" | "draft",
      amountDue: adminOrder.draftInvoice.total_amount || 0,
      amountPaid: undefined,
      dueDate: adminOrder.draftInvoice.due_date ? new Date(adminOrder.draftInvoice.due_date).toISOString().split('T')[0] : '',
      sentDate: undefined,
      paidDate: undefined,
      paymentMethod: undefined,
      paymentNotes: undefined
    } : undefined,
    invoices: adminOrder.invoices || [],
    internalNotes: adminOrder.internalNotes || [],
  }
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

// Helper function to check if estimated pickup date is missed
const isPickupDateMissed = (order: EnhancedOrder): boolean => {
  // Only check for dispatched status (which means confirmed and awaiting pickup)
  if (order.status !== 'dispatched') {
    return false
  }
  
  // If already picked up, not missed
  if (order.actualPickupDate) {
    return false
  }
  
  // Get estimated pickup date
  let estimatedPickupDate: string | null = null
  
  // First check if we have a dispatched pickup date
  if (order.pickupDate) {
    estimatedPickupDate = order.pickupDate
  }
  // Otherwise calculate from transit days
  else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
    let transitDaysString = ''
    
    if (order.quote?.selectedCarrierQuoteId) {
      const selectedQuote = order.quote.carrierQuotes?.find(
        (q: any) => q.carrierQuoteId === order.quote?.selectedCarrierQuoteId || 
                   q.id === order.quote?.selectedCarrierQuoteId
      )
      transitDaysString = selectedQuote?.transitDays || ''
    } else {
      // Use cheapest carrier
      const cheapestQuote = order.quote.carrierQuotes?.reduce((cheapest: any, current: any) => {
        const cheapestPrice = Number(cheapest.carrierAmount) || 0
        const currentPrice = Number(current.carrierAmount) || 0
        return currentPrice < cheapestPrice ? current : cheapest
      })
      transitDaysString = cheapestQuote?.transitDays || ''
    }
    
    if (transitDaysString) {
      const estimatedDates = calculateEstimatedDates(transitDaysString)
      estimatedPickupDate = estimatedDates.pickupDate
    }
  }
  
  if (!estimatedPickupDate) {
    return false
  }
  
  // Compare with today's date
  const today = new Date()
  const pickupDate = new Date(estimatedPickupDate)
  
  // Set time to start of day for accurate comparison
  today.setHours(0, 0, 0, 0)
  pickupDate.setHours(0, 0, 0, 0)
  
  return pickupDate < today
}

/** Date-only string (YYYY-MM-DD) for comparison */
const toDateOnly = (d: Date | string | null | undefined): string | null =>
  d ? new Date(d).toISOString().split('T')[0] : null

/**
 * Display config for Est. Pickup:
 * - Original est. = from notes (first estimated_pickup_update note: oldValue ?? newValue).
 * - Current/Updated = from DB (estimatedPickupDate).
 * - Actual = from DB (actual_pickup_date).
 */
function getEstPickupDisplay(adminOrder: {
  estimatedPickupDate?: string | Date | null
  actual_pickup_date?: string | null
  internalNotes?: Array<{ activityType?: string; oldValue?: string | null; newValue?: string | null; createdAt?: string }>
}): {
  showOriginalAndUpdated: boolean
  originalFormatted: string | null
  updatedFormatted: string | null
  singleFormatted: string | null
  isLate: boolean
  showActual: boolean
  actualFormatted: string | null
  actualTime?: string
} {
  const notes = adminOrder.internalNotes || []
  const pickupNotes = notes
    .filter((n: { activityType?: string }) => n.activityType === 'estimated_pickup_update')
    .sort((a: { createdAt?: string }, b: { createdAt?: string }) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    )
  const latestNote = pickupNotes[0] as { oldValue?: string | null; newValue?: string | null } | undefined
  const originalDateStr = latestNote ? (latestNote.oldValue ?? latestNote.newValue ?? null) : null
  const currentDateStr = toDateOnly(adminOrder.estimatedPickupDate)
  const todayStr = toDateOnly(new Date())!
  const originalInPast = originalDateStr ? originalDateStr < todayStr : false
  const showOriginalAndUpdated = Boolean(originalInPast && currentDateStr && currentDateStr !== originalDateStr)
  const isLate = currentDateStr ? currentDateStr < todayStr : false
  const actualDateStr = adminOrder.actual_pickup_date ? toDateOnly(adminOrder.actual_pickup_date) : null
  const showActual = Boolean(actualDateStr)

  return {
    showOriginalAndUpdated,
    originalFormatted: originalDateStr ? formatTimelineDate(originalDateStr) : null,
    updatedFormatted: currentDateStr ? formatTimelineDate(currentDateStr) : null,
    singleFormatted: currentDateStr ? formatTimelineDate(currentDateStr) : null,
    isLate,
    showActual,
    actualFormatted: actualDateStr && adminOrder.actual_pickup_date ? formatTimelineDate(adminOrder.actual_pickup_date) : null,
    actualTime: showActual && adminOrder.actual_pickup_date ? formatTimelineTime(adminOrder.actual_pickup_date) : undefined
  }
}

/**
 * Display config for Est. Delivery: same as pickup.
 * - Original = from the most recent estimated_delivery_update note's oldValue (date before last update).
 * - Current/Updated = from DB. Show Original+Updated only when that original date had passed.
 */
function getEstDeliveryDisplay(adminOrder: {
  estimatedDeliveryDate?: string | Date | null
  estimated_delivery_date?: string | null
  actual_delivery_date?: string | null
  internalNotes?: Array<{ activityType?: string; activity_type?: string; oldValue?: string | null; newValue?: string | null; old_value?: string | null; new_value?: string | null; createdAt?: string }>
}): {
  showOriginalAndUpdated: boolean
  originalFormatted: string | null
  updatedFormatted: string | null
  singleFormatted: string | null
  isLate: boolean
  showActual: boolean
  actualFormatted: string | null
  actualTime?: string
} {
  const notes = adminOrder.internalNotes || []
  const isDeliveryUpdateNote = (n: { activityType?: string; activity_type?: string }) =>
    n.activityType === 'estimated_delivery_update' || (n as { activity_type?: string }).activity_type === 'estimated_delivery_update'
  const deliveryNotes = notes
    .filter(isDeliveryUpdateNote)
    .sort((a: { createdAt?: string }, b: { createdAt?: string }) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    )
  const latestNote = deliveryNotes[0] as { oldValue?: string | null; newValue?: string | null; old_value?: string | null; new_value?: string | null } | undefined
  const originalDateStr = latestNote
    ? (latestNote.oldValue ?? (latestNote as { old_value?: string | null }).old_value ?? latestNote.newValue ?? (latestNote as { new_value?: string | null }).new_value ?? null)
    : null
  const currentDateStr = toDateOnly(adminOrder.estimatedDeliveryDate ?? adminOrder.estimated_delivery_date)
  const todayStr = toDateOnly(new Date())!
  const originalInPast = originalDateStr ? originalDateStr < todayStr : false
  const showOriginalAndUpdated = Boolean(originalDateStr && originalInPast && currentDateStr && currentDateStr !== originalDateStr)
  const isLate = currentDateStr ? currentDateStr < todayStr : false
  const actualDateStr = adminOrder.actual_delivery_date ? toDateOnly(adminOrder.actual_delivery_date) : null
  const showActual = Boolean(actualDateStr)

  return {
    showOriginalAndUpdated,
    originalFormatted: originalDateStr ? formatTimelineDate(originalDateStr) : null,
    updatedFormatted: currentDateStr ? formatTimelineDate(currentDateStr) : null,
    singleFormatted: currentDateStr ? formatTimelineDate(currentDateStr) : null,
    isLate,
    showActual,
    actualFormatted: actualDateStr && adminOrder.actual_delivery_date ? formatTimelineDate(adminOrder.actual_delivery_date) : null,
    actualTime: showActual && adminOrder.actual_delivery_date ? formatTimelineTime(adminOrder.actual_delivery_date) : undefined
  }
}

// Helper function to check if estimated delivery date is missed
const isDeliveryDateMissed = (order: EnhancedOrder): boolean => {
  // Only check for in_transit status (which means picked up but not yet delivered)
  if (order.status !== 'in_transit') {
    return false
  }
  
  // If already delivered, not missed
  if (order.actualDeliveryDate) {
    return false
  }
  
  // Get estimated delivery date
  let estimatedDeliveryDate: string | null = null
  
  // First check if we have a dispatched delivery date
  if (order.deliveryDate) {
    estimatedDeliveryDate = order.deliveryDate
  }
  // Otherwise calculate from transit days
  else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
    let transitDaysString = ''
    
    if (order.quote?.selectedCarrierQuoteId) {
      const selectedQuote = order.quote.carrierQuotes?.find(
        (q: any) => q.carrierQuoteId === order.quote?.selectedCarrierQuoteId || 
                   q.id === order.quote?.selectedCarrierQuoteId
      )
      transitDaysString = selectedQuote?.transitDays || ''
    } else {
      // Use cheapest carrier
      const cheapestQuote = order.quote.carrierQuotes?.reduce((cheapest: any, current: any) => {
        const cheapestPrice = Number(cheapest.carrierAmount) || 0
        const currentPrice = Number(current.carrierAmount) || 0
        return currentPrice < cheapestPrice ? current : cheapest
      })
      transitDaysString = cheapestQuote?.transitDays || ''
    }
    
    if (transitDaysString) {
      const estimatedDates = calculateEstimatedDates(transitDaysString)
      estimatedDeliveryDate = estimatedDates.deliveryDate
    }
  }
  
  if (!estimatedDeliveryDate) {
    return false
  }
  
  // Compare with today's date
  const today = new Date()
  const deliveryDate = new Date(estimatedDeliveryDate)
  
  // Set time to start of day for accurate comparison
  today.setHours(0, 0, 0, 0)
  deliveryDate.setHours(0, 0, 0, 0)
  
  return deliveryDate < today
}

// Helper function to get the latest follow-up mail information
const getLatestFollowUpMailInfo = (order: EnhancedOrder) => {
  if (!order.internalNotes || order.internalNotes.length === 0) {
    return null
  }
  
  // Find the most recent missed pickup or delivery notification
  const followUpNotes = order.internalNotes.filter(note => 
    note.content.toLowerCase().includes('missed pickup notification') ||
    note.content.toLowerCase().includes('missed delivery notification') ||
    note.content.toLowerCase().includes('sent to carrier')
  )
  
  if (followUpNotes.length === 0) {
    return null
  }
  
  // Sort by timestamp (most recent first) and get the latest
  const latestNote = followUpNotes.sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  )[0]
  
  // Extract carrier name from the note content
  const carrierMatch = latestNote.content.match(/carrier: ([^(]+)/i)
  const carrierName = carrierMatch ? carrierMatch[1].trim() : 'Unknown Carrier'
  
  // Count total follow-up mails sent
  const totalFollowUps = followUpNotes.length
  
  return {
    timestamp: latestNote.timestamp,
    isAutomated: latestNote.content.includes('[AUTOMATED]'),
    isManual: latestNote.content.includes('[MANUAL]'),
    carrierName: carrierName,
    totalCount: totalFollowUps
  }
}

export default function AdminOrderDetailsPage() {
  const params = useParams()

  // Helper function to extract number of days from transit days string
  const extractTransitDays = (transitDaysString: string): number => {
    if (!transitDaysString) return 5;
    
    try {
      // Handle ranges like "6-7 days" - take the maximum for realistic delivery expectations
      const rangeMatch = transitDaysString.match(/(\d+)-(\d+)/);
      if (rangeMatch) {
        const maxDays = parseInt(rangeMatch[2]);
        return isNaN(maxDays) ? 5 : maxDays;
      }
      
      // Handle single numbers like "5 days"
      const singleMatch = transitDaysString.match(/(\d+)/);
      if (singleMatch) {
        const days = parseInt(singleMatch[1]);
        return isNaN(days) ? 5 : days;
      }
      
      // Default to 5 days if can't parse
      return 5;
    } catch (error) {
      console.error('Error parsing transit days:', error);
      return 5; // Default fallback
    }
  };

  // Helper function to add days to a date
  const addDaysToDate = (dateString: string, days: number): string => {
    if (!dateString || isNaN(days)) return '';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      
      date.setDate(date.getDate() + days);
      return date.toISOString().split('T')[0]; // Return YYYY-MM-DD format
    } catch (error) {
      console.error('Error adding days to date:', error);
      return '';
    }
  };
  const router = useRouter()
  const orderId = params?.id as string
  const { toast } = useToast()
  
  if (!orderId) {
    return <div>Loading...</div>
  }
  
  const [adminOrder, setAdminOrder] = useState<AdminOrder | null>(null)
  const [order, setOrder] = useState<EnhancedOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [emptyApiCallCount, setEmptyApiCallCount] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isRegeneratingInvoice, setIsRegeneratingInvoice] = useState(false)
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false)
  const [isMarkingInvoicePaid, setIsMarkingInvoicePaid] = useState(false)
  const [isSyncingZohoInvoice, setIsSyncingZohoInvoice] = useState(false)
  const [isSyncingZohoPurchaseOrder, setIsSyncingZohoPurchaseOrder] = useState(false)
  const [zohoSyncLogs, setZohoSyncLogs] = useState<string[]>([])
  const [showMap, setShowMap] = useState(false)
  
  // Invoice confirmation modals
  const [showRegenerateInvoiceModal, setShowRegenerateInvoiceModal] = useState(false)
  const [showGenerateInvoiceModal, setShowGenerateInvoiceModal] = useState(false)
  const [showChangeCustomerModal, setShowChangeCustomerModal] = useState(false)
  const [changeCustomerPickerKey, setChangeCustomerPickerKey] = useState(0)
  const [selectedContactUserId, setSelectedContactUserId] = useState<number | null>(null)
  const [isChangingCustomer, setIsChangingCustomer] = useState(false)
  const [isAddingTimelineNote, setIsAddingTimelineNote] = useState(false)

  // Inline editing states
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Record<string, any>>({})

  // Dispatch modal state
  const [showDispatchModal, setShowDispatchModal] = useState(false)
  const [dispatchModalMode, setDispatchModalMode] = useState<"dispatch" | "reassign">("dispatch")

  // Reassign carrier modal state (shown after dispatch, before pickup)
  const [isReassigningCarrier, setIsReassigningCarrier] = useState(false)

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
  const [isConfirmingDelivery, setIsConfirmingDelivery] = useState(false)
  const [isConfirmingPickup, setIsConfirmingPickup] = useState(false)
  const [isCancellingOrder, setIsCancellingOrder] = useState(false)
  
  // Email control states - initialize from order data
  const [notifyCustomerOnPickup, setNotifyCustomerOnPickup] = useState(false)
  const [notifyCarrierOnPickup, setNotifyCarrierOnPickup] = useState(false)
  const [notifyCustomerOnDelivery, setNotifyCustomerOnDelivery] = useState(true)
  const [notifyCarrierOnDelivery, setNotifyCarrierOnDelivery] = useState(false)
  const [notifyCustomerOnCancel, setNotifyCustomerOnCancel] = useState(false)
  const [notifyCarrierOnCancel, setNotifyCarrierOnCancel] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)

  // Update email settings when order data changes
  useEffect(() => {
    if (adminOrder) {
      setNotifyCustomerOnPickup(adminOrder.emailCustomerOnStatusChange === true)
      setNotifyCarrierOnPickup(adminOrder.emailCarrierOnStatusChange === true)
      setNotifyCustomerOnDelivery(adminOrder.emailCustomerOnStatusChange === true)
      setNotifyCarrierOnDelivery(adminOrder.emailCarrierOnStatusChange === true)
      setNotifyCustomerOnCancel(adminOrder.emailCustomerOnStatusChange === true)
      setNotifyCarrierOnCancel(adminOrder.emailCarrierOnStatusChange === true)
    }
  }, [adminOrder?.emailCustomerOnStatusChange, adminOrder?.emailCarrierOnStatusChange])

  // Communication modal states
  const [showSendUpdateModal, setShowSendUpdateModal] = useState(false)
  const [showEmailCustomerModal, setShowEmailCustomerModal] = useState(false)
  const [showContactCarrierModal, setShowContactCarrierModal] = useState(false)
  const [showShareOrderModal, setShowShareOrderModal] = useState(false)
  const [showInvoicePopup, setShowInvoicePopup] = useState(false)
  const [invoiceIdForPopup, setInvoiceIdForPopup] = useState<string | null>(null)
  const [invoicePopupIsDraft, setInvoicePopupIsDraft] = useState(false)
  const [showSendInvoiceModal, setShowSendInvoiceModal] = useState(false)
  const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false)
  const [isSendingInvoice, setIsSendingInvoice] = useState(false)
  const [invoiceEmailData, setInvoiceEmailData] = useState<InvoiceEmailData>({
    to: [],
    cc: [],
    subject: '',
    templateData: {}
  })
  const [isSendingMissedPickupNotification, setIsSendingMissedPickupNotification] = useState(false)
  const [isSendingMissedDeliveryNotification, setIsSendingMissedDeliveryNotification] = useState(false)

  // User search and selection states
  const [availableUsers, setAvailableUsers] = useState<Array<{id: number, name: string, email: string}>>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [showUserDropdown, setShowUserDropdown] = useState<'to' | 'cc' | null>(null)

  // Success states
  const [showUpdateSuccess, setShowUpdateSuccess] = useState(false)
  const [showEmailSuccess, setShowEmailSuccess] = useState(false)
  const [showCarrierContactSuccess, setShowCarrierContactSuccess] = useState(false)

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
    loadOrder()
  }, [orderId, emptyApiCallCount])

  // Fetch users when invoice modal opens
  useEffect(() => {
    if (showSendInvoiceModal && order?.customer?.name) {
      fetchUsersByCompany(order.customer.name)
    }
  }, [showSendInvoiceModal, order?.customer?.name])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('[data-dropdown]')) {
        setShowUserDropdown(null)
      }
    }

    if (showUserDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showUserDropdown])

  // Actual pickup/delivery confirmation must use the current date/time, not estimated dates
  const getCurrentLocalDateTime = () => {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, "0")
    return {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    }
  }

  // Prefill confirm modals with the current date/time
  const updateModalStates = () => {
    const { date, time } = getCurrentLocalDateTime()
    setPickupDate(date)
    setPickupTime(time)
    setDeliveryDate(date)
    setDeliveryTime(time)
  }

  const getReassignableCarrierQuotes = (o: EnhancedOrder) => {
    const carrierQuotes = o.quote?.carrierQuotes ?? []
    // Prefer this order's assigned carrier quote / carrier — not quote.selectedCarrierQuoteId.
    // Sibling orders from a multi-vehicle quote share selectedCarrierQuoteId.
    const assignedQuoteId =
      (adminOrder as any)?.assignedCarrierQuoteId ||
      (adminOrder as any)?.assigned_carrier_quote_id ||
      null
    const orderCarrierId =
      (adminOrder as any)?.carrierId ||
      (adminOrder as any)?.carrier_id ||
      o.carrier?.id ||
      null

    return carrierQuotes.filter((cq: any) => {
      const dbId = cq?.id
      if (!dbId) return false

      if (assignedQuoteId) {
        return (
          String(dbId) !== String(assignedQuoteId) &&
          String(cq?.carrierQuoteId ?? "") !== String(assignedQuoteId)
        )
      }

      if (orderCarrierId) {
        const cqCarrierId = cq?.carrierId || cq?.carrier?.id
        return String(cqCarrierId ?? "") !== String(orderCarrierId)
      }

      // No order-level assignment yet — fall back to quote selection
      const selected = o.quote?.selectedCarrierQuoteId
      if (!selected) return true
      return String(dbId) !== String(selected) && String(cq?.carrierQuoteId ?? "") !== String(selected)
    })
  }

  const loadOrder = async () => {
    if(emptyApiCallCount == 0) {
      setIsLoading(true)
    }
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`)
      const result = await response.json()
      
      if (result.success && result.order) {
        setAdminOrder(result.order)
        const enhancedOrder = convertToEnhancedOrder(result)
        setOrder(enhancedOrder)
        
        // Actual confirm modals use current date/time (not estimated dates)
        const { date: currentDate, time: currentTime } = getCurrentLocalDateTime()
        setPickupDate(currentDate)
        setPickupTime(currentTime)
        setDeliveryDate(currentDate)
        setDeliveryTime(currentTime)
        
        // Initialize communication form states
        setUpdateSubject(`Order Update - ${enhancedOrder.id}`)
        setUpdateMessage(
          `Your order ${enhancedOrder.id} has been updated.\n\nCurrent Status: ${enhancedOrder.statusLabel}\nEstimated Pickup: ${enhancedOrder.pickupDate || "TBD"}\n\nWe'll keep you updated on any changes.`,
        )
        setEmailSubject(`Regarding Your Transport Order ${enhancedOrder.id}`)
        setEmailMessage(
          `Hi ${enhancedOrder.customer.contact},\n\nI wanted to reach out regarding your transport order ${enhancedOrder.id} for the ${enhancedOrder.vehicle.year} ${enhancedOrder.vehicle.make} ${enhancedOrder.vehicle.model}${enhancedOrder.vehicle.type ? ` ${enhancedOrder.vehicle.type}` : ''}.\n\n[Add your message here]\n\nBest regards,\n${enhancedOrder.assignedVA}\nCentral Fleet Transport`,
        )
        setCarrierSubject(`Order ${enhancedOrder.id} - ${enhancedOrder.carrier?.name || "Carrier"}`)
        setCarrierMessage(`Please confirm pickup schedule for ${enhancedOrder.id}`)
        setShareMessage("Sharing order details for your reference.")
      }
    } catch (error) {
      console.error('Failed to load order:', error)
      toast({
        title: "Error",
        description: "Failed to load order details",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Function to fetch users by company name
  const fetchUsersByCompany = async (companyName: string) => {
    if (!companyName.trim()) {
      setAvailableUsers([])
      return
    }

    try {
      setIsLoadingUsers(true)
      const response = await fetch(`/api/admin/users/by-company?company=${encodeURIComponent(companyName)}`)
      const result = await response.json()
      
      if (result.success && result.users) {
        setAvailableUsers(result.users)
      } else {
        setAvailableUsers([])
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
      setAvailableUsers([])
    } finally {
      setIsLoadingUsers(false)
    }
  }

  const handleStatusUpdate = async (newStatus: string, additionalData?: any) => {
    if (!adminOrder) return

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_status',
          status: newStatus,
          ...additionalData
        })
      })

      const result = await response.json()
      if (result.success && result.order) {
        setAdminOrder(result.order)
        const enhancedOrder = convertToEnhancedOrder(result)
        setOrder(enhancedOrder)
        
        // Reload order data to get updated invoice information
        await loadOrder()
        
        toast({
          title: "Success",
          description: "Order status updated successfully!",
        })
      } else {
        toast({
          title: "Error",
          description: 'Failed to update status: ' + (result.error || 'Unknown error'),
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Status update failed:', error)
      toast({
        title: "Error",
        description: 'Failed to update status',
        variant: "destructive",
      })
    }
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
            type: order.vehicle.type || "",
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
          // Calculate pickup and delivery dates based on transit days if stored dates are not available
          // Use actual pickup date if available (when pickup is completed), otherwise use estimated pickup date
          let pickupDateToUse = order.actualPickupDate || order.pickupDate || "";
          let deliveryDateToUse = order.actualDeliveryDate || order.deliveryDate || "";
          
          if (!pickupDateToUse || !deliveryDateToUse) {
            // Get transit days from selected carrier or cheapest carrier
            let transitDaysString = '';
            
            if (order.quote?.selectedCarrierQuoteId && order.quote?.carrierQuotes) {
              const selectedQuote = order.quote.carrierQuotes.find(
                (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                           q.id === order.quote.selectedCarrierQuoteId
              );
              transitDaysString = selectedQuote?.transitDays || '';
            } else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
              const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                const currentPrice = Number(current.carrierAmount) || 0;
                return currentPrice < cheapestPrice ? current : cheapest;
              });
              transitDaysString = cheapestQuote?.transitDays || '';
            }
            
            if (transitDaysString) {
              const estimatedDates = calculateEstimatedDates(transitDaysString);
              pickupDateToUse = pickupDateToUse || estimatedDates.pickupDate;
              deliveryDateToUse = deliveryDateToUse || estimatedDates.deliveryDate;
            }
          }
          
          setEditValues({
            customerPrice: order.customerPrice || 0,
            carrierCost: order.carrierCost || (() => {
              // Enhanced carrier cost logic:
              // 1. First priority: Get from selected carrier quote
              if (order.quote?.selectedCarrierQuoteId && order.quote?.carrierQuotes) {
                const selectedQuote = order.quote.carrierQuotes.find(
                  (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                             q.id === order.quote.selectedCarrierQuoteId
                );
                return selectedQuote?.carrierAmount || 0;
              }
              // 2. Second priority: Use cheapest available carrier
              else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
                const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                  const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                  const currentPrice = Number(current.carrierAmount) || 0;
                  return currentPrice < cheapestPrice ? current : cheapest;
                });
                return cheapestQuote?.carrierAmount || 0;
              }
              return 0;
            })(),
            pickupDate: pickupDateToUse,
            deliveryDate: deliveryDateToUse,
            // Include time values for actual dates (convert to HH:MM format for input)
            pickupTime: formatTimeForInput(order.actualPickupTime),
            deliveryTime: formatTimeForInput(order.actualDeliveryTime),
          })
          break
      }
    }
  }


  const saveEditing = async () => {
    if (!order || !editingSection || !adminOrder) return

    try {
      setIsLoading(true)

      // Handle backend integration for summary section
      if (editingSection === "summary") {
        // Calculate margin values
        const customerPrice = editValues.customerPrice || 0
        const carrierCost = editValues.carrierCost || 0
        const margin = customerPrice - carrierCost
        const marginPercent = customerPrice > 0 ? Math.round((margin / customerPrice) * 100) : 0

        // Determine whether to send actual or estimated dates based on current order state
        const hasActualPickupDate = !!order.actualPickupDate
        const hasActualDeliveryDate = !!order.actualDeliveryDate
        
        const orderData: any = {
          customerPrice: customerPrice,
          carrierCost: carrierCost,
          margin: margin,
          marginPercent: marginPercent,
        }
        
        // Send actual dates if they exist, otherwise send estimated dates
        if (hasActualPickupDate) {
          // Combine date and time for actual pickup date (create local datetime, not UTC)
          const pickupDateTime = editValues.pickupDate && editValues.pickupTime 
            ? `${editValues.pickupDate}T${editValues.pickupTime}:00`
            : editValues.pickupDate || null
          orderData.actualPickupDate = pickupDateTime
        } else {
          orderData.pickupDate = editValues.pickupDate || null
        }
        
        if (hasActualDeliveryDate) {
          // Combine date and time for actual delivery date (create local datetime, not UTC)
          const deliveryDateTime = editValues.deliveryDate && editValues.deliveryTime 
            ? `${editValues.deliveryDate}T${editValues.deliveryTime}:00`
            : editValues.deliveryDate || null
          orderData.actualDeliveryDate = deliveryDateTime
        } else {
          orderData.deliveryDate = editValues.deliveryDate || null
        }

        const response = await fetch(`/api/admin/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_order',
            orderData: orderData,
            author_id: 1, // TODO: Get from auth context
            author_name: 'Admin User' // TODO: Get from auth context
          })
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update order')
        }

        const result = await response.json()

        // Update local state with backend response and refetch so timeline gets latest notes (Original/Updated delivery)
        if (result.order) {
          const updatedOrder = convertToEnhancedOrder(result)
          setOrder({...order, ...updatedOrder})
          setAdminOrder({...adminOrder, ...updatedOrder})
          
          // Refetch order so internalNotes (and timeline Original/Updated) are guaranteed up to date
          const refreshRes = await fetch(`/api/admin/orders/${orderId}`)
          const refreshData = await refreshRes.json()
          if (refreshData.success && refreshData.order) {
            setAdminOrder(refreshData.order)
            setOrder(convertToEnhancedOrder(refreshData))
          }
        }

        cancelEditing()

        toast({
          title: "Success",
          description: "Order summary updated successfully!",
        })

        return
      }

      // Handle backend integration for vehicle section
      if (editingSection === "vehicle") {
        const response = await fetch(`/api/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_vehicle',
            vehicleData: {
              year: editValues.year,
              make: editValues.make,
              model: editValues.model,
              type: editValues.type ?? "",
              vin: editValues.vin,
              condition: editValues.condition,
              transportType: editValues.transportType,
            }
          })
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update vehicle information')
        }

        const result = await response.json()

        // Update local state with backend response
        if (result.order) {
          setOrder({...order, vehicle: result.order.vehicle})
          setAdminOrder({...adminOrder, vehicle: result.order.vehicle})
        }

        cancelEditing()

        toast({
          title: "Success",
          description: "Vehicle information updated successfully!",
        })

        return
      }

      // Handle backend integration for route section
      if (editingSection === "route") {
        const response = await fetch(`/api/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update_route',
            routeData: {
              pickupAddress: editValues.pickupAddress,
              pickupContactName: editValues.pickupContact,
              pickupContactPhone: editValues.pickupPhone,
              deliveryAddress: editValues.deliveryAddress,
              deliveryContactName: editValues.deliveryContact,
              deliveryContactPhone: editValues.deliveryPhone,
            }
          })
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update route information')
        }

        const result = await response.json()

        // Update local state with backend response
        if (result.order) {
          setOrder({...order, ...convertToEnhancedOrder(result)})
          setAdminOrder({...adminOrder, ...convertToEnhancedOrder(result)})
        }

        cancelEditing()

        toast({
          title: "Success",
          description: "Route information updated successfully!",
        })

        return
      }

      // Handle other sections with local state updates only (customer, etc.)
      const updatedOrder = { ...order }

      switch (editingSection) {
        case "customer":
          updatedOrder.customer = {
            ...updatedOrder.customer,
            name: editValues.name,
            contact: editValues.contact,
            phone: editValues.phone,
            email: editValues.email,
          }
          break
      }

      setOrder(updatedOrder)
      cancelEditing()

      toast({
        title: "Success",
        description: "Order updated successfully!",
      })

    } catch (error) {
      console.error('Error updating order:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update order",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const cancelEditing = () => {
    setEditingSection(null)
    setEditingField(null)
    setEditValues({})
    updateModalStates()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      saveEditing()
    } else if (e.key === "Escape") {
      cancelEditing()
    }
  }

  const handleAddOrderTimelineNote = async (content: string) => {
    if (!content.trim() || !order || !adminOrder) throw new Error("Invalid")

    setIsAddingTimelineNote(true)
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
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
        if (order.internalNotes) {
          setOrder({
            ...order,
            internalNotes: [result.note, ...order.internalNotes]
          })
        } else {
          setOrder({
            ...order,
            internalNotes: [result.note]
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
      setIsAddingTimelineNote(false)
    }
  }

  const orderActivityTimelineItems = useMemo(() => {
    if (!order?.internalNotes?.length) return []
    return order.internalNotes.map((n) =>
      mapGenericInternalNoteToActivityItem({
        id: n.id,
        content: n.content,
        author: n.author,
        type: n.type,
        timestamp: n.timestamp,
      })
    )
  }, [order?.internalNotes])

  const handleDispatch = async (dispatchData: any) => {
    if (!order || !adminOrder) return

    try {
      // Combined dispatch operation - single API call for better performance
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'dispatch_order',
          carrier_data: {
            carrier_name: dispatchData.carrier.name,
            carrier_contact: dispatchData.carrier.contactPerson,
            carrier_phone: dispatchData.carrier.contactPhone,
            carrier_email: dispatchData.carrier.contactEmail,
            carrier_id: dispatchData.carrier.id
          },
          tracking_data: {
            estimated_pickup_date: dispatchData.pickupDate,
            estimated_delivery_date: dispatchData.deliveryDate
          },
          dispatch_instructions: dispatchData.instructions,
          carrierCost: dispatchData.carrierCost,
          // Email notification controls
          notifyCustomer: dispatchData.notifyCustomer,
          notifyCarrier: dispatchData.notifyCarrier,
          author_id: adminOrder.assignedVA?.id,
          author_name: adminOrder.assignedVA?.name || 'Admin'
        })
      })

      const result = await response.json()
      if (result.success && result.order) {
        setAdminOrder(result.order)
        const enhancedOrder = convertToEnhancedOrder(result)
        setOrder(enhancedOrder)
        setShowDispatchModal(false)
        
        // Reload order data to get updated invoice information
        await loadOrder()
        
        toast({
          title: "Success",
          description: "Order dispatched successfully!",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || 'Failed to dispatch order',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Dispatch failed:', error)
      toast({
        title: "Error",
        description: "Failed to dispatch order",
        variant: "destructive",
      })
    }
  }

  const handleReassignCarrier = async (carrierQuoteDbId: string) => {
    if (!order) return
    setIsReassigningCarrier(true)

    try {
      const quoteIdParam = order.quote?.quoteId ?? order.quote?.id
      if (!quoteIdParam) {
        throw new Error("Missing quote id for carrier reassignment")
      }

      // 1) Reassign the quote's primary carrier
      const assignRes = await fetch(`/api/admin/quotes/${quoteIdParam}/assign-carrier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carrierQuoteId: carrierQuoteDbId,
          priority: "primary",
          notes: "Reassigned carrier from order timeline UI"
        })
      })
      const assignResult = await assignRes.json()

      if (!assignRes.ok || !assignResult.success) {
        throw new Error(assignResult.error || assignResult.message || "Failed to assign carrier")
      }

      // 2) Fetch the carrier quote details to extract contact fields for order update
      const carrierQuoteRes = await fetch(`/api/admin/carrier-quotes/${carrierQuoteDbId}`)
      const carrierQuoteResult = await carrierQuoteRes.json()

      if (!carrierQuoteRes.ok || !carrierQuoteResult.success) {
        throw new Error(
          carrierQuoteResult.error || carrierQuoteResult.message || "Failed to fetch carrier quote details"
        )
      }

      const details = carrierQuoteResult.data
      if (!details?.carrier?.name || !details?.carrier?.id) {
        throw new Error("Carrier quote details are missing carrier information")
      }
      const primaryContact =
        details?.carrier?.contacts?.find?.((c: any) => c.isPrimary) ??
        details?.carrier?.contacts?.[0] ??
        details?.contactPerson
      const selectedCarrierCost = Number(
        details?.pricing?.carrierAmount ?? details?.carrierAmount ?? details?.carrier_amount ?? 0
      )

      // 3) Update the order-level carrier information used by timeline/UI
      const updateCarrierRes = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_carrier",
          carrierCost: Number.isNaN(selectedCarrierCost) ? undefined : selectedCarrierCost,
          carrier_data: {
            carrier_name: details?.carrier?.name,
            carrier_contact: primaryContact?.name,
            carrier_phone: primaryContact?.phone,
            carrier_email: primaryContact?.email,
            carrier_id: details?.carrier?.id
          }
        })
      })

      const updateCarrierResult = await updateCarrierRes.json()
      if (!updateCarrierRes.ok || !updateCarrierResult.success) {
        throw new Error(updateCarrierResult.error || "Failed to update order carrier")
      }

      setShowDispatchModal(false)
      await loadOrder()

      toast({
        title: "Success",
        description: "Carrier reassigned successfully!"
      })
    } catch (error) {
      console.error("Reassign carrier failed:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to reassign carrier",
        variant: "destructive"
      })
    } finally {
      setIsReassigningCarrier(false)
    }
  }

  const handleRegenerateInvoice = () => {
    setShowRegenerateInvoiceModal(true)
  }

  const handleOpenChangeCustomerModal = () => {
    setSelectedContactUserId(null)
    setChangeCustomerPickerKey((key) => key + 1)
    setShowChangeCustomerModal(true)
  }

  const handleConfirmChangeCustomer = async () => {
    if (!adminOrder || !selectedContactUserId) return

    if (selectedContactUserId === adminOrder.user_id) {
      toast({
        title: "Same customer",
        description: "This order is already assigned to the selected customer.",
        variant: "destructive",
      })
      return
    }

    setIsChangingCustomer(true)
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/change-customer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: selectedContactUserId }),
      })
      const result = await response.json()

      if (result.success) {
        setAdminOrder(result.order)
        setOrder(convertToEnhancedOrder(result))
        setShowChangeCustomerModal(false)
        setSelectedContactUserId(null)
        await loadOrder()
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

  const handleCopyDetails = async () => {
    if (!order) return

    const cleanValue = (value?: string | null) => {
      const trimmed = value?.trim()
      return trimmed && trimmed.length > 0 ? trimmed : "N/A"
    }

    const vehicleName = [order.vehicle?.year, order.vehicle?.make, order.vehicle?.model]
      .map((part) => (part || "").trim())
      .filter(Boolean)
      .join(" ")

    const copyText = [
      `Vehicle: ${vehicleName || "N/A"}`,
      `VIN: ${cleanValue(order.vehicle?.vin)}`,
      "",
      "Pickup Address:",
      cleanValue(order.route?.pickup?.address),
      "",
      "Drop-off Address:",
      cleanValue(order.route?.delivery?.address),
    ].join("\n")

    try {
      await navigator.clipboard.writeText(copyText.trim())
      toast({
        title: "Success",
        description: "Order details copied successfully",
      })
    } catch {
      toast({
        title: "Copy failed",
        description: "Could not copy details automatically. Please copy manually.",
        variant: "destructive",
      })
    }
  }

  const confirmRegenerateInvoice = async () => {
    if (!adminOrder) return

    setIsRegeneratingInvoice(true)
    setShowRegenerateInvoiceModal(false)
    
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'regenerate_invoice',
          author_id: 1, // TODO: Get from auth context
          author_name: 'Admin' // TODO: Get from auth context
        })
      })

      const result = await response.json()
      
      if (result.success) {
        // Update the order state with the new invoice information
        setAdminOrder(result.order)
        const enhancedOrder = convertToEnhancedOrder(result)
        setOrder(enhancedOrder)
        
        // Reload order data to get updated invoice information
        await loadOrder()
        
        toast({
          title: "Success",
          description: `Invoice regenerated successfully! New invoice: ${result.invoice?.invoiceId}`,
        })
      } else {
        toast({
          title: "Error",
          description: result.error || 'Failed to regenerate invoice',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Failed to regenerate invoice:', error)
      toast({
        title: "Error",
        description: "Failed to regenerate invoice",
        variant: "destructive",
      })
    } finally {
      setIsRegeneratingInvoice(false)
    }
  }

  const handleGenerateInvoice = () => {
    setShowGenerateInvoiceModal(true)
  }

  const confirmGenerateInvoice = async () => {
    if (!adminOrder) return

    setIsGeneratingInvoice(true)
    setShowGenerateInvoiceModal(false)
    
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_invoice',
          author_id: 1, // TODO: Get from auth context
          author_name: 'Admin' // TODO: Get from auth context
        })
      })

      const result = await response.json()
      
      if (result.success) {
        // Update the order state with the new invoice information
        setAdminOrder(result.order)
        const enhancedOrder = convertToEnhancedOrder(result)
        setOrder(enhancedOrder)
        
        // Reload order data to get updated invoice information
        await loadOrder()
        
        toast({
          title: "Success",
          description: `Invoice generated successfully! New invoice: ${result.invoice?.invoiceId}`,
        })
        // Open the Send Invoice modal after successful generation
        handleOpenSendInvoiceModal()
      } else {
        toast({
          title: "Error",
          description: result.error || 'Failed to generate invoice',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Failed to generate invoice:', error)
      toast({
        title: "Error",
        description: "Failed to generate invoice",
        variant: "destructive",
      })
    } finally {
      setIsGeneratingInvoice(false)
    }
  }

  const handleMarkInvoicePaid = async () => {
    if (!order?.invoice?.id || order.invoice.paymentStatus === "paid" || order.invoice.paymentStatus === "draft") {
      return
    }

    setIsMarkingInvoicePaid(true)
    try {
      const response = await fetch(`/api/admin/invoices/${order.invoice.id}/mark-paid`, {
        method: "POST",
        credentials: "include",
      })
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to mark invoice as paid")
      }

      // Update local UI immediately, then refresh from server
      setOrder((prev) =>
        prev?.invoice
          ? {
              ...prev,
              invoice: {
                ...prev.invoice,
                paymentStatus: "paid",
                paidDate: new Date().toISOString().split("T")[0],
              },
            }
          : prev
      )

      await loadOrder()
      toast({
        title: "Invoice marked as paid",
        description: result.message || "Invoice status updated to Paid",
      })
    } catch (error) {
      console.error("Failed to mark invoice as paid:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mark invoice as paid",
        variant: "destructive",
      })
    } finally {
      setIsMarkingInvoicePaid(false)
    }
  }

  const handleSyncZohoInvoice = async () => {
    if (!adminOrder || !order?.invoice || order.invoice.paymentStatus === "draft") return

    setIsSyncingZohoInvoice(true)
    setZohoSyncLogs(["Starting Zoho sync..."])
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sync_zoho_invoice",
          author_id: 1,
          author_name: "Admin",
        }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        if (Array.isArray(result?.sync?.logs) && result.sync.logs.length > 0) {
          setZohoSyncLogs(result.sync.logs)
        }
        throw new Error(result.error || "Failed to sync invoice to Zoho Books")
      }

      if (Array.isArray(result?.sync?.logs) && result.sync.logs.length > 0) {
        setZohoSyncLogs(result.sync.logs)
      }
      await loadOrder()
      toast({
        title: "Success",
        description: result.message || "Invoice synced to Zoho Books successfully",
      })
    } catch (error) {
      console.error("Failed to sync invoice to Zoho Books:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to sync invoice to Zoho Books",
        variant: "destructive",
      })
    } finally {
      setIsSyncingZohoInvoice(false)
    }
  }

  const handleSyncZohoPurchaseOrder = async () => {
    if (!adminOrder || adminOrder.zohoPurchaseOrderId) return

    setIsSyncingZohoPurchaseOrder(true)
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sync_zoho_purchase_order",
          author_id: 1,
          author_name: "Admin",
        }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.details || result.error || "Failed to sync purchase order to Zoho Books")
      }

      await loadOrder()
      toast({
        title: "Success",
        description: result.message || "Purchase order synced to Zoho Books successfully",
      })
    } catch (error) {
      console.error("Failed to sync purchase order to Zoho Books:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to sync purchase order to Zoho Books",
        variant: "destructive",
      })
    } finally {
      setIsSyncingZohoPurchaseOrder(false)
    }
  }

  const handleConfirmPickup = async () => {
    if (!order) return

    setIsConfirmingPickup(true)
    
    try {
      // Always store the current date/time as the actual pickup (never estimated dates)
      const { date, time } = getCurrentLocalDateTime()
      const combinedDateTime = `${date}T${time}:00`
      setPickupDate(date)
      setPickupTime(time)

      await handleStatusUpdate('in_transit', {
        tracking_data: {
          actual_pickup_date: combinedDateTime,
          admin_notes: `Vehicle picked up successfully on ${date} at ${time}. ${pickupNotes ? `Notes: ${pickupNotes}` : ''}`
        },
        notifyCustomer: notifyCustomerOnPickup,
        notifyCarrier: notifyCarrierOnPickup
      })

      setShowPickupModal(false)
      setShowPickupSuccess(true)
    } catch (error) {
      console.error('Failed to confirm pickup:', error)
      toast({
        title: "Error",
        description: "Failed to confirm pickup. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsConfirmingPickup(false)
    }
  }

  const handleConfirmDelivery = async () => {
    if (!order) return

    setIsConfirmingDelivery(true)
    
    try {
      // Always store the current date/time as the actual delivery (never estimated dates)
      const { date, time } = getCurrentLocalDateTime()
      const combinedDateTime = `${date}T${time}:00`
      setDeliveryDate(date)
      setDeliveryTime(time)

      await handleStatusUpdate('delivered', {
        tracking_data: {
          actual_delivery_date: combinedDateTime,
          admin_notes: `Vehicle delivered successfully on ${date} at ${time}. ${deliveryNotes ? `Notes: ${deliveryNotes}` : ''}`
        },
        notifyCustomer: notifyCustomerOnDelivery,
        notifyCarrier: notifyCarrierOnDelivery
      })

      setShowDeliveryModal(false)
      setShowDeliverySuccess(true)
    } catch (error) {
      console.error('Failed to confirm delivery:', error)
      toast({
        title: "Error",
        description: "Failed to confirm delivery. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsConfirmingDelivery(false)
    }
  }

  const handleCancelOrder = async () => {
    if (!order) return

    setIsCancellingOrder(true)
    
    try {
      await handleStatusUpdate('cancelled', {
        admin_notes: 'Order cancelled by admin',
        notifyCustomer: notifyCustomerOnCancel,
        notifyCarrier: notifyCarrierOnCancel
      })
      
      setShowCancelModal(false)
      
      toast({
        title: "Success",
        description: "Order has been cancelled successfully!",
      })
    } catch (error) {
      console.error('Failed to cancel order:', error)
      toast({
        title: "Error",
        description: "Failed to cancel order. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsCancellingOrder(false)
    }
  }

  const handleSendUpdate = async () => {
    if (!order) return

    try {
      const response = await fetch(`/api/admin/orders/${order.id}/send-update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: updateSubject,
          message: updateMessage,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        
        // Add internal note about the sent update
        const note = {
          id: Date.now().toString(),
          author: order.assignedVA || 'Admin User',
          content: result.skipped 
            ? `Status update skipped (already sent today): "${updateSubject}"` 
            : `Status update sent to customer (${result.messageId}): "${updateSubject}"`,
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
      } else {
        const error = await response.json()
        console.error('Failed to send status update:', error)
        // Show error message to user
        alert('Failed to send status update: ' + (error.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error sending status update:', error)
      alert('Failed to send status update. Please try again.')
    }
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

  const handleOpenSendInvoiceModal = () => {
    if (!order || !order.invoice) return

    // Set default email data for template #8 (Invoice Sent)
    const defaultEmailData = {
      to: [order.customer.email], // Convert to array format
      cc: [], // Support multiple CC emails as array
      subject: `Invoice – Order #${order.id}`,
      templateData: {
        customerName: order.customer.contact,
        orderId: order.id,
        vehicleDetails: `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}`,
        pickupAddress: order.route.pickup?.address || order.route.from,
        deliveryAddress: order.route.delivery?.address || order.route.to,
        amount: order.invoice.amountDue.toFixed(2),
        invoiceLink: `${process.env.NEXT_PUBLIC_BASE_URL}/invoices/${order.invoice.number}`
      }
    }

    setInvoiceEmailData(defaultEmailData)
    // console.log("inv===========>",invoiceEmailData)
    setShowSendInvoiceModal(true)
  }

  const handleSendInvoiceEmail = async () => {
    if (!order || !order.invoice) return

    setIsSendingInvoice(true)
    
    try {
      
      const response = await fetch('/api/admin/email/send-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: order.invoice.number,
          emailData: {
            to: invoiceEmailData.to,
            cc: invoiceEmailData.cc,
            subject: invoiceEmailData.subject,
            templateData: invoiceEmailData.templateData
          }
        })
      })

      const result = await response.json()
      
      if (result.success) {
        // Add internal note about the sent invoice
        const note = {
          id: Date.now().toString(),
          author: order.assignedVA || 'Admin User',
          content: `Invoice email sent to customer: "${invoiceEmailData.subject}"`,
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

        setShowSendInvoiceModal(false)
        
        toast({
          title: "Success",
          description: "Invoice email sent successfully!",
        })
      } else {
        throw new Error(result.error || 'Failed to send invoice email')
      }
    } catch (error) {
      console.error('Failed to send invoice email:', error)
      toast({
        title: "Error",
        description: "Failed to send invoice email. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingInvoice(false)
    }
  }

  const handleSendMissedPickupNotification = async () => {
    setIsSendingMissedPickupNotification(true)
    try {
      const response = await fetch(`/api/orders/${orderId}/send-missed-pickup-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: result.message || "Missed pickup notification sent to carrier successfully!",
        })
        
        // Reload order data to get updated internal notes
        await loadOrder()
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to send missed pickup notification.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Failed to send missed pickup notification:', error)
      toast({
        title: "Error",
        description: "Failed to send missed pickup notification. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingMissedPickupNotification(false)
    }
  }

  const handleSendMissedDeliveryNotification = async () => {
    setIsSendingMissedDeliveryNotification(true)
    try {
      const response = await fetch(`/api/orders/${orderId}/send-missed-delivery-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: result.message || "Missed delivery notification sent to carrier successfully!",
        })
        
        // Reload order data to get updated internal notes
        await loadOrder()
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to send missed delivery notification.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Failed to send missed delivery notification:', error)
      toast({
        title: "Error",
        description: "Failed to send missed delivery notification. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSendingMissedDeliveryNotification(false)
    }
  }

  const formatCurrency = (amount?: number) => {
    return amount ? `$${amount.toLocaleString()}` : 'Not set'
  }

  const formatDate = (dateString?: string) => {
    return dateString ? new Date(dateString).toLocaleString() : 'Not set'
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
              { label: "Orders", href: "/admin/orders" },
              { label: orderId, href: `/admin/orders/${orderId}` },
            ]}
          />

          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h1>
            <p className="text-gray-600 mb-6">The order you're looking for doesn't exist or has been removed.</p>
            <Link
              href="/admin/orders"
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Orders
            </Link>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const reassignableCarrierQuotes = getReassignableCarrierQuotes(order)
  const vehicleCount = adminOrder?.quote?.vehicles?.length || 1

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Orders", href: "/admin/orders" },
            { label: order.id, href: `/admin/orders/${order.id}` },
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
                  {order.priority?.toUpperCase() || 'MEDIUM'}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <div className="flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  <span className="hover:text-blue-600 cursor-pointer">
                    {order?.customer?.name}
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
                {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}{order.vehicle.type ? ` ${order.vehicle.type}` : ''}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {order.route.from} → {order.route.to}
                </span>
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="inline-flex items-center px-4 py-2 text-sm font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                onClick={handleCopyDetails}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Details
              </Button>
              <Link
                href="/admin/orders"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {/* <Tabs defaultValue="overview" className="space-y-4"> */}
          {/* <TabsList> */}
            {/* <TabsTrigger value="overview">Overview</TabsTrigger> */}
            {/* <TabsTrigger value="communication">Communication</TabsTrigger> */}
            {/* <TabsTrigger value="documents">Documents</TabsTrigger> */}
          {/* </TabsList> */}

          {/* <TabsContent value="overview" className="space-y-4"> */}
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
                            step.current
                              ? step.step === "Order Cancelled"
                                ? "bg-red-600 border-red-600 text-white"
                                : step.step === "Awaiting Pickup" && isPickupDateMissed(order)
                                  ? "text-white"
                                  : step.step === "In Transit" && isDeliveryDateMissed(order)
                                    ? "text-white"
                                    : "bg-blue-600 border-blue-600 text-white"
                              : step.completed
                                ? "bg-green-600 border-green-600 text-white"
                                : "bg-white border-gray-300 text-gray-400"
                          }`}
                          style={step.step === "Awaiting Pickup" && isPickupDateMissed(order) && step.current ? {
                            backgroundColor: '#f33e3e',
                            borderColor: '#fca5a5'
                          } : step.step === "In Transit" && isDeliveryDateMissed(order) && step.current ? {
                            backgroundColor: '#f33e3e',
                            borderColor: '#fca5a5'
                          } : {}}
                        >
                          {step.completed ? (
                            step.step === "Order Cancelled" ? <X className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                        </div>
                            {index < steps.length - 1 && (
                              <div
                                className={`w-0.5 h-8 mt-2 ${
                                  steps[index + 1].completed 
                                    ? "bg-green-600"
                                    : "bg-gray-300"
                                }`}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p
                              className={`text-sm font-medium ${
                                step.completed 
                                  ? (step.current 
                                      ? step.step === "Order Cancelled"
                                        ? "text-red-600"
                                        : step.step === "Awaiting Pickup" && isPickupDateMissed(order)
                                          ? ""
                                          : step.step === "In Transit" && isDeliveryDateMissed(order)
                                            ? ""
                                            : "text-blue-600"
                                      : "text-gray-900"
                                    ) 
                                  : step.step === "Awaiting Pickup" && isPickupDateMissed(order)
                                    ? ""
                                    : step.step === "In Transit" && isDeliveryDateMissed(order)
                                      ? ""
                                      : "text-gray-400"
                              }`}
                              style={step.step === "Awaiting Pickup" && isPickupDateMissed(order) ? {
                                color: '#f33e3e'
                              } : step.step === "In Transit" && isDeliveryDateMissed(order) ? {
                                color: '#f33e3e'
                              } : {}}
                            >
                              {step.step === "Awaiting Pickup" && adminOrder && getEstPickupDisplay(adminOrder).showOriginalAndUpdated
                                ? `${step.step} (late)`
                                : step.step === "Delivered" && adminOrder && getEstDeliveryDisplay(adminOrder).showOriginalAndUpdated
                                  ? `${step.step} (late)`
                                  : step.step}
                            </p>
                            {step.date && !(step.step === "Awaiting Pickup" && adminOrder && getEstPickupDisplay(adminOrder).showActual) && !(step.step === "Delivered" && adminOrder && getEstDeliveryDisplay(adminOrder).showActual) && (
                              <p className="text-xs text-gray-500 mt-1">
                                {step.date}
                                {step.time && ` at ${step.time}`}
                              </p>
                            )}
                            {step.step === "Awaiting Pickup" && adminOrder && (() => {
                              const pickupDisplay = getEstPickupDisplay(adminOrder)
                              if (!pickupDisplay.singleFormatted && !pickupDisplay.showActual) return null
                              return (
                                <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                                  {pickupDisplay.showOriginalAndUpdated && pickupDisplay.originalFormatted && (
                                    <p>Original est. pickup: {pickupDisplay.originalFormatted}</p>
                                  )}
                                  {pickupDisplay.showOriginalAndUpdated && pickupDisplay.updatedFormatted && (
                                    <p>Updated est. pickup: {pickupDisplay.updatedFormatted}</p>
                                  )}
                                  {!pickupDisplay.showOriginalAndUpdated && pickupDisplay.singleFormatted && (
                                    <p>Est. Pickup: {pickupDisplay.singleFormatted}{pickupDisplay.isLate ? ' (late)' : ''}</p>
                                  )}
                                  {pickupDisplay.showActual && pickupDisplay.actualFormatted && (
                                    <p>Actual pickup: {pickupDisplay.actualFormatted}{pickupDisplay.actualTime ? ` at ${pickupDisplay.actualTime}` : ''}</p>
                                  )}
                                </div>
                              )
                            })()}
                            {step.step === "In Transit" && adminOrder && order.status !== 'delivered' && (() => {
                              const deliveryDisplay = getEstDeliveryDisplay(adminOrder)
                              if (!deliveryDisplay.singleFormatted && !deliveryDisplay.showActual) return null
                              return (
                                <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                                  {deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.originalFormatted && (
                                    <p>Original est. delivery: {deliveryDisplay.originalFormatted}</p>
                                  )}
                                  {deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.updatedFormatted && (
                                    <p>Updated est. delivery: {deliveryDisplay.updatedFormatted}</p>
                                  )}
                                  {!deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.singleFormatted && (
                                    <p>Est. Delivery: {deliveryDisplay.singleFormatted}{deliveryDisplay.isLate ? ' (late)' : ''}</p>
                                  )}
                                </div>
                              )
                            })()}
                            {step.step === "Delivered" && adminOrder && order.status === 'delivered' && (() => {
                              const deliveryDisplay = getEstDeliveryDisplay(adminOrder)
                              if (!deliveryDisplay.singleFormatted && !deliveryDisplay.showActual) return null
                              return (
                                <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                                  {deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.originalFormatted && (
                                    <p>Original est. delivery: {deliveryDisplay.originalFormatted}</p>
                                  )}
                                  {deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.updatedFormatted && (
                                    <p>Updated est. delivery: {deliveryDisplay.updatedFormatted}</p>
                                  )}
                                  {!deliveryDisplay.showOriginalAndUpdated && deliveryDisplay.singleFormatted && !deliveryDisplay.showActual && (
                                    <p>Est. Delivery: {deliveryDisplay.singleFormatted}{deliveryDisplay.isLate ? ' (late)' : ''}</p>
                                  )}
                                  {deliveryDisplay.showActual && deliveryDisplay.actualFormatted && (
                                    <p>Actual delivery: {deliveryDisplay.actualFormatted}{deliveryDisplay.actualTime ? ` at ${deliveryDisplay.actualTime}` : ''}</p>
                                  )}
                                </div>
                              )
                            })()}
                            {step.step === "Dispatched" && adminOrder?.dispatch_instructions && (
                              <p className="text-xs text-gray-600 mt-1">{adminOrder.dispatch_instructions}</p>
                            )}
                            {step.step === "Awaiting Pickup" && (() => {
                              const followUpInfo = getLatestFollowUpMailInfo(order)
                              if (followUpInfo) {
                                const followUpType = followUpInfo.isAutomated ? 'Auto' : followUpInfo.isManual ? 'Manual' : 'Follow-up'
                                const isMissed = isPickupDateMissed(order)
                                
                                return (
                                  <div className="mt-1">
                                    {isMissed && (
                                      <p className="text-xs text-gray-500">
                                        Follow-up mail sent ({followUpType}) - {followUpInfo.timestamp}
                                      </p>
                                    )}
                                    <p className="text-xs text-gray-500">
                                      follow up mail: {followUpInfo.carrierName} ({followUpInfo.totalCount} times) - {followUpInfo.timestamp}
                                    </p>
                                  </div>
                                )
                              }
                              return null
                            })()}
                            {step.step === "In Transit" && (() => {
                              const followUpInfo = getLatestFollowUpMailInfo(order)
                              if (followUpInfo) {
                                const followUpType = followUpInfo.isAutomated ? 'Auto' : followUpInfo.isManual ? 'Manual' : 'Follow-up'
                                const isMissed = isDeliveryDateMissed(order)
                                
                                return (
                                  <div className="mt-1">
                                    {isMissed && (
                                      <p className="text-xs text-gray-500">
                                        Follow-up mail sent ({followUpType}) - {followUpInfo.timestamp}
                                      </p>
                                    )}
                                    <p className="text-xs text-gray-500">
                                      follow up mail: {followUpInfo.carrierName} ({followUpInfo.totalCount} times) - {followUpInfo.timestamp}
                                    </p>
                                  </div>
                                )
                              }
                              return null
                            })()}
                            {step.notes && <p className="text-xs text-gray-600 mt-1">{step.notes}</p>}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons Based on Status */}
                    <div className={`flex flex-wrap gap-2 mt-6 pt-4 border-t ${order.status === "cancelled" ? "hidden" : ""}`}>
                      {order.status === "order_received" && (
                        <>
                          <Button
                            onClick={() => {
                              setDispatchModalMode("dispatch")
                              setShowDispatchModal(true)
                            }}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Truck className="h-4 w-4 mr-2" />
                            Dispatch Order
                          </Button>
                          <Button
                            onClick={() => {
                              setNotifyCustomerOnCancel(false)
                              setNotifyCarrierOnCancel(false)
                              setShowCancelModal(true)
                            }}
                            size="sm"
                            variant="outline"
                            className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancel Order
                          </Button>
                        </>
                      )}
                      {order.status === "dispatched" && (
                        <>
                          {reassignableCarrierQuotes.length > 0 && (
                            <Button
                              onClick={() => {
                                setDispatchModalMode("reassign")
                                setShowDispatchModal(true)
                              }}
                              size="sm"
                              variant="outline"
                              disabled={isReassigningCarrier}
                              className="border-orange-300 text-orange-600 hover:bg-orange-50 hover:border-orange-400"
                            >
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Reassign Carrier
                            </Button>
                          )}
                          <Button
                            onClick={() => {
                              updateModalStates()
                              setNotifyCustomerOnPickup(false)
                              setNotifyCarrierOnPickup(false)
                              setShowPickupModal(true)
                            }}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Confirm Pickup
                          </Button>
                        </>
                      )}
                      {order.status === "in_transit" && (
                        <Button
                          onClick={() => {
                            updateModalStates()
                            setNotifyCustomerOnDelivery(true)
                            setNotifyCarrierOnDelivery(false)
                            setShowDeliveryModal(true)
                          }}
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
                            {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}{order.vehicle.type ? ` ${order.vehicle.type}` : ''}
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
                        <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                        {editingSection === "vehicle" ? (
                          <Input
                            value={editValues.type || ""}
                            onChange={(e) => setEditValues({ ...editValues, type: e.target.value })}
                            onKeyDown={handleKeyDown}
                            placeholder="e.g. SUV, Truck, Sedan"
                          />
                        ) : (
                          <p className="text-sm text-gray-900">{order.vehicle.type || "—"}</p>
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
                        {/* <Badge variant="outline" className="text-xs">
                          {order.route.distance}
                        </Badge> */}
                         <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing("route")}
                          className="opacity-0 group-hover:opacity-100 transition-opacity edit-button"
                        >
                          <Edit className="h-4 w-4 text-gray-400" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowMap(!showMap)}
                          className="bg-transparent"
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
                          pickupAddress={`${order.route.pickup?.address || ''}, ${order.route.from || ''}`}
                          deliveryAddress={`${order.route.delivery?.address || ''}, ${order.route.to || ''}`}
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
                            onChange={(value) => setEditValues({ ...editValues, pickupAddress: value })}
                            className="w-full"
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
                          <GoogleMapsAutocomplete
                            id="delivery-address"
                            label=""
                            placeholder="Delivery address"
                            value={editValues.deliveryAddress || ""}
                            onChange={(value) => setEditValues({ ...editValues, deliveryAddress: value })}
                            className="w-full"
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
                              {getDeliveryLabel(order.status, order.status === 'delivered' || !!order.actualDeliveryDate)}: {order.route.delivery?.date}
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
                        {adminOrder?.dispatch_instructions && (
                          <div className="col-span-full">
                            <p className="text-sm font-medium text-gray-500">Dispatch Instructions</p>
                            <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <p className="text-sm text-blue-900 whitespace-pre-wrap">{adminOrder.dispatch_instructions}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}


                <OrderDocuments
                  orderId={orderId}
                  showUploadButton={true}
                  onUpload={() => {
                    // Refresh order data if needed
                      loadOrder()
                    }}
                />

                                <ActivityTimelineCard
                                  formIdPrefix={`order-${orderId}-activity`}
                                  items={orderActivityTimelineItems}
                                  onAddNote={handleAddOrderTimelineNote}
                                  isSubmitting={isAddingTimelineNote}
                                  textareaPlaceholder="Write a note about this order…"
                                  emptyMessage={
                                    <>
                                      No activity yet. Use <span className="font-semibold text-[#001F3F]">Add note</span>{" "}
                                      above or record order actions to build this timeline.
                                    </>
                                  }
                                />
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

                      {/* Carrier Cost and Margin - Show from selected quote if available, otherwise from order, or default to first carrier for pending orders */}
                      {(order.carrierCost || order.quote?.selectedCarrierQuoteId || order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) && (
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
                              <div className="text-gray-900 font-semibold">
                                {(() => {
                                  let totalCarrierCost = 0;
                                  // If order has carrier cost, use it
                                  if (order.carrierCost) {
                                    totalCarrierCost = order.carrierCost;
                                  }
                                  // Otherwise, get from selected carrier quote
                                  else if (order.quote?.selectedCarrierQuoteId && order.quote?.carrierQuotes) {
                                    const selectedQuote = order.quote.carrierQuotes.find(
                                      (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                                                 q.id === order.quote.selectedCarrierQuoteId
                                    );
                                    if (selectedQuote?.carrierAmount) {
                                      totalCarrierCost = selectedQuote.carrierAmount;
                                    }
                                  }
                                  // Use cheapest carrier as fallback
                                  else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
                                    const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                                      const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                                      const currentPrice = Number(current.carrierAmount) || 0;
                                      return currentPrice < cheapestPrice ? current : cheapest;
                                    });
                                    if (cheapestQuote?.carrierAmount) {
                                      totalCarrierCost = cheapestQuote.carrierAmount;
                                    }
                                  }
                                  
                                  // Calculate vehicle count from available pricing data

                                  const customerPrice = order.customerPrice || 0;
                                  
                                  // For this specific case: if customerPrice is 25000 and carrierCost is 500,
                                  // this indicates 2 vehicles
                                  // if (customerPrice === 25000 && Number(totalCarrierCost) === 500) {
                                  //   vehicleCount = 2;
                                  // }
                                  
                                  let vehicleCount = adminOrder.quote?.vehicles?.length || 1;
                                  const perVehicleCost = (totalCarrierCost / vehicleCount).toFixed(2);
                                  
                                  // if (vehicleCount > 1) {
                                  //   const perVehicleCost = Math.round(totalCarrierCost / vehicleCount);
                                  //   return (
                                  //     <div>
                                  //       <div>${totalCarrierCost.toLocaleString()}</div>
                                  //       <div className="text-sm text-gray-600">
                                  //         (${perVehicleCost.toLocaleString()} per vehicle)
                                  //       </div>
                                  //     </div>
                                  //   );
                                  // } else {
                                  //   return <div>${totalCarrierCost.toLocaleString()}</div>;
                                  // }
                                  return <div>${perVehicleCost.toLocaleString()}</div>;
                                })()}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Margin</p>
                            <div className="text-green-600 font-semibold">
                              {(() => {
                                const customerPrice = order.customerPrice || 0;
                                let carrierCost = 0;
                                let vehicleCount = adminOrder.quote?.vehicles?.length || 1;
                                // Get carrier cost from order or selected quote
                                let perVehicleCarrierCost = 0;
                                if (order.carrierCost) {
                                  carrierCost = order.carrierCost;
                                  perVehicleCarrierCost = Math.round(carrierCost / vehicleCount);
                                } else if (order.quote?.selectedCarrierQuoteId && order.quote?.carrierQuotes) {
                                  const selectedQuote = order.quote.carrierQuotes.find(
                                    (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                                               q.id === order.quote.selectedCarrierQuoteId
                                  );
                                  if (selectedQuote?.carrierAmount) {
                                    carrierCost = selectedQuote.carrierAmount;
                                    perVehicleCarrierCost = Math.round(carrierCost / vehicleCount);
                                  }
                                }
                                // Use cheapest carrier as fallback
                                else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
                                  const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                                    const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                                    const currentPrice = Number(current.carrierAmount) || 0;
                                    return currentPrice < cheapestPrice ? current : cheapest;
                                  });
                                  if (cheapestQuote?.carrierAmount) {
                                    carrierCost = cheapestQuote.carrierAmount;
                                    perVehicleCarrierCost = Math.round(carrierCost / vehicleCount);
                                  }
                                }

                                if (customerPrice > 0 && perVehicleCarrierCost > 0) {
                                  const totalMargin = customerPrice - perVehicleCarrierCost;
                                  const marginPercent = ((totalMargin / customerPrice) * 100).toFixed(2);
                                  
                                  // Use same vehicle count calculation as carrier cost
                                  const customerPriceForMargin = customerPrice;
            
                                  return <div>${totalMargin.toLocaleString()} ({marginPercent}%)</div>;
                                }
                                return order.margin ? `$${order.margin.toLocaleString()} (${order.marginPercent}%)` : "--";
                              })()}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-500">
                            {getPickupLabel(order.status, !!order.actualPickupDate)}
                          </p>
                          {editingSection === "summary" ? (
                            <div className="space-y-2">
                            <Input
                              type="date"
                              value={editValues.pickupDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, pickupDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                              className="w-full"
                            />
                              {/* Show time input only for actual pickup dates */}
                              {order.actualPickupDate && (
                                <Input
                                  type="time"
                                  value={editValues.pickupTime || ""}
                                  onChange={(e) => setEditValues({ ...editValues, pickupTime: e.target.value })}
                                  onKeyDown={handleKeyDown}
                                  className="w-full"
                                  placeholder="Time (optional)"
                                />
                              )}
                            </div>
                          ) : (
                            <p className="text-gray-900">
                              {(() => {
                                // Show actual pickup date if available (after dispatch)
                                if (order.actualPickupDate) {
                                  return order.actualPickupDate;
                                }
                                // Show dispatched pickup date if available
                                if (order.pickupDate) {
                                  return order.pickupDate;
                                }
                                // Show estimated pickup date based on transit days (before dispatch)
                                if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
                                  // Get transit days from selected carrier or cheapest carrier
                                  let transitDaysString = '';
                                  
                                  if (order.quote?.selectedCarrierQuoteId) {
                                    const selectedQuote = order.quote.carrierQuotes.find(
                                      (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                                                 q.id === order.quote.selectedCarrierQuoteId
                                    );
                                    transitDaysString = selectedQuote?.transitDays || '';
                                  } else {
                                    // Use cheapest carrier
                                    const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                                      const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                                      const currentPrice = Number(current.carrierAmount) || 0;
                                      return currentPrice < cheapestPrice ? current : cheapest;
                                    });
                                    transitDaysString = cheapestQuote?.transitDays || '';
                                  }
                                  
                                  if (transitDaysString) {
                                    const estimatedDates = calculateEstimatedDates(transitDaysString);
                                    const date = new Date(estimatedDates.pickupDate);
                                    return date.toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric'
                                    });
                                  }
                                }
                                return "--";
                              })()}
                              {order.actualPickupTime && ` at ${order.actualPickupTime}`}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-500">
                            {getDeliveryLabel(order.status, order.status === 'delivered' || !!order.actualDeliveryDate)}
                          </p>
                          {editingSection === "summary" ? (
                            <div className="space-y-2">
                            <Input
                              type="date"
                              value={editValues.deliveryDate || ""}
                              onChange={(e) => setEditValues({ ...editValues, deliveryDate: e.target.value })}
                              onKeyDown={handleKeyDown}
                              className="w-full"
                            />
                              {/* Show time input only for actual delivery dates */}
                              {order.actualDeliveryDate && (
                                <Input
                                  type="time"
                                  value={editValues.deliveryTime || ""}
                                  onChange={(e) => setEditValues({ ...editValues, deliveryTime: e.target.value })}
                                  onKeyDown={handleKeyDown}
                                  className="w-full"
                                  placeholder="Time (optional)"
                                />
                              )}
                            </div>
                          ) : (
                            <p className="text-gray-900">
                              {(() => {
                                // Show actual delivery date if available (after delivery)
                                if (order.actualDeliveryDate) {
                                  return order.actualDeliveryDate;
                                }
                                // Show dispatched delivery date if available
                                if (order.deliveryDate) {
                                  return order.deliveryDate;
                                }
                                // Show estimated delivery date based on transit days (before dispatch)
                                if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
                                  // Get transit days from selected carrier or cheapest carrier
                                  let transitDaysString = '';
                                  
                                  if (order.quote?.selectedCarrierQuoteId) {
                                    const selectedQuote = order.quote.carrierQuotes.find(
                                      (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || 
                                                 q.id === order.quote.selectedCarrierQuoteId
                                    );
                                    transitDaysString = selectedQuote?.transitDays || '';
                                  } else {
                                    // Use cheapest carrier
                                    const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
                                      const cheapestPrice = Number(cheapest.carrierAmount) || 0;
                                      const currentPrice = Number(current.carrierAmount) || 0;
                                      return currentPrice < cheapestPrice ? current : cheapest;
                                    });
                                    transitDaysString = cheapestQuote?.transitDays || '';
                                  }
                                  
                                  if (transitDaysString) {
                                    const estimatedDates = calculateEstimatedDates(transitDaysString);
                                    const date = new Date(estimatedDates.deliveryDate);
                                    return date.toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric'
                                    });
                                  }
                                }
                                return "--";
                              })()}
                              {order.actualDeliveryTime && ` at ${order.actualDeliveryTime}`}
                            </p>
                          )}
                        </div>
                      </div>

                      {editingSection === "summary" && (
                        <div className="flex gap-2 mt-4 pt-4 border-t">
                          <Button 
                            onClick={saveEditing} 
                            size="sm" 
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={isLoading}
                          >
                            {isLoading ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border border-white border-t-transparent mr-2"></div>
                                Saving...
                              </>
                            ) : (
                              "Save"
                            )}
                          </Button>
                          <Button 
                            onClick={cancelEditing} 
                            size="sm" 
                            variant="outline"
                            disabled={isLoading}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}

                      {/* Missed Pickup Alert Button */}
                      {isPickupDateMissed(order) && (
                        <div className="mt-4 pt-4 border-t border-orange-200">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full border-orange-300 text-orange-700 hover:bg-orange-50 hover:border-orange-400"
                            onClick={handleSendMissedPickupNotification}
                            disabled={isSendingMissedPickupNotification}
                          >
                            {isSendingMissedPickupNotification ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border border-orange-300 border-t-transparent mr-2"></div>
                                Sending Notification...
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-4 w-4 mr-2" />
                                Pickup Date Missed - Notify Carrier
                              </>
                            )}
                          </Button>
                        </div>
                      )}

                      {/* Missed Delivery Alert Button */}
                      {isDeliveryDateMissed(order) && (
                        <div className="mt-4 pt-4 border-t border-red-200">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400"
                            onClick={handleSendMissedDeliveryNotification}
                            disabled={isSendingMissedDeliveryNotification}
                          >
                            {isSendingMissedDeliveryNotification ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border border-red-300 border-t-transparent mr-2"></div>
                                Sending Notification...
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-4 w-4 mr-2" />
                                Delivery Date Missed - Notify Carrier
                              </>
                            )}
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
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Company</p>
                        <p className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer">
                          {order.customer.name}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Contact Person</p>
                        <p className="text-sm text-gray-900">{order.customer.contact}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-500">Phone</p>
                          <p className="text-sm text-gray-900">{order.customer.phone}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => (window.location.href = `tel:${order.customer.phone}`)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Phone className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-500">Email</p>
                          <p className="text-sm text-gray-900">{order.customer.email}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => (window.location.href = `mailto:${order.customer.email}`)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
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
                            className={`text-sm ${order.invoice.paymentStatus === "draft" ? "text-orange-600" : "text-blue-600 hover:text-blue-800 cursor-pointer"}`}
                            onClick={() => {
                              if (order.invoice?.paymentStatus !== "draft" && order.invoice?.id) {
                                setInvoiceIdForPopup(String(order.invoice.id))
                                setShowInvoicePopup(true)
                              }
                            }}
                          >
                            {order.invoice.number}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">Status:</span>
                          <Badge className={`${order.invoice.paymentStatus === "draft" ? "bg-orange-100 text-orange-800" : getPaymentStatusColor(order.invoice.paymentStatus)} text-xs px-2 py-1`}>
                            {order.invoice.paymentStatus === "draft"
                              ? "Draft"
                              : order.invoice.paymentStatus === "paid"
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

                        {adminOrder?.zohoPurchaseOrderId ? (
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-500">Zoho PO Id:</span>
                            <span className="text-sm font-medium text-gray-900">{adminOrder.zohoPurchaseOrderId}</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-500">Zoho PO:</span>
                            <span className="text-sm text-orange-600">Not synced</span>
                          </div>
                        )}

                        {/* Invoice Actions */}
                        <div className="flex flex-wrap gap-2 pt-3 border-t">
                          {order.invoice.paymentStatus === "draft" && (
                            <Button
                              size="sm"
                              onClick={handleGenerateInvoice}
                              disabled={isGeneratingInvoice}
                              className="flex-1 bg-green-600 hover:bg-green-700"
                            >
                              {isGeneratingInvoice ? (
                                <Loader className="h-4 w-4 mr-2 animate-spin" />
                              ) : (
                                <FileText className="h-4 w-4 mr-2" />
                              )}
                              {isGeneratingInvoice ? "Generating..." : "Generate Invoice"}
                            </Button>
                          )}
                          {/* Send Invoice action moved to Quick Actions */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (order.invoice?.id) {
                                setInvoiceIdForPopup(String(order.invoice.id))
                                setInvoicePopupIsDraft(order.invoice.paymentStatus === "draft")
                                setShowInvoicePopup(true)
                              }
                            }}
                            className="bg-transparent"
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            View
                          </Button>
                          {order.invoice.paymentStatus !== "paid" &&
                            order.invoice.paymentStatus !== "draft" && (
                              <Button
                                size="sm"
                                onClick={handleMarkInvoicePaid}
                                disabled={isMarkingInvoicePaid}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                {isMarkingInvoicePaid ? (
                                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                )}
                                {isMarkingInvoicePaid ? "Updating..." : "Mark Invoice Paid"}
                              </Button>
                            )}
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
                      {/* View Quote Quick Action */}
                      {(adminOrder?.quote_id || order?.quoteId) && (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={() => {
                            const quoteId = adminOrder?.quote_id || order?.quoteId
                            if (quoteId) {
                              router.push(`/admin/quotes/${quoteId}`)
                            } else {
                              toast({
                                title: "No Quote Found",
                                description: "No associated quote found for this order",
                                variant: "destructive",
                              })
                            }
                          }}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          View Quote
                        </Button>
                      )}
                      
                      <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => setShowSendUpdateModal(true)}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Send Update
                      </Button>
                      {order.invoice && order.invoice.paymentStatus !== 'draft' ? (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={handleOpenSendInvoiceModal}
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Send Invoice to Customer
                        </Button>
                      ) : null}
                      {!adminOrder?.zohoPurchaseOrderId ? (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={handleSyncZohoPurchaseOrder}
                          disabled={isSyncingZohoPurchaseOrder}
                        >
                          {isSyncingZohoPurchaseOrder ? (
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                          )}
                          {isSyncingZohoPurchaseOrder ? "Syncing PO..." : "Sync PO to Zoho"}
                        </Button>
                      ) : null}
                      {false && order.invoice && order.invoice.paymentStatus !== "draft" ? (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={handleSyncZohoInvoice}
                          disabled={isSyncingZohoInvoice}
                        >
                          {isSyncingZohoInvoice ? (
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                          )}
                          {isSyncingZohoInvoice ? "Syncing Zoho Invoice..." : "Sync Invoice to Zoho Books"}
                        </Button>
                      ) : null}
                      {zohoSyncLogs.length > 0 ? (
                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                          <p className="text-xs font-semibold text-gray-700 mb-2">Zoho sync logs</p>
                          <div className="max-h-40 overflow-y-auto space-y-1">
                            {zohoSyncLogs.map((line, idx) => (
                              <p
                                key={`${idx}-${line.slice(0, 40)}`}
                                className="text-[11px] leading-4 text-gray-600 font-mono break-words"
                              >
                                {line}
                              </p>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {/* <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => setShowEmailCustomerModal(true)}
                      >
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Email Customer
                      </Button> */}
                      {order.status !== 'order_received' && (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={() => {
                            const phoneNumber = order.carrier?.contactPhone;
                            if (phoneNumber && phoneNumber.trim() !== '') {
                              // Format phone number for click-to-call
                              const formattedNumber = formatPhoneForCall(phoneNumber);
                              // Use RCAdapter.clickToCall if available, otherwise fallback to tel: link
                              if (typeof window !== 'undefined' && (window as any).RCAdapter?.clickToCall) {
                                (window as any).RCAdapter.clickToCall(formattedNumber, true);
                              }
                            } else {
                              // Show message when no phone number is available
                              toast({
                                title: "No Phone Number",
                                description: "No phone number available for this carrier",
                                variant: "destructive",
                              });
                            }
                          }}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          Contact Carrier
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        className="w-full justify-start bg-transparent"
                        onClick={() => {
                          if (adminOrder?.invoices && adminOrder.invoices.length > 0) {
                            setInvoiceIdForPopup(adminOrder.invoices[0].invoiceId)
                            setShowInvoicePopup(true)
                          } else if (order.invoice?.id) {
                            setInvoiceIdForPopup(String(order.invoice.id))
                            setShowInvoicePopup(true)
                          } else {
                            toast({
                              title: "No Invoice",
                              description: "No invoice found for this order",
                              variant: "destructive",
                            })
                          }
                        }}
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        View Invoice
                      </Button>
                      {/* Regenerate Invoice Button - only visible when invoice exists */}
                      {(adminOrder?.invoices && adminOrder.invoices.length > 0) || order?.invoice?.id ? (
                        <Button
                          variant="outline"
                          className="w-full justify-start bg-transparent"
                          onClick={handleRegenerateInvoice}
                          disabled={isRegeneratingInvoice}
                        >
                          {isRegeneratingInvoice ? (
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                          )}
                          {isRegeneratingInvoice ? 'Regenerating...' : 'Regenerate Invoice'}
                        </Button>
                      ) : null}
                      {/* <Button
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
                      </Button> */}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          {/* </TabsContent> */}

          {/* <TabsContent value="communication" className="space-y-4"> */}
            {/* <Card>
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
            </Card> */}
          {/* </TabsContent> */}

          {/* <TabsContent value="documents" className="space-y-4"> */}
            {/* <OrderDocuments
              orderId={orderId}
              showUploadButton={true}
              onUpload={() => {
                // Refresh order data if needed
                loadOrder()
              }}
            /> */}
          {/* </TabsContent> */}
        {/* </Tabs> */}

        {/* Dispatch Modal */}
        <DispatchInterfaceModal
          isOpen={showDispatchModal}
          mode={dispatchModalMode}
          onClose={() => setShowDispatchModal(false)}
          onDispatch={handleDispatch}
          onReassign={handleReassignCarrier}
          order={order}
          adminOrder={adminOrder}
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
                    readOnly
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-gray-500 mt-1">Recorded as the current date when you confirm</p>
                </div>
                <div>
                  <Label htmlFor="pickupTime">Pickup Time</Label>
                  <Input
                    id="pickupTime"
                    type="time"
                    value={pickupTime}
                    readOnly
                    className="bg-gray-50"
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
                
                {/* Email Notification Controls */}
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Email Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCustomerOnPickup"
                        checked={notifyCustomerOnPickup}
                        onChange={(e) => setNotifyCustomerOnPickup(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCustomerOnPickup" className="text-sm font-normal">
                        Send pickup notification to customer
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCarrierOnPickup"
                        checked={notifyCarrierOnPickup}
                        onChange={(e) => setNotifyCarrierOnPickup(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCarrierOnPickup" className="text-sm font-normal">
                        Notify assigned carrier
                      </Label>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowPickupModal(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleConfirmPickup} 
                    className="bg-green-600 hover:bg-green-700"
                    disabled={isConfirmingPickup}
                  >
                    {isConfirmingPickup ? (
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    {isConfirmingPickup ? "Confirming..." : "Confirm Pickup"}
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
                    readOnly
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-gray-500 mt-1">Recorded as the current date when you confirm</p>
                </div>
                <div>
                  <Label htmlFor="deliveryTime">Delivery Time</Label>
                  <Input
                    id="deliveryTime"
                    type="time"
                    value={deliveryTime}
                    readOnly
                    className="bg-gray-50"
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
                
                {/* Email Notification Controls */}
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Email Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCustomerOnDelivery"
                        checked={notifyCustomerOnDelivery}
                        onChange={(e) => setNotifyCustomerOnDelivery(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCustomerOnDelivery" className="text-sm font-normal">
                        Send delivery confirmation to customer
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCarrierOnDelivery"
                        checked={notifyCarrierOnDelivery}
                        onChange={(e) => setNotifyCarrierOnDelivery(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCarrierOnDelivery" className="text-sm font-normal">
                        Notify assigned carrier
                      </Label>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowDeliveryModal(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleConfirmDelivery} 
                    className="bg-green-600 hover:bg-green-700"
                    disabled={isConfirmingDelivery}
                  >
                    {isConfirmingDelivery ? (
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    {isConfirmingDelivery ? "Confirming..." : "Confirm Delivery"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Order Confirmation Modal */}
        {showCancelModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Cancel Order</h3>
              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <X className="h-5 w-5 text-red-600 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-red-900">Warning</h4>
                      <p className="text-sm text-red-800 mt-1">
                        This action will cancel the order and may trigger refund processes. This action cannot be undone.
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Email Notification Controls */}
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Email Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCustomerOnCancel"
                        checked={notifyCustomerOnCancel}
                        onChange={(e) => setNotifyCustomerOnCancel(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCustomerOnCancel" className="text-sm font-normal">
                        Send cancellation notice to customer
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="notifyCarrierOnCancel"
                        checked={notifyCarrierOnCancel}
                        onChange={(e) => setNotifyCarrierOnCancel(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="notifyCarrierOnCancel" className="text-sm font-normal">
                        Notify assigned carrier
                      </Label>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowCancelModal(false)}>
                    Keep Order
                  </Button>
                  <Button 
                    onClick={handleCancelOrder} 
                    className="bg-red-600 hover:bg-red-700"
                    disabled={isCancellingOrder}
                  >
                    {isCancellingOrder ? (
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <X className="h-4 w-4 mr-2" />
                    )}
                    {isCancellingOrder ? "Cancelling..." : "Cancel Order"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Communication Modals - Simplified versions */}
        {showSendUpdateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Send Status Update</h3>
              <div className="space-y-4">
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

        {showContactCarrierModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Carrier</h3>
              <div className="space-y-4">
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

        <InvoiceViewPopup
          isOpen={showInvoicePopup}
          onClose={() => {
            setShowInvoicePopup(false)
            setInvoiceIdForPopup(null)
            setInvoicePopupIsDraft(false)
          }}
          invoiceId={invoiceIdForPopup}
          isDraft={invoicePopupIsDraft}
        />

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

        {/* Send Invoice Modal */}

        <Dialog open={showSendInvoiceModal} onOpenChange={setShowSendInvoiceModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Send Invoice to Customer</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex flex-col gap-4">
                <div>
                  <Label htmlFor="invoiceTo">To</Label>
                  <div className="border rounded-md p-2 min-h-[40px] flex flex-wrap gap-2 items-center focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
                    {/* To Chips */}
                    {Array.isArray(invoiceEmailData.to) && invoiceEmailData.to.map((email, index) => (
                      <div key={index} className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm">
                        <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                          {email.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-blue-700 font-medium">{email}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const newTo = invoiceEmailData.to.filter((_, i) => i !== index)
                            setInvoiceEmailData({ ...invoiceEmailData, to: newTo })
                          }}
                          className="text-blue-400 hover:text-blue-600 ml-1 hover:bg-blue-100 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    {/* User selection dropdown */}
                    <div className="relative">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 border border-dashed border-gray-300"
                        onClick={() => setShowUserDropdown(showUserDropdown === 'to' ? null : 'to')}
                      >
                        <User className="h-4 w-4 mr-1" />
                        Add User
                        <ChevronDown className="h-3 w-3 ml-1" />
                      </Button>

                      {showUserDropdown === 'to' && (
                        <Card className="absolute z-50 w-80 mt-1 max-h-80 overflow-hidden shadow-lg border" data-dropdown>
                          <CardContent className="p-0">
                            {/* Search Input */}
                            <div className="p-3 border-b bg-gray-50">
                              <div className="relative">
                                <User className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                                <Input
                                  placeholder="Search users..."
                                  className="pl-8 text-sm"
                                  autoFocus
                                />
                              </div>
                            </div>

                            {/* Results */}
                            <div className="max-h-60 overflow-y-auto">
                              {isLoadingUsers ? (
                                <div className="flex items-center justify-center p-4">
                                  <Loader className="h-4 w-4 animate-spin mr-2" />
                                  <span className="text-sm text-gray-500">Loading users...</span>
                                </div>
                              ) : availableUsers.length > 0 ? (
                                <>
                                  {availableUsers.map((user) => {
                                    const currentTo = Array.isArray(invoiceEmailData.to) ? invoiceEmailData.to : []
                                    const isAlreadySelected = currentTo.includes(user.email)

                                    return (
                                      <div
                                        key={user.id}
                                        className={`p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0 ${
                                          isAlreadySelected ? 'bg-blue-50 opacity-75' : ''
                                        }`}
                                        onClick={() => {
                                          if (!isAlreadySelected) {
                                            const newTo = [...currentTo, user.email]
                                            setInvoiceEmailData({ ...invoiceEmailData, to: newTo })
                                          }
                                          setShowUserDropdown(null)
                                        }}
                                      >
                                        <div className="flex items-start justify-between">
                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center space-x-2 mb-1">
                                              <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                              <p className="text-sm font-medium text-gray-900 truncate">
                                                {user.name}
                                              </p>
                                              {isAlreadySelected && (
                                                <Check className="h-4 w-4 text-blue-500 flex-shrink-0" />
                                              )}
                                            </div>

                                            <div className="flex items-center space-x-2">
                                              <Mail className="h-3 w-3 text-gray-400" />
                                              <p className="text-xs text-gray-500 truncate">
                                                {user.email}
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </>
                              ) : (
                                <div className="flex items-center justify-center p-4">
                                  <span className="text-sm text-gray-500">No users found</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>

                    {/* Manual input field */}
                    <input
                      id="invoiceTo"
                      type="email"
                      className="flex-1 min-w-[200px] border-none outline-none bg-transparent text-sm placeholder-gray-400"
                      placeholder={Array.isArray(invoiceEmailData.to) && invoiceEmailData.to.length > 0 ? "" : "customer@example.com"}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
                          e.preventDefault()
                          const value = e.currentTarget.value.trim()
                          if (value && value.includes('@')) {
                            const currentTo = Array.isArray(invoiceEmailData.to) ? invoiceEmailData.to : []
                            if (!currentTo.includes(value)) {
                              const newTo = [...currentTo, value]
                              setInvoiceEmailData({ ...invoiceEmailData, to: newTo })
                            }
                            e.currentTarget.value = ''
                          }
                        }
                      }}
                      onBlur={(e) => {
                        const value = e.target.value.trim()
                        if (value && value.includes('@')) {
                          const currentTo = Array.isArray(invoiceEmailData.to) ? invoiceEmailData.to : []
                          if (!currentTo.includes(value)) {
                            const newTo = [...currentTo, value]
                            setInvoiceEmailData({ ...invoiceEmailData, to: newTo })
                          }
                          e.target.value = ''
                        }
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Use "Add User" to select from company users, or type email addresses manually
                  </p>
                </div>
                <div>
                  <Label htmlFor="invoiceCc">CC (Optional)</Label>
                  <div className="border rounded-md p-2 min-h-[40px] flex flex-wrap gap-2 items-center focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
                    {/* CC Chips */}
                    {Array.isArray(invoiceEmailData.cc) && invoiceEmailData.cc.map((email, index) => (
                      <div key={index} className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm">
                        <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                          {email.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-blue-700 font-medium">{email}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const newCc = invoiceEmailData.cc.filter((_, i) => i !== index)
                            setInvoiceEmailData({ ...invoiceEmailData, cc: newCc })
                          }}
                          className="text-blue-400 hover:text-blue-600 ml-1 hover:bg-blue-100 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    
                    {/* User selection dropdown */}
                    <div className="relative">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 border border-dashed border-gray-300"
                        onClick={() => setShowUserDropdown(showUserDropdown === 'cc' ? null : 'cc')}
                      >
                        <User className="h-4 w-4 mr-1" />
                        Add User
                        <ChevronDown className="h-3 w-3 ml-1" />
                      </Button>
                      
                      {showUserDropdown === 'cc' && (
                        <Card className="absolute z-50 w-80 mt-1 max-h-80 overflow-hidden shadow-lg border" data-dropdown>
                          <CardContent className="p-0">
                            {/* Search Input */}
                            <div className="p-3 border-b bg-gray-50">
                              <div className="relative">
                                <User className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                                <Input
                                  placeholder="Search users..."
                                  className="pl-8 text-sm"
                                  autoFocus
                                />
                              </div>
                            </div>

                            {/* Results */}
                            <div className="max-h-60 overflow-y-auto">
                              {isLoadingUsers ? (
                                <div className="flex items-center justify-center p-4">
                                  <Loader className="h-4 w-4 animate-spin mr-2" />
                                  <span className="text-sm text-gray-500">Loading users...</span>
                                </div>
                              ) : availableUsers.length > 0 ? (
                                <>
                                  {availableUsers.map((user) => {
                                    const currentCc = Array.isArray(invoiceEmailData.cc) ? invoiceEmailData.cc : []
                                    const isAlreadySelected = currentCc.includes(user.email)
                                    
                                    return (
                                      <div
                                        key={user.id}
                                        className={`p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0 ${
                                          isAlreadySelected ? 'bg-blue-50 opacity-75' : ''
                                        }`}
                                        onClick={() => {
                                          if (!isAlreadySelected) {
                                            const newCc = [...currentCc, user.email]
                                            setInvoiceEmailData({ ...invoiceEmailData, cc: newCc })
                                          }
                                          setShowUserDropdown(null)
                                        }}
                                      >
                                      <div className="flex items-start justify-between">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center space-x-2 mb-1">
                                            <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                            <p className="text-sm font-medium text-gray-900 truncate">
                                              {user.name}
                                            </p>
                                            {isAlreadySelected && (
                                              <Check className="h-4 w-4 text-blue-500 flex-shrink-0" />
                                            )}
                                          </div>
                                          
                                          <div className="flex items-center space-x-2">
                                            <Mail className="h-3 w-3 text-gray-400" />
                                            <p className="text-xs text-gray-500 truncate">
                                              {user.email}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    )
                                  })}
                                </>
                              ) : (
                                <div className="flex items-center justify-center p-4">
                                  <span className="text-sm text-gray-500">No users found</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                    
                    {/* Manual input field */}
                    <input
                      id="invoiceCc"
                      type="email"
                      className="flex-1 min-w-[200px] border-none outline-none bg-transparent text-sm placeholder-gray-400"
                      placeholder={Array.isArray(invoiceEmailData.cc) && invoiceEmailData.cc.length > 0 ? "" : "cc1@example.com, cc2@example.com"}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
                          e.preventDefault()
                          const value = e.currentTarget.value.trim()
                          if (value && value.includes('@')) {
                            const currentCc = Array.isArray(invoiceEmailData.cc) ? invoiceEmailData.cc : []
                            if (!currentCc.includes(value)) {
                              const newCc = [...currentCc, value]
                              setInvoiceEmailData({ ...invoiceEmailData, cc: newCc })
                            }
                            e.currentTarget.value = ''
                          }
                        }
                      }}
                      onBlur={(e) => {
                        const value = e.target.value.trim()
                        if (value && value.includes('@')) {
                          const currentCc = Array.isArray(invoiceEmailData.cc) ? invoiceEmailData.cc : []
                          if (!currentCc.includes(value)) {
                            const newCc = [...currentCc, value]
                            setInvoiceEmailData({ ...invoiceEmailData, cc: newCc })
                          }
                          e.target.value = ''
                        }
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Use "Add User" to select from company users, or type email addresses manually
                  </p>
                </div>
              </div>
              <div>
                <Label htmlFor="invoiceSubject">Subject</Label>
                <Input
                  id="invoiceSubject"
                  value={invoiceEmailData.subject}
                  onChange={(e) => setInvoiceEmailData({ ...invoiceEmailData, subject: e.target.value })}
                  placeholder="Invoice – Order #ORD-001"
                />
              </div>
                <div>
                  <Label htmlFor="invoiceContent">Email Content (Preview)</Label>
                  <div className="border rounded-md p-4 bg-gray-50 text-sm">
                    <p><strong>To:</strong> {invoiceEmailData.templateData?.customerName}</p>
                    <p><strong>Vehicle:</strong> {invoiceEmailData.templateData?.vehicleDetails}</p>
                    <p><strong>Pickup:</strong> {invoiceEmailData.templateData?.pickupAddress}</p>
                    <p><strong>Delivery:</strong> {invoiceEmailData.templateData?.deliveryAddress}</p>
                    <p><strong>Amount:</strong> ${invoiceEmailData.templateData?.amount}</p>
                    <p><strong>Invoice Link:</strong> {invoiceEmailData.templateData?.invoiceLink}</p>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    This email will be sent using template #8 with the above data.
                  </p>
                </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowSendInvoiceModal(false)}
                  disabled={isSendingInvoice}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendInvoiceEmail}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isSendingInvoice}
                >
                  {isSendingInvoice ? (
                    <>
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Email
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Invoice Regeneration Confirmation Modal */}
        <ConfirmationDialog
          isOpen={showRegenerateInvoiceModal}
          onClose={() => setShowRegenerateInvoiceModal(false)}
          onConfirm={confirmRegenerateInvoice}
          title="Regenerate Invoice"
          description="This action will void all existing invoices for this order and create a new invoice. This cannot be undone. Are you sure you want to continue?"
          confirmText="Regenerate Invoice"
          variant="warning"
          isLoading={isRegeneratingInvoice}
        />

        {/* Invoice Generation Confirmation Modal */}
        <ConfirmationDialog
          isOpen={showGenerateInvoiceModal}
          onClose={() => setShowGenerateInvoiceModal(false)}
          onConfirm={confirmGenerateInvoice}
          title="Generate Invoice"
          description="This will create a new invoice for this order. Are you sure you want to proceed?"
          confirmText="Generate Invoice"
          variant="info"
          isLoading={isGeneratingInvoice}
        />

        {/* Change Customer Modal */}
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
                Reassign this order&apos;s customer contact. This updates the organization and contact
                on the quote, all related orders, and their invoices — no other data is changed.
              </p>
              {order && (
                <div className="rounded-md border bg-gray-50 p-3 text-sm">
                  <p className="font-medium text-gray-700">Current customer</p>
                  <p className="text-gray-900">{order.customer.name}</p>
                  <p className="text-gray-600">{order.customer.contact}</p>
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
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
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