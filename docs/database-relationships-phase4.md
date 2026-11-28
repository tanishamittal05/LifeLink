# LifeLink – Phase 4 Database Relationships & Integrity Guide
**Engine**: PostgreSQL 16 with PostGIS 3.4  
**Scope**: Entity-Relationship Topology, Foreign Key Cascades & Partial Indexes  

---

## 1. Complete Entity-Relationship (ER) Diagram

The following Mermaid ER diagram illustrates the topology and cardinality across all **26 entities** spanning the 10 LifeLink modules:

```mermaid
erDiagram
    ROLE ||--o{ ROLE_PERMISSION : "defines"
    PERMISSION ||--o{ ROLE_PERMISSION : "assigned_to"
    ROLE ||--o{ USER : "authorizes"
    
    USER ||--o| USER_PROFILES : "has_profile"
    USER ||--o{ EMERGENCY_CONTACTS : "registers_contacts"
    USER ||--o{ EMERGENCY_REQUESTS : "initiates_registered"
    USER ||--o{ NOTIFICATIONS : "receives_alerts"
    USER ||--o{ AUDIT_LOGS : "triggers_action"
    USER ||--o{ REVOKED_TOKENS : "invalidates_tokens"
    USER ||--o{ HOSPITAL_STAFF : "affiliated_with"
    USER ||--o| DOCTOR : "practitioner_profile"
    USER ||--o| AMBULANCE : "operator_profile"

    HOSPITALS ||--o{ HOSPITAL_STAFF : "employs_staff"
    HOSPITALS ||--o{ HOSPITAL_DEPARTMENTS : "operates_departments"
    HOSPITALS ||--o{ HOSPITAL_FACILITIES : "possesses_facilities"
    HOSPITALS ||--o| BED_AVAILABILITY : "manages_inventory"
    HOSPITALS ||--o{ DOCTOR : "stations_physician"
    HOSPITALS ||--o{ AMBULANCE : "depots_vehicle"
    HOSPITALS ||--o{ EMERGENCY_REQUESTS : "destination_hospital"
    HOSPITALS ||--o{ ML_DEMAND_PREDICTIONS : "forecasted_demand"
    HOSPITALS ||--o{ HOSPITAL_VERIFICATIONS : "audit_history"

    DOCTOR ||--o{ DOCTOR_SPECIALIZATIONS : "specializes_in"
    DOCTOR ||--o{ DOCTOR_AVAILABILITY : "rostered_shifts"
    DOCTOR ||--o{ AMBULANCE_ASSIGNMENTS : "assigned_emergency_doctor"

    AMBULANCE ||--o{ AMBULANCE_ASSIGNMENTS : "dispatched_mission"
    AMBULANCE ||--o{ AMBULANCE_LOCATION_HISTORY : "telemetry_trail"

    EMERGENCY_REQUESTS ||--o{ AMBULANCE_ASSIGNMENTS : "dispatches_mission"
    EMERGENCY_REQUESTS ||--o| GUEST_EMERGENCY_TOKENS : "secured_by_token"
    EMERGENCY_REQUESTS }o--|| EMERGENCY_CATEGORIES : "categorized_under"
    EMERGENCY_REQUESTS ||--o{ AI_TRIAGE_RECORDS : "evaluated_by_triage"
```

---

## 2. Foreign Key Cascade Behaviors & Referential Integrity

LifeLink's schema balances referential integrity with compliance preservation. Subordinate child resources cascade upon parent deletion, whereas legal compliance records (audit logs, emergency requests) are preserved via `SET NULL`.

