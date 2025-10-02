"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { useQuotePolling } from "@/hooks/use-polling"
import Link from "next/link"
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getQuote, transformQuoteForUI, acceptQuote, rejectQuote } from "@/lib/api/quotes"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import BillingAddressModal from "@/components/modals/billing-address-modal"
import { useAuth } from "@/contexts/auth-context"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Plus,
  Eye,
  MessageCircle,
  Download,
  Package,
  Phone,
  Mail,
  Map,
  FileText,
  AlertTriangle,
  RefreshCw,
  X,
  Loader,
} from "lucide-react"
import { getQuoteExpirationStatus } from "@/lib/utils/quote-expiration"
import GoogleMapsRoute from "@/components/ui/google-maps-route"
import QuoteAttachments from "@/components/quotes/quote-attachments"
import QuoteDocuments from "@/components/quotes/quote-documents"
import { formatDate, formatTimelineTime,formatDateTime } from "@/lib/utils/date-time"

interface Quote {
  id: string
  route: {
    from: string
    to: string
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
      notes: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
      notes: string
    }
    pickupAddress: string
    pickupCity: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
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
  }
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_cancelled" | "quote_expired"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  generatedOrderIds?: string[]
  specialInstructions?: string
  expiresIn?: string
  isUrgent?: boolean
  isExpired?: boolean
}

// Sample data - in real app this would come from API
const sampleQuoteData: Record<string, Quote> = {
  "QT-2025-001234": {
    id: "QT-2025-001234",
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      pickup: {
        address: "123 Main St, Toronto, ON M5V 3A8",
        date: "",
        contact: "John Smith",
        phone: "(416) 555-0123",
        notes: "Call ahead for pickup"
      },
      delivery: {
        address: "456 Oak Ave, Vancouver, BC V6B 1A1",
        date: "",
        contact: "Jane Doe",
        phone: "(604) 555-0456",
        notes: "Leave with doorman"
      },
      pickupAddress: "123 Main St",
      pickupCity: "Toronto",
      pickupState: "ON",
      pickupZip: "M5V 3A8",
      deliveryAddress: "456 Oak Ave",
      deliveryCity: "Vancouver",
      deliveryState: "BC",
      deliveryZip: "V6B 1A1",
    },
    vehicles: [
      {
        id: "1",
        year: "2023",
        make: "Honda",
        model: "Civic",
        vin: "1HGBH41JXMN109186",
        condition: "running",
        transportType: "open",
      },
      {
        id: "2",
        year: "2022",
        make: "Toyota",
        model: "Camry",
        vin: "4T1C11AK8NU123456",
        condition: "running",
        transportType: "open",
      },
    ],
    status: "quote_requested",
    statusLabel: "Awaiting Quote",
    requestDate: "2025-01-10",
    specialInstructions: "Handle with care - luxury vehicle"
  },
  "QT-2025-001235": {
    id: "QT-2025-001235",
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      pickup: {
        address: "789 Rue Saint-Denis, Montreal, QC H2X 3L4",
        date: "2025-01-18",
        contact: "Pierre Dubois",
        phone: "(514) 555-0789",
        notes: "Business hours only"
      },
      delivery: {
        address: "321 17th Ave SW, Calgary, AB T2S 0A1",
        date: "2025-01-25",
        contact: "Sarah Wilson",
        phone: "(403) 555-0321",
        notes: "Contact before delivery"
      },
      pickupAddress: "789 Rue Saint-Denis",
      pickupCity: "Montreal",
      pickupState: "QC",
      pickupZip: "H2X 3L4",
      deliveryAddress: "321 17th Ave SW",
      deliveryCity: "Calgary",
      deliveryState: "AB",
      deliveryZip: "T2S 0A1",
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
    pricing: {
      pricePerVehicle: 1850,
      totalPrice: 1850,
      validUntil: "2025-01-17",
    },
    status: "quote_sent",
    statusLabel: "Quote Ready",
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    specialInstructions: "Enclosed transport required"
  },
  "QTE-20250703-0018": {
    id: "QTE-20250703-0018",
    route: {
      from: "New York, NY",
      to: "New York, NY",
      pickup: {
        address: "123 William St, New York",
        date: "2025-07-05",
        contact: "Michael Johnson",
        phone: "(212) 555-0123",
        notes: "Weekend pickup available"
      },
      delivery: {
        address: "233 Broadway, New York",
        date: "2025-07-06",
        contact: "Sarah Davis",
        phone: "(212) 555-0456",
        notes: "Office hours delivery"
      },
      pickupAddress: "123 William St",
      pickupCity: "New York",
      pickupState: "NY",
      pickupZip: "10038",
      deliveryAddress: "233 Broadway",
      deliveryCity: "New York",
      deliveryState: "NY",
      deliveryZip: "10007",
    },
    vehicles: [
      {
        id: "1",
        year: "2021",
        make: "Tesla",
        model: "Model 3",
        vin: "5YJ3E1EA5JF123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 450,
      totalPrice: 450,
      validUntil: "2025-07-10",
    },
    status: "quote_sent",
    statusLabel: "Quote Ready",
    requestDate: "2025-07-03",
    responseDate: "2025-07-03",
    specialInstructions: "White glove service requested"
  },
}

