'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { NutrientTarget } from '@/lib/types'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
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
import { Target, Plus, Check, ArrowRight, Sparkles, HelpCircle, Activity } from 'lucide-react'

export default function TargetsPage() {
  const [mounted, setMounted] = useState(false)
  const router = useRouter()
  
  // Zustand State
  const { targets, activeTarget, setActiveTarget, addTarget } = useStore()

  // Group targets dynamically by category
  const groupedTargets = targets.reduce<Record<string, typeof targets>>((acc, tgt) => {
    const cat = tgt.category || 'Custom Target Profiles'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(tgt)
    return acc
  }, {})


  // Dialog State
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  // Form State
  const [name, setName] = useState('')
  const [flockType, setFlockType] = useState('broiler')
  const [minEnergy, setMinEnergy] = useState('3000')
  const [maxEnergy, setMaxEnergy] = useState('3200')
  const [minCP, setMinCP] = useState('20')
  const [maxCP, setMaxCP] = useState('22')
  const [maxFibre, setMaxFibre] = useState('5')
  const [minCalcium, setMinCalcium] = useState('0.9')
  const [maxCalcium, setMaxCalcium] = useState('1.2')
  const [minLysine, setMinLysine] = useState('1.0')
  const [minMethionine, setMinMethionine] = useState('0.4')
  const [minAvailPhos, setMinAvailPhos] = useState('0.4')

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-neutral-200 rounded-xl w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-neutral-200 rounded-2xl" />
          <div className="h-64 bg-neutral-200 rounded-2xl" />
          <div className="h-64 bg-neutral-200 rounded-2xl" />
        </div>
      </div>
    )
  }

  // Handle setting active profile
  const handleSelectTarget = (target: NutrientTarget) => {
    setActiveTarget(target)
    toast.success(`Activated "${target.name}" target specs!`, {
      description: 'You can now run formulas or optimize against this profile.',
      icon: <Check className="h-4 w-4 text-emerald-600" />
    })
    // Redirect to formula builder
    router.push('/formula')
  }

  // Handle Form Submission
  const handleSubmitCustomTarget = (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Profile Name is required')
      return
    }

    if (targets.some(t => t.name.toLowerCase() === name.trim().toLowerCase())) {
      toast.error('A target profile with this name already exists.')
      return
    }

    const newTarget: NutrientTarget = {
      name: name.trim(),
      flock_type: flockType,
      min_energy: parseFloat(minEnergy) || 0,
      max_energy: maxEnergy ? parseFloat(maxEnergy) : undefined,
      min_cp: parseFloat(minCP) || 0,
      max_cp: maxCP ? parseFloat(maxCP) : undefined,
      max_fibre: parseFloat(maxFibre) || undefined,
      min_calcium: parseFloat(minCalcium) || 0,
      max_calcium: parseFloat(maxCalcium) || undefined,
      min_lysine: parseFloat(minLysine) || 0,
      min_methionine: parseFloat(minMethionine) || 0,
      min_avail_phos: parseFloat(minAvailPhos) || 0,
    }

    addTarget(newTarget)
    toast.success(`Custom target profile "${newTarget.name}" created successfully!`)
    
    // Reset Form
    setName('')
    setFlockType('broiler')
    setMinEnergy('3000')
    setMaxEnergy('3200')
    setMinCP('20')
    setMaxCP('22')
    setMaxFibre('5')
    setMinCalcium('0.9')
    setMaxCalcium('1.2')
    setMinLysine('1.0')
    setMinMethionine('0.4')
    setMinAvailPhos('0.4')

    setIsAddDialogOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-neutral-200/80 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold tracking-tight text-neutral-800">Flock Nutrient Profiles</h2>
          </div>
          <p className="text-xs font-semibold text-neutral-400">
            Select or create nutritional targets to constraint feed optimizer formulations.
          </p>
        </div>

        <Button
          onClick={() => setIsAddDialogOpen(true)}
          size="sm"
          className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-1.5 font-bold text-xs shadow-sm hover:shadow"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Custom Profile
        </Button>
      </div>

      {/* active targets display alert panel */}
      {activeTarget && (
        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl flex items-center justify-between gap-4 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-500">Currently Active Profile</div>
              <h3 className="text-sm font-extrabold text-neutral-800">{activeTarget.name}</h3>
            </div>
          </div>
          <Button
            onClick={() => router.push('/formula')}
            variant="ghost"
            size="sm"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl gap-1"
          >
            Open Builder
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Target Profiles Grouped Layout */}
      <div className="space-y-12">
        {Object.keys(groupedTargets).map((groupName) => (
          <div key={groupName} className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-neutral-400 border-b border-neutral-100 pb-2">
              {groupName}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groupedTargets[groupName].map((tgt) => {
                const isActive = activeTarget?.name === tgt.name
                const isBroiler = tgt.flock_type === 'broiler'
                const isLayer = tgt.flock_type === 'layer'
                const isBreeder = tgt.flock_type === 'breeder'

                let flockColorBadge = 'bg-blue-50 text-blue-700 border-blue-150'
                if (isLayer) flockColorBadge = 'bg-amber-50 text-amber-700 border-amber-150'
                if (isBreeder) flockColorBadge = 'bg-purple-50 text-purple-700 border-purple-150'
                if (tgt.flock_type === 'custom') flockColorBadge = 'bg-indigo-50 text-indigo-700 border-indigo-150'

                return (
                  <Card
                    key={tgt.name}
                    className={`flex flex-col transition-all duration-300 rounded-2xl overflow-hidden group shadow-sm bg-white ${
                      isActive 
                        ? 'border-2 border-emerald-500 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-500/20' 
                        : 'border-neutral-200/80 hover:border-neutral-300 hover:shadow'
                    }`}
                  >
                    <CardHeader className="pb-3.5 border-b border-neutral-100 bg-neutral-50/10">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <CardTitle className="text-sm font-extrabold tracking-tight text-neutral-800">
                            {tgt.name}
                          </CardTitle>
                          <Badge variant="outline" className={`text-[9px] font-extrabold uppercase py-0.5 rounded-full ${flockColorBadge}`}>
                            {tgt.flock_type}
                          </Badge>
                        </div>
                        {isActive && (
                          <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white font-extrabold text-[9px] rounded-full border-none shadow-sm shadow-emerald-500/10 px-2 py-0.5">
                            Active
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    
                    <CardContent className="py-4 flex-1 space-y-3 bg-neutral-50/10">
                      <div className="grid grid-cols-2 gap-y-2.5 gap-x-2 text-[11px] font-semibold text-neutral-500">
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Metab. Energy</span>
                          <p className="font-extrabold text-neutral-800">{tgt.min_energy}{tgt.max_energy ? `–${tgt.max_energy}` : ''} <span className="text-neutral-400 text-[10px]">kcal</span></p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Crude Protein</span>
                          <p className="font-extrabold text-neutral-800">{tgt.min_cp}%{tgt.max_cp ? `–${tgt.max_cp}%` : ''}</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Calcium</span>
                          <p className="font-extrabold text-neutral-800">
                            {tgt.min_calcium}%{tgt.max_calcium ? `–${tgt.max_calcium}%` : ''}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Av. Phosphorus</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_avail_phos}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Lysine</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_lysine}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Methionine</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_methionine}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Threonine</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_threonine || 0}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Met + Cys</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_methionine_cysteine || 0}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Sodium</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_sodium || 0}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Chloride</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_chloride || 0}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Potassium</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_potassium || 0}%</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-extrabold tracking-wider">Linoleic Acid</span>
                          <p className="font-extrabold text-neutral-800">≥{tgt.min_linoleic_acid || 0}%</p>
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter className="pt-4 border-t border-neutral-100 bg-neutral-50/5 p-4 mt-auto">
                      <Button
                        onClick={() => handleSelectTarget(tgt)}
                        className={`w-full font-bold text-xs rounded-xl h-9.5 gap-1.5 transition-all duration-200 ${
                          isActive 
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200' 
                            : 'bg-neutral-800 hover:bg-neutral-900 text-white shadow-sm'
                        }`}
                      >
                        {isActive ? (
                          <>
                            Active Profile Selected
                            <Sparkles className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Use Target Profile
                            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          </div>
        ))}
      </div>


      {/* Add Custom Target Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-2xl max-w-lg border-neutral-200 bg-white overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-neutral-800">
              Create Custom Target Profile
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-neutral-500">
              Set nutritional limits. These constraints define bounds for the scipy linear programming optimizer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitCustomTarget} className="space-y-4 pt-4">
            {/* Name & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="tgt-name" className="text-xs font-extrabold uppercase text-neutral-400">Profile Name</Label>
                <Input
                  id="tgt-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. High Protein Starter"
                  className="h-10 text-sm font-semibold rounded-xl border-neutral-200/80 focus-visible:ring-emerald-500/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-extrabold uppercase text-neutral-400">Flock Breed Category</Label>
                <Select
                  value={flockType}
                  onValueChange={(val) => setFlockType(val || 'broiler')}
                >
                  <SelectTrigger className="h-10 border-neutral-200/80 rounded-xl font-bold text-sm bg-white">
                    <SelectValue placeholder="Select Flock Breed" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-lg border-neutral-200">
                    <SelectItem value="broiler" className="font-semibold">Broiler</SelectItem>
                    <SelectItem value="layer" className="font-semibold">Layer</SelectItem>
                    <SelectItem value="breeder" className="font-semibold">Breeder</SelectItem>
                    <SelectItem value="custom" className="font-semibold">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Nutrients Boundaries Title */}
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-400 pt-2 border-t border-neutral-100">
              Nutrient Bounds / Specifications
            </h4>

            {/* Fields Grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* Energy (kcal/kg) bounds */}
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min metab. energy (kcal/kg)</Label>
                <Input
                  type="number"
                  min={0}
                  max={10000}
                  value={minEnergy}
                  onChange={(e) => setMinEnergy(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Max metab. energy (kcal/kg)</Label>
                <Input
                  type="number"
                  min={0}
                  max={10000}
                  value={maxEnergy}
                  onChange={(e) => setMaxEnergy(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>

              {/* Crude Protein (CP) bounds */}
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min Crude Protein (CP %)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={minCP}
                  onChange={(e) => setMinCP(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Max Crude Protein (CP %)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={maxCP}
                  onChange={(e) => setMaxCP(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>

              {/* Calcium bounds */}
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min Calcium (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={minCalcium}
                  onChange={(e) => setMinCalcium(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Max Calcium (%) <span className="text-neutral-400 font-semibold">(Opt)</span></Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={maxCalcium}
                  onChange={(e) => setMaxCalcium(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  placeholder="No limit"
                />
              </div>

              {/* Lysine, Methionine & Available Phos */}
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min Lysine (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={minLysine}
                  onChange={(e) => setMinLysine(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min Methionine (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={minMethionine}
                  onChange={(e) => setMinMethionine(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Min Available Phosphorus (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={minAvailPhos}
                  onChange={(e) => setMinAvailPhos(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-extrabold uppercase text-neutral-500">Max Fibre (%) <span className="text-neutral-400 font-semibold">(Opt)</span></Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={maxFibre}
                  onChange={(e) => setMaxFibre(e.target.value)}
                  className="h-9 text-xs font-bold rounded-lg border-neutral-200/80 text-center"
                  placeholder="e.g. 5.0"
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
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold border-none"
              >
                Create Target
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
