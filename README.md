# Poultry Feed Optimizer 🐔🌾

An intelligent, full-stack decision-support system and linear-programming solver designed to formulate nutritionally balanced, lowest-cost poultry feed mixes. Operating on the official **Bureau of Indian Standards (BIS 2024)** database, it helps poultry farmers and feed millers optimize feed recipes for Broilers, Layers, and Breeders without encountering constraint "tug-of-war" deadlocks.

---

## 📖 Project Overview

Feed constitutes **70% to 80% of total poultry production costs**. Formulating feed manually is a complex balancing act; adjusting one ingredient to satisfy a protein target inevitably alters energy, calcium, and mineral balances, resulting in expensive feed or nutrient deficits.

**The Solution:**
This application leverages a Python-based **SciPy Linear Programming Solver** on the backend and a reactive **Next.js + Tailwind CSS** dashboard on the frontend. By isolating constraints strictly to the core critical variables (Energy, Crude Protein, Calcium) and using a target relaxation feedback loop, the system solves formulation conflicts and provides optimal suggestions side-by-side with user manual recipes.

---

## 📂 Project File Structure

```
poultry-feed-optimizer/
├── backend/                        # Python FastAPI Backend
│   ├── main.py                     # API Routes and FastAPI startup
│   ├── optimizer.py                # SciPy linear programming solver and target relaxation loop
│   ├── formulation_engine.py       # Math engine for calculating batch cost and nutritional totals
│   ├── ingredients_data.py         # Master database of BIS 2024 ingredients and breed targets
│   ├── schemas.py                  # Pydantic data schemas for request/response serialization
│   └── requirements.txt            # Backend dependencies (fastapi, scipy, numpy, uvicorn)
│
├── frontend/                       # TypeScript Next.js Frontend
│   ├── app/                        # App Router Pages
│   │   ├── layout.tsx              # Sidebar (desktop) / Bottom-navigation (mobile) wrapper
│   │   ├── page.tsx                # Landing page redirect to Formula Builder
│   │   ├── formula/                # Formula Builder Workspace
│   │   ├── prices/                 # Local Market Prices tab
│   │   ├── ingredients/            # Raw Materials master list
│   │   └── saved/                  # Saved Formulas list
│   ├── components/                 # Reusable UI Components
│   │   ├── formula/                # CostPanel, IngredientAccordion, OptimizationComparisonDialog
│   │   └── ui/                     # Shadcn primitives (button, progress, dialog, tabs)
│   ├── lib/                        # Client-side Utilities
│   │   ├── api.ts                  # Axios client mapping POST/GET requests to FastAPI
│   │   ├── store.ts                # Zustand global store with localStorage persistence (v9)
│   │   └── types.ts                # TypeScript interfaces matching backend schemas
│   ├── tailwind.config.ts          # Styling tokens, animations, and typography configurations
│   └── package.json                # Frontend package manifest
```

---

## 🔄 Input and Output Flow

```
   [User Inputs]
   ├── Local Market Prices (₹/kg)
   ├── Main Division / Subtype (Targets)
   ├── Target Batch Size (kg)
   ├── Manual Quantities (kg)
   └── Processing Cost (₹/ton)
              │
              ▼
    [FastAPI Endpoint] ───────► [Formulation Engine] ───────► [Nutrient Outcomes]
              │ (Calculate / Optimize)                                │
              ▼                                                       ▼
      [SciPy Solver] ────────► [Optimal Suggestion] ───────► [Ingredient Shift Matrix]
```

### 1. User Inputs
*   **Target Selection**: Choose a Main Division (Broilers, Layers, Breeders) and specific Breed Subtype (e.g. Broiler Starter, Layer Phase II) to establish target limits.
*   **Batch Size**: Total targeted weight of the feed mix in kilograms.
*   **Market Price (₹/kg)**: Local rates for ingredients and additives.
*   **Manual Ingredient Quantities (kg)**: Custom recipe weights entered by the user.
*   **Processing Cost**: Fixed overhead fee per ton (e.g., labor, milling, grinding).

### 2. System Outputs
*   **Real-time Cost Sheet**: Total Batch Cost, Processing Fee, and Cost/kg.
*   **Three-Batch Nutritional Profile**:
    *   **Batch 1 (Core Target Nutrients)**: Energy, Crude Protein, Calcium.
    *   **Batch 2 (Secondary Nutrients)**: Fat, Fibre, Threonine, Met+Cys, Sodium, Chloride, Potassium, Linoleic Acid.
    *   **Batch 3 (Yield Suggestions)**: Lysine, Methionine, Phosphorus (displays deficit warnings or optimal surplus status).
