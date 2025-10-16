"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Truck, X, Loader2, Plus } from "lucide-react"

interface CarrierQuote {
  id: string
  name: string
  rating: number
  onTimeRate: number
  responseTime?: string
  dotNumber: string
  contactPhone: string
  contactEmail: string
  status: "available" | "busy" | "unavailable"
  activeLoads?: number
  coverage?: string[]
  quote: {
    price: number
    pickupDate: string
    deliveryDate: string
    validUntil: string
    transitDays: string
  }
}

interface RealCarrierData {
  id: string
  carrierQuoteId: string
  status: string
  carrier: {
    name: string
    dotNumber: string
    mcNumber: string
    rating: number
    onTimeRate: number
    contacts: Array<{
      name: string
      email: string
      phone: string
      isPrimary: boolean
    }>
  }
  pricing: {
    carrierAmount: number
    customerAmount: number
    margin: number
    marginPercentage: number
  }
  service: {
    estimatedPickupDate: string
    estimatedDeliveryDate: string
    transitDays: number
  }
  terms: {
    validUntil: string
  }
}

interface DispatchInterfaceModalProps {
  isOpen: boolean
  onClose: () => void
  order: any
  adminOrder: any
  onDispatch: (dispatchData: any) => void
}

// Fetch real carrier data from API
async function fetchCarrierQuote(carrierQuoteId: string): Promise<RealCarrierData | null> {
  try {
    const response = await fetch(`/api/admin/carrier-quotes/${carrierQuoteId}`);
    const result = await response.json();
    
    if (!response.ok || !result.success) {
      console.error('Failed to fetch carrier quote:', result.error);
      return null;
    }
    
    return result.data;
  } catch (error) {
    console.error('Error fetching carrier quote:', error);
    return null;
  }
}

