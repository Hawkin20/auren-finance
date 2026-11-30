import React, { useState, useEffect } from 'react'
import {
  Briefcase,
  Play,
  Square,
  Coffee,
  Plus,
  Calendar,
  AlertCircle,
  Trash2,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Job, AttendanceRecord } from '@/types'

export const WorkPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])

  // Live Shift Timer State
  const [activeShift, setActiveShift] = useState<{
    clockInTime: Date
    jobId?: string
    onBreak: boolean
    breakStartTime?: Date
    totalBreakMinutes: number
  } | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  // Modal States
  const [isJobModalOpen, setIsJobModalOpen] = useState(false)
  const [employerName, setEmployerName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [payType, setPayType] = useState<'hourly' | 'daily' | 'monthly'>('hourly')
  const [rate, setRate] = useState('')
  const [selectedJobId, setSelectedJobId] = useState<string>('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchData = async () => {
    if (!isConfigured || !user) return
    try {
      // 1. Fetch Jobs
      const { data: jData } = await supabase
        .from('jobs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (jData) {
        setJobs(jData as Job[])
        if (jData.length > 0 && !selectedJobId) {
          setSelectedJobId(jData[0].id)
        }
      }

      // 2. Fetch Attendance Records
      const { data: aData } = await supabase
        .from('attendance_records')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })

      if (aData) setRecords(aData as AttendanceRecord[])
    } catch (err) {
      console.warn('Error fetching work data:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user, isConfigured])

  // Timer interval for active shift
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (activeShift && !activeShift.onBreak) {
      interval = setInterval(() => {
        const now = new Date()
        const diffMs = now.getTime() - activeShift.clockInTime.getTime()
        const breakMs = activeShift.totalBreakMinutes * 60 * 1000
        setElapsedSeconds(Math.max(0, Math.floor((diffMs - breakMs) / 1000)))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [activeShift])

  // Format seconds to HH:MM:SS
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600)
    const mins = Math.floor((totalSeconds % 3600) / 60)
    const secs = totalSeconds % 60
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Clock In Action
  const handleClockIn = () => {
    if (!selectedJobId && jobs.length > 0) {
      setSelectedJobId(jobs[0].id)
    }
    setActiveShift({
      clockInTime: new Date(),
      jobId: selectedJobId || (jobs[0]?.id ?? undefined),
      onBreak: false,
      totalBreakMinutes: 0,
    })
    setElapsedSeconds(0)
  }

  // Toggle Break Action
  const handleToggleBreak = () => {
    if (!activeShift) return
    if (!activeShift.onBreak) {
      // Start break
      setActiveShift({
        ...activeShift,
        onBreak: true,
        breakStartTime: new Date(),
      })
    } else {
      // End break
      const breakEnded = new Date()
      const breakStart = activeShift.breakStartTime || new Date()
      const addedBreakMinutes = Math.round(
        (breakEnded.getTime() - breakStart.getTime()) / 60000
      )
      setActiveShift({
        ...activeShift,
        onBreak: false,
        breakStartTime: undefined,
        totalBreakMinutes: activeShift.totalBreakMinutes + addedBreakMinutes,
      })
    }
  }

  // Clock Out & Save Record
  const handleClockOut = async () => {
    if (!activeShift || !user || !isConfigured) return

    const clockOutTime = new Date()
    const diffMs = clockOutTime.getTime() - activeShift.clockInTime.getTime()
    const totalBreakMs = activeShift.totalBreakMinutes * 60 * 1000
    const workingHours = Math.max(0, (diffMs - totalBreakMs) / 3600000)

    // Calculate Expected Pay
    const currentJob = jobs.find((j) => j.id === activeShift.jobId)
    let earnings = 0
    if (currentJob) {
      if (currentJob.pay_type === 'hourly') {
        earnings = workingHours * Number(currentJob.rate)
      } else if (currentJob.pay_type === 'daily') {
        earnings = Number(currentJob.rate)
      } else if (currentJob.pay_type === 'monthly') {
        earnings = (Number(currentJob.rate) / 22 / 8) * workingHours
      }
    }

    setSubmitting(true)
    try {
      const { error } = await supabase.from('attendance_records').insert({
        user_id: user.id,
        job_id: activeShift.jobId || null,
        date: activeShift.clockInTime.toISOString().split('T')[0],
        clock_in: activeShift.clockInTime.toISOString(),
        clock_out: clockOutTime.toISOString(),
        break_minutes: activeShift.totalBreakMinutes,
        total_hours: parseFloat(workingHours.toFixed(2)),
        estimated_earnings: parseFloat(earnings.toFixed(2)),
        notes: `Shift tracked via AUREN Timer.`,
      })

      if (error) throw error

      setActiveShift(null)
      setElapsedSeconds(0)
      fetchData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record shift.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Create Job
  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const numRate = parseFloat(rate)
    if (!numRate || numRate < 0) {
      setErrorMessage('Please enter a valid pay rate.')
      return
    }

    if (!user || !isConfigured) return

    setSubmitting(true)
    try {
      const { data, error } = await supabase
        .from('jobs')
        .insert({
          user_id: user.id,
          employer_name: employerName.trim(),
          job_title: jobTitle.trim(),
          pay_type: payType,
          rate: numRate,
          currency: profile?.preferred_currency || 'PHP',
        })
        .select()
        .single()

      if (error) throw error

      setEmployerName('')
      setJobTitle('')
      setRate('')
      setIsJobModalOpen(false)
      fetchData()

      if (data) {
        setSelectedJobId(data.id)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save job.'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Job
  const handleDeleteJob = async (id: string) => {
    if (!confirm('Are you sure you want to remove this job?')) return
    try {
      await supabase.from('jobs').delete().eq('id', id)
      fetchData()
    } catch (err) {
      console.warn('Delete job error:', err)
    }
  }

  // Delete Attendance Record
  const handleDeleteRecord = async (id: string) => {
    if (!confirm('Delete this attendance entry?')) return
    try {
      await supabase.from('attendance_records').delete().eq('id', id)
      fetchData()
    } catch (err) {
      console.warn('Delete record error:', err)
    }
  }

  // Statistics
  const totalRecordedHours = records.reduce((sum, r) => sum + Number(r.total_hours || 0), 0)
  const totalEstimatedEarnings = records.reduce(
    (sum, r) => sum + Number(r.estimated_earnings || 0),
    0
  )

  const currencySymbol = profile?.preferred_currency === 'USD' ? '$' : '₱'

  // Determine current status label
  const statusLabel = !activeShift
    ? 'Not Started'
    : activeShift.onBreak
    ? 'On Break'
    : 'Working'

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-theme-card p-6 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-primary-accent tracking-wider uppercase">
              Time & Earnings
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            My Work Hours
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Clock in, track breaks, calculate working hours, and compute expected pay.
          </p>
        </div>

        <button
          onClick={() => setIsJobModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-accent text-white text-xs font-semibold shadow-primary-accent transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Employer / Job</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Active Jobs / Employers</span>
          <div className="text-2xl font-black text-slate-900">{jobs.length}</div>
          <span className="text-[11px] text-slate-400 block">Different work sources</span>
        </div>

        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Tracked Hours</span>
          <div className="text-2xl font-black text-blue-600">
            {totalRecordedHours.toFixed(1)} hrs
          </div>
          <span className="text-[11px] text-slate-400 block">From {records.length} recorded shifts</span>
        </div>

        <div className="p-5 rounded-2xl bg-theme-card border border-theme shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Expected Pay</span>
          <div className="text-2xl font-black text-emerald-700">
            {currencySymbol}
            {totalEstimatedEarnings.toLocaleString('en-US', {
              minimumFractionDigits: 2,
            })}
          </div>
          <span className="text-[11px] text-slate-400 block">Computed salary forecast</span>
        </div>
      </div>

      {/* Shift Live Clock & Controls Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 text-white shadow-md relative overflow-hidden border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            {/* Status Indicator */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold border border-white/10">
              <span
                className={`w-2 h-2 rounded-full ${
                  activeShift
                    ? activeShift.onBreak
                      ? 'bg-amber-400'
                      : 'bg-emerald-400 animate-ping'
                    : 'bg-slate-500'
                }`}
              />
              <span className="tracking-wider uppercase font-bold text-[11px]">
                Status: {statusLabel}
              </span>
            </div>

            {/* Big Clock Display */}
            <div className="text-4xl sm:text-6xl font-mono font-black tracking-tight text-white">
              {formatTime(elapsedSeconds)}
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-4">
              <span>
                Started:{' '}
                {activeShift
                  ? activeShift.clockInTime.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '--:--'}
              </span>
              <span>Break Time: {activeShift ? `${activeShift.totalBreakMinutes} mins` : '0 mins'}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            {jobs.length > 0 && !activeShift && (
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-white/10 text-white border border-white/20 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id} className="text-slate-900">
                    {j.employer_name} - {j.job_title} ({currencySymbol}{Number(j.rate).toFixed(2)}/{j.pay_type})
                  </option>
                ))}
              </select>
            )}

            {!activeShift ? (
              <button
                onClick={handleClockIn}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-primary-accent hover:opacity-90 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-primary-accent transition-all"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Clock In (Start Shift)</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={handleToggleBreak}
                  className={`flex-1 sm:flex-initial px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeShift.onBreak
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                  <span>{activeShift.onBreak ? 'Resume Working' : 'Take Break'}</span>
                </button>

                <button
                  onClick={handleClockOut}
                  disabled={submitting}
                  className="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>{submitting ? 'Saving...' : 'Clock Out & Complete'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Jobs list & Attendance History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Jobs / Employers */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">Your Employers / Jobs</h2>
            <button
              onClick={() => setIsJobModalOpen(true)}
              className="text-xs text-primary-accent font-semibold hover:underline"
            >
              Add Job
            </button>
          </div>

          <div className="space-y-3">
            {jobs.length === 0 ? (
              <div className="p-6 rounded-2xl bg-theme-card border border-dashed border-slate-200 text-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-slate-800">No Jobs Configured</div>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Add your employer or job to start tracking your hours and computing your expected pay.
                </p>
                <button
                  onClick={() => setIsJobModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-primary-accent font-bold hover:underline pt-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Job</span>
                </button>
              </div>
            ) : (
              jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-xl bg-theme-card border border-theme flex items-center justify-between hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-accent-light text-primary-accent flex items-center justify-center">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{job.employer_name}</div>
                      <div className="text-[11px] text-slate-500">{job.job_title}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-extrabold text-slate-900">
                        {currencySymbol}
                        {Number(job.rate).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 capitalize">per {job.pay_type}</div>
                    </div>

                    <button
                      onClick={() => handleDeleteJob(job.id)}
                      className="p-1 rounded text-slate-300 hover:text-rose-600 transition-colors"
                      title="Remove job"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Attendance History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">Shift History & Timesheets</h2>
            <span className="text-xs text-slate-400">{records.length} shifts recorded</span>
          </div>

          <div className="bg-theme-card rounded-2xl border border-theme divide-y divide-slate-100 overflow-hidden shadow-xs">
            {records.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-xs font-semibold text-slate-700">No Shift Records Yet</div>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                  When you clock out of a work session, your working hours and salary estimate will appear here.
                </p>
              </div>
            ) : (
              records.map((rec) => {
                const job = jobs.find((j) => j.id === rec.job_id)
                return (
                  <div
                    key={rec.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {job ? `${job.employer_name} - ${job.job_title}` : 'General Work Shift'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {rec.date} • {rec.break_minutes}m break
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-800">
                          {rec.total_hours} hrs
                        </div>
                        <div className="text-[11px] font-extrabold text-emerald-700">
                          +{currencySymbol}
                          {Number(rec.estimated_earnings).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteRecord(rec.id)}
                        className="p-1 rounded text-slate-300 hover:text-rose-600 transition-colors"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Add Job Modal */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Employer / Job</h3>
                <p className="text-xs text-slate-500">Configure hourly, daily, or monthly pay rates.</p>
              </div>
              <button
                onClick={() => setIsJobModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employer / Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Inc, Tindahan, Client"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Title / Role
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Virtual Assistant, Cashier, Developer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pay Frequency
                  </label>
                  <select
                    value={payType}
                    onChange={(e) => setPayType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="hourly">Hourly Rate</option>
                    <option value="daily">Daily Rate</option>
                    <option value="monthly">Monthly Salary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rate ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJobModalOpen(false)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-primary-accent text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