*   **Comparative Analysis Dialog**: Side-by-side matrix showcasing Manual vs. AI-Optimized ingredient weights, individual ingredient shift deltas ($\Delta$ in kg), total savings, and nutrient comparison.
*   **Warning Systems**: Strict warnings for safety thresholds (HCN, Aflatoxin B1, Gossypol) and forbidden growth promoters.

---

## 🧮 Optimization Algorithm Steps

The backend solver employs the Simplex/Interior-Point algorithms via `scipy.optimize.linprog` to compute the lowest-cost feed mix:

1.  **Objective Function**:
    Minimize the total ingredient cost:
    $$\text{Minimize } \sum_{i=1}^n c_i x_i$$
    Where $c_i$ is the user-provided market price per kg for ingredient $i$, and $x_i$ is the weight (kg) of ingredient $i$.

2.  **Strict Weight Bounds**:
    Locks the total weight to equal the batch size:
    $$\sum_{i=1}^n x_i = \text{requested\_batch\_kg}$$

3.  **Nutrient Constraint Space**:
    Limits calculations strictly to Batch 1 constraints to avoid formulation locks:
    $$\text{Target Min} \le \text{Nutrient Value} \le \text{Target Max}$$
    *   **Energy**: $2900 - 3100 \text{ kcal/kg}$ (typical Broiler bounds)
    *   **Crude Protein (CP)**: $21\% - 23\%$
    *   **Calcium**: $0.9\% - 1.2\%$

4.  **Toxicological Boundaries**:
    Ensures safe formulation by setting limits on toxic compounds:
    *   **Aflatoxin B1**: $\le 20.0 \text{ ppb}$
    *   **Free Gossypol**: $\le 20.0 \text{ ppm}$
    *   **Hydrocyanic Acid (HCN)**: $\le 10.0 \text{ ppm}$

5.  **Growth Promoter Restrictions**:
    Medically important antibiotics (e.g., colistin, tetracycline) are locked to `0.0` kg to comply with poultry health and export safety standards.

6.  **Progressive Relaxation Loop**:
    If the LP solver fails to find a solution under strict parameters (Infeasible status):
    *   **Step A**: Relax Min/Max targets by $10\%$ and re-solve.
    *   **Step B**: If still infeasible, relax targets by $25\%$ and re-solve.
    *   **Step C**: If still infeasible, relax targets by $50\%$ and re-solve.
    *   **Step D**: If still infeasible, return the user's manual recipe as a fallback, displaying an Infeasible Warning Alert in the UI comparison matrix.

---

## ✨ Features

*   **Interactive Onboarding Tour**: A 4-step guided walk-through that guides users from entering prices to running the optimizer.
*   **Debounced Calculations**: Automatically recalculates costs and nutrients in the background (400ms debounce) as the user types quantities, preventing UI lag.
*   **Zustand Version 9 Migration**: Automatic version-handling migration that resets local storage cache on database changes.
*   **Dynamic Comparison Matrix**: A comparative shift panel showing cost differences, total savings, and ingredient increases or decreases needed.
*   **Tabbed Nutritional Profile Groups**: Reorganized UI tabs separating Core, Secondary, and Suggestion nutrients.
*   **Save & Load Snapshots**: Bookmark formulations to the "Saved Formulas" section to quickly restore snapshots.

---

## 🚶 User Behavior & Application Tour

When a user visits the application, they are routed through a guided, step-by-step tour:

1.  **Step 1: Set Market Rates**: The landing page hides the ingredient panels and displays a welcome card prompting the user to set up local ingredient prices first.
2.  **Step 2: Enter Local Prices**: Clicking the prompt takes the user to the **Local Market Prices** tab. They input current market rates (₹/kg) for their available ingredients and click **Proceed to Formula Builder**.
3.  **Step 3: Choose Targets & Batch Size**: The user is navigated back to the Formula Builder. The ingredient panels are now unlocked. The tour banner instructs them to select a flock breed, subtype, specify batch size, and manually enter ingredient weights.
4.  **Step 4: Run Auto-Optimize**: The user clicks **Auto-Optimize** in the right-hand panel, reviews the side-by-side comparison in the overlay modal, and clicks **Apply** to import the optimized mix into the workspace.

---

## 🛠️ Usage and Local Setup

### Backend (FastAPI)
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install Python packages:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the FastAPI local server:
   ```bash
   python -m uvicorn main:app --reload --port 8000
   ```

### Frontend (Next.js)
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the Next.js development server:
   ```bash
   pnpm dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.
