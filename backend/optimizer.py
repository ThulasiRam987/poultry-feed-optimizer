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

        # objective: minimise total ingredient cost
        prices = np.array([i.price_per_kg for i in available_ingredients])

        # Strict Property-to-Key Matrix Mapping System (no positional indices)
        NUTRIENT_MAP = {
            "energy": ("min_energy", "max_energy", "energy_kcal", 1.0),
            "cp": ("min_cp", "max_cp", "cp_pct", 100.0),
            "fat": ("min_fat", "max_fat", "fat_pct", 100.0),
            "fibre": (None, "max_fibre", "fibre_pct", 100.0),
            "calcium": ("min_calcium", "max_calcium", "calcium_pct", 100.0),
            "lysine": ("min_lysine", None, "lysine_pct", 100.0),
            "methionine": ("min_methionine", None, "methionine_pct", 100.0),
            "avail_phos": ("min_avail_phos", None, "avail_phos_pct", 100.0),
            "threonine": ("min_threonine", None, "threonine_pct", 100.0),
            "methionine_cysteine": ("min_methionine_cysteine", None, "methionine_cysteine_pct", 100.0),
            "sodium": ("min_sodium", None, "sodium_pct", 100.0),
            "chloride": ("min_chloride", None, "chloride_pct", 100.0),
            "potassium": ("min_potassium", None, "potassium_pct", 100.0),
            "linoleic_acid": ("min_linoleic_acid", None, "linoleic_acid_pct", 100.0),
        }

        # scipy linprog: minimise c @ x  subject to  A_ub @ x <= b_ub
        # For >= constraints negate both sides.
        A_ub, b_ub = [], []

        for key, (min_key, max_key, ing_attr, divisor) in NUTRIENT_MAP.items():
            # Get coefficient vector for this nutrient across all ingredients
            coeff = np.array([getattr(i, ing_attr, 0.0) / divisor for i in available_ingredients])

            # Enforce minimum constraint if defined and greater than zero
            if min_key:
                min_val = getattr(target, min_key, None)
                if min_val is not None and min_val > 0.0:
                    A_ub.append(-coeff)
                    b_ub.append(-(min_val / divisor) * requested_batch_kg)

            # Enforce maximum constraint if defined and greater than zero
            if max_key:
                max_val = getattr(target, max_key, None)
                if max_val is not None and max_val > 0.0:
                    A_ub.append(coeff)
                    b_ub.append((max_val / divisor) * requested_batch_kg)

        # Toxicological safety constraints:
        # 1. Aflatoxin B1 <= 20.0 ppb
        aflatoxin_coeffs = np.array([getattr(i, "aflatoxin_b1_ppb", 0.0) for i in available_ingredients])
        if np.any(aflatoxin_coeffs > 0):
            A_ub.append(aflatoxin_coeffs)
            b_ub.append(20.0 * requested_batch_kg)

        # 2. Free Gossypol <= 20.0 ppm
        gossypol_coeffs = np.array([getattr(i, "free_gossypol_ppm", 0.0) for i in available_ingredients])
        if np.any(gossypol_coeffs > 0):
            A_ub.append(gossypol_coeffs)
            b_ub.append(20.0 * requested_batch_kg)

        # 3. Hydrocyanic Acid <= 10.0 ppm
        hcn_coeffs = np.array([getattr(i, "hydrocyanic_acid_ppm", 0.0) for i in available_ingredients])
        if np.any(hcn_coeffs > 0):
            A_ub.append(hcn_coeffs)
            b_ub.append(10.0 * requested_batch_kg)

        # Use strict equality matching the EXACT requested batch size
        ones = np.ones(n)
        A_eq = [ones]
        b_eq = [requested_batch_kg]  # Locks onto exactly requested weight (e.g. 50kg, 100kg, 1000kg)

        # Medically important antibiotics (Clause 4.2 compliance)
        ANTIBIOTIC_KEYWORDS = [
            "colistin", "tetracycline", "chlortetracycline", "oxytetracycline",
            "bacitracin", "tylosin", "virginiamycin", "erythromycin", "neomycin",
            "gentamicin", "amoxicillin", "ampicillin", "penicillin", "streptomycin",
            "ciprofloxacin", "enrofloxacin", "growth promoter", "antibiotic", "antimicrobial"
        ]

        # Upper bound: allow any single ingredient to take up to the entire batch size,
        # EXCEPT medically important antibiotics which are locked to zero (x = 0)
        bounds = []
        for ing in available_ingredients:
            name_lower = ing.name.lower()
            if any(kw in name_lower for kw in ANTIBIOTIC_KEYWORDS):
                bounds.append((0.0, 0.0))
            else:
                bounds.append((0.0, requested_batch_kg))
 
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
            if qty > 0.0:  # drop negligible quantities
                dump = ing.model_dump()
                dump["quantity_kg"] = qty
                optimized_ingredients.append(
                    IngredientInput(**dump)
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
            message=f"Optimal formula found. Cost: Rs. {formulation.cost_per_kg:.2f}/kg",
            optimized_quantities=optimized_quantities,
            formulation=formulation,
        )

