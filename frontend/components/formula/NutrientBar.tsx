import React from 'react'
import { AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react'

interface NutrientBarProps {
  label: string
  value: number
  unit: string
  minVal?: number
  maxVal?: number
  maxDisplay: number
}

export default function NutrientBar({
  label,
  value,
  unit,
  minVal,
  maxVal,
  maxDisplay,
}: NutrientBarProps) {
  // Determine state & color
  let status: 'idle' | 'success' | 'warning' | 'danger' = 'idle'
  let colorClass = 'bg-neutral-200'
  let statusText = ''

  const hasMin = minVal !== undefined && minVal > 0
  const hasMax = maxVal !== undefined && maxVal > 0

  if (hasMin || hasMax) {
    if (hasMin && value < minVal!) {
      status = 'danger'
      colorClass = 'bg-rose-500'
      statusText = `Below Min: ${minVal}${unit}`
    } else if (hasMax && value > maxVal!) {
      status = 'warning'
      colorClass = 'bg-amber-500'
      statusText = `Above Max: ${maxVal}${unit}`
    } else {
      status = 'success'
      colorClass = 'bg-emerald-500'
      statusText = 'Meets Target'
    }
  } else {
    // No target active
    status = 'idle'
    colorClass = 'bg-neutral-400'
  }

  const pct = Math.min(100, Math.max(0, (value / maxDisplay) * 100))

  // Render min/max target markers if active
  const minPct = hasMin ? (minVal! / maxDisplay) * 100 : 0
  const maxPct = hasMax ? (maxVal! / maxDisplay) * 100 : 0

  return (
    <div className="space-y-1.5 p-3 rounded-2xl bg-white border border-neutral-100 shadow-sm hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-neutral-700">{label}</span>
        <span className="font-extrabold text-neutral-900">
          {value.toFixed(label.includes('Energy') ? 0 : 2)}
          {unit}
        </span>
      </div>

      {/* Progress Bar Container */}
      <div className="relative h-2.5 w-full bg-neutral-100 rounded-full overflow-hidden">
        {/* Fill Bar */}
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />

        {/* Target Range Indicator Overlay */}
        {hasMin && hasMax && (
          <div 
            className="absolute top-0 bottom-0 border-l border-r border-dashed border-emerald-600/30 bg-emerald-500/5"
            style={{ left: `${minPct}%`, width: `${maxPct - minPct}%` }}
          />
        )}
      </div>

      {/* Target limits text */}
      <div className="flex items-center justify-between text-[10px] text-neutral-400 font-semibold leading-none pt-0.5">
        <span>
          {hasMin || hasMax ? (
            <span className="flex items-center gap-1">
              {status === 'success' && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
              {status === 'danger' && <AlertCircle className="h-3 w-3 text-rose-500 animate-pulse" />}
              {status === 'warning' && <AlertCircle className="h-3 w-3 text-amber-500 animate-pulse" />}
              {statusText}
            </span>
          ) : (
            'No Target Active'
          )}
        </span>
        <span>
          {hasMin && hasMax
            ? `Target: ${minVal}–${maxVal}${unit}`
            : hasMin
            ? `Target: ≥${minVal}${unit}`
            : hasMax
            ? `Target: ≤${maxVal}${unit}`
            : ''}
        </span>
      </div>
    </div>
  )
}
