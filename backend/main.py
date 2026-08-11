import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from schemas import (CalculateRequest, CalculateResponse,
                     OptimizeRequest, OptimizeResponse)
from formulation_engine import FormulationEngine
from optimizer import OptimizerService
from ingredients_data import DEFAULT_INGREDIENTS, DEFAULT_ADDITIVES, DEFAULT_TARGETS

app = FastAPI(title="FeedFormulator API", version="2.0.0")

# CORS middleware configuration
# allow_origin_regex covers all Vercel preview and production URLs
# FRONTEND_URL env var adds any additional custom domain if needed
ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

frontend_url = os.environ.get("FRONTEND_URL")
if frontend_url:
    ALLOWED_ORIGINS.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)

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

@app.get("/ingredients")
def get_ingredients():
    return DEFAULT_INGREDIENTS

@app.get("/additives")
def get_additives():
    return DEFAULT_ADDITIVES

@app.get("/targets")
def get_targets():
    return DEFAULT_TARGETS

@app.get("/health")
def health():
    return {"status": "ok"}
