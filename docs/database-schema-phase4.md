# LifeLink – Phase 4 Database Schema Documentation
**Target Engine**: PostgreSQL 16 with PostGIS 3.4  
**ORM Layer**: Prisma ORM 5.22.0  
**Entities**: 26 Normalized Relational Entities across 10 Modules  

---

## 1. Overview & Architectural Principles

Phase 4 establishes an enterprise-grade, spatially-enabled relational database architecture for LifeLink. The schema adheres to the following core tenets:
- **Strict Normalization**: 3NF relational modeling for identity, roles, permissions, hospital facilities, doctor shifts, and fleet operations.
- **Spatial Precision**: PostGIS WGS 84 (`SRID 4326`) spheroidal geography types with bidirectional synchronization triggers and GiST spatial indexing.
- **Provenance Transparency**: Decoupled institutional verification (`PENDING`, `VERIFIED`, `REJECTED`) from prototype demo eligibility (`demoEligibility: Boolean`) and synthetic data tracking (`isSyntheticData: Boolean`).
- **Audit Immutability**: Dedicated database-level triggers blocking `UPDATE` and `DELETE` on `audit_logs`.
- **Dual-Mode Capability**: Dual-mode repository pattern allowing seamless operation on in-memory stores (default) or PostgreSQL.

---

## 2. Enums

### `HospitalVerificationStatus`
Institutional credential verification status assigned by platform administrators:
- `PENDING`: Initial hospital onboarding awaiting regulatory/document verification.
- `VERIFIED`: Officially verified medical institution.
- `REJECTED`: Verification rejected due to failed credential audit.

### `StaffRole`
Role of an affiliated user within a specific hospital facility:
- `ADMIN`: Hospital operational administrator.
- `DOCTOR`: Physician or clinical specialist.
- `AMBULANCE_OPERATOR`: Emergency vehicle driver / paramedic.
- `NURSE`: Nursing or triage staff.
- `STAFF`: Administrative or reception staff.

---

## 3. Data Dictionary: All 26 Domain Entities

### Module 1: Authentication & User Management (6 Entities)

#### 1. `roles` (`Role`)
System authorization roles for users.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Unique role ID |
| `name` | VARCHAR(50) | No | None | UNIQUE | Role name (`USER`, `HOSPITAL_ADMIN`, `DOCTOR`, `AMBULANCE_OPERATOR`, `SUPER_ADMIN`) |
| `description` | VARCHAR(255) | Yes | None | | Human-readable role description |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Record creation timestamp |

#### 2. `permissions` (`Permission`)
Granular functional permissions across LifeLink modules.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Unique permission ID |
| `name` | VARCHAR(100) | No | None | UNIQUE | Permission string (e.g., `hospitals:beds:update`, `*`) |
| `description` | VARCHAR(255) | Yes | None | | Action description |
| `module` | VARCHAR(50) | No | None | | Functional module name |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Creation timestamp |

#### 3. `role_permissions` (`RolePermission`)
Many-to-many junction assigning permissions to roles.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Junction record ID |
| `role_id` | UUID | No | None | FK $\to$ `roles(id)` ON DELETE CASCADE | Target role |
| `permission_id` | UUID | No | None | FK $\to$ `permissions(id)` ON DELETE CASCADE | Assigned permission |
| `created_at` | TIMESTAMPTZ | No | `now()` | UNIQUE(`role_id`, `permission_id`) | Association timestamp |

#### 4. `users` (`User`)
Core user identity and authentication credentials.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | User ID |
| `email` | VARCHAR(255) | No | None | UNIQUE, INDEX | Unique email address |
| `password_hash` | VARCHAR(255) | No | None | | Bcrypt password hash |
| `full_name` | VARCHAR(255) | No | None | | User's full name |
| `phone` | VARCHAR(50) | Yes | None | | Contact phone number |
| `role_id` | UUID | No | None | FK $\to$ `roles(id)`, INDEX | Assigned platform role |
| `is_active` | BOOLEAN | No | `true` | | Account status flag |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Registration timestamp |
| `updated_at` | TIMESTAMPTZ | No | `now()` | | Last profile update |

