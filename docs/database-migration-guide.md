# LifeLink – Phase 4 Database Migration & Rollback Guide
**ORM Tooling**: Prisma Migrate  
**Target Database**: PostgreSQL 16 with PostGIS 3.4  
**Primary Migration**: `20261127000000_init_phase4_schema`  

---

## 1. Migration Architecture & Versioning Strategy

LifeLink manages relational schema evolution through deterministic, tracked SQL migration files stored in `backend/prisma/migrations/`.

### 1.1 Separation of Migration and Runtime Contexts
- **Migration Execution Context**: Prisma CLI migration commands (`prisma migrate deploy`, `prisma migrate status`) connect through `DATABASE_URL` via the `directUrl` datasource property using the privileged `lifelink_admin` account.
- **Application Runtime Context**: The running Express backend connects through `APP_DATABASE_URL` via the `url` datasource property using the restricted `lifelink_app` account, which is stripped of all DDL and schema alteration privileges.

---

## 2. Standard Forward Migration Procedures

### 2.1 Applying Pending Migrations
To apply all pending unapplied migrations to the target database:
```bash
cd backend
npx prisma migrate deploy
```
*Note*: `prisma migrate deploy` executes transactions safely without resetting the database or prompting interactively.

### 2.2 Verifying Migration Status
To check synchronization between applied migrations and the schema:
```bash
npx prisma migrate status
```
Output confirms:
- Number of applied migrations.
- Number of pending migrations (if any).
- Schema synchronization status.

### 2.3 Regenerating Prisma Client
Whenever a migration alters tables or columns, regenerate the TypeScript/JavaScript client:
```bash
npx prisma generate
```

---

## 3. Custom SQL Migration Strategy (Triggers & Check Constraints)

Because Prisma's native schema syntax does not express custom SQL triggers or non-native CHECK constraints directly, LifeLink employs **custom SQL migration scripts**.

### 3.1 Custom SQL Inclusions in `20261127000000_init_phase4_schema/migration.sql`
1. **Extensions**:
   - `uuid-ossp` and `postgis`
2. **PostGIS Spatial Columns & GiST Indexes**:
   - `location_point geography(Point, 4326)` on `hospitals`, `emergency_requests`, `ambulances`, `ambulance_location_history`.
   - GiST spatial indexing for low-latency radius and distance querying.
3. **CHECK Constraints**:
   - Coordinate pair integrity checks: `((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))`
   - Coordinate range bounds: $-90 \le \text{lat} \le 90$ and $-180 \le \text{lon} \le 180$
   - Bed non-negativity and capacity bounds (`available <= total`)
   - Doctor shift order (`shift_end > shift_start`)
4. **Triggers**:
   - `sync_spatial_point_and_coords()`: Enforces bidirectional synchronization between coordinates and PostGIS geometry point, rejecting conflicting updates.
   - `prevent_audit_log_modification()`: Blocks `UPDATE` and `DELETE` on `audit_logs`.
5. **Least-Privilege Security Grants**:
   - Explicitly grants `SELECT`, `INSERT`, `UPDATE`, `DELETE` to `lifelink_app`, and revokes `UPDATE`, `DELETE`, `TRUNCATE` on `audit_logs`.

---

## 4. Rollback & Disaster Recovery Procedures

### 4.1 Schema Rollback Strategy
If an applied migration causes operational failure:

#### Step 1: Execute Reverse DDL Script
Execute the inverse SQL script to drop newly added constraints, triggers, or tables:
```sql
-- Emergency Rollback Script for 20261127000000_init_phase4_schema
DROP TRIGGER IF EXISTS trg_protect_audit_logs ON "audit_logs";
DROP FUNCTION IF EXISTS prevent_audit_log_modification();

DROP TRIGGER IF EXISTS trg_sync_ambulance_spatial ON "ambulances";
DROP TRIGGER IF EXISTS trg_sync_emergency_spatial ON "emergency_requests";
DROP TRIGGER IF EXISTS trg_sync_hospital_spatial ON "hospitals";
DROP FUNCTION IF EXISTS sync_spatial_point_and_coords();

-- Revert migration tracking in Prisma
DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261127000000_init_phase4_schema';
```

#### Step 2: Mark Migration as Rolled Back in Prisma CLI
```bash
npx prisma migrate resolve --rolled-back 20261127000000_init_phase4_schema
```

---

## 5. Database Backup & Restore Best Practices

### 5.1 Creating a Consistent Logical Backup (`pg_dump`)
```bash
# Backup development database
pg_dump -h localhost -p 5432 -U lifelink_admin -F c -b -v -f lifelink_db_backup.dump lifelink_db
```

### 5.2 Restoring from Backup (`pg_restore`)
```bash
# Restore backup into fresh database
pg_restore -h localhost -p 5432 -U lifelink_admin -d lifelink_db -v lifelink_db_backup.dump
```
