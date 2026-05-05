from typing import Optional, List
from datetime import datetime, date
from pydantic import BaseModel
from app.models.task import TaskStatus, TaskPriority


class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    assignee_id: Optional[str] = None
    client_id: Optional[str] = None
    status: TaskStatus = TaskStatus.pending
    priority: TaskPriority = TaskPriority.medium
    due_date: Optional[date] = None
    notes: Optional[str] = None
    follow_up_date: Optional[date] = None
    group_id: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assignee_id: Optional[str] = None
    client_id: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    proof_of_work: Optional[str] = None
    follow_up_date: Optional[date] = None
    group_id: Optional[str] = None


class TaskResponse(BaseModel):
    id: str
    tenant_id: str
    title: str
    description: Optional[str] = None
    assignee_id: Optional[str] = None
    client_id: Optional[str] = None
    status: str
    priority: str
    due_date: Optional[date] = None
    notes: Optional[str] = None
    proof_of_work: Optional[str] = None
    follow_up_date: Optional[date] = None
    group_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    total: int
    tasks: List[TaskResponse]
