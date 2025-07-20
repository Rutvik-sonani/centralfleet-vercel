"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import EnhancedOrderCard from "@/components/ui/enhanced-order-card"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"

// Sample enhanced order data for testing
const sampleEnhancedOrder = {
  id: "ORD-20250120-0001",
  status: "in_transit",
  statusLabel: "In Transit",
  orderDate: "January 15, 2025",
  estimatedDelivery: "January 25, 2025",
  vehicle: {
    year: "2023",
    make: "Honda",
    model: "Civic",
    vin: "1HGCV1F36PA123456",
    condition: "Running",
    transportType: "Open Transport",
  },
  route: {
    pickup: {
      address: "123 Main Street, Toronto, ON M5V 3A8",
      date: "January 20, 2025",
      contact: "John Doe",
      phone: "(416) 555-0123",
    },
    delivery: {
      address: "456 Oak Avenue, Vancouver, BC V6B 1A1",
      date: "January 25, 2025 (Estimated)",
      contact: "Jane Smith",
      phone: "(604) 555-0456",
    },
  },
  quote: {
    amount: 1250,
    validUntil: "January 30, 2025",
    instructions: "Handle with care, new vehicle. Please call before pickup.",
  },
  carrier: {
    name: "Professional Carrier #247",
    transportType: "Open Transport",
    insurance: "Fully Insured - $100,000",
  },
  timeline: [
    { step: "Quote Requested", completed: true, date: "January 15, 2025", time: "2:30 PM" },
    { step: "Quote Sent", completed: true, date: "January 16, 2025", time: "10:15 AM" },
    { step: "Quote Accepted", completed: true, date: "January 16, 2025", time: "3:45 PM" },
    { step: "In Transit", completed: true, date: "January 20, 2025", time: "11:30 AM", current: true },
    { step: "Delivered", completed: false, date: null, time: null },
  ],
  updates: [
    { message: "Vehicle picked up in Toronto", date: "January 20, 2025", time: "11:30 AM", type: "pickup" },
    { message: "Carrier assigned", date: "January 18, 2025", time: "9:20 AM", type: "info" },
    { message: "Quote approved by customer", date: "January 16, 2025", time: "3:45 PM", type: "approval" },
    { message: "Quote sent to customer", date: "January 16, 2025", time: "10:15 AM", type: "quote" },
    { message: "Order created", date: "January 15, 2025", time: "2:30 PM", type: "created" },
  ],
  invoice: {
    id: "INV-20250120-0001",
    number: "INV-20250120-0001",
    paymentStatus: "unpaid",
  },
  paymentStatus: "unpaid",
  trackingNumber: "TRK123456789",
}

export default function TestEnhancedUI() {
  const [showModal, setShowModal] = useState(false)

  const handleTrackShipment = () => {
    alert(`🚛 Tracking Order ${sampleEnhancedOrder.id}\n\nCurrent Status: In Transit\nCarrier: ${sampleEnhancedOrder.carrier.name}\nTracking #: ${sampleEnhancedOrder.trackingNumber}`)
  }

  const handleContactSupport = () => {
    alert('Support chat feature coming soon! Call (514) 556-3597 for immediate assistance.')
  }

  const handleViewInvoice = () => {
    alert(`Opening invoice ${sampleEnhancedOrder.invoice?.number}...`)
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Enhanced Order Details UI Test</h1>
        
        {/* Test Buttons */}
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Components</h2>
          <div className="flex gap-4">
            <Button onClick={() => setShowModal(true)} className="bg-blue-600 hover:bg-blue-700">
              Test Enhanced Modal
            </Button>
            <Button onClick={handleTrackShipment} variant="outline">
              Test Track Shipment
            </Button>
            <Button onClick={handleContactSupport} variant="outline">
              Test Contact Support
            </Button>
          </div>
        </div>

        {/* Enhanced Order Card Test */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Enhanced Order Card (Mobile Optimized)</h2>
          <div className="max-w-md">
            <EnhancedOrderCard
              order={sampleEnhancedOrder}
              onTrackShipment={handleTrackShipment}
              onContactSupport={handleContactSupport}
              onViewInvoice={handleViewInvoice}
            />
          </div>
        </div>

        {/* API Integration Status */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">API Integration Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-medium text-green-900">✅ Enhanced API Endpoint</h3>
              <p className="text-sm text-green-700 mt-1">
                GET /api/orders/[id]?enhanced=true
              </p>
            </div>
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-medium text-green-900">✅ Backend Data Model</h3>
              <p className="text-sm text-green-700 mt-1">
                Enhanced order details with timeline & updates
              </p>
            </div>
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-medium text-green-900">✅ API Client Functions</h3>
              <p className="text-sm text-green-700 mt-1">
                fetchEnhancedOrderDetails() ready
              </p>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900">🔄 UI Components</h3>
              <p className="text-sm text-blue-700 mt-1">
                Enhanced modal & mobile card completed
              </p>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900">🔄 Responsive Design</h3>
              <p className="text-sm text-blue-700 mt-1">
                Mobile-first layout with collapsible sections
              </p>
            </div>
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-medium text-yellow-900">⏳ Real-time Updates</h3>
              <p className="text-sm text-yellow-700 mt-1">
                WebSocket integration pending
              </p>
            </div>
          </div>
        </div>

        {/* Features Showcase */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Key Features Implemented</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Enhanced API with comprehensive order data</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Real-time timeline progress tracking</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Status updates feed with chronological history</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Detailed vehicle and route information</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Carrier details with insurance information</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Quote information with pricing and instructions</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Invoice integration with payment status</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Document attachments management</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Mobile-optimized responsive design</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Error handling and loading states</span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Order Details Modal */}
      <EnhancedOrderDetailsModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        orderId={sampleEnhancedOrder.id}
      />
    </div>
  )
}