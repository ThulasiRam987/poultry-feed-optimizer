'use client'

import React from 'react'
import { 
  TrendingDown, 
  TrendingUp, 
  Sparkles, 
  Info, 
  Check, 
  ArrowRight,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Ingredient, CalculateResponse, NutrientTarget } from '@/lib/types'

interface OptimizationComparisonDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  beforeResult: CalculateResponse | null
  optimizedQuantities: Record<string, number> | null
  optimizedResult: CalculateResponse | null
  ingredients: Ingredient[]
  prices: Record<string, number>
  requestedBatchKg: number
  activeTarget: NutrientTarget | null
  onApply: () => void
  isFeasible?: boolean
  message?: string
}

export default function OptimizationComparisonDialog({
  open,
  onOpenChange,
  beforeResult,
  optimizedQuantities,
  optimizedResult,
  ingredients,
  prices,
  requestedBatchKg,
  activeTarget,
  onApply,
  isFeasible = true,
  message,
}: OptimizationComparisonDialogProps) {
  if (!beforeResult) return null

  // Cost difference calculations
  const beforeCostPerKg = beforeResult.cost_per_kg
  const afterCostPerKg = optimizedResult ? optimizedResult.cost_per_kg : beforeCostPerKg
  const costDiffPerKg = afterCostPerKg - beforeCostPerKg
  const totalSavings = Math.max(0, -costDiffPerKg * requestedBatchKg)

  // Find all unique ingredients that have positive quantities either in before or optimized formula
  const activeIngredientIds = Array.from(
    new Set([
      ...beforeResult.ingredient_details.map(d => d.ingredient_id),
      ...Object.keys(optimizedQuantities || {}).filter(id => (optimizedQuantities?.[id] || 0) > 0)
    ])
  )

  const ingredientDetailsList = activeIngredientIds.map(id => {
    const ingredientMeta = ingredients.find(i => i.id === id)
    const beforeIngredient = beforeResult.ingredient_details.find(d => d.ingredient_id === id)
    
    // SAFE FALLBACK LOGIC (as requested)
    const previousQty = beforeIngredient?.quantity_kg || 0
    const optimizedQty = optimizedQuantities ? (optimizedQuantities[id] || 0) : previousQty
    const delta = optimizedQty - previousQty
    const name = ingredientMeta?.name || beforeIngredient?.name || id
    const category = ingredientMeta?.category || 'protein_source'

    return {
      id,
      name,
      category,
      previousQty,
      optimizedQty,
      delta,
      pricePerKg: prices[id] !== undefined ? prices[id] : beforeIngredient?.price_per_kg || 0
    }
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)) // sort by magnitude of shift

  // Nutritional elements config
  const nutrientConfig = [
    { key: 'energy_kcal_per_kg', label: 'Metabolizable Energy', unit: ' kcal/kg', minKey: 'min_energy', maxKey: 'max_energy' },
    { key: 'cp_pct', label: 'Crude Protein', unit: '%', minKey: 'min_cp', maxKey: 'max_cp' },
    { key: 'calcium_pct', label: 'Calcium', unit: '%', minKey: 'min_calcium', maxKey: 'max_calcium' },
    { key: 'lysine_pct', label: 'Lysine', unit: '%', minKey: 'min_lysine', maxKey: 'max_lysine' },
    { key: 'methionine_pct', label: 'Methionine', unit: '%', minKey: 'min_methionine', maxKey: 'max_methionine' },
    { key: 'avail_phos_pct', label: 'Avail. Phosphorus', unit: '%', minKey: 'min_avail_phos', maxKey: 'max_avail_phos' },
    { key: 'threonine_pct', label: 'Threonine', unit: '%', minKey: 'min_threonine', maxKey: 'max_threonine' },
    { key: 'methionine_cysteine_pct', label: 'Met + Cys', unit: '%', minKey: 'min_methionine_cysteine', maxKey: 'max_methionine_cysteine' },
    { key: 'sodium_pct', label: 'Sodium', unit: '%', minKey: 'min_sodium', maxKey: 'max_sodium' },
    { key: 'chloride_pct', label: 'Chloride', unit: '%', minKey: 'min_chloride', maxKey: 'max_chloride' },
    { key: 'potassium_pct', label: 'Potassium', unit: '%', minKey: 'min_potassium', maxKey: 'max_potassium' },
    { key: 'linoleic_acid_pct', label: 'Linoleic Acid', unit: '%', minKey: 'min_linoleic_acid', maxKey: 'max_linoleic_acid' },
  ] as const

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'energy_grain': return 'bg-blue-50 text-blue-700 border-blue-200'
      case 'protein_source': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'mineral': return 'bg-amber-50 text-amber-700 border-amber-200'
      case 'amino_acid': return 'bg-purple-50 text-purple-700 border-purple-200'
      default: return 'bg-neutral-50 text-neutral-700 border-neutral-200'
    }
  }

  const formatCategoryName = (category: string) => {
    switch (category) {
      case 'energy_grain': return 'Energy Grain'
      case 'protein_source': return 'Protein Source'
      case 'mineral': return 'Mineral'
      case 'amino_acid': return 'Amino Acid'
      default: return 'Other'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] sm:w-[90vw] md:max-w-4xl lg:max-w-5xl xl:max-w-6xl rounded-3xl border-neutral-200/80 bg-white p-4 sm:p-6 shadow-2xl gap-6 overflow-hidden max-h-[95vh] sm:max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <DialogHeader className="pb-2 border-b border-neutral-100 flex flex-row items-center gap-2.5">
          <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="space-y-0.5">
            <DialogTitle className="text-lg font-black tracking-tight text-neutral-800 flex items-center gap-1.5">
              AI Optimization Analysis
            </DialogTitle>
            <p className="text-xs text-neutral-400 font-semibold leading-none">
              Review side-by-side cost improvements and recipe adjustments.
            </p>
          </div>
        </DialogHeader>

        {/* Infeasible / Relaxed Warning Banner */}
        {!isFeasible && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-xs font-bold shadow-sm shrink-0">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>
              <strong>Formulation Infeasible:</strong> {message || "The linear solver could not satisfy all target constraints (Energy, Protein, Calcium) with the available priced ingredients."} Showing current user recipe.
            </span>
          </div>
        )}

        {isFeasible && message && (message.includes("relaxed") || message.includes("Relaxation")) && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800 text-xs font-bold shadow-sm shrink-0">
            <Info className="h-5 w-5 text-amber-600 shrink-0" />
            <span>
              <strong>Relaxed Targets Applied:</strong> {message}
            </span>
          </div>
        )}

        {/* Section 1: Hero Financial KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
          {/* Card 1: Cost Difference */}
          <div className="p-4 rounded-2xl border border-neutral-200/60 bg-neutral-50/30 flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 h-16 w-16 bg-neutral-100/50 rounded-full blur-2xl pointer-events-none" />
            <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">
              Cost Difference / kg
            </span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-black tracking-tight text-neutral-800 flex items-center gap-1">
                ₹{beforeCostPerKg.toFixed(2)}
                <ArrowRight className="h-4 w-4 text-neutral-400 shrink-0" />
                ₹{afterCostPerKg.toFixed(2)}
              </span>
              <Badge className={`font-extrabold text-xs px-2.5 py-0.5 rounded-full border shadow-sm ${
                costDiffPerKg < 0
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : costDiffPerKg > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-neutral-50 text-neutral-600 border-neutral-200'
              }`}>
                {costDiffPerKg < 0 ? (
                  <span className="flex items-center gap-0.5">
                    <TrendingDown className="h-3.5 w-3.5" />
                    -₹{Math.abs(costDiffPerKg).toFixed(2)}
                  </span>
                ) : costDiffPerKg > 0 ? (
                  <span className="flex items-center gap-0.5">
                    <TrendingUp className="h-3.5 w-3.5" />
                    +₹{costDiffPerKg.toFixed(2)}
                  </span>
                ) : 'No change'}
              </Badge>
            </div>
            <p className="text-[10px] font-bold text-neutral-400 mt-1">
              Optimized formula saves ₹{Math.abs(costDiffPerKg).toFixed(2)} for every single kilogram.
            </p>
          </div>

          {/* Card 2: Total Batch Savings */}
          <div className="p-4 rounded-2xl border border-emerald-100 bg-emerald-500/[0.03] flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
            <span className="text-[10px] font-extrabold text-emerald-600/70 uppercase tracking-wider">
              Total Batch Savings ({requestedBatchKg} kg)
            </span>
            <div className="mt-1 flex items-baseline">
              <span className="text-3xl font-black tracking-tight text-emerald-700">
                ₹{totalSavings.toFixed(2)}
              </span>
            </div>
            <p className="text-[10px] font-bold text-emerald-600 mt-2 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>You save ₹{totalSavings.toFixed(0)} on this bag/batch!</span>
            </p>
          </div>
        </div>

        {/* Section 2: Split-Screen Comparison Views (Bottom Section) */}
        <div className="flex-1 overflow-y-auto min-h-0 border border-neutral-100 rounded-2xl">
          <Tabs defaultValue="matrix" className="w-full h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-2 bg-neutral-50 p-1 border-b border-neutral-100 shrink-0 rounded-t-2xl">
              <TabsTrigger value="matrix" className="font-extrabold text-xs py-2 rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Ingredient Shift Matrix
              </TabsTrigger>
              <TabsTrigger value="nutrition" className="font-extrabold text-xs py-2 rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Nutritional Profile Shift
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Ingredient Shift Matrix */}
            <TabsContent value="matrix" className="flex-1 p-4 overflow-y-auto mt-0 focus-visible:ring-0 focus-visible:ring-offset-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider">Ingredient</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-center w-40">Shift Progress</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-right">Manual Quantity</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-right">Optimized Quantity</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-right w-24">Delta</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ingredientDetailsList.map((ing) => {
                      const beforePct = (ing.previousQty / requestedBatchKg) * 100
                      const afterPct = (ing.optimizedQty / requestedBatchKg) * 100
                      
                      return (
                        <TableRow key={ing.id} className="border-b border-neutral-50 hover:bg-neutral-50/40">
                          <TableCell className="py-3">
                            <div className="font-bold text-sm text-neutral-800 leading-tight">
                              {ing.name}
                            </div>
                            <div className="mt-0.5">
                              <Badge className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border shadow-sm ${getCategoryBadgeClass(ing.category)}`}>
                                {formatCategoryName(ing.category)}
                              </Badge>
                            </div>
                          </TableCell>
                          
                          {/* Volumetric comparative double mini progress bars */}
                          <TableCell className="py-3 align-middle">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold text-neutral-400 shrink-0 w-8">Manual:</span>
                                <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-neutral-400 transition-all rounded-full" style={{ width: `${beforePct}%` }} />
                                </div>
                                <span className="text-[9px] font-extrabold text-neutral-500 w-8 text-right shrink-0">{beforePct.toFixed(0)}%</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold text-emerald-500/80 shrink-0 w-8">AI:</span>
                                <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-emerald-500 transition-all rounded-full" style={{ width: `${afterPct}%` }} />
                                </div>
                                <span className="text-[9px] font-extrabold text-emerald-600 w-8 text-right shrink-0">{afterPct.toFixed(0)}%</span>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="py-3 text-right font-bold text-neutral-600 text-sm">
                            {ing.previousQty.toFixed(1)} <span className="text-[10px] font-semibold text-neutral-400">kg</span>
                          </TableCell>

                          <TableCell className="py-3 text-right font-extrabold text-neutral-800 text-sm">
                            {ing.optimizedQty.toFixed(1)} <span className="text-[10px] font-bold text-neutral-500">kg</span>
                          </TableCell>

                          <TableCell className="py-3 text-right">
                            <Badge className={`font-black text-[10px] px-2 py-0.5 rounded-full border shadow-sm ${
                              ing.delta < -0.01
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : ing.delta > 0.01
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-neutral-50 text-neutral-500 border-neutral-200'
                            }`}>
                              {ing.delta < -0.01 ? (
                                <span>▼ {Math.abs(ing.delta).toFixed(1)} kg</span>
                              ) : ing.delta > 0.01 ? (
                                <span>▲ +{ing.delta.toFixed(1)} kg</span>
                              ) : 'No change'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* Tab 2: Nutritional Profile Shift */}
            <TabsContent value="nutrition" className="flex-1 p-4 overflow-y-auto mt-0 focus-visible:ring-0 focus-visible:ring-offset-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider">Nutrient</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-center">Flock Target Boundary</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-right">Manual Recipe</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-right">Optimized Recipe</TableHead>
                      <TableHead className="text-[10px] font-extrabold uppercase text-neutral-400 tracking-wider text-center w-16">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nutrientConfig.map((nut) => {
                      const beforeVal = beforeResult[nut.key]
                      const afterValStr = optimizedResult ? `${optimizedResult[nut.key].toFixed(2)}${nut.unit}` : '—'
                      
                      // Targets check
                      const minVal = activeTarget ? (activeTarget[nut.minKey as keyof NutrientTarget] as number) : null
                      const maxVal = activeTarget ? (activeTarget[nut.maxKey as keyof NutrientTarget] as number) : null
                      
                      const isBeforeMet = !activeTarget || (
                        (!minVal || beforeVal >= minVal) && 
                        (!maxVal || beforeVal <= maxVal)
                      )

                      const isAfterMet = optimizedResult ? (!activeTarget || (
                        (!minVal || optimizedResult[nut.key] >= minVal) && 
                        (!maxVal || optimizedResult[nut.key] <= maxVal)
                      )) : false

                      let targetString = 'None'
                      if (minVal && maxVal) targetString = `${minVal}–${maxVal}${nut.unit}`
                      else if (minVal) targetString = `≥ ${minVal}${nut.unit}`
                      else if (maxVal) targetString = `≤ ${maxVal}${nut.unit}`

                      return (
                        <TableRow key={nut.key} className="border-b border-neutral-50 hover:bg-neutral-50/40">
                          <TableCell className="py-3">
                            <span className="font-extrabold text-sm text-neutral-800 leading-tight block">{nut.label}</span>
                            <span className="text-[9px] text-neutral-400 font-bold tracking-tight">{nut.key.replace('_pct', '%').replace('_kcal_per_kg', ' kcal')}</span>
                          </TableCell>

                          <TableCell className="py-3 text-center align-middle">
                            <Badge variant="outline" className="font-bold text-[10px] px-2.5 py-0.5 rounded-full bg-neutral-50 text-neutral-600 border-neutral-200 shrink-0">
                              {targetString}
                            </Badge>
                          </TableCell>

                          <TableCell className={`py-3 text-right font-bold text-sm ${isBeforeMet ? 'text-neutral-600' : 'text-rose-600 font-black'}`}>
                            {beforeVal.toFixed(2)}{nut.unit}
                            {!isBeforeMet && (
                              <span className="text-[9px] block text-rose-500 font-extrabold uppercase mt-0.5 flex items-center justify-end gap-0.5">
                                <AlertTriangle className="h-3 w-3 shrink-0" /> Failed
                              </span>
                            )}
                          </TableCell>

                          <TableCell className={`py-3 text-right font-extrabold text-sm ${isAfterMet ? 'text-emerald-600' : 'text-neutral-400'}`}>
                            {afterValStr}
                            {isAfterMet && activeTarget && (
                              <span className="text-[9px] block text-emerald-500 font-extrabold uppercase mt-0.5 flex items-center justify-end gap-0.5">
                                <Check className="h-3 w-3 shrink-0" /> Target Met
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="py-3 text-center">
                            <Badge className={`font-black text-[10px] px-2 py-0.5 rounded-full border shadow-sm ${
                              !optimizedResult
                                ? 'bg-neutral-50 text-neutral-400 border-neutral-200'
                                : isAfterMet
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                              {!optimizedResult ? 'N/A' : isAfterMet ? 'Optimal' : 'Unmet'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <DialogFooter className="pt-3 border-t border-neutral-100 flex flex-col sm:flex-row gap-2 shrink-0 sm:justify-end">
          <Button
            onClick={() => onOpenChange(false)}
            variant="outline"
            className="rounded-2xl border-neutral-200/80 font-extrabold text-xs text-neutral-500 hover:bg-neutral-50 h-10 px-4 shrink-0 shadow-sm"
          >
            Keep Manual Formula
          </Button>
          <Button
            onClick={onApply}
            disabled={!isFeasible || !optimizedResult}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:pointer-events-none text-white rounded-2xl font-black text-xs h-10 px-6 shrink-0 shadow-md shadow-emerald-500/10 hover:shadow"
          >
            Apply Optimized Formula
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>
  )
}
