#!/usr/bin/env bash
set -euo pipefail
# Nightly PostgreSQL backup script (S-19)
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-./ops/backups}"
mkdir -p "$BACKUP_DIR"

OUT_FILE="$BACKUP_DIR/timelab_${TIMESTAMP}.sql.gz"
docker exec timelab-postgres pg_dump -U "${POSTGRES_USER:-timelab}" "${POSTGRES_DB:-timelab}" | gzip > "$OUT_FILE"
echo "Backup saved: $OUT_FILE"

# Retain last 7 daily backups
ls -1t "$BACKUP_DIR"/timelab_*.sql.gz 2>/dev/null | tail -n +8 | xargs -r rm --
