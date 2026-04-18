#!/usr/bin/env bash
# Запуск конкурентных тестов только через venv (не системный pytest).
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -x .venv/bin/pytest ]]; then
  echo "Создайте venv и установите зависимости:"
  echo "  python3 -m venv .venv && .venv/bin/pip install -r requirements.txt"
  exit 1
fi
export PYTHONPATH="$(pwd)"
# Postgres из docker compose lab_02 (порт 5433 на хосте); иначе задайте DATABASE_URL сами
export DATABASE_URL="${DATABASE_URL:-postgresql+asyncpg://postgres:postgres@localhost:5433/marketplace}"
exec .venv/bin/pytest app/tests/test_concurrent_payment_unsafe.py app/tests/test_concurrent_payment_safe.py -v -s "$@"
