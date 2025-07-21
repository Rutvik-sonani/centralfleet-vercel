"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import ContactManagement from "@/components/contacts/ContactManagement"
import CarrierStatusManager from "@/components/carrier/CarrierStatusManager"
import CarrierAddressManager from "@/components/carrier/CarrierAddressManager"
import CarrierBusinessInfo from "@/components/carrier/CarrierBusinessInfo"
import CarrierInsuranceInfo from "@/components/carrier/CarrierInsuranceInfo"
import CarrierFinancialInfo from "@/components/carrier/CarrierFinancialInfo"
import {
  Building,
  MapPin,
  Shield,
  DollarSign,
  Users,
  TrendingUp,
  FileText,
  Truck,
  Star,
  Briefcase
} from "lucide-react"

interface EnhancedCarrierData {
  // Basic Info
  id: string
  name: string
  dotNumber: string
  mcNumber: string
  status: "active" | "inactive" | "pending" | "suspended"
  preferred: boolean
  verified: boolean
  rating: number
  
  // Business Info
  businessType?: string
  yearEstablished?: number
  website?: string
  capacity: number
  totalLoads: number
  activeLoads: number
  availableCapacity: number
  
  // Address
  address: {
    streetAddress: string
    city: string
    province: string
    postalCode: string
    country: string
  }
  
  // Insurance
  insurance: {
    company?: string
    liabilityCoverage?: string
    cargoCoverage?: string
    autoCoverage?: string
    expiry: string
  }
  
  // Financial
  financial: {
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
  
  // Equipment & Coverage
  equipmentTypes: string[]
  coverageAreas: string[]
  specialties: string[]
  
  // Timeline
  joinedDate: string
  lastActive: string
  notes?: string
}

interface EnhancedCarrierDetailLayoutProps {
  carrier: EnhancedCarrierData
  onCarrierUpdate: (updates: Partial<EnhancedCarrierData>) => Promise<boolean>
  children?: React.ReactNode
}

export default function EnhancedCarrierDetailLayout({
  carrier,
  onCarrierUpdate,
  children
}: EnhancedCarrierDetailLayoutProps) {
  const [activeTab, setActiveTab] = useState("overview")

  const handleStatusUpdate = async (updates: any) => {
    return await onCarrierUpdate(updates)
  }

  const handleAddressUpdate = async (address: any) => {
    return await onCarrierUpdate({ address })
  }

  const handleBusinessInfoUpdate = async (updates: any) => {
    return await onCarrierUpdate(updates)
  }

  const handleInsuranceUpdate = async (insurance: any) => {
    return await onCarrierUpdate({ insurance: { ...carrier.insurance, ...insurance } })
  }

  const handleFinancialUpdate = async (financial: any) => {
    return await onCarrierUpdate({ financial: { ...carrier.financial, ...financial } })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800"
      case "inactive": return "bg-gray-100 text-gray-800"
      case "suspended": return "bg-red-100 text-red-800"
      case "pending": return "bg-yellow-100 text-yellow-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600"
    if (rating >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
      <div className="bg-white rounded-lg border p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <Building className="h-6 w-6 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900">{carrier.name}</h1>
              <Badge className={`${getStatusColor(carrier.status)} text-sm px-3 py-1 font-medium`}>
                {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
              </Badge>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center space-x-1">
                <Star className={`h-5 w-5 ${getRatingColor(carrier.rating)}`} fill="currentColor" />
                <span className={`font-semibold text-lg ${getRatingColor(carrier.rating)}`}>
                  {carrier.rating}
                </span>
                <span className="text-sm text-gray-500">rating</span>
              </div>
              
              {carrier.preferred && (
                <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200">
                  <Star className="h-3 w-3 mr-1" />
                  Preferred
                </Badge>
              )}
              
              {carrier.verified && (
                <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                  <Shield className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
            </div>
            
            <div className="text-gray-600 space-y-1">
              <p className="text-lg">
                <span className="font-medium">DOT:</span> {carrier.dotNumber} • 
                <span className="font-medium ml-2">MC:</span> {carrier.mcNumber}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {carrier.address.city}, {carrier.address.province}
              </p>
              <p className="text-sm">
                {carrier.totalLoads.toLocaleString()} total loads • 
                {carrier.activeLoads} active • 
                {carrier.availableCapacity} available capacity
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 lg:w-64">
            <div className="text-center lg:text-right">
              <p className="text-2xl font-bold text-purple-600">{carrier.activeLoads}</p>
              <p className="text-sm text-gray-600">Active Loads</p>
            </div>
            <div className="text-center lg:text-right">
              <p className="text-2xl font-bold text-green-600">
                {Math.round(((carrier.capacity - carrier.activeLoads) / carrier.capacity) * 100)}%
              </p>
              <p className="text-sm text-gray-600">Available</p>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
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

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Contact & Status */}
            <div className="lg:col-span-2 space-y-6">
              <ContactManagement 
                carrierId={carrier.id}
                onMessageContact={(contact) => {
                  // Handle messaging
                  console.log("Message contact:", contact)
                }}
              />
              
              <CarrierAddressManager
                carrierId={carrier.id}
                address={carrier.address}
                onAddressUpdate={handleAddressUpdate}
              />
            </div>

            {/* Right Column - Status & Business */}
            <div className="space-y-6">
              <CarrierStatusManager
                carrierId={carrier.id}
                currentStatus={carrier.status}
                preferred={carrier.preferred}
                verified={carrier.verified}
                rating={carrier.rating}
                joinedDate={carrier.joinedDate}
                lastActive={carrier.lastActive}
                notes={carrier.notes}
                onStatusUpdate={handleStatusUpdate}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="business" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CarrierBusinessInfo
              carrierId={carrier.id}
              businessInfo={{
                businessType: carrier.businessType,
                yearEstablished: carrier.yearEstablished,
                website: carrier.website,
                capacity: carrier.capacity,
                ratePerMile: carrier.financial.ratePerMile,
                totalLoads: carrier.totalLoads,
                activeLoads: carrier.activeLoads,
                availableCapacity: carrier.availableCapacity
              }}
              onBusinessInfoUpdate={handleBusinessInfoUpdate}
            />
            
            <CarrierInsuranceInfo
              carrierId={carrier.id}
              insurance={carrier.insurance}
              onInsuranceUpdate={handleInsuranceUpdate}
            />
          </div>
        </TabsContent>

        <TabsContent value="financial" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CarrierFinancialInfo
              carrierId={carrier.id}
              financial={carrier.financial}
              onFinancialUpdate={handleFinancialUpdate}
            />
            
            {/* Additional financial charts/reports can go here */}
            <Card>
              <CardHeader>
                <CardTitle>Financial Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Revenue:</span>
                    <span className="font-semibold">
                      ${carrier.financial.totalRevenue?.toLocaleString() || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Average Invoice:</span>
                    <span className="font-semibold">
                      ${carrier.financial.averageInvoiceAmount?.toLocaleString() || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Terms:</span>
                    <span className="font-semibold">{carrier.financial.paymentTerms}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="operations">
          {/* Existing operations content from original carrier detail page */}
          {children}
        </TabsContent>

        <TabsContent value="documents">
          {/* Documents and compliance content */}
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
                      <p className="text-sm text-gray-600">Expires: {carrier.insurance.expiry}</p>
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
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          {/* Analytics and performance content */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500">Analytics and performance metrics will be displayed here.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}