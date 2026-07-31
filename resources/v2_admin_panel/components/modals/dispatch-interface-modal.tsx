"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Truck, X, Loader2, Plus, RefreshCw } from "lucide-react"

interface CarrierQuote {
  id: string
  carrierId?: string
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
  /** When `"reassign"`, same UI for carrier selection; primary action calls `onReassign` instead of `onDispatch`. */
  mode?: "dispatch" | "reassign"
  onReassign?: (carrierQuoteDbId: string) => void | Promise<void>
}

interface ManualCarrier {
  id: string
  name: string
  dotNumber?: string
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
function transformCarrierQuoteData(carrierQuoteData: any, vehicleCount: number = 1): CarrierQuote {
  const primaryContact = carrierQuoteData.carrier.contacts.find((c: any) => c.isPrimary) || carrierQuoteData.carrier.contacts[0] || {};

  // Always use this quote row's carrierAmount. Do not use order.carrierCost here:
  // that field is a single order-level value (often the selected / dispatched carrier)
  // and would incorrectly show the same price for every option in the list.
  const totalCarrierCost = Number(carrierQuoteData.carrierAmount) || 0;
  const perVehicleCarrierCost =
    vehicleCount > 0 ? Math.round(totalCarrierCost / vehicleCount) : totalCarrierCost;

  return {
    id: carrierQuoteData.id,
    carrierId: carrierQuoteData.carrier?.id || carrierQuoteData.carrierId || undefined,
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
    carrierId: (realData as any).carrier?.id || undefined,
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

function dedupeCarrierQuotesByCarrier(carriers: CarrierQuote[]): CarrierQuote[] {
  const byCarrier = new Map<string, CarrierQuote>()
  const fallbackByName = new Map<string, CarrierQuote>()

  for (const carrier of carriers) {
    const keyById = carrier.carrierId || ""
    if (keyById) {
      byCarrier.set(keyById, carrier)
    } else {
      fallbackByName.set(carrier.name.trim().toLowerCase(), carrier)
    }
  }

  return [...byCarrier.values(), ...fallbackByName.values()]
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

// Parse YYYY-MM-DD as a local calendar date (avoids UTC weekend shift).
function parseLocalDate(dateString: string): Date | null {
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

function formatLocalDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getLocalTodayString(): string {
  return formatLocalDate(new Date())
}

// If date falls on Saturday/Sunday, move to next Monday.
function snapToBusinessDay(dateString: string): string {
  const date = parseLocalDate(dateString)
  if (!date) return dateString || ''
  const dayOfWeek = date.getDay()
  if (dayOfWeek === 6) {
    // Saturday → Monday
    date.setDate(date.getDate() + 2)
  } else if (dayOfWeek === 0) {
    // Sunday → Monday
    date.setDate(date.getDate() + 1)
  }
  return formatLocalDate(date)
}

// Helper function to add days to a date
function addDaysToDate(dateString: string, days: number): string {
  if (!dateString || isNaN(days)) return '';

  try {
    const date = parseLocalDate(dateString);
    if (!date) return '';

    date.setDate(date.getDate() + days);
    return formatLocalDate(date);
  } catch (error) {
    console.error('Error adding days to date:', error);
    return '';
  }
}

// Helper function to add business days to a date (excluding Saturday & Sunday)
function addBusinessDaysToDate(startDate: string, businessDays: number): string {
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

// Helper function to calculate pickup and delivery dates based on transit time.
// Delivery is always at least 4 business days after pickup (minimum pickup→delivery gap).
// Saturday and Sunday are never used.
function calculateDispatchDates(transitDaysString: string): { pickupDate: string; deliveryDate: string } {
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

export default function DispatchInterfaceModal({
  isOpen,
  onClose,
  order,
  onDispatch,
  adminOrder,
  mode = "dispatch",
  onReassign,
}: DispatchInterfaceModalProps) {
  const isReassignMode = mode === "reassign"
  const [selectedDispatchCarrier, setSelectedDispatchCarrier] = useState("")
  const [dispatchInstructions, setDispatchInstructions] = useState("")
  const [dispatchPickupDate, setDispatchPickupDate] = useState("")
  const [dispatchDeliveryDate, setDispatchDeliveryDate] = useState("")
  const [availableCarriers, setAvailableCarriers] = useState<CarrierQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDispatching, setIsDispatching] = useState(false)
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)
  const [isAddingManualQuote, setIsAddingManualQuote] = useState(false)
  const [manualQuoteError, setManualQuoteError] = useState<string | null>(null)
  const [manualCarrierSearchTerm, setManualCarrierSearchTerm] = useState("")
  const [showManualCarrierDropdown, setShowManualCarrierDropdown] = useState(false)
  const [manualCarriers, setManualCarriers] = useState<ManualCarrier[]>([])
  const [isManualCarriersLoading, setIsManualCarriersLoading] = useState(false)
  const [manualQuoteData, setManualQuoteData] = useState({
    carrierId: "",
    carrierName: "",
    quoteAmount: 0,
    transitTime: "",
    notes: "",
  })
  // Email notification defaults: carrier notified, customer email off (do not sync from adminOrder —
  // those flags reflect saved order prefs and were overriding these UI defaults).
  const [notifyCustomerOnDispatch, setNotifyCustomerOnDispatch] = useState(false)
  const [notifyCarrierOnDispatch, setNotifyCarrierOnDispatch] = useState(true)
  const selectedDispatchCarrierRef = useRef("")

  // Reset to product defaults every time the modal opens (or order changes)
  useEffect(() => {
    if (isOpen) {
      setNotifyCarrierOnDispatch(true)
      setNotifyCustomerOnDispatch(false)
      // Clear prior selection so auto-select uses THIS order's assigned carrier
      setSelectedDispatchCarrier("")
      selectedDispatchCarrierRef.current = ""
    } else {
      selectedDispatchCarrierRef.current = ""
    }
  }, [isOpen, order?.id, isReassignMode])

  useEffect(() => {
    selectedDispatchCarrierRef.current = selectedDispatchCarrier
  }, [selectedDispatchCarrier])

  // Handler for carrier selection change
  const handleCarrierSelectionChange = (carrierId: string) => {
    setSelectedDispatchCarrier(carrierId);
    selectedDispatchCarrierRef.current = carrierId;

    const selectedCarrier = availableCarriers.find((carrier) => carrier.id === carrierId);
    if (!selectedCarrier) return;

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

    // Enforce minimum 4 business days between pickup and delivery (skip Sat/Sun)
    if (initialPickupDate) {
      initialPickupDate = snapToBusinessDay(initialPickupDate)
      const minDelivery = addBusinessDaysToDate(initialPickupDate, 4)
      if (!initialDeliveryDate || initialDeliveryDate < minDelivery) {
        initialDeliveryDate = minDelivery
      } else {
        initialDeliveryDate = snapToBusinessDay(initialDeliveryDate)
        if (initialDeliveryDate < minDelivery) {
          initialDeliveryDate = minDelivery
        }
      }
    }

    setDispatchPickupDate(initialPickupDate);
    setDispatchDeliveryDate(initialDeliveryDate);
  };

  const handleManualCarrierSelection = (carrierId: string, carrierName: string) => {
    setManualQuoteData((prev) => ({
      ...prev,
      carrierId,
      carrierName,
    }))
    setManualCarrierSearchTerm(carrierName)
    setShowManualCarrierDropdown(false)
  }

  const normalizeTransitDays = (transitTime: string): { apiValue: string; displayValue: string } => {
    const cleaned = (transitTime || "").toLowerCase().replace(/days?/g, "").trim()

    // Supports: "3-5", "5 - 4", "3 to 5"
    const rangeMatch = cleaned.match(/(\d+)\s*(?:-|to)\s*(\d+)/)
    if (rangeMatch) {
      const a = Number(rangeMatch[1])
      const b = Number(rangeMatch[2])
      const min = Math.min(a, b)
      const max = Math.max(a, b)
      const normalized = `${min}-${max}`
      return { apiValue: normalized, displayValue: `${normalized} days` }
    }

    // Supports: "4", "4 days"
    const singleMatch = cleaned.match(/(\d+)/)
    if (singleMatch) {
      const value = String(Number(singleMatch[1]))
      return { apiValue: value, displayValue: `${value} days` }
    }

    // Safe fallback
    return { apiValue: "5", displayValue: "5 days" }
  }

  const handleAddManualQuote = async () => {
    if (!manualQuoteData.carrierId || !manualQuoteData.quoteAmount || !manualQuoteData.transitTime) {
      setManualQuoteError("Carrier, quote amount, and transit time are required.")
      return
    }

    const quoteIdentifier = order.quote?.id || order.quote?.quoteId || order.quoteId
    if (!quoteIdentifier) {
      setManualQuoteError("Unable to find quote ID for this order.")
      return
    }

    try {
      setIsAddingManualQuote(true)
      setManualQuoteError(null)
      const normalizedTransit = normalizeTransitDays(manualQuoteData.transitTime)

      const response = await fetch("/api/admin/manual-quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          quoteId: quoteIdentifier,
          carrierId: manualQuoteData.carrierId,
          carrierAmount: manualQuoteData.quoteAmount,
          customerAmount: order.customerPrice || manualQuoteData.quoteAmount,
          // Keep manual quote compatible with API pricing validation:
          // treat entered amount as fuel-included final amount.
          includeFuelSurcharge: true,
          baseRate: manualQuoteData.quoteAmount,
          totalRate: manualQuoteData.quoteAmount,
          fuelSurchargePercent: 0,
          transitDays: normalizedTransit.apiValue,
          transportType: "OPEN",
          paymentTerms: "Net 30",
          adminNotes: manualQuoteData.notes || "Manual quote entry from dispatch modal",
          responseMessage: manualQuoteData.notes || "Manual quote entry by admin",
        }),
      })

      const result = await response.json()
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "Failed to create manual quote")
      }

      const selectedCarrierMeta = manualCarriers.find((c) => c.id === manualQuoteData.carrierId)
      const newCarrier: CarrierQuote = {
        id: result.data?.id || `MQ-${Date.now()}`,
        carrierId: manualQuoteData.carrierId,
        name: manualQuoteData.carrierName,
        rating: 4.5,
        onTimeRate: 95,
        dotNumber: selectedCarrierMeta?.dotNumber || "N/A",
        contactPhone: "Not available",
        contactEmail: "Not available",
        status: "available",
        quote: {
          price: manualQuoteData.quoteAmount,
          pickupDate: "TBD",
          deliveryDate: "TBD",
          validUntil: "TBD",
          transitDays: normalizedTransit.displayValue,
        },
      }

      setAvailableCarriers((prev) => dedupeCarrierQuotesByCarrier([newCarrier, ...prev]))
      handleCarrierSelectionChange(newCarrier.id)

      setShowManualQuoteModal(false)
      setManualQuoteData({
        carrierId: "",
        carrierName: "",
        quoteAmount: 0,
        transitTime: "",
        notes: "",
      })
      setManualCarrierSearchTerm("")
      setShowManualCarrierDropdown(false)
    } catch (err: any) {
      console.error("Error adding manual quote:", err)
      setManualQuoteError(err?.message || "Failed to add manual quote.")
    } finally {
      setIsAddingManualQuote(false)
    }
  }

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
          .map((quote: any) => transformCarrierQuoteData(quote, vehicleCount));

