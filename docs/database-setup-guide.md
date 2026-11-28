# LifeLink – Phase 4 Database Setup & Installation Guide
**Database Engine**: PostgreSQL 16  
**Spatial Extension**: PostGIS 3.4  
**Operating Systems**: Windows 10/11 & Linux / Docker  

---

## 1. Prerequisites Overview

LifeLink requires two database instances:
1. `lifelink_db`: Primary development / staging database.
2. `lifelink_db_test`: Dedicated test database for automated integration tests (must end in `_test`).

Both databases require the `uuid-ossp` and `postgis` extensions.

---

## 2. Option A: Docker Setup (Recommended for Containerized Environments)

If Docker Desktop or Docker Engine is installed:

### 2.1 Docker Compose Configuration (`docker-compose.yml`)
Create or verify `docker-compose.yml` in the root of the project:
```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4
    container_name: lifelink-postgis
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-lifelink_admin}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-replace_with_secure_admin_password_in_env}
      POSTGRES_DB: ${POSTGRES_DB:-lifelink_db}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backend/prisma/migrations/20261127000000_init_phase4_schema/migration.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-lifelink_admin}"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

### 2.2 Starting the Database Container
```bash
docker compose up -d
```

### 2.3 Creating the Test Database in Docker
```bash
docker exec -it lifelink-postgis psql -U lifelink_admin -d postgres -c "CREATE DATABASE lifelink_db_test;"
docker exec -it lifelink-postgis psql -U lifelink_admin -d lifelink_db_test -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

---

## 3. Option B: Native Windows Installation

If installing natively on Windows:

### 3.1 Download & Install PostgreSQL 16
1. Download the official PostgreSQL 16 installer from EnterpriseDB:  
   `https://www.enterprisedb.com/downloads/postgres-postgresql-downloads`
2. Run the installer and set a master `postgres` superuser password.
3. At the end of the installation wizard, ensure the **Stack Builder** checkbox is selected.

### 3.2 Install PostGIS 3.4 via Stack Builder
1. Launch Stack Builder, select your PostgreSQL 16 installation.
2. Under **Spatial Extensions**, check **PostGIS 3.4**.
3. Complete the installation wizard.

### 3.3 Create Database Roles & Databases
Open PowerShell or pgAdmin 4 and execute the following SQL script as `postgres`:

```sql
-- 1. Create Dedicated Roles
-- Migration / Admin Role (privileged DDL)
CREATE USER lifelink_admin WITH PASSWORD 'replace_with_secure_admin_password_in_env';
ALTER USER lifelink_admin CREATEDB;

-- Runtime Application Role (restricted DML only)
CREATE USER lifelink_app WITH PASSWORD 'replace_with_secure_app_password_in_env';

-- Dedicated Test Role (non-superuser for integration tests)
CREATE USER lifelink_test_user WITH PASSWORD 'replace_with_secure_test_password_in_env';
ALTER USER lifelink_test_user CREATEDB;

-- 2. Create Development Database
CREATE DATABASE lifelink_db OWNER lifelink_admin;
\c lifelink_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 3. Create Dedicated Test Database
CREATE DATABASE lifelink_db_test OWNER lifelink_test_user;
\c lifelink_db_test
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 4. Grant Schema Access on Test Database
GRANT ALL ON SCHEMA public TO lifelink_test_user;
```

---

## 4. Environment Configuration (`backend/.env`)

Ensure the following connection strings and safety variables are configured in `backend/.env`:

```env
# Active Data Store (Default memory, preserves Phase 3 stability)
DATA_STORE=memory
ENABLE_DEMO_MODE=false

# Migration / Admin Connection (Used by Prisma CLI for migrations)
POSTGRES_USER=lifelink_admin
POSTGRES_PASSWORD=replace_with_secure_admin_password_in_env
POSTGRES_DB=lifelink_db
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
DATABASE_URL="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}?schema=public"

# Runtime Application Connection (Used by Express backend at runtime)
APP_DB_USER=lifelink_app
APP_DB_PASSWORD=replace_with_secure_app_password_in_env
APP_DATABASE_URL="postgresql://${APP_DB_USER}:${APP_DB_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}?schema=public"

# Dedicated Test Database Connection (Used for integration tests)
TEST_DB_USER=lifelink_test_user
TEST_DB_PASSWORD=replace_with_secure_test_password_in_env
TEST_DATABASE_URL="postgresql://${TEST_DB_USER}:${TEST_DB_PASSWORD}@localhost:5432/lifelink_db_test?schema=public"
TEST_DB_ALLOWED_HOSTS="localhost,127.0.0.1"
ALLOW_TEST_DB_OPERATIONS=false
```

---

## 5. Verification Commands

1. **Validate Prisma Schema**:
   ```bash
   cd backend
   npx prisma validate
   ```
2. **Apply Migrations to Development Database**:
   ```bash
   npx prisma migrate deploy
   ```
3. **Seed Database with Roles & Prototype Hospitals**:
   ```bash
   node prisma/seed.js
   ```
4. **Execute Tier 1 & Tier 2 Automated Tests**:
   ```bash
   npm test
   ```
