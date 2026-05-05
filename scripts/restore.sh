#!/bin/bash
# Restore script for NexusCRM (Host side)

if [ -z "$1" ]; then
  echo "Usage: ./restore.sh <backup_filename>"
  echo "Available backups:"
  ls ./backups
  exit 1
fi

BACKUP_FILE="./backups/$1"
DB_CONTAINER="crm_postgres"
DB_USER="crm_user"
DB_NAME="crm_db"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file $BACKUP_FILE not found!"
  exit 1
fi

echo "Restoring database from: $BACKUP_FILE"
cat "$BACKUP_FILE" | docker exec -i $DB_CONTAINER psql -U $DB_USER $DB_NAME

if [ $? -eq 0 ]; then
  echo "Restore successful!"
else
  echo "Restore failed!"
  exit 1
fi