        if (transformedCarriers.length > 0) {
          const dedupedCarriers = dedupeCarrierQuotesByCarrier(transformedCarriers)
          setAvailableCarriers(dedupedCarriers);

          // Preserve user-selected carrier while modal is open.
          // Auto-select only when there is no valid current selection.
          const currentSelection = selectedDispatchCarrierRef.current
          if (currentSelection && dedupedCarriers.some((carrier: CarrierQuote) => carrier.id === currentSelection)) {
            return
          }

          // Enhanced carrier selection logic:
          // Reassign mode: prefer THIS ORDER's assigned carrier (multi-order quotes share
          // quote.selectedCarrierQuoteId, which would wrongly pre-select a sibling order's carrier).
          // Dispatch mode: prefer quote.selectedCarrierQuoteId, then cheapest.
          const orderAssignedQuoteId =
            adminOrder?.assignedCarrierQuoteId ||
            adminOrder?.assigned_carrier_quote_id ||
            order?.assignedCarrierQuoteId ||
            null
          const orderCarrierId =
            adminOrder?.carrierId ||
            adminOrder?.carrier_id ||
            order?.carrier?.id ||
            null

          let selectedCarrier: CarrierQuote | null = null

          if (isReassignMode) {
            if (orderAssignedQuoteId) {
              selectedCarrier =
                dedupedCarriers.find(
                  (carrier: CarrierQuote) =>
                    String(carrier.id) === String(orderAssignedQuoteId)
                ) || null
            }
            if (!selectedCarrier && orderCarrierId) {
              selectedCarrier =
                dedupedCarriers.find(
                  (carrier: CarrierQuote) =>
                    String(carrier.carrierId || "") === String(orderCarrierId)
                ) || null
            }
          } else {
            const selectedCarrierQuoteId = order.quote.selectedCarrierQuoteId
            selectedCarrier = selectedCarrierQuoteId
              ? dedupedCarriers.find(
                  (carrier: CarrierQuote) =>
                    String(carrier.id) === String(selectedCarrierQuoteId)
                ) || null
              : null
          }

          // If no selected carrier found, choose the cheapest one
          if (!selectedCarrier && dedupedCarriers.length > 0) {
            selectedCarrier = dedupedCarriers.reduce((cheapest: CarrierQuote, current: CarrierQuote) => {
              return current.quote.price < cheapest.quote.price ? current : cheapest;
            });
          }

          // Fallback to first carrier if still no selection
          if (!selectedCarrier) {
            selectedCarrier = transformedCarriers[0];
          }

          if (selectedCarrier) {
            setSelectedDispatchCarrier(selectedCarrier.id);
            selectedDispatchCarrierRef.current = selectedCarrier.id;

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

            // Enforce minimum 4 business days between pickup and delivery (skip Sat/Sun)
            if (initialPickupDate) {
              initialPickupDate = snapToBusinessDay(initialPickupDate)
              const minDelivery = addBusinessDaysToDate(initialPickupDate, 4)
              if (!initialDeliveryDate || initialDeliveryDate < minDelivery) {
                initialDeliveryDate = minDelivery
              } else {
                initialDeliveryDate = snapToBusinessDay(initialDeliveryDate)
                if (initialDeliveryDate < minDelivery) {
                  initialDeliveryDate = minDelivery
                }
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
  }, [order?.quote?.carrierQuotes, order?.quote?.selectedCarrierQuoteId, adminOrder?.assignedCarrierQuoteId, adminOrder?.carrierId, order?.carrier?.id, isOpen, isReassignMode]);

  useEffect(() => {
    const loadManualCarriers = async () => {
      if (!showManualQuoteModal) return
      try {
        setIsManualCarriersLoading(true)
        const response = await fetch("/api/admin/carriers?limit=200")
        const result = await response.json()
        if (response.ok && result?.success) {
          const carriers = (result.carriers || []).map((carrier: any) => ({
            id: carrier.id,
            name: carrier.name,
            dotNumber: carrier.dotNumber || carrier.dot_number || "",
          }))
          setManualCarriers(carriers)
        } else {
          setManualCarriers([])
        }
      } catch (err) {
        console.error("Error loading carriers for manual quote:", err)
        setManualCarriers([])
      } finally {
        setIsManualCarriersLoading(false)
      }
    }

    loadManualCarriers()
  }, [showManualQuoteModal])

  // Removed conflicting date calculation useEffect - dates are now properly calculated 
  // in the carrier selection handler and initial load effect

  const handleDispatch = async () => {
    if (!order || !selectedDispatchCarrier) return

    const selectedCarrier = availableCarriers.find((c) => c.id === selectedDispatchCarrier)
    if (!selectedCarrier) return

    setIsDispatching(true)

    try {
      if (isReassignMode) {
        if (!onReassign) {
          console.error("Reassign mode requires onReassign")
          return
        }
        await onReassign(selectedDispatchCarrier)
      } else {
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
      }
    } catch (error) {
      console.error('Error dispatching order:', error)
    } finally {
      setIsDispatching(false)
    }
  }

  if (!isOpen || !order) return null

  const filteredCarriersForManual = manualCarriers.filter((carrier) =>
    carrier.name.toLowerCase().includes(manualCarrierSearchTerm.toLowerCase()) ||
    (carrier.dotNumber || "").toLowerCase().includes(manualCarrierSearchTerm.toLowerCase()),
  )

  const selectedMatchesCurrentQuote = (() => {
    if (isReassignMode) {
      if (!selectedDispatchCarrier) return false

      // Compare against THIS order's assigned carrier — not quote.selectedCarrierQuoteId.
      // Multi-order quotes share one selectedCarrierQuoteId; using that would disable
      // reassign on sibling orders after the first order was reassigned.
      const orderAssignedQuoteId =
        adminOrder?.assignedCarrierQuoteId ||
        adminOrder?.assigned_carrier_quote_id ||
        order?.assignedCarrierQuoteId ||
        null
      const orderCarrierId =
        adminOrder?.carrierId ||
        adminOrder?.carrier_id ||
        order?.carrier?.id ||
        null

      if (orderAssignedQuoteId && String(selectedDispatchCarrier) === String(orderAssignedQuoteId)) {
        return true
      }

      const selectedCarrier = availableCarriers.find(
        (c) => String(c.id) === String(selectedDispatchCarrier)
      )
      if (
        orderCarrierId &&
        selectedCarrier?.carrierId &&
        String(selectedCarrier.carrierId) === String(orderCarrierId)
      ) {
        return true
      }

      return false
    }

    if (!selectedDispatchCarrier) return false
    const sel = order?.quote?.selectedCarrierQuoteId
    if (sel == null) return false
    if (String(selectedDispatchCarrier) === String(sel)) return true
    return Boolean(
      order.quote?.carrierQuotes?.some(
        (cq: any) =>
          (String(cq?.id) === String(selectedDispatchCarrier) ||
            String(cq?.carrierQuoteId) === String(selectedDispatchCarrier)) &&
          (String(cq?.id) === String(sel) || String(cq?.carrierQuoteId) === String(sel))
      )
    )
  })()

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            {isReassignMode ? "Reassign Carrier" : "Dispatch Order"}
          </h2>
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
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
                onClick={() => {
                  setManualQuoteError(null)
                  setShowManualQuoteModal(true)
                }}
              >
                <Plus className="h-4 w-4" />
                New Quote Carrier
              </Button>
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
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${selectedDispatchCarrier === carrier.id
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

          {!isReassignMode ? (
            <>
              {/* Schedule */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Schedule</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Est. Pickup Date</Label>
                    <Input
                      type="date"
                      value={dispatchPickupDate}
                      onChange={(e) => {
                        const nextPickup = snapToBusinessDay(e.target.value)
                        setDispatchPickupDate(nextPickup)
                        // Keep delivery at least 4 business days after pickup (skip Sat/Sun)
                        if (nextPickup) {
                          const minDelivery = addBusinessDaysToDate(nextPickup, 4)
                          if (!dispatchDeliveryDate || snapToBusinessDay(dispatchDeliveryDate) < minDelivery) {
                            setDispatchDeliveryDate(minDelivery)
                          } else {
                            setDispatchDeliveryDate(snapToBusinessDay(dispatchDeliveryDate))
                          }
                        }
                      }}
                      className="w-full"
                      disabled={!selectedDispatchCarrier}
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Est. Delivery Date</Label>
                    <Input
                      type="date"
                      value={dispatchDeliveryDate}
                      onChange={(e) => {
                        const nextDelivery = snapToBusinessDay(e.target.value)
                        const minDelivery = dispatchPickupDate
                          ? addBusinessDaysToDate(snapToBusinessDay(dispatchPickupDate), 4)
                          : nextDelivery
                        setDispatchDeliveryDate(
                          minDelivery && nextDelivery < minDelivery ? minDelivery : nextDelivery
                        )
                      }}
                      min={dispatchPickupDate ? addBusinessDaysToDate(snapToBusinessDay(dispatchPickupDate), 4) : undefined}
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
                      id="notifyCarrierOnDispatch"
                      checked={notifyCarrierOnDispatch}
                      onChange={(e) => setNotifyCarrierOnDispatch(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Label htmlFor="notifyCarrierOnDispatch" className="text-sm font-normal">
                      Notify assigned carrier
                    </Label>
                  </div>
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
                </div>
              </div>
            </>
          ) : null}

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleDispatch}
              disabled={
                loading ||
                error !== null ||
                availableCarriers.length === 0 ||
                isDispatching ||
                !selectedDispatchCarrier ||
                // Only block when reassigning to the same carrier already on the order.
                // For first dispatch, the selected quote carrier is the expected choice.
                (isReassignMode && selectedMatchesCurrentQuote)
              }
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {isDispatching ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : isReassignMode ? (
                <RefreshCw className="h-4 w-4 mr-2" />
              ) : (
                <Truck className="h-4 w-4 mr-2" />
              )}
              {isDispatching
                ? isReassignMode
                  ? "Reassigning..."
                  : "Dispatching..."
                : isReassignMode
                  ? "Reassign Carrier"
                  : "Dispatch Order"}
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        open={showManualQuoteModal}
        onOpenChange={(open) => {
          setShowManualQuoteModal(open)
          if (!open) {
            setManualQuoteError(null)
            setShowManualCarrierDropdown(false)
            setManualCarrierSearchTerm("")
            setManualQuoteData({
              carrierId: "",
              carrierName: "",
              quoteAmount: 0,
              transitTime: "",
              notes: "",
            })
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Manual Quote</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="manualCarrierSearch">Carrier</Label>
              <div className="relative">
                <Input
                  id="manualCarrierSearch"
                  value={manualCarrierSearchTerm}
                  onChange={(e) => {
                    setManualCarrierSearchTerm(e.target.value)
                    setShowManualCarrierDropdown(true)
                  }}
                  onFocus={() => setShowManualCarrierDropdown(true)}
                  placeholder="Search and select carrier..."
                />
                {showManualCarrierDropdown && manualCarrierSearchTerm && (
                  <div className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {isManualCarriersLoading ? (
                      <div className="px-3 py-2 text-gray-500 flex items-center">
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Searching carriers...
                      </div>
                    ) : filteredCarriersForManual.length > 0 ? (
                      filteredCarriersForManual.map((carrier) => (
                        <div
                          key={carrier.id}
                          className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                          onClick={() => handleManualCarrierSelection(carrier.id, carrier.name)}
                        >
                          <div className="font-medium text-gray-900">{carrier.name}</div>
                          <div className="text-sm text-gray-500">{carrier.dotNumber || "No DOT"}</div>
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-gray-500">No carriers found</div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div>
              <Label htmlFor="manualQuoteAmount">Quote Amount ($)</Label>
              <Input
                id="manualQuoteAmount"
                type="number"
                value={manualQuoteData.quoteAmount || ""}
                onChange={(e) =>
                  setManualQuoteData({ ...manualQuoteData, quoteAmount: Number.parseFloat(e.target.value) || 0 })
                }
                placeholder="Enter quote amount"
              />
            </div>
            <div>
              <Label htmlFor="manualTransitTime">Transit Time</Label>
              <Input
                id="manualTransitTime"
                value={manualQuoteData.transitTime}
                onChange={(e) => setManualQuoteData({ ...manualQuoteData, transitTime: e.target.value })}
                placeholder="e.g., 3-5 days"
              />
            </div>
            <div>
              <Label htmlFor="manualNotes">Notes (Optional)</Label>
              <Textarea
                id="manualNotes"
                value={manualQuoteData.notes}
                onChange={(e) => setManualQuoteData({ ...manualQuoteData, notes: e.target.value })}
                placeholder="Add any notes about this manual quote..."
                rows={3}
              />
            </div>

            {manualQuoteError && <p className="text-sm text-red-600">{manualQuoteError}</p>}

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowManualQuoteModal(false)} disabled={isAddingManualQuote}>
                Cancel
              </Button>
              <Button onClick={handleAddManualQuote} className="bg-blue-600 hover:bg-blue-700" disabled={isAddingManualQuote}>
                {isAddingManualQuote ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Quote"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

