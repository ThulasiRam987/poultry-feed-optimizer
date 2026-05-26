# FeedFormulator — Vibe Coding Prompt (Simplified v2)

---

## WHO YOU ARE

You are a **Full-Stack Developer** specialising in:
- Python API development with scientific computing (FastAPI, scipy, numpy)
- Modern React/Next.js UI with clean, functional design (Tailwind CSS, shadcn/ui)
- Building accurate calculation engines that replicate spreadsheet logic precisely
- Agricultural domain tools — you understand that farmers need simple, clear interfaces

You write clean, readable code. You prioritise working functionality and a great-looking UI over infrastructure complexity. No over-engineering.

---

## THE PROBLEM

Poultry farmers currently use a manually maintained Excel spreadsheet to find the lowest-cost chicken feed formula from locally available raw materials. The problem:

- Feed ingredients (maize, soya, fish meal, groundnut expeller, etc.) vary in **price and availability by region**
- A farmer must hit **nutritional targets** (energy kcal, crude protein %, calcium %, lysine %, methionine %, phosphorus %, fat %, fibre %) for their flock type
- The farmer manually enters ingredient quantities (kg per ton) and prices — the spreadsheet calculates nutrient profile and cost per kg
- The Excel is error-prone, PC-only, and forces the farmer to guess-and-check by hand to find an optimal formula

**The Excel has 5 logical zones:**
1. Formula entry — ingredient quantities (kg per ton) entered by user
2. Nutrient database — hardcoded nutritional values per raw material
3. Market pricing — local ₹/kg rates entered by user
4. Additives and medicines — choline, vitamins, enzymes, salts etc.
5. Fixed processing costs — grinding, labour, unloading, equipment (₹680/ton base)

**Core math:**
- Per-ingredient energy: `energy_kcal/kg × kg_used`
- Per-ingredient nutrient: `kg_used × nutrient_pct / 100`
- Final nutrient profile: `SUM(contributions) / total_batch_kg × 100`
- Ingredient cost: `market_rate × kg_used`
- Final cost per kg: `(SUM(ingredient_costs) + fixed_costs) / total_batch_kg`
- Unit protein cost: `market_rate / CP%` — tells you which protein source is cheapest

---

## THE SOLUTION

Build **FeedFormulator** — a clean web application that:
1. Replaces the Excel with a live, reactive formula builder (no page reloads, instant calculation)
2. Adds an automatic optimizer (linear programming) to find the cheapest valid formula automatically
3. Stores all data locally in the browser (`localStorage`) — no database, no login required
4. Works on mobile and desktop

---

## TECH STACK

| Layer | Technology |
|-------|-----------|
| Frontend framework | Next.js 14 (App Router) |
| Frontend styling | Tailwind CSS |
| Frontend components | shadcn/ui |
| Frontend state + local storage | Zustand with `persist` middleware |
| Backend framework | FastAPI (Python 3.11+) |
| Schema validation | Pydantic v2 |
| Optimizer | scipy (linprog) + numpy |
| Package manager (FE) | pnpm |
| Package manager (BE) | pip |

**No database. No authentication. No Docker required.**
Run backend with `uvicorn`, frontend with `pnpm dev`. That's it.

---

## PROJECT STRUCTURE

```
feedformulator/
├── frontend/
│   ├── app/
│   │   ├── page.tsx               ← Home redirects to /formula
│   │   ├── formula/page.tsx       ← Main formula builder (primary page)
│   │   ├── ingredients/page.tsx   ← View and edit ingredient nutrient values
│   │   ├── targets/page.tsx       ← Set nutritional targets per flock type
│   │   └── layout.tsx             ← Shared nav
│   ├── components/
│   │   ├── formula/
│   │   │   ├── IngredientRow.tsx
│   │   │   ├── AdditiveRow.tsx
│   │   │   ├── NutrientBar.tsx
│   │   │   ├── CostPanel.tsx
│   │   │   └── OptimizerPanel.tsx
│   │   └── ui/                    ← shadcn components
│   ├── lib/
│   │   ├── api.ts                 ← fetch wrappers to FastAPI
│   │   ├── store.ts               ← Zustand store (persisted to localStorage)
│   │   ├── ingredients-data.ts    ← Hardcoded default ingredient list
│   │   └── types.ts               ← TypeScript interfaces
│   └── package.json
│
└── backend/
    ├── main.py                    ← FastAPI app + all routes
    ├── formulation_engine.py      ← All calculation logic
    ├── optimizer.py               ← scipy linprog optimizer
    ├── schemas.py                 ← Pydantic models
    ├── ingredients_data.py        ← Default ingredient constants
    └── requirements.txt
```

---

## LOCAL STORAGE STRATEGY

All user data lives in the browser via Zustand `persist` middleware. No server writes needed.

**What is stored in `localStorage`:**