const getStatusColor = (status: string, isExpired?: boolean, isUrgent?: boolean) => {
  // Override with expired styling if quote is expired
  if (isExpired || status === "quote_expired") {
    return "bg-red-100 text-red-800 border-red-200"
  }
  
  // Show urgent styling if quote is urgent but not expired
  if (isUrgent) {
    return "bg-orange-100 text-orange-800 border-orange-200"
  }
  
  switch (status) {
    case "quote_requested":
      return "bg-orange-100 text-orange-800"
    case "quote_sent":
      return "bg-blue-100 text-blue-800"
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

const getCustomStatusLabel = (status: string, hasQuote: boolean, isExpired?: boolean) => {
  if (isExpired || status === "quote_expired") {
    return "Expired"
  }
  
  if (status === "quote_requested" || (status === "quote_sent" && !hasQuote)) {
    return "Requested"
  }
  
  switch (status) {
    case "quote_sent":
      return "Ready"
    case "quote_accepted":
      return "Accepted"
    case "quote_rejected":
      return "Rejected"
    case "quote_cancelled":
      return "Cancelled"
    default:
      return "Requested"
  }
}

export default function QuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { user, refreshUser } = useAuth()
  const [emptyApiCallCount, setEmptyApiCallCount] = useState(0)
  const quoteId = params?.quoteId as string
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [isCancellingQuote, setIsCancellingQuote] = useState(false)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [showPDFPreview, setShowPDFPreview] = useState(false)
  const [pdfProgress, setPdfProgress] = useState(0)
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [showBillingAddressModal, setShowBillingAddressModal] = useState(false)
  const [userProfile, setUserProfile] = useState<any>(null)

  // Prevent hydration mismatch by only calculating expiration on client
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  useEffect(() => {
    setIsClient(true)
    
    intervalRef.current = setInterval(() => {
      setEmptyApiCallCount(prev => prev + 1)
    }, 5000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Fetch user profile data
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) return
      
      try {
        const response = await fetch('/api/profile/me', {
          method: 'GET',
          credentials: 'include',
        })
        
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.user) {
            setUserProfile(data.user)
          }
        }
      } catch (error) {
        console.error('Failed to fetch user profile:', error)
      }
    }

    fetchUserProfile()
  }, [user])

  // Initial fetch with fallback to sample data
  useEffect(() => {
    const fetchQuote = async () => {
      if(emptyApiCallCount == 0) {
        setIsLoading(true)
      }
      try {
        const backendQuote = await getQuote(quoteId)
        if (backendQuote) {
          const transformedQuote = transformQuoteForUI(backendQuote)
          setQuote(transformedQuote)
        } else {
          // Fallback to sample data if quote not found in API
          console.log("🔍 Quote not found in API, using sample data for:", quoteId)
          const quoteData = sampleQuoteData[quoteId]
          console.log("📄 Sample quote data:", quoteData)
          if (quoteData) {
            console.log("📍 Quote addresses - Pickup:", quoteData.route.pickup.address, "Delivery:", quoteData.route.delivery.address)
          }
          setQuote(quoteData || null)
        }
      } catch (error) {
        console.error('Failed to fetch quote:', error)
        // Fallback to sample data on error
        console.log("🔍 Error fallback - using sample data for:", quoteId)
        const quoteData = sampleQuoteData[quoteId]
        console.log("📄 Error fallback quote data:", quoteData)
        if (quoteData) {
          console.log("📍 Error fallback addresses - Pickup:", quoteData.route.pickup.address, "Delivery:", quoteData.route.delivery.address)
        }
        setQuote(quoteData || null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchQuote()
  }, [quoteId, emptyApiCallCount])

  
  const handleBack = () => {
    router.push("/quotes")
  }

  const handleAcceptQuote = async () => {
    // Check if user has billing address
    if (!userProfile?.billingAddress || !isValidBillingAddress(userProfile.billingAddress)) {
      setShowBillingAddressModal(true)
      return
    }

    // Proceed with quote acceptance
    await proceedWithQuoteAcceptance()
  }

  const isValidBillingAddress = (billingAddress: any): boolean => {
    if (!billingAddress) return false
    
    return !!(
      billingAddress.fullName?.trim() &&
      billingAddress.address?.trim() &&
      billingAddress.city?.trim() &&
      billingAddress.province?.trim() &&
      billingAddress.postalCode?.trim()
    )
  }

  const proceedWithQuoteAcceptance = async () => {
    setIsAcceptingQuote(true)
    try {
      const result = await acceptQuote(quoteId)
      if (result) {
        alert("Quote accepted! Individual orders have been created for each vehicle.")
        router.push("/orders")
      } else {
        alert("Failed to accept quote. Please try again.")
      }
    } catch (error) {
      console.error('Error accepting quote:', error)
      alert("Failed to accept quote. Please try again.")
    } finally {
      setIsAcceptingQuote(false)
    }
  }

  const handleSaveBillingAddress = async (billingAddress: any) => {
    try {
      const response = await fetch('/api/profile/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          billingAddress
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          // Update local user profile state
          setUserProfile((prev: any) => ({
            ...prev,
            billingAddress
          }))
          
          // Refresh user context
          await refreshUser()
          
          // Note: Modal will close and quote acceptance will continue automatically
        } else {
          throw new Error(data.error || 'Failed to save billing address')
        }
      } else {
        throw new Error('Failed to save billing address')
      }
    } catch (error) {
      console.error('Error saving billing address:', error)
      // Don't show alert here - let the modal handle error display
      throw error
    }
  }

  const handleDeclineQuote = async () => {
    setIsDecliningQuote(true)
    try {
      const result = await rejectQuote(quoteId)
      if (result) {
        alert("Quote declined. We'll work on getting you a better offer.")
        router.push("/quotes")
      } else {
        alert("Failed to decline quote. Please try again.")
      }
    } catch (error) {
      console.error('Error declining quote:', error)
      alert("Failed to decline quote. Please try again.")
    } finally {
      setIsDecliningQuote(false)
    }
  }

  const handleCancelQuote = async () => {
    console.log('🔍 [Customer UI] Starting quote cancellation for quoteId:', quoteId)
    setIsCancellingQuote(true)
    try {
      console.log('🔍 [Customer UI] Sending PATCH request to /api/quotes/' + quoteId)
      const response = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'cancelled'
        })
      })

      console.log('🔍 [Customer UI] Response status:', response.status)
      const result = await response.json()
      console.log('🔍 [Customer UI] Response data:', result)
      
      if (result.success && result.quote) {
        console.log('🔍 [Customer UI] Success! Quote status:', result.quote.status)
        setQuote(result.quote)
        alert('Quote has been cancelled successfully!')
        router.push("/quotes")
      } else {
        console.log('🔍 [Customer UI] Error in response:', result.error)
        throw new Error(result.error || 'Failed to cancel quote')
      }
    } catch (error) {
      console.error('🔍 [Customer UI] Failed to cancel quote:', error)
      alert('Failed to cancel quote. Please try again.')
    } finally {
      setIsCancellingQuote(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!quote) return;

    setIsGeneratingPDF(true);
    setPdfProgress(0);

    try {
      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setPdfProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      await new Promise(resolve => setTimeout(resolve, 300)); // Brief delay for UX

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;
      let y = 20;

      // Colors
      const primaryColor: [number, number, number] = [37, 99, 235]; // Blue-600
      const grayColor: [number, number, number] = [107, 114, 128]; // Gray-500
      const lightGrayColor: [number, number, number] = [243, 244, 246]; // Gray-100

      // Professional Header with Company Branding
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageWidth, 35, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('TRANSPORT QUOTE', 15, 20);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Quote #${quote.id}`, 15, 28);
      
      // Company Logo Area (placeholder)
      doc.setFillColor(255, 255, 255);
      doc.rect(pageWidth - 65, 8, 50, 20, 'F');
      doc.setTextColor(...primaryColor);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Central Fleet', pageWidth - 62, 18);
      doc.setFontSize(8);
      doc.text('PROFESSIONAL TRANSPORT', pageWidth - 62, 22);

      y = 50;

      // Quote Information Box
      doc.setFillColor(...lightGrayColor);
      doc.rect(15, y, pageWidth - 30, 25, 'F');
      doc.setDrawColor(...grayColor);
      doc.rect(15, y, pageWidth - 30, 25, 'S');

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Quote Details', 20, y + 8);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Issue Date: ${new Date().toLocaleDateString()}`, 20, y + 15);
      doc.text(`Status: ${getCustomStatusLabel(quote.status, !!quote.pricing)}`, 20, y + 20);
      
      if (quote.pricing?.validUntil) {
        doc.text(`Valid Until: ${formatDateTime(quote.pricing.validUntil)}`, 120, y + 15);
      }
      doc.text(`Vehicles: ${quote.vehicles.length}`, 120, y + 20);

      y += 35;

      // Route Section with Visual Enhancement
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...primaryColor);
      doc.text('ROUTE INFORMATION', 15, y);
      y += 8;

      // Pickup Section
      doc.setFillColor(34, 197, 94); // Green
      doc.rect(15, y, 4, 35, 'F');
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('PICKUP LOCATION', 25, y + 8);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(quote.route.pickup.address, 25, y + 15);
      doc.text(`Contact: ${quote.route.pickup.contact}`, 25, y + 22);
      doc.text(`Phone: ${quote.route.pickup.phone}`, 25, y + 29);

      y += 45;

      // Delivery Section  
      doc.setFillColor(239, 68, 68); // Red
      doc.rect(15, y, 4, 35, 'F');
      
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('DELIVERY LOCATION', 25, y + 8);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(quote.route.delivery.address, 25, y + 15);
      doc.text(`Contact: ${quote.route.delivery.contact}`, 25, y + 22);
      doc.text(`Phone: ${quote.route.delivery.phone}`, 25, y + 29);

      y += 50;

      // Enhanced Vehicle Table
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...primaryColor);
      doc.text('VEHICLE DETAILS', 15, y);
      y += 10;

      const tableColumns = ["#", "Year", "Make", "Model", "VIN", "Condition", "Transport"];
      const tableRows = quote.vehicles.map((vehicle, index) => [
        (index + 1).toString(),
        vehicle.year,
        vehicle.make,
        vehicle.model,
        vehicle.vin,
        vehicle.condition.toUpperCase(),
        vehicle.transportType.toUpperCase()
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableRows,
        startY: y,
        theme: 'grid',
        headStyles: { 
          fillColor: primaryColor,
          textColor: [255, 255, 255],
          fontSize: 9,
          fontStyle: 'bold'
        },
        bodyStyles: { 
          fontSize: 8,
          textColor: [0, 0, 0]
        },
        alternateRowStyles: { 
          fillColor: lightGrayColor 
        },
        columnStyles: {
          0: { cellWidth: 15, halign: 'center' },
          1: { cellWidth: 20, halign: 'center' },
          2: { cellWidth: 25 },
          3: { cellWidth: 25 },
          4: { cellWidth: 45, fontSize: 7 },
          5: { cellWidth: 25, halign: 'center' },
          6: { cellWidth: 25, halign: 'center' }
        }
      });

      y = (doc as any).lastAutoTable.finalY + 20;

      // Enhanced Pricing Section
      if (quote.pricing) {
        // Pricing Box
        doc.setFillColor(...lightGrayColor);
        doc.rect(pageWidth - 85, y, 70, 45, 'F');
        doc.setDrawColor(...primaryColor);
        doc.setLineWidth(1);
        doc.rect(pageWidth - 85, y, 70, 45, 'S');

        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('PRICING SUMMARY', pageWidth - 80, y + 10);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        
        // Price per vehicle
        doc.text('Price per Vehicle:', pageWidth - 80, y + 20);
        doc.text(`$${quote.pricing.pricePerVehicle.toLocaleString()}`, pageWidth - 25, y + 20, { align: 'right' });

        // Total with emphasis
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('TOTAL AMOUNT:', pageWidth - 80, y + 30);
        doc.setTextColor(...primaryColor);
        doc.setFontSize(14);
        doc.text(`$${quote.pricing.totalPrice.toLocaleString()}`, pageWidth - 25, y + 30, { align: 'right' });

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(`Valid until: ${formatDateTime(quote.pricing.validUntil)}`, pageWidth - 80, y + 38);
      }

      // Professional Footer
      doc.setFillColor(...primaryColor);
      doc.rect(0, pageHeight - 25, pageWidth, 25, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Central Fleet Transportation Services', 15, pageHeight - 15);
      doc.text('📧 contact@centralfleet.com | 📞 (555) 123-4567', 15, pageHeight - 8);
      
      doc.text('Thank you for choosing Central Fleet!', pageWidth - 15, pageHeight - 15, { align: 'right' });
      doc.text('This quote is subject to terms and conditions.', pageWidth - 15, pageHeight - 8, { align: 'right' });

      clearInterval(progressInterval);
      setPdfProgress(100);

      // Small delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 300));

      doc.save(`Central-Fleet-Quote-${quote.id}.pdf`);

      // Show success notification
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 4000);

    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgress(0);
    }
  };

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
            <Link
              href="/quotes"
              className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quotes
            </Link>
          </div>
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

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                {(() => {
                  const expirationStatus = isClient && quote.pricing?.validUntil 
                    ? getQuoteExpirationStatus(quote.pricing.validUntil, quote.status)
                    : null
                  return (
                    <Badge className={`${getStatusColor(quote.status, isClient ? expirationStatus?.isExpired : false, isClient ? expirationStatus?.isUrgent : false)} text-sm px-3 py-1`}>
                      {getCustomStatusLabel(quote.status, !!quote.pricing, isClient ? expirationStatus?.isExpired : false)}
                    </Badge>
                  )
                })()}
              </div>
              <p className="text-lg text-gray-700 mb-1">
                {quote.vehicles.length === 1
                  ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                  : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
              </p>
              <p className="text-sm text-gray-500">
                Quote Date: {formatDateTime(quote.requestDate)}
                {quote.responseDate && ` • Responded: ${formatDateTime(quote.responseDate)}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/quotes"
                className="inline-flex items-center px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Link>
              
              {/* Regenerate Quote Button - Only show for expired quotes */}
              {isClient && quote.pricing?.validUntil && (() => {
                const expirationStatus = getQuoteExpirationStatus(quote.pricing.validUntil, quote.status)
                return expirationStatus?.isExpired ? (
                  <Button 
                    variant="outline" 
                    onClick={() => router.push(`/quote-request/regenerate/${quoteId}`)}
                    className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate Quote
                  </Button>
                ) : null
              })()}
              
              <Button 
                variant="outline" 
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="relative overflow-hidden"
              >
                {isGeneratingPDF ? (
                  <>
                    <div className="absolute inset-0 bg-blue-600 transition-all duration-300" 
                         style={{ width: `${pdfProgress}%` }}>
                    </div>
                    <div className="relative flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Generating PDF... {pdfProgress}%
                    </div>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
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
                  {[
                    { id: "quote_requested", label: "Quote Requested", completed: true, date: quote.requestDate },
                    {
                      id: "quote_sent",
                      label: "Quote Ready", // Changed from "Quote Sent"
                      completed: !!quote.responseDate,
                      date: quote.responseDate,
                      current: quote.status === "quote_sent",
                    },
                    {
                      id: "quote_response",
                      label: "Quote Response",
                      completed: !!(quote.acceptedDate || quote.rejectedDate),
                      date: quote.acceptedDate || quote.rejectedDate,
                      current: quote.status === "quote_accepted" || quote.status === "quote_rejected",
                    },
                    // Only show cancelled step if quote is actually cancelled
                    ...(quote.status === "quote_cancelled" ? [{
                      id: "quote_cancelled",
                      label: "Quote Cancelled",
                      completed: true,
                      date: quote.updatedAt,
                      current: true,
                      cancelled: true,
                    }] : []),
                  ].map((step, index, steps) => (
                    <div key={step.id} className="flex items-start">
                      <div className="flex flex-col items-center mr-4">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                            step.cancelled
                              ? "bg-red-600 border-red-600 text-white"
                              : step.completed
                                ? step.current
                                  ? "bg-blue-600 border-blue-600 text-white"
                                  : "bg-green-600 border-green-600 text-white"
                                : "bg-white border-gray-300 text-gray-400"
                          }`}
                        >
                          {step.cancelled ? <X className="h-4 w-4" /> : step.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`w-0.5 h-8 mt-2 ${
                              steps[index + 1].cancelled 
                                ? "bg-red-600" 
                                : steps[index + 1].completed 
                                  ? "bg-green-600" 
                                  : "bg-gray-300"
                            }`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <p
                          className={`text-sm font-medium ${
                            step.cancelled
                              ? "text-red-700"
                              : step.completed
                                ? (step.current ? "text-blue-600" : "text-gray-900")
                                : "text-gray-400"
                          }`}
                        >
                          {step.label}
                        </p>
                        {step.date && <p className="text-xs text-gray-500 mt-1">{formatDate(step.date)}</p>}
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
                  // Single vehicle display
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
                  // Multiple vehicles display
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
            <Card className="group">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center text-lg">
                    <MapPin className="h-5 w-5 mr-2" />
                    Route Information
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {/* <Badge variant="outline" className="text-xs">
                      {quote.route.distance || "Distance TBD"}
                    </Badge> */}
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
                    <GoogleMapsRoute
                      pickupAddress={`${quote.route.pickup.address || ''}, ${quote.route.from || ''}`}
                      deliveryAddress={`${quote.route.delivery.address || ''}, ${quote.route.to || ''}`}
                      height="400px"
                    />
                  </div>
                )}

                <div className="border-l-4 border-green-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <div className="text-sm text-gray-600 mb-2">
                    {quote.route.pickupAddress && quote.route.pickupCity ? (
                      <p>{quote.route.pickupAddress}, {quote.route.pickupCity}, {quote.route.pickupState} {quote.route.pickupZip}</p>
                    ) : (
                      <p>{quote.route.pickup.address}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    {quote.route.pickup.date && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-2" />
                        Pickup Date: {quote.route.pickup.date}
                      </div>
                    )}
                    <div className="flex items-center text-sm text-gray-500">
                      <Phone className="h-4 w-4 mr-2" />
                      Contact: {quote.route.pickup.contact} - {quote.route.pickup.phone}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <FileText className="h-4 w-4 mr-2" />
                      Notes: {quote.route.pickup.notes}
                    </div>
                  </div>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                  <div className="text-sm text-gray-600 mb-2">
                    {quote.route.deliveryAddress && quote.route.deliveryCity ? (
                      <p>{quote.route.deliveryAddress}, {quote.route.deliveryCity}, {quote.route.deliveryState} {quote.route.deliveryZip}</p>
                    ) : (
                      <p>{quote.route.delivery.address}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    {quote.route.delivery.date && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-2" />
                        Delivery Date: {quote.route.delivery.date}
                      </div>
                    )}
                    <div className="flex items-center text-sm text-gray-500">
                      <Phone className="h-4 w-4 mr-2" />
                      Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <FileText className="h-4 w-4 mr-2" />
                      Notes: {quote.route.delivery.notes}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Special Instructions */}
            {quote.specialInstructions && quote.specialInstructions !== 'No special instructions' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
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
              quoteId={quoteId} 
              showUploadButton={true}
              onUpload={() => {
                // Refresh quote data if needed
                // Quote data will be refreshed automatically
              }}
            />

            {/* Quote Attachments */}
            <QuoteAttachments quoteId={quoteId} />

          </div>

          {/* Right Column - Actions & Info */}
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
                {quote.status === "quote_requested" ? (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-orange-600" />
                      <span className="text-sm font-medium text-orange-900">Processing Quote</span>
                    </div>
                    <p className="text-sm text-orange-700">Expected response: 2-4 hours</p>
                  </div>
                ) : quote.pricing ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Total Amount:</span>
                      <span className="text-xl font-bold text-gray-900">
                        ${quote.pricing.totalPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Valid Until:</span>
                      <span className="text-sm text-gray-900">
                        {quote.pricing.validUntil ? formatDateTime(quote.pricing.validUntil) : 'No expiry set'}
                      </span>
                    </div>
                    {isClient && (() => {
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
                    })()}
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Per Vehicle:</span>
                      <span className="text-sm text-gray-900">${quote.pricing.pricePerVehicle.toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500">Quote amount pending</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            {["quote_sent", "quote_requested"].includes(quote.status) && (
              <Card>
                <CardHeader>
                  <CardTitle>Quote Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {quote.status === "quote_sent" && (
                    <Button
                    onClick={handleAcceptQuote}
                    disabled={isAcceptingQuote}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {isAcceptingQuote ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept Quote
                      </>
                    )}
                  </Button>
                  )}
                  {quote.status === "quote_sent" && (
                  <Button
                    variant="outline"
                    onClick={handleDeclineQuote}
                    disabled={isDecliningQuote}
                    className="w-full bg-transparent"
                  >
                    {isDecliningQuote ? "Declining..." : "Decline Quote"}
                  </Button>
                  )}
                  <Button
                    variant="destructive"
                    onClick={handleCancelQuote}
                    disabled={isCancellingQuote}
                    className="w-full bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCancellingQuote ? (
                      <>
                        <Loader className="h-4 w-4 mr-2 animate-spin" />
                        Cancelling...
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4 mr-2" />
                        Cancel Quote
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start bg-transparent hover:bg-blue-50 hover:border-blue-200"
                  onClick={() => {
                    // The global chatbot will be opened from the floating button
                    // This button provides additional access point in the quick actions
                    const chatButton = document.querySelector('[title="Open Chat Support"]') as HTMLButtonElement
                    if (chatButton) {
                      chatButton.click()
                    }
                  }}
                >
                  <MessageCircle className="h-4 w-4 mr-2 text-blue-600" />
                  Chat Support
                </Button>

                {quote.status !== "quote_requested" && (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start bg-transparent"
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF}
                  >
                    {isGeneratingPDF ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-400 border-t-transparent mr-2"></div>
                        Generating PDF...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Download Quote
                      </>
                    )}
                  </Button>
                )}

                {quote.status !== "quote_requested" && (
                  <Button variant="outline" className="w-full justify-start bg-transparent">
                    <Mail className="h-4 w-4 mr-2" />
                    Share Quote Details
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Additional Actions */}
            {quote.status === "quote_accepted" && (
              <Card>
                <CardContent className="pt-6">
                  <Link
                    href={`/orders?quote=${quoteId}`}
                    className="inline-flex items-center justify-center w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Generated Orders
                  </Link>
                </CardContent>
              </Card>
            )}

            {quote.status === "quote_rejected" && (
              <Card>
                <CardContent className="pt-6">
                  <Link
                    href="/quote-request"
                    className="inline-flex items-center justify-center w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Request New Quote
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Success Toast Notification */}
        {showSuccessToast && (
          <div className="fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center">
            <CheckCircle className="h-5 w-5 mr-2" />
            <div>
              <p className="font-medium">PDF Generated Successfully!</p>
              <p className="text-sm text-green-100">Your quote has been downloaded</p>
            </div>
          </div>
        )}

        {/* Billing Address Modal */}
        <BillingAddressModal
          isOpen={showBillingAddressModal}
          onClose={() => setShowBillingAddressModal(false)}
          onSave={handleSaveBillingAddress}
          onSuccess={proceedWithQuoteAcceptance}
          initialAddress={{
            fullName: userProfile ? `${userProfile.firstName || ""} ${userProfile.lastName || ""}`.trim() : "",
            address: userProfile?.address || "",
            city: "",
            province: "",
            postalCode: "",
            country: "Canada"
          }}
        />
      </div>
    </DashboardLayout>
  )
}
