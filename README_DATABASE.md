# Local PostgreSQL Database Setup

This project uses Docker to run a local PostgreSQL database for development.

## Quick Start

### Option 1: Automated Setup (Recommended)
```bash
npm run db:setup
```

This will:
1. Start the PostgreSQL Docker container
2. Wait for the database to be ready
3. Run Prisma migrations to create all tables

### Option 2: Manual Setup

1. **Start the database:**
   ```bash
   npm run db:start
   # or
   docker-compose up -d
   ```

2. **Run migrations:**
   ```bash
   npm run db:migrate
   ```

## Database Connection Details

- **Host:** localhost
- **Port:** 5432
- **Database:** erp_db
- **Username:** erp_user
- **Password:** erp_password
- **Connection String:** Already configured in `.env`

## Useful Commands

```bash
# Start database
npm run db:start

# Stop database
npm run db:stop

# View database logs
npm run db:logs

# Open Prisma Studio (database GUI)
npm run db:studio

# Run migrations
npm run db:migrate

# Reset database (WARNING: deletes all data)
npm run db:push -- --force-reset
```

## Troubleshooting

### Database won't start
- Make sure Docker is running: `docker info`
- Check if port 5432 is already in use
- View logs: `npm run db:logs`

### Connection errors
- Verify DATABASE_URL in `.env` matches the connection details above
- Ensure database container is running: `docker ps`
- Check container logs: `docker-compose logs postgres`

### Reset everything
```bash
# Stop and remove containers and volumes
docker-compose down -v

# Start fresh
npm run db:setup
```