```typescript
interface AppState {
  // User's ingredient list — starts as a copy of defaults, user can edit
  ingredients: Ingredient[]

  // User's current formula — the kg quantities they've set
  formulaIngredients: Record<string, number>   // ingredient_id → kg
  formulaAdditives: Additive[]

  // User's local market prices
  marketPrices: Record<string, number>         // ingredient_id → ₹/kg

  // User's nutritional target (one active at a time)
  activeTarget: NutrientTarget | null

  // Saved formula snapshots — user can save and name formulas
  savedFormulas: SavedFormula[]

  // Fixed processing cost per ton (editable by user)
  fixedCostPerTon: number   // default: 680
}
```

**How it works:**
- On first load: populate `ingredients` from hardcoded defaults
- Every change the user makes persists instantly to `localStorage` via Zustand middleware
- Closing and reopening the browser restores their exact state
- A "Reset to defaults" button clears localStorage and reloads defaults

---

## BACKEND TASKS

### TASK B1 — Bootstrap FastAPI

`backend/main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from schemas import (CalculateRequest, CalculateResponse,
                     OptimizeRequest, OptimizeResponse)
from formulation_engine import FormulationEngine
from optimizer import OptimizerService

app = FastAPI(title="FeedFormulator API", version="2.0.0")

app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"])

engine = FormulationEngine()
optimizer = OptimizerService()

@app.post("/calculate", response_model=CalculateResponse)
def calculate(req: CalculateRequest):
    return engine.calculate(
        ingredients=req.ingredients,
        additives=req.additives,
        fixed_cost_per_ton=req.fixed_cost_per_ton,
        requested_batch_kg=req.requested_batch_kg
    )

@app.post("/optimize", response_model=OptimizeResponse)
def optimize(req: OptimizeRequest):
    return optimizer.optimize(
        available_ingredients=req.available_ingredients,
        target=req.target,
        requested_batch_kg=req.requested_batch_kg,
        fixed_cost_per_ton=req.fixed_cost_per_ton
    )

@app.get("/health")
def health():
    return {"status": "ok"}
```

`backend/requirements.txt`:
```
fastapi
uvicorn[standard]
pydantic>=2.0
scipy
numpy
```

---

### TASK B2 — Pydantic schemas

`backend/schemas.py` — define all request and response shapes:

```python
from pydantic import BaseModel
from typing import Optional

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
    ingredients: list[IngredientInput]
    additives: list[AdditiveInput] = []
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
    ingredient_details: list[IngredientCostDetail]
    # Warnings
    warnings: list[str]

class OptimizeRequest(BaseModel):
    available_ingredients: list[IngredientInput]
    target: NutrientTarget
    requested_batch_kg: float = 1000.0
    fixed_cost_per_ton: float = 680.0

class OptimizeResponse(BaseModel):
    success: bool
    message: str
    optimized_quantities: dict[str, float]   # ingredient_id → kg
    formulation: Optional[CalculateResponse]
```

---

### TASK B3 — Formulation engine (MOST CRITICAL)

This is the direct Python replacement of every Excel formula. Pure stateless functions — no database, no async needed.

`backend/formulation_engine.py`:

