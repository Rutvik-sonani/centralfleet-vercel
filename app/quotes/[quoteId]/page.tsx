"use client"

import { useState, useEffect } from "react"
import { useMobileOptimizations } from "@/hooks/use-mobile"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getQuote, transformQuoteForUI, acceptQuote, rejectQuote } from "@/lib/api/quotes"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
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
} from "lucide-react"
import RouteMap from "@/components/ui/route-map"
import QuoteAttachments from "@/components/quotes/quote-attachments"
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
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  generatedOrderIds?: string[]
  specialInstructions?: string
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

const getStatusColor = (status: string) => {
  switch (status) {
    case "quote_requested":
      return "bg-orange-100 text-orange-800"
    case "quote_sent":
      return "bg-blue-100 text-blue-800"
    case "quote_accepted":
      return "bg-green-100 text-green-800"
    case "quote_rejected":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getCustomStatusLabel = (status: string, hasQuote: boolean) => {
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
    default:
      return "Requested"
  }
}

export default function QuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.quoteId as string
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [showPDFPreview, setShowPDFPreview] = useState(false)
  const [pdfProgress, setPdfProgress] = useState(0)
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(true)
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
  }, [quoteId])

  const handleBack = () => {
    router.push("/quotes")
  }

  const handleAcceptQuote = async () => {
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
      const primaryColor = [37, 99, 235]; // Blue-600
      const grayColor = [107, 114, 128]; // Gray-500
      const lightGrayColor = [243, 244, 246]; // Gray-100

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
        <div className="space-y-4 md:space-y-6 p-1">
          <div className="animate-pulse">
            <div className="h-6 md:h-8 bg-gray-200 rounded w-48 md:w-64 mb-3 md:mb-4"></div>
            <div className="h-24 md:h-32 bg-gray-200 rounded mb-4 md:mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              <div className="lg:col-span-2 space-y-3 md:space-y-4">
                <div className="h-32 md:h-48 bg-gray-200 rounded"></div>
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-3 md:space-y-4">
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
                <div className="h-20 md:h-24 bg-gray-200 rounded"></div>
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
        <div className="space-y-4 md:space-y-6 p-1">
          <Breadcrumbs
            items={[
              { label: "Quotes", href: "/quotes" },
              { label: quoteId, href: `/quotes/${quoteId}` },
            ]}
          />
          <div className="text-center py-8 md:py-12">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-3 md:mb-4">Quote Not Found</h1>
            <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6 px-4">The quote you're looking for doesn't exist or has been removed.</p>
            <Link
              href="/quotes"
              className="inline-flex items-center px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
            >
              <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              Back to Quotes
            </Link>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-4 md:space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Quotes", href: "/quotes" },
            { label: quote.id, href: `/quotes/${quote.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                <h1 className="text-lg md:text-2xl font-bold text-gray-900">{quote.id}</h1>
                <Badge className={`${getStatusColor(quote.status)} text-xs md:text-sm px-2 md:px-3 py-1 self-start`}>{getCustomStatusLabel(quote.status, !!quote.pricing)}</Badge>
              </div>
              <p className="text-sm md:text-lg text-gray-700 mb-1">
                {quote.vehicles.length === 1
                  ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                  : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
              </p>
              <p className="text-xs md:text-sm text-gray-500">
                Quote Date: {formatDateTime(quote.requestDate)}
                {quote.responseDate && <span className="hidden sm:inline"> • Responded: {formatDateTime(quote.responseDate)}</span>}
              </p>
              {quote.responseDate && (
                <p className="text-xs text-gray-500 sm:hidden mt-1">
                  Responded: {formatDateTime(quote.responseDate)}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <Link
                href="/quotes"
                className="inline-flex items-center justify-center px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
              >
                <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Back to Quotes
              </Link>
              <Button 
                variant="outline" 
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="relative overflow-hidden text-xs md:text-sm"
              >
                {isGeneratingPDF ? (
                  <>
                    <div className="absolute inset-0 bg-blue-600 transition-all duration-300" 
                         style={{ width: `${pdfProgress}%` }}>
                    </div>
                    <div className="relative flex items-center">
                      <div className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Generating PDF... {pdfProgress}%
                    </div>
                  </>
                ) : (
                  <>
                    <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Download PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Progress Timeline */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="text-base md:text-lg">Quote Progress</CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                <div className="space-y-3 md:space-y-4">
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
                  ].map((step, index, steps) => (
                    <div key={step.id} className="flex items-start">
                      <div className="flex flex-col items-center mr-3 md:mr-4">
                        <div
                          className={`w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center border-2 ${
                            step.completed
                              ? step.current
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "bg-green-600 border-green-600 text-white"
                              : "bg-white border-gray-300 text-gray-400"
                          }`}
                        >
                          {step.completed ? <CheckCircle className="h-3 w-3 md:h-4 md:w-4" /> : <Clock className="h-3 w-3 md:h-4 md:w-4" />}
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`w-0.5 h-6 md:h-8 mt-2 ${steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"}`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <p
                          className={`text-xs md:text-sm font-medium ${
                            step.completed ? (step.current ? "text-blue-600" : "text-gray-900") : "text-gray-400"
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
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center text-base md:text-lg">
                  <Package className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                {quote.vehicles.length === 1 ? (
                  // Single vehicle display
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                    <div>
                      <p className="text-xs md:text-sm font-medium text-gray-500">Vehicle</p>
                      <p className="text-sm md:text-lg font-semibold text-gray-900">
                        {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs md:text-sm font-medium text-gray-500">VIN</p>
                      <p className="text-xs md:text-sm text-gray-900 font-mono break-all">{quote.vehicles[0]?.vin}</p>
                    </div>
                    <div>
                      <p className="text-xs md:text-sm font-medium text-gray-500">Condition</p>
                      <p className="text-xs md:text-sm text-gray-900 capitalize">{quote.vehicles[0]?.condition}</p>
                    </div>
                    <div>
                      <p className="text-xs md:text-sm font-medium text-gray-500">Transport Type</p>
                      <p className="text-xs md:text-sm text-gray-900 capitalize">{quote.vehicles[0]?.transportType}</p>
                    </div>
                  </div>
                ) : (
                  // Multiple vehicles display
                  <div className="space-y-3 md:space-y-4">
                    {quote.vehicles.map((vehicle, index) => (
                      <div key={vehicle.id} className="border rounded-lg p-3 md:p-4 bg-gray-50">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                          <h4 className="text-base md:text-lg font-semibold text-gray-900">
                            {vehicle.year} {vehicle.make} {vehicle.model}
                          </h4>
                          <Badge variant="outline" className="text-xs self-start">
                            Vehicle #{index + 1}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 text-xs md:text-sm">
                          <div>
                            <p className="font-medium text-gray-500">VIN</p>
                            <p className="text-gray-900 font-mono break-all">{vehicle.vin}</p>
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
              <CardHeader className="p-4 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <CardTitle className="flex items-center text-base md:text-lg">
                    <MapPin className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                    Route Information
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {quote.route.distance || "Distance TBD"}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMap(!showMap)}
                      className="bg-transparent text-xs md:text-sm"
                    >
                      <Map className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      Show Map
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 md:p-6 space-y-4 md:space-y-6">
                {showMap && (
                  <div className="mb-4 md:mb-6">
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

                <div className="border-l-4 border-green-500 pl-3 md:pl-4">
                  <p className="text-xs md:text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <p className="text-xs md:text-sm text-gray-600 mb-2 break-words">{quote.route.pickup.address}</p>
                  <div className="space-y-1">
                    {quote.route.pickup.date && (
                      <div className="flex items-start text-xs md:text-sm text-gray-500">
                        <Clock className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                        <span>Pickup Date: {quote.route.pickup.date}</span>
                      </div>
                    )}
                    <div className="flex items-start text-xs md:text-sm text-gray-500">
                      <Phone className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="break-words">Contact: {quote.route.pickup.contact} - {quote.route.pickup.phone}</span>
                    </div>
                    <div className="flex items-start text-xs md:text-sm text-gray-500">
                      <FileText className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Notes: {quote.route.pickup.notes}</span>
                    </div>
                  </div>
                </div>

                <div className="border-l-4 border-blue-500 pl-3 md:pl-4">
                  <p className="text-xs md:text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                  <p className="text-xs md:text-sm text-gray-600 mb-2 break-words">{quote.route.delivery.address}</p>
                  <div className="space-y-1">
                    {quote.route.delivery.date && (
                      <div className="flex items-start text-xs md:text-sm text-gray-500">
                        <Clock className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                        <span>Delivery Date: {quote.route.delivery.date}</span>
                      </div>
                    )}
                    <div className="flex items-start text-xs md:text-sm text-gray-500">
                      <Phone className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="break-words">Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}</span>
                    </div>
                    <div className="flex items-start text-xs md:text-sm text-gray-500">
                      <FileText className="h-3 w-3 md:h-4 md:w-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Notes: {quote.route.delivery.notes}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Special Instructions */}
            {quote.specialInstructions && quote.specialInstructions !== 'No special instructions' && (
              <Card>
                <CardHeader className="p-4 md:p-6">
                  <CardTitle className="flex items-center text-base md:text-lg">
                    <FileText className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                    Special Instructions
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 md:p-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
                    <p className="text-xs md:text-sm text-blue-900">{quote.specialInstructions}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quote Attachments */}
            <QuoteAttachments quoteId={quoteId} />

          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-4 md:space-y-6">
            {/* Quote Information */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center text-base md:text-lg">
                  <DollarSign className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Quote Information
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                {quote.status === "quote_requested" ? (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 md:p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-3 w-3 md:h-4 md:w-4 text-orange-600" />
                      <span className="text-xs md:text-sm font-medium text-orange-900">Processing Quote</span>
                    </div>
                    <p className="text-xs md:text-sm text-orange-700">Expected response: 2-4 hours</p>
                  </div>
                ) : quote.pricing ? (
                  <div className="space-y-2 md:space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">Total Amount:</span>
                      <span className="text-lg md:text-xl font-bold text-gray-900">
                        ${quote.pricing.totalPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">Valid Until:</span>
                      <span className="text-xs md:text-sm text-gray-900">{formatDateTime(quote.pricing.validUntil)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">Per Vehicle:</span>
                      <span className="text-xs md:text-sm text-gray-900">${quote.pricing.pricePerVehicle.toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-3 md:py-4">
                    <p className="text-xs md:text-sm text-gray-500">Quote amount pending</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            {quote.status === "quote_sent" && (
              <Card>
                <CardHeader className="p-4 md:p-6">
                  <CardTitle className="text-base md:text-lg">Quote Actions</CardTitle>
                </CardHeader>
                <CardContent className="p-4 md:p-6 space-y-2 md:space-y-3">
                  <Button
                    onClick={handleAcceptQuote}
                    disabled={isAcceptingQuote}
                    className="w-full bg-green-600 hover:bg-green-700 text-xs md:text-sm"
                  >
                    {isAcceptingQuote ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                        Accept Quote
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDeclineQuote}
                    disabled={isDecliningQuote}
                    className="w-full bg-transparent text-xs md:text-sm"
                  >
                    {isDecliningQuote ? "Declining..." : "Decline Quote"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="text-base md:text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6 space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start bg-transparent hover:bg-blue-50 hover:border-blue-200 text-xs md:text-sm"
                  onClick={() => {
                    // The global chatbot will be opened from the floating button
                    // This button provides additional access point in the quick actions
                    const chatButton = document.querySelector('[title="Open Chat Support"]') as HTMLButtonElement
                    if (chatButton) {
                      chatButton.click()
                    }
                  }}
                >
                  <MessageCircle className="h-3 w-3 md:h-4 md:w-4 mr-2 text-blue-600" />
                  Chat Support
                </Button>

                {quote.status !== "quote_requested" && (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start bg-transparent text-xs md:text-sm"
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF}
                  >
                    {isGeneratingPDF ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-2 border-gray-400 border-t-transparent mr-2"></div>
                        Generating PDF...
                      </>
                    ) : (
                      <>
                        <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                        Download Quote
                      </>
                    )}
                  </Button>
                )}

                {quote.status !== "quote_requested" && (
                  <Button variant="outline" className="w-full justify-start bg-transparent text-xs md:text-sm">
                    <Mail className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Share Quote Details
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Additional Actions */}
            {quote.status === "quote_accepted" && (
              <Card>
                <CardContent className="p-4 md:p-6">
                  <Link
                    href={`/orders?quote=${quoteId}`}
                    className="inline-flex items-center justify-center w-full px-3 md:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-xs md:text-sm"
                  >
                    <Eye className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    View Generated Orders
                  </Link>
                </CardContent>
              </Card>
            )}

            {quote.status === "quote_rejected" && (
              <Card>
                <CardContent className="p-4 md:p-6">
                  <Link
                    href="/quote-request"
                    className="inline-flex items-center justify-center w-full px-3 md:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-xs md:text-sm"
                  >
                    <Plus className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Request New Quote
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Success Toast Notification */}
        {showSuccessToast && (
          <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg shadow-lg z-50 flex items-center max-w-sm">
            <CheckCircle className="h-4 w-4 md:h-5 md:w-5 mr-2 flex-shrink-0" />
            <div>
              <p className="text-sm md:text-base font-medium">PDF Generated Successfully!</p>
              <p className="text-xs md:text-sm text-green-100">Your quote has been downloaded</p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
