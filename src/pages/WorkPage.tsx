import React, { useState, useEffect, useMemo } from 'react'
import {
  Briefcase,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  BedDouble,
  Plane,
  Gift,
  AlertCircle,
  CheckCircle2,
  Settings2,
  DollarSign,
  TrendingUp,
  Star,
  Wallet as WalletIcon,
  Trash2,
  Archive,
  Download,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { supabase } from '@/lib/supabase'
import { SUPPORTED_CURRENCIES, getCurrencySymbol, fetchLiveExchangeRate } from '@/lib/fx'
import { downloadFormattedExcel } from '@/lib/exportReport'
import type { Job, AttendanceRecord, AttendanceStatus, PayrollFrequency, Wallet, CurrencyCode } from '@/types'

const STATUS_OPTIONS: {
  id: AttendanceStatus
  label: string
  shortLabel: string
  icon: React.FC<{ className?: string }>
  dotColor: string
}[] = [
  { id: 'present', label: 'Present (Worked)', shortLabel: 'Worked', icon: Check, dotColor: 'bg-emerald-600' },
  { id: 'absent', label: 'Absent', shortLabel: 'Absent', icon: X, dotColor: 'bg-rose-500' },
  { id: 'rest_day', label: 'Rest Day', shortLabel: 'Rest Day', icon: BedDouble, dotColor: 'bg-slate-400' },
  { id: 'leave', label: 'Leave', shortLabel: 'Leave', icon: Plane, dotColor: 'bg-amber-500' },
  { id: 'holiday', label: 'Holiday', shortLabel: 'Holiday', icon: Gift, dotColor: 'bg-purple-500' },
]

function toDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getNextPayday(frequency: PayrollFrequency = 'semi_monthly', payoutDays = '10,25'): {
  nextDate: Date
  periodStart: Date
  periodEnd: Date
} {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const todayDate = now.getDate()

  if (frequency === 'monthly') {
    const day = parseInt(payoutDays.split(',')[0] || '30', 10)
    const lastDay = new Date(y, m + 1, 0).getDate()
    const targetDay = Math.min(day, lastDay)
    const nextDate = todayDate <= targetDay ? new Date(y, m, targetDay) : new Date(y, m + 1, Math.min(day, new Date(y, m + 2, 0).getDate()))
    return {
      nextDate,
      periodStart: new Date(y, m, 1),
      periodEnd: new Date(y, m + 1, 0),
    }
  }

  // Default semi-monthly (e.g. 10 & 25 or 15 & 30)
  const parts = payoutDays.split(',').map((p) => parseInt(p.trim(), 10)).filter((n) => !isNaN(n))
  const d1 = parts[0] || 10
  const d2 = parts[1] || 25

  if (todayDate <= d1) {
    return {
      nextDate: new Date(y, m, d1),
      periodStart: new Date(y, m, 1),
      periodEnd: new Date(y, m, 15),
    }
  } else if (todayDate <= d2) {
    return {
      nextDate: new Date(y, m, d2),
      periodStart: new Date(y, m, 1),
      periodEnd: new Date(y, m + 1, 0),
    }
  } else {
    return {
      nextDate: new Date(y, m + 1, d1),
      periodStart: new Date(y, m, 16),
      periodEnd: new Date(y, m + 1, 0),
    }
  }
}

export const WorkPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const { t } = useLanguage()
  const [jobs, setJobs] = useState<Job[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [loading, setLoading] = useState(true)

  // Calendar State
  const today = useMemo(() => new Date(), [])
  const todayStr = useMemo(() => toDateStr(today), [today])
  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr)
  const [calendarView, setCalendarView] = useState<'month' | 'week' | 'list'>('month')
  const [selectedJobId, setSelectedJobId] = useState<string>('')

  // Daily Work Record Editor State
  const [recordStatus, setRecordStatus] = useState<AttendanceStatus>('present')
  const [hoursWorked, setHoursWorked] = useState('8.00')
  const [overtimeHours, setOvertimeHours] = useState('0.00')
  const [notes, setNotes] = useState('')
  const [savingRecord, setSavingRecord] = useState(false)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Add/Edit Job Modal State
  const [isJobModalOpen, setIsJobModalOpen] = useState(false)
  const [editingJobId, setEditingJobId] = useState<string | null>(null)
  const [employerName, setEmployerName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [payType, setPayType] = useState<'hourly' | 'daily' | 'monthly'>('hourly')
  const [rate, setRate] = useState('')
  const [jobCurrency, setJobCurrency] = useState<CurrencyCode>('PHP')
  const [overtimeEnabled, setOvertimeEnabled] = useState(true)
  const [payrollFreq, setPayrollFreq] = useState<PayrollFrequency>('semi_monthly')
  const [payoutDays, setPayoutDays] = useState('10,25')
  const [savingJob, setSavingJob] = useState(false)

  // Live FX Conversion State (Job Currency -> Home/Preferred Currency)
  const [fxRate, setFxRate] = useState<number>(1)

  // Confirm Salary Received Modal
  const [isConfirmPayModalOpen, setIsConfirmPayModalOpen] = useState(false)
  const [targetWalletId, setTargetWalletId] = useState('')
  const [confirmingPay, setConfirmingPay] = useState(false)

  const fetchData = async () => {
    if (!isConfigured || !user) {
      setLoading(false)
      return
    }
    try {
      const [jobsRes, attRes, walRes] = await Promise.all([
        supabase.from('jobs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('attendance_records').select('*').eq('user_id', user.id).order('date', { ascending: false }),
        supabase.from('wallets').select('*').eq('user_id', user.id),
      ])

      if (jobsRes.data) {
        const fetchedJobs = jobsRes.data as Job[]
        setJobs(fetchedJobs)
        if (fetchedJobs.length > 0 && !selectedJobId) {
          setSelectedJobId(fetchedJobs[0].id)
        }
      }
      if (attRes.data) setRecords(attRes.data as AttendanceRecord[])
      if (walRes.data) {
        const wList = walRes.data as Wallet[]
        setWallets(wList)
        if (wList.length > 0 && !targetWalletId) {
          setTargetWalletId(wList[0].id)
        }
      }
    } catch (err) {
      console.warn('Error fetching work data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  const activeJobs = useMemo(
    () => jobs.filter((j) => j.is_active !== false),
    [jobs]
  )

  const activeJob = useMemo(
    () => activeJobs.find((j) => j.id === selectedJobId) || activeJobs[0] || null,
    [activeJobs, selectedJobId]
  )

  // Sync Daily Editor when selectedDateStr or selectedJobId or records change
  useEffect(() => {
    const existing = records.find(
      (r) => r.date === selectedDateStr && (!selectedJobId || r.job_id === selectedJobId)
    )
    if (existing) {
      setRecordStatus((existing.status as AttendanceStatus) || 'present')
      setHoursWorked(String(existing.regular_hours ?? existing.total_hours ?? 8))
      setOvertimeHours(String(existing.overtime_hours ?? 0))
      setNotes(existing.notes || '')
    } else {
      const isFuture = selectedDateStr > todayStr
      setRecordStatus(isFuture ? 'scheduled' : 'present')
      setHoursWorked(String(activeJob?.expected_hours_per_day || 8))
      setOvertimeHours('0')
      setNotes('')
    }
  }, [selectedDateStr, selectedJobId, records, todayStr, activeJob])

  // Live Earnings Calculation for the Daily Editor
  const dailyEstimate = useMemo(() => {
    if (!activeJob) return { regular: 0, overtime: 0, total: 0 }
    if (recordStatus !== 'present' && recordStatus !== 'scheduled') {
      return { regular: 0, overtime: 0, total: 0 }
    }
    const hrs = Math.max(0, parseFloat(hoursWorked) || 0)
    const ot = Math.max(0, parseFloat(overtimeHours) || 0)
    const jobRate = Number(activeJob.rate || 0)
    const otMult = Number(activeJob.overtime_multiplier || 1.25)

    let regularPay = 0
    let hourlyEquivalent = jobRate

    if (activeJob.pay_type === 'hourly') {
      regularPay = hrs * jobRate
      hourlyEquivalent = jobRate
    } else if (activeJob.pay_type === 'daily') {
      regularPay = hrs > 0 ? jobRate : 0
      hourlyEquivalent = jobRate / (activeJob.expected_hours_per_day || 8)
    } else if (activeJob.pay_type === 'monthly') {
      const dailyEq = jobRate / 22
      regularPay = hrs > 0 ? dailyEq : 0
      hourlyEquivalent = dailyEq / (activeJob.expected_hours_per_day || 8)
    }

    const overtimePay = activeJob.overtime_enabled !== false ? ot * hourlyEquivalent * otMult : 0
    return {
      regular: regularPay,
      overtime: overtimePay,
      total: regularPay + overtimePay,
    }
  }, [activeJob, recordStatus, hoursWorked, overtimeHours])

  // Month Filter Records
  const monthRecords = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`
    return records.filter((r) => r.date.startsWith(prefix))
  }, [records, currentMonth])

  // KPIs
  const workedDaysCount = useMemo(
    () => monthRecords.filter((r) => (r.status || 'present') === 'present').length,
    [monthRecords]
  )
  const totalHoursTracked = useMemo(
    () => monthRecords.reduce((sum, r) => sum + Number(r.total_hours || 0), 0),
    [monthRecords]
  )
  const totalRegularHours = useMemo(
    () => monthRecords.reduce((sum, r) => sum + Number(r.regular_hours ?? r.total_hours ?? 0), 0),
    [monthRecords]
  )
  const totalOvertimeHours = useMemo(
    () => monthRecords.reduce((sum, r) => sum + Number(r.overtime_hours || 0), 0),
    [monthRecords]
  )
  const totalEstimatedEarnings = useMemo(
    () => monthRecords.reduce((sum, r) => sum + Number(r.estimated_earnings || 0), 0),
    [monthRecords]
  )

  const paydayInfo = useMemo(
    () => getNextPayday(activeJob?.payroll_frequency, activeJob?.payout_days),
    [activeJob]
  )
  const daysUntilPayday = Math.max(
    0,
    Math.ceil((paydayInfo.nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  )

  const jobCurrCode = activeJob?.currency || profile?.preferred_currency || 'PHP'
  const homeCurrCode = profile?.preferred_currency || 'PHP'
  const currencySymbol = getCurrencySymbol(jobCurrCode)
  const homeCurrencySymbol = getCurrencySymbol(homeCurrCode)
  const needsConversion = jobCurrCode !== homeCurrCode

  useEffect(() => {
    let cancelled = false
    if (!needsConversion) {
      setFxRate(1)
      return
    }
    fetchLiveExchangeRate(jobCurrCode, homeCurrCode)
      .then((res) => {
        if (!cancelled) setFxRate(res.rate)
      })
      .catch(() => {
        if (!cancelled) setFxRate(1)
      })
    return () => {
      cancelled = true
    }
  }, [jobCurrCode, homeCurrCode, needsConversion])

  // Save Daily Work Record
  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !activeJob) return
    setErrorMsg(null)
    setFeedbackMsg(null)

    const isFuture = selectedDateStr > todayStr
    if (isFuture && recordStatus === 'present') {
      setErrorMsg('Future dates can only be saved as Planned / Scheduled, not actual Present.')
      return
    }

    const hrs = Math.max(0, parseFloat(hoursWorked) || 0)
    const ot = Math.max(0, parseFloat(overtimeHours) || 0)
    const totalHrs = recordStatus === 'present' || recordStatus === 'scheduled' ? hrs + ot : 0

    setSavingRecord(true)
    try {
      const existing = records.find(
        (r) => r.date === selectedDateStr && r.job_id === activeJob.id
      )

      const payload = {
        user_id: user.id,
        job_id: activeJob.id,
        date: selectedDateStr,
        status: recordStatus,
        regular_hours: recordStatus === 'present' || recordStatus === 'scheduled' ? hrs : 0,
        overtime_hours: recordStatus === 'present' || recordStatus === 'scheduled' ? ot : 0,
        total_hours: totalHrs,
        estimated_earnings: recordStatus === 'present' ? dailyEstimate.total : 0,
        compensation_snapshot: {
          pay_type: activeJob.pay_type,
          rate: activeJob.rate,
          overtime_multiplier: activeJob.overtime_multiplier || 1.25,
        },
        notes: notes.trim() || null,
        updated_at: new Date().toISOString(),
      }

      if (existing) {
        const { error } = await supabase
          .from('attendance_records')
          .update(payload)
          .eq('id', existing.id)
        if (error) throw error

        // Log audit trail if table exists
        await supabase.from('attendance_adjustment_history').insert({
          user_id: user.id,
          attendance_id: existing.id,
          previous_data: existing,
          new_data: payload,
          reason: 'User updated daily work record',
        })
      } else {
        const { error } = await supabase.from('attendance_records').insert(payload)
        if (error) throw error
      }

      setFeedbackMsg('Work record saved!')
      setTimeout(() => setFeedbackMsg(null), 3000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save work record.')
    } finally {
      setSavingRecord(false)
    }
  }

  // Save or Update Job
  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSavingJob(true)
    setErrorMsg(null)

    try {
      const payload = {
        user_id: user.id,
        employer_name: employerName.trim(),
        job_title: jobTitle.trim(),
        pay_type: payType,
        rate: parseFloat(rate) || 0,
        currency: jobCurrency,
        overtime_enabled: overtimeEnabled,
        payroll_frequency: payrollFreq,
        payout_days: payoutDays,
        is_active: true,
      }

      if (editingJobId) {
        const { error } = await supabase.from('jobs').update(payload).eq('id', editingJobId)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('jobs').insert(payload).select().single()
        if (error) throw error
        if (data) setSelectedJobId(data.id)
      }

      setIsJobModalOpen(false)
      setEditingJobId(null)
      setEmployerName('')
      setJobTitle('')
      setRate('')
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save job.')
    } finally {
      setSavingJob(false)
    }
  }

  // Archive / Mark Job as Resigned (keeps past attendance history)
  const handleArchiveJob = async (jobId: string) => {
    if (!confirm('Mark this job as Resigned / Archived? Your past attendance & earnings records will be safely preserved.')) return
    setSavingJob(true)
    setErrorMsg(null)
    try {
      const { error } = await supabase
        .from('jobs')
        .update({ is_active: false, end_date: todayStr })
        .eq('id', jobId)
      if (error) throw error

      const remaining = jobs.filter((j) => j.id !== jobId && j.is_active !== false)
      setSelectedJobId(remaining[0]?.id || '')
      setIsJobModalOpen(false)
      setEditingJobId(null)
      setFeedbackMsg('Job archived! You can add a new job anytime.')
      setTimeout(() => setFeedbackMsg(null), 4000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to archive job.')
    } finally {
      setSavingJob(false)
    }
  }

  // Permanently Delete Job
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Permanently DELETE this job and its linked attendance records? This cannot be undone.')) return
    setSavingJob(true)
    setErrorMsg(null)
    try {
      const { error } = await supabase.from('jobs').delete().eq('id', jobId)
      if (error) throw error

      const remaining = jobs.filter((j) => j.id !== jobId && j.is_active !== false)
      setSelectedJobId(remaining[0]?.id || '')
      setIsJobModalOpen(false)
      setEditingJobId(null)
      setFeedbackMsg('Job removed successfully.')
      setTimeout(() => setFeedbackMsg(null), 4000)
      await fetchData()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete job.')
    } finally {
      setSavingJob(false)
    }
  }

  // Confirm Salary Received -> Create Income Transaction
  const handleConfirmSalaryReceived = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !activeJob || !targetWalletId || totalEstimatedEarnings <= 0) return
    setConfirmingPay(true)
    try {
      const wallet = wallets.find((w) => w.id === targetWalletId)
      const walletCurr = wallet?.currency || homeCurrCode
      let depositAmount = totalEstimatedEarnings

      if (walletCurr !== jobCurrCode) {
        const { rate: convRate } = await fetchLiveExchangeRate(jobCurrCode, walletCurr)
        depositAmount = Number((totalEstimatedEarnings * convRate).toFixed(2))
      }

      const { error: txErr } = await supabase.from('transactions').insert({
        user_id: user.id,
        wallet_id: targetWalletId,
        type: 'income',
        amount: depositAmount,
        currency: walletCurr,
        category: 'Salary / Wages',
        description: `Payroll: ${activeJob.job_title} (${activeJob.employer_name})${walletCurr !== jobCurrCode ? ` [${currencySymbol}${totalEstimatedEarnings.toFixed(2)} ${jobCurrCode}]` : ''}`,
        date: todayStr,
      })
      if (txErr) throw txErr

      // Update wallet balance
      if (wallet) {
        await supabase
          .from('wallets')
          .update({ balance: Number(wallet.balance) + depositAmount })
          .eq('id', wallet.id)
      }

      setIsConfirmPayModalOpen(false)
      setFeedbackMsg('Salary confirmed & added to your wallet!')
      setTimeout(() => setFeedbackMsg(null), 4000)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record salary.')
    } finally {
      setConfirmingPay(false)
    }
  }

  // Calendar Grid Days
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDayOfMonth = new Date(year, month, 1)
    const startDayOfWeek = firstDayOfMonth.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells: { date: Date; dateStr: string; inMonth: boolean }[] = []

    // Previous month trailing days
    const prevMonthDays = new Date(year, month, 0).getDate()
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthDays - i)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: false })
    }

    // Current month days
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(year, month, dNum)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: true })
    }

    // Next month leading days to fill 35 or 42 cells
    const totalCells = cells.length <= 35 ? 35 : 42
    let nextDay = 1
    while (cells.length < totalCells) {
      const d = new Date(year, month + 1, nextDay++)
      cells.push({ date: d, dateStr: toDateStr(d), inMonth: false })
    }

    return cells
  }, [currentMonth])

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      weekday: 'long',
    }).format(dt)
  }, [selectedDateStr])

  const openAddJobModal = () => {
    setEditingJobId(null)
    setEmployerName('')
    setJobTitle('')
    setPayType('hourly')
    setRate('')
    setJobCurrency((profile?.preferred_currency as CurrencyCode) || 'PHP')
    setOvertimeEnabled(true)
    setPayrollFreq('semi_monthly')
    setPayoutDays('10,25')
    setIsJobModalOpen(true)
  }

  const openEditJobModal = (job: Job) => {
    setEditingJobId(job.id)
    setEmployerName(job.employer_name)
    setJobTitle(job.job_title)
    setPayType(job.pay_type)
    setRate(String(job.rate))
    setJobCurrency((job.currency as CurrencyCode) || 'PHP')
    setOvertimeEnabled(job.overtime_enabled !== false)
    setPayrollFreq(job.payroll_frequency || 'semi_monthly')
    setPayoutDays(job.payout_days || '10,25')
    setIsJobModalOpen(true)
  }

  const handleExportWorkCSV = () => {
    if (monthRecords.length === 0) return
    const headers = ['Date', 'Job', 'Status', 'Regular Hours', 'Overtime Hours', 'Total Hours', `Estimated Earnings (${jobCurrCode})`, 'Notes']
    const rows = monthRecords.map((r) => {
      const jobObj = jobs.find((j) => j.id === r.job_id)
      const jobLabel = `"${(jobObj ? `${jobObj.job_title} - ${jobObj.employer_name}` : 'Job').replace(/"/g, '""')}"`
      const safeNotes = `"${(r.notes || '').replace(/"/g, '""')}"`
      return [
        r.date,
        jobLabel,
        (r.status || 'present').toUpperCase(),
        r.regular_hours ?? r.total_hours ?? 0,
        r.overtime_hours ?? 0,
        r.total_hours ?? 0,
        r.estimated_earnings ?? 0,
        safeNotes,
      ].join(',')
    })
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `AUREN_WorkLog_${currentMonth.getFullYear()}_${String(currentMonth.getMonth() + 1).padStart(2, '0')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportWorkExcel = () => {
    if (monthRecords.length === 0) return
    const monthLabel = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    downloadFormattedExcel({
      filename: `AUREN_WorkLog_${currentMonth.getFullYear()}_${String(currentMonth.getMonth() + 1).padStart(2, '0')}.xls`,
      title: 'Work & Payroll Report',
      subtitle: `${monthLabel} Attendance & Earnings`,
      generatedBy: profile?.full_name || user?.email || '',
      summary: [
        { label: 'Worked Days', value: `${workedDaysCount} days`, color: '#1B5E3F' },
        { label: 'Regular Hours', value: `${totalRegularHours.toFixed(1)} hrs`, color: '#0F172A' },
        { label: 'Overtime Hours', value: `${totalOvertimeHours.toFixed(1)} hrs`, color: '#B45309' },
        {
          label: 'Estimated Gross Pay',
          value: `${currencySymbol}${totalEstimatedEarnings.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          color: '#15803D',
        },
      ],
      columns: [
        { header: 'Date', align: 'center' },
        { header: 'Job / Employer', align: 'left' },
        { header: 'Status', align: 'center' },
        { header: 'Regular (hrs)', align: 'right' },
        { header: 'OT (hrs)', align: 'right' },
        { header: `Earnings (${jobCurrCode})`, align: 'right', isCurrency: true },
        { header: 'Notes', align: 'left' },
      ],
      rows: monthRecords.map((r) => {
        const jobObj = jobs.find((j) => j.id === r.job_id)
        const jobLabel = jobObj ? `${jobObj.job_title} — ${jobObj.employer_name}` : 'Job'
        return [
          r.date,
          jobLabel,
          (r.status || 'present').toUpperCase(),
          Number(r.regular_hours ?? r.total_hours ?? 0).toFixed(2),
          Number(r.overtime_hours || 0).toFixed(2),
          Number(r.estimated_earnings || 0),
          r.notes || '-',
        ]
      }),
      footerTotals: [
        'TOTAL',
        `${workedDaysCount} worked days`,
        '',
        totalRegularHours.toFixed(2),
        totalOvertimeHours.toFixed(2),
        totalEstimatedEarnings,
        '',
      ],
    })
  }

  return (
    <div className="space-y-6">
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1B5E3F]/10 border border-[#1B5E3F]/20 flex items-center justify-center text-[#1B5E3F]">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {t.workTitle}
            </h1>
            <p className="text-xs text-slate-500">
              {t.workSub}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {monthRecords.length > 0 && (
            <>
              <button
                onClick={handleExportWorkExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#1B5E3F] text-xs font-bold transition-colors"
                title="Download styled Excel Report (.xls)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel Report</span>
              </button>
              <button
                onClick={handleExportWorkCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors"
                title="Download raw CSV"
              >
                <span>CSV</span>
              </button>
            </>
          )}
          {activeJob && (
            <button
              onClick={() => openEditJobModal(activeJob)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Job &amp; Pay Setup</span>
            </button>
          )}
          <button
            onClick={openAddJobModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] text-white text-xs font-bold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Job</span>
          </button>
        </div>
      </div>

      {/* FEEDBACK / ERROR BANNERS */}
      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 4 KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Worked Days</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900">
              {workedDaysCount} {workedDaysCount === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Hours Tracked</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900">
              {totalHoursTracked.toFixed(1)} hrs
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Estimated Earnings</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900 block leading-tight">
              {currencySymbol}
              {totalEstimatedEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            {needsConversion && (
              <span className="text-[10px] font-bold text-[#1B5E3F] block mt-0.5">
                ≈ {homeCurrencySymbol}
                {(totalEstimatedEarnings * fxRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {homeCurrCode}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-theme-card border border-theme shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Next Payday</span>
            <span className="text-base sm:text-lg font-extrabold text-slate-900 block leading-tight">
              {paydayInfo.nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="text-[10px] text-slate-400">in {daysUntilPayday} days</span>
          </div>
        </div>
      </div>

      {/* EMPTY STATE IF NO ACTIVE JOBS */}
      {!loading && activeJobs.length === 0 ? (
        <div className="p-10 rounded-3xl bg-theme-card border border-theme text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#1B5E3F] flex items-center justify-center mx-auto">
            <Briefcase className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900">Add your employer or job to start</h2>
            <p className="text-xs text-slate-500">
              Set up your job title, pay rate (Daily, Hourly, or Monthly), and payroll schedule to start tracking attendance on your Work Calendar.
            </p>
          </div>
          <button
            onClick={openAddJobModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] text-white text-xs font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First Job</span>
          </button>
        </div>
      ) : (
        <>
          {/* MAIN 2-COLUMN WORKSPACE: CALENDAR (LEFT) + DAILY RECORD EDITOR (RIGHT) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT: INTERACTIVE WORK CALENDAR (7 COLS) */}
            <div className="lg:col-span-7 bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-5">
              {/* Calendar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 ml-1">
                    {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </h2>
                  <button
                    onClick={() => {
                      setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                      setSelectedDateStr(todayStr)
                    }}
                    className="ml-2 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                  >
                    Today
                  </button>
                </div>

                {/* View Switcher */}
                <div className="flex items-center p-1 bg-slate-100 rounded-xl text-[11px] font-bold">
                  {(['month', 'week', 'list'] as const).map((v) => (
                    <button
                      key={v}
                      onClick={() => setCalendarView(v)}
                      className={`px-3 py-1 rounded-lg capitalize transition-all ${
                        calendarView === v ? 'bg-[#1B5E3F] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* MONTH VIEW */}
              {calendarView === 'month' && (
                <div>
                  <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 pb-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((cell) => {
                      const dayRecord = records.find(
                        (r) => r.date === cell.dateStr && (!selectedJobId || r.job_id === selectedJobId)
                      )
                      const isSelected = cell.dateStr === selectedDateStr
                      const isToday = cell.dateStr === todayStr
                      const status = dayRecord?.status || (dayRecord ? 'present' : null)

                      return (
                        <button
                          key={cell.dateStr}
                          onClick={() => setSelectedDateStr(cell.dateStr)}
                          className={`h-12 sm:h-14 rounded-xl flex flex-col items-center justify-center relative transition-all border ${
                            isSelected
                              ? 'bg-[#1B5E3F] text-white border-[#1B5E3F] shadow-sm'
                              : isToday
                              ? 'bg-emerald-50/70 text-[#1B5E3F] border-[#1B5E3F]/40 font-bold'
                              : cell.inMonth
                              ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-100'
                              : 'bg-slate-50/40 text-slate-300 border-transparent'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-bold">{cell.date.getDate()}</span>
                          {status && (
                            <span className="mt-1 flex items-center justify-center">
                              {status === 'leave' ? (
                                <Star className={`w-2.5 h-2.5 fill-amber-400 ${isSelected ? 'text-amber-300' : 'text-amber-500'}`} />
                              ) : (
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    status === 'present'
                                      ? isSelected ? 'bg-emerald-300' : 'bg-emerald-600'
                                      : status === 'scheduled'
                                      ? 'bg-blue-500'
                                      : status === 'absent'
                                      ? 'bg-rose-500'
                                      : status === 'holiday'
                                      ? 'bg-purple-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                              )}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* WEEK VIEW */}
              {calendarView === 'week' && (
                <div className="space-y-2">
                  {calendarDays
                    .filter((c) => {
                      const sel = new Date(selectedDateStr)
                      const diff = Math.abs(c.date.getTime() - sel.getTime()) / (1000 * 3600 * 24)
                      return diff <= 3
                    })
                    .map((cell) => {
                      const dayRecord = records.find((r) => r.date === cell.dateStr)
                      return (
                        <button
                          key={cell.dateStr}
                          onClick={() => setSelectedDateStr(cell.dateStr)}
                          className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-colors ${
                            cell.dateStr === selectedDateStr
                              ? 'border-[#1B5E3F] bg-emerald-50/50'
                              : 'border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <span className="text-xs font-bold text-slate-900 block">
                              {cell.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {dayRecord ? `${dayRecord.total_hours} hrs • ${dayRecord.status || 'present'}` : 'No record'}
                            </span>
                          </div>
                          {dayRecord && (
                            <span className="text-xs font-bold text-[#1B5E3F]">
                              {currencySymbol}{Number(dayRecord.estimated_earnings || 0).toFixed(2)}
                            </span>
                          )}
                        </button>
                      )
                    })}
                </div>
              )}

              {/* LIST / AGENDA VIEW */}
              {calendarView === 'list' && (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {monthRecords.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No work records logged for this month yet. Click any date to record.
                    </div>
                  ) : (
                    monthRecords.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => setSelectedDateStr(r.date)}
                        className="w-full p-3 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center justify-between text-left"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">{r.date}</span>
                          <span className="text-[11px] text-slate-500 capitalize">
                            {(r.status || 'present').replace('_', ' ')} • {r.total_hours} hrs
                            {r.notes ? ` • ${r.notes}` : ''}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#1B5E3F]">
                          {currencySymbol}{Number(r.estimated_earnings || 0).toFixed(2)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Legend */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-600" /> Worked</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> Planned</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-400" /> Rest Day</span>
                <span className="inline-flex items-center gap-1.5"><Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" /> Leave</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Absent</span>
              </div>
            </div>

            {/* RIGHT: DAILY WORK RECORD EDITOR (5 COLS) */}
            <form
              onSubmit={handleSaveRecord}
              className="lg:col-span-5 bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                {/* Date Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-[#1B5E3F]" />
                    <span className="text-sm font-extrabold text-slate-900">{selectedDateFormatted}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#1B5E3F] border border-emerald-200">
                    {selectedDateStr === todayStr ? 'Today' : selectedDateStr > todayStr ? 'Future' : 'Past'}
                  </span>
                </div>

                {/* Attendance Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Attendance Status
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {STATUS_OPTIONS.map((opt) => {
                      const Icon = opt.icon
                      const isActive = recordStatus === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRecordStatus(opt.id)}
                          className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-all ${
                            isActive
                              ? 'bg-[#1B5E3F] text-white border-[#1B5E3F] shadow-xs'
                              : 'bg-slate-50/70 hover:bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-bold leading-tight">{opt.shortLabel}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Job / Employer */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Job / Employer
                  </label>
                  <select
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                  >
                    {activeJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.job_title} — {j.employer_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Hours Worked & Overtime */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Hours Worked
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="24"
                        value={hoursWorked}
                        onChange={(e) => setHoursWorked(e.target.value)}
                        disabled={recordStatus !== 'present' && recordStatus !== 'scheduled'}
                        className="w-full px-3 py-2 pr-10 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F] disabled:bg-slate-50"
                      />
                      <span className="absolute right-3 top-2 text-[11px] text-slate-400 font-semibold">hrs</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Overtime (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="12"
                        value={overtimeHours}
                        onChange={(e) => setOvertimeHours(e.target.value)}
                        disabled={recordStatus !== 'present' && recordStatus !== 'scheduled'}
                        className="w-full px-3 py-2 pr-10 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F] disabled:bg-slate-50"
                      />
                      <span className="absolute right-3 top-2 text-[11px] text-slate-400 font-semibold">hrs</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add notes (e.g. special tasks, late shift...)"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                  />
                </div>
              </div>

              {/* Estimated Earnings Footer + Save */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-800 block">
                    Estimated Earnings:{' '}
                    <strong className="text-sm font-extrabold text-[#1B5E3F]">
                      {currencySymbol}{dailyEstimate.total.toFixed(2)}
                    </strong>
                  </span>
                  <span className="text-[10px] text-emerald-700/80 block">
                    ({currencySymbol}{dailyEstimate.regular.toFixed(2)} + {currencySymbol}{dailyEstimate.overtime.toFixed(2)} OT)
                  </span>
                  {needsConversion && dailyEstimate.total > 0 && (
                    <span className="text-[10px] font-bold text-[#1B5E3F] block mt-0.5">
                      ≈ {homeCurrencySymbol}{(dailyEstimate.total * fxRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {homeCurrCode}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingRecord}
                  className="px-4 py-2.5 rounded-xl bg-[#1B5E3F] hover:bg-[#12422C] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 shrink-0"
                >
                  {savingRecord ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>

          {/* BOTTOM 2-COLUMN SECTION: PAYROLL OVERVIEW (LEFT) + JOB & PAY SETUP (RIGHT) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* PAYROLL OVERVIEW */}
            <div className="bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Payroll Overview</h3>
                {totalEstimatedEarnings > 0 && wallets.length > 0 && (
                  <button
                    onClick={() => setIsConfirmPayModalOpen(true)}
                    className="text-xs font-bold text-[#1B5E3F] hover:underline flex items-center gap-1"
                  >
                    <span>Confirm Salary Received →</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block">Pay Period</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                    {paydayInfo.periodStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
                    {paydayInfo.periodEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block">Payout Date</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                    {paydayInfo.nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block">Estimated Gross Pay</span>
                  <span className="text-lg font-extrabold text-[#1B5E3F] block">
                    {currencySymbol}
                    {totalEstimatedEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  {needsConversion && (
                    <span className="text-[10px] font-bold text-slate-500 block">
                      ≈ {homeCurrencySymbol}
                      {(totalEstimatedEarnings * fxRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {homeCurrCode}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Regular Hours: <strong>{totalRegularHours.toFixed(1)} hrs</strong></span>
                <span>Overtime: <strong>{totalOvertimeHours.toFixed(1)} hrs</strong></span>
              </div>
            </div>

            {/* JOB & PAY SETUP */}
            {activeJob && (
              <div className="bg-theme-card rounded-3xl border border-theme p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#1B5E3F]" />
                    <h3 className="text-sm font-extrabold text-slate-900">Job &amp; Pay Setup</h3>
                  </div>
                  <button
                    onClick={() => openEditJobModal(activeJob)}
                    className="text-xs font-bold text-[#1B5E3F] hover:underline"
                  >
                    Manage Jobs →
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block">Current Job</span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {activeJob.job_title} — {activeJob.employer_name}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#1B5E3F] border border-emerald-200">
                    Active
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Pay Type &amp; Rate</span>
                    <span className="font-bold text-slate-800 capitalize">
                      {activeJob.pay_type} • {currencySymbol}{Number(activeJob.rate).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Payroll Schedule</span>
                    <span className="font-bold text-slate-800 capitalize">
                      {(activeJob.payroll_frequency || 'semi_monthly').replace('_', '-')} ({activeJob.payout_days || '10,25'})
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* MODAL: ADD / EDIT JOB */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingJobId ? 'Edit Job & Pay Setup' : 'Add New Job / Employer'}
              </h3>
              <button onClick={() => setIsJobModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Job Title</label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Kitchen Staff, Cashier, VA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Employer / Company Name</label>
                <input
                  type="text"
                  required
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  placeholder="e.g. Coastal Resort"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pay Type</label>
                  <select
                    value={payType}
                    onChange={(e) => setPayType(e.target.value as 'hourly' | 'daily' | 'monthly')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Currency</label>
                  <select
                    value={jobCurrency}
                    onChange={(e) => setJobCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Rate ({getCurrencySymbol(jobCurrency).trim()})</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    placeholder="85.00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payroll Frequency</label>
                  <select
                    value={payrollFreq}
                    onChange={(e) => setPayrollFreq(e.target.value as PayrollFrequency)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Biweekly</option>
                    <option value="semi_monthly">Semi-Monthly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payout Days</label>
                  <input
                    type="text"
                    value={payoutDays}
                    onChange={(e) => setPayoutDays(e.target.value)}
                    placeholder="10,25 or 15,30"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overtimeEnabled}
                  onChange={(e) => setOvertimeEnabled(e.target.checked)}
                  className="rounded text-[#1B5E3F]"
                />
                <span className="font-semibold text-slate-700">Enable Overtime Calculation (1.25x)</span>
              </label>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                {editingJobId ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleArchiveJob(editingJobId)}
                      disabled={savingJob}
                      className="px-2.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold flex items-center gap-1 transition-colors"
                      title="Mark as Resigned / Archive (keeps past records)"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Resign / Archive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(editingJobId)}
                      disabled={savingJob}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold flex items-center gap-1 transition-colors"
                      title="Permanently Delete Job"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsJobModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingJob}
                    className="px-4 py-2 rounded-xl bg-[#1B5E3F] text-white font-bold"
                  >
                    {savingJob ? 'Saving...' : 'Save Job'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM SALARY RECEIVED */}
      {isConfirmPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmSalaryReceived}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WalletIcon className="w-4 h-4 text-[#1B5E3F]" />
                <h3 className="text-base font-extrabold text-slate-900">Confirm Salary Received</h3>
              </div>
              <button type="button" onClick={() => setIsConfirmPayModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-slate-500">
              Record <strong>{currencySymbol}{totalEstimatedEarnings.toFixed(2)}</strong> as an actual Income transaction in your wallet.
            </p>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Deposit to Wallet</label>
              <select
                value={targetWalletId}
                onChange={(e) => setTargetWalletId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({currencySymbol}{Number(w.balance).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmPayModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={confirmingPay}
                className="px-4 py-2 rounded-xl bg-[#1B5E3F] text-white font-bold"
              >
                {confirmingPay ? 'Recording...' : 'Confirm & Add to Wallet'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
