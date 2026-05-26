from pydantic import BaseModel
from typing import Optional, List, Dict

class IngredientInput(BaseModel):
    ingredient_id: str
    name: str
    quantity_kg: float
    price_per_kg: float
    energy_kcal: float
    cp_pct: float
    fat_pct: float
    fibre_pct: float
    calcium_pct: float
    lysine_pct: float
    methionine_pct: float
    avail_phos_pct: float

class AdditiveInput(BaseModel):
    name: str
    quantity_kg: float
    price_per_kg: float = 0.0

class NutrientTarget(BaseModel):
    name: str
    flock_type: str
    min_energy: float
    max_energy: float
    min_cp: float
    max_cp: float
    min_fat: Optional[float] = None
    max_fat: Optional[float] = None
    max_fibre: Optional[float] = None
    min_calcium: float
    max_calcium: Optional[float] = None
    min_lysine: float
    min_methionine: float
    min_avail_phos: float

class IngredientCostDetail(BaseModel):
    ingredient_id: str
    name: str
    quantity_kg: float
    price_per_kg: float
    cost: float
    unit_protein_cost: Optional[float]

class CalculateRequest(BaseModel):
    ingredients: List[IngredientInput]
    additives: List[AdditiveInput] = []
    requested_batch_kg: float = 1000.0
    fixed_cost_per_ton: float = 680.0

class CalculateResponse(BaseModel):
    # Nutrient profile
    energy_kcal_per_kg: float
    cp_pct: float
    fat_pct: float
    fibre_pct: float
    calcium_pct: float
    lysine_pct: float
    methionine_pct: float
    avail_phos_pct: float
    # Batch totals
    total_batch_kg: float
    # Cost breakdown
    ingredient_cost_total: float
    additive_cost_total: float
    fixed_cost: float
    total_cost: float
    cost_per_kg: float
    # Per-ingredient detail
    ingredient_details: List[IngredientCostDetail]
    # Warnings
    warnings: List[str]

class OptimizeRequest(BaseModel):
    available_ingredients: List[IngredientInput]
    target: NutrientTarget
    requested_batch_kg: float = 1000.0
    fixed_cost_per_ton: float = 680.0

class OptimizeResponse(BaseModel):
    success: bool
    message: str
    optimized_quantities: Dict[str, float]   # ingredient_id → kg
    formulation: Optional[CalculateResponse] = None
