import React from 'react'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Ingredient } from '@/lib/types'
import { useStore } from '@/lib/store'
import { toast } from 'sonner'

interface IngredientAccordionProps {
  ingredients: Ingredient[]
  quantities: Record<string, number>
  prices: Record<string, number>
  onQuantityChange: (id: string, qty: number) => void
  onPriceChange: (id: string, price: number) => void
  requestedBatchKg: number
}

export default function IngredientAccordion({
  ingredients,
  quantities,
  prices,
  onQuantityChange,
  onPriceChange,
  requestedBatchKg,
}: IngredientAccordionProps) {
  const categories = [
    { id: 'energy_grain', name: 'Energy Grains', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200' },
    { id: 'protein_source', name: 'Protein Sources', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { id: 'mineral', name: 'Minerals', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200' },
    { id: 'amino_acid', name: 'Amino Acids', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200' },
  ] as const

  const handleQtyChangeLocal = (id: string, val: string) => {
    let num = parseFloat(val) || 0
    if (num < 0) num = 0
    if (num > 999) {
      num = 999
      toast.warning('Max 999 kg per ingredient', {
        id: `max-clamp-${id}`,
      })
    }
    onQuantityChange(id, num)
  }

  const handlePriceChangeLocal = (id: string, val: string) => {
    let num = parseFloat(val) || 0
    if (num < 0) num = 0
    onPriceChange(id, num)
  }

  return (
    <Accordion defaultValue={['energy_grain', 'protein_source']} className="space-y-4">
      {categories.map((cat) => {
        const catIngredients = ingredients.filter((i) => i.category === cat.id)
        
        // Compute active counts and cost contributions
        const activeCount = catIngredients.filter((i) => (quantities[i.id] || 0) > 0).length
        const totalCostContribution = catIngredients.reduce((sum, ing) => {
          const qty = quantities[ing.id] || 0
          const price = prices[ing.id] !== undefined ? prices[ing.id] : 0
          return sum + qty * price
        }, 0)

        return (
          <AccordionItem
            key={cat.id}
            value={cat.id}
            className="border border-neutral-200/80 rounded-2xl overflow-hidden bg-white shadow-sm"
          >
            <AccordionTrigger className="hover:no-underline px-6 py-4 bg-neutral-50/50 hover:bg-neutral-50 border-b border-neutral-100 transition-colors">
              <div className="flex items-center justify-between w-full pr-4 text-sm font-bold text-neutral-800">
                <div className="flex items-center gap-3">
                  <span>{cat.name}</span>
                  {activeCount > 0 && (
                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200 text-[10px] px-2 py-0.5 rounded-full shrink-0">
                      {activeCount} Active
                    </Badge>
                  )}
                </div>
                <span className="text-neutral-500 font-extrabold">
                  ₹{totalCostContribution.toFixed(2)}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 py-2 divide-y divide-neutral-100">
              {catIngredients.map((ing) => {
                const qty = quantities[ing.id] || 0
                const price = prices[ing.id] !== undefined ? prices[ing.id] : 0
                const cost = qty * price
                const cpPct = ing.cp_pct
                const unitProteinCost = cpPct > 0 ? price / cpPct : null
                const barWidth = Math.min(100, (qty / requestedBatchKg) * 100)

                return (
                  <div key={ing.id} className="py-4 relative group">
                    {/* Background Quantity Guide Bar */}
                    {qty > 0 && (
                      <div 
                        className="absolute inset-y-0 left-0 bg-emerald-500/[0.03] transition-all duration-300 pointer-events-none rounded-r-lg"
                        style={{ width: `${barWidth}%` }}
                      />
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                      {/* Name & Badge */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-neutral-800 truncate">{ing.name}</span>
                          <span className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border ${cat.badgeColor}`}>
                            {ing.category.split('_')[0]}
                          </span>
                        </div>
                        {unitProteinCost !== null && (
                          <div className="text-[10px] text-neutral-400 font-semibold mt-1">
                            Protein efficiency: <span className="text-neutral-600 font-bold">₹{unitProteinCost.toFixed(2)}/CP%</span>
                          </div>
                        )}
                      </div>

                      {/* Inputs & Outputs */}
                      <div className="flex items-center gap-4 shrink-0">
                        {/* Qty Input */}
                        <div className="flex flex-col items-start gap-1">
                          <label className="text-[10px] text-neutral-400 font-extrabold uppercase">Quantity (kg)</label>
                          <Input
                            type="number"
                            min={0}
                            max={999}
                            step={1}
                            value={qty || ''}
                            onChange={(e) => handleQtyChangeLocal(ing.id, e.target.value)}
                            placeholder="0"
                            className="h-9 w-20 text-center font-bold text-sm rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20"
                          />
                        </div>

                        {/* Price Input */}
                        <div className="flex flex-col items-start gap-1">
                          <label className="text-[10px] text-neutral-400 font-extrabold uppercase">Price (₹/kg)</label>
                          <Input
                            type="number"
                            min={0}
                            step={0.1}
                            value={price || ''}
                            onChange={(e) => handlePriceChangeLocal(ing.id, e.target.value)}
                            placeholder="0.0"
                            className="h-9 w-20 text-center font-bold text-sm rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20"
                          />
                        </div>

                        {/* Total Cost Display */}
                        <div className="flex flex-col items-end gap-1 w-20">
                          <span className="text-[10px] text-neutral-400 font-extrabold uppercase">Total Cost</span>
                          <span className="text-sm font-extrabold text-neutral-700 h-9 flex items-center">
                            ₹{cost.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
