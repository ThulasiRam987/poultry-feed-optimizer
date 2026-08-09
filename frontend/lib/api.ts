import axios from 'axios'
import { Ingredient, Additive, NutrientTarget, CalculateResponse, IngredientInclusion } from './types'

// Use environment variable or default to localhost:8000
const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api'

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export class ApiError extends Error {
  isOffline: boolean
  constructor(message: string, isOffline = false) {
    super(message)
    this.name = 'ApiError'
    this.isOffline = isOffline
  }
}

const handleRequestError = (err: any) => {
  if (!err.response) {
    // Unreachable API
    throw new ApiError('Calculation server offline — check that the backend is running on port 8000', true)
  }
  throw new ApiError(err.response.data?.message || err.message || 'API request failed', false)
}

export const api = {
  calculate: async (
    ingredients: Ingredient[],
    quantities: Record<string, number>,
    additives: Additive[],
    prices: Record<string, number>,
    fixedCostPerTon: number,
    requestedBatchKg: number = 1000.0
  ): Promise<CalculateResponse> => {
    // Map quantities and prices onto ingredients list
    const ingredientInputs = ingredients.map((ing) => ({
      ingredient_id: ing.id,
      name: ing.name,
      quantity_kg: quantities[ing.id] || 0,
      price_per_kg: prices[ing.id] !== undefined ? prices[ing.id] : 0,
      energy_kcal: ing.energy_kcal,
      cp_pct: ing.cp_pct,
      fat_pct: ing.fat_pct,
      fibre_pct: ing.fibre_pct,
      calcium_pct: ing.calcium_pct,
      lysine_pct: ing.lysine_pct,
      methionine_pct: ing.methionine_pct,
      avail_phos_pct: ing.avail_phos_pct,
      threonine_pct: ing.threonine_pct || 0,
      methionine_cysteine_pct: ing.methionine_cysteine_pct || 0,
      sodium_pct: ing.sodium_pct || 0,
      chloride_pct: ing.chloride_pct || 0,
      potassium_pct: ing.potassium_pct || 0,
      linoleic_acid_pct: ing.linoleic_acid_pct || 0,
      aflatoxin_b1_ppb: ing.aflatoxin_b1_ppb || 0,
      free_gossypol_ppm: ing.free_gossypol_ppm || 0,
      hydrocyanic_acid_ppm: ing.hydrocyanic_acid_ppm || 0,
    }))

    // Filter additives to only send active ones or just send all
    const activeAdditives = additives.filter(a => a.name.trim() !== '')

    try {
      const resp = await client.post('/calculate', {
        ingredients: ingredientInputs,
        additives: activeAdditives,
        fixed_cost_per_ton: fixedCostPerTon,
        requested_batch_kg: requestedBatchKg,
      })
      return resp.data
    } catch (err) {
      return handleRequestError(err)
    }
  },

  optimize: async (
    ingredients: Ingredient[],
    quantities: Record<string, number>,
    prices: Record<string, number>,
    inclusions: Record<string, IngredientInclusion>,
    target: NutrientTarget,
    fixedCostPerTon: number,
    requestedBatchKg: number = 1000.0
  ) => {
    // Map available ingredients with their prices and inclusion bounds
    const availableIngredients = ingredients
      .filter((ing) => (prices[ing.id] || 0) > 0)
      .map((ing) => ({
        ingredient_id: ing.id,
        name: ing.name,
        quantity_kg: quantities[ing.id] || 0, // Pass user's current quantities
        price_per_kg: prices[ing.id],
        energy_kcal: ing.energy_kcal,
        cp_pct: ing.cp_pct,
        fat_pct: ing.fat_pct,
        fibre_pct: ing.fibre_pct,
        calcium_pct: ing.calcium_pct,
        lysine_pct: ing.lysine_pct,
        methionine_pct: ing.methionine_pct,
        avail_phos_pct: ing.avail_phos_pct,
        threonine_pct: ing.threonine_pct || 0,
        methionine_cysteine_pct: ing.methionine_cysteine_pct || 0,
        sodium_pct: ing.sodium_pct || 0,
        chloride_pct: ing.chloride_pct || 0,
        potassium_pct: ing.potassium_pct || 0,
        linoleic_acid_pct: ing.linoleic_acid_pct || 0,
        aflatoxin_b1_ppb: ing.aflatoxin_b1_ppb || 0,
        free_gossypol_ppm: ing.free_gossypol_ppm || 0,
        hydrocyanic_acid_ppm: ing.hydrocyanic_acid_ppm || 0,
        min_inclusion_kg: inclusions[ing.id]?.min_kg ?? 0,
        max_inclusion_kg: inclusions[ing.id]?.max_kg ?? 0,
      }))

    try {
      const resp = await client.post('/optimize', {
        available_ingredients: availableIngredients,
        target,
        fixed_cost_per_ton: fixedCostPerTon,
        requested_batch_kg: requestedBatchKg,
      })
      return resp.data
    } catch (err) {
      return handleRequestError(err)
    }
  },

  checkHealth: async (): Promise<boolean> => {
    try {
      const resp = await client.get('/health')
      return resp.data?.status === 'ok'
    } catch {
      return false
    }
  },
}