```python
from schemas import IngredientInput, AdditiveInput, CalculateResponse, IngredientCostDetail

class FormulationEngine:

    def calculate(self,
                  ingredients: list[IngredientInput],
                  additives: list[AdditiveInput],
                  fixed_cost_per_ton: float = 680.0,
                  requested_batch_kg: float = 1000.0) -> CalculateResponse:

        warnings = []

        # Filter out ingredients with zero quantity
        active = [i for i in ingredients if i.quantity_kg > 0]

        if not active and not additives:
            # Return zeroed result — don't error on empty formula
            return self._empty_result(fixed_cost_per_ton)

        # Total batch weight (ingredients + additives together dilute the mix)
        ingredient_kg = sum(i.quantity_kg for i in active)
        additive_kg   = sum(a.quantity_kg for a in additives)
        total_batch_kg = ingredient_kg + additive_kg

        if total_batch_kg <= 0:
            return self._empty_result(fixed_cost_per_ton)

        # ── NUTRIENT CONTRIBUTIONS ────────────────────────────────────────────
        # Replicates Excel columns L–S (rows 2–17):
        # Energy:  quantity_kg × energy_kcal           (gives total kcal)
        # Others:  quantity_kg × nutrient_pct / 100    (gives kg of that nutrient)

        total_energy   = sum(i.quantity_kg * i.energy_kcal         for i in active)
        total_cp_kg    = sum(i.quantity_kg * i.cp_pct    / 100.0   for i in active)
        total_fat_kg   = sum(i.quantity_kg * i.fat_pct   / 100.0   for i in active)
        total_fibre_kg = sum(i.quantity_kg * i.fibre_pct / 100.0   for i in active)
        total_ca_kg    = sum(i.quantity_kg * i.calcium_pct / 100.0 for i in active)
        total_lys_kg   = sum(i.quantity_kg * i.lysine_pct / 100.0  for i in active)
        total_met_kg   = sum(i.quantity_kg * i.methionine_pct / 100.0 for i in active)
        total_ap_kg    = sum(i.quantity_kg * i.avail_phos_pct / 100.0 for i in active)

        # ── FINAL PROFILE ─────────────────────────────────────────────────────
        # Replicates Excel row 19 (C19:J19):
        # Energy: total_kcal / total_batch_kg          → kcal per kg of finished feed
        # Others: (total_nutrient_kg / total_batch_kg) × 100  → % in finished feed

        profile = {
            "energy_kcal_per_kg": round(total_energy   / total_batch_kg,        2),
            "cp_pct":             round(total_cp_kg    / total_batch_kg * 100.0, 4),
            "fat_pct":            round(total_fat_kg   / total_batch_kg * 100.0, 4),
            "fibre_pct":          round(total_fibre_kg / total_batch_kg * 100.0, 4),
            "calcium_pct":        round(total_ca_kg    / total_batch_kg * 100.0, 4),
            "lysine_pct":         round(total_lys_kg   / total_batch_kg * 100.0, 4),
            "methionine_pct":     round(total_met_kg   / total_batch_kg * 100.0, 4),
            "avail_phos_pct":     round(total_ap_kg    / total_batch_kg * 100.0, 4),
        }

        # ── COST CALCULATION ─────────────────────────────────────────────────
        # Replicates Excel Zone C (D42:D56): market_rate × kg_used per ingredient

        ingredient_details = []
        for i in active:
            cost = round(i.quantity_kg * i.price_per_kg, 2)
            unit_protein_cost = round(i.price_per_kg / i.cp_pct, 4) if i.cp_pct > 0 else None
            ingredient_details.append(IngredientCostDetail(
                ingredient_id=i.ingredient_id,
                name=i.name,
                quantity_kg=i.quantity_kg,
                price_per_kg=i.price_per_kg,
                cost=cost,
                unit_protein_cost=unit_protein_cost,
            ))

        ingredient_cost_total = round(sum(d.cost for d in ingredient_details), 2)
        additive_cost_total   = round(sum(a.quantity_kg * a.price_per_kg for a in additives), 2)

        # Fixed cost is per ton (1000 kg). Scale proportionally if batch differs.
        fixed_cost  = round(fixed_cost_per_ton * (total_batch_kg / 1000.0), 2)
        total_cost  = round(ingredient_cost_total + additive_cost_total + fixed_cost, 2)
        cost_per_kg = round(total_cost / total_batch_kg, 4)

        # ── WARNINGS ─────────────────────────────────────────────────────────
        if abs(total_batch_kg - requested_batch_kg) > (requested_batch_kg * 0.1):
            warnings.append(
                f"Batch total is {total_batch_kg:.1f} kg. The target batch is {requested_batch_kg:.1f} kg."
            )
        if ingredient_cost_total == 0:
            warnings.append("All ingredient prices are zero — enter market prices for an accurate cost.")

        return CalculateResponse(
            **profile,
            total_batch_kg=round(total_batch_kg, 3),
            ingredient_cost_total=ingredient_cost_total,
            additive_cost_total=additive_cost_total,
            fixed_cost=fixed_cost,
            total_cost=total_cost,
            cost_per_kg=cost_per_kg,
            ingredient_details=ingredient_details,
            warnings=warnings,
        )

    def _empty_result(self, fixed_cost_per_ton: float) -> CalculateResponse:
        zero = {"energy_kcal_per_kg": 0, "cp_pct": 0, "fat_pct": 0,
                "fibre_pct": 0, "calcium_pct": 0, "lysine_pct": 0,
                "methionine_pct": 0, "avail_phos_pct": 0}
        return CalculateResponse(
            **zero, total_batch_kg=0, ingredient_cost_total=0,
            additive_cost_total=0, fixed_cost=fixed_cost_per_ton,
            total_cost=fixed_cost_per_ton, cost_per_kg=0,
            ingredient_details=[], warnings=["Add ingredient quantities to start calculating."]
        )
```

Write a test function at the bottom of the file (can be run with `python formulation_engine.py`) that verifies:
- 400 kg Maize + 200 kg Soya Bean Meal + 50 kg Fish Meal with known prices produces the correct cost per kg
- All-zero quantity returns the empty result without crashing
- An additive-only formula doesn't crash

---

### TASK B4 — Optimizer service

`backend/optimizer.py`:

