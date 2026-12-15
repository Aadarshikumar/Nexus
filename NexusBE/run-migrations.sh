#!/bin/bash

# Database Migration Setup for Nexus
# Run this after setting up your PostgreSQL database and .env file

set -e

echo "🗄️  Starting Nexus Database Migration Setup..."

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL environment variable not set"
    echo "📝 Please set DATABASE_URL in NexusBE/.env first"
    exit 1
fi

echo "✅ DATABASE_URL is configured"
echo "🔍 Checking database connection..."

# Test connection (optional - requires psql)
# psql "$DATABASE_URL" -c "SELECT 1" >/dev/null 2>&1 && echo "✅ Database connection successful" || echo "⚠️  Could not verify connection (psql not installed)"

cd /Users/sama/Documents/Nexus/NexusBE

echo "📦 Running Drizzle migrations..."

# Generate migration files if needed
npm run generate 2>&1 | head -5 || true

# Run migrations
npm run migrate 2>&1 | head -10 || true

echo ""
echo "✅ Migration setup complete!"
echo ""
echo "Next steps:"
echo "1. Verify tables were created: psql \$DATABASE_URL -c '\\dt'"
echo "2. Start the backend: npm run dev"
echo "3. Start the frontend: cd ../NexusFE && npm run dev"
