-- LifeLink Phase 4: Initial Relational & Spatial Database Schema Migration
-- Target Engine: PostgreSQL 16 with PostGIS 3.4
-- Migration: 20261127000000_init_phase4_schema

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============================================================================
-- 2. ENUMS
-- ============================================================================
DO $$ BEGIN
    CREATE TYPE "HospitalVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "StaffRole" AS ENUM ('ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR', 'NURSE', 'STAFF');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 3. TABLES (MODULES 1-10, EXACTLY 26 ENTITIES)
-- ============================================================================

-- Table 1: roles
CREATE TABLE IF NOT EXISTS "roles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" VARCHAR(50) NOT NULL,
    "description" VARCHAR(255),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- Table 2: permissions
CREATE TABLE IF NOT EXISTS "permissions" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "module" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- Table 3: role_permissions
CREATE TABLE IF NOT EXISTS "role_permissions" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- Table 4: users
CREATE TABLE IF NOT EXISTS "users" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(50),
    "role_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- Table 5: user_profiles
CREATE TABLE IF NOT EXISTS "user_profiles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "blood_group" VARCHAR(10),
    "allergies" TEXT,
    "chronic_conditions" TEXT,
    "medications" TEXT,
    "emergency_notes" TEXT,
    "address" VARCHAR(255),
    "city" VARCHAR(100),
    "state" VARCHAR(100),
    "pincode" VARCHAR(20),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- Table 6: revoked_tokens
CREATE TABLE IF NOT EXISTS "revoked_tokens" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "jti_hash" VARCHAR(64) NOT NULL,
    "user_id" UUID,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "reason" VARCHAR(255),
    "revoked_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "revoked_tokens_pkey" PRIMARY KEY ("id")
);

-- Table 7: emergency_categories
CREATE TABLE IF NOT EXISTS "emergency_categories" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" VARCHAR(100) NOT NULL,
    "severity" VARCHAR(50) NOT NULL,
    "description" VARCHAR(255),
    "icon" VARCHAR(100),
    "color" VARCHAR(50),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "emergency_categories_pkey" PRIMARY KEY ("id")
);

-- Table 8: emergency_requests
CREATE TABLE IF NOT EXISTS "emergency_requests" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "ticket_number" VARCHAR(50) NOT NULL,
    "user_id" UUID,
    "category_id" UUID,
    "status" VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    "priority" VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    "patient_name" VARCHAR(255),
    "patient_phone" VARCHAR(50),
    "description" TEXT,
    "location_type" VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "location_point" geography(Point, 4326),
    "location_address" VARCHAR(255),
    "landmark" VARCHAR(255),
    "selected_hospital_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "emergency_requests_pkey" PRIMARY KEY ("id")
);

-- Table 9: guest_emergency_access_tokens
CREATE TABLE IF NOT EXISTS "guest_emergency_access_tokens" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "emergency_request_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "guest_emergency_access_tokens_pkey" PRIMARY KEY ("id")
);

-- Table 10: emergency_contacts
CREATE TABLE IF NOT EXISTS "emergency_contacts" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(50) NOT NULL,
    "relationship" VARCHAR(100) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id")
);

-- Table 11: hospitals
CREATE TABLE IF NOT EXISTS "hospitals" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "verification_status" "HospitalVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "demo_eligibility" BOOLEAN NOT NULL DEFAULT false,
    "is_synthetic_data" BOOLEAN NOT NULL DEFAULT false,
    "has_emergency_department" BOOLEAN NOT NULL DEFAULT true,
    "emergency_status" VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    "phone" VARCHAR(50) NOT NULL,
    "emergency_hotline" VARCHAR(50),
    "email" VARCHAR(255),
    "website" VARCHAR(255),
    "address" VARCHAR(255) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "state" VARCHAR(100) NOT NULL,
    "pincode" VARCHAR(20) NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "location_point" geography(Point, 4326),
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 4.0,
    "total_beds" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id")
);

-- Table 12: hospital_staff
CREATE TABLE IF NOT EXISTS "hospital_staff" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "staff_role" "StaffRole" NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospital_staff_pkey" PRIMARY KEY ("id")
);

-- Table 13: hospital_departments
CREATE TABLE IF NOT EXISTS "hospital_departments" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "hospital_id" UUID NOT NULL,
    "department_name" VARCHAR(100) NOT NULL,
    "head_of_department" VARCHAR(255),
    "phone" VARCHAR(50),
    "is_operational" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospital_departments_pkey" PRIMARY KEY ("id")
);

