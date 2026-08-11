# Poultry Feed Optimizer 🐔🌾

An intelligent, full-stack decision-support system and linear-programming solver designed to formulate nutritionally balanced, lowest-cost poultry feed mixes. Operating on the official **Bureau of Indian Standards (BIS) IS 1374 : 2024** nutrient database, it helps poultry farmers, feed millers, and nutritionists optimize feed recipes for Broilers, Layers, and Breeders — covering 18 breed-specific life-stage targets and 37 raw materials.

---

## 📖 Project Overview

Feed constitutes **70 – 80 % of total poultry production costs**. Formulating feed manually is a complex balancing act — adjusting one ingredient to satisfy a protein target inevitably alters energy, calcium, and mineral balances, resulting in expensive feed or nutrient deficits.

**The Solution:**
This application leverages a Python-based **SciPy Linear Programming Solver** (`scipy.optimize.linprog` — HiGHS method) on the backend and a reactive **Next.js 16 + Tailwind CSS v4 + shadcn/ui** dashboard on the frontend. By isolating optimizer constraints to the three core critical variables (Energy, Crude Protein, Calcium) and using a progressive target relaxation feedback loop, the system solves formulation conflicts while reporting the full BIS 2024 nutrient profile — 14 nutrients plus 3 toxicological safety markers — alongside the user's manual recipe.

---

## ✨ Key Features

- **37 BIS 2024 Raw Materials** — Energy grains, protein sources, oilcakes, minerals, amino acids, fats, and specialty ingredients with 14 nutritional parameters each.
- **18 Breed-Specific Targets** across 4 BIS categories: Broiler Feeds, Layer Feeds, Broiler Breeder Feeds, and Layer Breeder Feeds.
- **14 Nutrient Tracking** — Energy (kcal/kg), Crude Protein, Fat, Fibre, Calcium, Lysine, Methionine, Available Phosphorus, Threonine, Methionine+Cysteine, Sodium, Chloride, Potassium, and Linoleic Acid.
- **3 Toxicological Safety Markers** — Aflatoxin B1 (≤ 20 ppb), Free Gossypol (≤ 20 ppm), Hydrocyanic Acid (≤ 10 ppm).
- **Growth Promoter Restrictions** — Medically important antibiotics (colistin, tetracycline, etc.) are locked to 0 kg to comply with BIS Clause 4.2.
- **Per-Ingredient Inclusion Bounds** — Set minimum and maximum kg limits per ingredient for the optimizer.
- **Progressive Relaxation Loop** — If the LP solver fails under strict constraints, targets are relaxed by 10 %, 25 %, then 50 % before falling back to the user's manual recipe.
- **Side-by-Side Comparison Dialog** — Manual vs. AI-Optimized ingredient weights, individual shift deltas (Δ kg), total savings, and full nutrient comparison.
- **Interactive Onboarding Tour** — A guided 4-step walk-through from entering prices to running the optimizer.
- **Debounced Auto-Calculate** — Costs and nutrients recalculate in the background (400 ms debounce) as the user types, with no manual button press required.
- **Save & Load Formula Snapshots** — Bookmark formulations to quickly restore later.
- **Fully Offline-Capable** — All user data persists in `localStorage` via Zustand; no database or login required.
- **Mobile & Desktop Responsive** — Sidebar navigation on desktop, bottom navigation bar on mobile.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | Next.js 16 (App Router) |
| Frontend Styling | Tailwind CSS v4 |
| Frontend Components | shadcn/ui v4 |
| Frontend State | Zustand v5 with `persist` middleware |
| Backend Framework | FastAPI (Python 3.11+) |
| Schema Validation | Pydantic v2 |
| Optimizer | SciPy (`linprog` — HiGHS method) + NumPy |
| Package Manager (FE) | pnpm |
| Package Manager (BE) | pip |

**No database. No authentication. No Docker required.**

---

## 📂 Project File Structure