#### 5. `user_profiles` (`UserProfile`)
Citizen medical emergency profiles.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Profile ID |
| `user_id` | UUID | No | None | FK $\to$ `users(id)` ON DELETE CASCADE, UNIQUE | Linked user |
| `blood_group` | VARCHAR(10) | Yes | None | | Blood group (e.g., `O+`, `A-`) |
| `allergies` | TEXT | Yes | None | | Drug or food allergies |
| `chronic_conditions` | TEXT | Yes | None | | Hypertension, diabetes, etc. |
| `medications` | TEXT | Yes | None | | Active prescriptions |
| `emergency_notes` | TEXT | Yes | None | | Critical notes for paramedics |
| `address` | VARCHAR(255) | Yes | None | | Residential address |
| `city` | VARCHAR(100) | Yes | None | | City |
| `state` | VARCHAR(100) | Yes | None | | State |
| `pincode` | VARCHAR(20) | Yes | None | | Postal code |
| `updated_at` | TIMESTAMPTZ | No | `now()` | | Last updated |

#### 6. `revoked_tokens` (`RevokedToken`)
Cryptographic token revocation store for instant session invalidation.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Record ID |
| `jti_hash` | VARCHAR(64) | No | None | UNIQUE | SHA-256 digest of token UUID JTI |
| `user_id` | UUID | Yes | None | FK $\to$ `users(id)` ON DELETE SET NULL | Associated user |
| `expires_at` | TIMESTAMPTZ | No | None | INDEX | Token expiry timestamp |
| `reason` | VARCHAR(255) | Yes | None | | Revocation reason (`LOGOUT`, etc.) |
| `revoked_at` | TIMESTAMPTZ | No | `now()` | | Revocation timestamp |

---

### Module 2: Emergency SOS & Incident Management (4 Entities)

#### 7. `emergency_categories` (`EmergencyCategory`)
Emergency classification metadata.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Category ID |
| `name` | VARCHAR(100) | No | None | UNIQUE | Category name |
| `severity` | VARCHAR(50) | No | None | | `CRITICAL`, `URGENT`, `NON_URGENT` |
| `description` | VARCHAR(255) | Yes | None | | Description |
| `icon` | VARCHAR(100) | Yes | None | | UI icon name |
| `color` | VARCHAR(50) | Yes | None | | Hex or CSS color code |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Creation timestamp |

#### 8. `emergency_requests` (`EmergencyRequest`)
Core emergency incident lifecycle records.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Incident ID |
| `ticket_number` | VARCHAR(50) | No | None | UNIQUE, INDEX | `EMG-YYYYMMDD-XXXX` ticket |
| `user_id` | UUID | Yes | None | FK $\to$ `users(id)` ON DELETE SET NULL | Caller user (null for anonymous) |
| `category_id` | UUID | Yes | None | FK $\to$ `emergency_categories(id)` | Classified category |
| `status` | VARCHAR(50) | No | `'PENDING'` | INDEX | FSM status (`INITIATED`, `PENDING`, `ASSIGNED`, `IN_TRANSIT`, `ARRIVED`, `RESOLVED`, `CANCELLED`) |
| `priority` | VARCHAR(50) | No | `'MEDIUM'` | | Triage priority |
| `patient_name` | VARCHAR(255) | Yes | None | | Patient/caller name |
| `patient_phone` | VARCHAR(50) | Yes | None | | Contact phone number |
| `description` | TEXT | Yes | None | | Incident description |
| `location_type` | VARCHAR(50) | No | `'UNKNOWN'` | | `GPS`, `MANUAL`, `LANDMARK`, `UNKNOWN` |
| `latitude` | DOUBLE PRECISION | Yes | None | CHECK: `lat IS NULL OR (lat >= -90 AND lat <= 90)` | WGS 84 latitude |
| `longitude` | DOUBLE PRECISION | Yes | None | CHECK: `lon IS NULL OR (lon >= -180 AND lon <= 180)` | WGS 84 longitude |
| `location_point` | geography(Point, 4326) | Yes | None | GiST INDEX, Trigger Synchronized | PostGIS Point geometry |
| `location_address` | VARCHAR(255) | Yes | None | | Address or reverse-geocode string |
| `landmark` | VARCHAR(255) | Yes | None | | Nearest prominent landmark |
| `selected_hospital_id` | UUID | Yes | None | FK $\to$ `hospitals(id)` ON DELETE SET NULL | Destination hospital |
| `created_at` | TIMESTAMPTZ | No | `now()` | INDEX | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | No | `now()` | | Last status change timestamp |

