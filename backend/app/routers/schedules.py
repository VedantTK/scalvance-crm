from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.schedule import Schedule
from app.schemas.schedule import ScheduleCreate, ScheduleUpdate, ScheduleResponse, ScheduleListResponse
from app.dependencies import get_current_active_user, get_tenant_id
from app.models.user import User, UserRole
import uuid

router = APIRouter(prefix="/api/schedules", tags=["Schedules"])


@router.get("", response_model=ScheduleListResponse)
def list_schedules(
    user_id: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    current_user: User = Depends(get_current_active_user),
):
    q = db.query(Schedule).filter(Schedule.tenant_id == tenant_id)
    
    # Group segregation for non-admins
    if current_user.role not in [UserRole.admin, UserRole.superadmin]:
        q = q.filter((Schedule.group_id == current_user.group_id) | (Schedule.group_id == None))
    if user_id:
        q = q.filter(Schedule.user_id == user_id)
    total = q.count()
    schedules = q.order_by(Schedule.start_time.asc()).offset(skip).limit(limit).all()
    return ScheduleListResponse(total=total, schedules=schedules)


@router.post("", response_model=ScheduleResponse, status_code=201)
def create_schedule(
    data: ScheduleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    tenant_id: str = Depends(get_tenant_id),
):
    schedule_data = data.model_dump()
    if "group_id" not in schedule_data or not schedule_data["group_id"]:
        schedule_data["group_id"] = current_user.group_id
        
    schedule = Schedule(
        id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        user_id=current_user.id,
        **schedule_data
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.get("/{schedule_id}", response_model=ScheduleResponse)
def get_schedule(
    schedule_id: str,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id, Schedule.tenant_id == tenant_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule


@router.put("/{schedule_id}", response_model=ScheduleResponse)
def update_schedule(
    schedule_id: str,
    data: ScheduleUpdate,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id, Schedule.tenant_id == tenant_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(schedule, field, value)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.delete("/{schedule_id}", status_code=204)
def delete_schedule(
    schedule_id: str,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id, Schedule.tenant_id == tenant_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    db.delete(schedule)
    db.commit()
