'use client'

import React, { useState, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { Ingredient } from '@/lib/types'
import { DEFAULT_INGREDIENTS } from '@/lib/ingredients-data'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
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
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Wheat, Plus, RotateCcw, Trash2, Search, SlidersHorizontal, Info } from 'lucide-react'

export default function IngredientsPage() {
  const [mounted, setMounted] = useState(false)
  
  // Zustand State
  const { 
    ingredients, 
    updateIngredient, 
    addIngredient, 
    removeIngredient,
    quantities,
    setQuantity
  } = useStore()

  // Local UI State
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)

  // New Ingredient Form State
  const [newIngName, setNewIngName] = useState('')
  const [newIngCategory, setNewIngCategory] = useState<Ingredient['category']>('energy_grain')
  const [newIngEnergy, setNewIngEnergy] = useState('3000')
  const [newIngCP, setNewIngCP] = useState('10')
  const [newIngFat, setNewIngFat] = useState('3')
  const [newIngFibre, setNewIngFibre] = useState('2')
  const [newIngCalcium, setNewIngCalcium] = useState('0.1')
  const [newIngLysine, setNewIngLysine] = useState('0.2')
  const [newIngMethionine, setNewIngMethionine] = useState('0.1')
  const [newIngAvailPhos, setNewIngAvailPhos] = useState('0.1')

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-neutral-200 rounded-xl w-1/3" />
        <div className="h-96 bg-neutral-200 rounded-2xl" />
      </div>
    )
  }

  // Categories helper mapping
  const categoryMap = {
    energy_grain: { name: 'Energy Grain', color: 'bg-blue-50 text-blue-700 border-blue-150' },
    protein_source: { name: 'Protein Source', color: 'bg-emerald-50 text-emerald-700 border-emerald-150' },
    mineral: { name: 'Mineral', color: 'bg-amber-50 text-amber-700 border-amber-150' },
    amino_acid: { name: 'Amino Acid', color: 'bg-purple-50 text-purple-700 border-purple-150' },
  } as const

  // Inline value change handlers
  const handleValChange = (id: string, field: keyof Omit<Ingredient, 'id' | 'name' | 'category'>, val: string) => {
    let num = parseFloat(val)
    if (isNaN(num)) num = 0
    if (num < 0) num = 0
    
    // Clamp percentages to 100, except amino acids which could occasionally represent pure sources (up to 100)
    if (field !== 'energy_kcal' && num > 100) {
      num = 100
    }
    // Clamp energy to 10,000
    if (field === 'energy_kcal' && num > 10000) {
      num = 10000
    }

    updateIngredient(id, { [field]: num })
  }

  // Name change handler
  const handleNameChange = (id: string, val: string) => {
    updateIngredient(id, { name: val.trim() || id })
  }

  // Filter & Search logic
  const filteredIngredients = ingredients.filter(ing => {
    const matchesSearch = ing.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || ing.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Handle Add Ingredient
  const handleAddIngredientSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newIngName.trim()) {
      toast.error('Ingredient name is required')
      return
    }

    const id = newIngName.toLowerCase().replace(/[^a-z0-9]/g, '_')
    
    // Check for duplicate ID
    if (ingredients.some(ing => ing.id === id)) {
      toast.error('An ingredient with this name or ID already exists.')
      return
    }

    const ing: Ingredient = {
      id,
      name: newIngName.trim(),
      category: newIngCategory,
      energy_kcal: parseFloat(newIngEnergy) || 0,
      cp_pct: parseFloat(newIngCP) || 0,
      fat_pct: parseFloat(newIngFat) || 0,
      fibre_pct: parseFloat(newIngFibre) || 0,
      calcium_pct: parseFloat(newIngCalcium) || 0,
      lysine_pct: parseFloat(newIngLysine) || 0,
      methionine_pct: parseFloat(newIngMethionine) || 0,
      avail_phos_pct: parseFloat(newIngAvailPhos) || 0,
      threonine_pct: 0.0,
      methionine_cysteine_pct: 0.0,
      sodium_pct: 0.0,
      chloride_pct: 0.0,
      potassium_pct: 0.0,
      linoleic_acid_pct: 0.0,
      aflatoxin_b1_ppb: 0.0,
      free_gossypol_ppm: 0.0,
      hydrocyanic_acid_ppm: 0.0,
    }

    addIngredient(ing)
    toast.success(`"${ing.name}" added successfully!`)
    
    // Reset form
    setNewIngName('')
    setNewIngCategory('energy_grain')
    setNewIngEnergy('3000')
    setNewIngCP('10')
    setNewIngFat('3')
    setNewIngFibre('2')
    setNewIngCalcium('0.1')
    setNewIngLysine('0.2')
    setNewIngMethionine('0.1')
    setNewIngAvailPhos('0.1')
    
    setIsAddDialogOpen(false)
  }

  // Confirm delete
  const confirmDeleteIngredient = () => {
    if (!deleteTarget) return
    removeIngredient(deleteTarget.id)
    
    // If the quantity was active in the builder, clear it
    if (quantities[deleteTarget.id] !== undefined) {
      setQuantity(deleteTarget.id, 0)
    }

    toast.success(`Removed "${deleteTarget.name}"`)
    setDeleteTarget(null)
  }

  // Confirm reset ingredients to defaults
  const handleResetIngredients = () => {
    // Preserve custom ingredients that users added? Or wipe back to default?
    // "Reset to defaults" button showing confirmation to restore standard raw lists.
    // Let's set only the ingredients back to standard DEFAULT_INGREDIENTS.
    useStore.setState({ ingredients: DEFAULT_INGREDIENTS })
    toast.success('Restored default ingredient list!')
    setIsResetConfirmOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Wheat className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold tracking-tight text-neutral-800">Raw Material Database</h2>
          </div>
          <p className="text-xs font-semibold text-neutral-400">
            Edit nutritional values inline. Changes reflect instantly inside calculations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            onClick={() => setIsResetConfirmOpen(true)}
            variant="outline"
            size="sm"
            className="h-9 border-neutral-200/80 hover:bg-neutral-50 text-neutral-600 rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Defaults
          </Button>

          <Button
            onClick={() => setIsAddDialogOpen(true)}
            size="sm"
            className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Ingredient
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-4 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            type="text"
            placeholder="Search ingredients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10 w-full font-semibold text-sm rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
          />
        </div>

        {/* Categories Filtering tabs */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              selectedCategory === 'all'
                ? 'bg-neutral-800 border-neutral-800 text-white shadow-sm'
                : 'bg-white border-neutral-200 text-neutral-500 hover:bg-neutral-50'
            }`}
          >
            All Categories
          </button>
          {Object.entries(categoryMap).map(([key, value]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                selectedCategory === key
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                  : 'bg-white border-neutral-200 text-neutral-500 hover:bg-neutral-50'
              }`}
            >
              {value.name}s
            </button>
          ))}
        </div>
      </div>

      {/* Database Table Card */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-[1100px]">
            <TableHeader className="bg-neutral-50/50">
              <TableRow>
                <TableHead className="font-extrabold text-neutral-500 text-xs px-6 py-3.5 w-48">Ingredient Name</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 w-36">Category</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-24">Energy (kcal/kg)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">CP (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Fat (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Fibre (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Calcium (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Lysine (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Meth (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-20">Av.Phos (%)</TableHead>
                <TableHead className="font-extrabold text-neutral-500 text-xs py-3.5 text-center w-16 pr-6">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-neutral-100 text-sm">
              {filteredIngredients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="h-32 text-center text-neutral-400 font-semibold">
                    No ingredients found matching filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredIngredients.map((ing) => (
                  <TableRow key={ing.id} className="hover:bg-neutral-50/20">
                    {/* Name field editable */}
                    <TableCell className="px-6 py-2.5 font-bold text-neutral-800">
                      <Input
                        type="text"
                        value={ing.name}
                        onChange={(e) => handleNameChange(ing.id, e.target.value)}
                        className="h-8 font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-2"
                      />
                    </TableCell>
                    {/* Category badge */}
                    <TableCell className="py-2.5">
                      <Badge variant="outline" className={`text-[10px] font-bold py-0.5 rounded-full border ${categoryMap[ing.category].color}`}>
                        {categoryMap[ing.category].name}
                      </Badge>
                    </TableCell>
                    {/* Energy input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={10000}
                        value={ing.energy_kcal || 0}
                        onChange={(e) => handleValChange(ing.id, 'energy_kcal', e.target.value)}
                        className="h-8 w-20 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* CP input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        value={ing.cp_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'cp_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Fat input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        value={ing.fat_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'fat_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Fibre input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        value={ing.fibre_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'fibre_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Calcium input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        value={ing.calcium_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'calcium_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Lysine input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        value={ing.lysine_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'lysine_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Methionine input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        value={ing.methionine_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'methionine_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Available Phosphorus input */}
                    <TableCell className="py-2.5 text-center">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        value={ing.avail_phos_pct || 0}
                        onChange={(e) => handleValChange(ing.id, 'avail_phos_pct', e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm bg-transparent border-transparent hover:border-neutral-200/80 focus:border-emerald-500 focus:bg-white rounded-lg transition px-1 mx-auto"
                      />
                    </TableCell>
                    {/* Delete action */}
                    <TableCell className="py-2.5 text-center pr-6">
                      <Button
                        onClick={() => setDeleteTarget(ing)}
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Info Tips footer banner */}
      <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl flex gap-3 text-xs text-emerald-800 font-semibold leading-relaxed">
        <Info className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span>Formula Optimization Constraint Tips:</span>
          <ul className="list-disc pl-4 space-y-0.5 font-medium text-emerald-700">
            <li>Keep values accurate! Under-pricing energy grains and over-pricing proteins can skew linprog suggestions.</li>
            <li>Lysine, Methionine, and Calcium levels are heavily checked inside broiler formulations. Ensure values are accurate.</li>
          </ul>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      <Dialog open={isResetConfirmOpen} onOpenChange={setIsResetConfirmOpen}>
        <DialogContent className="rounded-2xl max-w-sm border-neutral-200 bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Restore Default Ingredients?
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500 mt-1">
              This will overwrite all active edits and custom additions with standard default nutritional values. This action is permanent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              onClick={() => setIsResetConfirmOpen(false)}
              variant="outline"
              className="rounded-xl border-neutral-200/80 font-bold text-neutral-500 hover:bg-neutral-50"
            >
              Cancel
            </Button>
            <Button
              onClick={handleResetIngredients}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold"
            >
              Confirm Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="rounded-2xl max-w-sm border-neutral-200 bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Remove "{deleteTarget?.name}"?
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500 mt-1">
              Are you sure you want to delete this ingredient? It will be removed from formulas and optimizer runs.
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
              onClick={confirmDeleteIngredient}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold border-none"
            >
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Ingredient Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-2xl max-w-lg border-neutral-200 bg-white overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Add New Custom Ingredient
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500">
              Fill in the name, category and nutrient specification values for the new ingredient source.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddIngredientSubmit} className="space-y-4 pt-4">
            {/* Row 1: Name and Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ing-name" className="text-xs font-extrabold uppercase text-neutral-400">Ingredient Name</Label>
                <Input
                  id="ing-name"
                  type="text"
                  value={newIngName}
                  onChange={(e) => setNewIngName(e.target.value)}
                  placeholder="e.g. Rice Bran"
                  className="h-10 text-sm font-semibold rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-extrabold uppercase text-neutral-400">Nutrient Category</Label>
                <Select
                  value={newIngCategory}
                  onValueChange={(val: any) => setNewIngCategory(val)}
                >
                  <SelectTrigger className="h-10 border-neutral-200/80 rounded-xl font-bold text-sm bg-white">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-lg border-neutral-200">
                    <SelectItem value="energy_grain" className="font-semibold">Energy Grain</SelectItem>
                    <SelectItem value="protein_source" className="font-semibold">Protein Source</SelectItem>
                    <SelectItem value="mineral" className="font-semibold">Mineral</SelectItem>
                    <SelectItem value="amino_acid" className="font-semibold">Amino Acid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Nutrients Subtitle */}
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-400 pt-2 border-t border-neutral-100">
              Nutritional Values (per kg / %)
            </h4>

            {/* Nutrients Specs Input Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label htmlFor="ing-energy" className="text-[10px] font-extrabold uppercase text-neutral-500">Energy (kcal/kg)</Label>
                <Input
                  id="ing-energy"
                  type="number"
                  min={0}
                  max={10000}
                  value={newIngEnergy}
                  onChange={(e) => setNewIngEnergy(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-cp" className="text-[10px] font-extrabold uppercase text-neutral-500">Protein (CP %)</Label>
                <Input
                  id="ing-cp"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={newIngCP}
                  onChange={(e) => setNewIngCP(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-fat" className="text-[10px] font-extrabold uppercase text-neutral-500">Fat (%)</Label>
                <Input
                  id="ing-fat"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={newIngFat}
                  onChange={(e) => setNewIngFat(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-fibre" className="text-[10px] font-extrabold uppercase text-neutral-500">Fibre (%)</Label>
                <Input
                  id="ing-fibre"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={newIngFibre}
                  onChange={(e) => setNewIngFibre(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-calcium" className="text-[10px] font-extrabold uppercase text-neutral-500">Calcium (%)</Label>
                <Input
                  id="ing-calcium"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={newIngCalcium}
                  onChange={(e) => setNewIngCalcium(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-lysine" className="text-[10px] font-extrabold uppercase text-neutral-500">Lysine (%)</Label>
                <Input
                  id="ing-lysine"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={newIngLysine}
                  onChange={(e) => setNewIngLysine(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-meth" className="text-[10px] font-extrabold uppercase text-neutral-500">Methionine (%)</Label>
                <Input
                  id="ing-meth"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={newIngMethionine}
                  onChange={(e) => setNewIngMethionine(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-phos" className="text-[10px] font-extrabold uppercase text-neutral-500">Av. Phos (%)</Label>
                <Input
                  id="ing-phos"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={newIngAvailPhos}
                  onChange={(e) => setNewIngAvailPhos(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 focus-visible:ring-emerald-500/20 text-center"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-4">
              <Button
                type="button"
                onClick={() => setIsAddDialogOpen(false)}
                variant="outline"
                className="rounded-xl border-neutral-200/80 font-bold text-neutral-500 hover:bg-neutral-50"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold"
              >
                Create Ingredient
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
