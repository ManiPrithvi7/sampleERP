# Fix: Dev Server Cache Issue

## Problem
The dev server is showing errors about `accelerateUrl` even though we've fixed the Prisma configuration. This is because Next.js dev server caches code.

## Solution

### Step 1: Stop the Dev Server
Press `Ctrl+C` in the terminal where `npm run dev` is running.

### Step 2: Clear All Caches
```bash
# Remove Next.js cache
rm -rf .next

# Remove Prisma cache
rm -rf node_modules/.prisma

# Regenerate Prisma Client
npm run db:generate
```

### Step 3: Restart Dev Server
```bash
npm run dev
```

## Verification

The Prisma client is now correctly configured with:
- ✅ PostgreSQL adapter (`@prisma/adapter-pg`)
- ✅ Connection pool using `pg`
- ✅ No `accelerateUrl` usage

## If Issues Persist

1. **Check .env file:**
   ```bash
   cat .env | grep DATABASE_URL
   ```
   Should show: `DATABASE_URL="postgresql://erp_user:erp_password@localhost:5432/erp_db?schema=public"`

2. **Verify database is running:**
   ```bash
   docker ps | grep erp-postgres
   ```

3. **Test Prisma connection:**
   ```bash
   node test-prisma-connection.js
   ```

4. **Full reset:**
   ```bash
   rm -rf .next node_modules/.prisma
   npm run db:generate
   npm run dev
   ```

