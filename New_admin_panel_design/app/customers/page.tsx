"use client"

// Customer interface
interface Customer {
  id: string
  company_name: string
  contact_person: {
    name: string
    title: string
    email: string
    phone: string
  }
  address: {
    street: string
    city: string
    province: string
    postal_code: string
  }
  account_status: "active" | "inactive" | "suspended" | "pending"
  credit_limit: number
  payment_terms: string
  total_orders: number
  total_revenue: number
  avg_order_value: number
  last_order_date: string
  customer_since: string
  preferred_customer: boolean
  payment_status: "current" | "overdue" | "collections"
}

// Sample customers data
const customersData: Customer[] = [
  {
    id: "CUST-001",
    company_name: "Smith Auto Dealership",
    contact_person: {
      name: "John Smith",
      title: "General Manager",
      email: "john@smithauto.com",
      phone: "(416) 555-0123",
    },
    address: {
      street: "123 Main Street",
      city: "Toronto",
      province: "ON",
      postal_code: "M5V 3A8",
    },
    account_status: "active",
    credit_limit: 50000,
    payment_terms: "Net 30",
    total_orders: 156,
    total_revenue: 287500,
    avg_order_value: 1843,
    last_order_date: "2025-01-10",
    customer_since: "2022-03-15",
    preferred_customer: true,
    payment_status: "current",
  },
  {
    id: "CUST-002",
    company_name: "Metro Motors",
    contact_person: {
      name: "Sarah Wilson",
      title: "Operations Manager",
      email: "sarah@metromotors.com",
      phone: "(514) 555-0789",
    },
    address: {
      street: "456 Boulevard Saint-Laurent",
      city: "Montreal",\
      province: "QC
