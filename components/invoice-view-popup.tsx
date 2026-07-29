"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Loader2, Download, X, CreditCard, CheckCircle, FileText, Landmark, RefreshCw } from "lucide-react"
import { getInvoiceById, updateInvoiceStatus } from "@/lib/api/invoices"
import StripePayment from "@/components/payments/stripe-payment"
import type { Invoice } from "@/lib/api/invoices"
import { transformInvoiceForView } from "@/lib/invoice-transform"
import { cn } from "@/lib/utils"

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)

const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "unpaid":
    case "overdue":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    case "draft":
      return "bg-gray-100 text-gray-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const formatStatus = (status: string) =>
  status
    ?.replace(/_/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ") ?? "—"

/* Match invoice-INV-20260310-0001.html — Central Fleet invoice design */
const INVOICE_VIEW_CSS = `
.invoice-view-sidebar { font-family: 'Inter', system-ui, -apple-system, sans-serif; font-size: 13px; color: #3D3D3D; --green: #1E6B3A; --green-light: #EEF6F1; --charcoal: #1A1A1A; --body-text: #3D3D3D; --muted: #6B6B6B; --border: #E2E6E4; --surface: #F7F9F8; --white: #FFFFFF; --mono: 'Courier New', Courier, monospace; }
.invoice-view-sidebar .invoice-page { max-width: 820px; margin: 0 auto; background: var(--white); border-radius: 6px; overflow: hidden; box-shadow: 0 2px 20px rgba(0,0,0,0.08); }
.invoice-view-sidebar .inv-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 36px 48px 28px; border-bottom: 2px solid var(--green); }
.invoice-view-sidebar .inv-header__logo img { height: 80px; width: auto; display: block; }
.invoice-view-sidebar .inv-header__company { text-align: right; }
.invoice-view-sidebar .inv-header__company-name { font-size: 15px; font-weight: 700; color: var(--charcoal); letter-spacing: -0.01em; margin-bottom: 6px; }
.invoice-view-sidebar .inv-header__company-details { font-size: 12px; color: var(--muted); line-height: 1.75; }
.invoice-view-sidebar .inv-header__company-details a { color: var(--muted); text-decoration: none; }
.invoice-view-sidebar .inv-title-band { display: flex; justify-content: space-between; align-items: flex-end; padding: 24px 48px 20px; border-bottom: 1px solid var(--border); }
.invoice-view-sidebar .inv-title-band__left .inv-label { font-size: 28px; font-weight: 700; color: var(--charcoal); letter-spacing: 0.06em; text-transform: uppercase; }
.invoice-view-sidebar .inv-number { display: inline-block; margin-top: 6px; padding: 3px 10px; background: var(--green-light); border: 1px solid #C2DDD0; border-radius: 20px; font-size: 11.5px; font-weight: 600; color: var(--green); letter-spacing: 0.04em; }
.invoice-view-sidebar .inv-meta { text-align: right; }
.invoice-view-sidebar .inv-meta__row { display: flex; justify-content: flex-end; gap: 16px; margin-bottom: 4px; }
.invoice-view-sidebar .inv-meta__label { font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); }
.invoice-view-sidebar .inv-meta__value { font-size: 12.5px; font-weight: 600; color: var(--charcoal); min-width: 110px; text-align: right; }
.invoice-view-sidebar .inv-meta__value.due { color: var(--green); }
.invoice-view-sidebar .inv-info-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; padding: 0 48px; margin: 28px 0 0; }
.invoice-view-sidebar .inv-info-cell { padding: 0 24px 24px 0; }
.invoice-view-sidebar .inv-info-cell:not(:last-child) { border-right: 1px solid var(--border); padding-right: 24px; }
.invoice-view-sidebar .inv-info-cell:not(:first-child) { padding-left: 24px; }
.invoice-view-sidebar .inv-info-cell__label { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--green); margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--green-light); }
.invoice-view-sidebar .inv-info-cell__name { font-size: 13px; font-weight: 600; color: var(--charcoal); margin-bottom: 3px; line-height: 1.4; }
.invoice-view-sidebar .inv-info-cell__detail { font-size: 12px; color: var(--body-text); line-height: 1.65; white-space: pre-line; }
.invoice-view-sidebar .inv-divider { height: 1px; background: var(--border); margin: 24px 48px; }
.invoice-view-sidebar .inv-table-wrap { padding: 0 48px; margin-bottom: 28px; }
.invoice-view-sidebar .inv-table-section-label { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--green); margin-bottom: 12px; }
.invoice-view-sidebar .inv-table { width: 100%; border-collapse: collapse; }
.invoice-view-sidebar .inv-table thead tr { border-bottom: 2px solid var(--green); }
.invoice-view-sidebar .inv-table thead th { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); padding: 0 0 10px; text-align: left; }
.invoice-view-sidebar .inv-table thead th.right { text-align: right; }
.invoice-view-sidebar .inv-table tbody tr { border-bottom: 1px solid var(--border); }
.invoice-view-sidebar .inv-table tbody tr:last-child { border-bottom: none; }
.invoice-view-sidebar .inv-table tbody td { padding: 13px 0; vertical-align: top; font-size: 12.5px; color: var(--body-text); }
.invoice-view-sidebar .inv-table tbody td.right { text-align: right; font-weight: 500; }
.invoice-view-sidebar .td-vehicle .vehicle-name { font-weight: 600; color: var(--charcoal); margin-bottom: 1px; }
.invoice-view-sidebar .td-vin { font-family: var(--mono); font-size: 11.5px; color: var(--body-text); letter-spacing: 0.04em; white-space: nowrap; }
.invoice-view-sidebar .td-service .service-badge { display: inline-block; padding: 2px 8px; background: var(--green-light); border-radius: 3px; font-size: 11px; font-weight: 500; color: var(--green); }
.invoice-view-sidebar .tr-surcharge td { padding: 8px 0; font-size: 12px; color: var(--muted); }
.invoice-view-sidebar .tr-surcharge .td-vin, .invoice-view-sidebar .tr-surcharge .td-vehicle { color: var(--muted); font-size: 12px; font-family: inherit; }
.invoice-view-sidebar .inv-totals-wrap { display: flex; justify-content: flex-end; padding: 0 48px; margin-bottom: 36px; }
.invoice-view-sidebar .inv-totals { width: 260px; }
.invoice-view-sidebar .inv-totals__row { display: flex; justify-content: space-between; align-items: center; padding: 7px 0; border-bottom: 1px solid var(--border); font-size: 12.5px; }
.invoice-view-sidebar .inv-totals__row:last-child { border-bottom: none; }
.invoice-view-sidebar .inv-totals__row .label { color: var(--muted); font-weight: 400; }
.invoice-view-sidebar .inv-totals__row .value { font-weight: 500; color: var(--body-text); }
.invoice-view-sidebar .inv-totals__total { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding: 11px 12px; background: var(--green-light); border-left: 3px solid var(--green); border-radius: 0 4px 4px 0; }
.invoice-view-sidebar .inv-totals__total .label { font-size: 13px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.06em; }
.invoice-view-sidebar .inv-totals__total .value { font-size: 16px; font-weight: 700; color: var(--green); }
.invoice-view-sidebar .inv-footer { background: var(--surface); border-top: 2px solid var(--green); padding: 18px 48px; text-align: center; }
.invoice-view-sidebar .inv-footer__text { font-size: 11.5px; color: var(--muted); line-height: 1.7; }
.invoice-view-sidebar .inv-footer__text strong { color: var(--body-text); font-weight: 600; }
.invoice-view-sidebar .inv-footer__text a { color: var(--green); text-decoration: none; font-weight: 500; }
.invoice-view-sidebar .inv-footer__legal { margin-top: 6px; font-size: 10.5px; color: #ABABAB; }
@media (max-width: 640px) {
  .invoice-view-sidebar .invoice-page { border-radius: 0; box-shadow: none; }
  .invoice-view-sidebar .inv-header { flex-direction: column; align-items: flex-start; padding: 16px 16px 20px; gap: 16px; }
  .invoice-view-sidebar .inv-header__logo img { height: 56px; }
  .invoice-view-sidebar .inv-header__company { text-align: left; }
  .invoice-view-sidebar .inv-title-band { flex-direction: column; align-items: flex-start; gap: 12px; padding: 16px 16px 14px; }
  .invoice-view-sidebar .inv-title-band__left .inv-label { font-size: 22px; }
  .invoice-view-sidebar .inv-meta { width: 100%; }
  .invoice-view-sidebar .inv-meta__row { justify-content: flex-start; }
  .invoice-view-sidebar .inv-info-grid { grid-template-columns: 1fr; gap: 16px; padding: 0 16px; margin-top: 16px; }
  .invoice-view-sidebar .inv-info-cell { border-right: none; border-bottom: 1px solid var(--border); padding: 0 0 16px 0; }
  .invoice-view-sidebar .inv-info-cell:not(:last-child) { padding-right: 0; padding-bottom: 16px; }
  .invoice-view-sidebar .inv-info-cell:not(:first-child) { padding-left: 0; }
  .invoice-view-sidebar .inv-divider { margin: 16px 16px; }
  .invoice-view-sidebar .inv-table-wrap { padding: 0 16px; margin-bottom: 20px; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .invoice-view-sidebar .inv-table { min-width: 280px; }
  .invoice-view-sidebar .inv-totals-wrap { padding: 0 16px; margin-bottom: 24px; justify-content: flex-start; }
  .invoice-view-sidebar .inv-totals { width: 100%; max-width: 280px; }
  .invoice-view-sidebar .inv-footer { padding: 14px 16px; }
}
`

interface InvoiceViewPopupProps {
  isOpen: boolean
  onClose: () => void
  invoiceId: string | null
  /** When true, fetch draft invoice (e.g. for Invoice Information card "View" on draft) */
  isDraft?: boolean
  /** Called after payment is processed (e.g. refresh list on invoice list page) */
  onPaymentProcessed?: () => void
  /** When false, hide Process Payment and Download PDF (e.g. customer portal) */
  showProcessPayment?: boolean
  /** When true, show customer payment methods (Pay with Stripe, Pay by Check, Bank Transfer) like invoice detail page */
  showCustomerPaymentMethods?: boolean
}

const LOGO_SRC = "/centralfleet.jpeg"

export function InvoiceViewPopup({ isOpen, onClose, invoiceId, isDraft, onPaymentProcessed, showProcessPayment = true, showCustomerPaymentMethods = false }: InvoiceViewPopupProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [isSyncingZohoInvoice, setIsSyncingZohoInvoice] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false)
  const [isSavingPayment, setIsSavingPayment] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "",
    reference: "",
    date: new Date().toISOString().split("T")[0],
  })

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
      document.body.style.touchAction = "none"
    } else {
      document.body.style.overflow = ""
      document.body.style.touchAction = ""
    }
    return () => {
      document.body.style.overflow = ""
      document.body.style.touchAction = ""
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !invoiceId) {
      setInvoice(null)
      setError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    getInvoiceById(invoiceId, isDraft ? { status: 'draft' } : undefined)
      .then((data) => {
        if (!cancelled) setInvoice(data || null)
        if (!data && !cancelled) setError("Invoice not found")
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load invoice")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, invoiceId])

  useEffect(() => {
    if (invoice && !isDraft) {
      setPaymentForm((prev) => ({
        ...prev,
        amount: String(invoice.total_amount ?? ""),
        date: new Date().toISOString().split("T")[0],
      }))
    }
  }, [invoice, isDraft])

  const handleProcessPayment = async () => {
    if (!invoiceId || !paymentForm.amount || !paymentForm.method) return
    try {
      setIsSavingPayment(true)
      const updated = await updateInvoiceStatus(invoiceId, {
        status: "paid",
        payment_data: {
          payment_method: paymentForm.method,
          payment_reference: paymentForm.reference || undefined,
          paid_date: paymentForm.date || undefined,
        },
      })
      if (updated) {
        setInvoice(updated)
        setIsPaymentModalOpen(false)
        setPaymentForm({ amount: "", method: "", reference: "", date: new Date().toISOString().split("T")[0] })
        onPaymentProcessed?.()
      }
    } catch {
      setError("Failed to process payment")
    } finally {
      setIsSavingPayment(false)
    }
  }

  const handleCustomerPaymentMethod = (method: string) => {
    if (method === "stripe") {
      setIsStripeModalOpen(true)
      return
    }
    const paymentInfo: Record<string, { name: string; description: string; processing: string }> = {
      check: {
        name: "Check Payment",
        description: "Mail a check to our office address. Please include invoice number in memo.",
        processing: "5-7 business days",
      },
      bank_transfer: {
        name: "Bank Transfer (ACH)",
        description: "Direct bank transfer. Contact us for banking details.",
        processing: "1-3 business days",
      },
    }
    const info = paymentInfo[method]
    if (info && invoice) {
      alert(
        `Payment Method: ${info.name}\n\n${info.description}\n\nProcessing Time: ${info.processing}\n\nInvoice: ${invoice.invoice_id}\nAmount: $${invoice.total_amount?.toLocaleString()}\n\nContact billing@centralfleet.ca to complete.`
      )
    }
  }

  const handleStripePaymentSuccess = () => {
    setIsStripeModalOpen(false)
    if (invoiceId) {
      getInvoiceById(invoiceId)
        .then((updated) => {
          if (updated) setInvoice(updated)
        })
        .catch(() => {})
    }
    onPaymentProcessed?.()
  }

  const handleSyncZohoInvoice = async () => {
    if (!invoice || isDraft) return

    const orderNumericId = invoice.order?.id ?? invoice.order_id ?? invoice.orderId
    if (!orderNumericId) {
      setError("No associated order found for Zoho sync")
      return
    }

    setIsSyncingZohoInvoice(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/orders/${orderNumericId}`, {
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
        throw new Error(result.error || "Failed to sync invoice to Zoho Books")
      }

      const refreshed = await getInvoiceById(invoice.invoice_id ?? invoiceId!, isDraft ? { status: "draft" } : undefined)
      if (refreshed) {
        setInvoice(refreshed)
      }
      onPaymentProcessed?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync invoice to Zoho Books")
    } finally {
      setIsSyncingZohoInvoice(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!invoiceId) return
    setDownloading(true)
    try {
      const base = typeof window !== "undefined" ? window.location.origin : ""
      const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/admin")
      const pdfPath = isAdminRoute
        ? `/api/admin/invoices/${encodeURIComponent(invoiceId)}/pdf`
        : `/api/invoices/${encodeURIComponent(invoiceId)}/pdf`
      const res = await fetch(`${base}${pdfPath}`)
      if (!res.ok) throw new Error("PDF failed")
      const blob = await res.blob()
      if (!blob || blob.size === 0) {
        throw new Error("PDF response was empty (0B)")
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${invoiceId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError("Failed to download PDF")
    } finally {
      setDownloading(false)
    }
  }

  const data = invoice ? transformInvoiceForView(invoice) : null

  return (
    <>
      {/* Backdrop - high z-index so popup is on top on mobile */}
      <div
        className={cn(
          "fixed inset-0 z-[100] bg-black/40 transition-opacity duration-200 touch-none",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Right sidebar - full width on mobile, full viewport height */}
      <aside
        className={cn(
          "fixed top-0 right-0 z-[100] w-full max-w-[840px] h-full min-h-[100dvh] max-h-[100dvh] bg-white shadow-xl flex flex-col transition-transform duration-200 ease-out overscroll-contain",
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        )}
        role="dialog"
        aria-label="Invoice"
        aria-modal="true"
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between border-b px-3 sm:px-4 py-3 shrink-0 gap-2 min-h-[52px]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-semibold truncate">Invoice</h2>
            {invoice && (
              <Badge className={cn("text-xs font-medium shrink-0", getStatusColor(invoice.status))} variant="secondary">
                {formatStatus(invoice.status)}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {data && showProcessPayment && !isDraft && !invoice?.zohoInvoiceId && (
              <Button
                size="sm"
                onClick={handleSyncZohoInvoice}
                disabled={isSyncingZohoInvoice}
                className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSyncingZohoInvoice ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 sm:mr-1" />
                )}
                <span className="hidden sm:inline">
                  {isSyncingZohoInvoice ? "Syncing…" : "Sync to Zoho"}
                </span>
              </Button>
            )}
            {data && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3"
              >
                {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 sm:mr-1" />}
                <span className="hidden sm:inline">{downloading ? "Downloading…" : "Download PDF"}</span>
              </Button>
            )}
            <Button size="icon" variant="ghost" onClick={onClose} className="min-h-[44px] min-w-[44px] shrink-0">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
        <div className="overflow-auto flex-1 bg-[#F0F2F1] p-3 sm:p-4 overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#1E6B3A]" />
            </div>
          )}
          {error && (
            <div className="text-center py-12 text-red-600">{error}</div>
          )}
          {data && !loading && (
            <>
              <style dangerouslySetInnerHTML={{ __html: INVOICE_VIEW_CSS }} />
              <div className="invoice-view-sidebar">
                <div className="invoice-page">
                  <header className="inv-header">
                    <div className="inv-header__logo">
                      <img src={LOGO_SRC} alt="Central Fleet" />
                    </div>
                    <div className="inv-header__company">
                      <div className="inv-header__company-name">{data.company.name}</div>
                      <div className="inv-header__company-details">
                        {data.company.address.street}<br />
                        {data.company.address.city}, {data.company.address.province} {data.company.address.postalCode}<br />
                        {data.company.phone}<br />
                        <a href={`mailto:${data.company.email}`}>{data.company.email}</a>
                      </div>
                    </div>
                  </header>
                  <div className="inv-title-band">
                    <div className="inv-title-band__left">
                      <div className="inv-label">Invoice</div>
                      <span className="inv-number">{data.number}</span>
                    </div>
                    <div className="inv-meta">
                      <div className="inv-meta__row">
                        <span className="inv-meta__label">Invoice Date</span>
                        <span className="inv-meta__value">{data.issueDate}</span>
                      </div>
                      <div className="inv-meta__row">
                        <span className="inv-meta__label">Due Date</span>
                        <span className="inv-meta__value due">{data.dueDate}</span>
                      </div>
                    </div>
                  </div>
                  <div className="inv-info-grid">
                    <div className="inv-info-cell">
                      <div className="inv-info-cell__label">Bill To</div>
                      <div className="inv-info-cell__name">{data.billToName}</div>
                      <div className="inv-info-cell__detail">{data.billToDetails}</div>
                    </div>
                    <div className="inv-info-cell">
                      <div className="inv-info-cell__label">Pickup Location</div>
                      <div className="inv-info-cell__detail">{data.pickupDetails}</div>
                    </div>
                    <div className="inv-info-cell">
                      <div className="inv-info-cell__label">Delivery Location</div>
                      <div className="inv-info-cell__detail">{data.deliveryDetails}</div>
                    </div>
                  </div>
                  <div className="inv-divider" />
                  <div className="inv-table-wrap">
                    <div className="inv-table-section-label">Transport Services</div>
                    <table className="inv-table">
                      <thead>
                        <tr>
                          <th style={{ width: "22%" }}>Vehicle</th>
                          <th style={{ width: "28%" }}>VIN</th>
                          <th style={{ width: "36%" }}>Service Type</th>
                          <th className="right" style={{ width: "14%" }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.lineItems.map((row, i) => (
                          <tr key={i}>
                            <td className="td-vehicle">
                              <div className="vehicle-name">{row.vehicleName}</div>
                            </td>
                            <td className="td-vin">{row.vin}</td>
                            <td className="td-service">
                              <span className="service-badge">{row.serviceLabel}</span>
                            </td>
                            <td className="right">{row.amount}</td>
                          </tr>
                        ))}
                        <tr className="tr-surcharge">
                          <td className="td-vehicle" colSpan={2}>Fuel Surcharge</td>
                          <td className="td-service" />
                          <td className="right">{data.fuelSurcharge}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="inv-totals-wrap">
                    <div className="inv-totals">
                      <div className="inv-totals__row">
                        <span className="label">Subtotal</span>
                        <span className="value">{data.subtotalLabel}</span>
                      </div>
                      {data.taxRows.map((row, idx) => (
                        <div className="inv-totals__row" key={`tax-${idx}`}>
                          <span className="label">{row.label}</span>
                          <span className="value">{row.amountFormatted}</span>
                        </div>
                      ))}
                      <div className="inv-totals__total">
                        <span className="label">Total Due</span>
                        <span className="value">{data.totalDue}</span>
                      </div>
                    </div>
                  </div>
                  <footer className="inv-footer">
                    <div className="inv-footer__text">
                      Questions about this invoice? Contact our accounting team at <strong>{data.company.phone}</strong> or email{" "}
                      <a href={`mailto:${data.company.email}`}>{data.company.email}</a>
                    </div>
                    <div className="inv-footer__legal">{data.footerLegal}</div>
                  </footer>
                </div>
              </div>
              {showCustomerPaymentMethods && !isDraft && invoice && invoice.status !== "paid" && invoice.status !== "cancelled" && invoice.status !== "draft" && (
                <div className="mt-4 px-4 pb-4 space-y-3">
                  <p className="text-sm font-medium text-gray-700">Payment Methods</p>
                  <p className="text-lg font-bold text-green-600">
                    {formatCurrency(invoice.total_amount ?? 0)}
                  </p>
                  <Button
                    onClick={() => handleCustomerPaymentMethod("stripe")}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white justify-between text-sm"
                  >
                    <div className="flex items-center">
                      <CreditCard className="h-4 w-4 mr-2" />
                      <span>Pay with Stripe</span>
                    </div>
                    <span className="text-xs">Instant</span>
                  </Button>
                  <Button
                    onClick={() => handleCustomerPaymentMethod("check")}
                    variant="outline"
                    className="w-full justify-between hover:bg-gray-50 text-sm"
                  >
                    <div className="flex items-center">
                      <FileText className="h-4 w-4 mr-2" />
                      <span>Pay by Check</span>
                    </div>
                    <span className="text-xs text-gray-500">5-7 days</span>
                  </Button>
                  <Button
                    onClick={() => handleCustomerPaymentMethod("bank_transfer")}
                    variant="outline"
                    className="w-full justify-between hover:bg-gray-50 text-sm"
                  >
                    <div className="flex items-center">
                      <Landmark className="h-4 w-4 mr-2" />
                      <span>Bank Transfer</span>
                    </div>
                    <span className="text-xs text-gray-500">1-3 days</span>
                  </Button>
                </div>
              )}
              {showProcessPayment && !isDraft && invoice && invoice.status !== "paid" && invoice.status !== "cancelled" && invoice.status !== "draft" && (
                <div className="mt-4 px-4 pb-4">
                  <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                        <CreditCard className="h-4 w-4 mr-2" />
                        Process Payment
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md z-[110]" overlayClassName="z-[110]">
                      <DialogHeader>
                        <DialogTitle>Process Payment</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Payment Amount</Label>
                          <Input
                            type="number"
                            value={paymentForm.amount}
                            onChange={(e) => setPaymentForm((prev) => ({ ...prev, amount: e.target.value }))}
                            placeholder={formatCurrency(invoice.total_amount)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Payment Method</Label>
                          <Select value={paymentForm.method} onValueChange={(value) => setPaymentForm((prev) => ({ ...prev, method: value }))}>
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="credit_card">Credit Card</SelectItem>
                              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                              <SelectItem value="check">Check</SelectItem>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="wire_transfer">Wire Transfer</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Payment Reference</Label>
                          <Input
                            value={paymentForm.reference}
                            onChange={(e) => setPaymentForm((prev) => ({ ...prev, reference: e.target.value }))}
                            placeholder="Transaction ID, check number, etc."
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Payment Date</Label>
                          <Input
                            type="date"
                            value={paymentForm.date}
                            onChange={(e) => setPaymentForm((prev) => ({ ...prev, date: e.target.value }))}
                            className="mt-1"
                          />
                        </div>
                        <div className="flex gap-2 pt-4">
                          <Button
                            onClick={handleProcessPayment}
                            disabled={!paymentForm.amount || !paymentForm.method || isSavingPayment}
                            className="flex-1"
                          >
                            {isSavingPayment ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                            Process Payment
                          </Button>
                          <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Stripe payment modal (customer) - above popup */}
      {showCustomerPaymentMethods && invoice && (
        <Dialog open={isStripeModalOpen} onOpenChange={setIsStripeModalOpen}>
          <DialogContent className="max-w-lg z-[110]" overlayClassName="z-[110]">
            <DialogHeader>
              <DialogTitle>Pay Invoice {invoice.invoice_id}</DialogTitle>
              <DialogDescription>
                Complete your payment securely using Stripe. Your payment information is encrypted and secure.
              </DialogDescription>
            </DialogHeader>
            <StripePayment
              invoiceId={invoice.invoice_id}
              amount={invoice.total_amount ?? 0}
              currency="CAD"
              onSuccess={handleStripePaymentSuccess}
              onCancel={() => setIsStripeModalOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