-- Table 14: hospital_facilities
CREATE TABLE IF NOT EXISTS "hospital_facilities" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "hospital_id" UUID NOT NULL,
    "facility_type" VARCHAR(100) NOT NULL,
    "is_operational" BOOLEAN NOT NULL DEFAULT true,
    "total_units" INTEGER NOT NULL DEFAULT 1,
    "available_units" INTEGER NOT NULL DEFAULT 1,
    "last_checked" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospital_facilities_pkey" PRIMARY KEY ("id")
);

-- Table 15: doctors
CREATE TABLE IF NOT EXISTS "doctors" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID,
    "hospital_id" UUID NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "license_number" VARCHAR(100) NOT NULL,
    "qualification" VARCHAR(255) NOT NULL,
    "experience_years" INTEGER NOT NULL DEFAULT 0,
    "phone" VARCHAR(50),
    "email" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "doctors_pkey" PRIMARY KEY ("id")
);

-- Table 16: doctor_specializations
CREATE TABLE IF NOT EXISTS "doctor_specializations" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "doctor_id" UUID NOT NULL,
    "specialty_name" VARCHAR(100) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "doctor_specializations_pkey" PRIMARY KEY ("id")
);

-- Table 17: hospital_verifications
CREATE TABLE IF NOT EXISTS "hospital_verifications" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "hospital_id" UUID NOT NULL,
    "status" "HospitalVerificationStatus" NOT NULL,
    "verified_by_user_id" UUID,
    "verification_notes" TEXT,
    "evidence_document_url" VARCHAR(255),
    "verified_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "hospital_verifications_pkey" PRIMARY KEY ("id")
);

-- Table 18: bed_availability
CREATE TABLE IF NOT EXISTS "bed_availability" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "hospital_id" UUID NOT NULL,
    "total_general" INTEGER NOT NULL DEFAULT 0,
    "available_general" INTEGER NOT NULL DEFAULT 0,
    "total_icu" INTEGER NOT NULL DEFAULT 0,
    "available_icu" INTEGER NOT NULL DEFAULT 0,
    "total_nicu" INTEGER NOT NULL DEFAULT 0,
    "available_nicu" INTEGER NOT NULL DEFAULT 0,
    "total_picu" INTEGER NOT NULL DEFAULT 0,
    "available_picu" INTEGER NOT NULL DEFAULT 0,
    "total_ventilators" INTEGER NOT NULL DEFAULT 0,
    "available_ventilators" INTEGER NOT NULL DEFAULT 0,
    "last_updated" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bed_availability_pkey" PRIMARY KEY ("id")
);

-- Table 19: doctor_availability
CREATE TABLE IF NOT EXISTS "doctor_availability" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "doctor_id" UUID NOT NULL,
    "shift_start" TIMESTAMPTZ NOT NULL,
    "shift_end" TIMESTAMPTZ NOT NULL,
    "is_on_duty" BOOLEAN NOT NULL DEFAULT false,
    "status" VARCHAR(50) NOT NULL DEFAULT 'OFF_DUTY',
    "last_updated" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "doctor_availability_pkey" PRIMARY KEY ("id")
);

-- Table 20: ambulances
CREATE TABLE IF NOT EXISTS "ambulances" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "vehicle_number" VARCHAR(50) NOT NULL,
    "hospital_id" UUID NOT NULL,
    "operator_user_id" UUID,
    "type" VARCHAR(50) NOT NULL DEFAULT 'BASIC',
    "status" VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "location_point" geography(Point, 4326),
    "heading" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_telemetry" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ambulances_pkey" PRIMARY KEY ("id")
);

-- Table 21: ambulance_assignments
CREATE TABLE IF NOT EXISTS "ambulance_assignments" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "ambulance_id" UUID NOT NULL,
    "emergency_request_id" UUID NOT NULL,
    "assigned_doctor_id" UUID,
    "status" VARCHAR(50) NOT NULL DEFAULT 'ASSIGNED',
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatched_at" TIMESTAMPTZ,
    "arrived_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "cancellation_reason" VARCHAR(255),
    CONSTRAINT "ambulance_assignments_pkey" PRIMARY KEY ("id")
);

-- Table 22: ambulance_location_history
CREATE TABLE IF NOT EXISTS "ambulance_location_history" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "ambulance_id" UUID NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "location_point" geography(Point, 4326),
    "speed" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "recorded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ambulance_location_history_pkey" PRIMARY KEY ("id")
);

