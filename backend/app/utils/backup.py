import subprocess
import os
from datetime import datetime
from app.config import get_settings

settings = get_settings()


def create_backup() -> dict:
    """Run pg_dump to create a timestamped backup."""
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"crm_backup_{timestamp}.sql"
    backup_path = os.path.join(settings.BACKUP_DIR, backup_filename)

    os.makedirs(settings.BACKUP_DIR, exist_ok=True)

    env = os.environ.copy()
    env["PGPASSWORD"] = settings.POSTGRES_PASSWORD

    result = subprocess.run(
        [
            "pg_dump",
            "-h", settings.POSTGRES_HOST,
            "-p", settings.POSTGRES_PORT,
            "-U", settings.POSTGRES_USER,
            "-d", settings.POSTGRES_DB,
            "-f", backup_path,
            "--no-owner",
            "--no-acl",
        ],
        capture_output=True,
        text=True,
        env=env,
    )

    if result.returncode != 0:
        raise RuntimeError(f"Backup failed: {result.stderr}")

    size = os.path.getsize(backup_path)
    return {
        "filename": backup_filename,
        "path": backup_path,
        "size_bytes": size,
        "created_at": datetime.utcnow().isoformat(),
    }


def list_backups() -> list:
    """List all available backups."""
    backup_dir = settings.BACKUP_DIR
    if not os.path.exists(backup_dir):
        return []

    backups = []
    for f in sorted(os.listdir(backup_dir), reverse=True):
        if f.startswith("crm_backup_") and f.endswith(".sql"):
            path = os.path.join(backup_dir, f)
            backups.append({
                "filename": f,
                "size_bytes": os.path.getsize(path),
                "created_at": datetime.utcfromtimestamp(os.path.getmtime(path)).isoformat(),
            })
    return backups


def restore_backup(filename: str) -> dict:
    """Restore a specific backup file."""
    backup_path = os.path.join(settings.BACKUP_DIR, filename)
    if not os.path.exists(backup_path):
        raise FileNotFoundError(f"Backup file not found: {filename}")

    env = os.environ.copy()
    env["PGPASSWORD"] = settings.POSTGRES_PASSWORD

    result = subprocess.run(
        [
            "psql",
            "-h", settings.POSTGRES_HOST,
            "-p", settings.POSTGRES_PORT,
            "-U", settings.POSTGRES_USER,
            "-d", settings.POSTGRES_DB,
            "-f", backup_path,
        ],
        capture_output=True,
        text=True,
        env=env,
    )

    if result.returncode != 0:
        raise RuntimeError(f"Restore failed: {result.stderr}")

    return {"message": f"Backup {filename} restored successfully"}
