import React from 'react'
import { Sparkles, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PlaceholderProps {
  title: string
  subtitle: string
  phaseNumber: number
  description: string
}

export const PlaceholderPage: React.FC<PlaceholderProps> = ({
  title,
  subtitle,
  phaseNumber,
  description,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
          Phase {phaseNumber} Module
        </span>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{title}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="p-8 sm:p-12 rounded-2xl bg-white border border-dashed border-slate-200 text-center max-w-xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
          <Sparkles className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">{title} is Ready for Next Step</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>
        </div>

        <div className="pt-2">
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <span>Record Transactions First</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
