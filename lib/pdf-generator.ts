import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface PDFInvoice {
  id: string
  number: string
  status: string
  statusLabel: string
  issueDate: string
  dueDate: string
  paidDate?: string
  amount: number
  subtotal: number
  tax: number
  taxRate: number
  lineItems: Array<{
    description: string
    details: string
    quantity: number
    unitPrice: number
    total: number
  }>
  customer: {
    name: string
    email: string
    phone: string
    company: string
    billingAddress: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
  }
  company: {
    name: string
    address: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
    phone: string
    email: string
    taxId: string
  }
  payment?: {
    method: string
    reference: string
    processedDate: string
    amount: number
  }
  terms: string[]
}

export const generateInvoicePDF = (invoice: PDFInvoice): void => {
  const doc = new jsPDF()
  
  // Define colors
  const primaryColor = [99, 102, 241] // Purple/Blue
  const darkColor = [31, 41, 55] // Dark gray
  const lightGray = [243, 244, 246] // Light gray
  const mediumGray = [107, 114, 128] // Medium gray
  
  // Set font
  doc.setFont('helvetica')
  
  // Header background
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(0, 0, 210, 35, 'F')
  
  // Company name in header
  doc.setFontSize(24)
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.text(invoice.company.name, 20, 25)
  
  // Invoice title and number
  doc.setFontSize(14)
  doc.setTextColor(255, 255, 255)
  doc.text('INVOICE', 150, 20)
  doc.setFontSize(12)
  doc.text(`#${invoice.number}`, 150, 28)
  
  // Invoice details section
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2])
  doc.rect(20, 45, 170, 25, 'F')
  
  // Invoice info
  doc.setFontSize(10)
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2])
  doc.setFont('helvetica', 'bold')
  doc.text('Invoice Date:', 25, 55)
  doc.text('Due Date:', 25, 62)
  doc.text('Status:', 120, 55)
  
  doc.setFont('helvetica', 'normal')
  doc.text(invoice.issueDate, 50, 55)
  doc.text(invoice.dueDate, 45, 62)
  
  // Status with color
  const statusColor = invoice.status === 'paid' ? [34, 197, 94] : 
                     invoice.status === 'overdue' ? [239, 68, 68] : [251, 146, 60]
  doc.setTextColor(statusColor[0], statusColor[1], statusColor[2])
  doc.setFont('helvetica', 'bold')
  doc.text(invoice.statusLabel.toUpperCase(), 135, 55)
  
  // Company and customer info section
  doc.setFontSize(12)
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2])
  doc.setFont('helvetica', 'bold')
  doc.text('From:', 20, 85)
  doc.text('Bill To:', 120, 85)
  
  // Company info
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2])
  doc.text(invoice.company.name, 20, 95)
  doc.text(invoice.company.address.street, 20, 102)
  doc.text(`${invoice.company.address.city}, ${invoice.company.address.province}`, 20, 109)
  doc.text(invoice.company.address.postalCode, 20, 116)
  doc.text(invoice.company.phone, 20, 123)
  doc.text(invoice.company.email, 20, 130)
  
  // Customer info
  doc.text(invoice.customer.company, 120, 95)
  doc.text(invoice.customer.name, 120, 102)
  doc.text(invoice.customer.email, 120, 109)
  if (invoice.customer.phone !== 'N/A') {
    doc.text(invoice.customer.phone, 120, 116)
  }
  
  // Line items table
  const tableData = invoice.lineItems.map(item => [
    item.description,
    item.quantity.toString(),
    `$${item.unitPrice.toLocaleString()}`,
    `$${item.total.toLocaleString()}`
  ])
  
  autoTable(doc, {
    head: [['Description', 'Qty', 'Unit Price', 'Total']],
    body: tableData,
    startY: 145,
    theme: 'striped',
    styles: {
      fontSize: 10,
      cellPadding: 6,
      textColor: [31, 41, 55],
    },
    headStyles: {
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 11,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: {
      0: { cellWidth: 85 },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 35, halign: 'right' },
    },
  })
  
  // Get the final Y position after the table
  const finalY = (doc as any).lastAutoTable.finalY || 145
  
  // Totals section with background
  const totalsY = finalY + 15
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2])
  doc.rect(115, totalsY - 5, 75, 45, 'F')
  
  // Add totals
  doc.setFontSize(10)
  doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2])
  doc.setFont('helvetica', 'normal')
  doc.text('Subtotal:', 120, totalsY + 5)
  doc.text(`$${invoice.subtotal.toLocaleString()}`, 185, totalsY + 5, { align: 'right' })
  
  doc.text(`Tax (${invoice.taxRate}%):`, 120, totalsY + 15)
  doc.text(`$${invoice.tax.toLocaleString()}`, 185, totalsY + 15, { align: 'right' })
  
  // Total line with emphasis
  doc.setFontSize(14)
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2])
  doc.setFont('helvetica', 'bold')
  doc.text('TOTAL:', 120, totalsY + 30)
  doc.text(`$${invoice.amount.toLocaleString()}`, 185, totalsY + 30, { align: 'right' })
  
  // Payment information (if paid)
  if (invoice.payment) {
    const paymentY = totalsY + 55
    doc.setFillColor(34, 197, 94) // Green background for paid status
    doc.rect(20, paymentY - 5, 170, 30, 'F')
    
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(255, 255, 255)
    doc.text('PAYMENT RECEIVED', 25, paymentY + 5)
    
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text(`Method: ${invoice.payment.method}`, 25, paymentY + 15)
    doc.text(`Reference: ${invoice.payment.reference}`, 25, paymentY + 22)
    doc.text(`Processed: ${invoice.payment.processedDate}`, 120, paymentY + 15)
    doc.text(`Amount: $${invoice.payment.amount.toLocaleString()}`, 120, paymentY + 22)
  }
  
  // Terms and conditions
  const termsY = invoice.payment ? totalsY + 100 : totalsY + 65
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2])
  doc.rect(20, termsY - 5, 170, 35, 'F')
  
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(darkColor[0], darkColor[1], darkColor[2])
  doc.text('Terms & Conditions', 25, termsY + 5)
  
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2])
  invoice.terms.slice(0, 3).forEach((term, index) => {
    doc.text(`• ${term}`, 25, termsY + 15 + (index * 6))
  })
  
  // Footer with modern styling
  const pageHeight = doc.internal.pageSize.height
  doc.setFillColor(darkColor[0], darkColor[1], darkColor[2])
  doc.rect(0, pageHeight - 25, 210, 25, 'F')
  
  doc.setFontSize(8)
  doc.setTextColor(255, 255, 255)
  doc.text('This invoice was generated electronically and is valid without signature.', 20, pageHeight - 15)
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })}`, 20, pageHeight - 8)
  
  // Add company branding in footer
  doc.setTextColor(lightGray[0], lightGray[1], lightGray[2])
  doc.text(`${invoice.company.name} • ${invoice.company.email}`, 120, pageHeight - 15)
  doc.text(`${invoice.company.phone}`, 120, pageHeight - 8)
  
  // Save the PDF
  doc.save(`invoice-${invoice.number}.pdf`)
}

/**
 * Generate invoice PDF as buffer for server-side use (email attachments)
 */
export async function generateInvoicePDFBuffer(invoice: PDFInvoice): Promise<Buffer> {
  const doc = new jsPDF()
  
  // Professional color scheme matching the React component
  const primaryBlue = [37, 99, 235] // Blue-600
  const lightBlue = [59, 130, 246]  // Blue-500
  const lightGray = [248, 250, 252] // Gray-50
  const mediumGray = [107, 114, 128] // Gray-500
  const darkGray = [31, 41, 55]      // Gray-800
  
  // Header Section - Professional blue header
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.rect(0, 0, 210, 50, 'F')
  
  // Company name - large and bold
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(255, 255, 255)
  doc.text(invoice.company.name, 20, 20)
  
  // Company address
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(invoice.company.address.street, 20, 30)
  doc.text(`${invoice.company.address.city}, ${invoice.company.address.province} ${invoice.company.address.postalCode}`, 20, 37)
  doc.text(`Phone: ${invoice.company.phone}`, 20, 44)
  doc.text(`Email: ${invoice.company.email}`, 20, 51)
  
  // Invoice title and details box (right side)
  doc.setFontSize(24)
  doc.setTextColor(255, 255, 255)
  doc.text('INVOICE', 150, 20)
  
  // Invoice details box with white background
  doc.setFillColor(255, 255, 255)
  doc.rect(120, 25, 80, 35, 'F')
  
  doc.setFontSize(10)
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2])
  doc.text(`Invoice #: ${invoice.number}`, 125, 35)
  doc.text(`Invoice Date: ${invoice.issueDate}`, 125, 42)
  doc.text(`Due Date: ${invoice.dueDate}`, 125, 49)
  
  // Separator line
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.setLineWidth(0.5)
  doc.line(20, 60, 190, 60)
  
  // Bill To section
  const billToY = 75
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.text('BILL TO', 20, billToY)
  
  // Underline for BILL TO
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.setLineWidth(1)
  doc.line(20, billToY + 2, 50, billToY + 2)
  
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2])
  doc.text(invoice.customer.name, 20, billToY + 10)
  if (invoice.customer.company) {
    doc.text(invoice.customer.company, 20, billToY + 17)
  }
  doc.text(invoice.customer.billingAddress.street, 20, billToY + 24)
  doc.text(`${invoice.customer.billingAddress.city}, ${invoice.customer.billingAddress.province} ${invoice.customer.billingAddress.postalCode}`, 20, billToY + 31)
  if (invoice.customer.phone) {
    doc.text(`Phone: ${invoice.customer.phone}`, 20, billToY + 38)
  }
  if (invoice.customer.email) {
    doc.text(`Email: ${invoice.customer.email}`, 20, billToY + 45)
  }
  
  // Pickup and Delivery locations (if available)
  let locationY = billToY + 55
  if (invoice.pickupLocation && invoice.deliveryLocation) {
    // Pickup Location
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
    doc.text('PICKUP LOCATION', 20, locationY)
    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
    doc.setLineWidth(0.5)
    doc.line(20, locationY + 2, 60, locationY + 2)
    
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2])
    doc.text(`${invoice.pickupLocation.address}, ${invoice.pickupLocation.city}, ${invoice.pickupLocation.state} ${invoice.pickupLocation.zip}`, 20, locationY + 8)
    
    // Delivery Location
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
    doc.text('DELIVERY LOCATION', 100, locationY)
    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
    doc.line(100, locationY + 2, 140, locationY + 2)
    
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2])
    doc.text(`${invoice.deliveryLocation.address}, ${invoice.deliveryLocation.city}, ${invoice.deliveryLocation.state} ${invoice.deliveryLocation.zip}`, 100, locationY + 8)
    
    locationY += 20
  }
  
  // Line items table with professional styling
  const tableY = locationY + 10
  const tableData = invoice.lineItems.map(item => [
    item.description,
    item.details || '',
    item.quantity.toString(),
    `$${item.unitPrice.toLocaleString()}`,
    `$${item.total.toLocaleString()}`
  ])
  
  autoTable(doc, {
    startY: tableY,
    head: [['Service', 'Details', 'Qty', 'Unit Price', 'Amount']],
    body: tableData,
    headStyles: {
      fillColor: primaryBlue,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10
    },
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: [31, 41, 55]
    },
    columnStyles: {
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right' }
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  })
  
  // Totals section - professional styling
  const totalsY = (doc as any).lastAutoTable.finalY + 20
  const totalsX = 120
  
  // Subtotal
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2])
  doc.text('SUBTOTAL', totalsX, totalsY)
  doc.text(`$${invoice.subtotal.toLocaleString()}`, totalsX + 60, totalsY)
  
  // Tax breakdown
  let currentY = totalsY + 8
  if (invoice.tax > 0) {
    doc.text(`TAX (${invoice.taxRate}%)`, totalsX, currentY)
    doc.text(`$${invoice.tax.toLocaleString()}`, totalsX + 60, currentY)
    currentY += 8
  }
  
  // GST
  const gstRate = (invoice as any).gstRate ?? 0
  const qstRate = (invoice as any).qstRate ?? 0
  const hstRate = (invoice as any).hstRate ?? 0
  const pstRate = (invoice as any).pstRate ?? 0

  const gstAmountComputed =
    gstRate > 0
      ? (invoice as any).gstAmount && (invoice as any).gstAmount > 0
        ? (invoice as any).gstAmount
        : (invoice.subtotal * gstRate) / 100
      : 0
  const qstAmountComputed =
    qstRate > 0
      ? (invoice as any).qstAmount && (invoice as any).qstAmount > 0
        ? (invoice as any).qstAmount
        : (invoice.subtotal * qstRate) / 100
      : 0
  const hstAmountComputed =
    hstRate > 0
      ? (invoice as any).hstAmount && (invoice as any).hstAmount > 0
        ? (invoice as any).hstAmount
        : (invoice.subtotal * hstRate) / 100
      : 0
  const pstAmountComputed =
    pstRate > 0
      ? (invoice as any).pstAmount && (invoice as any).pstAmount > 0
        ? (invoice as any).pstAmount
        : (invoice.subtotal * pstRate) / 100
      : 0

  if (gstAmountComputed > 0) {
    doc.text(`GST (${gstRate}%)`, totalsX, currentY)
    doc.text(`$${gstAmountComputed.toLocaleString()}`, totalsX + 60, currentY)
    currentY += 8
  }
  
  // QST
  if (qstAmountComputed > 0) {
    doc.text(`QST (${qstRate}%)`, totalsX, currentY)
    doc.text(`$${qstAmountComputed.toLocaleString()}`, totalsX + 60, currentY)
    currentY += 8
  }
  
  // HST
  if (hstAmountComputed > 0) {
    doc.text(`HST (${hstRate}%)`, totalsX, currentY)
    doc.text(`$${hstAmountComputed.toLocaleString()}`, totalsX + 60, currentY)
    currentY += 8
  }
  
  // PST
  if (pstAmountComputed > 0) {
    doc.text(`PST (${pstRate}%)`, totalsX, currentY)
    doc.text(`$${pstAmountComputed.toLocaleString()}`, totalsX + 60, currentY)
    currentY += 8
  }
  
  // Total - highlighted in blue
  currentY += 5
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.rect(totalsX - 5, currentY - 5, 80, 12, 'F')
  
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(255, 255, 255)
  doc.text('TOTAL', totalsX, currentY + 3)
  doc.text(`$${invoice.amount.toLocaleString()}`, totalsX + 60, currentY + 3)
  
  // Footer with separator line
  const pageHeight = doc.internal.pageSize.height
  const footerY = pageHeight - 30
  
  // Separator line
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2])
  doc.setLineWidth(0.5)
  doc.line(20, footerY, 190, footerY)
  
  // Footer text
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2])
  doc.text(`If you have any questions concerning this invoice, please contact Accounting at ${invoice.company.phone} or email us at ${invoice.company.email}`, 20, footerY + 10, { align: 'center', maxWidth: 170 })
  
  // Return PDF as buffer
  return Buffer.from(doc.output('arraybuffer'))
}