-- Table 23: notifications
CREATE TABLE IF NOT EXISTS "notifications" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "metadata" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- Table 24: ai_triage_records
CREATE TABLE IF NOT EXISTS "ai_triage_records" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "emergency_request_id" UUID,
    "symptoms" TEXT NOT NULL,
    "triage_level" VARCHAR(50) NOT NULL,
    "recommended_actions" TEXT NOT NULL,
    "disclaimer" TEXT NOT NULL,
    "confidence_score" DOUBLE PRECISION,
    "is_red_flag" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_triage_records_pkey" PRIMARY KEY ("id")
);

-- Table 25: ml_demand_predictions
CREATE TABLE IF NOT EXISTS "ml_demand_predictions" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "hospital_id" UUID NOT NULL,
    "predicted_surge_index" DOUBLE PRECISION NOT NULL,
    "predicted_icu_occupancy" DOUBLE PRECISION NOT NULL,
    "confidence_score" DOUBLE PRECISION NOT NULL,
    "time_horizon_hours" INTEGER NOT NULL,
    "prediction_timestamp" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "model_algorithm" VARCHAR(100) NOT NULL,
    "model_version" VARCHAR(50) NOT NULL,
    CONSTRAINT "ml_demand_predictions_pkey" PRIMARY KEY ("id")
);

