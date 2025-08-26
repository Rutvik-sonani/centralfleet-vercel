/*
  React-PDF based generator for pixel-accurate invoice PDFs without relying on DOM capture.
  This avoids CSP/CDN issues and works entirely in the client using @react-pdf/renderer.
*/

export type ReactPDFInvoice = {
  number: string
  issueDate: string
  subtotal: number
  tax: number
  taxRate: number
  amount: number
  customer: {
    name: string
    company: string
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
  }
  lineItems: Array<{
    description: string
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
    year: string
    make: string
    model: string
    vin: string
  }> | null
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
            </View>
          </View>
        </View>
        <View style={styles.rule} />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bill To</Text>
          <View style={styles.cardAccent} />
          <Text>{data.customer.name}</Text>
          {data.customer.company !== 'Individual' && <Text>{data.customer.company}</Text>}
          <Text>{data.customer.billingAddress.street}</Text>
          <Text>{`${data.customer.billingAddress.city}, ${data.customer.billingAddress.province} ${data.customer.billingAddress.postalCode}`}</Text>
        </View>

        <View style={[styles.row2, { marginTop: 8 }]}>
          <View style={[styles.card, styles.half]}> 
            <Text style={styles.cardTitle}>Pickup Location</Text>
            <View style={styles.cardAccent} />
            {data.pickupLocation ? (
              <View>
                <Text>{data.pickupLocation.address}</Text>
                <Text>{data.pickupLocation.city}, {data.pickupLocation.state} {data.pickupLocation.zip}</Text>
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
                <Text>{data.deliveryLocation.city}, {data.deliveryLocation.state} {data.deliveryLocation.zip}</Text>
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
            data.vehicles.map((vehicle, idx) => (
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
                  {currency(data.subtotal / (data.vehicles?.length || 1))}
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
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>{`HST (${(data.taxRate || 0).toFixed(2)}%)`}</Text>
              <Text style={styles.totalsAmount}>{currency(data.tax)}</Text>
            </View>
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

