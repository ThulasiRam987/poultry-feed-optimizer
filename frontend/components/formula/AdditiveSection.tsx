'use client'

import React from 'react'
import { Trash } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Additive } from '@/lib/types'

interface AdditiveSectionProps {
  additives: Additive[]
  onAdditiveChange: (index: number, updates: Partial<Additive>) => void
  onRemoveRow: (index: number) => void
}

export default function AdditiveSection({
  additives,
  onAdditiveChange,
  onRemoveRow,
}: AdditiveSectionProps) {

  const handleQtyChange = (index: number, val: string) => {
    let num = parseFloat(val) || 0
    if (num < 0) num = 0
    onAdditiveChange(index, { quantity_kg: num })
  }

  return (
    <div className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-6 py-4 bg-neutral-50/50 border-b border-neutral-100 flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-neutral-800 uppercase tracking-wider">
          Additives, Medicines & Salts
        </h3>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-neutral-50/20">
            <TableRow>
              <TableHead className="font-extrabold text-neutral-500 text-xs px-6 py-3">Additive Name</TableHead>
              <TableHead className="font-extrabold text-neutral-500 text-xs text-center w-28 py-3">Price (₹/kg)</TableHead>
              <TableHead className="font-extrabold text-neutral-500 text-xs text-center w-28 py-3">Quantity (kg)</TableHead>
              <TableHead className="font-extrabold text-neutral-500 text-xs text-right w-28 py-3">Cost</TableHead>
              <TableHead className="w-12 py-3"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-neutral-100 text-sm">
            {additives.map((add, index) => {
              const cost = add.quantity_kg * add.price_per_kg

              return (
                <TableRow key={add.name} className="hover:bg-neutral-50/30 animate-fade-in">
                  <TableCell className="px-6 py-3 font-semibold text-neutral-800">
                    {add.name}
                  </TableCell>
                  <TableCell className="py-3 text-center font-bold text-neutral-600">
                    ₹{add.price_per_kg.toFixed(2)}
                  </TableCell>
                  <TableCell className="py-3">
                    <Input
                      type="number"
                      min={0}
                      value={add.quantity_kg || ''}
                      onChange={(e) => handleQtyChange(index, e.target.value)}
                      placeholder="0"
                      className="h-9 text-center font-bold text-sm rounded-lg border-neutral-200 focus-visible:ring-emerald-500/20 w-28 mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-right py-3 font-black text-emerald-600">
                    ₹{cost.toFixed(2)}
                  </TableCell>
                  <TableCell className="py-3 pr-6 text-center">
                    <button
                      onClick={() => onRemoveRow(index)}
                      className="text-neutral-400 hover:text-red-500 transition-colors p-1"
                      title="Clear quantity"
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