```
poultry-feed-optimizer/
├── backend/                           # Python FastAPI Backend
│   ├── main.py                        # API routes, CORS, FastAPI startup
│   ├── optimizer.py                   # SciPy LP solver with progressive relaxation loop
│   ├── formulation_engine.py          # Math engine: batch cost, nutrient totals, warnings
│   ├── ingredients_data.py            # BIS 2024 master database (37 ingredients, 18 targets)
│   ├── schemas.py                     # Pydantic v2 schemas (14 nutrients + 3 toxicological markers)
│   └── requirements.txt              # fastapi, uvicorn, pydantic, scipy, numpy
│
├── frontend/                          # TypeScript Next.js Frontend
│   ├── app/                           # App Router Pages
│   │   ├── layout.tsx                 # Sidebar (desktop) / bottom-nav (mobile) wrapper
│   │   ├── page.tsx                   # Landing page redirect to /formula
│   │   ├── formula/page.tsx           # Formula Builder workspace (primary page)
│   │   ├── prices/page.tsx            # Local Market Prices editor
│   │   ├── ingredients/page.tsx       # Raw Materials master list (inline editable)
│   │   ├── targets/page.tsx           # BIS 2024 breed target cards
│   │   └── saved/page.tsx             # Saved Formulas list
│   ├── components/
│   │   ├── LayoutWrapper.tsx          # Responsive sidebar/bottom-nav navigation
│   │   ├── formula/
│   │   │   ├── CostPanel.tsx          # Real-time cost sheet + nutrient bars + save/optimize
│   │   │   ├── IngredientAccordion.tsx # Category-grouped ingredient input rows
│   │   │   ├── AdditiveSection.tsx     # Additives & medicines table
│   │   │   ├── NutrientBar.tsx        # Color-coded nutrient progress bar
│   │   │   └── OptimizationComparisonDialog.tsx  # Manual vs. AI side-by-side matrix
│   │   └── ui/                        # shadcn/ui primitives
│   ├── lib/
│   │   ├── api.ts                     # Axios client → FastAPI (calculate, optimize, health)
│   │   ├── store.ts                   # Zustand v5 global store with localStorage (version 10)
│   │   ├── ingredients-data.ts        # BIS 2024 default ingredients, additives, and targets
│   │   ├── types.ts                   # TypeScript interfaces matching backend schemas
│   │   └── utils.ts                   # Utility functions (cn, etc.)
│   ├── tailwind.config.ts             # Styling tokens, animations, typography
│   └── package.json                   # Frontend package manifest
│
├── specs/
│   └── system_prompt.md               # Full project specification and task execution guide
│
├── .github/workflows/                 # CI/CD configuration
└── README.md
```

---

## 🔄 Input and Output Flow

```
   [User Inputs]
   ├── Local Market Prices (₹/kg)
   ├── Main Division / Breed Subtype (BIS 2024 Target)
   ├── Target Batch Size (kg)
   ├── Manual Ingredient Quantities (kg)
   ├── Per-Ingredient Inclusion Bounds (min/max kg)
   └── Processing Cost (₹/ton)
              │
              ▼
    [FastAPI Backend]
    ├─── POST /calculate ──► [Formulation Engine] ──► [14 Nutrient Outcomes + 3 Toxin Markers]
    │                                                        │
    └─── POST /optimize ───► [SciPy LP Solver] ───► [Optimal Mix + Comparison Matrix]
                                    │
                              (Progressive Relaxation:
                               10% → 25% → 50% → Fallback)
```

### User Inputs
- **Target Selection**: Choose from 18 BIS 2024 breed-specific targets across 4 categories (Broiler Feeds, Layer Feeds, Broiler Breeder Feeds, Layer Breeder Feeds).
- **Batch Size**: Total targeted weight of the feed mix in kilograms (e.g. 50 kg, 100 kg, 1000 kg).
- **Market Prices (₹/kg)**: Local rates for each ingredient and additive.
- **Manual Ingredient Quantities (kg)**: Custom recipe weights entered by the user.
- **Inclusion Bounds**: Optional per-ingredient minimum/maximum kg constraints for the optimizer.
- **Processing Cost**: Fixed overhead fee per ton (labour, milling, grinding, equipment).

### System Outputs
- **Real-time Cost Sheet**: Total Batch Cost, Processing Fee, and Cost/kg — auto-calculated with 400 ms debounce.
- **Three-Tab Nutritional Profile**:
  - **Batch 1 (Core Targets)**: Energy, Crude Protein, Calcium.
  - **Batch 2 (Secondary Nutrients)**: Fat, Fibre, Threonine, Met+Cys, Sodium, Chloride, Potassium, Linoleic Acid.
  - **Batch 3 (Yield Suggestions)**: Lysine, Methionine, Available Phosphorus.
