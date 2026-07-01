import React from 'react'
import { Sparkles, Save, Info, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalculateResponse, NutrientTarget } from '@/lib/types'
import NutrientBar from './NutrientBar'

interface CostPanelProps {
  loading: boolean
  result: CalculateResponse | null
  activeTarget: NutrientTarget | null
  fixedCostPerTon: number
  onSaveClick: () => void
  onOptimizeClick: () => void
  optimizing: boolean
  requestedBatchKg: number
}

export default function CostPanel({
  loading,
  result,
  activeTarget,
  fixedCostPerTon,
  onSaveClick,
  onOptimizeClick,
  optimizing,
  requestedBatchKg,
}: CostPanelProps) {
  const isBatchWarning = result && (Math.abs(result.total_batch_kg - requestedBatchKg) > (requestedBatchKg * 0.1) || result.total_batch_kg > (requestedBatchKg * 1.1))

  // Nutrient configuration with display boundaries
  const nutrientConfig = [
    { key: 'energy_kcal_per_kg', label: 'Energy', unit: ' kcal/kg', max: 3500, minKey: 'min_energy', maxKey: 'max_energy' },
    { key: 'cp_pct', label: 'Crude Protein', unit: '%', max: 50, minKey: 'min_cp', maxKey: 'max_cp' },
    { key: 'fat_pct', label: 'Crude Fat', unit: '%', max: 15, minKey: 'min_fat', maxKey: 'max_fat' },
    { key: 'fibre_pct', label: 'Crude Fibre', unit: '%', max: 25, minKey: 'min_fibre', maxKey: 'max_fibre' },
    { key: 'calcium_pct', label: 'Calcium', unit: '%', max: 10, minKey: 'min_calcium', maxKey: 'max_calcium' },
    { key: 'lysine_pct', label: 'Lysine', unit: '%', max: 5, minKey: 'min_lysine', maxKey: 'max_lysine' },
    { key: 'methionine_pct', label: 'Methionine', unit: '%', max: 5, minKey: 'min_methionine', maxKey: 'max_methionine' },
    { key: 'avail_phos_pct', label: 'Avail. Phosphorus', unit: '%', max: 5, minKey: 'min_avail_phos', maxKey: 'max_avail_phos' },
    { key: 'threonine_pct', label: 'Threonine', unit: '%', max: 5, minKey: 'min_threonine', maxKey: 'max_threonine' },
    { key: 'methionine_cysteine_pct', label: 'Met + Cys', unit: '%', max: 5, minKey: 'min_methionine_cysteine', maxKey: 'max_methionine_cysteine' },
    { key: 'sodium_pct', label: 'Sodium', unit: '%', max: 2, minKey: 'min_sodium', maxKey: 'max_sodium' },
    { key: 'chloride_pct', label: 'Chloride', unit: '%', max: 2, minKey: 'min_chloride', maxKey: 'max_chloride' },
    { key: 'potassium_pct', label: 'Potassium', unit: '%', max: 2, minKey: 'min_potassium', maxKey: 'max_potassium' },
    { key: 'linoleic_acid_pct', label: 'Linoleic Acid', unit: '%', max: 5, minKey: 'min_linoleic_acid', maxKey: 'max_linoleic_acid' },
  ] as const

  return (
    <div className="space-y-6 lg:sticky lg:top-6">
      {/* Cost Card */}
      <Card className={`border-neutral-200/80 shadow-md overflow-hidden bg-white ${
        loading ? 'animate-pulse ring-2 ring-emerald-500/20' : ''
      }`}>
        <CardHeader className="pb-3 border-b border-neutral-100 bg-neutral-50/50">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-neutral-400">
            Finished Feed Cost
          </CardTitle>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-4xl font-extrabold tracking-tight text-neutral-900">
              ₹{(result?.cost_per_kg || 0).toFixed(2)}
            </span>
            <span className="text-xs font-bold text-neutral-500">per kg</span>
          </div>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          {/* Cost Items */}
          <div className="space-y-2.5 text-sm font-semibold text-neutral-600">
            <div className="flex justify-between">
              <span>Ingredients</span>
              <span className="text-neutral-900">₹{(result?.ingredient_cost_total || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Additives & Meds</span>
              <span className="text-neutral-900">₹{(result?.additive_cost_total || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1">
                Processing Fee
                <span className="text-[10px] text-neutral-400 font-bold">(₹{fixedCostPerTon}/t)</span>
              </span>
              <span className="text-neutral-900">₹{(result?.fixed_cost || 0).toFixed(2)}</span>
            </div>
            <div className="h-px bg-neutral-100 my-1" />
            <div className="flex justify-between text-base font-bold text-neutral-900">
              <span>Total Batch Cost</span>
              <span className="text-emerald-600">₹{(result?.total_cost || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-xs text-neutral-500 font-bold">
              <span>Batch Weight</span>
              <span className={`px-2 py-0.5 rounded-full ${
                isBatchWarning ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-neutral-50 text-neutral-700'
              }`}>
                {result?.total_batch_kg || 0} kg
              </span>
            </div>
          </div>

          {/* Scale Warning */}
          {isBatchWarning && (
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-2.5 text-xs text-amber-800 font-semibold leading-relaxed">
              <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Batch total is {result?.total_batch_kg.toFixed(1)} kg. 
                {result!.total_batch_kg > (requestedBatchKg * 1.1) 
                  ? ` Large batch (>${(requestedBatchKg * 1.1).toFixed(0)}kg) scales up processing costs considerably!` 
                  : ` The target batch is ${requestedBatchKg} kg.`}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              onClick={onSaveClick}
              disabled={!result || result.total_batch_kg <= 0}
              className="bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200/80 rounded-xl font-bold gap-2 text-xs shadow-sm hover:shadow active:scale-95 transition-all"
            >
              <Save className="h-4 w-4 text-neutral-400" />
              Save Formula
            </Button>

            <Button
              onClick={onOptimizeClick}
              disabled={optimizing}
              className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl font-bold gap-2 text-xs shadow-md shadow-emerald-600/10 active:scale-95 transition-all"
            >
              <Sparkles className={`h-4 w-4 ${optimizing ? 'animate-spin' : ''}`} />
              {optimizing ? 'Optimizing...' : 'Auto-Optimize'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Nutrient Profile Card */}
      <Card className="border-neutral-200/80 shadow-md overflow-hidden bg-white">
        <CardHeader className="pb-3 border-b border-neutral-100 bg-neutral-50/50">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-neutral-400">
            Nutritional Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3.5 max-h-[350px] overflow-y-auto">
          {result && result.total_batch_kg > 0 ? (
            nutrientConfig.map((cfg) => {
              const val = result[cfg.key as keyof CalculateResponse] as number
              const minVal = activeTarget ? (activeTarget[cfg.minKey as keyof NutrientTarget] as number | undefined) : undefined
              const maxVal = activeTarget ? (activeTarget[cfg.maxKey as keyof NutrientTarget] as number | undefined) : undefined

              return (
                <NutrientBar
                  key={cfg.key}
                  label={cfg.label}
                  value={val}
                  unit={cfg.unit}
                  minVal={minVal}
                  maxVal={maxVal}
                  maxDisplay={cfg.max}
                />
              )
            })
          ) : (
            <div className="text-center py-8 text-neutral-400 text-xs font-semibold space-y-2">
              <Info className="h-8 w-8 text-neutral-300 mx-auto" />
              <p>Enter ingredient quantities to calculate nutrition and cost.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
