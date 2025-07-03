#!/bin/bash

echo "🚀 Setting up Central Fleet database..."
echo ""

# Check if PostgreSQL is running
if ! pg_isready -q; then
    echo "❌ PostgreSQL is not running. Please start it first:"
    echo "   macOS: brew services start postgresql"
    echo "   Linux: sudo systemctl start postgresql"
    echo "   Manual: pg_ctl -D /usr/local/var/postgres start"
    exit 1
fi

echo "✅ PostgreSQL is running"

# Create database
echo "📦 Creating database 'central_fleet'..."
createdb central_fleet 2>/dev/null || echo "ℹ️  Database may already exist"

# Check if database exists
if psql -lqt | cut -d \| -f 1 | grep -qw central_fleet; then
    echo "✅ Database 'central_fleet' exists"
else
    echo "❌ Failed to create database"
    exit 1
fi

# Load schema
echo "📋 Loading database schema..."
if [ -f "sql/init.sql" ]; then
    psql central_fleet < sql/init.sql
    if [ $? -eq 0 ]; then
        echo "✅ Schema loaded successfully"
    else
        echo "❌ Failed to load schema"
        exit 1
    fi
else
    echo "❌ Schema file sql/init.sql not found"
    exit 1
fi

# Test connection
echo "🔍 Testing database connection..."
node test-db-connection.js > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Database connection successful"
else
    echo "⚠️  Database connection test had issues - check details with: node test-db-connection.js"
fi

# Set environment variable suggestion
echo ""
echo "🎉 Database setup complete!"
echo ""
echo "💡 Recommended: Set your DATABASE_URL environment variable:"
echo "   export DATABASE_URL=\"postgresql://$(whoami)@localhost:5432/central_fleet\""
echo ""
echo "🧪 Test quote creation with:"
echo "   node debug-quote-creation.js"
echo ""
echo "🌐 Or try the quote form at:"
echo "   http://localhost:3000/quote-request"