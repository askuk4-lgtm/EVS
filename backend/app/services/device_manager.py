from __future__ import annotations

import os
import time
import uuid
from collections import deque
from typing import Deque

from app.schemas import (
    CommandRecord,
    ConnectionState,
    DeviceCommand,
    DeviceConfig,
    DeviceStatusResponse,
    ProviderError,
    SetBuzzerMuteCommand,
    SetFilterCommand,
    SetOperatingModeCommand,
    SetThresholdsCommand,
    TelemetryReading,
)


def _now_ms() -> int:
    return int(time.time() * 1000)


class DeviceManager:
    """In-memory coordinator for telemetry ingestion and ESP32 command dispatch.

    Hardware connectivity stays explicitly `disconnected` until a real
    MQTT/ESP32 bridge is wired in.
    """

    def __init__(self, device_id: str | None = None, max_history: int | None = None) -> None:
        resolved_device_id = device_id or os.getenv("DEVICE_ID", "AER-ESP32-01")
        resolved_max_history = max_history or int(os.getenv("MAX_HISTORY_POINTS", "2016"))

        self.config = DeviceConfig(device_id=resolved_device_id)
        self.connection: ConnectionState = "disconnected"
        self.hardware_connected: bool = False
        self.last_error: ProviderError | None = ProviderError(
            code="HARDWARE_UNAVAILABLE",
            message="No ESP32 hardware or MQTT broker is connected to this backend yet.",
            timestamp=_now_ms(),
        )
        self._history: Deque[TelemetryReading] = deque(maxlen=resolved_max_history)
        self._commands: Deque[CommandRecord] = deque(maxlen=200)

    def ingest_telemetry(self, reading: TelemetryReading) -> TelemetryReading:
        self._history.append(reading)

        # Mark hardware connected after receiving real ESP32 telemetry
        self.connection = "connected"
        self.hardware_connected = True
        self.last_error = None

        return reading

    def get_latest(self) -> TelemetryReading | None:
        return self._history[-1] if self._history else None

    def get_history(self, limit: int = 200) -> list[TelemetryReading]:
        if limit <= 0:
            return []
        items = list(self._history)
        return items[-limit:]

    def get_status(self) -> DeviceStatusResponse:
        latest = self.get_latest()
        return DeviceStatusResponse(
            device_id=self.config.device_id,
            connection=self.connection,
            hardware_connected=self.hardware_connected,
            readings_buffered=len(self._history),
            latest_timestamp=latest.timestamp if latest else None,
            last_error=self.last_error,
        )

    def apply_command(self, command: DeviceCommand) -> CommandRecord:
        candidate = self.config.model_dump()
        message = "Command accepted in backend state."

        if isinstance(command, SetOperatingModeCommand):
            candidate["operating_mode"] = command.mode
            message = f"Operating mode set to {command.mode}."
        elif isinstance(command, SetFilterCommand):
            candidate["manual_filter_on"] = command.on
            message = f"Manual filter target set to {'ON' if command.on else 'OFF'}."
        elif isinstance(command, SetBuzzerMuteCommand):
            candidate["buzzer_muted"] = command.muted
            message = f"Buzzer muted state set to {command.muted}."
        elif isinstance(command, SetThresholdsCommand):
            candidate["warning_threshold"] = command.warning_threshold
            candidate["high_pollution_threshold"] = command.high_pollution_threshold
            candidate["recovery_threshold"] = command.recovery_threshold
            candidate["recovery_duration_sec"] = command.recovery_duration_sec
            message = "Threshold configuration updated."

        self.config = DeviceConfig.model_validate(candidate)

        record = CommandRecord(
            id=str(uuid.uuid4()),
            command=command,
            received_at=_now_ms(),
            status="accepted" if self.hardware_connected else "queued",
            message=(
                message
                if self.hardware_connected
                else f"{message} (ESP32 not connected; stored locally.)"
            ),
        )
        self._commands.append(record)
        return record

    def get_command_history(self, limit: int = 50) -> list[CommandRecord]:
        if limit <= 0:
            return []
        return list(self._commands)[-limit:]


device_manager = DeviceManager()
