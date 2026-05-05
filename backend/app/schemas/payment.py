from typing import Optional, List
from datetime import datetime, date
from pydantic import BaseModel
from app.models.payment import PaymentStatus


class PaymentCreate(BaseModel):
    client_id: str
    invoice_number: str
    amount: float
    status: PaymentStatus = PaymentStatus.pending
    due_date: Optional[date] = None
    paid_date: Optional[date] = None
    description: Optional[str] = None
    currency: str = "USD"
    group_id: Optional[str] = None


class PaymentUpdate(BaseModel):
    amount: Optional[float] = None
    status: Optional[PaymentStatus] = None
    due_date: Optional[date] = None
    paid_date: Optional[date] = None
    description: Optional[str] = None
    currency: Optional[str] = None
    group_id: Optional[str] = None


class PaymentResponse(BaseModel):
    id: str
    tenant_id: str
    client_id: str
    group_id: Optional[str] = None
    invoice_number: str
    amount: float
    status: str
    due_date: Optional[date] = None
    paid_date: Optional[date] = None
    description: Optional[str] = None
    currency: str
    created_at: datetime

    class Config:
        from_attributes = True


class PaymentListResponse(BaseModel):
    total: int
    payments: List[PaymentResponse]


class FinanceSummary(BaseModel):
    total_revenue: float
    pending_amount: float
    overdue_amount: float
    paid_count: int
    pending_count: int
    overdue_count: int
