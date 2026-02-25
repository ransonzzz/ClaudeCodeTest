#!/bin/bash
# Family Asset Management System - Start Script
# Usage: bash start.sh [dev|prod]

set -e
cd "$(dirname "$0")"

MODE=${1:-dev}

echo "=== 家庭资产管理系统 ==="
echo "Mode: $MODE"

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
pip install -r requirements.txt -q

if [ "$MODE" = "prod" ]; then
    # Build frontend
    echo "Building frontend..."
    cd ../frontend
    npm install --silent
    npm run build
    cd ../backend

    echo "Starting production server..."
    echo "Open http://localhost:8000 in your browser"
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
else
    echo ""
    echo "=== Development Mode ==="
    echo "1. Start backend:  cd backend && python -m uvicorn app.main:app --reload --port 8000"
    echo "2. Start frontend: cd frontend && npm install && npm run dev"
    echo "3. Open http://localhost:5173 in your browser"
    echo ""

    # Start backend in background
    python -m uvicorn app.main:app --reload --port 8000 &
    BACKEND_PID=$!

    # Start frontend
    cd ../frontend
    npm install --silent
    npx vite --port 5173 &
    FRONTEND_PID=$!

    echo "Backend PID: $BACKEND_PID"
    echo "Frontend PID: $FRONTEND_PID"
    echo "Open http://localhost:5173"

    trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
    wait
fi
