'use client'

import React, { useState, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, RotateCcw, Sparkles } from 'lucide-react'
import IngredientAccordion from '@/components/formula/IngredientAccordion'
import AdditiveSection from '@/components/formula/AdditiveSection'
import CostPanel from '@/components/formula/CostPanel'
import { CalculateResponse } from '@/lib/types'
import OptimizationComparisonDialog from '@/components/formula/OptimizationComparisonDialog'

export default function FormulaPage() {
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false)
  const [formulaName, setFormulaName] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [comparisonData, setComparisonData] = useState<{
    beforeResult: CalculateResponse
    optimizedQuantities: Record<string, number>
    optimizedResult: CalculateResponse
  } | null>(null)

  const {
    ingredients,
    quantities,
    additives,
    prices,
    targets,
    activeTarget,
    fixedCostPerTon,
    requestedBatchKg,
    setRequestedBatchKg,
    result,
    setQuantity,
    setQuantities,
    updateAdditive,
    addAdditiveRow,
    setPrice,
    setActiveTarget,
    setResult,
    saveFormula,
    resetToDefaults,
  } = useStore()

  // Prevent Next.js hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Auto-calculate with 400ms debounce
  useEffect(() => {
    if (!mounted) return

    const activeIngredients = Object.values(quantities).some((q) => q > 0)
    const activeAdditives = additives.some((a) => a.quantity_kg > 0)

    if (!activeIngredients && !activeAdditives) {
      setResult(null)
      setErrorMsg(null)
      return
    }

    const handler = setTimeout(async () => {
      setLoading(true)
      try {
        const data = await api.calculate(
          ingredients,
          quantities,
          additives,
          prices,
          fixedCostPerTon,
          requestedBatchKg
        )
        setResult(data)
        setErrorMsg(null)
      } catch (err: any) {
        console.error(err)
        setErrorMsg(err.message)
      } finally {
        setLoading(false)
      }
    }, 400)

    return () => clearTimeout(handler)
  }, [quantities, prices, additives, fixedCostPerTon, requestedBatchKg, ingredients, mounted, setResult])

  if (!mounted) {
    // Beautiful mount shimmer
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-neutral-200 rounded-xl w-1/3" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-48 bg-neutral-200 rounded-2xl" />
            <div className="h-48 bg-neutral-200 rounded-2xl" />
          </div>
          <div className="h-96 bg-neutral-200 rounded-2xl" />
        </div>
      </div>
    )
  }

  const handleRemoveAdditive = (index: number) => {
    const copy = [...additives]
    copy.splice(index, 1)
    useStore.setState({ additives: copy })
  }

  const handleOptimize = async () => {
    if (!activeTarget) {
      toast.error('Please select a nutritional target first', { position: 'top-right' })
      return
    }

    // Check how many ingredients have prices > 0
    const pricedIngredients = ingredients.filter((ing) => (prices[ing.id] || 0) > 0)
    if (pricedIngredients.length < 5) {
      toast.error('Enter prices for at least 5 ingredients to optimize', { position: 'top-right' })
      return
    }

    setOptimizing(true)
    try {
      const resp = await api.optimize(ingredients, prices, activeTarget, fixedCostPerTon, requestedBatchKg)
      if (resp.success && resp.formulation) {
        const currentManualResult = result || {
          energy_kcal_per_kg: 0,
          cp_pct: 0,
          fat_pct: 0,
          fibre_pct: 0,
          calcium_pct: 0,
          lysine_pct: 0,
          methionine_pct: 0,
          avail_phos_pct: 0,
          total_batch_kg: 0,
          ingredient_cost_total: 0,
          additive_cost_total: 0,
          fixed_cost: fixedCostPerTon * (requestedBatchKg / 1000.0),
          total_cost: fixedCostPerTon * (requestedBatchKg / 1000.0),
          cost_per_kg: 0,
          ingredient_details: ingredients.map(ing => ({
            ingredient_id: ing.id,
            name: ing.name,
            quantity_kg: quantities[ing.id] || 0,
            price_per_kg: prices[ing.id] || 0,
            cost: (quantities[ing.id] || 0) * (prices[ing.id] || 0),
            unit_protein_cost: ing.cp_pct > 0 ? (prices[ing.id] || 0) / ing.cp_pct : null
          })),
          warnings: []
        }

        setComparisonData({
          beforeResult: currentManualResult,
          optimizedQuantities: resp.optimized_quantities,
          optimizedResult: resp.formulation
        })
      } else {
        toast.error(resp.message || 'Could not find a valid formula', { duration: 6000 })
      }
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setOptimizing(false)
    }
  }

  const handleConfirmSave = () => {
    if (!formulaName.trim()) {
      toast.error('Please enter a formula name')
      return
    }
    saveFormula(formulaName, result!)
    toast.success(`Formula "${formulaName}" saved successfully!`)
    setFormulaName('')
    setIsSaveDialogOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-800">Formula Builder</h2>
          <p className="text-xs font-semibold text-neutral-400">
            Construct chicken feed compositions or optimize instantly via scipy solver.
          </p>
        </div>
        
        {/* Reset button */}
        <Button
          onClick={() => {
            resetToDefaults()
            toast.success('Reset formula and prices to defaults')
          }}
          variant="outline"
          size="sm"
          className="self-end sm:self-auto h-9 border-neutral-200/80 hover:bg-neutral-50 text-neutral-600 rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All
        </Button>
      </div>

      {/* Target Profile Picker */}
      <div className="p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-extrabold uppercase text-neutral-400">Flock Nutrient Target Profile</Label>
            <Select
              value={activeTarget?.name || 'none'}
              onValueChange={(val) => {
                const tgt = targets.find((t) => t.name === val) || null
                setActiveTarget(tgt)
                if (tgt) {
                  toast.success(`Active target profile: ${tgt.name}`)
                }
              }}
            >
              <SelectTrigger className="w-full h-10 border-neutral-200/80 rounded-xl font-bold text-sm bg-white focus:ring-emerald-500/20">
                <SelectValue placeholder="No target selected" />
              </SelectTrigger>
              <SelectContent className="rounded-xl shadow-lg border-neutral-200">
                <SelectItem value="none" className="font-semibold text-neutral-500">No target selected</SelectItem>
                {targets.map((tgt) => (
                  <SelectItem key={tgt.name} value={tgt.name} className="font-semibold">
                    {tgt.name} ({tgt.flock_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="batch-size-input" className="text-xs font-extrabold uppercase text-neutral-400">Target Batch Size (kg)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="batch-size-input"
                type="number"
                min={1}
                max={10000}
                value={requestedBatchKg || ''}
                onChange={(e) => {
                  let val = parseFloat(e.target.value) || 0
                  if (val < 0) val = 0
                  if (val > 10000) val = 10000
                  setRequestedBatchKg(val)
                }}
                className="h-10 font-bold text-sm rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
                placeholder="e.g. 1000"
              />
              <span className="text-sm font-bold text-neutral-500 shrink-0">kg</span>
            </div>
          </div>
        </div>

        {/* Selected Target Specs display */}
        {activeTarget && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Energy: {activeTarget.min_energy}–{activeTarget.max_energy} kcal/kg
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Protein (CP): {activeTarget.min_cp}–{activeTarget.max_cp}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Calcium: ≥{activeTarget.min_calcium}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Lysine: ≥{activeTarget.min_lysine}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Methionine: ≥{activeTarget.min_methionine}%
            </Badge>
          </div>
        )}
      </div>

      {/* Main Content Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Columns: Ingredients & Additives */}
        <div className="lg:col-span-2 space-y-6">
          {/* Unreachable error notice */}
          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-sm font-semibold shadow-sm">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Grouped Raw Ingredients */}
          <IngredientAccordion
            ingredients={ingredients}
            quantities={quantities}
            prices={prices}
            onQuantityChange={setQuantity}
            onPriceChange={setPrice}
            requestedBatchKg={requestedBatchKg}
          />

          {/* Additives Block */}
          <AdditiveSection
            additives={additives}
            onAdditiveChange={updateAdditive}
            onAddRow={addAdditiveRow}
            onRemoveRow={handleRemoveAdditive}
          />
        </div>

        {/* Right Sticky Column: Costs & Nutritional Results */}
        <div className="lg:col-span-1">
          <CostPanel
            loading={loading}
            result={result}
            activeTarget={activeTarget}
            fixedCostPerTon={fixedCostPerTon}
            onSaveClick={() => setIsSaveDialogOpen(true)}
            onOptimizeClick={handleOptimize}
            optimizing={optimizing}
            requestedBatchKg={requestedBatchKg}
          />
        </div>
      </div>

      {/* Save snapshot Dialog */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent className="rounded-2xl max-w-sm border-neutral-200 bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Save Formula Snapshot
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Label htmlFor="formula-name" className="text-xs font-bold text-neutral-500 uppercase">
              Formula Name
            </Label>
            <Input
              id="formula-name"
              type="text"
              value={formulaName}
              onChange={(e) => setFormulaName(e.target.value)}
              placeholder="e.g. Optimized Starter Batch A"
              className="h-10 text-sm font-semibold rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              onClick={() => setIsSaveDialogOpen(false)}
              variant="outline"
              className="rounded-xl border-neutral-200/80 font-bold text-neutral-500 hover:bg-neutral-50"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSave}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold"
            >
              Confirm Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Comparative Analytics Preview Overlay */}
      {comparisonData && (
        <OptimizationComparisonDialog
          open={!!comparisonData}
          onOpenChange={(open) => {
            if (!open) setComparisonData(null)
          }}
          beforeResult={comparisonData.beforeResult}
          optimizedQuantities={comparisonData.optimizedQuantities}
          optimizedResult={comparisonData.optimizedResult}
          ingredients={ingredients}
          prices={prices}
          requestedBatchKg={requestedBatchKg}
          activeTarget={activeTarget}
          onApply={() => {
            setQuantities(comparisonData.optimizedQuantities)
            setComparisonData(null)
            toast.success('Optimized AI formula applied successfully!', {
              icon: <Sparkles className="h-4 w-4 text-emerald-600 animate-pulse" />
            })
          }}
        />
      )}
    </div>
  )
}