// Transform carrier quote data to CarrierQuote format for modal
function transformCarrierQuoteData(carrierQuoteData: any, vehicleCount: number = 1, orderCarrierCost?: number): CarrierQuote {
  const primaryContact = carrierQuoteData.carrier.contacts.find((c: any) => c.isPrimary) || carrierQuoteData.carrier.contacts[0] || {};
  
  // Use stored order carrier cost if available, otherwise calculate per-vehicle cost
  let perVehicleCarrierCost: number;
  if (orderCarrierCost !== undefined && orderCarrierCost !== null) {
    // Fix: If this order is from a multi-vehicle quote, the stored orderCarrierCost 
    // contains the total cost for all vehicles. We need to divide by vehicle count
    // to get the per-vehicle cost for individual order display.
    perVehicleCarrierCost = vehicleCount > 1 ? Math.round(orderCarrierCost / vehicleCount) : orderCarrierCost;
  } else {
    const totalCarrierCost = Number(carrierQuoteData.carrierAmount) || 0;
    perVehicleCarrierCost = vehicleCount > 0 ? Math.round(totalCarrierCost / vehicleCount) : totalCarrierCost;
  }
  
  return {
    id: carrierQuoteData.id,
    name: carrierQuoteData.carrier.name,
    rating: carrierQuoteData.carrier.rating || 4.5,
    onTimeRate: carrierQuoteData.carrier.onTimeRate || 95,
    dotNumber: carrierQuoteData.carrier.dotNumber,
    contactPhone: primaryContact.phone || carrierQuoteData.carrier.contactPhone || 'Not available',
    contactEmail: primaryContact.email || carrierQuoteData.carrier.contactEmail || 'Not available',
    status: carrierQuoteData.status === 'approved' ? 'available' : 'busy',
    activeLoads: 0, // We don't have this data in the carrier quote
    quote: {
      price: perVehicleCarrierCost, // Show per-vehicle cost instead of total
      pickupDate: carrierQuoteData.estimatedPickupDate ? new Date(carrierQuoteData.estimatedPickupDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'TBD',
      deliveryDate: carrierQuoteData.estimatedDeliveryDate ? new Date(carrierQuoteData.estimatedDeliveryDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'TBD',
      validUntil: carrierQuoteData.validUntil ? new Date(carrierQuoteData.validUntil).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'TBD',
      transitDays: carrierQuoteData.transitDays ? `${carrierQuoteData.transitDays} days` : '2-3 days',
    },
  };
}

// Transform real carrier data to CarrierQuote format (keep for backward compatibility)
function transformCarrierData(realData: RealCarrierData): CarrierQuote {
  const primaryContact = realData.carrier.contacts.find(c => c.isPrimary) || realData.carrier.contacts[0] || {};
  
  return {
    id: realData.id,
    name: realData.carrier.name,
    rating: realData.carrier.rating || 4.5,
    onTimeRate: realData.carrier.onTimeRate || 95,
    dotNumber: realData.carrier.dotNumber,
    contactPhone: primaryContact.phone || 'Not available',
    contactEmail: primaryContact.email || 'Not available',
    status: realData.status === 'approved' ? 'available' : 'busy',
    quote: {
      price: realData.pricing.carrierAmount,
      pickupDate: new Date(realData.service.estimatedPickupDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      deliveryDate: new Date(realData.service.estimatedDeliveryDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      validUntil: new Date(realData.terms.validUntil).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      transitDays: `${realData.service.transitDays} days`,
    },
  };
}

const getStatusColor = (status: string) => {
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

// Removed calculateDatesForCarrier function - replaced with proper carrier-specific date calculation

// Helper function to extract number of days from transit days string
function extractTransitDays(transitDaysString: string): number {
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
}

// Helper function to add days to a date
function addDaysToDate(dateString: string, days: number): string {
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
}

// Helper function to add business days to a date (excluding weekends)
function addBusinessDaysToDate(startDate: string, businessDays: number): string {
  if (!startDate || isNaN(businessDays)) return '';
  
  try {
    const date = new Date(startDate);
    if (isNaN(date.getTime())) return '';
    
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
    
    return currentDate.toISOString().split('T')[0];
  } catch (error) {
    console.error('Error adding business days to date:', error);
    return '';
  }
}

// Helper function to calculate pickup and delivery dates based on transit time
function calculateDispatchDates(transitDaysString: string): { pickupDate: string; deliveryDate: string } {
  const today = new Date();
  const todayString = today.toISOString().split('T')[0];
  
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
  
  // Calculate pickup date: today + minimum transit days (business days)
  const pickupDate = addBusinessDaysToDate(todayString, minDays);
  
  // Calculate delivery date: today + maximum transit days (business days)
  const deliveryDate = addBusinessDaysToDate(todayString, maxDays);
  
  return { pickupDate, deliveryDate };
}

export default function DispatchInterfaceModal({ isOpen, onClose, order, onDispatch, adminOrder }: DispatchInterfaceModalProps) {
  const [selectedDispatchCarrier, setSelectedDispatchCarrier] = useState("") 
  const [dispatchInstructions, setDispatchInstructions] = useState("")
  const [dispatchPickupDate, setDispatchPickupDate] = useState("")
  const [dispatchDeliveryDate, setDispatchDeliveryDate] = useState("")
  const [availableCarriers, setAvailableCarriers] = useState<CarrierQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDispatching, setIsDispatching] = useState(false)
  // Email notification controls - initialize from order data
  const [notifyCustomerOnDispatch, setNotifyCustomerOnDispatch] = useState(
    adminOrder?.emailCustomerOnStatusChange !== false
  )
  const [notifyCarrierOnDispatch, setNotifyCarrierOnDispatch] = useState(
    adminOrder?.emailCarrierOnStatusChange === true
  )

  // Update email settings when adminOrder data changes
  useEffect(() => {
    if (adminOrder) {
      setNotifyCustomerOnDispatch(adminOrder.emailCustomerOnStatusChange !== false)
      setNotifyCarrierOnDispatch(adminOrder.emailCarrierOnStatusChange === true)
    }
  }, [adminOrder?.emailCustomerOnStatusChange, adminOrder?.emailCarrierOnStatusChange])

  // Handler for carrier selection change
  const handleCarrierSelectionChange = (carrierId: string) => {
    setSelectedDispatchCarrier(carrierId);
    
    // Find the selected carrier quote data
    const selectedQuote = order.quote.carrierQuotes.find((q: any) => q.id === carrierId);
    if (selectedQuote) {
      const selectedCarrier = availableCarriers.find(carrier => carrier.id === carrierId);
      if (selectedCarrier) {
        // First check if dates exist in the database (from order or adminOrder)
        let initialPickupDate = "";
        let initialDeliveryDate = "";
        
        // Check for existing dates in order data
        if (order.pickupDate) {
          initialPickupDate = order.pickupDate;
        } else if (adminOrder?.pickup_date) {
          initialPickupDate = adminOrder.pickup_date;
        }
        
        if (order.deliveryDate) {
          initialDeliveryDate = order.deliveryDate;
        } else if (adminOrder?.delivery_date) {
          initialDeliveryDate = adminOrder.delivery_date;
        }
        
        // If no dates found in database, calculate from transit days
        if (!initialPickupDate || !initialDeliveryDate) {
          const calculatedDates = calculateDispatchDates(selectedCarrier.quote.transitDays);
          if (!initialPickupDate) {
            initialPickupDate = calculatedDates.pickupDate;
          }
          if (!initialDeliveryDate) {
            initialDeliveryDate = calculatedDates.deliveryDate;
          }
        }
        
        setDispatchPickupDate(initialPickupDate);
        setDispatchDeliveryDate(initialDeliveryDate);
      }
    }
  };

  // Load carrier quotes when modal opens
  useEffect(() => {
    function loadCarrierQuotes() {
      if (!isOpen || !order?.quote?.carrierQuotes) {
        setAvailableCarriers([]);
        setLoading(false);
        // Reset dates when modal closes
        setDispatchPickupDate("");
        setDispatchDeliveryDate("");
        setSelectedDispatchCarrier("");
        return;
      }
      
      setLoading(true);
      setError(null);
      
      try {
        // Get vehicle count from quote for per-vehicle calculation
        // For individual orders, we need to get the total vehicle count from the original quote
        const vehicleCount = order.quote?.vehicles?.length || 1;
        
        // Transform all carrier quotes with vehicle count
        // Use stored order carrier cost if available (indicates this order has been processed)
        const transformedCarriers = order.quote.carrierQuotes
          .filter((quote: any) => quote && quote.carrier) // Filter out invalid quotes
          .map((quote: any) => {
            // If order has a stored carrier cost, use it instead of recalculating
            // This ensures consistency with the Order Summary display
            return transformCarrierQuoteData(
              quote, 
              vehicleCount, 
              order.carrierCost // Use stored cost if available, undefined otherwise
            );
          });
        
        if (transformedCarriers.length > 0) {
          setAvailableCarriers(transformedCarriers);
          
          // Enhanced carrier selection logic:
          // 1. First priority: Use selected carrier from quote if available
          // 2. Second priority: Use cheapest available carrier
          const selectedCarrierQuoteId = order.quote.selectedCarrierQuoteId;
          let selectedCarrier = selectedCarrierQuoteId 
            ? transformedCarriers.find((carrier: CarrierQuote) => carrier.id === selectedCarrierQuoteId)
            : null;
          
          // If no selected carrier found, choose the cheapest one
          if (!selectedCarrier && transformedCarriers.length > 0) {
            selectedCarrier = transformedCarriers.reduce((cheapest: CarrierQuote, current: CarrierQuote) => {
              return current.quote.price < cheapest.quote.price ? current : cheapest;
            });
          }
          
          // Fallback to first carrier if still no selection
          if (!selectedCarrier) {
            selectedCarrier = transformedCarriers[0];
          }
          
          if (selectedCarrier) {
            setSelectedDispatchCarrier(selectedCarrier.id);
            
            // First check if dates exist in the database (from order or adminOrder)
            let initialPickupDate = "";
            let initialDeliveryDate = "";
            
            // Check for existing dates in order data
            if (order.pickupDate) {
              initialPickupDate = order.pickupDate;
            } else if (adminOrder?.pickup_date) {
              initialPickupDate = adminOrder.pickup_date;
            }
            
            if (order.deliveryDate) {
              initialDeliveryDate = order.deliveryDate;
            } else if (adminOrder?.delivery_date) {
              initialDeliveryDate = adminOrder.delivery_date;
            }
            
            // If no dates found in database, calculate from transit days
            if (!initialPickupDate || !initialDeliveryDate) {
              const calculatedDates = calculateDispatchDates(selectedCarrier.quote.transitDays);
              if (!initialPickupDate) {
                initialPickupDate = calculatedDates.pickupDate;
              }
              if (!initialDeliveryDate) {
                initialDeliveryDate = calculatedDates.deliveryDate;
              }
            }
            
            setDispatchPickupDate(initialPickupDate);
            setDispatchDeliveryDate(initialDeliveryDate);
          }
        } else {
          setError('No carrier quotes available for this order');
        }
      } catch (err) {
        console.error('Error loading carrier quotes:', err);
        setError('Failed to load carrier information');
      } finally {
        setLoading(false);
      }
    }
    
    loadCarrierQuotes();
  }, [order?.quote?.carrierQuotes, order?.quote?.selectedCarrierQuoteId, isOpen]);
  
  // Removed conflicting date calculation useEffect - dates are now properly calculated 
  // in the carrier selection handler and initial load effect

  const handleDispatch = async () => {
    if (!order || !selectedDispatchCarrier) return

    const selectedCarrier = availableCarriers.find((c) => c.id === selectedDispatchCarrier)
    if (!selectedCarrier) return

    setIsDispatching(true)
    
    try {
      const dispatchData = {
        carrier: {
          id: selectedCarrier.id,
          name: selectedCarrier.name,
          rating: selectedCarrier.rating,
          onTimeRate: selectedCarrier.onTimeRate,
          dotNumber: selectedCarrier.dotNumber,
          contactPhone: selectedCarrier.contactPhone,
          contactEmail: selectedCarrier.contactEmail,
          contactPerson: "Dispatch Team",
        },
        carrierCost: (() => {
          // Apply same multi-vehicle detection logic for database saving
          let carrierCost = selectedCarrier.quote.price;
          const customerPrice = order.customerPrice || 0;
          const carrierPrice = selectedCarrier.quote.price;
          const vehicleCount = adminOrder.quote?.vehicles?.length || 1;
          // Detect multi-vehicle scenario and adjust carrier cost for database saving
          if (customerPrice > 0 && carrierPrice > 0) {
            const priceRatio = customerPrice / carrierPrice;
            // Broader detection for multi-vehicle quotes: covers ratios from 1.0 to 1.6
            // Examples: 400/400=1.0, 450/400=1.125, 400/300=1.33, 600/400=1.5
            if (priceRatio >= 1.0 && priceRatio <= 1.6 && carrierPrice >= 300) {
              carrierCost = Math.round(carrierPrice / vehicleCount);
            }
          }
          
          return carrierCost;
        })(),
        pickupDate: dispatchPickupDate,
        deliveryDate: dispatchDeliveryDate,
        instructions: dispatchInstructions,
        dispatchedBy: order?.assignedVA || "System",
        dispatchedAt: new Date().toISOString(),
        notifyCustomer: notifyCustomerOnDispatch,
        notifyCarrier: notifyCarrierOnDispatch,
      }

      await onDispatch(dispatchData)
    } catch (error) {
      console.error('Error dispatching order:', error)
    } finally {
      setIsDispatching(false)
    }
  }

  if (!isOpen || !order) return null

  // Debug: Log order data to see what's available
  console.log('Dispatch Modal - Order data:', {
    orderId: order.id,
    quoteId: order.quoteId,
    quote: order.quote,
    quoteIdFromQuote: order.quote?.quoteId,
    quoteIdFromQuoteId: order.quote?.id
  })

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Dispatch Order</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-6">
          {/* Order Summary */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">Order Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-blue-700">Order ID:</span>
                <span className="text-blue-900 font-medium ml-2">{order.id}</span>
              </div>
              <div>
                <span className="text-blue-700">Customer:</span>
                <span className="text-blue-900 font-medium ml-2">{order.customer?.name}</span>
              </div>
              <div>
                <span className="text-blue-700">Vehicle:</span>
                <span className="text-blue-900 font-medium ml-2">
                  {order.vehicle?.year} {order.vehicle?.make} {order.vehicle?.model}
                </span>
              </div>
              <div>
                <span className="text-blue-700">Route:</span>
                <span className="text-blue-900 font-medium ml-2">
                  {order.route?.from} → {order.route?.to}
                </span>
              </div>
            </div>
          </div>

          {/* Carrier Selection */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Select Carrier</h3>
               <Link href={`/admin/quotes/${order.quote?.quoteId || order.quoteId || order.quote?.id}#rate`}>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  New Quote Carrier
                </Button>
              </Link>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading carrier information...</span>
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">{error}</p>
                <p className="text-red-600 text-sm mt-1">Please contact support if this issue persists.</p>
              </div>
            ) : availableCarriers.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800">No carrier quotes available for this order.</p>
                <p className="text-yellow-600 text-sm mt-1">
                  {order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0 
                    ? "Please check the carrier quote data format." 
                    : "No carrier quotes have been received yet."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableCarriers.map((carrier) => (
                <div
                  key={carrier.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${
                    selectedDispatchCarrier === carrier.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => handleCarrierSelectionChange(carrier.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <input
                          type="radio"
                          checked={selectedDispatchCarrier === carrier.id}
                          onChange={() => handleCarrierSelectionChange(carrier.id)}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <h4 className="font-medium text-gray-900">{carrier.name}</h4>
                        <Badge className={`${getStatusColor(carrier.status)} text-xs px-2 py-1`}>
                          {carrier.status}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      {(() => {
                        // Calculate per-vehicle pricing for individual orders from multi-vehicle quotes
                        let perVehiclePrice = carrier.quote.price;

                        let vehicleCount = adminOrder.quote?.vehicles?.length || 1;
                        if (vehicleCount > 1) {
                          perVehiclePrice = Math.round(carrier.quote.price / vehicleCount);
                        }
                        
                        // If customer price is higher, this likely indicates a multi-vehicle quote
                        // where carrier cost needs to be divided by vehicle count
                        const customerPrice = order.customerPrice || 0;
                        const carrierPrice = carrier.quote.price;
                        
                        // Detect multi-vehicle scenario: if customer price / carrier price ratio suggests 2 vehicles
                        if (customerPrice > 0 && carrierPrice > 0) {
                          const priceRatio = customerPrice / carrierPrice;
                          // Broader detection for multi-vehicle quotes: covers ratios from 1.0 to 1.6
                          // Examples: 400/400=1.0, 450/400=1.125, 400/300=1.33, 600/400=1.5
                          if (priceRatio >= 1.0 && priceRatio <= 1.6 && carrierPrice >= 300) {
                            perVehiclePrice = Math.round(carrierPrice / vehicleCount);
                          }
                        }
                        

                        return (
                          <p className="text-lg font-bold text-gray-900">
                            ${perVehiclePrice.toLocaleString()}
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="text-sm flex items-center space-x-6">
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-500 font-medium">Transit Days:</span>
                      <span className="font-semibold">{carrier.quote.transitDays}</span>
                    </div>
                    {order.customerPrice && (
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-500 font-medium">Margin:</span>
                        {(() => {
                          // Apply same multi-vehicle detection logic as pricing display
                          let perVehicleCarrierPrice = carrier.quote.price;
                          let vehicleCount = adminOrder.quote?.vehicles?.length || 1;
                          if (vehicleCount > 1) {
                            perVehicleCarrierPrice = Math.round(carrier.quote.price / vehicleCount);
                          }
                          const perVehicleCustomerPrice = order.customerPrice;
                          
                          // Detect and adjust for multi-vehicle scenario
                          const customerPrice = order.customerPrice || 0;
                          const carrierPrice = carrier.quote.price;
                          
                          if (customerPrice > 0 && carrierPrice > 0) {
                            const priceRatio = customerPrice / carrierPrice;
                            // Broader detection for multi-vehicle quotes: covers ratios from 1.0 to 1.6
                            // Examples: 400/400=1.0, 450/400=1.125, 400/300=1.33, 600/400=1.5
                            if (priceRatio >= 1.0 && priceRatio <= 1.6 && carrierPrice >= 300) {
                              perVehicleCarrierPrice = Math.round(carrierPrice / vehicleCount);
                            }
                          }
                          
                          const perVehicleMargin = perVehicleCustomerPrice - perVehicleCarrierPrice;
                          const marginPercentage = Math.round((perVehicleMargin / perVehicleCustomerPrice) * 100);
                          
                          return (
                            <span className="font-semibold text-green-600">
                              ${perVehicleMargin.toLocaleString()} ({marginPercentage}%)
                            </span>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              </div>
            )}
          </div>

          {/* Schedule */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Schedule</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Est. Pickup Date</Label>
                <Input
                  type="date"
                  value={dispatchPickupDate}
                  onChange={(e) => setDispatchPickupDate(e.target.value)}
                  className="w-full"
                  disabled={!selectedDispatchCarrier}
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Est. Delivery Date</Label>
                <Input
                  type="date"
                  value={dispatchDeliveryDate}
                  onChange={(e) => setDispatchDeliveryDate(e.target.value)}
                  className="w-full"
                  disabled={!selectedDispatchCarrier}
                />
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div>
            <Label htmlFor="instructions">Dispatch Instructions (Optional)</Label>
            <Textarea
              id="instructions"
              placeholder="Add any special instructions for the carrier..."
              value={dispatchInstructions}
              onChange={(e) => setDispatchInstructions(e.target.value)}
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
                  id="notifyCustomerOnDispatch"
                  checked={notifyCustomerOnDispatch}
                  onChange={(e) => setNotifyCustomerOnDispatch(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="notifyCustomerOnDispatch" className="text-sm font-normal">
                  Send dispatch confirmation to customer
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="notifyCarrierOnDispatch"
                  checked={notifyCarrierOnDispatch}
                  onChange={(e) => setNotifyCarrierOnDispatch(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="notifyCarrierOnDispatch" className="text-sm font-normal">
                  Notify assigned carrier
                </Label>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleDispatch} 
              disabled={loading || error !== null || availableCarriers.length === 0 || isDispatching || !selectedDispatchCarrier}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {isDispatching ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Truck className="h-4 w-4 mr-2" />
              )}
              {isDispatching ? "Dispatching..." : "Dispatch Order"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

