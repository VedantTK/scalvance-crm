from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from app.database import get_db
from app.models.group import Group as GroupModel
from app.models.user import User as UserModel
from app.models.client import Client as ClientModel
from app.schemas.group import Group, GroupCreate, GroupUpdate, GroupWithCount
from app.dependencies import get_current_user, require_role
from app.models.user import UserRole
import uuid

router = APIRouter(prefix="/api/groups", tags=["groups"])

@router.get("/", response_model=List[GroupWithCount])
def list_groups(
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    """List all groups within the current tenant."""
    groups = db.query(GroupModel).filter(GroupModel.tenant_id == current_user.tenant_id).all()
    
    # Enrich with counts
    result = []
    for g in groups:
        user_count = db.query(UserModel).filter(UserModel.group_id == g.id).count()
        client_count = db.query(ClientModel).filter(ClientModel.group_id == g.id).count()
        
        group_data = GroupWithCount.from_orm(g)
        group_data.user_count = user_count
        group_data.client_count = client_count
        result.append(group_data)
        
    return result

@router.post("/", response_model=Group, status_code=status.HTTP_201_CREATED)
def create_group(
    group_in: GroupCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user),
    _ = Depends(require_role(UserRole.admin, UserRole.superadmin))
):
    """Create a new group (Admin only)."""
    group = GroupModel(
        id=str(uuid.uuid4()),
        name=group_in.name,
        description=group_in.description,
        tenant_id=current_user.tenant_id
    )
    db.add(group)
    db.commit()
    db.refresh(group)
    return group

@router.put("/{group_id}", response_model=Group)
def update_group(
    group_id: str,
    group_in: GroupUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user),
    _ = Depends(require_role(UserRole.admin, UserRole.superadmin))
):
    """Update a group (Admin only)."""
    group = db.query(GroupModel).filter(
        GroupModel.id == group_id, 
        GroupModel.tenant_id == current_user.tenant_id
    ).first()
    
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if group_in.name:
        group.name = group_in.name
    if group_in.description is not None:
        group.description = group_in.description
        
    db.commit()
    db.refresh(group)
    return group

@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(
    group_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user),
    _ = Depends(require_role(UserRole.admin, UserRole.superadmin))
):
    """Delete a group (Admin only)."""
    group = db.query(GroupModel).filter(
        GroupModel.id == group_id, 
        GroupModel.tenant_id == current_user.tenant_id
    ).first()
    
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    # Unset group_id for all related entities
    db.query(UserModel).filter(UserModel.group_id == group_id).update({UserModel.group_id: None})
    db.query(ClientModel).filter(ClientModel.group_id == group_id).update({ClientModel.group_id: None})
    # Tasks, etc. should also be handled if needed, but per model definition they are SET NULL
    
    db.delete(group)
    db.commit()
    return None
