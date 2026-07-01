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
        
        # New BIS 2024 Fields:
        total_threonine_kg = sum(i.quantity_kg * i.threonine_pct / 100.0 for i in active)
        total_met_cys_kg = sum(i.quantity_kg * i.methionine_cysteine_pct / 100.0 for i in active)
        total_sodium_kg = sum(i.quantity_kg * i.sodium_pct / 100.0 for i in active)
        total_chloride_kg = sum(i.quantity_kg * i.chloride_pct / 100.0 for i in active)
        total_potassium_kg = sum(i.quantity_kg * i.potassium_pct / 100.0 for i in active)
        total_linoleic_kg = sum(i.quantity_kg * i.linoleic_acid_pct / 100.0 for i in active)
        
        # Toxicological markers (weighted average ppb/ppm in batch)
        total_aflatoxin = sum(i.quantity_kg * i.aflatoxin_b1_ppb for i in active)
        total_gossypol = sum(i.quantity_kg * i.free_gossypol_ppm for i in active)
        total_hydrocyanic = sum(i.quantity_kg * i.hydrocyanic_acid_ppm for i in active)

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
            
            # New BIS 2024 Fields:
            "threonine_pct":           round(total_threonine_kg / total_batch_kg * 100.0, 4),
            "methionine_cysteine_pct": round(total_met_cys_kg / total_batch_kg * 100.0, 4),
            "sodium_pct":              round(total_sodium_kg / total_batch_kg * 100.0, 4),
            "chloride_pct":            round(total_chloride_kg / total_batch_kg * 100.0, 4),
            "potassium_pct":           round(total_potassium_kg / total_batch_kg * 100.0, 4),
            "linoleic_acid_pct":       round(total_linoleic_kg / total_batch_kg * 100.0, 4),
            "aflatoxin_b1_ppb":        round(total_aflatoxin / total_batch_kg, 4),
            "free_gossypol_ppm":       round(total_gossypol / total_batch_kg, 4),
            "hydrocyanic_acid_ppm":    round(total_hydrocyanic / total_batch_kg, 4),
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

        # Toxic safety threshold warning checks:
        if profile["aflatoxin_b1_ppb"] > 20.0:
            warnings.append(f"Aflatoxin B1 level is unsafe ({profile['aflatoxin_b1_ppb']:.2f} ppb). The safe limit is 20 ppb.")
        if profile["free_gossypol_ppm"] > 20.0:
            warnings.append(f"Free Gossypol level is unsafe ({profile['free_gossypol_ppm']:.2f} ppm). The safe limit is 20 ppm.")
        if profile["hydrocyanic_acid_ppm"] > 10.0:
            warnings.append(f"Hydrocyanic Acid level is unsafe ({profile['hydrocyanic_acid_ppm']:.2f} ppm). The safe limit is 10 ppm.")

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
        zero = {
            "energy_kcal_per_kg": 0, "cp_pct": 0, "fat_pct": 0,
            "fibre_pct": 0, "calcium_pct": 0, "lysine_pct": 0,
            "methionine_pct": 0, "avail_phos_pct": 0,
            # New BIS 2024 Fields:
            "threonine_pct": 0, "methionine_cysteine_pct": 0, "sodium_pct": 0,
            "chloride_pct": 0, "potassium_pct": 0, "linoleic_acid_pct": 0,
            "aflatoxin_b1_ppb": 0, "free_gossypol_ppm": 0, "hydrocyanic_acid_ppm": 0
        }
        return CalculateResponse(
            **zero, total_batch_kg=0, ingredient_cost_total=0,
            additive_cost_total=0, fixed_cost=fixed_cost_per_ton,
            total_cost=fixed_cost_per_ton, cost_per_kg=0,
            ingredient_details=[], warnings=["Add ingredient quantities to start calculating."]
        )

if __name__ == "__main__":
    # Test suite for formulation engine
    print("Running formulation engine tests...")
    engine = FormulationEngine()

    # 1. Standard mix
    maize = IngredientInput(
        ingredient_id="maize", name="Maize", quantity_kg=400, price_per_kg=22,
        energy_kcal=3330, cp_pct=8.5, fat_pct=3.8, fibre_pct=2.5,
        calcium_pct=0.02, lysine_pct=0.25, methionine_pct=0.18, avail_phos_pct=0.068
    )
    soya = IngredientInput(
        ingredient_id="soya", name="Soya Bean Meal", quantity_kg=200, price_per_kg=40,
        energy_kcal=2325, cp_pct=46.0, fat_pct=1.0, fibre_pct=2.0,
        calcium_pct=0.29, lysine_pct=2.80, methionine_pct=0.60, avail_phos_pct=0.25
    )
    fish = IngredientInput(
        ingredient_id="fish_meal", name="Fish Meal", quantity_kg=50, price_per_kg=85,
        energy_kcal=2400, cp_pct=45.0, fat_pct=6.0, fibre_pct=0.0,
        calcium_pct=5.00, lysine_pct=2.70, methionine_pct=1.08, avail_phos_pct=2.50
    )

    result = engine.calculate([maize, soya, fish], [], fixed_cost_per_ton=680)
    print(f"Standard Batch Total: {result.total_batch_kg} kg")
    print(f"Cost per kg: Rs. {result.cost_per_kg}")
    print(f"Total Cost: Rs. {result.total_cost}")
    print(f"Energy per kg: {result.energy_kcal_per_kg} kcal")
    print(f"CP%: {result.cp_pct:.4f}%")
    print(f"Warnings: {result.warnings}")

    assert abs(result.total_batch_kg - 650) < 1e-4
    assert result.cost_per_kg > 0

    # 2. All-zero quantities
    zero_result = engine.calculate([], [], fixed_cost_per_ton=680)
    print(f"Zero batch total: {zero_result.total_batch_kg} kg")
    assert zero_result.total_batch_kg == 0
    assert zero_result.cost_per_kg == 0
    assert len(zero_result.warnings) > 0

    # 3. Additive-only formula
    choline = AdditiveInput(name="Choline", quantity_kg=5, price_per_kg=120)
    additive_result = engine.calculate([], [choline], fixed_cost_per_ton=680)
    print(f"Additive batch total: {additive_result.total_batch_kg} kg")
    print(f"Additive cost per kg: Rs. {additive_result.cost_per_kg}")
    assert additive_result.total_batch_kg == 5
    assert additive_result.cost_per_kg > 0

    print("All formulation engine tests passed successfully!")
