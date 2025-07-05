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