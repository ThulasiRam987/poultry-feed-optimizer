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
