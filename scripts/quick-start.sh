#!/bin/bash

# POI Alert POC - Quick Start Script

echo "🚀 POI Alert System - Quick Start"
echo "=================================="
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
  echo ""
fi

# Check if .env exists
if [ ! -f ".env" ]; then
  echo "⚙️  Creating .env file..."
  cat > .env << EOF
PORT=3000
DEFAULT_REFRESH_FREQUENCY_MINUTES=60
LOG_LEVEL=info
EOF
  echo "✅ .env file created"
  echo ""
fi

# Build the project
echo "🔨 Building the project..."
npm run build
echo ""

# Run tests
echo "🧪 Running tests..."
npm test
echo ""

echo "✅ Setup complete!"
echo ""
echo "To start the server, run:"
echo "  npm run dev    (development mode with auto-reload)"
echo "  npm start      (production mode)"
echo ""
echo "Server will be available at: http://localhost:3000"
echo "Health check: http://localhost:3000/api/health"
echo ""
echo "See README.md for API documentation"
echo "See EXAMPLES.md for usage examples"

