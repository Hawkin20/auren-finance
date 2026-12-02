// Formatted Excel (.xls) & CSV Report Generator for AUREN Finance

export interface ReportColumn {
  header: string
  align?: 'left' | 'right' | 'center'
  isCurrency?: boolean
}

export interface ReportSummaryItem {
  label: string
  value: string
  color?: string
}

interface ExportExcelOptions {
  filename: string
  title: string
  subtitle: string
  generatedBy?: string
  summary: ReportSummaryItem[]
  columns: ReportColumn[]
  rows: (string | number)[][]
  footerTotals?: (string | number)[]
}

function escapeHtml(val: string | number): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function downloadFormattedExcel(opts: ExportExcelOptions): void {
  const {
    filename,
    title,
    subtitle,
    generatedBy,
    summary,
    columns,
    rows,
    footerTotals,
  } = opts

  const colSpan = Math.max(columns.length, 4)
  const generatedDate = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const summaryCells = summary
    .map(
      (item) => `
      <td style="background:#F0F9F4;border:1px solid #CBD5E1;padding:10px 14px;text-align:left;">
        <div style="font-size:10px;font-weight:bold;color:#64748B;text-transform:uppercase;">${escapeHtml(item.label)}</div>
        <div style="font-size:15px;font-weight:bold;color:${item.color || '#1B5E3F'};margin-top:2px;">${escapeHtml(item.value)}</div>
      </td>`
    )
    .join('')

  const headerCells = columns
    .map(
      (col) => `
      <th style="background:#1B5E3F;color:#FFFFFF;font-weight:bold;font-size:11px;padding:10px 12px;border:1px solid #12422C;text-align:${col.align || 'left'};">
        ${escapeHtml(col.header)}
      </th>`
    )
    .join('')

  const bodyRows = rows
    .map((row, idx) => {
      const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'
      const cells = row
        .map((cell, cIdx) => {
          const col = columns[cIdx]
          const align = col?.align || 'left'
          const strVal = String(cell)
          let color = '#1E293B'
          let fontWeight = 'normal'

          if (col?.isCurrency && typeof cell === 'number') {
            color = cell >= 0 ? '#1B5E3F' : '#DC2626'
            fontWeight = 'bold'
          } else if (strVal === 'INCOME' || strVal === 'PRESENT') {
            color = '#15803D'
            fontWeight = 'bold'
          } else if (strVal === 'EXPENSE' || strVal === 'ABSENT') {
            color = '#DC2626'
            fontWeight = 'bold'
          }

          const displayVal =
            col?.isCurrency && typeof cell === 'number'
              ? cell.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : escapeHtml(cell)

          return `<td style="background:${bg};color:${color};font-weight:${fontWeight};font-size:11px;padding:8px 12px;border:1px solid #E2E8F0;text-align:${align};">${displayVal}</td>`
        })
        .join('')
      return `<tr>${cells}</tr>`
    })
    .join('')

  const footerRow = footerTotals
    ? `<tr>${footerTotals
        .map((val, cIdx) => {
          const col = columns[cIdx]
          const displayVal =
            col?.isCurrency && typeof val === 'number'
              ? val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : escapeHtml(val)
          return `<td style="background:#ECFDF5;color:#1B5E3F;font-weight:bold;font-size:12px;padding:10px 12px;border:1px solid #A7F3D0;text-align:${col?.align || 'left'};">${displayVal}</td>`
        })
        .join('')}</tr>`
    : ''

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>AUREN Report</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
</head>
<body style="font-family:'Segoe UI',Arial,sans-serif;">
  <table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;">
    <tr>
      <td colspan="${colSpan}" style="background:#1B5E3F;color:#FFFFFF;padding:16px 18px;border-bottom:4px solid #D4AF7C;">
        <div style="font-size:18px;font-weight:bold;letter-spacing:1px;">AUREN FINANCE &mdash; ${escapeHtml(title)}</div>
        <div style="font-size:11px;color:#D4AF7C;margin-top:3px;">WORK. LIFE. IN BALANCE. &bull; ${escapeHtml(subtitle)}</div>
        <div style="font-size:10px;color:#E2E8F0;margin-top:4px;">Generated: ${escapeHtml(generatedDate)}${generatedBy ? ` &bull; Account: ${escapeHtml(generatedBy)}` : ''}</div>
      </td>
    </tr>
    <tr><td colspan="${colSpan}" style="height:10px;"></td></tr>
    <tr>${summaryCells}</tr>
    <tr><td colspan="${colSpan}" style="height:12px;"></td></tr>
    <tr>${headerCells}</tr>
    ${bodyRows}
    ${footerRow}
  </table>
</body>
</html>`

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.xls') ? filename : `${filename}.xls`
  link.click()
  URL.revokeObjectURL(url)
}
