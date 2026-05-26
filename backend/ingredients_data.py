DEFAULT_INGREDIENTS = [
    {"ingredient_id": "maize",       "name": "Maize",          "category": "energy_grain",   "energy_kcal": 3330, "cp_pct": 8.5,  "fat_pct": 3.8,  "fibre_pct": 2.5,  "calcium_pct": 0.02, "lysine_pct": 0.25, "methionine_pct": 0.18, "avail_phos_pct": 0.068},
    {"ingredient_id": "bajra",       "name": "Bajra",           "category": "energy_grain",   "energy_kcal": 3000, "cp_pct": 11.0, "fat_pct": 5.4,  "fibre_pct": 3.0,  "calcium_pct": 0.04, "lysine_pct": 0.34, "methionine_pct": 0.26, "avail_phos_pct": 0.09},
    {"ingredient_id": "jowar",       "name": "Jowar",           "category": "energy_grain",   "energy_kcal": 3100, "cp_pct": 10.0, "fat_pct": 2.5,  "fibre_pct": 2.7,  "calcium_pct": 0.04, "lysine_pct": 0.24, "methionine_pct": 0.17, "avail_phos_pct": 0.07},
    {"ingredient_id": "rice_broken", "name": "Rice Broken",     "category": "energy_grain",   "energy_kcal": 3250, "cp_pct": 8.0,  "fat_pct": 3.0,  "fibre_pct": 3.0,  "calcium_pct": 0.08, "lysine_pct": 0.28, "methionine_pct": 0.20, "avail_phos_pct": 0.04},
    {"ingredient_id": "dorb",        "name": "DORB",            "category": "energy_grain",   "energy_kcal": 1800, "cp_pct": 15.0, "fat_pct": 2.5,  "fibre_pct": 11.0, "calcium_pct": 0.07, "lysine_pct": 0.67, "methionine_pct": 0.28, "avail_phos_pct": 0.30},
    {"ingredient_id": "soya",        "name": "Soya Bean Meal",  "category": "protein_source", "energy_kcal": 2325, "cp_pct": 46.0, "fat_pct": 1.0,  "fibre_pct": 2.0,  "calcium_pct": 0.29, "lysine_pct": 2.80, "methionine_pct": 0.60, "avail_phos_pct": 0.25},
    {"ingredient_id": "sf",          "name": "Sunflower (SF)",  "category": "protein_source", "energy_kcal": 1800, "cp_pct": 28.0, "fat_pct": 1.0,  "fibre_pct": 23.0, "calcium_pct": 0.37, "lysine_pct": 1.00, "methionine_pct": 0.60, "avail_phos_pct": 0.30},
    {"ingredient_id": "fish_meal",   "name": "Fish Meal",       "category": "protein_source", "energy_kcal": 2400, "cp_pct": 45.0, "fat_pct": 6.0,  "fibre_pct": 0.0,  "calcium_pct": 5.00, "lysine_pct": 2.70, "methionine_pct": 1.08, "avail_phos_pct": 2.50},
    {"ingredient_id": "gn_rotary",   "name": "GN Rotary",       "category": "protein_source", "energy_kcal": 2800, "cp_pct": 40.0, "fat_pct": 11.0, "fibre_pct": 8.0,  "calcium_pct": 2.45, "lysine_pct": 0.81, "methionine_pct": 2.29, "avail_phos_pct": 0.37},
    {"ingredient_id": "gn_expeller", "name": "GN Expeller",     "category": "protein_source", "energy_kcal": 2400, "cp_pct": 42.0, "fat_pct": 7.5,  "fibre_pct": 12.0, "calcium_pct": 0.16, "lysine_pct": 1.60, "methionine_pct": 0.42, "avail_phos_pct": 0.16},
    {"ingredient_id": "coconut_cake","name": "Coconut Cake",    "category": "protein_source", "energy_kcal": 800,  "cp_pct": 26.0, "fat_pct": 8.0,  "fibre_pct": 10.0, "calcium_pct": 0.10, "lysine_pct": 0.52, "methionine_pct": 0.24, "avail_phos_pct": 0.20},
    {"ingredient_id": "stone_grit",  "name": "Stone Grit",      "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 37.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 0},
    {"ingredient_id": "shell_grit",  "name": "Shell Grit",      "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 37.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 0},
    {"ingredient_id": "dcp",         "name": "DCP",             "category": "mineral",        "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 24.0, "lysine_pct": 0,    "methionine_pct": 0,    "avail_phos_pct": 17.0},
    {"ingredient_id": "lysine",      "name": "Lysine",          "category": "amino_acid",     "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 0,    "lysine_pct": 99.0, "methionine_pct": 0,    "avail_phos_pct": 0},
    {"ingredient_id": "methionine",  "name": "Methionine",      "category": "amino_acid",     "energy_kcal": 0,    "cp_pct": 0,    "fat_pct": 0,    "fibre_pct": 0,    "calcium_pct": 0,    "lysine_pct": 0,    "methionine_pct": 99.0, "avail_phos_pct": 0},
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
