import React from 'react'

interface AurenLogoProps {
  variant?: 'mark' | 'full' | 'icon' | 'horizontal'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  isDark?: boolean
}

export const AurenLogo: React.FC<AurenLogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  isDark = false,
}) => {
  // Dimensions based on size
  const iconSizes = {
    sm: 32,
    md: 40,
    lg: 56,
    xl: 72,
  }

  const currentSize = iconSizes[size]

  // Color constants from the official brand identity sheet
  const forestGreen = isDark ? '#ffffff' : '#1B5E3F'
  const champagneGold = '#D4AF7C'
  const champagneGoldDark = '#B88E52'

  // The standalone vector Mark (Stylized 'A' + Rising growth bars + Gold swoosh)
  const LogoMark = () => (
    <svg
      viewBox="0 0 100 90"
      className="shrink-0"
      width={currentSize}
      height={(currentSize * 90) / 100}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Champagne Gold Gradient */}
        <linearGradient id="aurenGoldGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#C69C5A" />
          <stop offset="50%" stopColor="#E5C799" />
          <stop offset="100%" stopColor="#D4AF7C" />
        </linearGradient>

        {/* Forest Green Gradient for 3D Depth */}
        <linearGradient id="aurenGreenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1B5E3F" />
          <stop offset="100%" stopColor="#12422C" />
        </linearGradient>

        {/* App Icon Gradient */}
        <radialGradient id="aurenAppIconGrad" cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#24724E" />
          <stop offset="60%" stopColor="#144830" />
          <stop offset="100%" stopColor="#0B2619" />
        </radialGradient>
      </defs>

      {/* Left Diagonal Leg of the 'A' */}
      <path
        d="M 12 78 L 46 12 L 53 12 L 27 78 Z"
        fill={isDark ? '#F1F5F9' : 'url(#aurenGreenGrad)'}
      />

      {/* Right Diagonal Leg of the 'A' */}
      <path
        d="M 48 12 L 54 12 L 88 78 L 74 78 L 52 35 Z"
        fill={isDark ? '#E2E8F0' : 'url(#aurenGreenGrad)'}
      />

      {/* Financial Growth Chart Bars (Rising inside the A) */}
      {/* Bar 1 (Shortest) */}
      <rect
        x="36"
        y="66"
        width="5"
        height="12"
        rx="1"
        fill="url(#aurenGoldGrad)"
      />
      {/* Bar 2 (Medium) */}
      <rect
        x="45"
        y="58"
        width="5.5"
        height="20"
        rx="1"
        fill="url(#aurenGoldGrad)"
      />
      {/* Bar 3 (Tallest) */}
      <rect
        x="54.5"
        y="50"
        width="5.5"
        height="28"
        rx="1"
        fill="url(#aurenGoldGrad)"
      />

      {/* The Iconic Champagne Gold Dynamic Swoosh / Arc */}
      <path
        d="M 10 77 C 28 54, 52 38, 92 34 C 62 44, 38 62, 10 77 Z"
        fill="url(#aurenGoldGrad)"
      />
    </svg>
  )

  // 1. App Icon Variant (Rounded premium tile with golden edge glow)
  if (variant === 'icon') {
    return (
      <div
        className={`relative rounded-2xl flex items-center justify-center shadow-lg overflow-hidden group select-none ${className}`}
        style={{
          width: currentSize,
          height: currentSize,
          background: 'radial-gradient(circle at 35% 25%, #236E4C 0%, #134630 65%, #0B291C 100%)',
          boxShadow: '0 8px 24px -4px rgba(17, 72, 48, 0.45), inset 0 1px 1px rgba(212, 175, 124, 0.4)',
          border: '1px solid rgba(212, 175, 124, 0.3)',
        }}
      >
        <div className="transform scale-75 group-hover:scale-80 transition-transform">
          <LogoMark />
        </div>
      </div>
    )
  }

  // 2. Mark Only Variant
  if (variant === 'mark') {
    return (
      <div className={`inline-flex items-center justify-center select-none ${className}`}>
        <LogoMark />
      </div>
    )
  }

  // 3. Horizontal Compact (Mark + AUREN FINANCE)
  if (variant === 'horizontal') {
    return (
      <div className={`inline-flex items-center gap-3 select-none ${className}`}>
        <div className="shrink-0">
          <LogoMark />
        </div>
        <div className="flex flex-col">
          <span
            className="font-black tracking-wider text-base leading-none"
            style={{ color: forestGreen, letterSpacing: '0.14em' }}
          >
            AUREN
          </span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-2.5 h-[1px]" style={{ backgroundColor: champagneGold }} />
            <span
              className="text-[9px] font-bold tracking-widest leading-none uppercase"
              style={{ color: champagneGoldDark, letterSpacing: '0.22em' }}
            >
              FINANCE
            </span>
            <span className="w-2.5 h-[1px]" style={{ backgroundColor: champagneGold }} />
          </div>
        </div>
      </div>
    )
  }

  // 4. Full Brand Logo (Mark + Typography + Tagline)
  return (
    <div className={`inline-flex flex-col items-center select-none text-center ${className}`}>
      <LogoMark />

      <div className="mt-2 flex flex-col items-center">
        {/* Wordmark */}
        <span
          className="font-black text-xl tracking-widest leading-none"
          style={{ color: forestGreen, letterSpacing: '0.2em' }}
        >
          AUREN
        </span>

        {/* Sub-bar with Finance and Gold Accent Lines */}
        <div className="flex items-center gap-2 mt-1.5 w-full justify-center">
          <span className="w-6 h-[1.5px]" style={{ backgroundColor: champagneGold }} />
          <span
            className="text-[10px] font-extrabold tracking-widest uppercase"
            style={{ color: champagneGoldDark, letterSpacing: '0.25em' }}
          >
            FINANCE
          </span>
          <span className="w-6 h-[1.5px]" style={{ backgroundColor: champagneGold }} />
        </div>

        {/* Tagline */}
        <span
          className="text-[9px] font-bold tracking-widest uppercase mt-1.5 opacity-80"
          style={{ color: isDark ? '#94A3B8' : '#1B5E3F', letterSpacing: '0.22em' }}
        >
          WORK. LIFE. IN BALANCE.
        </span>
      </div>
    </div>
  )
}
