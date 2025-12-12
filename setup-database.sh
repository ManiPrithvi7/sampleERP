#!/bin/bash

# Setup script for local PostgreSQL database

echo "🚀 Setting up local PostgreSQL database..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Start PostgreSQL container
echo "📦 Starting PostgreSQL container..."
docker compose up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Check if database is ready
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec erp-postgres pg_isready -U erp_user -d erp_db &> /dev/null; then
        echo "✅ PostgreSQL is ready!"
        break
    fi
    attempt=$((attempt + 1))
    echo "   Attempt $attempt/$max_attempts..."
    sleep 1
done

if [ $attempt -eq $max_attempts ]; then
    echo "❌ PostgreSQL failed to start. Please check Docker logs:"
    echo "   docker compose logs postgres"
    exit 1
fi

# Run Prisma migrations
echo "🔄 Running Prisma migrations..."
npx prisma migrate dev --name init

echo ""
echo "✅ Database setup complete!"
echo ""
echo "📊 Database connection details:"
echo "   Host: localhost"
echo "   Port: 5432"
echo "   Database: erp_db"
echo "   User: erp_user"
echo "   Password: erp_password"
echo ""
echo "🔧 Useful commands:"
echo "   Start database: docker compose up -d"
echo "   Stop database: docker compose down"
echo "   View logs: docker compose logs postgres"
echo "   Open Prisma Studio: npm run db:studio"
echo ""

