import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import commands, telemetry

load_dotenv()

app = FastAPI(
    title=os.getenv("APP_NAME", "AERONICS API"),
    version="0.1.0",
    description="FastAPI telemetry and command service scaffold for AERONICS.",
)

origins_raw = os.getenv("CORS_ORIGINS", "http://localhost:3000")
origins = [origin.strip() for origin in origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(telemetry.router)
app.include_router(commands.router)


@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "aeronics-backend",
        "env": os.getenv("APP_ENV", "development"),
    }