```python
from scipy.optimize import linprog
import numpy as np
from schemas import IngredientInput, NutrientTarget, OptimizeResponse, CalculateResponse
from formulation_engine import FormulationEngine

class OptimizerService:

    def optimize(self,
                 available_ingredients: list[IngredientInput],
                 target: NutrientTarget,
                 requested_batch_kg: float = 1000.0,
                 fixed_cost_per_ton: float = 680.0) -> OptimizeResponse:

        n = len(available_ingredients)
        if n == 0:
            return OptimizeResponse(success=False, message="No ingredients provided.",
                                    optimized_quantities={}, formulation=None)

        # Objective: minimise total ingredient cost
        prices = np.array([i.price_per_kg for i in available_ingredients])

        # Nutrient matrix: rows = ingredients, cols = 8 nutrients
        # Columns: energy, cp/100, fat/100, fibre/100, ca/100, lys/100, met/100, ap/100
        N = np.array([
            [i.energy_kcal,
             i.cp_pct    / 100.0,
             i.fat_pct   / 100.0,
             i.fibre_pct / 100.0,
             i.calcium_pct / 100.0,
             i.lysine_pct  / 100.0,
             i.methionine_pct / 100.0,
             i.avail_phos_pct / 100.0]
            for i in available_ingredients
        ])

        # scipy linprog: minimise c @ x  subject to  A_ub @ x <= b_ub
        # For >= constraints negate both sides.
        A_ub, b_ub = [], []

        # Minimum nutrient constraints (scaled dynamically per batch)
        # nutrient_j_per_kg * total_kg >= min_j  →  -N[:,j] @ x <= -min_j * requested_batch_kg
        minimums = [
            (0, target.min_energy),       # energy kcal/kg × requested_batch_kg
            (1, target.min_cp / 100.0),
            (4, target.min_calcium / 100.0),
            (5, target.min_lysine / 100.0),
            (6, target.min_methionine / 100.0),
            (7, target.min_avail_phos / 100.0),
        ]
        for col, min_val in minimums:
            if min_val and min_val > 0:
                A_ub.append(-N[:, col])
                b_ub.append(-min_val * requested_batch_kg)
 
        # Maximum nutrient constraints (scaled dynamically per batch)
        maximums = [
            (0, target.max_energy),
            (1, target.max_cp / 100.0 if target.max_cp else None),
            (2, target.max_fat / 100.0 if target.max_fat else None),
            (3, target.max_fibre / 100.0 if target.max_fibre else None),
            (4, target.max_calcium / 100.0 if target.max_calcium else None),
        ]
        for col, max_val in maximums:
            if max_val:
                A_ub.append(N[:, col])
                b_ub.append(max_val * requested_batch_kg)
 
        # Use strict equality matching the EXACT requested batch size
        ones = np.ones(n)
        A_eq = [ones]
        b_eq = [requested_batch_kg]  # Locks onto exactly requested weight (e.g. 50kg, 100kg, 1000kg)
 
        # Upper bound: allow any single ingredient to take up to the entire batch size
        bounds = [(0.0, requested_batch_kg) for _ in range(n)]
 
        result = linprog(
            prices,
            A_ub=np.array(A_ub) if A_ub else None,
            b_ub=np.array(b_ub) if b_ub else None,
            A_eq=np.array(A_eq),
            b_eq=np.array(b_eq),
            bounds=bounds,
            method='highs'
        )

        if not result.success:
            return OptimizeResponse(
                success=False,
                message=(
                    f"Could not find a valid formula: {result.message}. "
                    "Try adding more ingredients, checking your prices are entered, "
                    "or relaxing your nutrient targets (e.g. lower the minimum CP%)."
                ),
                optimized_quantities={},
                formulation=None,
            )

        # Build optimized ingredient list and run through calculation engine
        optimized_quantities = {}
        optimized_ingredients = []
        for i, ing in enumerate(available_ingredients):
            qty = round(result.x[i], 2)
            optimized_quantities[ing.ingredient_id] = qty
            if qty > 0.0:  # drop zero quantities
                optimized_ingredients.append(
                    IngredientInput(**ing.model_dump(), quantity_kg=qty)
                )
 
        engine = FormulationEngine()
        formulation = engine.calculate(
            ingredients=optimized_ingredients,
            additives=[],
            fixed_cost_per_ton=fixed_cost_per_ton,
            requested_batch_kg=requested_batch_kg
        )

        return OptimizeResponse(
            success=True,
            message=f"Optimal formula found. Cost: ₹{formulation.cost_per_kg:.2f}/kg",
            optimized_quantities=optimized_quantities,
            formulation=formulation,
        )
```

---

### TASK B5 — Default ingredient data

`backend/ingredients_data.py` — the same data as the frontend default, so both sides agree:

