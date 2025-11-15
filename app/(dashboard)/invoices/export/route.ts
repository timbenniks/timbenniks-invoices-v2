import { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { parseInvoiceListFilter } from '@/lib/utils/filters'
import { getInvoicesForExport } from '@/lib/db/invoicesExport'

export const dynamic = 'force-dynamic' // ensure SSR execution

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const searchParams = url.searchParams

    // Convert URLSearchParams to object format expected by parseInvoiceListFilter
    const searchParamsObj: { [key: string]: string | string[] | undefined } = {}
    searchParams.forEach((value, key) => {
      // Handle multiple values for the same key (arrays)
      if (searchParamsObj[key]) {
        const existing = searchParamsObj[key]
        if (Array.isArray(existing)) {
          existing.push(value)
        } else {
          searchParamsObj[key] = [existing as string, value]
        }
      } else {
        searchParamsObj[key] = value
      }
    })

    // 1. Parse filters from search params, same as /invoices page
    const filter = parseInvoiceListFilter(searchParamsObj)

    // 2. Fetch data for export
    const rows = await getInvoicesForExport(filter)

    // 3. Build Excel workbook
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet('Invoices')

    worksheet.columns = [
      { header: 'Invoice Number', key: 'invoice_number', width: 18 },
      { header: 'Document Type', key: 'document_type', width: 14 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Issue Date', key: 'issue_date', width: 14 },
      { header: 'Date Paid', key: 'date_paid', width: 14 },
      { header: 'Year', key: 'year', width: 8 },
      { header: 'Creation Quarter', key: 'creation_quarter', width: 16 },
      { header: 'Paid Quarter', key: 'paid_quarter', width: 14 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Order Total', key: 'order_total', width: 14 },
      { header: 'Customer Name', key: 'customer_name', width: 28 },
      { header: 'Customer Tag', key: 'customer_tag', width: 14 },
      { header: 'Tags', key: 'tags', width: 28 },
      { header: 'Locked At', key: 'locked_at', width: 20 },
      { header: 'Archived', key: 'archived', width: 10 },
    ]

    rows.forEach((row) => {
      worksheet.addRow({
        ...row,
        archived: row.archived ? 'Yes' : 'No',
      })
    })

    // Optional: make header row bold
    const headerRow = worksheet.getRow(1)
    headerRow.font = { bold: true }

    const buffer = await workbook.xlsx.writeBuffer()
    const fileName = `invoices_export_${new Date().toISOString().slice(0, 10)}.xlsx`

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error: any) {
    console.error('Invoice export failed:', error)
    return new Response('Failed to export invoices', { status: 500 })
  }
}

