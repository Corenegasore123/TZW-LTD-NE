#!/usr/bin/env bash
# TZW LTD — Restore PostgreSQL databases from a backup folder
# Usage: ./scripts/restore-databases.sh backups/tzw-backup-YYYYMMDD-HHMMSS [db_name]

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup_dir> [auth_db|user_db|extinguisher_db|inspection_db|notification_db]"
  exit 1
fi

BACKUP_DIR="$(cd "$1" && pwd)"
ONLY="${2:-}"

restore_one() {
  local container="$1" db="$2" file="$3"
  local path="$BACKUP_DIR/$file"
  [[ -f "$path" ]] || { echo "Missing: $path"; exit 1; }
  echo "  Restoring $db from $file..."
  local tmp="/tmp/tzw-restore-${db}.sql"
  docker cp "$path" "$container:$tmp"
  docker exec "$container" psql -U postgres -d "$db" -v ON_ERROR_STOP=1 -f "$tmp"
  docker exec "$container" rm -f "$tmp"
}

echo ""
echo "WARNING: This replaces data in the selected database(s)."
read -r -p "Type YES to continue: " confirm
[[ "$confirm" == "YES" ]] || { echo "Cancelled."; exit 0; }

echo ""
echo "Restoring from $BACKUP_DIR"

if [[ -n "$ONLY" ]]; then
  case "$ONLY" in
    auth_db) restore_one tzw_postgres_auth auth_db auth_db.sql ;;
    user_db) restore_one tzw_postgres_user user_db user_db.sql ;;
    extinguisher_db) restore_one tzw_postgres_extinguisher extinguisher_db extinguisher_db.sql ;;
    inspection_db) restore_one tzw_postgres_inspection inspection_db inspection_db.sql ;;
    notification_db) restore_one tzw_postgres_notification notification_db notification_db.sql ;;
    *) echo "Unknown database: $ONLY"; exit 1 ;;
  esac
else
  restore_one tzw_postgres_auth auth_db auth_db.sql
  restore_one tzw_postgres_user user_db user_db.sql
  restore_one tzw_postgres_extinguisher extinguisher_db extinguisher_db.sql
  restore_one tzw_postgres_inspection inspection_db inspection_db.sql
  restore_one tzw_postgres_notification notification_db notification_db.sql
fi

echo ""
echo "Restore complete."
echo ""