-- Table 26: audit_logs
CREATE TABLE IF NOT EXISTS "audit_logs" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "timestamp" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_user_id" UUID,
    "actor_role" VARCHAR(50) NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "resource_type" VARCHAR(100) NOT NULL,
    "resource_id" VARCHAR(100),
    "ip_address" VARCHAR(100),
    "sanitized_summary" TEXT NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'SUCCESS',
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- ============================================================================
-- 4. UNIQUE CONSTRAINTS & INDEXES
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS "roles_name_key" ON "roles"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "permissions_name_key" ON "permissions"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");
CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");
CREATE INDEX IF NOT EXISTS "users_role_id_idx" ON "users"("role_id");
CREATE UNIQUE INDEX IF NOT EXISTS "user_profiles_user_id_key" ON "user_profiles"("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "revoked_tokens_jti_hash_key" ON "revoked_tokens"("jti_hash");
CREATE INDEX IF NOT EXISTS "revoked_tokens_expires_at_idx" ON "revoked_tokens"("expires_at");
CREATE UNIQUE INDEX IF NOT EXISTS "emergency_categories_name_key" ON "emergency_categories"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "emergency_requests_ticket_number_key" ON "emergency_requests"("ticket_number");
CREATE INDEX IF NOT EXISTS "emergency_requests_status_idx" ON "emergency_requests"("status");
CREATE INDEX IF NOT EXISTS "emergency_requests_ticket_number_idx" ON "emergency_requests"("ticket_number");
CREATE INDEX IF NOT EXISTS "emergency_requests_created_at_idx" ON "emergency_requests"("created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "guest_emergency_access_tokens_emergency_request_id_key" ON "guest_emergency_access_tokens"("emergency_request_id");
CREATE UNIQUE INDEX IF NOT EXISTS "guest_emergency_access_tokens_token_hash_key" ON "guest_emergency_access_tokens"("token_hash");
CREATE INDEX IF NOT EXISTS "guest_emergency_access_tokens_expires_at_idx" ON "guest_emergency_access_tokens"("expires_at");
CREATE INDEX IF NOT EXISTS "emergency_contacts_user_id_idx" ON "emergency_contacts"("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "hospitals_slug_key" ON "hospitals"("slug");
CREATE INDEX IF NOT EXISTS "hospitals_city_idx" ON "hospitals"("city");
CREATE INDEX IF NOT EXISTS "hospitals_verification_status_demo_eligibility_idx" ON "hospitals"("verification_status", "demo_eligibility");
CREATE UNIQUE INDEX IF NOT EXISTS "hospital_staff_user_id_hospital_id_staff_role_key" ON "hospital_staff"("user_id", "hospital_id", "staff_role");
CREATE INDEX IF NOT EXISTS "hospital_staff_hospital_id_idx" ON "hospital_staff"("hospital_id");

-- Partial unique constraint: Only one active primary hospital affiliation per user
CREATE UNIQUE INDEX IF NOT EXISTS "uq_user_active_primary_hospital" 
ON "hospital_staff" ("user_id") 
WHERE "is_primary" = TRUE AND "is_active" = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS "hospital_departments_hospital_id_department_name_key" ON "hospital_departments"("hospital_id", "department_name");
CREATE UNIQUE INDEX IF NOT EXISTS "hospital_facilities_hospital_id_facility_type_key" ON "hospital_facilities"("hospital_id", "facility_type");
CREATE UNIQUE INDEX IF NOT EXISTS "doctors_user_id_key" ON "doctors"("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "doctors_license_number_key" ON "doctors"("license_number");
CREATE INDEX IF NOT EXISTS "doctors_hospital_id_idx" ON "doctors"("hospital_id");
CREATE UNIQUE INDEX IF NOT EXISTS "doctor_specializations_doctor_id_specialty_name_key" ON "doctor_specializations"("doctor_id", "specialty_name");
CREATE INDEX IF NOT EXISTS "hospital_verifications_hospital_id_idx" ON "hospital_verifications"("hospital_id");
CREATE UNIQUE INDEX IF NOT EXISTS "bed_availability_hospital_id_key" ON "bed_availability"("hospital_id");
CREATE INDEX IF NOT EXISTS "doctor_availability_doctor_id_shift_start_shift_end_idx" ON "doctor_availability"("doctor_id", "shift_start", "shift_end");
CREATE INDEX IF NOT EXISTS "doctor_availability_is_on_duty_status_idx" ON "doctor_availability"("is_on_duty", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "ambulances_vehicle_number_key" ON "ambulances"("vehicle_number");
CREATE UNIQUE INDEX IF NOT EXISTS "ambulances_operator_user_id_key" ON "ambulances"("operator_user_id");
CREATE INDEX IF NOT EXISTS "ambulances_hospital_id_idx" ON "ambulances"("hospital_id");
CREATE INDEX IF NOT EXISTS "ambulances_status_idx" ON "ambulances"("status");
CREATE INDEX IF NOT EXISTS "ambulance_assignments_emergency_request_id_idx" ON "ambulance_assignments"("emergency_request_id");
CREATE INDEX IF NOT EXISTS "ambulance_assignments_ambulance_id_idx" ON "ambulance_assignments"("ambulance_id");
CREATE INDEX IF NOT EXISTS "ambulance_location_history_ambulance_id_recorded_at_idx" ON "ambulance_location_history"("ambulance_id", "recorded_at");
CREATE INDEX IF NOT EXISTS "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");
CREATE INDEX IF NOT EXISTS "ai_triage_records_triage_level_idx" ON "ai_triage_records"("triage_level");
CREATE INDEX IF NOT EXISTS "ml_demand_predictions_hospital_id_prediction_timestamp_idx" ON "ml_demand_predictions"("hospital_id", "prediction_timestamp");
CREATE INDEX IF NOT EXISTS "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");
CREATE INDEX IF NOT EXISTS "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");
CREATE INDEX IF NOT EXISTS "audit_logs_action_idx" ON "audit_logs"("action");

-- Spatial GiST Indexes
CREATE INDEX IF NOT EXISTS "idx_hospitals_location_point" ON "hospitals" USING GIST ("location_point");
CREATE INDEX IF NOT EXISTS "idx_emergency_requests_location_point" ON "emergency_requests" USING GIST ("location_point");
CREATE INDEX IF NOT EXISTS "idx_ambulances_location_point" ON "ambulances" USING GIST ("location_point");
CREATE INDEX IF NOT EXISTS "idx_ambulance_history_location_point" ON "ambulance_location_history" USING GIST ("location_point");

-- ============================================================================
-- 5. FOREIGN KEY CONSTRAINTS
-- ============================================================================

ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "revoked_tokens" ADD CONSTRAINT "revoked_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "emergency_requests" ADD CONSTRAINT "emergency_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "emergency_requests" ADD CONSTRAINT "emergency_requests_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "emergency_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "emergency_requests" ADD CONSTRAINT "emergency_requests_selected_hospital_id_fkey" FOREIGN KEY ("selected_hospital_id") REFERENCES "hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "guest_emergency_access_tokens" ADD CONSTRAINT "guest_emergency_access_tokens_emergency_request_id_fkey" FOREIGN KEY ("emergency_request_id") REFERENCES "emergency_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospital_staff" ADD CONSTRAINT "hospital_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospital_staff" ADD CONSTRAINT "hospital_staff_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospital_departments" ADD CONSTRAINT "hospital_departments_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospital_facilities" ADD CONSTRAINT "hospital_facilities_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctor_specializations" ADD CONSTRAINT "doctor_specializations_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospital_verifications" ADD CONSTRAINT "hospital_verifications_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bed_availability" ADD CONSTRAINT "bed_availability_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctor_availability" ADD CONSTRAINT "doctor_availability_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ambulances" ADD CONSTRAINT "ambulances_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ambulances" ADD CONSTRAINT "ambulances_operator_user_id_fkey" FOREIGN KEY ("operator_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ambulance_assignments" ADD CONSTRAINT "ambulance_assignments_ambulance_id_fkey" FOREIGN KEY ("ambulance_id") REFERENCES "ambulances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ambulance_assignments" ADD CONSTRAINT "ambulance_assignments_emergency_request_id_fkey" FOREIGN KEY ("emergency_request_id") REFERENCES "emergency_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ambulance_assignments" ADD CONSTRAINT "ambulance_assignments_assigned_doctor_id_fkey" FOREIGN KEY ("assigned_doctor_id") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ambulance_location_history" ADD CONSTRAINT "ambulance_location_history_ambulance_id_fkey" FOREIGN KEY ("ambulance_id") REFERENCES "ambulances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_triage_records" ADD CONSTRAINT "ai_triage_records_emergency_request_id_fkey" FOREIGN KEY ("emergency_request_id") REFERENCES "emergency_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ml_demand_predictions" ADD CONSTRAINT "ml_demand_predictions_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- 6. DATABASE CHECK CONSTRAINTS
-- ============================================================================

-- Hospital Coordinate Range and Pair Integrity
ALTER TABLE "hospitals"
  ADD CONSTRAINT "chk_hospital_coord_pair" CHECK (
    ("latitude" IS NULL AND "longitude" IS NULL) OR 
    ("latitude" IS NOT NULL AND "longitude" IS NOT NULL)
  ),
  ADD CONSTRAINT "chk_hospital_lat" CHECK ("latitude" IS NULL OR ("latitude" >= -90.0 AND "latitude" <= 90.0)),
  ADD CONSTRAINT "chk_hospital_lon" CHECK ("longitude" IS NULL OR ("longitude" >= -180.0 AND "longitude" <= 180.0));

-- Emergency Request Coordinate Range and Pair Integrity
ALTER TABLE "emergency_requests"
  ADD CONSTRAINT "chk_emergency_coord_pair" CHECK (
    ("latitude" IS NULL AND "longitude" IS NULL) OR 
    ("latitude" IS NOT NULL AND "longitude" IS NOT NULL)
  ),
  ADD CONSTRAINT "chk_emergency_lat" CHECK ("latitude" IS NULL OR ("latitude" >= -90.0 AND "latitude" <= 90.0)),
  ADD CONSTRAINT "chk_emergency_lon" CHECK ("longitude" IS NULL OR ("longitude" >= -180.0 AND "longitude" <= 180.0));

-- Ambulance Coordinate Range and Pair Integrity
ALTER TABLE "ambulances"
  ADD CONSTRAINT "chk_ambulance_coord_pair" CHECK (
    ("latitude" IS NULL AND "longitude" IS NULL) OR 
    ("latitude" IS NOT NULL AND "longitude" IS NOT NULL)
  ),
  ADD CONSTRAINT "chk_ambulance_lat" CHECK ("latitude" IS NULL OR ("latitude" >= -90.0 AND "latitude" <= 90.0)),
  ADD CONSTRAINT "chk_ambulance_lon" CHECK ("longitude" IS NULL OR ("longitude" >= -180.0 AND "longitude" <= 180.0));

-- Bed Availability Checks (Non-negativity and available <= total)
ALTER TABLE "bed_availability"
  ADD CONSTRAINT "chk_beds_non_negative" CHECK (
    "total_general" >= 0 AND "available_general" >= 0 AND
    "total_icu" >= 0 AND "available_icu" >= 0 AND
    "total_nicu" >= 0 AND "available_nicu" >= 0 AND
    "total_picu" >= 0 AND "available_picu" >= 0 AND
    "total_ventilators" >= 0 AND "available_ventilators" >= 0
  ),
  ADD CONSTRAINT "chk_beds_available_lte_total" CHECK (
    "available_general" <= "total_general" AND
    "available_icu" <= "total_icu" AND
    "available_nicu" <= "total_nicu" AND
    "available_picu" <= "total_picu" AND
    "available_ventilators" <= "total_ventilators"
  );

-- Doctor Shift Chronological Ordering (Supports overnight shifts via TIMESTAMPTZ)
ALTER TABLE "doctor_availability"
  ADD CONSTRAINT "chk_doctor_shift_order" CHECK ("shift_end" > "shift_start");

-- ============================================================================
-- 7. POSTGIS BIDIRECTIONAL SYNCHRONIZATION TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION sync_spatial_point_and_coords()
RETURNS TRIGGER AS $$
DECLARE
  coords_supplied BOOLEAN;
  geom_supplied   BOOLEAN;
  derived_lon     DOUBLE PRECISION;
  derived_lat     DOUBLE PRECISION;
  tolerance       DOUBLE PRECISION := 0.00001; -- Approx. 1.1 meters
BEGIN
  coords_supplied := (NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL);
  geom_supplied   := (NEW.location_point IS NOT NULL);

  -- 1. Validate Geometry Attributes if location_point is provided
  IF geom_supplied THEN
    IF ST_IsEmpty(NEW.location_point) THEN
      RAISE EXCEPTION 'Spatial integrity error: location_point cannot be an empty geometry.';
    END IF;
    IF ST_GeometryType(NEW.location_point) != 'ST_Point' THEN
      RAISE EXCEPTION 'Spatial integrity error: location_point must be of geometry type ST_Point, got %', ST_GeometryType(NEW.location_point);
    END IF;
    IF ST_SRID(NEW.location_point) != 4326 THEN
      RAISE EXCEPTION 'Spatial integrity error: location_point must use SRID 4326, got %', ST_SRID(NEW.location_point);
    END IF;
  END IF;

  -- 2. Case A: Both representations supplied or updated in single operation
  IF coords_supplied AND geom_supplied THEN
    derived_lon := ST_X(NEW.location_point::geometry);
    derived_lat := ST_Y(NEW.location_point::geometry);

    -- Check mathematical consistency
    IF ABS(NEW.longitude - derived_lon) > tolerance OR ABS(NEW.latitude - derived_lat) > tolerance THEN
      RAISE EXCEPTION 'Spatial conflict: Supplied coordinates (lat: %, lon: %) conflict with location_point (lat: %, lon: %). Operation aborted.',
        NEW.latitude, NEW.longitude, derived_lat, derived_lon;
    END IF;

    -- Consistent: normalize location_point from authoritative (longitude, latitude)
    NEW.location_point := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);

  -- 3. Case B: Only numeric coordinates supplied
  ELSIF coords_supplied AND NOT geom_supplied THEN
    NEW.location_point := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);

  -- 4. Case C: Only location_point geometry supplied
  ELSIF geom_supplied AND NOT coords_supplied THEN
    NEW.longitude := ST_X(NEW.location_point::geometry);
    NEW.latitude  := ST_Y(NEW.location_point::geometry);

  -- 5. Case D: Neither supplied or coordinates cleared
  ELSE
    NEW.latitude       := NULL;
    NEW.longitude      := NULL;
    NEW.location_point := NULL;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_hospital_spatial ON "hospitals";
