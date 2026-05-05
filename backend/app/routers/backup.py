from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from app.utils.backup import create_backup, list_backups, restore_backup
from app.dependencies import require_role
from app.models.user import User, UserRole
from typing import List

router = APIRouter(prefix="/api/backup", tags=["Backup"])


@router.post("/create")
def trigger_backup(_: User = Depends(require_role(UserRole.superadmin, UserRole.admin))):
    try:
        result = create_backup()
        return result
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/list")
def get_backups(_: User = Depends(require_role(UserRole.superadmin, UserRole.admin))):
    return list_backups()


@router.post("/restore/{filename}")
def trigger_restore(
    filename: str,
    _: User = Depends(require_role(UserRole.superadmin)),
):
    try:
        return restore_backup(filename)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
