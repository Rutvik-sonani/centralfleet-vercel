/*
  React-PDF based generator for pixel-accurate invoice PDFs without relying on DOM capture.
  This avoids CSP/CDN issues and works entirely in the client using @react-pdf/renderer.
*/
import path from 'path'
import { existsSync, readFileSync } from 'fs'
import { formatAddressLine } from './format-address'

export type ReactPDFInvoice = {
  number: string
  issueDate: string
  dueDate: string
  subtotal: number
  tax: number
  taxRate: number
  amount: number
  customer: {
    name: string
    company: string
    phone: string
    email: string
    billingAddress: {
      street: string
      city: string
      province: string
      postalCode: string
    }
  }
  company: {
    name: string
    address: {
      street: string
      city: string
      province: string
      postalCode: string
    }
    phone: string
    email: string
    taxId: string
  }
  lineItems: Array<{
    description: string
    details: string
    quantity: number
    unitPrice: number
    total: number
  }>
  // Enhanced fields for better data display
  pickupLocation?: {
    address: string
    city: string
    state: string
    zip: string
    country?: string
  } | null
  deliveryLocation?: {
    address: string
    city: string
    state: string
    zip: string
    country?: string
  } | null
  vehicles?: Array<{
    id: number
    year: string
    make: string
    model: string
    vin: string
  }> | null
  order?: {
    id: string
    status: string
    vehicle: string
    route: string
    vehicleId?: number
  }
  // Tax breakdown
  gstRate?: number
  gstAmount?: number
  qstRate?: number
  qstAmount?: number
  hstRate?: number
  hstAmount?: number
  pstRate?: number
  pstAmount?: number
  terms?: string[]
  /** For new green design: fuel surcharge amount (display only) */
  fuelSurcharge?: number
}    

