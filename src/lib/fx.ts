// Shared Live Currency Exchange Helper (Frankfurter + open.er-api fallback)

export const SUPPORTED_CURRENCIES = [
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR ' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED ' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
] as const

export function getCurrencySymbol(code?: string | null): string {
  const found = SUPPORTED_CURRENCIES.find((c) => c.code === code)
  return found ? found.symbol : code ? `${code} ` : '₱'
}

export async function fetchLiveExchangeRate(from: string, to: string): Promise<{ rate: number; date: string }> {
  if (from === to) {
    return { rate: 1, date: new Date().toISOString().split('T')[0] }
  }

  // Primary: open.er-api.com (supports 160+ currencies including SAR, AED, PHP, USD)
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${from}`)
    if (res.ok) {
      const data = await res.json()
      const r = data?.rates?.[to]
      if (typeof r === 'number') {
        return {
          rate: r,
          date: data.time_last_update_utc
            ? new Date(data.time_last_update_utc).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
        }
      }
    }
  } catch {
    // fallback below
  }

  // Fallback: Frankfurter v1
  const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`)
  if (!res.ok) throw new Error('Unable to fetch exchange rate')
  const json = await res.json()
  const rate = json?.rates?.[to]
  if (typeof rate !== 'number') throw new Error('Currency pair unavailable')
  return { rate, date: json.date || new Date().toISOString().split('T')[0] }
}

export async function fetchHistoricalRates(
  from: string,
  to: string,
  days: number
): Promise<{ date: string; label: string; rate: number }[]> {
  if (from === to) {
    return [{ date: 'Today', label: 'Today', rate: 1 }]
  }

  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(endDate.getDate() - days)
  const startStr = startDate.toISOString().split('T')[0]
  const endStr = endDate.toISOString().split('T')[0]

  // USD-pegged currencies not in ECB Frankfurter (SAR=3.75, AED=3.6725)
  const usdPegs: Record<string, number> = { SAR: 3.75, AED: 3.6725 }
  const frankFrom = usdPegs[from] ? 'USD' : from
  const frankTo = usdPegs[to] ? 'USD' : to

  // If both are USD-pegged (e.g. SAR <-> AED), rate is constant
  if (frankFrom === frankTo) {
    const { rate } = await fetchLiveExchangeRate(from, to)
    return [
      { date: startStr, label: startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), rate },
      { date: endStr, label: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), rate },
    ]
  }

  const res = await fetch(
    `https://api.frankfurter.dev/v1/${startStr}..${endStr}?base=${frankFrom}&symbols=${frankTo}`
  )
  if (!res.ok) {
    // Fallback to single live point if historical fails
    const { rate } = await fetchLiveExchangeRate(from, to)
    return [{ date: endStr, label: 'Today', rate }]
  }

  const json = await res.json()
  const fromFactor = usdPegs[from] ? 1 / usdPegs[from] : 1
  const toFactor = usdPegs[to] ? usdPegs[to] : 1

  return Object.entries(json.rates || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, rateObj]: [string, any]) => {
      const raw = Number(rateObj[frankTo] || 0)
      const adjusted = raw * fromFactor * toFactor
      const dt = new Date(dateKey)
      return {
        date: dateKey,
        label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        rate: adjusted,
      }
    })
}
