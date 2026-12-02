import React, { useState, useEffect, useMemo } from 'react'
import {
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Globe,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useLanguage } from '@/context/LanguageContext'

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
]

interface HistoryPoint {
  date: string
  label: string
  rate: number
}

export const CurrencyExchangeWidget: React.FC = () => {
  const { language } = useLanguage()
  const isEn = language === 'en'

  const [baseCurrency, setBaseCurrency] = useState('USD')
  const [targetCurrency, setTargetCurrency] = useState('PHP')
  const [daysRange, setDaysRange] = useState<7 | 30 | 90>(30)
  const [amountInput, setAmountInput] = useState('100')

  const [liveRate, setLiveRate] = useState<number | null>(null)
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>('')

  const fetchRates = async () => {
    if (baseCurrency === targetCurrency) {
      setLiveRate(1)
      setHistory([{ date: 'Today', label: 'Today', rate: 1 }])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(endDate.getDate() - daysRange)

      const startStr = startDate.toISOString().split('T')[0]
      const endStr = endDate.toISOString().split('T')[0]

      const [latestRes, histRes] = await Promise.all([
        fetch(`https://api.frankfurter.app/latest?from=${baseCurrency}&to=${targetCurrency}`),
        fetch(`https://api.frankfurter.app/${startStr}..${endStr}?from=${baseCurrency}&to=${targetCurrency}`),
      ])

      if (!latestRes.ok || !histRes.ok) {
        throw new Error('Unable to fetch live FX rates.')
      }

      const latestJson = await latestRes.json()
      const histJson = await histRes.json()

      const currentRate = latestJson.rates?.[targetCurrency]
      if (typeof currentRate === 'number') {
        setLiveRate(currentRate)
        setLastUpdated(latestJson.date || endStr)
      }

      const points: HistoryPoint[] = Object.entries(histJson.rates || {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([dateKey, rateObj]: [string, any]) => {
          const val = Number(rateObj[targetCurrency] || 0)
          const dt = new Date(dateKey)
          return {
            date: dateKey,
            label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            rate: val,
          }
        })

      setHistory(points)
    } catch (err) {
      console.warn('FX fetch error:', err)
      setError(isEn ? 'Could not load live FX feed. Check connection.' : 'Hindi ma-load ang live FX rate.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRates()
  }, [baseCurrency, targetCurrency, daysRange])

  const handleSwap = () => {
    const prevBase = baseCurrency
    setBaseCurrency(targetCurrency)
    setTargetCurrency(prevBase)
  }

  const pctChange = useMemo(() => {
    if (history.length < 2) return 0
    const first = history[0].rate
    const last = history[history.length - 1].rate
    if (!first) return 0
    return ((last - first) / first) * 100
  }, [history])

  const targetMeta = CURRENCIES.find((c) => c.code === targetCurrency)
  const baseMeta = CURRENCIES.find((c) => c.code === baseCurrency)
  const numericAmount = parseFloat(amountInput) || 0
  const convertedTotal = liveRate !== null ? numericAmount * liveRate : 0

  return (
    <div className="bg-theme-card p-6 rounded-3xl border border-theme shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1B5E3F]/10 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                {isEn ? 'Live OFW Currency Exchange' : 'Live Palitan ng Pera (OFW Tracker)'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#1B5E3F] text-[10px] font-bold border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {isEn
                ? 'Real-time market rates & historical trend for remittances'
                : 'Real-time na palitan ng pera para sa padala at ipon'}
            </p>
          </div>
        </div>

        {/* Timeframe Selector */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center p-1 bg-slate-100 rounded-xl text-[11px] font-bold">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDaysRange(d)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  daysRange === d
                    ? 'bg-[#1B5E3F] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchRates}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 transition-colors"
            title="Refresh rate"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Controls: Base <-> Target + Quick Converter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70">
        {/* Currency Pair Switcher */}
        <div className="lg:col-span-6 flex items-center gap-2">
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              From
            </label>
            <select
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            className="mt-4 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#1B5E3F] text-[#1B5E3F] hover:bg-emerald-50 transition-all shadow-2xs shrink-0"
            title="Swap currencies"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              To
            </label>
            <select
              value={targetCurrency}
              onChange={(e) => setTargetCurrency(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Remittance Amount Converter */}
        <div className="lg:col-span-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:pl-4 lg:border-l border-slate-200">
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              {isEn ? 'Convert Amount' : 'Halaga'} ({baseCurrency})
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">
                {baseMeta?.symbol}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs font-extrabold border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
              />
            </div>
          </div>

          <div className="flex-1">
            <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              {isEn ? 'Converted Value' : 'Katumbas'} ({targetCurrency})
            </span>
            <div className="px-3 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs font-black text-[#1B5E3F] truncate">
              {targetMeta?.symbol}
              {convertedTotal.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Headline Rate + Trend Badge */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            1 {baseCurrency} = {targetMeta?.symbol}
            {liveRate !== null ? liveRate.toFixed(4) : '—'}
          </span>
          {history.length >= 2 && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                pctChange >= 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {pctChange >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {pctChange >= 0 ? '+' : ''}
              {pctChange.toFixed(2)}% ({daysRange}D)
            </span>
          )}
        </div>
        {lastUpdated && (
          <span className="text-[10px] text-slate-400">
            ECB Reference • {lastUpdated}
          </span>
        )}
      </div>

      {/* Area Chart */}
      {error ? (
        <div className="h-52 flex items-center justify-center text-xs text-rose-500">
          {error}
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="fxGreenGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1B5E3F" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#1B5E3F" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="label"
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(v) => Number(v).toFixed(2)}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
                formatter={(val: any) => [
                  `${targetMeta?.symbol || ''}${Number(val || 0).toFixed(4)} ${targetCurrency}`,
                  `1 ${baseCurrency}`,
                ]}
              />
              <Area
                type="monotone"
                dataKey="rate"
                stroke="#1B5E3F"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#fxGreenGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
