from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class ScheduleCreate(BaseModel):
    task_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: Optional[datetime] = None
    reminder: bool = False
    reminder_minutes: int = 30
    location: Optional[str] = None
    group_id: Optional[str] = None


class ScheduleUpdate(BaseModel):
    task_id: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    reminder: Optional[bool] = None
    reminder_minutes: Optional[int] = None
    location: Optional[str] = None


class ScheduleResponse(BaseModel):
    id: str
    tenant_id: str
    task_id: Optional[str] = None
    user_id: str
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: Optional[datetime] = None
    reminder: bool
    reminder_minutes: int
    location: Optional[str] = None
    group_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ScheduleListResponse(BaseModel):
    total: int
    schedules: List[ScheduleResponse]
