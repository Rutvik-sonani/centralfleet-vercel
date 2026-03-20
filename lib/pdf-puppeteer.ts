/**
 * PDF generation (invoice download, etc.).
 *
 * On Linux servers, Puppeteer's bundled Chrome can fail with missing libs (e.g. libatk-1.0.so.0).
 * Options:
 * 1) Use system Chromium: install chromium-browser (e.g. apt install chromium-browser) so that
 *    /usr/bin/chromium exists; this module will use it automatically. Or set CHROMIUM_PATH.
 * 2) Use an external PDF service: set PDF_SERVICE_URL to a Gotenberg base URL (e.g. http://gotenberg:3000).
 *    If Puppeteer fails, we fall back to POSTing HTML to Gotenberg and return the PDF.
 */
import puppeteer from 'puppeteer'
import { existsSync } from 'fs'

/** Optional path to system Chromium (avoids bundled Chrome missing libs on Linux). Set CHROMIUM_PATH. */
function getChromiumExecutablePath(): string | undefined {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  const candidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium',
  ]
  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return undefined
}

/**
 * Generate PDF from HTML via external service (e.g. Gotenberg).
 * Set PDF_SERVICE_URL (e.g. http://localhost:3000 for Gotenberg).
 * Gotenberg: POST /forms/chromium/convert/html with form field "files" = HTML file.
 */
async function generatePDFViaService(html: string): Promise<Buffer> {
  const baseUrl = process.env.PDF_SERVICE_URL?.replace(/\/$/, '')
  if (!baseUrl) throw new Error('PDF_SERVICE_URL is not set')
  const url = `${baseUrl}/forms/chromium/convert/html`
  const form = new FormData()
  form.append('files', new Blob([html], { type: 'text/html' }), 'index.html')
  const res = await fetch(url, { method: 'POST', body: form })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`PDF service failed: ${res.status} ${text}`)
  }
  const arrayBuffer = await res.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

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

/**
 * Generate a PDF buffer from full HTML string (e.g. invoice view design).
 * Use for admin invoice PDF download with green design.
 */
/** A4 at 96dpi: 210mm ≈ 794px, 297mm ≈ 1123px */
const A4_WIDTH_PX = 794
const A4_HEIGHT_PX = 1123

export async function generatePDFFromHTML(html: string): Promise<Buffer> {
  const executablePath = getChromiumExecutablePath()
  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      ...(executablePath ? { executablePath } : {}),
    })
    try {
      const page = await browser.newPage()
      await page.setViewport({ width: A4_WIDTH_PX, height: A4_HEIGHT_PX })
      await page.setContent(html, { waitUntil: 'load', timeout: 12000 })
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0.25in', right: '0.25in', bottom: '0.25in', left: '0.25in' }
      })
      return Buffer.from(pdf)
    } finally {
      await browser.close()
    }
  } catch (puppeteerError) {
    if (process.env.PDF_SERVICE_URL) {
      try {
        return await generatePDFViaService(html)
      } catch (serviceError) {
        console.error('PDF service fallback failed:', serviceError)
        throw puppeteerError
      }
    }
    throw puppeteerError
  }
}

export async function generateInvoicePDFWithPuppeteer(invoice: PuppeteerInvoice): Promise<Buffer> {
  const html = generateInvoiceHTML(invoice)
  const executablePath = getChromiumExecutablePath()
  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      ...(executablePath ? { executablePath } : {}),
    })
    try {
      const page = await browser.newPage()
      await page.setContent(html, { waitUntil: 'load', timeout: 12000 })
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
  } catch (puppeteerError) {
    if (process.env.PDF_SERVICE_URL) {
      try {
        return await generatePDFViaService(html)
      } catch (serviceError) {
        console.error('PDF service fallback failed:', serviceError)
        throw puppeteerError
      }
    }
    throw puppeteerError
  }
}

