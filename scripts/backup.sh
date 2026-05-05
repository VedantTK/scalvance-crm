#!/bin/bash
# Backup script for NexusCRM (Host side)

BACKUP_DIR="./backups"
DB_CONTAINER="crm_postgres"
DB_USER="crm_user"
DB_NAME="crm_db"

mkdir -p $BACKUP_DIR
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="backup_$TIMESTAMP.sql"

echo "Creating database backup: $FILENAME"
docker exec $DB_CONTAINER pg_dump -U $DB_USER $DB_NAME > "$BACKUP_DIR/$FILENAME"

if [ $? -eq 0 ]; then
  echo "Backup successful: $BACKUP_DIR/$FILENAME"
else
  echo "Backup failed!"
  exit 1
fi