```python
DEFAULT_INGREDIENTS = [
    {"id": "maize",       "name": "Maize",          "category": "energy_grain",   "energy_kcal": 3330, "cp_pct": 8.5,  "fat_pct": 3.8,  "fibre_pct": 2.5,  "calcium_pct": 0.02, "lysine_pct": 0.25, "methionine_pct": 0.18, "avail_phos_pct": 0.068},
    {"id": "bajra",       "name": "Bajra",           "category": "energy_grain",   "energy_kcal": 3000, "cp_pct": 11.0, "fat_pct": 5.4,  "fibre_pct": 3.0,  "calcium_pct": 0.04, "lysine_pct": 0.34, "methionine_pct": 0.26, "avail_phos_pct": 0.09},
    {"id": "jowar",       "name": "Jowar",           "category": "energy_grain",   "energy_kcal": 3100, "cp_pct": 10.0, "fat_pct": 2.5,  "fibre_pct": 2.7,  "calcium_pct": 0.04, "lysine_pct": 0.24, "methionine_pct": 0.17, "avail_phos_pct": 0.07},
    {"id": "rice_broken", "name": "Rice Broken",     "category": "energy_grain",   "energy_kcal": 3250, "cp_pct": 8.0,  "fat_pct": 3.0,  "fibre_pct": 3.0,  "calcium_pct": 0.08, "lysine_pct": 0.28, "methionine_pct": 0.20, "avail_phos_pct": 0.04},
    {"id": "dorb",        "name": "DORB",            "category": "energy_grain",   "energy_kcal": 1800, "cp_pct": 15.0, "fat_pct": 2.5,  "fibre_pct": 11.0, "calcium_pct": 0.07, "lysine_pct": 0.67, "methionine_pct": 0.28, "avail_phos_pct": 0.30},
    {"id": "soya",        "name": "Soya Bean Meal",  "category": "protein_source", "energy_kcal": 2325, "cp_pct": 46.0, "fat_pct": 1.0,  "fibre_pct": 2.0,  "calcium_pct": 0.29, "lysine_pct": 2.80, "methionine_pct": 0.60, "avail_phos_pct": 0.25},
    {"id": "sf",          "name": "Sunflower (SF)",  "category": "protein_source", "energy_kcal": 1800, "cp_pct": 28.0, "fat_pct": 1.0,  "fibre_pct": 23.0, "calcium_pct": 0.37, "lysine_pct": 1.00, "methionine_pct": 0.60, "avail_phos_pct": 0.30},
    {"id": "fish_meal",   "name": "Fish Meal",       "category": "protein_source", "energy_kcal": 2400, "cp_pct": 45.0, "fat_pct": 6.0,  "fibre_pct": 0.0,  "calcium_pct": 5.00, "lysine_pct": 2.70, "methionine_pct": 1.08, "avail_phos_pct": 2.50},
    {"id": "gn_rotary",   "name": "GN Rotary",       "category": "protein_source", "energy_kcal": 2800, "cp_pct": 40.0, "fat_pct": 11.0, "fibre_pct": 8.0,  "calcium_pct": 2.45, "lysine_pct": 0.81, "methionine_pct": 2.29, "avail_phos_pct": 0.37},
    {"id": "gn_expeller", "name": "GN Expeller",     "category": "protein_source", "energy_kcal": 2400, "cp_pct": 42.0, "fat_pct": 7.5,  "fibre_pct": 12.0, "calcium_pct": 0.16, "lysine_pct": 1.60, "methionine_pct": 0.42, "avail_phos_pct": 0.16},
    {"id": "coconut_cake","name": "Coconut Cake",    "category": "protein_source", "energy_kcal": 800,  "cp_pct": 26.0, "fat_pct": 8.0,  "fibre_pct": 10.0, "calcium_pct": 0.10, "lysine_pct": 0.52, "methionine_pct": 0.24, "avail_phos_pct": 0.20},
    {"id": "stone_grit",  "name": "Stone Grit",      "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 37.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 0},
    {"id": "shell_grit",  "name": "Shell Grit",      "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 37.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 0},
    {"id": "dcp",         "name": "DCP",             "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 24.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 17.0},
    {"id": "lysine",      "name": "Lysine",          "category": "amino_acid",     "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 0,    "lysine_pct": 99.0, "methionine_pct": 0,    "avail_phos_pct": 0},
    {"id": "methionine",  "name": "Methionine",      "category": "amino_acid",     "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 0,    "lysine_pct": 0,    "methionine_pct": 99.0, "avail_phos_pct": 0},
]

DEFAULT_ADDITIVES = [
    "Choline", "Trace Minerals", "Liver Powder", "Toxin Binder",
    "Vitamin Premix", "Vitamin D3", "Enzyme (Phytase)", "Enzyme (Xylanase)",
    "Acidifier", "Soda Salt", "Common Salt"
]

DEFAULT_TARGETS = [
    {"name": "Broiler Starter (0–3 wk)",  "flock_type": "broiler", "min_energy": 2900, "max_energy": 3100, "min_cp": 21.0, "max_cp": 23.0, "min_calcium": 0.90, "max_calcium": 1.20, "min_lysine": 1.10, "min_methionine": 0.50, "min_avail_phos": 0.45, "max_fibre": 5.0},
    {"name": "Broiler Finisher (3–6 wk)", "flock_type": "broiler", "min_energy": 3000, "max_energy": 3200, "min_cp": 19.0, "max_cp": 21.0, "min_calcium": 0.85, "max_calcium": 1.10, "min_lysine": 0.95, "min_methionine": 0.40, "min_avail_phos": 0.40, "max_fibre": 5.0},
    {"name": "Layer Production",           "flock_type": "layer",   "min_energy": 2700, "max_energy": 2850, "min_cp": 16.0, "max_cp": 18.0, "min_calcium": 3.50, "max_calcium": 4.50, "min_lysine": 0.72, "min_methionine": 0.34, "min_avail_phos": 0.35, "max_fibre": 7.0},
    {"name": "Breeder",                    "flock_type": "breeder", "min_energy": 2750, "max_energy": 2950, "min_cp": 17.0, "max_cp": 19.0, "min_calcium": 3.00, "max_calcium": 4.00, "min_lysine": 0.75, "min_methionine": 0.36, "min_avail_phos": 0.38, "max_fibre": 7.0},
]
```

