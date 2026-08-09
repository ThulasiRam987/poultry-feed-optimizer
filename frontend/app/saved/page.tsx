'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { SavedFormula } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { 
  BookMarked, 
  Trash2, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Play, 
  Calendar, 
  Weight, 
  CircleDollarSign,
  FileText,
  AlertCircle
} from 'lucide-react'

export default function SavedFormulasPage() {
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  // Zustand State
  const { 
    savedFormulas, 
    deleteFormula, 
    clearAllSavedFormulas,
    setQuantities,
    setAdditives,
    targets,
    setActiveTarget,
    setResult
  } = useStore()

  // Local UI State
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const [isClearAllDialogOpen, setIsClearAllDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SavedFormula | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-neutral-200 rounded-xl w-1/3" />
        <div className="h-64 bg-neutral-200 rounded-2xl" />
      </div>
    )
  }

  // Toggle card expansion
  const toggleExpand = (id: string) => {
    setExpandedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  // Load snapshot into workspace
  const handleLoadFormula = (formula: SavedFormula) => {
    // Restore raw quantities
    setQuantities(formula.quantities)
    
    // Restore additives list
    setAdditives(formula.additives)
    
    // Restore prices record
    useStore.setState({ prices: formula.prices })

    // Restore inclusion bounds (may be absent in older saved formulas)
    useStore.setState({ inclusions: formula.inclusions ?? {} })
    
    // Find and restore target
    const target = targets.find(t => t.name === formula.targetName) || null
    setActiveTarget(target)
    
    // Set calculation result
    setResult(formula.result)

    toast.success(`Formula "${formula.name}" loaded successfully into your active builder!`, {
      description: 'Redirecting you to the Formula Builder...',
      icon: <Sparkles className="h-4 w-4 text-emerald-600" />
    })

    router.push('/formula')
  }

  // Delete single formula
  const confirmDeleteSingle = () => {
    if (!deleteTarget) return
    deleteFormula(deleteTarget.id)
    toast.success(`Deleted snapshot "${deleteTarget.name}"`)
    setDeleteTarget(null)
  }

  // Clear all formulas
  const handleConfirmClearAll = () => {
    clearAllSavedFormulas()
    toast.success('Successfully cleared all saved snapshots!')
    setIsClearAllDialogOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold tracking-tight text-neutral-800">Saved Feed Formulas</h2>
          </div>
          <p className="text-xs font-semibold text-neutral-400">
            Compare snapshots, analyze past ingredient recipes, and load formulations back to the builder workspace.
          </p>
        </div>

        {savedFormulas.length > 0 && (
          <Button
            onClick={() => setIsClearAllDialogOpen(true)}
            variant="outline"
            size="sm"
            className="h-9 border-red-200 hover:bg-red-50 hover:text-red-700 text-neutral-500 rounded-xl gap-1.5 font-bold text-xs shadow-sm"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All Snapshots
          </Button>
        )}
      </div>

      {/* Empty State Banner */}
      {savedFormulas.length === 0 ? (
        <div className="p-12 text-center bg-white border border-neutral-200/80 rounded-3xl shadow-sm flex flex-col items-center justify-center space-y-4 max-w-2xl mx-auto mt-6">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-full animate-bounce">
            <BookMarked className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-extrabold text-neutral-800">No Saved Formula Snapshots</h3>
            <p className="text-xs font-semibold text-neutral-400 max-w-sm">
              You haven't saved any poultry feed mixtures yet. Build a formulation in the builder, click the "Save Formula" button, and they will display here!
            </p>
          </div>
          <Button
            onClick={() => router.push('/formula')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9.5 px-5 rounded-xl gap-1.5 border-none shadow-sm shadow-emerald-600/10"
          >
            Go to Formula Builder
            <Play className="h-3.5 w-3.5 fill-current" />
          </Button>
        </div>
      ) : (
        /* List of Saved snapshots */
        <div className="space-y-4">
          {savedFormulas.map((formula) => {
            const isExpanded = expandedIds.includes(formula.id)
            const formattedDate = new Date(formula.savedAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })

            // Calculate active ingredients count
            const activeIngCount = Object.values(formula.quantities).filter(q => q > 0).length
            const activeAddCount = formula.additives.filter(a => a.quantity_kg > 0).length

            return (
              <div 
                key={formula.id}
                className={`bg-white border transition-all duration-300 rounded-2xl shadow-sm overflow-hidden ${
                  isExpanded ? 'border-neutral-300 ring-1 ring-neutral-200' : 'border-neutral-200/80 hover:border-neutral-300'
                }`}
              >
                {/* Collapsed Header */}
                <div 
                  onClick={() => toggleExpand(formula.id)}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none hover:bg-neutral-50/20"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-neutral-100 text-neutral-500 mt-0.5">
                      <FileText className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-neutral-800 group-hover:text-emerald-600">
                        {formula.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-neutral-400 font-semibold">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formattedDate}
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-neutral-300 hidden sm:inline-block" />
                        <span>
                          Target: {formula.targetName ? (
                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-bold text-[10px] py-0 px-2 rounded-full">
                              {formula.targetName}
                            </Badge>
                          ) : (
                            <span className="italic text-neutral-400 font-medium">None</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Summary Metrics */}
                  <div className="flex items-center gap-6 self-start md:self-auto pl-10 md:pl-0">
                    <div className="text-left md:text-right space-y-0.5">
                      <span className="text-[10px] uppercase font-extrabold tracking-wider text-neutral-400">Total Batch</span>
                      <p className="font-extrabold text-sm text-neutral-800 flex items-center gap-1">
                        <Weight className="h-4 w-4 text-neutral-400 shrink-0" />
                        {(formula.result.total_batch_kg || 0).toLocaleString()} kg
                      </p>
                    </div>

                    <div className="text-left md:text-right space-y-0.5">
                      <span className="text-[10px] uppercase font-extrabold tracking-wider text-neutral-400">Feed Cost</span>
                      <p className="font-extrabold text-sm text-neutral-800 flex items-center gap-0.5">
                        <CircleDollarSign className="h-4 w-4 text-emerald-600 shrink-0" />
                        ₹{formula.result.cost_per_kg.toFixed(2)}/kg
                      </p>
                    </div>

                    {/* Chevron Expansion Indicators */}
                    <div className="p-1.5 rounded-lg border border-neutral-100 bg-neutral-50/50 text-neutral-400 ml-2">
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-neutral-600" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Detail Panel */}
                {isExpanded && (
                  <div className="border-t border-neutral-100 bg-neutral-50/20 p-5 space-y-6 animate-slide-down">
                    
                    {/* Costing Breakdowns Header Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-white p-3.5 rounded-xl border border-neutral-200/60 text-center">
                        <span className="text-[10px] font-extrabold uppercase text-neutral-400">Ingredient Cost</span>
                        <p className="text-base font-extrabold text-neutral-800 mt-1">₹{(formula.result.ingredient_cost_total || 0).toFixed(2)}</p>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-neutral-200/60 text-center">
                        <span className="text-[10px] font-extrabold uppercase text-neutral-400">Additive Cost</span>
                        <p className="text-base font-extrabold text-neutral-800 mt-1">₹{(formula.result.additive_cost_total || 0).toFixed(2)}</p>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-neutral-200/60 text-center">
                        <span className="text-[10px] font-extrabold uppercase text-neutral-400">Processing Fees</span>
                        <p className="text-base font-extrabold text-neutral-800 mt-1">₹{(formula.result.fixed_cost || 0).toFixed(2)}</p>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-neutral-200/60 text-center bg-emerald-50/25 border-emerald-100">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-600">Total Batch Cost</span>
                        <p className="text-base font-extrabold text-emerald-800 mt-1">₹{(formula.result.total_cost || 0).toFixed(2)}</p>
                      </div>
                    </div>

                    {/* Breakdown of ingredients/additives vs nutritional profile */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* Ingredient list */}
                      <div className="lg:col-span-2 space-y-4">
                        <div className="bg-white border border-neutral-200/80 rounded-xl overflow-hidden shadow-sm">
                          <div className="px-4 py-2.5 bg-neutral-50/50 border-b border-neutral-100 flex items-center justify-between">
                            <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Feed Recipe Ingredients</span>
                            <Badge className="bg-emerald-50 text-emerald-700 font-extrabold text-[9px]">{activeIngCount} Items</Badge>
                          </div>
                          
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 px-4">Ingredient Name</TableHead>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-28">Quantity</TableHead>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-24">Price/kg</TableHead>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-24">Min Incl.</TableHead>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-24">Max Incl.</TableHead>
                                <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-right w-28 pr-4">Total Cost</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody className="text-xs divide-y divide-neutral-50 font-semibold text-neutral-800">
                              {formula.result.ingredient_details.map((ing) => {
                                const proportion = ((ing.quantity_kg / formula.result.total_batch_kg) * 100).toFixed(1)
                                const incl = formula.inclusions?.[ing.ingredient_id]
                                return (
                                  <TableRow key={ing.ingredient_id}>
                                    <TableCell className="px-4 py-2.5">{ing.name}</TableCell>
                                    <TableCell className="py-2.5 text-center font-bold">
                                      {ing.quantity_kg.toFixed(1)} kg <span className="text-[10px] text-neutral-400 font-medium">({proportion}%)</span>
                                    </TableCell>
                                    <TableCell className="py-2.5 text-center text-neutral-400">₹{ing.price_per_kg.toFixed(1)}</TableCell>
                                    <TableCell className="py-2.5 text-center">
                                      {incl && incl.min_kg > 0
                                        ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">{incl.min_kg} kg</span>
                                        : <span className="text-neutral-300 text-[10px]">—</span>
                                      }
                                    </TableCell>
                                    <TableCell className="py-2.5 text-center">
                                      {incl && incl.max_kg > 0
                                        ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">{incl.max_kg} kg</span>
                                        : <span className="text-neutral-300 text-[10px]">—</span>
                                      }
                                    </TableCell>
                                    <TableCell className="py-2.5 text-right pr-4 text-neutral-700">₹{ing.cost.toFixed(2)}</TableCell>
                                  </TableRow>
                                )
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        {/* Additives list if any */}
                        {activeAddCount > 0 && (
                          <div className="bg-white border border-neutral-200/80 rounded-xl overflow-hidden shadow-sm">
                            <div className="px-4 py-2.5 bg-neutral-50/50 border-b border-neutral-100 flex items-center justify-between">
                              <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Feed Recipe Additives</span>
                              <Badge className="bg-amber-50 text-amber-700 font-extrabold text-[9px]">{activeAddCount} Items</Badge>
                            </div>
                            
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 px-4">Additive Name</TableHead>
                                  <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-28">Quantity</TableHead>
                                  <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-center w-24">Price/kg</TableHead>
                                  <TableHead className="font-extrabold text-[10px] text-neutral-400 uppercase h-9 text-right w-28 pr-4">Total Cost</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody className="text-xs divide-y divide-neutral-50 font-semibold text-neutral-800">
                                {formula.additives.filter(a => a.quantity_kg > 0).map((add, idx) => (
                                  <TableRow key={idx}>
                                    <TableCell className="px-4 py-2.5">{add.name}</TableCell>
                                    <TableCell className="py-2.5 text-center font-bold">{add.quantity_kg.toFixed(2)} kg</TableCell>
                                    <TableCell className="py-2.5 text-center text-neutral-400">₹{add.price_per_kg.toFixed(1)}</TableCell>
                                    <TableCell className="py-2.5 text-right pr-4 text-neutral-700">₹{(add.quantity_kg * add.price_per_kg).toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>

                      {/* Nutrient Achievements List */}
                      <div className="lg:col-span-1 space-y-4">
                        <div className="bg-white border border-neutral-200/80 rounded-xl overflow-hidden shadow-sm p-4">
                          <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-3.5">
                            Nutritional Analysis
                          </span>

                          <div className="space-y-3.5 text-xs font-semibold text-neutral-700">
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Energy</span>
                              <span className="font-bold text-neutral-800">{formula.result.energy_kcal_per_kg.toFixed(0)} kcal/kg</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Crude Protein (CP)</span>
                              <span className="font-bold text-neutral-800">{formula.result.cp_pct.toFixed(2)}%</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Crude Fat</span>
                              <span className="font-bold text-neutral-800">{formula.result.fat_pct.toFixed(2)}%</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Crude Fibre</span>
                              <span className="font-bold text-neutral-800">{formula.result.fibre_pct.toFixed(2)}%</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Calcium</span>
                              <span className="font-bold text-neutral-800">{formula.result.calcium_pct.toFixed(3)}%</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Lysine</span>
                              <span className="font-bold text-neutral-800">{formula.result.lysine_pct.toFixed(3)}%</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-neutral-50 pb-2">
                              <span>Methionine</span>
                              <span className="font-bold text-neutral-800">{formula.result.methionine_pct.toFixed(3)}%</span>
                            </div>
                            <div className="flex items-center justify-between pb-1">
                              <span>Av. Phosphorus</span>
                              <span className="font-bold text-neutral-800">{formula.result.avail_phos_pct.toFixed(3)}%</span>
                            </div>
                          </div>
                        </div>

                        {/* Warnings banner in this saved snapshot if any */}
                        {formula.result.warnings && formula.result.warnings.length > 0 && (
                          <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl space-y-1">
                            <div className="flex items-center gap-1.5 text-xs text-amber-800 font-extrabold uppercase">
                              <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                              Nutrient Warnings
                            </div>
                            <ul className="list-disc pl-4 text-[10px] text-amber-700 font-semibold leading-relaxed">
                              {formula.result.warnings.map((w, idx) => (
                                <li key={idx}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Actions block inside expanded area */}
                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => handleLoadFormula(formula)}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9.5 rounded-xl gap-1.5 shadow-sm shadow-emerald-600/10 border-none"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Load Formulation Workspace
                          </Button>
                          <Button
                            onClick={() => setDeleteTarget(formula)}
                            variant="outline"
                            className="bg-white border-red-200 hover:bg-red-50 text-red-600 rounded-xl px-3 h-9.5 shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Clear All Confirmation Dialog */}
      <Dialog open={isClearAllDialogOpen} onOpenChange={setIsClearAllDialogOpen}>
        <DialogContent className="rounded-2xl max-w-sm border-neutral-200 bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Clear All Saved Formulas?
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500 mt-1">
              This will permanently delete all your feed recipe snapshots from local storage. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              onClick={() => setIsClearAllDialogOpen(false)}
              variant="outline"
              className="rounded-xl border-neutral-200/80 font-bold text-neutral-500 hover:bg-neutral-50"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmClearAll}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold border-none"
            >
              Confirm Clear All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single Delete Confirmation Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="rounded-2xl max-w-sm border-neutral-200 bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Delete "{deleteTarget?.name}"?
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500 mt-1">
              Are you sure you want to delete this formula recipe snapshot? This action is permanent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              onClick={() => setDeleteTarget(null)}
              variant="outline"
              className="rounded-xl border-neutral-200/80 font-bold text-neutral-500 hover:bg-neutral-50"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDeleteSingle}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold border-none"
            >
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
