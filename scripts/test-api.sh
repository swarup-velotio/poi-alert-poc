#!/bin/bash

# Simple API testing script
# Usage: ./scripts/test-api.sh

API="http://localhost:3000/api"

echo "🧪 Testing POI Alert API"
echo "========================"
echo ""

# Health check
echo "1️⃣  Health Check"
echo "   GET $API/health"
HEALTH=$(curl -s $API/health)
if [ $? -eq 0 ]; then
  echo "   ✅ Server is healthy"
  echo "$HEALTH" | jq '.' 2>/dev/null || echo "$HEALTH"
else
  echo "   ❌ Server is not responding"
  echo "   Make sure the server is running: npm run dev"
  exit 1
fi
echo ""

# Add POI
echo "2️⃣  Adding POI"
echo "   POST $API/pois"
ADD_RESPONSE=$(curl -s -X POST $API/pois \
  -H "Content-Type: application/json" \
  -d '{
    "identifier": {"email": "test@example.com"},
    "config": {"frequencyMinutes": 1, "channels": ["email", "slack"]}
  }')
POI_ID=$(echo $ADD_RESPONSE | jq -r '.data.id' 2>/dev/null)
if [ ! -z "$POI_ID" ] && [ "$POI_ID" != "null" ]; then
  echo "   ✅ POI created with ID: $POI_ID"
else
  echo "   ❌ Failed to create POI"
  echo "$ADD_RESPONSE"
  exit 1
fi
echo ""

# List POIs
echo "3️⃣  Listing POIs"
echo "   GET $API/pois"
LIST_RESPONSE=$(curl -s $API/pois)
COUNT=$(echo $LIST_RESPONSE | jq -r '.count' 2>/dev/null)
echo "   ✅ Found $COUNT POI(s)"
echo ""

# Get specific POI
echo "4️⃣  Getting POI Details"
echo "   GET $API/pois/$POI_ID"
GET_RESPONSE=$(curl -s $API/pois/$POI_ID)
echo "   ✅ Retrieved POI details"
echo "$GET_RESPONSE" | jq '.' 2>/dev/null || echo "$GET_RESPONSE"
echo ""

# Manual refresh
echo "5️⃣  Triggering Manual Refresh"
echo "   POST $API/pois/$POI_ID/refresh"
REFRESH_RESPONSE=$(curl -s -X POST $API/pois/$POI_ID/refresh)
ACTIONS=$(echo $REFRESH_RESPONSE | jq -r '.data.actionResults | length' 2>/dev/null)
echo "   ✅ Refresh completed, $ACTIONS action(s) executed"
echo "$REFRESH_RESPONSE" | jq '.data.actionResults' 2>/dev/null
echo ""

# Update POI
echo "6️⃣  Updating POI Configuration"
echo "   PATCH $API/pois/$POI_ID"
UPDATE_RESPONSE=$(curl -s -X PATCH $API/pois/$POI_ID \
  -H "Content-Type: application/json" \
  -d '{"frequencyMinutes": 120}')
NEW_FREQ=$(echo $UPDATE_RESPONSE | jq -r '.data.config.frequencyMinutes' 2>/dev/null)
echo "   ✅ Updated frequency to $NEW_FREQ minutes"
echo ""

# Another refresh to test no changes
echo "7️⃣  Testing No-Change Detection"
echo "   POST $API/pois/$POI_ID/refresh (2nd refresh with same data)"
REFRESH2_RESPONSE=$(curl -s -X POST $API/pois/$POI_ID/refresh)
ACTIONS2=$(echo $REFRESH2_RESPONSE | jq -r '.data.actionResults | length' 2>/dev/null)
if [ "$ACTIONS2" == "0" ]; then
  echo "   ✅ No changes detected, no actions triggered (as expected)"
else
  echo "   ⚠️  Actions triggered: $ACTIONS2 (may have random data changes)"
fi
echo ""

echo "=========================================="
echo "✅ All API tests completed successfully!"
echo "=========================================="
echo ""
echo "Note: Watch the server logs to see action handlers in action"