export async function generateInvoicePDFReact(data: ReactPDFInvoice): Promise<void> {
  const reactPdf = await import('@react-pdf/renderer')
  const { pdf, Document, Page, Text, View, StyleSheet } = reactPdf

  const styles = StyleSheet.create({
    page: { paddingTop: 28, paddingHorizontal: 28, paddingBottom: 28, fontSize: 10, fontFamily: 'Helvetica', color: '#111827' },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    brand: { color: '#2563eb', fontSize: 22, fontWeight: 700 },
    companyLine: { color: '#2563eb', marginTop: 2 },
    title: { color: '#2563eb', fontSize: 28, fontWeight: 800 }, 
    infoCard: { marginTop: 6, alignItems: 'flex-end' },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    infoLabel: { backgroundColor: '#2563eb', color: '#ffffff', paddingVertical: 4, paddingHorizontal: 6, fontWeight: 700, borderTopLeftRadius: 3, borderBottomLeftRadius: 3 },
    infoValue: { borderWidth: 1, borderColor: '#2563eb', paddingVertical: 4, paddingHorizontal: 8, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
    rule: { height: 2, backgroundColor: '#2563eb', marginTop: 12, marginBottom: 14 },
    card: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 6, padding: 14, marginTop: 14, backgroundColor: '#ffffff' },
    cardTitle: { color: '#2563eb', fontWeight: 700, textTransform: 'uppercase' },
    cardAccent: { width: 28, height: 2, backgroundColor: '#2563eb', marginTop: 2, marginBottom: 6 },
    row2: { flexDirection: 'row', gap: 12 },
    half: { flex: 1 },
    table: { width: '100%', marginTop: 14 },
    thRow: { flexDirection: 'row', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700 },
    th: { paddingVertical: 8, paddingHorizontal: 4, borderRightWidth: 1, borderRightColor: '#ffffff', fontSize: 9 },
    tdRow: { flexDirection: 'row', borderLeftWidth: 1, borderLeftColor: '#E2E8F0', borderRightWidth: 1, borderRightColor: '#E2E8F0' },
    td: { paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    amountCell: { textAlign: 'right', fontWeight: 700 },
    totalsWrap: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
    totalsBox: { width: 210, borderWidth: 1, borderColor: '#E2E8F0' },
    totalsRow: { flexDirection: 'row' },
    totalsLabel: { flexGrow: 1, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: '#F8FAFC', color: '#2563eb', fontWeight: 700, borderRightWidth: 1, borderRightColor: '#E2E8F0', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    totalsAmount: { width: 100, paddingVertical: 8, paddingHorizontal: 10, textAlign: 'right', fontWeight: 700, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    totalBarRow: { flexDirection: 'row' },
    totalBarLabel: { flexGrow: 1, backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, paddingVertical: 10, paddingHorizontal: 10 },
    totalBarAmount: { width: 100, backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 700, paddingVertical: 10, paddingHorizontal: 10, textAlign: 'right' },
    footer: { marginTop: 16, fontSize: 9, textAlign: 'center', color: '#6b7280', borderTopWidth: 2, borderTopColor: '#2563eb', paddingTop: 10 }
  })

  const currency = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const firstItem = data.lineItems?.[0]

  const InvoiceDoc = () => (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>{data.company.name}</Text>
            <Text style={styles.companyLine}>{data.company.address.street}</Text>
            <Text style={styles.companyLine}>{`${data.company.address.city}, ${data.company.address.province} ${data.company.address.postalCode}`}</Text>
            <Text style={styles.companyLine}>{data.company.phone}</Text>
            <Text style={styles.companyLine}>{data.company.email}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.title}>Invoice</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Invoice #</Text>
                <Text style={styles.infoValue}>{data.number}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Invoice Date</Text>
                <Text style={styles.infoValue}>{data.issueDate}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Due Date</Text>
                <Text style={styles.infoValue}>{data.dueDate}</Text>
              </View>
            </View>
          </View>
        </View>
        <View style={styles.rule} />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bill To</Text>
          <View style={styles.cardAccent} />
          <Text>{data.customer.company}</Text>
          <Text>{data.customer.name}</Text>
          <Text>{data.customer.billingAddress.street}</Text>
          <Text>{`${data.customer.billingAddress.city}, ${data.customer.billingAddress.province} ${data.customer.billingAddress.postalCode}`}</Text>
          {data.customer.phone && <Text>Phone: {data.customer.phone}</Text>}
          {data.customer.email && <Text>Email: {data.customer.email}</Text>}
        </View>

        <View style={[styles.row2, { marginTop: 8 }]}>
          <View style={[styles.card, styles.half]}> 
            <Text style={styles.cardTitle}>Pickup Location</Text>
            <View style={styles.cardAccent} />
            {data.pickupLocation ? (
              <View>
                <Text>{data.pickupLocation.address}</Text>
                <Text>
                  {data.pickupLocation.city}, {data.pickupLocation.state}
                  {data.pickupLocation.zip ? ` ${data.pickupLocation.zip}` : ''}
                  {data.pickupLocation.country ? `, ${data.pickupLocation.country}` : ''}
                </Text>
              </View>
            ) : (
              <Text>Pickup location not available</Text>
            )}
          </View>
          <View style={[styles.card, styles.half]}> 
            <Text style={styles.cardTitle}>Delivery Location</Text>
            <View style={styles.cardAccent} />
            {data.deliveryLocation ? (
              <View>
                <Text>{data.deliveryLocation.address}</Text>
                <Text>
                  {data.deliveryLocation.city}, {data.deliveryLocation.state}
                  {data.deliveryLocation.zip ? ` ${data.deliveryLocation.zip}` : ''}
                  {data.deliveryLocation.country ? `, ${data.deliveryLocation.country}` : ''}
                </Text>
              </View>
            ) : (
              <Text>Delivery location not available</Text>
            )}
          </View>
        </View>


        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.th, { width: 45 }]}>Year</Text>
            <Text style={[styles.th, { width: 70 }]}>Make</Text>
            <Text style={[styles.th, { width: 70 }]}>Model</Text>
            <Text style={[styles.th, { width: 85 }]}>VIN</Text>
            <Text style={[styles.th, { width: 180 }]}>Service</Text>
            <Text style={[styles.th, { width: 70, textAlign: 'right', borderRightWidth: 0 }]}>Amount</Text>
          </View>
          {data.vehicles && data.vehicles.length > 0 ? (
            data.vehicles
              .filter(vehicle => !data.order?.vehicleId || vehicle.id === data.order.vehicleId)
              .map((vehicle, idx) => (
                <View key={`vehicle-${idx}`} style={styles.tdRow}>
                  <Text style={[styles.td, { width: 45, fontSize: 9 }]}>{vehicle.year || '—'}</Text>
                  <Text style={[styles.td, { width: 70, fontSize: 9 }]}>{vehicle.make || '—'}</Text>
                  <Text style={[styles.td, { width: 70, fontSize: 9 }]}>{vehicle.model || '—'}</Text>
                  <Text style={[styles.td, { width: 85, fontSize: 8 }]}>
                    {vehicle.vin ? `...${vehicle.vin.slice(-6)}` : '—'}
                  </Text>
                  <Text style={[styles.td, { width: 180, fontSize: 9 }]}>
                    Vehicle Transport Service
                  </Text>
                  <Text style={[styles.td, { width: 70, textAlign: 'right', fontWeight: 700, fontSize: 9 }]}>
                    {currency(data.subtotal)}
                  </Text>
                </View>
              ))
          ) : (
            (data.lineItems && data.lineItems.length > 0 ? data.lineItems : [{ description: firstItem?.description || 'Vehicle Transport Service', total: firstItem?.total ?? data.subtotal }]).map((it, idx) => (
              <View key={`li-${idx}`} style={styles.tdRow}>
                <Text style={[styles.td, { width: 45, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
                <Text style={[styles.td, { width: 85, fontSize: 8 }]}>—</Text>
                <Text style={[styles.td, { width: 180, fontSize: 9 }]}>
                  {it.description.replace(/\s*\(VIN:.*?\)/, '')}
                </Text>
                <Text style={[styles.td, { width: 70, textAlign: 'right', fontWeight: 700, fontSize: 9 }]}>{currency(it.total)}</Text>
              </View>
            ))
          )}
          <View style={styles.tdRow}>
            <Text style={[styles.td, { width: 45, fontSize: 9 }]}>—</Text>
            <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
            <Text style={[styles.td, { width: 70, fontSize: 9 }]}>—</Text>
            <Text style={[styles.td, { width: 85, fontSize: 9 }]}>—</Text>
            <Text style={[styles.td, { width: 180, fontSize: 9 }]}>FUEL SURCHARGE</Text>
            <Text style={[styles.td, { width: 70, textAlign: 'right', fontStyle: 'italic', fontSize: 9 }]}>{currency(0)}</Text>
          </View>
        </View>

        <View style={styles.totalsWrap}>
          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>SUBTOTAL</Text>
              <Text style={styles.totalsAmount}>{currency(data.subtotal)}</Text>
            </View>

            {/* Tax rows (DB rates are stored as percents, e.g. 13 for 13%).
                If an invoice record is missing breakdown amounts, compute them from (subtotal * rate / 100)
                so the correct HST/GST label always appears. */}
            {(() => {
              const computeAmount = (rate?: number, amount?: number) => {
                const r = rate ?? 0
                if (r <= 0) return 0
                if (amount != null && amount > 0) return amount
                return (data.subtotal * r) / 100
              }

              const gstAmt = computeAmount(data.gstRate, data.gstAmount)
              const qstAmt = computeAmount(data.qstRate, data.qstAmount)
              const hstAmt = computeAmount(data.hstRate, data.hstAmount)
              const pstAmt = computeAmount(data.pstRate, data.pstAmount)

              return (
                <>
                  {data.gstRate != null && data.gstRate > 0 && gstAmt > 0 && (
                    <View style={styles.totalsRow}>
                      <Text style={styles.totalsLabel}>{`GST (${data.gstRate.toFixed(2)}%)`}</Text>
                      <Text style={styles.totalsAmount}>{currency(gstAmt)}</Text>
                    </View>
                  )}
                  {data.qstRate != null && data.qstRate > 0 && qstAmt > 0 && (
                    <View style={styles.totalsRow}>
                      <Text style={styles.totalsLabel}>{`QST (${data.qstRate.toFixed(2)}%)`}</Text>
                      <Text style={styles.totalsAmount}>{currency(qstAmt)}</Text>
                    </View>
                  )}
                  {data.hstRate != null && data.hstRate > 0 && hstAmt > 0 && (
                    <View style={styles.totalsRow}>
                      <Text style={styles.totalsLabel}>{`HST (${data.hstRate.toFixed(2)}%)`}</Text>
                      <Text style={styles.totalsAmount}>{currency(hstAmt)}</Text>
                    </View>
                  )}
                  {data.pstRate != null && data.pstRate > 0 && pstAmt > 0 && (
                    <View style={styles.totalsRow}>
                      <Text style={styles.totalsLabel}>{`PST (${data.pstRate.toFixed(2)}%)`}</Text>
                      <Text style={styles.totalsAmount}>{currency(pstAmt)}</Text>
                    </View>
                  )}

                  {((data.gstRate ?? 0) <= 0 &&
                    (data.qstRate ?? 0) <= 0 &&
                    (data.hstRate ?? 0) <= 0 &&
                    (data.pstRate ?? 0) <= 0) ||
                  (data.tax > 0 && !(gstAmt || qstAmt || hstAmt || pstAmt)) ? (
                    <View style={styles.totalsRow}>
                      <Text style={styles.totalsLabel}>{`Tax (${(data.taxRate || 0).toFixed(2)}%)`}</Text>
                      <Text style={styles.totalsAmount}>{currency(data.tax)}</Text>
                    </View>
                  ) : null}
                </>
              )
            })()}
            
            {/* TOTAL Row with blue background */}
            <View style={styles.totalBarRow}>
              <Text style={styles.totalBarLabel}>TOTAL</Text>
              <Text style={styles.totalBarAmount}>{currency(data.amount)}</Text>
            </View>
          </View>
        </View>


        <Text style={styles.footer}>
          If you have any questions concerning this invoice, please contact. Accounting at {data.company.phone} or email us at {data.company.email}
        </Text>
      </Page>
    </Document>
  )

  const blob = await pdf(<InvoiceDoc />).toBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `invoice-${data.number}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/**
 * Server-side PDF: pixel-perfect match to invoice-view-popup (INVOICE_VIEW_CSS).
 * Vertical spacing scaled by V so the full layout fits on one A4 page (841pt height).
 */
const GREEN = '#1E6B3A'
const GREEN_LIGHT = '#EEF6F1'
const CHARCOAL = '#1A1A1A'
const BODY_TEXT = '#3D3D3D'
const MUTED = '#6B6B6B'
const BORDER = '#E2E6E4'
const SURFACE = '#F7F9F8'
const BADGE_BORDER = '#C2DDD0'
const FOOTER_LEGAL = '#ABABAB'

/** Fixed company address for PDF download (header and footer). */
const PDF_COMPANY = {
  name: 'Central Fleet Transport',
  address: { street: '1680 Bd Marie-Victorin', city: 'Longueuil', province: 'QC', postalCode: 'J4G 1A5' },
  phone: '(514) 556-3597',
  email: 'billing@centralfleet.ca',
}

/** Scale vertical padding/margins so content fits one A4 (595×841pt). Popup values × V. */
const V = 0.88

function currency(v: number) {
  return `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const LOGO_FILENAMES = ['centralfleet.jpeg', 'centralfleet.jpg']

/** Resolve project root: cwd when run from repo root, or one level up from this file (lib -> project). */
function getProjectRoot(): string {
  const cwd = process.cwd()
  if (typeof __dirname !== 'undefined') {
    const fromLib = path.resolve(__dirname, '..')
    if (existsSync(path.join(fromLib, 'public'))) return fromLib
  }
  return cwd
}

function getLogoPath(): string | null {
  const projectRoot = getProjectRoot()
  const publicDir = path.join(projectRoot, 'public')
  for (const name of LOGO_FILENAMES) {
    const p = path.join(publicDir, name)
    if (existsSync(p)) return path.resolve(p)
  }
  return null
}

/** Embed logo as base64 data URL so React-PDF Image works reliably (no file:// or path issues). */
function getLogoDataUrl(): string | null {
  const filePath = getLogoPath()
  if (!filePath) return null
  try {
    const buffer = readFileSync(filePath)
    const ext = path.extname(filePath).toLowerCase()
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.png' ? 'image/png' : 'image/jpeg'
    const base64 = buffer.toString('base64')
    return `data:${mime};base64,${base64}`
  } catch {
    return null
  }
}

export async function generateInvoicePDFBuffer(data: ReactPDFInvoice): Promise<Buffer> {
  const reactPdf = await import('@react-pdf/renderer')
  const { pdf, Document, Page, Text, View, StyleSheet, Image } = reactPdf

  const logoSrc = getLogoDataUrl()
  const fuelSurchargeAmount = data.fuelSurcharge ?? 0
  const transportRows = data.lineItems.map((item, i) => {
    const v = data.vehicles?.[i]
    return {
      vehicleName: v ? `${v.year} ${v.make} ${v.model}`.trim() : item.description,
      vin: v?.vin ?? '—',
      serviceLabel: 'Vehicle Transport',
      amount: currency(item.total),
    }
  })
  if (transportRows.length === 0) {
    transportRows.push({
      vehicleName: data.vehicles?.[0] ? `${data.vehicles[0].year} ${data.vehicles[0].make} ${data.vehicles[0].model}`.trim() : 'Vehicle',
      vin: data.vehicles?.[0]?.vin ?? '—',
      serviceLabel: 'Vehicle Transport',
      amount: currency(data.subtotal),
    })
  }

  const styles = StyleSheet.create({
    page: { padding: 0, margin: 0, fontSize: 12, fontFamily: 'Helvetica', color: BODY_TEXT },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: Math.round(36 * V), paddingBottom: Math.round(28 * V), paddingHorizontal: 48, borderBottomWidth: 2, borderBottomColor: GREEN },
    logoPlaceholder: { minHeight: 44 },
    logoImage: { height: 80, width: 'auto' },
    logoText: { fontSize: 20, fontWeight: 700, color: GREEN },
    companyBlock: { textAlign: 'right', alignItems: 'flex-end', maxWidth: 260 },
    companyName: { fontSize: 14, fontWeight: 700, color: CHARCOAL, marginBottom: 6, letterSpacing: -0.2, textAlign: 'right' },
    companyDetails: { fontSize: 11, color: MUTED, lineHeight: 1.75, textAlign: 'right' },
    titleBand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: Math.round(24 * V), paddingBottom: Math.round(20 * V), paddingHorizontal: 48, borderBottomWidth: 1, borderBottomColor: BORDER },
    invLabel: { fontSize: 26, fontWeight: 700, color: CHARCOAL, letterSpacing: 0.5, textTransform: 'uppercase' },
    invNumberBadge: { marginTop: 6, paddingVertical: 3, paddingHorizontal: 10, backgroundColor: GREEN_LIGHT, borderWidth: 1, borderColor: BADGE_BORDER, borderRadius: 20, fontSize: 11.5, fontWeight: 600, color: GREEN, letterSpacing: 0.3, alignSelf: 'flex-start' },
    metaBlock: { alignItems: 'flex-end' },
    metaRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4, gap: 16 },
    metaLabel: { fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.6, color: MUTED, minWidth: 110, textAlign: 'right' },
    metaValue: { fontSize: 12.5, fontWeight: 600, color: GREEN, minWidth: 110, textAlign: 'right' },
    metaValueDue: { fontSize: 12.5, fontWeight: 600, color: GREEN, minWidth: 110, textAlign: 'right' },
    infoGrid: { flexDirection: 'row', paddingHorizontal: 48, marginTop: Math.round(28 * V), marginBottom: 0 },
    infoCell: { flex: 1, paddingRight: 24, paddingBottom: Math.round(24 * V), borderRightWidth: 1, borderRightColor: BORDER },
    infoCellMid: { flex: 1, paddingLeft: 24, paddingRight: 24, paddingBottom: Math.round(24 * V), borderRightWidth: 1, borderRightColor: BORDER },
    infoCellLast: { flex: 1, paddingLeft: 24, paddingBottom: Math.round(24 * V) },
    infoCellLabel: { fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8, color: GREEN, marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: GREEN_LIGHT },
    infoCellName: { fontSize: 12, fontWeight: 600, color: CHARCOAL, marginBottom: 3, lineHeight: 1.4 },
    infoCellDetail: { fontSize: 11, color: BODY_TEXT, lineHeight: 1.65 },
    divider: { height: 1, backgroundColor: BORDER, marginVertical: Math.round(24 * V), marginHorizontal: 48 },
    tableWrap: { paddingHorizontal: 48, marginBottom: Math.round(28 * V) },
    tableSectionLabel: { fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8, color: GREEN, marginBottom: 12 },
    tableHeaderRow: { flexDirection: 'row', borderBottomWidth: 2, borderBottomColor: GREEN, paddingBottom: 10 },
    thVehicle: { width: '22%', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, color: MUTED },
    thVin: { width: '28%', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, color: MUTED },
    thService: { width: '36%', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, color: MUTED },
    thAmount: { width: '14%', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, color: MUTED, textAlign: 'right' },
    tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 11 },
    tableRowCompact: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 6 },
    tdVehicle: { width: '22%', fontSize: 11.5, fontWeight: 600, color: CHARCOAL },
    tdVin: { width: '28%', fontSize: 10.5, fontFamily: 'Courier', color: BODY_TEXT, letterSpacing: 0.3 },
    tdService: { width: '36%' },
    serviceBadge: { fontSize: 11, fontWeight: 500, color: GREEN, backgroundColor: GREEN_LIGHT, paddingVertical: 2, paddingHorizontal: 8, alignSelf: 'flex-start', borderRadius: 3 },
    tdAmount: { width: '14%', fontSize: 11.5, fontWeight: 500, color: BODY_TEXT, textAlign: 'right' },
    surchargeRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 6 },
    surchargeMuted: { fontSize: 11, color: MUTED, fontFamily: 'Helvetica' },
    surchargeLabelCell: { width: '50%', fontSize: 11, color: MUTED },
    totalsWrap: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 48, marginBottom: Math.round(36 * V) },
    totalsBox: { width: 260 },
    totalsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: BORDER, fontSize: 11.5 },
    totalsLabel: { color: MUTED, fontWeight: 400 },
    totalsValue: { fontWeight: 500, color: BODY_TEXT },
    totalsTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingVertical: 11, paddingHorizontal: 12, backgroundColor: GREEN_LIGHT, borderLeftWidth: 3, borderLeftColor: GREEN, borderRadius: 4 },
    totalsTotalLabel: { fontSize: 12, fontWeight: 700, color: CHARCOAL, textTransform: 'uppercase', letterSpacing: 0.5 },
    totalsTotalValue: { fontSize: 15, fontWeight: 700, color: GREEN },
    footer: { backgroundColor: SURFACE, borderTopWidth: 2, borderTopColor: GREEN, paddingVertical: Math.round(18 * V), paddingHorizontal: 48, alignItems: 'center' },
    footerText: { fontSize: 10.5, color: MUTED, textAlign: 'center', lineHeight: 1.7 },
    footerLegal: { marginTop: 6, fontSize: 9.5, color: FOOTER_LEGAL, textAlign: 'center' },
  })

  const billToDetails = [
    data.customer.company && data.customer.company !== data.customer.name ? data.customer.company : null,
    data.customer.billingAddress.street,
    [data.customer.billingAddress.city, data.customer.billingAddress.province, data.customer.billingAddress.postalCode].filter(Boolean).join(', '),
    data.customer.phone ? `Phone: ${data.customer.phone}` : null,
    data.customer.email ? `Email: ${data.customer.email}` : null,
  ].filter(Boolean).join('\n') || '—'

  const pickupFull = data.pickupLocation
    ? formatAddressLine({
        address: data.pickupLocation.address,
        city: data.pickupLocation.city,
        state: data.pickupLocation.state,
        zip: data.pickupLocation.zip,
        country: data.pickupLocation.country,
      })
    : '—'
  const pickupDetails = pickupFull
  const deliveryFull = data.deliveryLocation
    ? formatAddressLine({
        address: data.deliveryLocation.address,
        city: data.deliveryLocation.city,
        state: data.deliveryLocation.state,
        zip: data.deliveryLocation.zip,
        country: data.deliveryLocation.country,
      })
    : '—'
  const deliveryDetails = deliveryFull
  // Note: we intentionally render only the full formatted address line
  // (see pickupDetails/deliveryDetails) to avoid duplicate city headings.

  const taxRows: Array<{ label: string; amount: number }> = []
  if ((data.gstRate ?? 0) > 0 && (data.gstAmount ?? 0) > 0) {
    taxRows.push({ label: `GST (${(data.gstRate || 0).toFixed(2)}%)`, amount: data.gstAmount || 0 })
  }
  if ((data.qstRate ?? 0) > 0 && (data.qstAmount ?? 0) > 0) {
    taxRows.push({ label: `QST (${(data.qstRate || 0).toFixed(2)}%)`, amount: data.qstAmount || 0 })
  }
  if ((data.hstRate ?? 0) > 0 && (data.hstAmount ?? 0) > 0) {
    taxRows.push({ label: `HST (${(data.hstRate || 0).toFixed(2)}%)`, amount: data.hstAmount || 0 })
  }
  if ((data.pstRate ?? 0) > 0 && (data.pstAmount ?? 0) > 0) {
    taxRows.push({ label: `PST (${(data.pstRate || 0).toFixed(2)}%)`, amount: data.pstAmount || 0 })
  }
  if (taxRows.length === 0 && (data.tax || 0) > 0) {
    taxRows.push({ label: `Tax (${(data.taxRate || 0).toFixed(1)}%)`, amount: data.tax || 0 })
  }

  const InvoiceDoc = () => (
    <Document>
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.header}>
          <View style={styles.logoPlaceholder}>
            {logoSrc ? <Image src={logoSrc} style={styles.logoImage} /> : <Text style={styles.logoText}>Central Fleet</Text>}
          </View>
          <View style={styles.companyBlock}>
            <Text style={styles.companyName}>{PDF_COMPANY.name}</Text>
            <Text style={styles.companyDetails}>
              {PDF_COMPANY.address.street}{'\n'}
              {PDF_COMPANY.address.city}, {PDF_COMPANY.address.province} {PDF_COMPANY.address.postalCode}{'\n'}
              {PDF_COMPANY.phone}{'\n'}
              {PDF_COMPANY.email}
            </Text>
          </View>
        </View>

        <View style={styles.titleBand}>
          <View>
            <Text style={styles.invLabel}>Invoice</Text>
            <View style={styles.invNumberBadge}><Text>{data.number}</Text></View>
          </View>
          <View style={styles.metaBlock}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Invoice Date</Text>
              <Text style={styles.metaValue}>{data.issueDate}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Due Date</Text>
              <Text style={styles.metaValueDue}>{data.dueDate}</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoCell}>
            <Text style={styles.infoCellLabel}>Bill To</Text>
            <Text style={styles.infoCellName}>{data.customer.company || data.customer.name}</Text>
            <Text style={styles.infoCellDetail}>{billToDetails}</Text>
          </View>
          <View style={styles.infoCellMid}>
            <Text style={styles.infoCellLabel}>Pickup Location</Text>
            <Text style={styles.infoCellDetail}>{pickupDetails}</Text>
          </View>
          <View style={styles.infoCellLast}>
            <Text style={styles.infoCellLabel}>Delivery Location</Text>
            <Text style={styles.infoCellDetail}>{deliveryDetails}</Text>
          </View>
        </View>

        <View style={styles.divider} />
        <View style={styles.tableWrap}>
          <Text style={styles.tableSectionLabel}>Transport Services</Text>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.thVehicle}>Vehicle</Text>
            <Text style={styles.thVin}>VIN</Text>
            <Text style={styles.thService}>Service Type</Text>
            <Text style={styles.thAmount}>Amount</Text>
          </View>
          {transportRows.map((row, i) => (
            <View key={i} style={transportRows.length > 6 ? styles.tableRowCompact : styles.tableRow}>
              <Text style={styles.tdVehicle}>{row.vehicleName}</Text>
              <Text style={styles.tdVin}>{row.vin}</Text>
              <View style={styles.tdService}><Text style={styles.serviceBadge}>{row.serviceLabel}</Text></View>
              <Text style={styles.tdAmount}>{row.amount}</Text>
            </View>
          ))}
          <View style={styles.surchargeRow}>
            <Text style={[styles.surchargeLabelCell, styles.surchargeMuted]}>Fuel Surcharge</Text>
            <View style={styles.tdService}></View>
            <Text style={styles.tdAmount}>{currency(fuelSurchargeAmount)}</Text>
          </View>
        </View>

        <View style={styles.totalsWrap}>
          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Subtotal</Text>
              <Text style={styles.totalsValue}>{currency(data.subtotal)}</Text>
            </View>
            {taxRows.map((row, idx) => (
              <View style={styles.totalsRow} key={`tax-${idx}`}>
                <Text style={styles.totalsLabel}>{row.label}</Text>
                <Text style={styles.totalsValue}>{currency(row.amount)}</Text>
              </View>
            ))}
            <View style={styles.totalsTotal}>
              <Text style={styles.totalsTotalLabel}>Total Due</Text>
              <Text style={styles.totalsTotalValue}>{currency(data.amount)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Questions about this invoice? Contact our accounting team at <Text style={{ fontWeight: 600, color: BODY_TEXT }}>{PDF_COMPANY.phone}</Text> or email <Text style={{ color: GREEN, fontWeight: 500 }}>{PDF_COMPANY.email}</Text>
          </Text>
          <Text style={styles.footerLegal}>
            Payment is due within 30 days of the invoice date. {PDF_COMPANY.name} — {PDF_COMPANY.address.city}, {PDF_COMPANY.address.province}
          </Text>
        </View>
      </Page>
    </Document>
  )

  const pdfRaw: any = await pdf(<InvoiceDoc />).toBuffer()

  // Depending on @react-pdf/renderer runtime/version, `.toBuffer()` may return:
  // - a Node.js `Buffer` (best case)
  // - a `Uint8Array` / array-like
  // - a `PDFDocument`/stream-like object (not directly convertible via `Buffer.from`)
  if (Buffer.isBuffer(pdfRaw)) return pdfRaw
  if (pdfRaw instanceof Uint8Array) return Buffer.from(pdfRaw)
  if (Array.isArray(pdfRaw)) return Buffer.from(pdfRaw)

  // If we got a stream-like PDFDocument, collect its chunks into a Buffer.
  if (pdfRaw && typeof pdfRaw.on === 'function') {
    return await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = []
      pdfRaw.on('data', (chunk: any) => {
        try {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
        } catch (e) {
          reject(e)
        }
      })
      pdfRaw.on('end', () => resolve(Buffer.concat(chunks)))
      pdfRaw.on('error', reject)
    })
  }

  throw new Error(`Unexpected PDF output type: ${pdfRaw?.constructor?.name ?? typeof pdfRaw}`)
}

