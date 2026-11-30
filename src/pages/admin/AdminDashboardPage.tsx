import React, { useState, useEffect } from 'react'
import {
  Search,
  RefreshCw,
  AlertCircle,
  EyeOff,
  History,
  PlusCircle,
  CheckCircle2,
  Crown,
  Ban,
  Clock,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { UserProfile, AuditLog } from '@/types'

export const AdminDashboardPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Extend Trial Modal State
  const [extendingUser, setExtendingUser] = useState<UserProfile | null>(null)
  const [extendDays, setExtendDays] = useState('7')
  const [extendReason, setExtendReason] = useState('')

  // Revoke Modal State
  const [revokingUser, setRevokingUser] = useState<UserProfile | null>(null)
  const [revokeReason, setRevokeReason] = useState('')

  const [submitting, setSubmitting] = useState(false)

  const fetchAdminData = async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      // 1. Fetch Users List
      const { data: usersData, error: usersErr } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (usersErr) throw usersErr
      if (usersData) setUsers(usersData as UserProfile[])

      // 2. Fetch Audit Logs
      const { data: logsData, error: logsErr } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)

      if (!logsErr && logsData) {
        setAuditLogs(logsData as AuditLog[])
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch admin data'
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAdminData()
  }, [])

  const handleUpdateRole = async (targetUserId: string, newRole: 'user' | 'admin') => {
    if (!confirm(`Are you sure you want to change this user's role to ${newRole.toUpperCase()}?`)) return
    setActionMessage(null)
    setErrorMessage(null)

    try {
      // 1. Try direct update first
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({
          role: newRole,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)

      if (updateErr) {
        // 2. Fallback to RPC if direct update triggered trigger block
        const { error: rpcErr } = await supabase.rpc('admin_set_user_role', {
          target_user_id: targetUserId,
          new_role: newRole,
        })
        if (rpcErr) throw updateErr || rpcErr
      }

      setActionMessage(`User role successfully changed to ${newRole.toUpperCase()}.`)
      await fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Role update failed'
      setErrorMessage(msg)
    }
  }

  // Grant Permanent Access (Lifetime Unlocked)
  const handleGrantPermanent = async (targetUserId: string, targetEmail: string) => {
    if (
      !confirm(
        `Are you sure you want to grant PERMANENT FULL ACCESS to ${targetEmail}? They will have lifetime access without trial expiration.`
      )
    )
      return
    setActionMessage(null)
    setErrorMessage(null)

    try {
      await supabase
        .from('profiles')
        .update({
          account_status: 'active',
          trial_expires_at: null,
          trial_ends_at: null,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)

      setActionMessage(`🎉 Granted PERMANENT FULL ACCESS to ${targetEmail}!`)
      fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to grant permanent access'
      setErrorMessage(msg)
    }
  }

  // Deactivate / Expire Access (Lock with Contact Screen)
  const handleDeactivateTrial = async (targetUserId: string, targetEmail: string) => {
    if (
      !confirm(
        `Are you sure you want to DEACTIVATE / EXPIRE access for ${targetEmail}? They will immediately be locked out with the contact screen.`
      )
    )
      return
    setActionMessage(null)
    setErrorMessage(null)

    try {
      await supabase
        .from('profiles')
        .update({
          account_status: 'expired',
          trial_expires_at: new Date(Date.now() - 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)

      setActionMessage(`🔒 Deactivated access for ${targetEmail}. User is now locked with contact paywall.`)
      fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to deactivate access'
      setErrorMessage(msg)
    }
  }

  // Reset to fresh 14-day trial
  const handleReset14Days = async (targetUserId: string, targetEmail: string) => {
    if (!confirm(`Reset ${targetEmail} to a fresh 14-day free trial?`)) return
    setActionMessage(null)
    setErrorMessage(null)

    try {
      const expiry = new Date(Date.now() + 14 * 24 * 3600 * 1000)
      await supabase
        .from('profiles')
        .update({
          account_status: 'trial_active',
          trial_started_at: new Date().toISOString(),
          trial_expires_at: expiry.toISOString(),
          trial_ends_at: expiry.toISOString(),
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)

      setActionMessage(`⏱️ Reset 14-day free trial for ${targetEmail}.`)
      fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset trial'
      setErrorMessage(msg)
    }
  }

  // Extend Trial Submit
  const handleConfirmExtend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!extendingUser) return
    setActionMessage(null)
    setErrorMessage(null)

    const days = parseInt(extendDays, 10)
    if (!days || days <= 0) return

    setSubmitting(true)
    try {
      const { error } = await supabase.rpc('admin_extend_trial', {
        target_user_id: extendingUser.id,
        days_to_add: days,
        reason: extendReason.trim() || 'Admin manual extension',
      })

      if (error) {
        // Fallback calculation
        const currentExp = extendingUser.trial_expires_at
          ? new Date(extendingUser.trial_expires_at)
          : new Date()
        const newExp = new Date(currentExp.getTime() + days * 24 * 3600 * 1000)

        await supabase
          .from('profiles')
          .update({
            trial_expires_at: newExp.toISOString(),
            trial_ends_at: newExp.toISOString(),
            account_status: 'trial_active',
          })
          .eq('id', extendingUser.id)
      }

      setActionMessage(`Trial extended by ${days} days for ${extendingUser.email}.`)
      setExtendingUser(null)
      setExtendReason('')
      fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Extension failed'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Revoke Trial Submit
  const handleConfirmRevoke = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!revokingUser) return
    setActionMessage(null)
    setErrorMessage(null)

    setSubmitting(true)
    try {
      const { error } = await supabase.rpc('admin_revoke_trial', {
        target_user_id: revokingUser.id,
        reason: revokeReason.trim() || 'Admin manual revocation',
      })

      if (error) {
        await supabase
          .from('profiles')
          .update({
            account_status: 'expired',
            trial_expires_at: new Date().toISOString(),
          })
          .eq('id', revokingUser.id)
      }

      setActionMessage(`Trial revoked for ${revokingUser.email}.`)
      setRevokingUser(null)
      setRevokeReason('')
      fetchAdminData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Revocation failed'
      setErrorMessage(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (u.full_name && u.full_name.toLowerCase().includes(searchQuery.toLowerCase()))

    let matchesStatus = true
    if (statusFilter === 'expiring_soon') {
      if (u.account_status !== 'trial_active' || !u.trial_expires_at) return false
      const diffDays =
        (new Date(u.trial_expires_at).getTime() - Date.now()) / (1000 * 3600 * 24)
      return diffDays > 0 && diffDays <= 3
    } else if (statusFilter !== 'all') {
      matchesStatus = u.account_status === statusFilter
    }

    return matchesSearch && matchesStatus
  })

  // Format remaining time
  const formatRemainingTrial = (u: UserProfile) => {
    if (u.account_status === 'active') {
      return (
        <span className="text-emerald-700 font-bold inline-flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          <Crown className="w-3 h-3 text-amber-500 fill-amber-400" />
          <span>Lifetime Permanent</span>
        </span>
      )
    }
    if (u.account_status === 'expired') {
      return (
        <span className="text-rose-600 font-bold inline-flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
          <Ban className="w-3 h-3" />
          <span>Locked / Expired</span>
        </span>
      )
    }
    if (u.account_status === 'suspended') {
      return <span className="text-rose-700 font-bold">Suspended</span>
    }
    if (u.account_status !== 'trial_active') {
      return <span className="text-slate-400 capitalize">{u.account_status.replace('_', ' ')}</span>
    }
    if (!u.trial_expires_at && !u.trial_ends_at) {
      return <span className="text-slate-400">No timestamp</span>
    }
    const expiry = new Date(u.trial_expires_at || u.trial_ends_at!).getTime()
    const diff = expiry - Date.now()
    if (diff <= 0) {
      return <span className="text-rose-600 font-bold">Expired (Time Up)</span>
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
    const isUrgent = days < 3

    return (
      <span className={`font-mono font-bold ${isUrgent ? 'text-amber-600' : 'text-emerald-700'}`}>
        {days}d {hours}h left
      </span>
    )
  }

  // Real KPI stats
  const totalUsers = users.length
  const activeSubscribers = users.filter((u) => u.account_status === 'active').length
  const activeTrials = users.filter((u) => u.account_status === 'trial_active').length
  const expiringSoonCount = users.filter((u) => {
    if (u.account_status !== 'trial_active' || !u.trial_expires_at) return false
    const diffDays =
      (new Date(u.trial_expires_at).getTime() - Date.now()) / (1000 * 3600 * 24)
    return diffDays > 0 && diffDays <= 3
  }).length
  const expiredUsers = users.filter((u) => u.account_status === 'expired').length
  const suspendedUsers = users.filter((u) => u.account_status === 'suspended').length

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-800/60">
              Admin Control Panel
            </span>
            <span className="text-xs text-slate-400">Server-Authoritative Trial Engine</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-2">
            Administrator Management Console
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            User administration, real-time trial controls, and tamper-proof security audit logging.
          </p>
        </div>

        <button
          onClick={fetchAdminData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/10 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Privacy Notice Banner */}
      <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 flex items-start gap-3">
        <EyeOff className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-900 space-y-0.5">
          <span className="font-bold">Least-Privilege Financial Privacy Policy:</span>
          <p className="text-[11px] text-emerald-800 leading-relaxed">
            In accordance with AUREN Security Guidelines, personal financial transactions, wallet balances, and private documents cannot be inspected by administrators without explicit compliance authorization.
          </p>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{actionMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Real Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Total Users</span>
          <div className="text-2xl font-black text-slate-900">{totalUsers}</div>
          <span className="text-[10px] text-slate-400 block">Profiles in DB</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Subscribers</span>
          <div className="text-2xl font-black text-emerald-700">{activeSubscribers}</div>
          <span className="text-[10px] text-slate-400 block">Active paid</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Active Trials</span>
          <div className="text-2xl font-black text-blue-600">{activeTrials}</div>
          <span className="text-[10px] text-slate-400 block">14-day trials</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Expiring Soon</span>
          <div className="text-2xl font-black text-amber-600">{expiringSoonCount}</div>
          <span className="text-[10px] text-slate-400 block">&lt; 3 days left</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Expired</span>
          <div className="text-2xl font-black text-slate-600">{expiredUsers}</div>
          <span className="text-[10px] text-slate-400 block">Needs renewal</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] text-slate-400 font-medium">Suspended</span>
          <div className="text-2xl font-black text-rose-600">{suspendedUsers}</div>
          <span className="text-[10px] text-slate-400 block">Restricted</span>
        </div>
      </div>

      {/* User Management & Trial Controls Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">User Account & Trial Administration</h2>
            <p className="text-xs text-slate-400">Search users, extend/revoke trials, and enforce access</p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search email, username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 w-44 sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="all">All Statuses</option>
              <option value="trial_active">Active Trials</option>
              <option value="expiring_soon">Expiring Soon (&lt;3d)</option>
              <option value="active">Active Subscribers</option>
              <option value="expired">Expired</option>
              <option value="suspended">Suspended</option>
              <option value="onboarding_required">Onboarding</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Remaining Trial</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4 text-right">Trial & Status Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{u.full_name || 'No name'}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                      {u.username && (
                        <div className="text-[10px] text-emerald-700 font-mono">
                          @{u.username}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          handleUpdateRole(u.id, e.target.value as 'user' | 'admin')
                        }
                        className={`px-2 py-0.5 rounded-lg font-bold text-[10px] uppercase border cursor-pointer focus:outline-none transition-colors ${
                          u.role === 'admin'
                            ? 'bg-purple-100 text-purple-800 border-purple-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                        title="Click to toggle user or admin"
                      >
                        <option value="user">USER</option>
                        <option value="admin">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold text-[10px] capitalize ${
                          u.account_status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : u.account_status === 'trial_active'
                            ? 'bg-blue-100 text-blue-800'
                            : u.account_status === 'suspended'
                            ? 'bg-rose-100 text-rose-800'
                            : u.account_status === 'expired'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {u.account_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">{formatRemainingTrial(u)}</td>
                    <td className="py-3 px-4 text-slate-500">
                      {u.trial_expires_at || u.trial_ends_at
                        ? new Date(u.trial_expires_at || u.trial_ends_at!).toLocaleDateString()
                        : 'None'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 1. Permanent Access Action */}
                        {u.account_status !== 'active' ? (
                          <button
                            onClick={() => handleGrantPermanent(u.id, u.email)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs transition-colors"
                            title="Grant Permanent Full Access"
                          >
                            <Crown className="w-3 h-3 text-amber-300 fill-amber-300" />
                            <span>Make Permanent</span>
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1 border border-emerald-200">
                            <Crown className="w-3 h-3 text-emerald-700 fill-emerald-600" />
                            <span>Permanent</span>
                          </span>
                        )}

                        {/* 2. Extend Trial Action */}
                        <button
                          onClick={() => {
                            setExtendingUser(u)
                            setExtendDays('7')
                            setExtendReason('')
                          }}
                          className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                          title="Extend trial duration"
                        >
                          <PlusCircle className="w-3 h-3" />
                          <span>+Days</span>
                        </button>

                        {/* 3. Reset 14 Days Action */}
                        <button
                          onClick={() => handleReset14Days(u.id, u.email)}
                          className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                          title="Reset to fresh 14-day free trial"
                        >
                          <Clock className="w-3 h-3" />
                          <span>Reset 14d</span>
                        </button>

                        {/* 4. Deactivate / Expire Action */}
                        {u.account_status !== 'expired' && (
                          <button
                            onClick={() => handleDeactivateTrial(u.id, u.email)}
                            className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold flex items-center gap-1 transition-colors"
                            title="Deactivate / Expire Trial (Locks User with Paywall)"
                          >
                            <Ban className="w-3 h-3" />
                            <span>Deactivate</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Audit Logs (Phase 8) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Recent Administrative Audit Trail</h2>
          </div>
          <span className="text-[11px] text-slate-400">Tamper-Proof Audit Records</span>
        </div>

        <div className="divide-y divide-slate-100">
          {auditLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No audit log entries recorded yet.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50/50"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                    {log.action}
                  </span>
                  <span className="text-slate-500 text-[11px]">
                    Target ID: {log.target_id || 'System'}
                  </span>
                </div>
                <span className="text-slate-400 text-[11px]">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ================= MODAL: EXTEND TRIAL ================= */}
      {extendingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Extend Trial Duration</h3>
              <button
                onClick={() => setExtendingUser(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Extend access for <strong>{extendingUser.email}</strong>.
            </p>

            <form onSubmit={handleConfirmExtend} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Days to Add
                </label>
                <select
                  value={extendDays}
                  onChange={(e) => setExtendDays(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-semibold"
                >
                  <option value="7">+7 Days Extension</option>
                  <option value="14">+14 Days Extension</option>
                  <option value="30">+30 Days Extension</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Extension (Audit Log)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Requested by customer, promo extension"
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setExtendingUser(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Extending...' : 'Confirm Extension'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: REVOKE TRIAL ================= */}
      {revokingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Revoke Free Trial</h3>
              <button
                onClick={() => setRevokingUser(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-rose-600">
              Revoking will immediately transition <strong>{revokingUser.email}</strong> to Expired status.
            </p>

            <form onSubmit={handleConfirmRevoke} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Revoking (Audit Log)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Policy violation, manual cancellation"
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRevokingUser(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Revoking...' : 'Confirm Revoke'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
