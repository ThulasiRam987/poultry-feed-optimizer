export interface IngredientInclusion {
  min_kg: number  // minimum kg the optimizer must include (0 = no minimum)
  max_kg: number  // maximum kg the optimizer may include (0 = no cap, uses full batch)
}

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
  threonine_pct: number
  methionine_cysteine_pct: number
  sodium_pct: number
  chloride_pct: number
  potassium_pct: number
  linoleic_acid_pct: number
  aflatoxin_b1_ppb: number
  free_gossypol_ppm: number
  hydrocyanic_acid_ppm: number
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
  max_energy?: number
  min_cp: number
  max_cp?: number
  min_fat?: number
  max_fat?: number
  max_fibre?: number
  min_calcium: number
  max_calcium?: number
  min_lysine: number
  min_methionine: number
  min_avail_phos: number
  // New BIS 2024 target specs:
  min_threonine?: number
  min_methionine_cysteine?: number
  min_sodium?: number
  min_chloride?: number
  min_potassium?: number
  min_linoleic_acid?: number
  category?: string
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
  threonine_pct: number
  methionine_cysteine_pct: number
  sodium_pct: number
  chloride_pct: number
  potassium_pct: number
  linoleic_acid_pct: number
  aflatoxin_b1_ppb: number
  free_gossypol_ppm: number
  hydrocyanic_acid_ppm: number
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
  inclusions: Record<string, IngredientInclusion>  // min/max kg bounds per ingredient
  result: CalculateResponse
  targetName?: string
}