CREATE TRIGGER trg_sync_hospital_spatial
BEFORE INSERT OR UPDATE ON "hospitals"
FOR EACH ROW EXECUTE FUNCTION sync_spatial_point_and_coords();

DROP TRIGGER IF EXISTS trg_sync_emergency_spatial ON "emergency_requests";
CREATE TRIGGER trg_sync_emergency_spatial
BEFORE INSERT OR UPDATE ON "emergency_requests"
FOR EACH ROW EXECUTE FUNCTION sync_spatial_point_and_coords();

DROP TRIGGER IF EXISTS trg_sync_ambulance_spatial ON "ambulances";
CREATE TRIGGER trg_sync_ambulance_spatial
BEFORE INSERT OR UPDATE ON "ambulances"
FOR EACH ROW EXECUTE FUNCTION sync_spatial_point_and_coords();

-- ============================================================================
-- 8. AUDIT LOG IMMUTABILITY TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log records are immutable and append-only. Modification (UPDATE) and deletion (DELETE) are strictly prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_audit_logs ON "audit_logs";
CREATE TRIGGER trg_protect_audit_logs
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();

-- ============================================================================
-- 9. RUNTIME ROLE LEAST-PRIVILEGE PERMISSION GRANTS
-- ============================================================================
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'lifelink_app') THEN
    GRANT USAGE ON SCHEMA public TO lifelink_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO lifelink_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON "audit_logs" FROM lifelink_app;
    GRANT SELECT, INSERT ON "audit_logs" TO lifelink_app;
  END IF;
END $$;