*Check Constraint*: `chk_emergency_coord_pair CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))`

#### 9. `guest_emergency_access_tokens` (`GuestEmergencyAccessToken`)
One-time cryptographic guest access tokens for anonymous emergency WebSocket rooms.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Record ID |
| `emergency_request_id` | UUID | No | None | FK $\to$ `emergency_requests(id)` ON DELETE CASCADE, UNIQUE | Associated incident |
| `token_hash` | VARCHAR(64) | No | None | UNIQUE | SHA-256 digest of 256-bit guest nonce |
| `expires_at` | TIMESTAMPTZ | No | None | INDEX | Expiration timestamp |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Generation timestamp |

#### 10. `emergency_contacts` (`EmergencyContact`)
User-registered emergency contacts for automated SOS notifications.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Contact ID |
| `user_id` | UUID | No | None | FK $\to$ `users(id)` ON DELETE CASCADE, INDEX | User |
| `name` | VARCHAR(255) | No | None | | Contact person name |
| `phone` | VARCHAR(50) | No | None | | Emergency phone number |
| `relationship` | VARCHAR(100) | No | None | | Spouse, parent, sibling, etc. |
| `is_primary` | BOOLEAN | No | `false` | | Primary emergency contact |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Creation timestamp |

---

### Module 3: Hospital Directory & Facility Intelligence (7 Entities)

#### 11. `hospitals` (`Hospital`)
Medical facility registry with spatial index.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Hospital ID |
| `name` | VARCHAR(255) | No | None | | Hospital institution name |
| `slug` | VARCHAR(255) | No | None | UNIQUE | URL-safe slug identifier |
| `verification_status` | `HospitalVerificationStatus` | No | `'PENDING'` | INDEX | Institutional verification |
| `demo_eligibility` | BOOLEAN | No | `false` | INDEX | Demo triage eligibility |
| `is_synthetic_data` | BOOLEAN | No | `false` | | Synthetic record flag |
| `has_emergency_department` | BOOLEAN | No | `true` | | Emergency department presence |
| `emergency_status` | VARCHAR(50) | No | `'OPEN'` | | `OPEN`, `BUSY`, `OVERBURDENED`, `CLOSED` |
| `phone` | VARCHAR(50) | No | None | | General telephone |
| `emergency_hotline` | VARCHAR(50) | Yes | None | | Emergency telephone |
| `email` | VARCHAR(255) | Yes | None | | Contact email |
| `website` | VARCHAR(255) | Yes | None | | Hospital website |
| `address` | VARCHAR(255) | No | None | | Street address |
| `city` | VARCHAR(100) | No | None | INDEX | City |
| `state` | VARCHAR(100) | No | None | | State |
| `pincode` | VARCHAR(20) | No | None | | Postal code |
| `latitude` | DOUBLE PRECISION | Yes | None | CHECK: `lat IS NULL OR (lat >= -90 AND lat <= 90)` | WGS 84 latitude |
| `longitude` | DOUBLE PRECISION | Yes | None | CHECK: `lon IS NULL OR (lon >= -180 AND lon <= 180)` | WGS 84 longitude |
| `location_point` | geography(Point, 4326) | Yes | None | GiST INDEX, Trigger Synchronized | PostGIS Point geometry |
| `rating` | DOUBLE PRECISION | No | `4.0` | | Institutional rating |
| `total_beds` | INTEGER | No | `0` | | Total bed capacity |
| `is_active` | BOOLEAN | No | `true` | | Operational status |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Registration timestamp |
| `updated_at` | TIMESTAMPTZ | No | `now()` | | Last updated timestamp |

