from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.payment import Payment, PaymentStatus
from app.schemas.payment import (
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse, FinanceSummary
)
from app.dependencies import get_current_active_user, get_tenant_id
from app.models.user import User, UserRole
import uuid

router = APIRouter(prefix="/api/payments", tags=["Payments"])


@router.get("/summary", response_model=FinanceSummary)
def finance_summary(
    db: Session = Depends(get_db), 
    tenant_id: str = Depends(get_tenant_id),
    current_user: User = Depends(get_current_active_user)
):
    q = db.query(Payment).filter(Payment.tenant_id == tenant_id)
    
    # Group segregation for non-admins
    if current_user.role not in [UserRole.admin, UserRole.superadmin]:
        q = q.filter((Payment.group_id == current_user.group_id) | (Payment.group_id == None))
        
    # Aggregate queries need the same filter
    base_q = db.query(func.sum(Payment.amount)).filter(Payment.tenant_id == tenant_id)
    if current_user.role not in [UserRole.admin, UserRole.superadmin]:
        base_q = base_q.filter((Payment.group_id == current_user.group_id) | (Payment.group_id == None))

    total_revenue = base_q.filter(Payment.status == PaymentStatus.paid).scalar() or 0.0
    pending = base_q.filter(Payment.status == PaymentStatus.pending).scalar() or 0.0
    overdue = base_q.filter(Payment.status == PaymentStatus.overdue).scalar() or 0.0
    return FinanceSummary(
        total_revenue=float(total_revenue),
        pending_amount=float(pending),
        overdue_amount=float(overdue),
        paid_count=q.filter(Payment.status == PaymentStatus.paid).count(),
        pending_count=q.filter(Payment.status == PaymentStatus.pending).count(),
        overdue_count=q.filter(Payment.status == PaymentStatus.overdue).count(),
    )


@router.get("", response_model=PaymentListResponse)
def list_payments(
    status: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    current_user: User = Depends(get_current_active_user),
):
    q = db.query(Payment).filter(Payment.tenant_id == tenant_id)
    
    # Group segregation for non-admins
    if current_user.role not in [UserRole.admin, UserRole.superadmin]:
        q = q.filter((Payment.group_id == current_user.group_id) | (Payment.group_id == None))
    if status:
        q = q.filter(Payment.status == status)
    if client_id:
        q = q.filter(Payment.client_id == client_id)
    total = q.count()
    payments = q.order_by(Payment.created_at.desc()).offset(skip).limit(limit).all()
    return PaymentListResponse(total=total, payments=payments)


@router.post("", response_model=PaymentResponse, status_code=201)
def create_payment(
    data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    tenant_id: str = Depends(get_tenant_id),
):
    payment_data = data.model_dump()
    if "group_id" not in payment_data or not payment_data["group_id"]:
        payment_data["group_id"] = current_user.group_id
        
    payment = Payment(id=str(uuid.uuid4()), tenant_id=tenant_id, **payment_data)
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    payment = db.query(Payment).filter(Payment.id == payment_id, Payment.tenant_id == tenant_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.put("/{payment_id}", response_model=PaymentResponse)
def update_payment(
    payment_id: str,
    data: PaymentUpdate,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    payment = db.query(Payment).filter(Payment.id == payment_id, Payment.tenant_id == tenant_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(payment, field, value)
    db.commit()
    db.refresh(payment)
    return payment


@router.delete("/{payment_id}", status_code=204)
def delete_payment(
    payment_id: str,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    payment = db.query(Payment).filter(Payment.id == payment_id, Payment.tenant_id == tenant_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    db.delete(payment)
    db.commit()