Add a `GET /ingredients` endpoint in `main.py` that returns this list — so the frontend always has a fresh copy on load.
Add a `GET /targets` endpoint that returns `DEFAULT_TARGETS`.

---

## FRONTEND TASKS

### TASK F1 — Bootstrap

```bash
pnpm create next-app@latest frontend --typescript --tailwind --app --eslint
cd frontend
pnpm add zustand axios
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add button input label card table badge select slider toast dialog accordion tabs
pnpm add recharts lucide-react
```

`lib/types.ts` — define these TypeScript interfaces matching backend schemas exactly:

```typescript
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
```

---

### TASK F2 — Zustand store with localStorage persistence

`lib/store.ts`:

```typescript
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
  additives: Additive[]
  setAdditives: (additives: Additive[]) => void
  updateAdditive: (index: number, updates: Partial<Additive>) => void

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

  // Last calculation result
  result: CalculateResponse | null
  setResult: (r: CalculateResponse | null) => void

  // Saved formulas
  savedFormulas: SavedFormula[]
  saveFormula: (name: string, result: CalculateResponse) => void
  deleteFormula: (id: string) => void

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
      setAdditives: (additives) => set({ additives }),
      updateAdditive: (index, updates) => set(s => {
        const next = [...s.additives]
        next[index] = { ...next[index], ...updates }
        return { additives: next }
      }),
      setPrice: (id, price) => set(s => ({ prices: { ...s.prices, [id]: price } })),
      setActiveTarget: (target) => set({ activeTarget: target }),
      addTarget: (target) => set(s => ({ targets: [...s.targets, target] })),
      setFixedCostPerTon: (cost) => set({ fixedCostPerTon: cost }),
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
      resetToDefaults: () => set({
        ingredients: DEFAULT_INGREDIENTS,
        quantities: {},
        additives: DEFAULT_ADDITIVES.map(name => ({ name, quantity_kg: 0, price_per_kg: 0 })),
        prices: {},
        activeTarget: null,
        fixedCostPerTon: 680,
        result: null,
      }),
    }),
    { name: 'feedformulator-storage' }
  )
)
```

---

### TASK F3 — Layout and navigation

`app/layout.tsx` — clean sidebar navigation (desktop) / bottom nav (mobile):

Navigation links:
- **Formula Builder** (primary — always highlighted) — icon: `FlaskConical`
- **Prices** — icon: `Tags`
- **Ingredients** — icon: `Wheat`
- **Targets** — icon: `Target`
- **Saved** — icon: `BookMarked`

Design requirements for layout:
- White/neutral background, clean sans-serif typography
- Sidebar on desktop (240px wide), collapses to icon-only on md breakpoint
- Bottom nav bar on mobile (< 768px)
- App name "FeedFormulator" in sidebar header with a small leaf/wheat icon
- Active page has a green accent (use `green-600` from Tailwind)
- No login, no avatar, no user menu — keep it simple

---

### TASK F4 — Formula builder page (PRIMARY PAGE — most important)

`app/formula/page.tsx` — this is the core of the application. Must look professional and feel instant.

**Layout: two-column on desktop, single column stacked on mobile**
- Left column (flex-1): ingredient tables grouped by category
- Right column (w-80): sticky cost panel and nutrient bars

**Step 1 — Target selector**

At the top of the page, a `Select` dropdown populated from `store.targets`. On change, update `store.activeTarget`. Show "No target selected" as default option. When a target is selected, show its key specs as small badges: e.g. `Energy: 2900–3100 kcal` `CP: 21–23%`.

**Step 2 — Ingredient table (grouped by category)**

Use shadcn `Accordion` with four sections: Energy Grains, Protein Sources, Minerals, Amino Acids.

Each accordion header shows:
- Category name
- Count of active ingredients in that group (quantity > 0)
- Total cost contribution for that group in ₹

Each `IngredientRow` component inside shows:
- Ingredient name (bold)
- Category badge (color-coded: blue for energy, green for protein, amber for mineral, purple for amino acid)
- `Input` for quantity (kg) — `type="number"` min=0 max=999 step=1 — styled compactly
- `Input` for price (₹/kg) — pulls default from `store.prices`, editable inline
- Computed cost = `qty × price` displayed in grey
- Unit protein cost if CP > 0 (shown as `₹X.XX/CP`) — helps compare protein sources
- A thin green fill bar showing the quantity as % of 1000 kg — visual guide to batch composition

**Step 3 — Additives section**

Below the ingredient accordion, an "Additives & Medicines" section (not inside accordion — always visible).

A compact table with rows for each additive: Name | Qty (kg) | Price (₹/kg) | Cost (₹).
Pre-populated from the default additives list. All three numeric fields are editable.
An "Add row" button at the bottom adds a blank additive row.