*Check Constraint*: `chk_hospital_coord_pair CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))`

#### 12. `hospital_staff` (`HospitalStaff`)
Role-scoped staff affiliation associating users with specific hospitals.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Affiliation ID |
| `user_id` | UUID | No | None | FK $\to$ `users(id)` ON DELETE CASCADE | Staff member user |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, INDEX | Target hospital |
| `staff_role` | `StaffRole` | No | None | UNIQUE(`user_id`, `hospital_id`, `staff_role`) | Role at facility |
| `is_primary` | BOOLEAN | No | `true` | Partial UNIQUE(`user_id` WHERE `is_primary AND is_active`) | Primary affiliation flag |
| `is_active` | BOOLEAN | No | `true` | | Active affiliation status |
| `assigned_at` | TIMESTAMPTZ | No | `now()` | | Assignment timestamp |

#### 13. `hospital_departments` (`HospitalDepartment`)
Clinical departments within each hospital.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Department ID |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE | Hospital |
| `department_name` | VARCHAR(100) | No | None | UNIQUE(`hospital_id`, `department_name`) | Cardiology, Neurology, etc. |
| `head_of_department` | VARCHAR(255) | Yes | None | | HOD physician name |
| `phone` | VARCHAR(50) | Yes | None | | Extension or direct phone |
| `is_operational` | BOOLEAN | No | `true` | | Department status |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Timestamp |

#### 14. `hospital_facilities` (`HospitalFacility`)
Critical medical equipment and specialized facility units.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Facility ID |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE | Hospital |
| `facility_type` | VARCHAR(100) | No | None | UNIQUE(`hospital_id`, `facility_type`) | `TRAUMA_CENTER`, `CATH_LAB`, `CT_SCAN`, `MRI`, `BLOOD_BANK`, `DIALYSIS` |
| `is_operational` | BOOLEAN | No | `true` | | Operational availability |
| `total_units` | INTEGER | No | `1` | | Total physical units |
| `available_units` | INTEGER | No | `1` | | Currently available units |
| `last_checked` | TIMESTAMPTZ | No | `now()` | | Last inspection timestamp |

#### 15. `doctors` (`Doctor`)
Physician profiles and credentials.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Doctor ID |
| `user_id` | UUID | Yes | None | FK $\to$ `users(id)` ON DELETE SET NULL, UNIQUE | Associated user account |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, INDEX | Base hospital |
| `full_name` | VARCHAR(255) | No | None | | Physician name |
| `license_number` | VARCHAR(100) | No | None | UNIQUE | Medical council license |
| `qualification` | VARCHAR(255) | No | None | | MBBS, MD, MS, DM |
| `experience_years` | INTEGER | No | `0` | | Clinical experience |
| `phone` | VARCHAR(50) | Yes | None | | Phone |
| `email` | VARCHAR(255) | Yes | None | | Email |
| `is_active` | BOOLEAN | No | `true` | | Active practitioner flag |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Registration timestamp |

#### 16. `doctor_specializations` (`DoctorSpecialization`)
Medical specialties per doctor.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Record ID |
| `doctor_id` | UUID | No | None | FK $\to$ `doctors(id)` ON DELETE CASCADE | Doctor |
| `specialty_name` | VARCHAR(100) | No | None | UNIQUE(`doctor_id`, `specialty_name`) | Specialty |
| `is_primary` | BOOLEAN | No | `false` | | Primary specialty |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Timestamp |

