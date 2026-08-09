'use client'

import React, { useState, useEffect, useRef } from 'react'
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
  SelectValue,
  SelectGroup,
  SelectLabel,
  SelectSeparator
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
    optimizedResult: CalculateResponse | null
    isFeasible?: boolean
    message?: string
  } | null>(null)

  const lastOptimizedKeyRef = useRef<string>('')

  const {
    ingredients,
    quantities,
    additives,
    prices,
    inclusions,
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
    tourStep,
    setTourStep,
  } = useStore()

  const [selectedCategory, setSelectedCategory] = useState<string>('A. BROILER FEEDS (MEAT PRODUCTION)')

  // Sync selectedCategory when activeTarget changes
  useEffect(() => {
    if (activeTarget) {
      setSelectedCategory(activeTarget.category || 'Custom Target Profiles')
    }
  }, [activeTarget])

  // Group targets dynamically by category
  const groupedTargets = targets.reduce<Record<string, typeof targets>>((acc, tgt) => {
    const cat = tgt.category || 'Custom Target Profiles'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(tgt)
    return acc
  }, {})

  const orderedCategories = [
    "A. BROILER FEEDS (MEAT PRODUCTION)",
    "B. LAYER FEEDS (COMMERCIAL EGG PRODUCTION)",
    "C. BROILER BREEDER FEEDS",
    "D. LAYER BREEDER FEEDS"
  ]
  const availableCategories = orderedCategories.filter(cat => targets.some(t => (t.category || 'Custom Target Profiles') === cat))
  if (targets.some(t => !t.category)) {
    availableCategories.push('Custom Target Profiles')
  }


  const hasPricedIngredients = ingredients.some((ing) => (prices[ing.id] || 0) > 0)
  const hasPricedAdditives = additives.some((add) => add.price_per_kg > 0)
  const isWorkspaceEmpty = !hasPricedIngredients && !hasPricedAdditives
  const pricedAdditives = additives.filter((add) => add.price_per_kg > 0)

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
      const resp = await api.optimize(ingredients, quantities, prices, inclusions, activeTarget, fixedCostPerTon, requestedBatchKg)
      if (resp.current_formulation) {
        setComparisonData({
          beforeResult: resp.current_formulation,
          optimizedQuantities: resp.success ? resp.optimized_quantities : {},
          optimizedResult: resp.success ? resp.formulation : null,
          isFeasible: resp.success,
          message: resp.message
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
        
        {/* Actions Group */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {(tourStep >= 5 || tourStep === 0) && (
            <Button
              onClick={() => {
                setTourStep(1)
                toast.success('Restarted Onboarding Tour!')
              }}
              variant="outline"
              size="sm"
              className="h-9 border-neutral-200/80 hover:bg-neutral-50 text-emerald-600 rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Restart Tour
            </Button>
          )}
          
          <Button
            onClick={() => {
              resetToDefaults()
              toast.success('Reset formula quantities and optimization calculations')
            }}
            variant="outline"
            size="sm"
            className="h-9 border-neutral-200/80 hover:bg-neutral-50 text-neutral-600 rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All
          </Button>
        </div>
      </div>

      {/* Onboarding Tour Banner - Step 3 & 4 */}
      {tourStep === 3 && (
        <div className="p-5 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl text-white shadow-md space-y-3 border border-emerald-400/20 animate-fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-300 animate-pulse" />
            <h3 className="text-xs font-black tracking-wider uppercase">Onboarding Tour: Step 3 of 4</h3>
          </div>
          <p className="text-xs font-bold leading-normal text-emerald-50">
            Great! Now you can see your priced raw materials (Energy Grains, Protein Sources, Minerals, Amino Acids, Additives). Next, please select your **Main Division**, **Feed Subtype**, and specify your **Target Batch Size (kg)** from the dropdowns and inputs below.
          </p>
          <div className="pt-1 flex items-center gap-3">
            <Button
              onClick={() => setTourStep(4)}
              className="bg-white hover:bg-neutral-50 text-emerald-700 font-extrabold text-xs h-9 px-5 rounded-xl gap-1.5 shadow"
            >
              Next Step
            </Button>
            <Button
              onClick={() => setTourStep(0)}
              variant="ghost"
              className="text-emerald-100 hover:text-white font-bold text-xs h-9 hover:bg-white/10 rounded-xl"
            >
              Skip Onboarding
            </Button>
          </div>
        </div>
      )}

      {tourStep === 4 && (
        <div className="p-5 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl text-white shadow-md space-y-3 border border-emerald-400/20 animate-fade-in animate-pulse">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-300 animate-pulse" />
            <h3 className="text-xs font-black tracking-wider uppercase">Onboarding Tour: Step 4 of 4</h3>
          </div>
          <p className="text-xs font-bold leading-normal text-emerald-50">
            Finally, run the scipy linear solver by clicking the **Auto-Optimize** button in the Cost Panel (on the right) to find the cheapest valid feed mix composition.
          </p>
          <div className="pt-1 flex items-center gap-3">
            <Button
              onClick={() => setTourStep(5)}
              className="bg-white hover:bg-neutral-50 text-emerald-700 font-extrabold text-xs h-9 px-5 rounded-xl gap-1.5 shadow"
            >
              Finish Tour
            </Button>
            <Button
              onClick={() => setTourStep(0)}
              variant="ghost"
              className="text-emerald-100 hover:text-white font-bold text-xs h-9 hover:bg-white/10 rounded-xl"
            >
              Skip Onboarding
            </Button>
          </div>
        </div>
      )}

      {/* Target Profile Picker */}
      <div className="p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Main Category */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-extrabold uppercase text-neutral-400">Select Main Division</Label>
            <Select
              value={selectedCategory}
              onValueChange={(val) => {
                if (val) setSelectedCategory(val)
              }}
            >
              <SelectTrigger className="w-full h-10 border-neutral-200/80 rounded-xl font-bold text-sm bg-white focus:ring-emerald-500/20">
                <SelectValue placeholder="Select Main Category" />
              </SelectTrigger>
              <SelectContent className="rounded-xl shadow-lg border-neutral-200">
                {availableCategories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="font-semibold text-neutral-700">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Feed Subtype Selector */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-extrabold uppercase text-neutral-400">Select Feed Subtype</Label>
            <Select
              value={activeTarget && (activeTarget.category || 'Custom Target Profiles') === selectedCategory ? activeTarget.name : 'none'}
              onValueChange={(val) => {
                const tgt = targets.find((t) => t.name === val) || null
                setActiveTarget(tgt)
                if (tgt) {
                  toast.success(`Active target profile: ${tgt.name}`)
                }
              }}
            >
              <SelectTrigger className="w-full h-10 border-neutral-200/80 rounded-xl font-bold text-sm bg-white focus:ring-emerald-500/20">
                <SelectValue placeholder="Select feed subtype..." />
              </SelectTrigger>
              <SelectContent className="rounded-xl shadow-lg border-neutral-200">
                <SelectItem value="none" className="font-semibold text-neutral-500">Select feed subtype...</SelectItem>
                {targets.filter(t => (t.category || 'Custom Target Profiles') === selectedCategory).map((tgt) => (
                  <SelectItem key={tgt.name} value={tgt.name} className="font-semibold">
                    {tgt.name}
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
              Energy: {activeTarget.min_energy}{activeTarget.max_energy ? `–${activeTarget.max_energy}` : ''} kcal
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Protein: {activeTarget.min_cp}{activeTarget.max_cp ? `–${activeTarget.max_cp}` : ''}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Calcium: {activeTarget.min_calcium}%{activeTarget.max_calcium ? `–${activeTarget.max_calcium}%` : ''}
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Lysine: ≥{activeTarget.min_lysine}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Methionine: ≥{activeTarget.min_methionine}%
            </Badge>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
              Av. Phosphorus: ≥{activeTarget.min_avail_phos}%
            </Badge>
            {activeTarget.min_threonine && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Threonine: ≥{activeTarget.min_threonine}%
              </Badge>
            )}
            {activeTarget.min_methionine_cysteine && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Met+Cys: ≥{activeTarget.min_methionine_cysteine}%
              </Badge>
            )}
            {activeTarget.min_sodium && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Sodium: ≥{activeTarget.min_sodium}%
              </Badge>
            )}
            {activeTarget.min_chloride && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Chloride: ≥{activeTarget.min_chloride}%
              </Badge>
            )}
            {activeTarget.min_potassium && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Potassium: ≥{activeTarget.min_potassium}%
              </Badge>
            )}
            {activeTarget.min_linoleic_acid && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Linoleic Acid: ≥{activeTarget.min_linoleic_acid}%
              </Badge>
            )}
            {activeTarget.max_fibre && (
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                Max Fibre: ≤{activeTarget.max_fibre}%
              </Badge>
            )}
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

          {/* Dynamic calculations warnings alert banner */}
          {result && result.warnings && result.warnings.length > 0 && (
            <div className="p-4 bg-amber-50/75 border border-amber-200 rounded-2xl space-y-2 text-amber-800 text-xs font-semibold shadow-sm animate-fade-in">
              <div className="flex items-center gap-2 font-extrabold uppercase tracking-wide text-amber-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Nutritional & Safety Warnings</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 font-bold">
                {result.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {tourStep > 0 && tourStep < 3 ? (
            <div className="max-w-2xl mx-auto p-8 border border-neutral-200/80 bg-white rounded-3xl text-center space-y-6 shadow-sm my-6 animate-fade-in">
              <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto">
                <Sparkles className="h-8 w-8 text-emerald-600 animate-pulse" />
              </div>
              
              {tourStep === 1 ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-lg font-black text-neutral-800 tracking-tight">Onboarding Tour: Step 1 of 4</h3>
                    <p className="text-xs font-bold text-neutral-500 max-w-md mx-auto leading-relaxed">
                      Welcome to FeedFormulator! Before we optimize your feed recipe, please head over to the **Local Market Prices** tab to enter prices for your available raw materials.
                    </p>
                  </div>
                  <div className="pt-2">
                    <a href="/prices">
                      <Button
                        onClick={() => setTourStep(2)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-xs h-11 px-6 shadow-md shadow-emerald-500/10 hover:shadow hover:scale-[1.02] active:scale-[0.98] transition-all gap-1.5"
                      >
                        Go to Local Market Prices
                        <Sparkles className="h-3.5 w-3.5 text-white" />
                      </Button>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-lg font-black text-neutral-800 tracking-tight">Onboarding Tour: Step 2 of 4</h3>
                    <p className="text-xs font-bold text-neutral-500 max-w-md mx-auto leading-relaxed">
                      You are currently on Step 2. Please click the button below to reach the Local Market Prices page and enter the market rates for your raw materials.
                    </p>
                  </div>
                  <div className="pt-2">
                    <a href="/prices">
                      <Button
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-xs h-11 px-6 shadow-md shadow-emerald-500/10 hover:shadow hover:scale-[1.02] active:scale-[0.98] transition-all gap-1.5"
                      >
                        Open Local Market Prices Page
                      </Button>
                    </a>
                  </div>
                </div>
              )}
              
              <div className="text-[10px] text-neutral-400 font-bold border-t border-neutral-100 pt-4">
                Already know the flow?{' '}
                <button onClick={() => setTourStep(0)} className="text-emerald-600 hover:underline font-black">
                  Skip Tour & Show All
                </button>
              </div>
            </div>
          ) : isWorkspaceEmpty ? (
            <div className="p-8 bg-emerald-500/[0.02] border border-emerald-100/60 rounded-3xl text-center space-y-5 max-w-2xl mx-auto shadow-sm my-6">
              <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto">
                <Sparkles className="h-7 w-7 text-emerald-600 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-neutral-800 tracking-tight">Your Formulation Workspace is Empty</h3>
                <p className="text-xs font-semibold text-neutral-400 max-w-md mx-auto leading-relaxed">
                  Welcome to FeedFormulator! To create or optimize a feed mix, follow these simple steps:
                </p>
              </div>
              <ol className="text-xs text-neutral-600 font-bold text-left max-w-md mx-auto list-decimal space-y-3 pl-6 pr-4 py-2 border border-neutral-100 rounded-2xl bg-white shadow-inner">
                <li>Select your targeted flock breed profile and batch weight above.</li>
                <li>Go to the <a href="/prices" className="text-emerald-600 underline font-black">Local Market Prices</a> tab, review the list of available raw materials, and enter their local market rates.</li>
                <li>Once priced, those active materials will automatically appear here in your formulator workspace so you can adjust their weights or trigger the AI auto-optimizer!</li>
              </ol>
              <div className="pt-2">
                <a href="/prices">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-xs h-10 px-6 shrink-0 shadow-md shadow-emerald-500/10 hover:shadow hover:scale-[1.02] active:scale-[0.98] transition-all">
                    Go to Local Market Prices
                  </Button>
                </a>
              </div>
            </div>
          ) : (
            <>
              <IngredientAccordion
                ingredients={ingredients}
                quantities={quantities}
                prices={prices}
                inclusions={inclusions}
                onQuantityChange={setQuantity}
                requestedBatchKg={requestedBatchKg}
              />

              {/* Additives Block */}
              {pricedAdditives.length > 0 && (
                <AdditiveSection
                  additives={pricedAdditives}
                  onAdditiveChange={(index, updates) => {
                    const targetName = pricedAdditives[index].name
                    const absoluteIndex = additives.findIndex(a => a.name === targetName)
                    if (absoluteIndex !== -1) {
                      updateAdditive(absoluteIndex, updates)
                    }
                  }}
                  onRemoveRow={(index) => {
                    const targetName = pricedAdditives[index].name
                    const absoluteIndex = additives.findIndex(a => a.name === targetName)
                    if (absoluteIndex !== -1) {
                      updateAdditive(absoluteIndex, { quantity_kg: 0 })
                    }
                  }}
                />
              )}
            </>
          )}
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
          isFeasible={comparisonData.isFeasible}
          message={comparisonData.message}
          onApply={() => {
            const targetKey = activeTarget ? `${activeTarget.name}_${requestedBatchKg}_${JSON.stringify(prices)}` : ''
            lastOptimizedKeyRef.current = targetKey
            setQuantities(comparisonData.optimizedQuantities)
            setResult(comparisonData.optimizedResult)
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