function generateInvoiceHTML(invoice: PuppeteerInvoice): string {
  const currency = (v: number) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  
  const pickupAddress = invoice.pickupLocation ? invoice.pickupLocation.address : '';
  const pickupCity = invoice.pickupLocation ? invoice.pickupLocation.city : '';
  const pickupState = invoice.pickupLocation ? invoice.pickupLocation.state : '';
  const pickupZip = invoice.pickupLocation ? invoice.pickupLocation.zip : '';
  
  const deliveryAddress = invoice.deliveryLocation ? invoice.deliveryLocation.address : '';
  const deliveryCity = invoice.deliveryLocation ? invoice.deliveryLocation.city : '';
  const deliveryState = invoice.deliveryLocation ? invoice.deliveryLocation.state : '';
  const deliveryZip = invoice.deliveryLocation ? invoice.deliveryLocation.zip : '';

  // DB stores rates as percents (e.g. 13 for 13%), so convert with /100 when deriving amounts.
  // If breakdown amounts are missing, compute them from (subtotal * rate / 100) to ensure correct labels appear.
  const gstRate = (invoice as any).gstRate ?? 0
  const qstRate = (invoice as any).qstRate ?? 0
  const hstRate = (invoice as any).hstRate ?? 0
  const pstRate = (invoice as any).pstRate ?? 0

  const gstAmt = gstRate > 0 ? ((invoice as any).gstAmount && (invoice as any).gstAmount > 0 ? (invoice as any).gstAmount : (invoice.subtotal * gstRate) / 100) : 0
  const qstAmt = qstRate > 0 ? ((invoice as any).qstAmount && (invoice as any).qstAmount > 0 ? (invoice as any).qstAmount : (invoice.subtotal * qstRate) / 100) : 0
  const hstAmt = hstRate > 0 ? ((invoice as any).hstAmount && (invoice as any).hstAmount > 0 ? (invoice as any).hstAmount : (invoice.subtotal * hstRate) / 100) : 0
  const pstAmt = pstRate > 0 ? ((invoice as any).pstAmount && (invoice as any).pstAmount > 0 ? (invoice as any).pstAmount : (invoice.subtotal * pstRate) / 100) : 0

  const anyTaxAmt = Boolean(gstAmt || qstAmt || hstAmt || pstAmt)
  const hasAnyRate = gstRate > 0 || qstRate > 0 || hstRate > 0 || pstRate > 0
  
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
          font-size: 10pt;
          line-height: 1.3;
          color: #1f2937;
          background: white;
          padding: 20px;
        }
        
        .header-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        
        .company-info {
          flex: 1;
        }
        
        .company-name {
          font-size: 18pt;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 4px;
        }
        
        .company-details {
          font-size: 9pt;
          color: #6b7280;
          line-height: 1.4;
        }
        
        .invoice-info {
          text-align: right;
        }
        
        .invoice-title {
          font-size: 24pt;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
        }
        
        .info-box {
          display: inline-block;
          margin-bottom: 4px;
          white-space: nowrap;
        }
        
        .info-label {
          background: #2563eb;
          color: white;
          padding: 6px 10px;
          font-weight: bold;
          font-size: 8pt;
          border: 2px solid #2563eb;
          border-radius: 4px 0 0 4px;
          display: inline-block;
          min-width: 90px;
          text-align: center;
        }
        
        .info-value {
          border: 2px solid #2563eb;
          border-left: none;
          padding: 6px 10px;
          font-size: 8pt;
          background: white;
          border-radius: 0 4px 4px 0;
          display: inline-block;
          min-width: 120px;
          font-weight: bold;
        }
        
        .separator {
          height: 2px;
          background: #2563eb;
          margin: 20px 0;
        }
        
        .bill-to-section {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 15px;
          margin-bottom: 20px;
        }
        
        .section-title {
          font-weight: bold;
          font-size: 10pt;
          color: #2563eb;
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .section-underline {
          height: 2px;
          background: #2563eb;
          width: 40px;
          margin-bottom: 10px;
        }
        
        .section-content {
          font-size: 10pt;
          line-height: 1.4;
          color: #374151;
        }
        
        .locations-section {
          display: flex;
          gap: 15px;
          margin-bottom: 20px;
        }
        
        .location-box {
          flex: 1;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 15px;
        }
        
        .line-items-section {
          margin-bottom: 20px;
        }
        
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 0;
          border-radius: 6px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .data-table th {
          background: #2563eb;
          color: white;
          font-weight: bold;
          font-size: 9pt;
          padding: 10px 12px;
          text-align: left;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .data-table th:first-child {
          text-align: left;
        }
        
        .data-table th:last-child {
          text-align: right;
        }
        
        .data-table td {
          font-size: 10pt;
          padding: 10px 12px;
          border-bottom: 1px solid #e5e7eb;
          background: white;
        }
        
        .data-table td:first-child {
          text-align: left;
        }
        
        .data-table td:last-child {
          text-align: right;
          font-weight: bold;
        }
        
        .data-table tbody tr:hover {
          background: #f8fafc;
        }
        
        .totals-section {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 25px;
        }
        
        .totals-table {
          width: 320px;
          border-collapse: collapse;
          border-radius: 6px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .total-row td {
          padding: 8px 15px;
          font-size: 10pt;
          border-bottom: 1px solid #e5e7eb;
          background: white;
        }
        
        .total-row.subtotal td {
          font-weight: bold;
          color: #2563eb;
          font-size: 11pt;
          background: #f8fafc;
        }
        
        .total-row.final td {
          background: #2563eb;
          color: white;
          font-weight: bold;
          font-size: 12pt;
          border: none;
        }
        
        .text-right {
          text-align: right;
        }
        
        .footer {
          margin-top: 30px;
          text-align: center;
          font-size: 8pt;
          color: #6b7280;
          line-height: 1.4;
        }
        
        .footer-line {
          height: 2px;
          background: #2563eb;
          margin-bottom: 10px;
        }
        
        .footer-content {
          max-width: 500px;
          margin: 0 auto;
        }
      </style>
    </head>
    <body>
      <!-- Header Section -->
      <div class="header-section">
        <div class="company-info">
          <div class="company-name">${invoice.company.name}</div>
          <div class="company-details">
            ${invoice.company.address.street}<br>
            ${invoice.company.address.city}, ${invoice.company.address.province} ${invoice.company.address.postalCode}<br>
            Phone: ${invoice.company.phone}<br>
            Email: ${invoice.company.email}
          </div>
        </div>
        <div class="invoice-info">
          <div class="invoice-title">INVOICE</div>
          <div class="info-box">
            <span class="info-label">Invoice #</span><span class="info-value">${invoice.number}</span>
          </div><br>
          <div class="info-box">
            <span class="info-label">Invoice Date</span><span class="info-value">${invoice.issueDate}</span>
          </div><br>
          <div class="info-box">
            <span class="info-label">Due Date</span><span class="info-value">${invoice.dueDate}</span>
          </div>
        </div>
      </div>
      
      <!-- Separator -->
      <div class="separator"></div>
      
      <!-- Bill To Section -->
      <div class="bill-to-section">
        <div class="section-title">Bill To</div>
        <div class="section-underline"></div>
        <div class="section-content">
          ${invoice.customer.company ? '<strong>' + invoice.customer.company + '</strong><br>' : ''}
          ${invoice.customer.name}<br>
          ${invoice.customer.billingAddress.street}<br>
          ${invoice.customer.billingAddress.city}, ${invoice.customer.billingAddress.province} ${invoice.customer.billingAddress.postalCode}<br>
          ${invoice.customer.phone ? 'Phone: ' + invoice.customer.phone + '<br>' : ''}
          ${invoice.customer.email ? 'Email: ' + invoice.customer.email : ''}
        </div>
      </div>
      
      <!-- Locations Section -->
      <div class="locations-section">
        <div class="location-box">
          <div class="section-title">Pickup Location</div>
          <div class="section-underline"></div>
          <div class="section-content">
            ${pickupCity}<br>
            ${pickupCity}${pickupState ? ', ' + pickupState : ''} Canada
          </div>
        </div>
        <div class="location-box">
          <div class="section-title">Delivery Location</div>
          <div class="section-underline"></div>
          <div class="section-content">
            ${deliveryCity}<br>
            ${deliveryCity}${deliveryState ? ', ' + deliveryState : ''} Canada
          </div>
        </div>
      </div>
      
      <!-- Line Items Section -->
      <div class="line-items-section">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 8%;">Year</th>
              <th style="width: 12%;">Make</th>
              <th style="width: 12%;">Model</th>
              <th style="width: 18%;">VIN</th>
              <th style="width: 30%;">Service</th>
              <th style="width: 20%;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.lineItems.map(item => `
              <tr>
                <td>${invoice.vehicles && invoice.vehicles[0] ? invoice.vehicles[0].year : '—'}</td>
                <td>${invoice.vehicles && invoice.vehicles[0] ? invoice.vehicles[0].make : '—'}</td>
                <td>${invoice.vehicles && invoice.vehicles[0] ? invoice.vehicles[0].model : '—'}</td>
                <td>${invoice.vehicles && invoice.vehicles[0] ? invoice.vehicles[0].vin : '—'}</td>
                <td>
                  <strong>${item.description}</strong>
                  ${item.details ? '<br><span style="color: #6b7280; font-size: 10pt;">' + item.details + '</span>' : ''}
                </td>
                <td>${currency(item.total)}</td>
              </tr>
            `).join('')}
            ${invoice.lineItems.length === 1 ? `
              <tr>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td><strong>FUEL SURCHARGE</strong></td>
                <td>$0.00</td>
              </tr>
            ` : ''}
          </tbody>
        </table>
      </div>
      
      <!-- Totals Section -->
      <div class="totals-section">
        <table class="totals-table">
          <tr class="total-row subtotal">
            <td>SUBTOTAL</td>
            <td class="text-right">${currency(invoice.subtotal)}</td>
          </tr>
          ${gstAmt > 0 ? `
            <tr class="total-row">
              <td>GST (${gstRate.toFixed(2)}%)</td>
              <td class="text-right">${currency(gstAmt)}</td>
            </tr>
          ` : ''}
          ${qstAmt > 0 ? `
            <tr class="total-row">
              <td>QST (${qstRate.toFixed(2)}%)</td>
              <td class="text-right">${currency(qstAmt)}</td>
            </tr>
          ` : ''}
          ${hstAmt > 0 ? `
            <tr class="total-row">
              <td>HST (${hstRate.toFixed(2)}%)</td>
              <td class="text-right">${currency(hstAmt)}</td>
            </tr>
          ` : ''}
          ${pstAmt > 0 ? `
            <tr class="total-row">
              <td>PST (${pstRate.toFixed(2)}%)</td>
              <td class="text-right">${currency(pstAmt)}</td>
            </tr>
          ` : ''}
          ${(!hasAnyRate) || (invoice.tax > 0 && !anyTaxAmt) ? `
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
      </div>
      
      <!-- Footer -->
      <div class="footer">
        <div class="footer-line"></div>
        <div class="footer-content">
          If you have any questions concerning this invoice, please contact our accounting department at ${invoice.company.phone} or email us at ${invoice.company.email}
        </div>
      </div>
    </body>
    </html>
  `
}