- **Toxicological Safety Panel**: Aflatoxin B1, Free Gossypol, Hydrocyanic Acid levels with violation warnings.
- **Comparative Analysis Dialog**: Side-by-side Manual vs. Optimized ingredient weights, shift deltas (Δ kg), cost savings, and full nutrient comparison.

---

## 🧮 Optimization Algorithm

The backend solver employs the **HiGHS Simplex/Interior-Point** algorithm via `scipy.optimize.linprog`:

### 1. Objective Function
Minimize total ingredient cost:

$$\text{Minimize } \sum_{i=1}^n c_i x_i$$

Where $c_i$ = market price per kg, $x_i$ = weight (kg) of ingredient $i$.

### 2. Weight Equality Constraint
Locks total weight to the exact requested batch size:

$$\sum_{i=1}^n x_i = \text{requested\_batch\_kg}$$

### 3. Nutrient Constraint Space
Only the three core critical nutrients are constrained to avoid formulation deadlocks:
- **Energy** (kcal/kg): ≥ target minimum
- **Crude Protein** (%): ≥ target minimum
- **Calcium** (%): ≥ target minimum, ≤ target maximum (when defined)

### 4. Toxicological Safety Boundaries
- **Aflatoxin B1**: ≤ 20.0 ppb
- **Free Gossypol**: ≤ 20.0 ppm
- **Hydrocyanic Acid (HCN)**: ≤ 10.0 ppm

### 5. Growth Promoter Restrictions (BIS Clause 4.2)
Medically important antibiotics (colistin, tetracycline, chlortetracycline, oxytetracycline, bacitracin, tylosin, virginiamycin, erythromycin, neomycin, gentamicin, amoxicillin, ampicillin, penicillin, streptomycin, ciprofloxacin, enrofloxacin) are locked to 0 kg.

### 6. Per-Ingredient Inclusion Bounds
Users can set a minimum and maximum kg per ingredient. The optimizer respects these bounds:
- `min_inclusion_kg = 0` → no minimum enforced
- `max_inclusion_kg = 0` → no cap (uses full `batch_kg` as upper bound)

### 7. Progressive Relaxation Loop
If the LP solver returns infeasible under strict parameters:
1. **Step A**: Relax min/max targets by **10 %** and re-solve.
2. **Step B**: Relax by **25 %** and re-solve.
3. **Step C**: Relax by **50 %** and re-solve.
4. **Step D**: Return the user's manual recipe as fallback with an infeasible warning.

---

## 🗃️ BIS 2024 Ingredient Database

### Raw Materials (37 ingredients across 4 categories)

| Category | Ingredients |
|---|---|
| **Energy Grains** | Maize, Bajra, Jowar, Rice (Broken), Rice Polish, Wheat, DORB, Wheat Bran |
| **Protein Sources** | Soya Bean Meal, Sunflower Meal, Rapeseed/Mustard Meal, Sesame Meal, Groundnut Expeller, Cotton Seed Meal, Fish Meal, Meat Cum Bone Meal, GN Rotary, Linseed Meal, Coconut Meal, Guar Meal, Blood Meal |
| **Minerals** | Limestone Powder, DCP, MCP, Shell Grit, Stone Grit, Bone Meal |
| **Amino Acids** | Lysine, Methionine |

### Breed Targets (18 life-stage targets across 4 BIS categories)

| Category | Targets |
|---|---|
| **A. Broiler Feeds** | BSF (1–10 days), BGF (11–21 days), BFF (22 days to market) |
| **B. Layer Feeds** | CFL (0–8 wk), GFL (9–16 wk), PFL (17–18 wk), LFP-I (19–45 wk), LFP-II (46–72 wk) |
| **C. Broiler Breeder Feeds** | BCFB (0–6 wk), BGFB (7–20 wk), BPFB (21–23 wk), BLFB (23+ wk), BBFM (23+ wk, male) |
| **D. Layer Breeder Feeds** | CFLB (0–8 wk), GFLB (9–16 wk), PFLB (17–18 wk), BLF (19+ wk), BLFM (19+ wk, male) |