#### 17. `hospital_verifications` (`HospitalVerification`)
Audit trail of institutional verification reviews.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Verification ID |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, INDEX | Target hospital |
| `status` | `HospitalVerificationStatus` | No | None | | Decision status |
| `verified_by_user_id` | UUID | Yes | None | | Admin user who reviewed |
| `verification_notes` | TEXT | Yes | None | | Auditor observations |
| `evidence_document_url` | VARCHAR(255) | Yes | None | | Registration certificate URI |
| `verified_at` | TIMESTAMPTZ | No | `now()` | | Timestamp |

---

### Module 4: Live Bed & Resource Telemetry (2 Entities)

#### 18. `bed_availability` (`BedAvailability`)
Real-time bed, ICU, and ventilator inventory.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Record ID |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, UNIQUE | Hospital |
| `total_general` | INTEGER | No | `0` | CHECK $\ge 0$ | Total general ward beds |
| `available_general` | INTEGER | No | `0` | CHECK $\ge 0$, $\le$ total | Available general beds |
| `total_icu` | INTEGER | No | `0` | CHECK $\ge 0$ | Total adult ICU beds |
| `available_icu` | INTEGER | No | `0` | CHECK $\ge 0$, $\le$ total | Available adult ICU beds |
| `total_nicu` | INTEGER | No | `0` | CHECK $\ge 0$ | Total Neonatal ICU beds |
| `available_nicu` | INTEGER | No | `0` | CHECK $\ge 0$, $\le$ total | Available Neonatal ICU beds |
| `total_picu` | INTEGER | No | `0` | CHECK $\ge 0$ | Total Pediatric ICU beds |
| `available_picu` | INTEGER | No | `0` | CHECK $\ge 0$, $\le$ total | Available Pediatric ICU beds |
| `total_ventilators` | INTEGER | No | `0` | CHECK $\ge 0$ | Total operational ventilators |
| `available_ventilators` | INTEGER | No | `0` | CHECK $\ge 0$, $\le$ total | Available ventilators |
| `last_updated` | TIMESTAMPTZ | No | `now()` | | Last telemetry timestamp |

#### 19. `doctor_availability` (`DoctorAvailability`)
Doctor duty rosters and shift schedules across midnight.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Shift ID |
| `doctor_id` | UUID | No | None | FK $\to$ `doctors(id)` ON DELETE CASCADE, INDEX | Doctor |
| `shift_start` | TIMESTAMPTZ | No | None | INDEX | Full timestamp of shift start |
| `shift_end` | TIMESTAMPTZ | No | None | INDEX | Full timestamp of shift end |
| `is_on_duty` | BOOLEAN | No | `false` | INDEX | On-duty status flag |
| `status` | VARCHAR(50) | No | `'OFF_DUTY'` | INDEX | `AVAILABLE`, `BUSY`, `ON_BREAK`, `OFF_DUTY` |
| `last_updated` | TIMESTAMPTZ | No | `now()` | | Update timestamp |

*Check Constraint*: `chk_doctor_shift_order CHECK (shift_end > shift_start)`  
*Overnight Shift Compatibility*: Because full `TIMESTAMPTZ` values are stored, overnight shifts (e.g., 20:00 Nov 27 to 08:00 Nov 28) naturally satisfy `shift_end > shift_start`.

---

### Module 5: Ambulance Dispatch & Tracking (3 Entities)

