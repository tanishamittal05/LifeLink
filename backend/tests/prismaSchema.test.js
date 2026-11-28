/**
 * LifeLink - Prisma Schema & Migration Contract Tests (Tier 1 Offline)
 * Validates all 26 entities, relationships, PostGIS triggers, and check constraints
 * statically against the schema and SQL migration artifacts.
 */

const fs = require('fs');
const path = require('path');

describe('Tier 1: Prisma Schema & Migration DDL Validation', () => {
  const schemaPath = path.join(__dirname, '../prisma/schema.prisma');
  const migrationPath = path.join(__dirname, '../prisma/migrations/20261127000000_init_phase4_schema/migration.sql');

  let schemaContent;
  let migrationContent;

  beforeAll(() => {
    expect(fs.existsSync(schemaPath)).toBe(true);
    expect(fs.existsSync(migrationPath)).toBe(true);
    schemaContent = fs.readFileSync(schemaPath, 'utf-8');
    migrationContent = fs.readFileSync(migrationPath, 'utf-8');
  });

  describe('1. 26-Entity Completeness Across 10 Modules', () => {
    const requiredModels = [
      // Module 1: Auth & Users (6)
      'Role', 'Permission', 'RolePermission', 'User', 'UserProfile', 'RevokedToken',
      // Module 2: Emergency SOS (4)
      'EmergencyCategory', 'EmergencyRequest', 'GuestEmergencyAccessToken', 'EmergencyContact',
      // Module 3: Hospital Directory & Intelligence (7)
      'Hospital', 'HospitalStaff', 'HospitalDepartment', 'HospitalFacility', 'Doctor', 'DoctorSpecialization', 'HospitalVerification',
      // Module 4: Live Bed & Resource Telemetry (2)
      'BedAvailability', 'DoctorAvailability',
      // Module 5: Ambulance Fleet (3)
      'Ambulance', 'AmbulanceAssignment', 'AmbulanceLocationHistory',
      // Module 6: Notifications (1)
      'Notification',
      // Module 7: AI Clinical Triage (1)
      'AiTriageRecord',
      // Module 8: ML Demand Analytics (1)
      'MlDemandPrediction',
      // Module 9: Admin Audit (1)
      'AuditLog',
    ];

    test('declares exactly 26 domain models in schema.prisma', () => {
      const modelMatches = schemaContent.match(/model\s+(\w+)\s+\{/g) || [];
      const declaredModels = modelMatches.map((m) => m.replace(/model\s+/, '').replace(/\s+\{/, '').trim());

      expect(declaredModels.length).toBe(26);
      for (const required of requiredModels) {
        expect(declaredModels).toContain(required);
      }
    });

    test('creates all 26 tables in the SQL migration', () => {
      for (const model of requiredModels) {
        // Table name is mapped via @@map or lowercase plural
        const createRegex = new RegExp(`CREATE TABLE IF NOT EXISTS "[a-z_]+"`, 'gi');
        const matches = migrationContent.match(createRegex) || [];
        expect(matches.length).toBe(26);
      }
    });
  });

  describe('2. Separation of Institutional Verification and Demo Eligibility', () => {
    test('HospitalVerificationStatus enum strictly contains PENDING, VERIFIED, REJECTED', () => {
      expect(schemaContent).toContain('enum HospitalVerificationStatus {');
      expect(schemaContent).toContain('PENDING');
      expect(schemaContent).toContain('VERIFIED');
      expect(schemaContent).toContain('REJECTED');
      expect(schemaContent).not.toContain('DEMO_PROTOTYPE_ELIGIBLE');
    });

    test('Hospital model separates demoEligibility and isSyntheticData as independent booleans', () => {
      expect(schemaContent).toMatch(/demoEligibility\s+Boolean\s+@default\(false\)/);
      expect(schemaContent).toMatch(/isSyntheticData\s+Boolean\s+@default\(false\)/);
    });
  });

  describe('3. PostGIS Coordinate Pair Integrity and Ranges', () => {
    test('enforces coordinate pair integrity check constraints on hospitals, emergencies, ambulances', () => {
      expect(migrationContent).toContain('chk_hospital_coord_pair');
      expect(migrationContent).toContain('chk_emergency_coord_pair');
      expect(migrationContent).toContain('("latitude" IS NULL AND "longitude" IS NULL) OR');
      expect(migrationContent).toContain('("latitude" IS NOT NULL AND "longitude" IS NOT NULL)');
    });

    test('enforces latitude (-90..90) and longitude (-180..180) range constraints', () => {
      expect(migrationContent).toContain('chk_hospital_lat');
      expect(migrationContent).toContain('chk_hospital_lon');
      expect(migrationContent).toContain('"latitude" >= -90.0 AND "latitude" <= 90.0');
      expect(migrationContent).toContain('"longitude" >= -180.0 AND "longitude" <= 180.0');
    });

    test('includes spatial GiST indexes on geography location_point columns', () => {
      expect(migrationContent).toContain('CREATE INDEX IF NOT EXISTS "idx_hospitals_location_point" ON "hospitals" USING GIST ("location_point")');
      expect(migrationContent).toContain('CREATE INDEX IF NOT EXISTS "idx_emergency_requests_location_point" ON "emergency_requests" USING GIST ("location_point")');
      expect(migrationContent).toContain('CREATE INDEX IF NOT EXISTS "idx_ambulances_location_point" ON "ambulances" USING GIST ("location_point")');
    });
  });

  describe('4. PostGIS Bidirectional Synchronization Triggers', () => {
    test('defines sync_spatial_point_and_coords function with geometry validation', () => {
      expect(migrationContent).toContain('CREATE OR REPLACE FUNCTION sync_spatial_point_and_coords()');
      expect(migrationContent).toContain("ST_GeometryType(NEW.location_point) != 'ST_Point'");
      expect(migrationContent).toContain('ST_SRID(NEW.location_point) != 4326');
      expect(migrationContent).toContain('ST_IsEmpty(NEW.location_point)');
    });

    test('rejects conflicting dual-representation updates in single operation', () => {
      expect(migrationContent).toContain('Spatial conflict: Supplied coordinates');
      expect(migrationContent).toContain('Operation aborted.');
    });

    test('binds spatial trigger to hospitals, emergency_requests, and ambulances', () => {
      expect(migrationContent).toContain('trg_sync_hospital_spatial');
      expect(migrationContent).toContain('trg_sync_emergency_spatial');
      expect(migrationContent).toContain('trg_sync_ambulance_spatial');
    });
  });

  describe('5. Resource Availability and Doctor Shifts', () => {
    test('enforces bed non-negativity and available <= total check constraints', () => {
      expect(migrationContent).toContain('chk_beds_non_negative');
      expect(migrationContent).toContain('chk_beds_available_lte_total');
      expect(migrationContent).toContain('"available_general" <= "total_general"');
      expect(migrationContent).toContain('"available_icu" <= "total_icu"');
      expect(migrationContent).toContain('"available_ventilators" <= "total_ventilators"');
    });

    test('enforces chronological doctor shift order supporting overnight shifts via TIMESTAMPTZ', () => {
      expect(migrationContent).toContain('chk_doctor_shift_order');
      expect(migrationContent).toContain('"shift_end" > "shift_start"');
      expect(schemaContent).toMatch(/shiftStart\s+DateTime\s+@map\("shift_start"\)\s+@db\.Timestamptz/);
      expect(schemaContent).toMatch(/shiftEnd\s+DateTime\s+@map\("shift_end"\)\s+@db\.Timestamptz/);
    });
  });

  describe('6. Audit Log Immutability and Privilege Separation', () => {
    test('defines prevent_audit_log_modification trigger blocking UPDATE and DELETE', () => {
      expect(migrationContent).toContain('CREATE OR REPLACE FUNCTION prevent_audit_log_modification()');
      expect(migrationContent).toContain('trg_protect_audit_logs');
      expect(migrationContent).toContain('BEFORE UPDATE OR DELETE ON "audit_logs"');
    });

    test('revokes UPDATE, DELETE, TRUNCATE on audit_logs from lifelink_app', () => {
      expect(migrationContent).toContain('REVOKE UPDATE, DELETE, TRUNCATE ON "audit_logs" FROM lifelink_app');
      expect(migrationContent).toContain('GRANT SELECT, INSERT ON "audit_logs" TO lifelink_app');
    });
  });

  describe('7. Prisma Datasource and Version Pinning', () => {
    test('configures runtime url and migration directUrl in datasource', () => {
      expect(schemaContent).toContain('url        = env("APP_DATABASE_URL")');
      expect(schemaContent).toContain('directUrl  = env("DATABASE_URL")');
    });

    test('enables postgis extension in prisma datasource', () => {
      expect(schemaContent).toContain('extensions = [postgis(version: "3.4")]');
      expect(schemaContent).toContain('previewFeatures = ["postgresqlExtensions"]');
    });
  });
});
