from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import inference
from app.routers import train


app = FastAPI(
    title="Brain Tumor Attention Backend",
    version="0.1.0",
    description="Backend for attention-guided brain tumor classification.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(inference.router, prefix="/api")
app.include_router(train.router, prefix="/api")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