#### 20. `ambulances` (`Ambulance`)
Emergency vehicle fleet inventory and live telemetry coordinates.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Vehicle ID |
| `vehicle_number` | VARCHAR(50) | No | None | UNIQUE | Registration plate |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, INDEX | Depot hospital |
| `operator_user_id` | UUID | Yes | None | FK $\to$ `users(id)` ON DELETE SET NULL, UNIQUE | Assigned driver/paramedic |
| `type` | VARCHAR(50) | No | `'BASIC'` | | `BASIC`, `ADVANCED`, `ICU`, `NEONATAL` |
| `status` | VARCHAR(50) | No | `'AVAILABLE'` | INDEX | `AVAILABLE`, `DISPATCHED`, `ON_SCENE`, `TRANSPORTING`, `MAINTENANCE` |
| `latitude` | DOUBLE PRECISION | Yes | None | CHECK: `lat IS NULL OR (lat >= -90 AND lat <= 90)` | WGS 84 latitude |
| `longitude` | DOUBLE PRECISION | Yes | None | CHECK: `lon IS NULL OR (lon >= -180 AND lon <= 180)` | WGS 84 longitude |
| `location_point` | geography(Point, 4326) | Yes | None | GiST INDEX, Trigger Synchronized | PostGIS Point geometry |
| `heading` | DOUBLE PRECISION | Yes | None | | Direction in degrees (0..360) |
| `speed` | DOUBLE PRECISION | Yes | None | | Speed in km/h |
| `is_active` | BOOLEAN | No | `true` | | Active fleet status |
| `last_telemetry` | TIMESTAMPTZ | No | `now()` | | Timestamp of latest GPS ping |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Registration timestamp |

*Check Constraint*: `chk_ambulance_coord_pair CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))`

#### 21. `ambulance_assignments` (`AmbulanceAssignment`)
Emergency mission dispatch records.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Assignment ID |
| `ambulance_id` | UUID | No | None | FK $\to$ `ambulances(id)` ON DELETE CASCADE, INDEX | Assigned vehicle |
| `emergency_request_id` | UUID | No | None | FK $\to$ `emergency_requests(id)` ON DELETE CASCADE, INDEX | Incident |
| `assigned_doctor_id` | UUID | Yes | None | FK $\to$ `doctors(id)` ON DELETE SET NULL | Accompanying doctor |
| `status` | VARCHAR(50) | No | `'ASSIGNED'` | | `ASSIGNED`, `EN_ROUTE`, `ARRIVED_AT_SCENE`, `PATIENT_PICKED_UP`, `DELIVERED`, `CANCELLED` |
| `assigned_at` | TIMESTAMPTZ | No | `now()` | | Dispatch assignment time |
| `dispatched_at` | TIMESTAMPTZ | Yes | None | | Departure from depot time |
| `arrived_at` | TIMESTAMPTZ | Yes | None | | Scene arrival time |
| `completed_at` | TIMESTAMPTZ | Yes | None | | Hospital delivery time |
| `cancellation_reason` | VARCHAR(255) | Yes | None | | Cancellation notes |

#### 22. `ambulance_location_history` (`AmbulanceLocationHistory`)
GPS telemetry breadcrumb trail for route replay and speed monitoring.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Telemetry ID |
| `ambulance_id` | UUID | No | None | FK $\to$ `ambulances(id)` ON DELETE CASCADE, INDEX | Vehicle |
| `latitude` | DOUBLE PRECISION | No | None | | Latitude |
| `longitude` | DOUBLE PRECISION | No | None | | Longitude |
| `location_point` | geography(Point, 4326) | Yes | None | GiST INDEX | PostGIS Point geometry |
| `speed` | DOUBLE PRECISION | Yes | None | | Speed in km/h |
| `heading` | DOUBLE PRECISION | Yes | None | | Heading in degrees |
| `recorded_at` | TIMESTAMPTZ | No | `now()` | INDEX(`ambulance_id`, `recorded_at`) | Telemetry timestamp |

---

### Module 6: Notification & Communication (1 Entity)

