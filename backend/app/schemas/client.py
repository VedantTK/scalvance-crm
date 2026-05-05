from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr
from app.models.client import ClientStatus


class ClientCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    status: ClientStatus = ClientStatus.lead
    notes: Optional[str] = None
    address: Optional[str] = None
    group_id: Optional[str] = None


class ClientUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    status: Optional[ClientStatus] = None
    notes: Optional[str] = None
    address: Optional[str] = None
    group_id: Optional[str] = None


class ClientResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    status: str
    notes: Optional[str] = None
    address: Optional[str] = None
    group_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ClientListResponse(BaseModel):
    total: int
    clients: List[ClientResponse]
