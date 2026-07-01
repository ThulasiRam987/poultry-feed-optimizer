import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Ingredient, Additive, NutrientTarget, CalculateResponse, SavedFormula } from './types'
import { DEFAULT_INGREDIENTS, DEFAULT_ADDITIVES, DEFAULT_TARGETS } from './ingredients-data'

interface AppStore {
  // Ingredients (editable copies of defaults)
  ingredients: Ingredient[]
  setIngredients: (ingredients: Ingredient[]) => void
  updateIngredient: (id: string, updates: Partial<Ingredient>) => void
  addIngredient: (ingredient: Ingredient) => void
  removeIngredient: (id: string) => void

  // Active formula
  quantities: Record<string, number>       // ingredient_id → kg
  setQuantity: (id: string, kg: number) => void
  setQuantities: (quantities: Record<string, number>) => void
  additives: Additive[]
  setAdditives: (additives: Additive[]) => void
  updateAdditive: (index: number, updates: Partial<Additive>) => void
  addAdditiveRow: () => void

  // Prices
  prices: Record<string, number>           // ingredient_id → ₹/kg
  setPrice: (id: string, price: number) => void

  // Target
  targets: NutrientTarget[]
  activeTarget: NutrientTarget | null
  setActiveTarget: (target: NutrientTarget | null) => void
  addTarget: (target: NutrientTarget) => void

  // Processing cost
  fixedCostPerTon: number
  setFixedCostPerTon: (cost: number) => void

  // Batch size
  requestedBatchKg: number
  setRequestedBatchKg: (kg: number) => void

  // Last calculation result
  result: CalculateResponse | null
  setResult: (r: CalculateResponse | null) => void

  // Saved formulas
  savedFormulas: SavedFormula[]
  saveFormula: (name: string, result: CalculateResponse) => void
  deleteFormula: (id: string) => void
  clearAllSavedFormulas: () => void

  // Reset
  resetToDefaults: () => void
}

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ingredients: DEFAULT_INGREDIENTS,
      quantities: {},
      additives: DEFAULT_ADDITIVES.map(name => ({ name, quantity_kg: 0, price_per_kg: 0 })),
      prices: {},
      targets: DEFAULT_TARGETS,
      activeTarget: null,
      fixedCostPerTon: 680,
      requestedBatchKg: 1000,
      result: null,
      savedFormulas: [],

      setIngredients: (ingredients) => set({ ingredients }),
      updateIngredient: (id, updates) => set(s => ({
        ingredients: s.ingredients.map(i => i.id === id ? { ...i, ...updates } : i)
      })),
      addIngredient: (ingredient) => set(s => ({
        ingredients: [...s.ingredients, ingredient]
      })),
      removeIngredient: (id) => set(s => ({
        ingredients: s.ingredients.filter(i => i.id !== id)
      })),
      setQuantity: (id, kg) => set(s => ({ quantities: { ...s.quantities, [id]: kg } })),
      setQuantities: (quantities) => set({ quantities }),
      setAdditives: (additives) => set({ additives }),
      updateAdditive: (index, updates) => set(s => {
        const next = [...s.additives]
        next[index] = { ...next[index], ...updates }
        return { additives: next }
      }),
      addAdditiveRow: () => set(s => ({
        additives: [...s.additives, { name: '', quantity_kg: 0, price_per_kg: 0 }]
      })),
      setPrice: (id, price) => set(s => ({ prices: { ...s.prices, [id]: price } })),
      setActiveTarget: (target) => set({ activeTarget: target }),
      addTarget: (target) => set(s => ({ targets: [...s.targets, target] })),
      setFixedCostPerTon: (cost) => set({ fixedCostPerTon: cost }),
      setRequestedBatchKg: (requestedBatchKg) => set({ requestedBatchKg }),
      setResult: (result) => set({ result }),
      saveFormula: (name, result) => {
        const { quantities, additives, prices, activeTarget } = get()
        const formula: SavedFormula = {
          id: Date.now().toString(),
          name,
          savedAt: new Date().toISOString(),
          quantities: { ...quantities },
          additives: [...additives],
          prices: { ...prices },
          result,
          targetName: activeTarget?.name,
        }
        set(s => ({ savedFormulas: [formula, ...s.savedFormulas] }))
      },
      deleteFormula: (id) => set(s => ({
        savedFormulas: s.savedFormulas.filter(f => f.id !== id)
      })),
      clearAllSavedFormulas: () => set({ savedFormulas: [] }),
      resetToDefaults: () => set(s => ({
        quantities: {},
        additives: s.additives.map(add => ({ ...add, quantity_kg: 0 })),
        result: null,
      })),
    }),
    { 
      name: 'feedformulator-storage',
      version: 4,
      migrate: (persistedState: any, version: number) => {
        if (version < 3) {
          // Safe baseline reset to sync with the new BIS 2024 database arrays
          return {
            ingredients: DEFAULT_INGREDIENTS,
            quantities: {},
            additives: DEFAULT_ADDITIVES.map(name => ({ name, quantity_kg: 0, price_per_kg: 0 })),
            prices: {},
            targets: DEFAULT_TARGETS,
            activeTarget: null,
            fixedCostPerTon: 680,
            requestedBatchKg: 1000,
            result: null,
            savedFormulas: [],
          }
        }
        if (version < 4) {
          // Update the targets array to reflect the removed Broiler Feeds maximum values
          return {
            ...persistedState,
            targets: DEFAULT_TARGETS,
            activeTarget: null, // Clear active target to force selector update
          }
        }
        return persistedState
      }
    }
  )
)