| Parent Entity | Child Entity | Foreign Key Column | On Delete Action | On Update Action | Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `roles` | `role_permissions` | `role_id` | **CASCADE** | CASCADE | Deleting a role cleanly purges its permission assignments. |
| `permissions` | `role_permissions` | `permission_id` | **CASCADE** | CASCADE | Deleting a permission cleanly detaches it from roles. |
| `roles` | `users` | `role_id` | **RESTRICT** | CASCADE | Prevents deletion of a role that has active assigned users. |
| `users` | `user_profiles` | `user_id` | **CASCADE** | CASCADE | User profile is strictly 1-to-1 and lifecycle-bound to the user. |
| `users` | `emergency_contacts`| `user_id` | **CASCADE** | CASCADE | User's contacts are private and deleted upon user deletion. |
| `users` | `hospital_staff` | `user_id` | **CASCADE** | CASCADE | Purges facility affiliations if the user account is purged. |
| `users` | `revoked_tokens` | `user_id` | **SET NULL** | CASCADE | Preserves cryptographic revocation record until expiration. |
| `users` | `emergency_requests`| `user_id` | **SET NULL** | CASCADE | Preserves emergency medical incident history even if user deletes account. |
| `users` | `audit_logs` | `actor_user_id` | **SET NULL** | CASCADE | **Compliance Rule**: Audit trails must remain permanently intact. |
| `users` | `doctors` | `user_id` | **SET NULL** | CASCADE | Physician medical license record preserved even if web login is deleted. |
| `users` | `ambulances` | `operator_user_id` | **SET NULL** | CASCADE | Vehicle fleet record preserved even if driver login is unassigned. |
| `hospitals` | `hospital_staff` | `hospital_id` | **CASCADE** | CASCADE | Purges affiliations when a hospital is removed. |
| `hospitals` | `hospital_departments`| `hospital_id` | **CASCADE** | CASCADE | Departments belong strictly to the facility. |
| `hospitals` | `hospital_facilities` | `hospital_id` | **CASCADE** | CASCADE | Equipment and facilities belong strictly to the hospital. |
| `hospitals` | `bed_availability` | `hospital_id` | **CASCADE** | CASCADE | Bed telemetry inventory is 1-to-1 with the hospital. |
| `hospitals` | `doctors` | `hospital_id` | **CASCADE** | CASCADE | Clinical hospital stationing. |
| `hospitals` | `ambulances` | `hospital_id` | **CASCADE** | CASCADE | Fleet depot stationing. |
| `hospitals` | `hospital_verifications` | `hospital_id` | **CASCADE** | CASCADE | Verification history attached to facility. |
| `hospitals` | `ml_demand_predictions` | `hospital_id` | **CASCADE** | CASCADE | Surge forecasts belong to facility. |
| `hospitals` | `emergency_requests` | `selected_hospital_id` | **SET NULL** | CASCADE | Destination record preserved if hospital entity is decommissioned. |
| `doctors` | `doctor_specializations` | `doctor_id` | **CASCADE** | CASCADE | Specializations attached to physician record. |
| `doctors` | `doctor_availability` | `doctor_id` | **CASCADE** | CASCADE | Duty shift roster attached to physician record. |
| `ambulances` | `ambulance_location_history` | `ambulance_id` | **CASCADE** | CASCADE | Telemetry breadcrumbs attached to vehicle inventory. |
| `ambulances` | `ambulance_assignments` | `ambulance_id` | **CASCADE** | CASCADE | Mission dispatch record attached to vehicle. |
| `emergency_requests` | `guest_emergency_access_tokens` | `emergency_request_id` | **CASCADE** | CASCADE | Cryptographic guest token bound strictly to the incident. |
| `emergency_requests` | `ambulance_assignments` | `emergency_request_id` | **CASCADE** | CASCADE | Mission dispatch bound strictly to the incident. |
| `emergency_requests` | `ai_triage_records` | `emergency_request_id` | **SET NULL** | CASCADE | AI triage notes preserved for clinical review. |

---

## 3. Partial Unique Indexes & Business Constraints

### 3.1 Primary Hospital Affiliation Constraint
A user may have multiple historical or secondary hospital affiliations across their career, but **only one active primary hospital affiliation** at any point in time:
```sql
CREATE UNIQUE INDEX uq_user_active_primary_hospital
ON hospital_staff (user_id)
WHERE is_primary = TRUE AND is_active = TRUE;
```

### 3.2 Doctor Specialization Uniqueness
Prevents redundant specialty mappings for a single practitioner:
```sql
ALTER TABLE doctor_specializations
ADD CONSTRAINT uq_doctor_specialty UNIQUE (doctor_id, specialty_name);
```

### 3.3 Hospital Facility Uniqueness
Prevents duplicate facility type records per hospital institution:
```sql
ALTER TABLE hospital_facilities
ADD CONSTRAINT uq_hospital_facility_type UNIQUE (hospital_id, facility_type);
```
