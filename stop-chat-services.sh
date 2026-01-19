#!/bin/bash

# Script to stop all chat services

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🛑 Stopping DineSight Chat Services..."

# Stop processes from PID file if it exists
if [ -f ".chat-services.pid" ]; then
    PIDS=$(cat .chat-services.pid)
    for PID in $PIDS; do
        if kill -0 $PID 2>/dev/null; then
            echo "Stopping process $PID..."
            kill $PID 2>/dev/null || true
        fi
    done
    rm -f .chat-services.pid
fi

# Also kill any processes on the ports
if lsof -ti:5001 > /dev/null 2>&1; then
    echo "Stopping process on port 5001..."
    lsof -ti:5001 | xargs kill -9 2>/dev/null || true
fi

if lsof -ti:3000 > /dev/null 2>&1; then
    echo "Stopping process on port 3000..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
fi

echo "✅ All chat services stopped"
