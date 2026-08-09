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
    # New BIS 2024 Fields:
    threonine_pct: float = 0.0
    methionine_cysteine_pct: float = 0.0
    sodium_pct: float = 0.0
    chloride_pct: float = 0.0
    potassium_pct: float = 0.0
    linoleic_acid_pct: float = 0.0
    # Toxicological markers (ppm/ppb) for constraints:
    aflatoxin_b1_ppb: float = 0.0
    free_gossypol_ppm: float = 0.0
    hydrocyanic_acid_ppm: float = 0.0
    # Per-ingredient optimizer inclusion bounds (kg):
    min_inclusion_kg: float = 0.0   # 0 = no minimum enforced
    max_inclusion_kg: float = 0.0   # 0 = no cap (uses full batch_kg as upper bound)

class AdditiveInput(BaseModel):
    name: str
    quantity_kg: float
    price_per_kg: float = 0.0

class NutrientTarget(BaseModel):
    name: str
    flock_type: str
    min_energy: float
    max_energy: Optional[float] = None
    min_cp: float
    max_cp: Optional[float] = None
    min_fat: Optional[float] = None
    max_fat: Optional[float] = None
    max_fibre: Optional[float] = None
    min_calcium: float
    max_calcium: Optional[float] = None
    min_lysine: float
    min_methionine: float
    min_avail_phos: float
    # New BIS 2024 target specs:
    min_threonine: Optional[float] = 0.0
    min_methionine_cysteine: Optional[float] = 0.0
    min_sodium: Optional[float] = 0.0
    min_chloride: Optional[float] = 0.0
    min_potassium: Optional[float] = 0.0
    min_linoleic_acid: Optional[float] = 0.0
    category: Optional[str] = None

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
    fixed_cost_per_ton: float = 0.0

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
    # New BIS 2024 Fields:
    threonine_pct: float = 0.0
    methionine_cysteine_pct: float = 0.0
    sodium_pct: float = 0.0
    chloride_pct: float = 0.0
    potassium_pct: float = 0.0
    linoleic_acid_pct: float = 0.0
    # Toxicological markers (ppm/ppb) for constraints:
    aflatoxin_b1_ppb: float = 0.0
    free_gossypol_ppm: float = 0.0
    hydrocyanic_acid_ppm: float = 0.0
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
    fixed_cost_per_ton: float = 0.0

class OptimizeResponse(BaseModel):
    success: bool
    message: str
    optimized_quantities: Dict[str, float]   # ingredient_id → kg
    formulation: Optional[CalculateResponse] = None
    current_formulation: Optional[CalculateResponse] = None
