import puppeteer from 'puppeteer'

export interface PuppeteerInvoice {
  id: string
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
  pickupLocation?: {
    address: string
    city: string
    state: string
    zip: string
  }
  deliveryLocation?: {
    address: string
    city: string
    state: string
    zip: string
  }
  vehicles?: Array<{
    id: number
    year: string
    make: string
    model: string
    vin: string
  }>
  gstRate?: number
  gstAmount?: number
  qstRate?: number
  qstAmount?: number
  hstRate?: number
  hstAmount?: number
  pstRate?: number
  pstAmount?: number
}

export async function generateInvoicePDFWithPuppeteer(invoice: PuppeteerInvoice): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })
  
  try {
    const page = await browser.newPage()
    
    const html = generateInvoiceHTML(invoice)
    
    await page.setContent(html, { waitUntil: 'networkidle0' })
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0.5in',
        right: '0.5in',
        bottom: '0.5in',
        left: '0.5in'
      }
    })
    
    return Buffer.from(pdf)
  } finally {
    await browser.close()
  }
}

function generateInvoiceHTML(invoice: PuppeteerInvoice): string {
  const currency = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  
  const pickupCity = invoice.pickupLocation ? invoice.pickupLocation.city : '';
  const pickupState = invoice.pickupLocation ? invoice.pickupLocation.state : '';
  const deliveryCity = invoice.deliveryLocation ? invoice.deliveryLocation.city : '';
  const deliveryState = invoice.deliveryLocation ? invoice.deliveryLocation.state : '';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Helvetica', Arial, sans-serif;
          font-size: 11pt;
          line-height: 1.5;
          color: #000000;
          background: white;
          padding: 20px;
        }
        
        .header-table {
          width: 100%;
          margin-bottom: 25px;
        }
        
        .company-name {
          font-size: 28pt;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 5px;
        }
        
        .company-details {
          font-size: 11pt;
          color: #2563eb;
          line-height: 1.6;
        }
        
        .invoice-title {
          font-size: 42pt;
          font-weight: bold;
          color: #2563eb;
          text-align: right;
          margin-bottom: 10px;
        }
        
        .info-box {
          display: inline-block;
          margin-bottom: 6px;
          white-space: nowrap;
        }
        
        .info-label {
          background: #2563eb;
          color: white;
          padding: 6px 12px;
          font-weight: bold;
          font-size: 10pt;
          border: 2px solid #2563eb;
          border-radius: 4px 0 0 4px;
          display: inline-block;
          min-width: 95px;
          text-align: center;
        }
        
        .info-value {
          border: 2px solid #2563eb;
          border-left: none;
          padding: 6px 12px;
          font-size: 10pt;
          background: white;
          border-radius: 0 4px 4px 0;
          display: inline-block;
          min-width: 150px;
        }
        
        .separator {
          height: 3px;
          background: #2563eb;
          margin: 25px 0;
        }
        
        .bill-to-card {
          border: 2px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 20px;
          background: white;
        }
        
        .section-title {
          font-weight: bold;
          font-size: 12pt;
          color: #2563eb;
          margin-bottom: 5px;
        }
        
        .section-underline {
          height: 2px;
          background: #2563eb;
          width: 40px;
          margin-bottom: 12px;
        }
        
        .section-content {
          font-size: 11pt;
          line-height: 1.6;
          color: #000000;
        }
        
        .locations-table {
          width: 100%;
          margin-bottom: 20px;
          border-collapse: separate;
          border-spacing: 10px 0;
        }
        
        .location-box {
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          padding: 15px;
          border-radius: 6px;
          vertical-align: top;
        }
        
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 0;
        }
        
        .data-table th {
          background: #2563eb;
          color: white;
          font-weight: bold;
          font-size: 11pt;
          padding: 12px 10px;
          text-align: left;
          border: 1px solid #2563eb;
        }
        
        .data-table td {
          font-size: 11pt;
          padding: 12px 10px;
          border: 1px solid #e5e7eb;
          background: white;
        }
        
        .amount-col {
          text-align: right;
          font-weight: bold;
        }
        
        .totals-table {
          width: 380px;
          margin-left: auto;
          margin-top: 0;
          border-collapse: collapse;
        }
        
        .total-row td {
          padding: 12px 20px;
          font-size: 12pt;
          border: 1px solid #e5e7eb;
          background: white;
        }
        
        .total-row.subtotal td {
          font-weight: bold;
          color: #2563eb;
          font-size: 13pt;
        }
        
        .total-row.final td {
          background: #2563eb;
          color: white;
          font-weight: bold;
          font-size: 13pt;
          border: 2px solid #2563eb;
        }
        
        .text-right {
          text-align: right;
        }
        
        .footer {
          margin-top: 40px;
          text-align: center;
          font-size: 10pt;
          color: #6b7280;
        }
        
        .footer-line {
          height: 3px;
          background: #2563eb;
          margin-bottom: 15px;
        }
      </style>
    </head>
    <body>
      <!-- Header -->
      <table class="header-table" cellpadding="0" cellspacing="0">
        <tr>
          <td style="width: 50%; vertical-align: top;">
            <div class="company-name">${invoice.company.name}</div>
            <div class="company-details">
              ${invoice.company.address.street}<br>
              ${invoice.company.address.city}, ${invoice.company.address.province} ${invoice.company.address.postalCode}<br>
              ${invoice.company.phone}<br>
              ${invoice.company.email}
            </div>
          </td>
          <td style="width: 50%; vertical-align: top; text-align: right;">
            <div class="invoice-title">Invoice</div>
            <div class="info-box">
              <span class="info-label">Invoice #</span><span class="info-value">${invoice.number}</span>
            </div><br>
            <div class="info-box">
              <span class="info-label">Invoice Date</span><span class="info-value">${invoice.issueDate}</span>
            </div><br>
            <div class="info-box">
              <span class="info-label">Due Date</span><span class="info-value">${invoice.dueDate}</span>
            </div>
          </td>
        </tr>
      </table>
      
      <!-- Separator -->
      <div class="separator"></div>
      
      <!-- Bill To -->
      <div class="bill-to-card">
        <div class="section-title">BILL TO</div>
        <div class="section-underline"></div>
        <div class="section-content">
          ${invoice.customer.company ? invoice.customer.company + '<br>' : ''}
          ${invoice.customer.name}<br>
          ${invoice.customer.billingAddress.street}<br>
          ${invoice.customer.billingAddress.city}, ${invoice.customer.billingAddress.province} ${invoice.customer.billingAddress.postalCode}<br>
          ${invoice.customer.phone ? 'Phone: ' + invoice.customer.phone + '<br>' : ''}
          ${invoice.customer.email ? 'Email: ' + invoice.customer.email : ''}
        </div>
      </div>
      
      <!-- Locations -->
      <table class="locations-table" cellpadding="0" cellspacing="0">
        <tr>
          <td class="location-box" style="width: 50%;">
            <div class="section-title">PICKUP LOCATION</div>
            <div class="section-underline"></div>
            <div class="section-content">
              ${pickupCity}<br>
              ${pickupCity}, ${pickupState} Canada
            </div>
          </td>
          <td class="location-box" style="width: 50%;">
            <div class="section-title">DELIVERY LOCATION</div>
            <div class="section-underline"></div>
            <div class="section-content">
              ${deliveryCity}<br>
              ${deliveryCity}, ${deliveryState} Canada
            </div>
          </td>
        </tr>
      </table>
      
      <!-- Data Table -->
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 60px;">Year</th>
            <th style="width: 90px;">Make</th>
            <th style="width: 90px;">Model</th>
            <th style="width: 120px;">VIN</th>
            <th style="width: auto;">Service</th>
            <th style="width: 120px;" class="amount-col">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${invoice.vehicles && invoice.vehicles.length > 0 ? 
            invoice.vehicles.map(vehicle => `
              <tr>
                <td>${vehicle.year || '—'}</td>
                <td>${vehicle.make || '—'}</td>
                <td>${vehicle.model || '—'}</td>
                <td>${vehicle.vin ? '...' + vehicle.vin.slice(-6) : '—'}</td>
                <td>Vehicle Transport Service</td>
                <td class="amount-col">${currency(invoice.subtotal)}</td>
              </tr>
            `).join('') :
            invoice.lineItems.map(item => `
              <tr>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td>${item.description.replace(/\s*\(VIN:.*?\)/, '')}</td>
                <td class="amount-col">${currency(item.total)}</td>
              </tr>
            `).join('')
          }
          <tr>
            <td>—</td>
            <td>—</td>
            <td>—</td>
            <td>—</td>
            <td>FUEL SURCHARGE</td>
            <td class="amount-col">${currency(0)}</td>
          </tr>
        </tbody>
      </table>
      
      <!-- Totals -->
      <table class="totals-table">
        <tr class="total-row subtotal">
          <td>SUBTOTAL</td>
          <td class="text-right">${currency(invoice.subtotal)}</td>
        </tr>
        ${invoice.gstRate && invoice.gstAmount && invoice.gstRate > 0 ? `
          <tr class="total-row">
            <td>GST (${invoice.gstRate.toFixed(2)}%)</td>
            <td class="text-right">${currency(invoice.gstAmount)}</td>
          </tr>
        ` : ''}
        ${invoice.qstRate && invoice.qstAmount && invoice.qstRate > 0 ? `
          <tr class="total-row">
            <td>QST (${invoice.qstRate.toFixed(2)}%)</td>
            <td class="text-right">${currency(invoice.qstAmount)}</td>
          </tr>
        ` : ''}
        ${invoice.hstRate && invoice.hstAmount && invoice.hstRate > 0 ? `
          <tr class="total-row">
            <td>HST (${invoice.hstRate.toFixed(2)}%)</td>
            <td class="text-right">${currency(invoice.hstAmount)}</td>
          </tr>
        ` : ''}
        ${invoice.pstRate && invoice.pstAmount && invoice.pstRate > 0 ? `
          <tr class="total-row">
            <td>PST (${invoice.pstRate.toFixed(2)}%)</td>
            <td class="text-right">${currency(invoice.pstAmount)}</td>
          </tr>
        ` : ''}
        ${(!invoice.gstRate && !invoice.qstRate && !invoice.hstRate && !invoice.pstRate) || 
          (invoice.tax > 0 && !(invoice.gstAmount || invoice.qstAmount || invoice.hstAmount || invoice.pstAmount)) ? `
          <tr class="total-row">
            <td>Tax (${(invoice.taxRate || 0).toFixed(2)}%)</td>
            <td class="text-right">${currency(invoice.tax)}</td>
          </tr>
        ` : ''}
        <tr class="total-row final">
          <td>TOTAL</td>
          <td class="text-right">${currency(invoice.amount)}</td>
        </tr>
      </table>
      
      <!-- Footer -->
      <div class="footer">
        <div class="footer-line"></div>
        <div>
          If you have any questions concerning this invoice, please contact. Accounting at ${invoice.company.phone} or email us at ${invoice.company.email}
        </div>
      </div>
    </body>
    </html>
  `
}