from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.tenant import Tenant
from app.models.user import User, UserRole
from app.models.system_log import SystemLog
from app.dependencies import require_role
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/api/admin", tags=["Admin"])


class TenantResponse(BaseModel):
    id: str
    name: str
    domain: str
    plan: str
    is_active: bool
    max_users: int
    created_at: datetime

    class Config:
        from_attributes = True


class TenantUpdate(BaseModel):
    is_active: Optional[bool] = None
    plan: Optional[str] = None
    max_users: Optional[int] = None
    notes: Optional[str] = None


class LogResponse(BaseModel):
    id: str
    tenant_id: Optional[str] = None
    user_id: Optional[str] = None
    action: str
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/tenants", response_model=List[TenantResponse])
def list_tenants(
    db: Session = Depends(get_db),
    _: User = Depends(require_role(UserRole.superadmin)),
):
    return db.query(Tenant).order_by(Tenant.created_at.desc()).all()


@router.put("/tenants/{tenant_id}", response_model=TenantResponse)
def update_tenant(
    tenant_id: str,
    data: TenantUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_role(UserRole.superadmin)),
):
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(tenant, field, value)
    db.commit()
    db.refresh(tenant)
    return tenant


@router.get("/logs", response_model=List[LogResponse])
def get_system_logs(
    tenant_id: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: User = Depends(require_role(UserRole.superadmin)),
):
    q = db.query(SystemLog)
    if tenant_id:
        q = q.filter(SystemLog.tenant_id == tenant_id)
    return q.order_by(SystemLog.created_at.desc()).limit(limit).all()


@router.get("/stats")
def get_system_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_role(UserRole.superadmin)),
):
    return {
        "total_tenants": db.query(Tenant).count(),
        "active_tenants": db.query(Tenant).filter(Tenant.is_active == True).count(),
        "total_users": db.query(User).count(),
        "active_users": db.query(User).filter(User.is_active == True).count(),
    }
