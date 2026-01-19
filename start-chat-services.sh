#!/bin/bash

# Unified script to start both Python chatbot and Node.js backend
# This script starts both services needed for the chat feature

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 Starting DineSight Chat Services..."
echo "======================================"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to check if a port is in use
check_port() {
    local port=$1
    if lsof -ti:$port > /dev/null 2>&1; then
        return 0  # Port is in use
    else
        return 1  # Port is free
    fi
}

# Function to kill process on a port
kill_port() {
    local port=$1
    if check_port $port; then
        echo -e "${YELLOW}⚠️  Port $port is already in use. Stopping existing process...${NC}"
        lsof -ti:$port | xargs kill -9 2>/dev/null || true
        sleep 1
    fi
}

# Check and setup Python chatbot
echo ""
echo -e "${GREEN}📦 Setting up Python Chatbot...${NC}"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install Python dependencies
echo "Installing Python dependencies..."
pip install -q --upgrade pip
pip install -q -r requirements.txt

# Check for .env file in root
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  No .env file found. Creating from template...${NC}"
    if [ -f "env.template" ]; then
        cp env.template .env
        echo -e "${RED}⚠️  IMPORTANT: Please edit .env and add your GOOGLE_GEMINI_API_KEY${NC}"
        echo -e "${RED}   Get your API key from: https://makersuite.google.com/app/apikey${NC}"
    else
        echo "GOOGLE_GEMINI_API_KEY=your_api_key_here" > .env
        echo "PORT=5001" >> .env
        echo -e "${RED}⚠️  IMPORTANT: Please edit .env and add your GOOGLE_GEMINI_API_KEY${NC}"
    fi
fi

# Load environment variables
if [ -f ".env" ]; then
    export $(grep -v '^#' .env | xargs)
fi

# Check if API key is set
if [ -z "$GOOGLE_GEMINI_API_KEY" ] && [ -z "$GOOGLE_GEMENI_API_KEY" ]; then
    echo -e "${RED}❌ ERROR: GOOGLE_GEMINI_API_KEY not found in .env file${NC}"
    echo -e "${YELLOW}   Please add your Google Gemini API key to .env file${NC}"
    echo -e "${YELLOW}   Get your API key from: https://makersuite.google.com/app/apikey${NC}"
    exit 1
fi

# Set port for Python chatbot (default 5001)
export PORT=${PORT:-5001}

# Kill any existing process on port 5001
kill_port 5001

# Start Python chatbot in background
echo -e "${GREEN}🚀 Starting Python chatbot on port $PORT...${NC}"
python chatbot.py > chatbot.log 2>&1 &
CHATBOT_PID=$!
echo "Python chatbot PID: $CHATBOT_PID"

# Wait a bit for chatbot to start
sleep 3

# Check if chatbot started successfully
if ! check_port $PORT; then
    echo -e "${RED}❌ Failed to start Python chatbot${NC}"
    echo "Check chatbot.log for errors"
    kill $CHATBOT_PID 2>/dev/null || true
    exit 1
fi

echo -e "${GREEN}✅ Python chatbot is running on port $PORT${NC}"

# Check and setup Node.js backend
echo ""
echo -e "${GREEN}📦 Setting up Node.js Backend...${NC}"

cd backend

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing Node.js dependencies..."
    npm install
fi

# Create .env file for backend if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating backend .env file..."
    cat > .env << EOF
PORT=3000
CHATBOT_API_URL=http://localhost:5001/chat
EOF
fi

# Kill any existing process on port 3000
kill_port 3000

# Ensure PORT is set to 3000 for backend (override any inherited PORT variable)
export PORT=3000

# Start Node.js backend in background
echo -e "${GREEN}🚀 Starting Node.js backend on port 3000...${NC}"
npm start > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "Node.js backend PID: $BACKEND_PID"

# Wait a bit for backend to start
sleep 3

# Check if backend started successfully
if ! check_port 3000; then
    echo -e "${RED}❌ Failed to start Node.js backend${NC}"
    echo "Check backend.log for errors:"
    tail -20 ../backend.log 2>/dev/null || echo "  (log file not found)"
    kill $BACKEND_PID 2>/dev/null || true
    kill $CHATBOT_PID 2>/dev/null || true
    exit 1
fi

# Verify it's actually listening on the right port
if lsof -ti:3000 | grep -q $BACKEND_PID; then
    echo -e "${GREEN}✅ Node.js backend is running on port 3000${NC}"
else
    echo -e "${YELLOW}⚠️  Backend process started but may not be listening on port 3000${NC}"
    echo "Check backend.log for details"
fi

cd ..

# Get local IP address for physical device testing
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "YOUR_COMPUTER_IP")

echo ""
echo "======================================"
echo -e "${GREEN}✅ All chat services are running!${NC}"
echo ""
echo "Services:"
echo "  - Python Chatbot: http://localhost:$PORT"
echo "  - Node.js Backend: http://localhost:3000"
echo ""
if [ "$LOCAL_IP" != "YOUR_COMPUTER_IP" ]; then
    echo "For physical device testing, update .env:"
    echo "  EXPO_PUBLIC_BACKEND_API_URL=http://$LOCAL_IP:3000"
    echo ""
fi
echo "Logs:"
echo "  - Chatbot: chatbot.log"
echo "  - Backend: backend.log"
echo ""
echo "Test the chat:"
echo "  ./test-chat.sh"
echo ""
echo "To stop all services, run:"
echo "  ./stop-chat-services.sh"
echo ""
echo "Or manually kill processes:"
echo "  kill $CHATBOT_PID $BACKEND_PID"
echo ""

# Save PIDs to file for easy cleanup
echo "$CHATBOT_PID $BACKEND_PID" > .chat-services.pid

# Keep script running and handle cleanup on exit
trap "echo ''; echo 'Stopping services...'; kill $CHATBOT_PID $BACKEND_PID 2>/dev/null || true; rm -f .chat-services.pid; exit" INT TERM

# Wait for user interrupt
echo "Press Ctrl+C to stop all services..."
wait
