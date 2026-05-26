export interface Ingredient {
  id: string
  name: string
  category: 'energy_grain' | 'protein_source' | 'mineral' | 'amino_acid'
  energy_kcal: number
  cp_pct: number
  fat_pct: number
  fibre_pct: number
  calcium_pct: number
  lysine_pct: number
  methionine_pct: number
  avail_phos_pct: number
}

export interface Additive {
  name: string
  quantity_kg: number
  price_per_kg: number
}

export interface NutrientTarget {
  name: string
  flock_type: string
  min_energy: number
  max_energy: number
  min_cp: number
  max_cp: number
  min_fat?: number
  max_fat?: number
  max_fibre?: number
  min_calcium: number
  max_calcium?: number
  min_lysine: number
  min_methionine: number
  min_avail_phos: number
}

export interface IngredientCostDetail {
  ingredient_id: string
  name: string
  quantity_kg: number
  price_per_kg: number
  cost: number
  unit_protein_cost: number | null
}

export interface CalculateResponse {
  energy_kcal_per_kg: number
  cp_pct: number
  fat_pct: number
  fibre_pct: number
  calcium_pct: number
  lysine_pct: number
  methionine_pct: number
  avail_phos_pct: number
  total_batch_kg: number
  ingredient_cost_total: number
  additive_cost_total: number
  fixed_cost: number
  total_cost: number
  cost_per_kg: number
  ingredient_details: IngredientCostDetail[]
  warnings: string[]
}

export interface SavedFormula {
  id: string
  name: string
  savedAt: string
  quantities: Record<string, number>
  additives: Additive[]
  prices: Record<string, number>
  result: CalculateResponse
  targetName?: string
}
