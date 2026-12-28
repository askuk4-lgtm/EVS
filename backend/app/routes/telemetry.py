from fastapi import APIRouter, HTTPException, Query

from app.schemas import (
    DeviceConfig,
    DeviceStatusResponse,
    TelemetryIngestResponse,
    TelemetryReading,
)
from app.services.device_manager import device_manager

router = APIRouter(prefix="/api/telemetry", tags=["telemetry"])


@router.get("/status", response_model=DeviceStatusResponse)
def get_device_status() -> DeviceStatusResponse:
    return device_manager.get_status()


@router.get("/config", response_model=DeviceConfig)
def get_device_config() -> DeviceConfig:
    return device_manager.config


@router.get("/latest", response_model=TelemetryReading)
def get_latest_telemetry() -> TelemetryReading:
    latest = device_manager.get_latest()
    if latest is None:
        raise HTTPException(
            status_code=404,
            detail="No telemetry readings received yet.",
        )
    return latest


@router.get("/history", response_model=list[TelemetryReading])
def get_telemetry_history(
    limit: int = Query(default=200, ge=1, le=2016),
) -> list[TelemetryReading]:
    return device_manager.get_history(limit=limit)


@router.post("/ingest", response_model=TelemetryIngestResponse, status_code=201)
def ingest_telemetry(reading: TelemetryReading) -> TelemetryIngestResponse:
    stored = device_manager.ingest_telemetry(reading)
    return TelemetryIngestResponse(
        accepted=True,
        reading=stored,
        readings_buffered=device_manager.get_status().readings_buffered,
    )
