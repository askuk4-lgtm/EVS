from __future__ import annotations

from typing import Annotated, Literal, Union
from pydantic import BaseModel, Field, model_validator

AqiCategory = Literal["good", "moderate", "warning", "high"]
AqiSource = Literal["simulated_estimate", "esp32_estimate", "certified_reference"]
ConnectionState = Literal[
    "demo_simulation",
    "connecting",
    "connected",
    "disconnected",
    "error",
]
SensorQuality = Literal["nominal", "degraded", "fault"]
FilterStatus = Literal["off", "on"]
BuzzerStatus = Literal["off", "on"]
OperatingMode = Literal["automatic", "manual"]
EventType = Literal[
    "pollution_warning",
    "high_pollution_alert",
    "filtration_activated",
    "filtration_deactivated",
    "sensor_anomaly",
    "smoke_anomaly",
]
EventSeverity = Literal["info", "warning", "critical", "anomaly"]
EventStatus = Literal["active", "resolved"]
ProviderErrorCode = Literal[
    "NOT_CONNECTED",
    "STREAM_TIMEOUT",
    "VALIDATION_FAILED",
    "HARDWARE_UNAVAILABLE",
]


class TelemetryReading(BaseModel):
    """Shared telemetry contract aligned with frontend/src/lib/telemetry/schema.ts."""

    device_id: str = Field(min_length=1)
    timestamp: int = Field(gt=0)
    dust_adc_raw: float = Field(ge=0, le=4095)
    dust_estimate_ug_m3: float = Field(ge=0, le=1000)
    temperature_c: float = Field(ge=-20, le=80)
    relative_humidity_pct: float = Field(ge=0, le=100)
    aqi_value: float = Field(ge=0, le=500)
    aqi_source: AqiSource
    filter_status: FilterStatus
    buzzer_status: BuzzerStatus
    operating_mode: OperatingMode
    sensor_quality: SensorQuality
    aqi_category: AqiCategory
    ambient_estimate_ug_m3: float = Field(ge=0, le=1000)
    pre_filtration_aqi: float = Field(ge=0, le=500)
    post_filtration_aqi: float = Field(ge=0, le=500)
    manual_override: bool
    smoke_anomaly_active: bool


class DeviceConfig(BaseModel):
    device_name: str = Field(default="AERONICS Node 01", min_length=1, max_length=60)
    device_id: str = Field(default="AER-ESP32-01", min_length=3, max_length=40)
    warning_threshold: int = Field(default=100, ge=40, le=140)
    high_pollution_threshold: int = Field(default=150, ge=80, le=300)
    recovery_threshold: int = Field(default=60, ge=10, le=100)
    recovery_duration_sec: int = Field(default=8, ge=2, le=60)
    operating_mode: OperatingMode = "automatic"
    manual_filter_on: bool = False
    buzzer_enabled: bool = True
    buzzer_muted: bool = False
    simulation_speed: float = Field(default=1.0, ge=0.5, le=4.0)

    @model_validator(mode="after")
    def validate_threshold_order(self) -> DeviceConfig:
        if self.recovery_threshold >= self.warning_threshold:
            raise ValueError("Recovery threshold must be below the warning threshold.")
        if self.warning_threshold >= self.high_pollution_threshold:
            raise ValueError("Warning threshold must be below the high pollution threshold.")
        return self


class EventRecord(BaseModel):
    id: str
    type: EventType
    severity: EventSeverity
    title: str
    description: str
    timestamp: int = Field(gt=0)
    status: EventStatus
    acknowledged: bool
    aqi_value: float | None = None


class FilterActivation(BaseModel):
    id: str
    started_at: int = Field(gt=0)
    ended_at: int | None = Field(default=None, gt=0)
    duration_sec: float = Field(ge=0)
    peak_aqi: float = Field(ge=0)
    trigger: Literal["automatic", "manual", "smoke_anomaly"]


class ProviderError(BaseModel):
    code: ProviderErrorCode
    message: str
    timestamp: int


class SetOperatingModeCommand(BaseModel):
    type: Literal["set_operating_mode"]
    mode: OperatingMode


class SetFilterCommand(BaseModel):
    type: Literal["set_filter"]
    on: bool


class SetBuzzerMuteCommand(BaseModel):
    type: Literal["set_buzzer_mute"]
    muted: bool


class SetThresholdsCommand(BaseModel):
    type: Literal["set_thresholds"]
    warning_threshold: int = Field(ge=40, le=140)
    high_pollution_threshold: int = Field(ge=80, le=300)
    recovery_threshold: int = Field(ge=10, le=100)
    recovery_duration_sec: int = Field(ge=2, le=60)


DeviceCommand = Annotated[
    Union[
        SetOperatingModeCommand,
        SetFilterCommand,
        SetBuzzerMuteCommand,
        SetThresholdsCommand,
    ],
    Field(discriminator="type"),
]


class CommandRecord(BaseModel):
    id: str
    command: DeviceCommand
    received_at: int
    status: Literal["accepted", "queued", "rejected"]
    message: str


class DeviceStatusResponse(BaseModel):
    device_id: str
    connection: ConnectionState
    hardware_connected: bool
    readings_buffered: int
    latest_timestamp: int | None = None
    last_error: ProviderError | None = None


class TelemetryIngestResponse(BaseModel):
    accepted: bool
    reading: TelemetryReading
    readings_buffered: int


class CommandResponse(BaseModel):
    accepted: bool
    record: CommandRecord
    config: DeviceConfig
