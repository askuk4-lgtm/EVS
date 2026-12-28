from fastapi import APIRouter, HTTPException, Query
from pydantic import ValidationError

from app.schemas import CommandRecord, CommandResponse, DeviceCommand
from app.services.device_manager import device_manager

router = APIRouter(prefix="/api/commands", tags=["commands"])


@router.post("", response_model=CommandResponse)
def send_command(command: DeviceCommand) -> CommandResponse:
    try:
        record = device_manager.apply_command(command)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors()) from exc

    return CommandResponse(
        accepted=True,
        record=record,
        config=device_manager.config,
    )


@router.get("/history", response_model=list[CommandRecord])
def get_command_history(
    limit: int = Query(default=50, ge=1, le=200),
) -> list[CommandRecord]:
    return device_manager.get_command_history(limit=limit)
