/**
 * Generates full HTML for invoice PDF (same design as invoice-INV-*.html / popup).
 * Used by the admin PDF API route with Puppeteer.
 */
import type { InvoiceViewData } from './invoice-transform'

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function generateInvoicePDFHTML(data: InvoiceViewData, baseUrl: string): string {
  const logoUrl = `${baseUrl.replace(/\/$/, '')}/centralfleet.jpeg`
  const lineItemsHtml = data.lineItems
    .map(
      (row) =>
        `<tr>
          <td class="td-vehicle"><div class="vehicle-name">${esc(row.vehicleName)}</div></td>
          <td class="td-vin">${esc(row.vin)}</td>
          <td class="td-service"><span class="service-badge">${esc(row.serviceLabel)}</span></td>
          <td class="right">${esc(row.amount)}</td>
        </tr>`
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${esc(data.number)} — ${esc(data.company.name)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --green: #1E6B3A;
      --green-light: #EEF6F1;
      --charcoal: #1A1A1A;
      --body-text: #3D3D3D;
      --muted: #6B6B6B;
      --border: #E2E6E4;
      --surface: #F7F9F8;
      --white: #FFFFFF;
      --mono: 'Courier New', Courier, monospace;
    }
    body { font-family: 'Inter', system-ui, sans-serif; font-size: 13px; color: var(--body-text); background: #F0F2F1; }
    .invoice-page { max-width: 820px; margin: 40px auto; background: var(--white); border-radius: 6px; overflow: hidden; box-shadow: 0 2px 20px rgba(0,0,0,0.08); }
    @media print {
      body { background: white; margin: 0; padding: 0; width: 100%; }
      .invoice-page { margin: 0; box-shadow: none; border-radius: 0; max-width: 100%; width: 100%; }
    }
    .inv-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 36px 48px 28px; border-bottom: 2px solid var(--green); }
    .inv-header__logo img { height: 80px; width: auto; display: block; }
    .inv-header__company { text-align: right; }
    .inv-header__company-name { font-size: 15px; font-weight: 700; color: var(--charcoal); margin-bottom: 6px; }
    .inv-header__company-details { font-size: 12px; color: var(--muted); line-height: 1.75; }
    .inv-title-band { display: flex; justify-content: space-between; align-items: flex-end; padding: 24px 48px 20px; border-bottom: 1px solid var(--border); }
    .inv-label { font-size: 28px; font-weight: 700; color: var(--charcoal); letter-spacing: 0.06em; text-transform: uppercase; }
    .inv-number { display: inline-block; margin-top: 6px; padding: 3px 10px; background: var(--green-light); border: 1px solid #C2DDD0; border-radius: 20px; font-size: 11.5px; font-weight: 600; color: var(--green); }
    .inv-meta { text-align: right; }
    .inv-meta__row { display: flex; justify-content: flex-end; gap: 16px; margin-bottom: 4px; }
    .inv-meta__label { font-size: 11px; font-weight: 500; text-transform: uppercase; color: var(--muted); }
    .inv-meta__value { font-size: 12.5px; font-weight: 600; color: var(--charcoal); min-width: 110px; text-align: right; }
    .inv-meta__value.due { color: var(--green); }
    .inv-info-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; padding: 0 48px; margin: 28px 0 0; }
    .inv-info-cell { padding: 0 24px 24px 0; }
    .inv-info-cell:not(:last-child) { border-right: 1px solid var(--border); padding-right: 24px; }
    .inv-info-cell:not(:first-child) { padding-left: 24px; }
    .inv-info-cell__label { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--green); margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--green-light); }
    .inv-info-cell__name { font-size: 13px; font-weight: 600; color: var(--charcoal); margin-bottom: 3px; }
    .inv-info-cell__detail { font-size: 12px; color: var(--body-text); line-height: 1.65; white-space: pre-line; }
    .inv-divider { height: 1px; background: var(--border); margin: 24px 48px; }
    .inv-table-wrap { padding: 0 48px; margin-bottom: 28px; }
    .inv-table-section-label { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--green); margin-bottom: 12px; }
    .inv-table { width: 100%; border-collapse: collapse; }
    .inv-table thead tr { border-bottom: 2px solid var(--green); }
    .inv-table thead th { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); padding: 0 0 10px; text-align: left; }
    .inv-table thead th.right { text-align: right; }
    .inv-table tbody tr { border-bottom: 1px solid var(--border); }
    .inv-table tbody td { padding: 13px 0; font-size: 12.5px; color: var(--body-text); }
    .inv-table tbody td.right { text-align: right; font-weight: 500; }
    .td-vehicle .vehicle-name { font-weight: 600; color: var(--charcoal); }
    .td-vin { font-family: var(--mono); font-size: 11.5px; }
    .service-badge { display: inline-block; padding: 2px 8px; background: var(--green-light); border-radius: 3px; font-size: 11px; font-weight: 500; color: var(--green); }
    .tr-surcharge td { padding: 8px 0; font-size: 12px; color: var(--muted); }
    .inv-totals-wrap { display: flex; justify-content: flex-end; padding: 0 48px; margin-bottom: 36px; }
    .inv-totals { width: 260px; }
    .inv-totals__row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid var(--border); font-size: 12.5px; }
    .inv-totals__row .label { color: var(--muted); }
    .inv-totals__row .value { font-weight: 500; color: var(--body-text); }
    .inv-totals__total { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding: 11px 12px; background: var(--green-light); border-left: 3px solid var(--green); border-radius: 0 4px 4px 0; }
    .inv-totals__total .label { font-size: 13px; font-weight: 700; color: var(--green); text-transform: uppercase; }
    .inv-totals__total .value { font-size: 16px; font-weight: 700; color: var(--green); }
    .inv-footer { background: var(--surface); border-top: 2px solid var(--green); padding: 18px 48px; text-align: center; }
    .inv-footer__text { font-size: 11.5px; color: var(--muted); line-height: 1.7; }
    .inv-footer__text strong { color: var(--body-text); font-weight: 600; }
    .inv-footer__text a { color: var(--green); text-decoration: none; font-weight: 500; }
    .inv-footer__legal { margin-top: 6px; font-size: 10.5px; color: #ABABAB; }
  </style>
</head>
<body>
  <div class="invoice-page">
    <header class="inv-header">
      <div class="inv-header__logo">
        <img src="${esc(logoUrl)}" alt="Central Fleet" />
      </div>
      <div class="inv-header__company">
        <div class="inv-header__company-name">${esc(data.company.name)}</div>
        <div class="inv-header__company-details">
          ${esc(data.company.address.street)}<br />
          ${esc(data.company.address.city)}, ${esc(data.company.address.province)} ${esc(data.company.address.postalCode)}<br />
          ${esc(data.company.phone)}<br />
          <a href="mailto:${esc(data.company.email)}">${esc(data.company.email)}</a>
        </div>
      </div>
    </header>
    <div class="inv-title-band">
      <div class="inv-title-band__left">
        <div class="inv-label">Invoice</div>
        <span class="inv-number">${esc(data.number)}</span>
      </div>
      <div class="inv-meta">
        <div class="inv-meta__row">
          <span class="inv-meta__label">Invoice Date</span>
          <span class="inv-meta__value">${esc(data.issueDate)}</span>
        </div>
        <div class="inv-meta__row">
          <span class="inv-meta__label">Due Date</span>
          <span class="inv-meta__value due">${esc(data.dueDate)}</span>
        </div>
      </div>
    </div>
    <div class="inv-info-grid">
      <div class="inv-info-cell">
        <div class="inv-info-cell__label">Bill To</div>
        <div class="inv-info-cell__name">${esc(data.billToName)}</div>
        <div class="inv-info-cell__detail">${esc(data.billToDetails)}</div>
      </div>
      <div class="inv-info-cell">
        <div class="inv-info-cell__label">Pickup Location</div>
        <div class="inv-info-cell__name">${esc(data.pickupName)}</div>
        <div class="inv-info-cell__detail">${esc(data.pickupDetails)}</div>
      </div>
      <div class="inv-info-cell">
        <div class="inv-info-cell__label">Delivery Location</div>
        <div class="inv-info-cell__name">${esc(data.deliveryName)}</div>
        <div class="inv-info-cell__detail">${esc(data.deliveryDetails)}</div>
      </div>
    </div>
    <div class="inv-divider"></div>
    <div class="inv-table-wrap">
      <div class="inv-table-section-label">Transport Services</div>
      <table class="inv-table">
        <thead>
          <tr>
            <th style="width:22%">Vehicle</th>
            <th style="width:28%">VIN</th>
            <th style="width:36%">Service Type</th>
            <th class="right" style="width:14%">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${lineItemsHtml}
          <tr class="tr-surcharge">
            <td class="td-vehicle" colspan="2">Fuel Surcharge</td>
            <td class="td-service"></td>
            <td class="right">${esc(data.fuelSurcharge)}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="inv-totals-wrap">
      <div class="inv-totals">
        <div class="inv-totals__row">
          <span class="label">Subtotal</span>
          <span class="value">${esc(data.subtotalLabel)}</span>
        </div>
        <div class="inv-totals__row">
          <span class="label">${esc(data.taxLabel)}</span>
          <span class="value">${esc(data.taxAmountFormatted)}</span>
        </div>
        <div class="inv-totals__total">
          <span class="label">Total Due</span>
          <span class="value">${esc(data.totalDue)}</span>
        </div>
      </div>
    </div>
    <footer class="inv-footer">
      <div class="inv-footer__text">
        Questions about this invoice? Contact our accounting team at <strong>${esc(data.company.phone)}</strong> or email <a href="mailto:${esc(data.company.email)}">${esc(data.company.email)}</a>
      </div>
      <div class="inv-footer__legal">${esc(data.footerLegal)}</div>
    </footer>
  </div>
</body>
</html>`
}
