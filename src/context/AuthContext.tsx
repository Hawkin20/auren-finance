import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { UserProfile, AccountStatus } from '@/types'

interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  session: Session | null
  loading: boolean
  isConfigured: boolean
  isAdmin: boolean
  accountStatus: AccountStatus
  isOnboarded: boolean
  isLogoutModalOpen: boolean
  openLogoutModal: () => void
  closeLogoutModal: () => void
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  claimTrial: (preferredCurrency: string, username: string) => Promise<{ success: boolean; error?: string }>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  session: null,
  loading: true,
  isConfigured: false,
  isAdmin: false,
  accountStatus: 'onboarding_required',
  isOnboarded: false,
  isLogoutModalOpen: false,
  openLogoutModal: () => {},
  closeLogoutModal: () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
  claimTrial: async () => ({ success: false }),
})

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false)

  const openLogoutModal = () => setIsLogoutModalOpen(true)
  const closeLogoutModal = () => setIsLogoutModalOpen(false)

  const fetchProfile = async (userId: string) => {
    if (!isSupabaseConfigured) return
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (!error && data) {
        // Auto-heal superadmin role for developer account
        if (user?.email === 'vincentecaldre25@gmail.com') {
          if (data.role !== 'admin' || data.account_status !== 'active') {
            data.role = 'admin'
            data.account_status = 'active'
            data.onboarding_completed = true
            supabase
              .from('profiles')
              .update({
                role: 'admin',
                account_status: 'active',
                onboarding_completed: true,
                updated_at: new Date().toISOString(),
              })
              .eq('id', userId)
              .then(() => {})
          }
        }

        // Auto-sync Google or Facebook OAuth profile photo if present
        const oauthAvatar =
          user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null
        if (!data.avatar_url && oauthAvatar) {
          supabase
            .from('profiles')
            .update({ avatar_url: oauthAvatar })
            .eq('id', userId)
            .then(() => {})
          data.avatar_url = oauthAvatar
        }
        setProfile(data as UserProfile)
      } else if (!data) {
        // Automatically insert profile row if trigger didn't fire
        const isMaster = user?.email === 'vincentecaldre25@gmail.com'
        const oauthAvatar =
          user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null
        const { data: inserted, error: insertErr } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            email: user?.email || '',
            full_name: user?.user_metadata?.full_name || '',
            username: user?.email?.split('@')[0] || 'user',
            avatar_url: oauthAvatar,
            account_status: isMaster ? 'active' : 'onboarding_required',
            role: isMaster ? 'admin' : 'user',
            onboarding_completed: isMaster ? true : false,
          })
          .select()
          .single()

        if (!insertErr && inserted) {
          setProfile(inserted as UserProfile)
        }
      }
    } catch (err) {
      console.warn('Failed to fetch profile:', err)
    }
  }

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id)
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    // 1. Initial Session Check (prevents auth-state flicker)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    // 2. Auth State Change Listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    setIsLogoutModalOpen(false)
    if (isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  // Claim 14-day free trial on onboarding (Server-authoritative)
  const claimTrial = async (preferredCurrency: string, username: string) => {
    if (!user || !isSupabaseConfigured) {
      return { success: false, error: 'Database not connected or user unauthenticated.' }
    }

    try {
      const now = new Date()
      const expiry = new Date(now.getTime() + 14 * 24 * 3600 * 1000)

      const profilePayload = {
        id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || '',
        username: username.toLowerCase().trim(),
        preferred_currency: preferredCurrency,
        account_status: 'trial_active',
        trial_started_at: now.toISOString(),
        trial_expires_at: expiry.toISOString(),
        trial_ends_at: expiry.toISOString(),
        onboarding_completed: true,
        updated_at: now.toISOString(),
      }

      // Upsert profile row ensuring it exists and is marked trial_active
      const { data: upsertedData, error: upsertErr } = await supabase
        .from('profiles')
        .upsert(profilePayload, { onConflict: 'id' })
        .select()
        .single()

      if (upsertErr) {
        // Try RPC if upsert fails
        const { error: rpcErr } = await supabase.rpc('claim_user_trial', {
          p_currency: preferredCurrency,
          p_username: username,
        })
        if (rpcErr) throw rpcErr

        // Fetch fresh profile after RPC
        const { data: fresh } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (fresh) {
          setProfile(fresh as UserProfile)
        }
      } else if (upsertedData) {
        // Immediately set local profile state so ProtectedRoute recognizes onboarded state without race condition
        setProfile(upsertedData as UserProfile)
      }

      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to activate trial.'
      console.error('claimTrial error:', err)
      return { success: false, error: message }
    }
  }

  const isAdmin = Boolean(
    profile?.role === 'admin' ||
    user?.email === 'vincentecaldre25@gmail.com'
  )
  const accountStatus: AccountStatus = profile?.account_status || 'onboarding_required'
  const isOnboarded = Boolean(
    (profile?.onboarding_completed || accountStatus === 'trial_active' || accountStatus === 'active') &&
    accountStatus !== 'onboarding_required'
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        isConfigured: isSupabaseConfigured,
        isAdmin,
        accountStatus,
        isOnboarded,
        isLogoutModalOpen,
        openLogoutModal,
        closeLogoutModal,
        signOut,
        refreshProfile,
        claimTrial,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