#### 23. `notifications` (`Notification`)
In-app and dispatch notifications.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Notification ID |
| `user_id` | UUID | No | None | FK $\to$ `users(id)` ON DELETE CASCADE, INDEX | Recipient user |
| `title` | VARCHAR(255) | No | None | | Notification header |
| `message` | TEXT | No | None | | Notification body |
| `type` | VARCHAR(50) | No | None | | `EMERGENCY`, `SYSTEM`, `ALERT`, `DISPATCH` |
| `is_read` | BOOLEAN | No | `false` | INDEX(`user_id`, `is_read`) | Read receipt flag |
| `metadata` | TEXT | Yes | None | | JSON payload string |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Timestamp |

---

### Module 7: AI Clinical First-Aid Assistant (1 Entity)

#### 24. `ai_triage_records` (`AiTriageRecord`)
Audit and clinical safety trail for AI first-aid interactions.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Record ID |
| `emergency_request_id` | UUID | Yes | None | FK $\to$ `emergency_requests(id)` ON DELETE SET NULL | Linked emergency |
| `symptoms` | TEXT | No | None | | User reported symptoms |
| `triage_level` | VARCHAR(50) | No | None | INDEX | `RED`, `YELLOW`, `GREEN` |
| `recommended_actions` | TEXT | No | None | | JSON string of first-aid steps |
| `disclaimer` | TEXT | No | None | | Non-diagnostic disclaimer text |
| `confidence_score` | DOUBLE PRECISION | Yes | None | | Confidence metric (0..1) |
| `is_red_flag` | BOOLEAN | No | `false` | | Critical escalation flag |
| `created_at` | TIMESTAMPTZ | No | `now()` | | Assessment timestamp |

---

### Module 8: Predictive Hospital Surge Analytics (1 Entity)

#### 25. `ml_demand_predictions` (`MlDemandPrediction`)
Machine learning forecasts for emergency surge and ICU occupancy.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Prediction ID |
| `hospital_id` | UUID | No | None | FK $\to$ `hospitals(id)` ON DELETE CASCADE, INDEX | Forecasted hospital |
| `predicted_surge_index` | DOUBLE PRECISION | No | None | | Inflow surge factor |
| `predicted_icu_occupancy` | DOUBLE PRECISION | No | None | | Projected ICU utilization |
| `confidence_score` | DOUBLE PRECISION | No | None | | Forecast confidence (0..1) |
| `time_horizon_hours` | INTEGER | No | None | | Forecast window (`6`, `24`) |
| `prediction_timestamp` | TIMESTAMPTZ | No | `now()` | INDEX(`hospital_id`, `prediction_timestamp`) | Generation timestamp |
| `model_algorithm` | VARCHAR(100) | No | None | | `Random Forest Regressor`, `XGBoost` |
| `model_version` | VARCHAR(50) | No | None | | Model training tag |

---

### Module 9: Admin Operations & Audit (1 Entity)

#### 26. `audit_logs` (`AuditLog`)
Append-only, immutable system compliance log with database trigger protection.
| Column | Type | Nullable | Default | Constraints / Relations | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `uuid_generate_v4()` | PRIMARY KEY | Log ID |
| `timestamp` | TIMESTAMPTZ | No | `now()` | INDEX | Event timestamp |
| `actor_user_id` | UUID | Yes | None | FK $\to$ `users(id)` ON DELETE SET NULL, INDEX | Actor user |
| `actor_role` | VARCHAR(50) | No | None | | Role of actor |
| `action` | VARCHAR(100) | No | None | INDEX | Action executed |
| `resource_type` | VARCHAR(100) | No | None | | Affected domain resource |
| `resource_id` | VARCHAR(100) | Yes | None | | Entity identifier |
| `ip_address` | VARCHAR(100) | Yes | None | | Client IP address |
| `sanitized_summary` | TEXT | No | None | | Pre-persistence redacted summary |
| `status` | VARCHAR(50) | No | `'SUCCESS'` | | `SUCCESS`, `FAILURE`, `DENIED` |

*Database Protection*: Trigger `trg_protect_audit_logs` executes `prevent_audit_log_modification()` on `BEFORE UPDATE OR DELETE`, raising an unconditional exception.
