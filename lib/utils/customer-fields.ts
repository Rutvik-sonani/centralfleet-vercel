"use client";

/**
 * Utility functions to extract only customer-visible fields from order and quote data
 * These filters ensure that only customer-relevant changes trigger UI updates
 */

export interface CustomerOrderData {
  id: number;
  order_id: string;
  status: string;
  carrier_name?: string;
  carrier_contact?: string;
  carrier_phone?: string;
  carrier_email?: string;
  tracking_number?: string;
  estimated_pickup_date?: string;
  actual_pickup_date?: string;
  estimated_delivery_date?: string;
  actual_delivery_date?: string;
  customerPrice?: number;
  updated_at: string;
  quote?: {
    id: number;
    quoteId: string;
    pickupAddress: string;
    pickupCity: string;
    pickupState: string;
    deliveryAddress: string;
    deliveryCity: string;
    deliveryState: string;
    totalPrice?: number;
    pickupContactName?: string;
    pickupContactPhone?: string;
    deliveryContactName?: string;
    deliveryContactPhone?: string;
    pickupInstructions?: string;
    deliveryInstructions?: string;
  };
  vehicle?: {
    id: number;
    year: number;
    make: string;
    model: string;
    vin?: string;
    condition: string;
    transportType: string;
  };
  carrier?: {
    id: string;
    name: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
  };
  invoice?: {
    id: number;
    invoiceNumber: string;
    number: string;
    status: string;
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue";
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue";
    amountDue: number;
    amountPaid?: number;
    dueDate: string;
    sentDate?: string;
    paidDate?: string;
    paymentMethod?: string;
  };
}

export interface CustomerQuoteData {
  id: string;
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_expired";
  statusLabel: string;
  requestDate: string;
  responseDate?: string;
  acceptedDate?: string;
  rejectedDate?: string;
  rejectionReason?: string;
  route: {
    from: string;
    to: string;
    pickup: {
      address: string;
      date: string;
      contact: string;
      phone: string;
      notes: string;
    };
    delivery: {
      address: string;
      date: string;
      contact: string;
      phone: string;
      notes: string;
    };
  };
  vehicles: Array<{
    id: string;
    year: string;
    make: string;
    model: string;
    vin: string;
    condition: string;
    transportType: string;
  }>;
  pricing?: {
    pricePerVehicle: number;
    totalPrice: number;
    validUntil: string;
  };
  specialInstructions?: string;
  generatedOrderIds?: string[];
}

/**
 * Extract customer-visible fields from order data
 * Excludes admin-only fields like internal notes, admin actions, etc.
 */
export function extractCustomerOrderFields(order: any): CustomerOrderData {
  return {
    id: order.id,
    order_id: order.order_id,
    status: order.status,
    carrier_name: order.carrier_name,
    carrier_contact: order.carrier_contact,
    carrier_phone: order.carrier_phone,
    carrier_email: order.carrier_email,
    tracking_number: order.tracking_number,
    estimated_pickup_date: order.estimated_pickup_date,
    actual_pickup_date: order.actual_pickup_date,
    estimated_delivery_date: order.estimated_delivery_date,
    actual_delivery_date: order.actual_delivery_date,
    customerPrice: order.customerPrice,
    updated_at: order.updated_at,
    quote: order.quote ? {
      id: order.quote.id,
      quoteId: order.quote.quoteId,
      pickupAddress: order.quote.pickupAddress,
      pickupCity: order.quote.pickupCity,
      pickupState: order.quote.pickupState,
      deliveryAddress: order.quote.deliveryAddress,
      deliveryCity: order.quote.deliveryCity,
      deliveryState: order.quote.deliveryState,
      totalPrice: order.quote.totalPrice,
      pickupContactName: order.quote.pickupContactName,
      pickupContactPhone: order.quote.pickupContactPhone,
      deliveryContactName: order.quote.deliveryContactName,
      deliveryContactPhone: order.quote.deliveryContactPhone,
      pickupInstructions: order.quote.pickupInstructions,
      deliveryInstructions: order.quote.deliveryInstructions,
    } : undefined,
    vehicle: order.vehicle ? {
      id: order.vehicle.id,
      year: order.vehicle.year,
      make: order.vehicle.make,
      model: order.vehicle.model,
      type: order.vehicle.type,
      vin: order.vehicle.vin,
      condition: order.vehicle.condition,
      transportType: order.vehicle.transportType,
    } : undefined,
    carrier: order.carrier ? {
      id: order.carrier.id,
      name: order.carrier.name,
      contactName: order.carrier.contactName,
      contactPhone: order.carrier.contactPhone,
      contactEmail: order.carrier.contactEmail,
    } : undefined,
    invoice: order.invoice ? {
      id: order.invoice.id,
      invoiceNumber: order.invoice.invoiceNumber,
      number: order.invoice.number,
      status: order.invoice.status,
      paymentStatus: order.invoice.paymentStatus,
      invoiceStatus: order.invoice.invoiceStatus,
      amountDue: order.invoice.amountDue,
      amountPaid: order.invoice.amountPaid,
      dueDate: order.invoice.dueDate,
      sentDate: order.invoice.sentDate,
      paidDate: order.invoice.paidDate,
      paymentMethod: order.invoice.paymentMethod,
    } : undefined,
  };
}

/**
 * Extract customer-visible fields from quote data
 * Excludes admin-only fields like carrier costs, internal notes, etc.
 */
export function extractCustomerQuoteFields(quote: any): CustomerQuoteData {
  return {
    id: quote.id,
    status: quote.status,
    statusLabel: quote.statusLabel,
    requestDate: quote.requestDate,
    responseDate: quote.responseDate,
    acceptedDate: quote.acceptedDate,
    rejectedDate: quote.rejectedDate,
    rejectionReason: quote.rejectionReason,
    route: {
      from: quote.route.from,
      to: quote.route.to,
      pickup: {
        address: quote.route.pickup.address,
        date: quote.route.pickup.date,
        contact: quote.route.pickup.contact,
        phone: quote.route.pickup.phone,
        notes: quote.route.pickup.notes,
      },
      delivery: {
        address: quote.route.delivery.address,
        date: quote.route.delivery.date,
        contact: quote.route.delivery.contact,
        phone: quote.route.delivery.phone,
        notes: quote.route.delivery.notes,
      },
    },
    vehicles: quote.vehicles.map((vehicle: any) => ({
      id: vehicle.id,
      year: vehicle.year,
      make: vehicle.make,
      model: vehicle.model,
      type: vehicle.type,
      vin: vehicle.vin,
      condition: vehicle.condition,
      transportType: vehicle.transportType,
    })),
    pricing: quote.pricing ? {
      pricePerVehicle: quote.pricing.pricePerVehicle,
      totalPrice: quote.pricing.totalPrice,
      validUntil: quote.pricing.validUntil,
    } : undefined,
    specialInstructions: quote.specialInstructions,
    generatedOrderIds: quote.generatedOrderIds,
  };
}