**Step 4 — Auto-calculate with debounce**

Set up a `useEffect` that watches `quantities`, `prices`, `additives`, and `fixedCostPerTon`. Debounce 400ms. On trigger:

1. Build the request payload (merge ingredient nutrient data from `store.ingredients` with quantities from `store.quantities` and prices from `store.prices`)
2. POST to `/calculate` on the FastAPI backend
3. Update `store.result` with the response
4. Show a small spinner on the CostPanel while loading

**Step 5 — CostPanel component (right sticky sidebar)**

```
┌─────────────────────────┐
│  Cost per kg            │
│  ₹ 24.80          [big] │
├─────────────────────────┤
│  Ingredients   ₹ 23,400 │
│  Additives     ₹    120 │
│  Processing    ₹    680 │
│  Total         ₹ 24,200 │
│  Batch          1000 kg │
├─────────────────────────┤
│  NUTRIENT PROFILE       │
│  Energy  [====|  ] 2980 │
│           target: ≥2900 │
│  CP %    [=====] 21.4%  │
│  ...                    │
├─────────────────────────┤
│  ⚠ Warnings (if any)   │
├─────────────────────────┤
│  [Save Formula]  [Opt.] │
└─────────────────────────┘
```

**Step 6 — NutrientBar component**

Each nutrient bar shows:
- Nutrient label (e.g. "Crude Protein")
- A horizontal progress bar:
  - Width proportional to actual value vs a sensible max (e.g. energy max display = 3500 kcal)
  - Color: green if within target range, red if below minimum, amber if above maximum, grey if no target selected
- Actual value text + unit
- Target range text (e.g. "Target: 21–23%") — only shown when target is active
- If value is below minimum, show a small red warning icon

Nutrients to show: Energy (kcal/kg), Crude Protein (%), Fat (%), Fibre (%), Calcium (%), Lysine (%), Methionine (%), Avail. Phosphorus (%)

**Step 7 — Save formula dialog**

"Save Formula" button opens a shadcn `Dialog`. User types a name. On confirm, calls `store.saveFormula(name, result)`. Toast notification: "Formula saved!" Dismiss dialog.

**Step 8 — Optimizer panel**

"Optimize" button (secondary style, with a wand icon). On click:
1. Check that `store.activeTarget` is set — if not, show a toast: "Please select a nutritional target first"
2. Check that at least 5 ingredients have prices set — if not, warn: "Enter prices for at least 5 ingredients"
3. Show loading spinner on the button
4. POST to `/optimize` with all ingredients that have prices > 0 and the active target
5. On success: update `store.quantities` with the returned `optimized_quantities`
6. Show a success toast: "Optimal formula found — ₹X.XX/kg"
7. On failure: show the error message from the API in a red toast

---

### TASK F5 — Prices page

`app/prices/page.tsx`

A clean table: one row per ingredient. Columns: Ingredient name | Category badge | Price (₹/kg) input | Last updated (from store).

Group by category with sticky headers. All price inputs are editable — on change, call `store.setPrice(id, price)`. Auto-save since it's all localStorage.

At the top: a "Fixed Processing Cost per Ton (₹)" input pre-filled with `store.fixedCostPerTon`. Editing updates the store. Show a small help tooltip: "Includes grinding, labour, unloading, and equipment costs. Default: ₹680/ton."

A "Copy prices to formula" button that ensures all prices entered here are reflected in the formula builder (they already are via shared store — just confirm in the UI).

---

### TASK F6 — Ingredients page

`app/ingredients/page.tsx`

A table of all ingredients with all their nutritional values visible. Columns: Name | Category | Energy | CP% | Fat% | Fibre% | Ca% | Lys% | Met% | AP% | Actions.

All cells are editable inline (click to edit). On blur, call `store.updateIngredient(id, updates)`.

An "Add ingredient" button opens a `Dialog` with a form for name, category (select), and all 8 nutritional values. On submit, calls `store.addIngredient(newIngredient)` with a generated ID (`Date.now().toString()`).

A "Remove" button on each row removes that ingredient from the store (with a confirm dialog).

A "Reset all to defaults" button at the top right — shows a confirmation dialog — calls `store.setIngredients(DEFAULT_INGREDIENTS)`.

Show a small info banner: "Changes here are saved to your browser and affect all calculations immediately."

---

### TASK F7 — Targets page

`app/targets/page.tsx`

Show all targets (defaults + user-added) in cards. Each card shows:
- Target name (bold)
- Flock type badge
- A compact list of all nutrient ranges: Energy, CP, Ca, Lys, Met, AP, Fibre limit

An "Add target" button opens a `Dialog` with inputs for all target fields. On save, calls `store.addTarget(newTarget)`.

A "Use this target" button on each card sets it as `store.activeTarget` and redirects to `/formula`.

---

### TASK F8 — Saved formulas page

`app/saved/page.tsx`

A list of saved formulas. Each row shows: name, flock target, cost per kg, batch size, saved date. A "Load" button restores that formula's quantities, prices, and target into the active formula store and redirects to `/formula`. A "Delete" button calls `store.deleteFormula(id)`.