if __name__ == "__main__":
    # Test suite for Optimizer
    print("Running optimizer tests...")
    # Setup some test ingredients with default values and arbitrary prices
    maize = IngredientInput(
        ingredient_id="maize", name="Maize", quantity_kg=0, price_per_kg=22,
        energy_kcal=3330, cp_pct=8.5, fat_pct=3.8, fibre_pct=2.5,
        calcium_pct=0.02, lysine_pct=0.25, methionine_pct=0.18, avail_phos_pct=0.068
    )
    soya = IngredientInput(
        ingredient_id="soya", name="Soya Bean Meal", quantity_kg=0, price_per_kg=40,
        energy_kcal=2325, cp_pct=46.0, fat_pct=1.0, fibre_pct=2.0,
        calcium_pct=0.29, lysine_pct=2.80, methionine_pct=0.60, avail_phos_pct=0.25
    )
    fish = IngredientInput(
        ingredient_id="fish_meal", name="Fish Meal", quantity_kg=0, price_per_kg=85,
        energy_kcal=2400, cp_pct=45.0, fat_pct=6.0, fibre_pct=0.0,
        calcium_pct=5.00, lysine_pct=2.70, methionine_pct=1.08, avail_phos_pct=2.50
    )
    dcp = IngredientInput(
        ingredient_id="dcp", name="DCP", quantity_kg=0, price_per_kg=60,
        energy_kcal=0, cp_pct=0.0, fat_pct=0.0, fibre_pct=0.0,
        calcium_pct=24.0, lysine_pct=0.0, methionine_pct=0.0, avail_phos_pct=17.0
    )
    lys = IngredientInput(
        ingredient_id="lysine", name="Lysine", quantity_kg=0, price_per_kg=150,
        energy_kcal=0, cp_pct=0, fat_pct=0, fibre_pct=0,
        calcium_pct=0, lysine_pct=99.0, methionine_pct=0, avail_phos_pct=0
    )
    met = IngredientInput(
        ingredient_id="methionine", name="Methionine", quantity_kg=0, price_per_kg=220,
        energy_kcal=0, cp_pct=0, fat_pct=0, fibre_pct=0,
        calcium_pct=0, lysine_pct=0, methionine_pct=99.0, avail_phos_pct=0
    )
    stone = IngredientInput(
        ingredient_id="stone_grit", name="Stone Grit", quantity_kg=0, price_per_kg=5,
        energy_kcal=0, cp_pct=0, fat_pct=0, fibre_pct=0,
        calcium_pct=37.0, lysine_pct=0, methionine_pct=0, avail_phos_pct=0
    )

    ingredients = [maize, soya, fish, dcp, lys, met, stone]

    # Broiler Starter Target
    target = NutrientTarget(
        name="Broiler Starter (0–3 wk)", flock_type="broiler",
        min_energy=2900, max_energy=3100,
        min_cp=21.0, max_cp=23.0,
        min_calcium=0.90, max_calcium=1.20,
        min_lysine=1.10, min_methionine=0.50,
        min_avail_phos=0.45, max_fibre=5.0
    )

    optimizer = OptimizerService()
 
    # 1. Test standard 1000 kg batch
    res_1000 = optimizer.optimize(ingredients, target, requested_batch_kg=1000.0, fixed_cost_per_ton=680.0)
    print(f"1000kg Optimize success: {res_1000.success}")
    if res_1000.success:
        print(f"  Quantities: {res_1000.optimized_quantities}")
        print(f"  Total batch weight: {res_1000.formulation.total_batch_kg} kg")
        print(f"  Cost per kg: Rs. {res_1000.formulation.cost_per_kg}")
        assert abs(res_1000.formulation.total_batch_kg - 1000.0) < 1e-2
 
    # 2. Test small-scale 50 kg batch
    res_50 = optimizer.optimize(ingredients, target, requested_batch_kg=50.0, fixed_cost_per_ton=680.0)
    print(f"50kg Optimize success: {res_50.success}")
    if res_50.success:
        print(f"  Quantities: {res_50.optimized_quantities}")
        print(f"  Total batch weight: {res_50.formulation.total_batch_kg} kg")
        print(f"  Cost per kg: {res_50.formulation.cost_per_kg}")
        assert abs(res_50.formulation.total_batch_kg - 50.0) < 1e-2
