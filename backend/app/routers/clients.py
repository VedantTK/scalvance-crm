from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.client import Client
from app.models.system_log import SystemLog
from app.schemas.client import ClientCreate, ClientUpdate, ClientResponse, ClientListResponse
from app.dependencies import get_current_active_user, get_tenant_id
from app.models.user import User, UserRole
import uuid

router = APIRouter(prefix="/api/clients", tags=["Clients"])


def log_action(db, tenant_id, user_id, action, resource_id=None, details=None):
    log = SystemLog(
        tenant_id=tenant_id,
        user_id=user_id,
        action=action,
        resource_type="client",
        resource_id=resource_id,
        details=details,
    )
    db.add(log)


@router.get("", response_model=ClientListResponse)
def list_clients(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    current_user: User = Depends(get_current_active_user),
):
    q = db.query(Client).filter(Client.tenant_id == tenant_id)
    
    # Group segregation for non-admins
    if current_user.role not in [UserRole.admin, UserRole.superadmin]:
        q = q.filter((Client.group_id == current_user.group_id) | (Client.group_id == None))
    if status:
        q = q.filter(Client.status == status)
    if search:
        q = q.filter(
            (Client.name.ilike(f"%{search}%")) |
            (Client.email.ilike(f"%{search}%")) |
            (Client.company.ilike(f"%{search}%"))
        )
    total = q.count()
    clients = q.order_by(Client.created_at.desc()).offset(skip).limit(limit).all()
    return ClientListResponse(total=total, clients=clients)


@router.post("", response_model=ClientResponse, status_code=201)
def create_client(
    data: ClientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    tenant_id: str = Depends(get_tenant_id),
):
    client_data = data.model_dump()
    if "group_id" not in client_data or not client_data["group_id"]:
        client_data["group_id"] = current_user.group_id
        
    client = Client(id=str(uuid.uuid4()), tenant_id=tenant_id, **client_data)
    db.add(client)
    log_action(db, tenant_id, current_user.id, "CREATE_CLIENT", client.id, f"Created client: {client.name}")
    db.commit()
    db.refresh(client)
    return client


@router.get("/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    db: Session = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    client = db.query(Client).filter(Client.id == client_id, Client.tenant_id == tenant_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    data: ClientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    tenant_id: str = Depends(get_tenant_id),
):
    client = db.query(Client).filter(Client.id == client_id, Client.tenant_id == tenant_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(client, field, value)
    log_action(db, tenant_id, current_user.id, "UPDATE_CLIENT", client.id, f"Updated client: {client.name}")
    db.commit()
    db.refresh(client)
    return client


@router.delete("/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    tenant_id: str = Depends(get_tenant_id),
):
    client = db.query(Client).filter(Client.id == client_id, Client.tenant_id == tenant_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    log_action(db, tenant_id, current_user.id, "DELETE_CLIENT", client.id, f"Deleted client: {client.name}")
    db.delete(client)
    db.commit()