Clicking a row expands it to show the full nutrient profile and per-ingredient breakdown.

A "Clear all saved formulas" button at the top with a confirmation dialog.

---

## CONDITIONS TO FOLLOW

### Calculation accuracy:
- Python engine output must be accurate to 4 decimal places
- Always include additives in total_batch_kg for dilution effect
- `unit_protein_cost = price / cp_pct` — return `null` if `cp_pct === 0`
- Fixed cost scales with batch size: `fixed_cost_per_ton × (total_batch_kg / 1000)`
- Auto-calculate fires on every input change (debounced 400ms) — never require a manual button click

### UI quality:
- Use green-600 as the primary accent colour throughout
- Every number input must have appropriate `min`, `max`, `step` attributes
- Cost per kg always displays as `₹XX.XX` — 2 decimal places
- Nutrient percentages display to 2 decimal places
- Energy displays as whole number (no decimals)
- All tables must be responsive — scroll horizontally on mobile rather than breaking layout
- Empty state: when no quantities are set, show a helpful placeholder in the CostPanel: "Enter ingredient quantities to calculate cost and nutrition"
- Loading state: show a subtle pulse animation on the CostPanel while calculating

### Data integrity:
- Never allow negative values in any number input
- If a user types a quantity > 999 kg, clamp to 999 and show a tooltip: "Max 999 kg per ingredient"
- If total batch exceeds 1100 kg, show a warning badge near the total
- All Zustand state changes must be immutable (never mutate arrays/objects directly)

### Error handling:
- If the FastAPI backend is unreachable, show a banner: "Calculation server offline — check that the backend is running on port 8000"
- Optimizer failure messages from the API must be shown verbatim in a red toast
- Any unhandled error in a component must show a fallback instead of crashing the page

### Code style:
- No `any` types in TypeScript — use the interfaces from `lib/types.ts` everywhere
- All API calls go through `lib/api.ts` — never call `fetch` or `axios` directly in a component
- Use shadcn components everywhere — never write raw `<input>` or `<button>` elements
- Keep components focused — if a component file exceeds ~150 lines, split it

---

## ENVIRONMENT SETUP

**Backend startup:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Docs available at: http://localhost:8000/docs
```

**Frontend startup:**
```bash
cd frontend
pnpm install
pnpm dev
# App available at: http://localhost:3000
```

**Frontend `.env.local`:**
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

No database. No Docker required. Two terminal windows — backend and frontend. Done.

---

## TASK EXECUTION ORDER

Execute strictly in this order. Verify each task before proceeding.

1. **B1** — FastAPI bootstrap, CORS, health endpoint — verify `GET /health` returns `{"status":"ok"}`
2. **B2** — Pydantic schemas — verify they import without errors
3. **B3** — Formulation engine + inline tests — run `python formulation_engine.py` and verify output
4. **B4** — Optimizer service — verify it returns a valid result for a standard broiler formula
5. **B5** — Ingredient/target data + GET endpoints — verify `GET /ingredients` returns 16 items
6. **F1** — Next.js bootstrap + shadcn + Zustand store — verify app loads at `localhost:3000`
7. **F2** — Layout + navigation — verify all nav links route correctly
8. **F3** — Formula builder page — the most important page, build it fully before any other page
9. **F4** — Prices page
10. **F5** — Ingredients page
11. **F6** — Targets page
12. **F7** — Saved formulas page
13. **Final** — End-to-end test using the checklist below

---

## FINAL VERIFICATION CHECKLIST

- [ ] Backend starts with no errors and `GET /health` returns 200
- [ ] `GET /ingredients` returns all 16 default ingredients
- [ ] `GET /targets` returns all 4 default targets
- [ ] Frontend loads at `localhost:3000` with no console errors
- [ ] Formula builder page: enter 400 kg maize, 200 kg soya, ₹22 and ₹40 prices — see cost/kg auto-update within 500ms with no button click
- [ ] Nutrient bars appear and show grey (no target selected)
- [ ] Select "Broiler Starter" target — bars turn green/red/amber based on the formula
- [ ] Click Optimize with Broiler Starter target selected — quantities fill automatically
- [ ] Save the optimized formula with a name — appears in Saved formulas page
- [ ] Prices page: update a price — return to formula builder and confirm the cost updates
- [ ] Ingredients page: edit CP% of Maize from 8.5 to 9.0 — return to formula builder and confirm CP% in result changes
- [ ] Add a custom ingredient — it appears in the formula builder
- [ ] Reset ingredients to defaults — custom ingredient disappears
- [ ] Close browser tab, reopen `localhost:3000` — formula quantities and prices are restored from localStorage
- [ ] `POST /calculate` round-trip must complete under 300ms (check Network tab)
- [ ] Check mobile view at 375px width — formula builder is usable, all inputs are accessible

---

*FeedFormulator v2 — streamlined build. No auth, no database, no infrastructure. Just a perfect feed calculation tool.*