### Additives & Supplements (11 default)

Choline, Trace Minerals, Liver Powder, Toxin Binder, Vitamin Premix, Vitamin D3, Enzyme (Phytase), Enzyme (Xylanase), Acidifier, Soda Salt, Common Salt.

---

## 🚶 User Workflow & Application Tour

1. **Step 1 — Set Market Rates**: Landing page prompts the user to set local ingredient prices first.
2. **Step 2 — Enter Local Prices**: Navigate to the **Prices** tab, input current ₹/kg rates for available ingredients, click **Proceed to Formula Builder**.
3. **Step 3 — Choose Targets & Build Recipe**: Select a BIS 2024 breed target, set batch size, and manually enter ingredient weights. Costs and nutrients auto-calculate as you type.
4. **Step 4 — Run Auto-Optimize**: Click **Auto-Optimize**, review the side-by-side comparison in the overlay dialog, and click **Apply** to import the optimized mix.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/calculate` | Calculate nutrient profile and cost breakdown for a manual recipe |
| `POST` | `/optimize` | Run the LP solver to find the lowest-cost valid formula |
| `GET` | `/ingredients` | Returns the full BIS 2024 ingredient database (37 items) |
| `GET` | `/additives` | Returns the default additives list (11 items) |
| `GET` | `/targets` | Returns all 18 BIS 2024 breed targets |
| `GET` | `/health` | Health check (`{"status": "ok"}`) |

---

## 🛠️ Usage and Local Setup

### Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
API docs available at: [http://localhost:8000/docs](http://localhost:8000/docs)

### Frontend (Next.js)
```bash
cd frontend
pnpm install
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment

Create `frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

No database. No Docker required. Two terminal windows — backend and frontend. That's it.

---

## 🚀 Vercel Deployment

The app is deployed as **two separate Vercel projects** from the same repo — one for the Next.js frontend, one for the FastAPI backend.

| Project | Root Directory | Framework | Key Env Var |
|---|---|---|---|
| Frontend | `frontend` | Next.js | `NEXT_PUBLIC_API_URL` = backend Vercel URL |
| Backend | `backend` | Other | `FRONTEND_URL` = frontend Vercel URL |

**Setup:**
1. Import the repo twice on [vercel.com/new](https://vercel.com/new) — once with root `frontend`, once with root `backend`.
2. Set the environment variables on each project (see table above).
3. Redeploy both after setting env vars.
4. Verify: `GET /health` on the backend URL should return `{"status": "ok"}`.



## 📊 Local Storage Strategy

All user data lives in the browser via Zustand `persist` middleware (store version 10). No server writes needed.

**What is stored:**
- Ingredient list (editable copy of BIS 2024 defaults)
- Current formula quantities (kg per ingredient)
- Additive quantities and prices
- Local market prices (₹/kg)
- Per-ingredient inclusion bounds (min/max kg)
- Active nutritional target
- Saved formula snapshots
- Fixed processing cost per ton
- Batch size
- Onboarding tour progress

**Automatic migration** handles version bumps — when the BIS 2024 database is updated, the store resets gracefully to sync with new data while preserving compatible user data.

---

## 📋 Verification Checklist

- [ ] Backend starts with no errors and `GET /health` returns 200
- [ ] `GET /ingredients` returns all 37 BIS 2024 ingredients
- [ ] `GET /targets` returns all 18 breed targets
- [ ] Frontend loads at `localhost:3000` with no console errors
- [ ] Formula builder: enter quantities and prices — cost/kg auto-updates within 500 ms
- [ ] Nutrient bars show grey (no target), green/red/amber (with target selected)
- [ ] Optimizer returns valid results for Broiler Starter target
- [ ] Progressive relaxation activates when strict constraints are infeasible
- [ ] Save formula → appears in Saved Formulas page
- [ ] Prices page → update price → formula builder reflects the change
- [ ] Close/reopen browser → all data restored from localStorage
- [ ] Mobile view (375px) — formula builder is usable, all inputs accessible

---

*Poultry Feed Optimizer — built on BIS IS 1374 : 2024 standards. No auth, no database, no infrastructure. Just a precise, cost-effective feed formulation tool for Indian poultry farmers.*
