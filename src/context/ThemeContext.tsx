import React, { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '@/lib/supabase'
import type { ThemeMode, AccentColor } from '@/types'

interface ThemeContextType {
  themeMode: ThemeMode
  accentColor: AccentColor
  setThemeMode: (mode: ThemeMode) => Promise<void>
  setAccentColor: (accent: AccentColor) => Promise<void>
  isDark: boolean
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'system',
  accentColor: 'emerald',
  setThemeMode: async () => {},
  setAccentColor: async () => {},
  isDark: false,
})

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, refreshProfile } = useAuth()

  const [themeMode, setLocalThemeMode] = useState<ThemeMode>(() => {
    return (localStorage.getItem('auren_theme_mode') as ThemeMode) || 'system'
  })

  const [accentColor, setLocalAccentColor] = useState<AccentColor>(() => {
    return (localStorage.getItem('auren_accent_color') as AccentColor) || 'emerald'
  })

  // Sync state when profile loads from database
  useEffect(() => {
    if (profile?.theme_mode && profile.theme_mode !== themeMode) {
      setLocalThemeMode(profile.theme_mode)
      localStorage.setItem('auren_theme_mode', profile.theme_mode)
    }
    if (profile?.accent_color && profile.accent_color !== accentColor) {
      setLocalAccentColor(profile.accent_color)
      localStorage.setItem('auren_accent_color', profile.accent_color)
    }
  }, [profile?.theme_mode, profile?.accent_color])

  // Determine active dark state
  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)

  // Apply to DOM
  useEffect(() => {
    const root = document.documentElement
    const body = document.body

    // Theme mode
    if (isDark) {
      root.setAttribute('data-theme', 'dark')
      body.setAttribute('data-theme', 'dark')
      root.classList.add('dark')
    } else {
      root.setAttribute('data-theme', 'light')
      body.setAttribute('data-theme', 'light')
      root.classList.remove('dark')
    }

    // Accent color
    root.setAttribute('data-accent', accentColor)
    body.setAttribute('data-accent', accentColor)
  }, [isDark, accentColor])

  const setThemeMode = async (mode: ThemeMode) => {
    setLocalThemeMode(mode)
    localStorage.setItem('auren_theme_mode', mode)

    if (user) {
      try {
        await supabase
          .from('profiles')
          .update({ theme_mode: mode, updated_at: new Date().toISOString() })
          .eq('id', user.id)
        refreshProfile()
      } catch (err) {
        console.warn('Failed to persist theme mode to profile:', err)
      }
    }
  }

  const setAccentColor = async (accent: AccentColor) => {
    setLocalAccentColor(accent)
    localStorage.setItem('auren_accent_color', accent)

    if (user) {
      try {
        await supabase
          .from('profiles')
          .update({ accent_color: accent, updated_at: new Date().toISOString() })
          .eq('id', user.id)
        refreshProfile()
      } catch (err) {
        console.warn('Failed to persist accent color to profile:', err)
      }
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        accentColor,
        setThemeMode,
        setAccentColor,
        isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
