/*
  React-PDF based generator for pixel-accurate invoice PDFs without relying on DOM capture.
  This avoids CSP/CDN issues and works entirely in the client using @react-pdf/renderer.
*/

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
  } | null
  deliveryLocation?: {
    address: string
    city: string
    state: string
    zip: string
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
                <Text>{data.pickupLocation.city}, {data.pickupLocation.state}{data.pickupLocation.zip ? ` ${data.pickupLocation.zip}` : ''}</Text>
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
                <Text>{data.deliveryLocation.city}, {data.deliveryLocation.state}{data.deliveryLocation.zip ? ` ${data.deliveryLocation.zip}` : ''}</Text>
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
            
            {/* GST Row */}
            {data.gstRate && data.gstAmount && data.gstRate > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>{`GST (${data.gstRate.toFixed(2)}%)`}</Text>
                <Text style={styles.totalsAmount}>{currency(data.gstAmount)}</Text>
              </View>
            )}
            
            {/* QST Row */}
            {data.qstRate && data.qstAmount && data.qstRate > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>{`QST (${data.qstRate.toFixed(2)}%)`}</Text>
                <Text style={styles.totalsAmount}>{currency(data.qstAmount)}</Text>
              </View>
            )}
            
            {/* HST Row */}
            {data.hstRate && data.hstAmount && data.hstRate > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>{`HST (${data.hstRate.toFixed(2)}%)`}</Text>
                <Text style={styles.totalsAmount}>{currency(data.hstAmount)}</Text>
              </View>
            )}
            
            {/* PST Row */}
            {data.pstRate && data.pstAmount && data.pstRate > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>{`PST (${data.pstRate.toFixed(2)}%)`}</Text>
                <Text style={styles.totalsAmount}>{currency(data.pstAmount)}</Text>
              </View>
            )}
            
            {/* Fallback Tax Row */}
            {(!data.gstRate && !data.qstRate && !data.hstRate && !data.pstRate) || 
             (data.tax > 0 && !(data.gstAmount || data.qstAmount || data.hstAmount || data.pstAmount)) ? (
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>{`Tax (${(data.taxRate || 0).toFixed(2)}%)`}</Text>
                <Text style={styles.totalsAmount}>{currency(data.tax)}</Text>
              </View>
            ) : null}
            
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
 * Server-side version that returns a Buffer for email attachments
 */
