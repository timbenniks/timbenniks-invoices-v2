/**
 * PDF Generation for Invoices
 * Uses server-side HTML to PDF conversion
 * For Vercel serverless, we'll use a simple HTML template approach
 * that can be enhanced with puppeteer-core + chrome-aws-lambda if needed
 */

import type { InvoiceWithRelations } from '@/lib/db/invoices'
import { formatDate } from '@/lib/utils/date'
import { formatCurrency } from '@/lib/utils/currency'

/**
 * Generate PDF from invoice data
 * Returns a Buffer containing the PDF
 */
export async function generateInvoicePDF(invoice: InvoiceWithRelations): Promise<Buffer> {
  const html = generateInvoiceHTML(invoice)

  // For now, return HTML as a simple approach
  // In production, you'd use puppeteer or a service like @react-pdf/renderer
  // For Vercel, consider using @react-pdf/renderer or a service like PDFKit
  
  // Simple approach: return HTML that can be printed/saved as PDF
  // In production, replace this with actual PDF generation
  const htmlWithStyles = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
      color: #333;
    }
    .header {
      border-bottom: 2px solid #333;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .invoice-number {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .details {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
    }
    .section {
      flex: 1;
    }
    .section h3 {
      margin-top: 0;
      font-size: 14px;
      color: #666;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 30px 0;
    }
    th {
      background-color: #f5f5f5;
      padding: 12px;
      text-align: left;
      border-bottom: 2px solid #ddd;
      font-weight: bold;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #eee;
    }
    .total-row {
      font-weight: bold;
      font-size: 18px;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      font-size: 12px;
      color: #666;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>
  `

  // Convert HTML to Buffer
  // In production, use a proper PDF library
  return Buffer.from(htmlWithStyles, 'utf-8')
}

/**
 * Generate HTML for invoice
 */
function generateInvoiceHTML(invoice: InvoiceWithRelations): string {
  const customer = invoice.customer
  const address = [
    customer.street1,
    customer.street2,
    customer.city,
    customer.state,
    customer.zipcode,
    customer.country,
  ]
    .filter(Boolean)
    .join(', ')

  return `
    <div class="header">
      <div class="invoice-number">Invoice ${invoice.invoice_number}</div>
      <div>Issue Date: ${formatDate(invoice.issue_date)}</div>
      ${invoice.date_paid ? `<div>Date Paid: ${formatDate(invoice.date_paid)}</div>` : ''}
    </div>

    <div class="details">
      <div class="section">
        <h3>Bill To:</h3>
        <div>
          <strong>${customer.name}</strong><br>
          ${customer.billing_name ? `${customer.billing_name}<br>` : ''}
          ${address || 'No address provided'}
        </div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align: right;">Quantity</th>
          <th style="text-align: right;">Unit Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.items
          .map(
            (item) => `
          <tr>
            <td>${item.description}</td>
            <td style="text-align: right;">${item.quantity}</td>
            <td style="text-align: right;">${formatCurrency(item.unit_price, invoice.currency ?? undefined)}</td>
            <td style="text-align: right;">${formatCurrency(item.line_total, invoice.currency ?? undefined)}</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
      <tfoot>
        <tr class="total-row">
          <td colspan="3" style="text-align: right;">Total:</td>
          <td style="text-align: right;">${formatCurrency(invoice.order_total, invoice.currency ?? undefined)}</td>
        </tr>
      </tfoot>
    </table>

    <div class="footer">
      <div>Status: ${invoice.status}</div>
      ${invoice.tags && invoice.tags.length > 0 ? `<div>Tags: ${invoice.tags.join(', ')}</div>` : ''}
    </div>
  `
}

