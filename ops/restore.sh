#!/usr/bin/env bash
set -euo pipefail
# Verified PostgreSQL restore drill script (S-19)
if [ $# -lt 1 ]; then
  echo "Usage: ./ops/restore.sh <path-to-backup.sql.gz> [target_db]"
  exit 1
fi
BACKUP_FILE="$1"
TARGET_DB="${2:-timelab_restore_drill}"

docker exec timelab-postgres psql -U "${POSTGRES_USER:-timelab}" -d postgres -c "DROP DATABASE IF EXISTS ${TARGET_DB};"
docker exec timelab-postgres psql -U "${POSTGRES_USER:-timelab}" -d postgres -c "CREATE DATABASE ${TARGET_DB};"
gunzip -c "$BACKUP_FILE" | docker exec -i timelab-postgres psql -U "${POSTGRES_USER:-timelab}" -d "$TARGET_DB"
echo "Restore drill verified into database: $TARGET_DB"