export async function generateInvoicePDFBuffer(data: ReactPDFInvoice): Promise<Buffer> {
  const reactPdf = await import('@react-pdf/renderer')
  const { pdf, Document, Page, Text, View, StyleSheet } = reactPdf

  const styles = StyleSheet.create({
    page: { paddingTop: 28, paddingHorizontal: 28, paddingBottom: 28, fontSize: 10, fontFamily: 'Helvetica', color: '#111827' },
    header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
    companyInfo: { flex: 1 },
    companyName: { fontSize: 18, fontWeight: 'bold', color: '#1f2937', marginBottom: 8 },
    companyAddress: { fontSize: 10, color: '#6b7280', lineHeight: 1.4 },
    invoiceInfo: { alignItems: 'flex-end' },
    invoiceTitle: { fontSize: 24, fontWeight: 'bold', color: '#1f2937', marginBottom: 8 },
    invoiceDetails: { fontSize: 10, color: '#6b7280', lineHeight: 1.4 },
    customerSection: { marginBottom: 20 },
    sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#1f2937', marginBottom: 8 },
    customerInfo: { fontSize: 10, color: '#374151', lineHeight: 1.4 },
    table: { marginTop: 20, marginBottom: 20 },
    tableHeader: { flexDirection: 'row', backgroundColor: '#f3f4f6', paddingVertical: 8, paddingHorizontal: 12 },
    tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingVertical: 8, paddingHorizontal: 12 },
    tableCell: { fontSize: 10, color: '#374151' },
    tableHeaderCell: { fontSize: 10, fontWeight: 'bold', color: '#1f2937' },
    colDescription: { flex: 3 },
    colQuantity: { flex: 1, textAlign: 'right' },
    colUnitPrice: { flex: 1, textAlign: 'right' },
    colTotal: { flex: 1, textAlign: 'right' },
    totalsSection: { alignItems: 'flex-end', marginTop: 20 },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', width: 200, marginBottom: 4 },
    totalLabel: { fontSize: 10, color: '#6b7280' },
    totalValue: { fontSize: 10, fontWeight: 'bold', color: '#1f2937' },
    grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', width: 200, borderTopWidth: 1, borderTopColor: '#d1d5db', paddingTop: 8, marginTop: 8 },
    grandTotalLabel: { fontSize: 12, fontWeight: 'bold', color: '#1f2937' },
    grandTotalValue: { fontSize: 12, fontWeight: 'bold', color: '#1f2937' },
    footer: { marginTop: 40, fontSize: 9, color: '#6b7280', textAlign: 'center', lineHeight: 1.4 }
  })

  const InvoiceDoc = () => (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{data.company.name}</Text>
            <Text style={styles.companyAddress}>
              {data.company.address.street}{'\n'}
              {data.company.address.city}, {data.company.address.province} {data.company.address.postalCode}{'\n'}
              Phone: {data.company.phone}{'\n'}
              Email: {data.company.email}{'\n'}
              Tax ID: {data.company.taxId}
            </Text>
          </View>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceDetails}>
              Invoice #: {data.number}{'\n'}
              Issue Date: {data.issueDate}{'\n'}
              Due Date: {data.dueDate}
            </Text>
          </View>
        </View>

        {/* Customer Information */}
        <View style={styles.customerSection}>
          <Text style={styles.sectionTitle}>Bill To:</Text>
          <Text style={styles.customerInfo}>
            {data.customer.name}{data.customer.company ? `\n${data.customer.company}` : ''}{'\n'}
            {data.customer.billingAddress.street}{'\n'}
            {data.customer.billingAddress.city}, {data.customer.billingAddress.province} {data.customer.billingAddress.postalCode}{'\n'}
            {data.customer.phone ? `Phone: ${data.customer.phone}` : ''}{'\n'}
            {data.customer.email ? `Email: ${data.customer.email}` : ''}
          </Text>
        </View>

        {/* Vehicle and Route Information */}
        {data.vehicles && data.vehicles.length > 0 && (
          <View style={styles.customerSection}>
            <Text style={styles.sectionTitle}>Vehicle Details:</Text>
            <Text style={styles.customerInfo}>
              {data.vehicles.map((vehicle, index) => 
                `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.type ? ` ${vehicle.type}` : ''}${vehicle.vin ? ` (VIN: ${vehicle.vin})` : ''}`.trim()
              ).join('\n')}
            </Text>
          </View>
        )}

        {data.pickupLocation && data.deliveryLocation && (
          <View style={styles.customerSection}>
            <Text style={styles.sectionTitle}>Transport Route:</Text>
            <Text style={styles.customerInfo}>
              From: {data.pickupLocation.address}, {data.pickupLocation.city}, {data.pickupLocation.state} {data.pickupLocation.zip}{'\n'}
              To: {data.deliveryLocation.address}, {data.deliveryLocation.city}, {data.deliveryLocation.state} {data.deliveryLocation.zip}
            </Text>
          </View>
        )}

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDescription]}>Description</Text>
            <Text style={[styles.tableHeaderCell, styles.colQuantity]}>Qty</Text>
            <Text style={[styles.tableHeaderCell, styles.colUnitPrice]}>Unit Price</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
          </View>
          {data.lineItems.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <View style={styles.colDescription}>
                <Text style={styles.tableCell}>{item.description}</Text>
                {item.details && <Text style={[styles.tableCell, { fontSize: 9, color: '#6b7280' }]}>{item.details}</Text>}
              </View>
              <Text style={[styles.tableCell, styles.colQuantity]}>{item.quantity}</Text>
              <Text style={[styles.tableCell, styles.colUnitPrice]}>${item.unitPrice.toFixed(2)}</Text>
              <Text style={[styles.tableCell, styles.colTotal]}>${item.total.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>${data.subtotal.toFixed(2)}</Text>
          </View>
          {data.tax > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax ({data.taxRate}%):</Text>
              <Text style={styles.totalValue}>${data.tax.toFixed(2)}</Text>
            </View>
          )}
          {data.gstAmount && data.gstAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>GST ({data.gstRate}%):</Text>
              <Text style={styles.totalValue}>${data.gstAmount.toFixed(2)}</Text>
            </View>
          )}
          {data.qstAmount && data.qstAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>QST ({data.qstRate}%):</Text>
              <Text style={styles.totalValue}>${data.qstAmount.toFixed(2)}</Text>
            </View>
          )}
          {data.hstAmount && data.hstAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>HST ({data.hstRate}%):</Text>
              <Text style={styles.totalValue}>${data.hstAmount.toFixed(2)}</Text>
            </View>
          )}
          {data.pstAmount && data.pstAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>PST ({data.pstRate}%):</Text>
              <Text style={styles.totalValue}>${data.pstAmount.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>${data.amount.toFixed(2)}</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          If you have any questions concerning this invoice, please contact. Accounting at {data.company.phone} or email us at {data.company.email}
        </Text>
      </Page>
    </Document>
  )

  const pdfBuffer = await pdf(<InvoiceDoc />).toBuffer()
  return pdfBuffer
}

