'use client'

import React, { useState, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Tags, Info, Copy, Check, Search, Sparkles } from 'lucide-react'

export default function PricesPage() {
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { 
    ingredients, 
    prices, 
    setPrice, 
    fixedCostPerTon, 
    setFixedCostPerTon,
    additives,
    updateAdditive,
    tourStep,
    setTourStep
  } = useStore()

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

  const categories = [
    { id: 'energy_grain', name: 'Energy Grains', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200' },
    { id: 'protein_source', name: 'Protein Sources', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { id: 'mineral', name: 'Minerals', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200' },
    { id: 'amino_acid', name: 'Amino Acids', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200' },
  ] as const

  const handlePriceChange = (id: string, val: string) => {
    let num = parseFloat(val) || 0
    if (num < 0) num = 0
    setPrice(id, num)
  }

  const handleFixedCostChange = (val: string) => {
    let num = parseFloat(val) || 0
    if (num < 0) num = 0
    setFixedCostPerTon(num)
  }

  const handleCopyPrices = () => {
    toast.success('Market prices synchronized with Formula Builder!', {
      icon: <Check className="h-4 w-4 text-emerald-600" />,
    })
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Tags className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold tracking-tight text-neutral-800">Local Market Prices</h2>
          </div>
          <p className="text-xs font-semibold text-neutral-400">
            Define local ₹/kg rates. All updates automatically apply to current formulas.
          </p>
        </div>

        <Button
          onClick={handleCopyPrices}
          variant="outline"
          size="sm"
          className="h-9 border-neutral-200/80 hover:bg-neutral-50 text-neutral-600 rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
        >
          <Copy className="h-3.5 w-3.5" />
          Sync with Builder
        </Button>
      </div>

      {/* Tour Step 2 Guide Banner */}
      {tourStep === 2 && (
        <div className="p-5 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl text-white shadow-lg space-y-3.5 border border-emerald-400/20 animate-fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-300 animate-pulse" />
            <h3 className="text-xs font-black tracking-wider uppercase">Onboarding Tour: Step 2 of 4</h3>
          </div>
          <p className="text-xs font-bold leading-normal text-emerald-50">
            Please search for raw materials (e.g. Maize, Soya Bean Meal, Salt) and enter their market price per kg.
            Once you have priced your active ingredients (enter at least 5 prices to optimize), click the button below to proceed to the Formula Builder.
          </p>
          <div className="pt-1 flex items-center gap-3">
            <a href="/formula">
              <Button
                onClick={() => setTourStep(3)}
                className="bg-white hover:bg-neutral-50 text-emerald-700 font-extrabold text-xs h-9 px-5 rounded-xl gap-1.5 shadow"
              >
                Proceed to Formula Builder
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              </Button>
            </a>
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

      {/* Fixed Processing Cost Settings Card */}
      <Card className="border-neutral-200/80 shadow-sm overflow-hidden bg-white">
        <CardContent className="p-5 flex flex-col md:flex-row md:items-center gap-6">
          <div className="space-y-2 max-w-xl">
            <Label htmlFor="fixed-cost" className="text-xs font-extrabold uppercase text-neutral-400 tracking-wider">
              Fixed Processing Cost per Ton (₹)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="fixed-cost"
                type="number"
                min={0}
                value={fixedCostPerTon || ''}
                onChange={(e) => handleFixedCostChange(e.target.value)}
                className="h-10 w-32 font-bold text-sm rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
              />
              <span className="text-sm font-semibold text-neutral-500">₹ / ton</span>
            </div>
          </div>

          <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 flex items-start gap-2.5 text-xs text-emerald-800 font-semibold leading-relaxed max-w-md">
            <Info className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Includes grinding, labour, unloading, and equipment utility costs.
              This fee scales proportionally based on batch size (Default: ₹680/ton).
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Search Input Bar Card */}
      <div className="flex items-center gap-3 p-4 bg-white border border-neutral-200/80 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
        <Search className="h-5 w-5 text-neutral-400 shrink-0" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search ingredients or additives by name..."
          className="h-10 text-sm font-semibold border-none focus-visible:ring-0 p-0 placeholder-neutral-400 bg-transparent flex-1 focus-visible:outline-none"
        />
        {searchQuery && (
          <Button
            onClick={() => setSearchQuery('')}
            variant="ghost"
            size="sm"
            className="h-8 rounded-lg text-neutral-400 hover:text-neutral-600 font-bold px-2.5 text-xs bg-neutral-50"
          >
            Clear
          </Button>
        )}
      </div>

      {/* Ingredient Prices Tables Grouped by Category */}
      <div className="space-y-6">
        {categories.map((cat) => {
          const catIngredients = ingredients.filter((ing) => 
            ing.category === cat.id && 
            ing.name.toLowerCase().includes(searchQuery.toLowerCase())
          )

          if (catIngredients.length === 0) return null

          return (
            <div
              key={cat.id}
              className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden shadow-sm"
            >
              {/* Category Sticky Header */}
              <div className="px-6 py-3.5 bg-neutral-50/50 border-b border-neutral-100 flex items-center justify-between">
                <span className="text-xs font-extrabold text-neutral-500 uppercase tracking-wider">
                  {cat.name}
                </span>
                <Badge variant="outline" className={`text-[10px] font-bold py-0.5 rounded-full ${cat.badgeColor}`}>
                  {catIngredients.length} Items
                </Badge>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-neutral-50/10">
                    <TableRow>
                      <TableHead className="font-extrabold text-neutral-500 text-xs px-6 py-3">Ingredient</TableHead>
                      <TableHead className="font-extrabold text-neutral-500 text-xs py-3 w-48 text-center">Market Rate</TableHead>
                      <TableHead className="font-extrabold text-neutral-500 text-xs py-3 text-right pr-6 w-48">Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-neutral-100 text-sm">
                    {catIngredients.map((ing) => {
                      const price = prices[ing.id] !== undefined ? prices[ing.id] : 0

                      return (
                        <TableRow key={ing.id} className="hover:bg-neutral-50/20">
                          <TableCell className="px-6 py-3 font-semibold text-neutral-800">
                            {ing.name}
                          </TableCell>
                          <TableCell className="py-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <span className="text-neutral-400 font-bold">₹</span>
                              <Input
                                type="number"
                                min={0}
                                step={0.1}
                                value={price || ''}
                                onChange={(e) => handlePriceChange(ing.id, e.target.value)}
                                placeholder="0.00"
                                className="h-9 w-28 text-center font-bold text-sm rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-right pr-6 py-3 text-neutral-400 font-bold text-xs">
                            per kg
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )
        })}
      </div>
 
      {/* Additives, Medicines & Salts Price Table */}
      {(() => {
        const filteredAdditives = additives.filter((add) => 
          add.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
        
        if (filteredAdditives.length === 0) return null

        return (
          <div className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 py-3.5 bg-neutral-50/50 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-xs font-extrabold text-neutral-500 uppercase tracking-wider">
                Additives, Medicines & Salts
              </span>
              <Badge variant="outline" className="text-[10px] font-bold py-0.5 rounded-full bg-purple-50 text-purple-700 border-purple-200">
                {filteredAdditives.length} Items
              </Badge>
            </div>
 
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-neutral-50/10">
                  <TableRow>
                    <TableHead className="font-extrabold text-neutral-500 text-xs px-6 py-3">Additive/Medicine</TableHead>
                    <TableHead className="font-extrabold text-neutral-500 text-xs py-3 w-48 text-center">Market Rate</TableHead>
                    <TableHead className="font-extrabold text-neutral-500 text-xs py-3 text-right pr-6 w-48">Unit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-neutral-100 text-sm">
                  {additives.map((add, idx) => {
                    // Only render if it matches query (we must preserve index for store mapping!)
                    if (!add.name.toLowerCase().includes(searchQuery.toLowerCase())) return null

                    return (
                      <TableRow key={add.name} className="hover:bg-neutral-50/20 animate-fade-in">
                        <TableCell className="px-6 py-3 font-semibold text-neutral-800">
                          {add.name}
                        </TableCell>
                        <TableCell className="py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <span className="text-neutral-400 font-bold">₹</span>
                            <Input
                              type="number"
                              min={0}
                              step={0.1}
                              value={add.price_per_kg || ''}
                              onChange={(e) => {
                                let num = parseFloat(e.target.value) || 0
                                if (num < 0) num = 0
                                updateAdditive(idx, { price_per_kg: num })
                              }}
                              placeholder="0.00"
                              className="h-9 w-28 text-center font-bold text-sm rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6 py-3 text-neutral-400 font-bold text-xs">
                          per kg
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )
      })()}

      {/* Empty Search Results Card */}
      {ingredients.filter(ing => ing.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 &&
       additives.filter(add => add.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
         <div className="p-12 text-center border border-neutral-200/80 bg-white rounded-2xl shadow-sm space-y-3">
           <Info className="h-8 w-8 text-neutral-300 mx-auto animate-pulse" />
           <h3 className="text-sm font-extrabold text-neutral-800 tracking-tight">No Matching Materials Found</h3>
           <p className="text-xs font-semibold text-neutral-400 leading-normal max-w-sm mx-auto">
             We couldn't find anything matching "{searchQuery}". Check your spelling or try keywords like "Maize", "Soya", or "Salt".
           </p>
         </div>
      )}
    </div>
  )
}
