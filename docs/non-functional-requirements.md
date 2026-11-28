# LifeLink – Non-Functional Requirements Document (NFRD)

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Document Version** | 1.0.0 (Phase 1 Deliverable) |
| **Classification** | High-Availability, Safety-Critical Emergency Platform |
| **Standard Baseline** | ISO/IEC 25010 Software Quality Standards |

---

## 1. Introduction & Quality Objectives

Because LifeLink operates in high-stakes medical emergency situations, the non-functional characteristics—specifically **latency, fault tolerance, cryptographic privacy, and accessible usability**—are as vital as functional capabilities. A five-second latency delay or server crash during an acute myocardial infarction or intracranial hemorrhage can result in permanent neurological injury or patient mortality.

---

## 2. Performance & Latency Benchmarks (NFR-PERF)

| Metric ID | Parameter | Benchmark Target | Maximum Tolerable Threshold | Measurement Method |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-PERF-01** | Emergency SOS Initiation Latency | $\le 150\text{ ms}$ | $300\text{ ms}$ | API gateway ingress to DB commit |
| **NFR-PERF-02** | Two-Stage Hospital Ranking Pipeline | $\le 250\text{ ms}$ | $500\text{ ms}$ | PostGIS spatial query + scoring loop |
| **NFR-PERF-03** | OSRM Driving Distance & Route ETA | $\le 300\text{ ms}$ | $700\text{ ms}$ | External routing engine HTTP round-trip |
| **NFR-PERF-04** | Real-Time WebSocket Telemetry Latency | $\le 80\text{ ms}$ | $150\text{ ms}$ | Socket.IO publish-to-subscriber ping |
| **NFR-PERF-05** | AI Assistant First-Aid Response Time | $\le 800\text{ ms}$ | $1500\text{ ms}$ | Python FastAPI inference + stream |
| **NFR-PERF-06** | Frontend First Contentful Paint (FCP) | $\le 1.2\text{ s}$ | $2.0\text{ s}$ | Google Lighthouse mobile audit (4G) |
| **NFR-PERF-07** | Frontend Cumulative Layout Shift (CLS) | $\le 0.05$ | $0.1$ | Critical for preventing mis-clicks on SOS |

---

## 3. Availability, Reliability & Disaster Recovery (NFR-REL)

### 3.1 High-Availability Targets
- **System Uptime Target:** 99.9% availability ($\le 8.76$ hours unscheduled downtime per year).
- **Graceful Degradation & Fallback Strategy:**
  - *OSRM Routing Outage Fallback:* If the OSRM routing server times out ($\ge 1000\text{ ms}$) or returns a 5xx error, the ranking engine automatically falls back to **Haversine Great-Circle Geodesic Distance** calculation multiplied by an empirical urban traffic tortuosity penalty factor ($1.41$) without crashing the user's emergency flow.
  - *AI Assistant Outage Fallback:* If the Python FastAPI microservice is unreachable, the Node.js backend seamlessly defaults to hardcoded, deterministic rule-based emergency advice cards and immediately prompts the user to call `112` or `108`.
  - *Stale Telemetry Safeguard:* If a hospital's resource reporting has not refreshed within 2 hours, it is dynamically flagged with a visual caution badge (`UNVERIFIED`) and demoted in Stage 2 ranking.

### 3.2 Data Resilience & Backup Policies
- Daily automated snapshot of PostgreSQL database.
- Point-in-time recovery (PITR) support via Write-Ahead Logging (WAL).
- Zero data loss tolerance for active emergency tickets (`emergency_requests`).

---

## 4. Scalability & Concurrency (NFR-SCAL)

- **Simultaneous Emergency Concurrency:** The backend architecture must comfortably handle at least **500 concurrent active emergency sessions** and **5,000 active WebSocket listener connections** on modest commodity single-node instances without memory leakage.
- **Stateless Application Tier:** The Node.js Express server maintains no local in-memory session state; session tokens are cryptographically self-contained JWTs, allowing horizontal clustering behind an Nginx reverse proxy.
- **Database Connection Pooling:** PostgreSQL database connections managed via `pg-pool` with a calibrated pool size ($20 - 50$ connections) to prevent socket exhaustion during sudden regional emergency spikes.
- **Spatial Indexing Scalability:** The PostGIS spatial layer utilizes R-Tree `GIST` indexes over 2D geometry (`Point(longitude, latitude, 4326)`) to ensure spatial bounding-box filtering executes in logarithmic $O(\log N)$ time even with thousands of registered medical facilities.

---

## 5. Security, Cryptography & Integrity (NFR-SEC)

### 5.1 Authentication & Credential Protection
- **Password Hashing:** Passwords hashed with `bcrypt` (work factor 12) or `Argon2id` (memory size 64MB, iterations 3, parallelism 1). Raw passwords are never written to logs or retained in memory buffers.
- **Token Security:** Access tokens (JWT) signed using HMAC-SHA256 (`HS256`) or RSA (`RS256`) with a 15-minute expiration time. Refresh tokens (7 days) stored exclusively in `httpOnly`, `Secure`, `SameSite=Strict` cookies to eliminate Cross-Site Scripting (XSS) token exfiltration.
- **Role-Based Authorization (RBAC):** Strict verification at the API router layer before reaching business logic controllers.

### 5.2 Network & Transport Layer Security
- All communications encrypted via TLS 1.3 in production.
- HTTP security headers enforced via `helmet`:
  - `Content-Security-Policy (CSP)`
  - `X-Frame-Options: DENY` (prevents clickjacking attacks)
  - `Strict-Transport-Security (HSTS)`
  - `X-Content-Type-Options: nosniff`
- Strict Cross-Origin Resource Sharing (CORS) whitelisting allowing only authorized client origins.

### 5.3 Anti-Abuse & Rate Limiting
- **DoS / Spam Prevention:**
  - Standard API endpoints: 100 requests / 15 minutes per IP.
  - Authentication endpoints (`/api/auth/login`, `/register`): 5 attempts / 5 minutes per IP.
  - Emergency SOS endpoints: 30 requests / 1 minute per IP (calibrated to permit rapid retries in real crises while blocking automated bot scripts).
- Input sanitization against SQL Injection (parameterized queries via `pg`), XSS, and payload bloat (request body size capped at $500\text{ KB}$).

---

## 6. Privacy & Regulatory Compliance (NFR-PRIV)

### 6.1 Compliance with India's Digital Personal Data Protection (DPDP) Act 2023
- **Explicit Purpose Limitation:** Patient medical information (blood group, allergies, pre-existing conditions) is collected strictly for emergency triage and hospital handover.
- **Consent Architecture:** Emergency contact alerting requires positive user opt-in during profile configuration.
- **Data Minimization:** Bystander / guest emergency requests collect only current location coordinates and emergency category; no mandatory identity profiling is required.
- **Right to Erasure & Access:** Registered users can view, export, or permanently delete their personal medical profiles and historical emergency audit trails.

### 6.2 Healthcare Data Integrity
- Role-based isolation ensures ambulance operators only view patient contact details and location during active transit; once the patient is marked as `HOSPITAL_REACHED`, active location tracking and personal phone access are revoked.

---

## 7. Usability, Accessibility & Human Factors (NFR-UIX)

- **WCAG 2.1 Level AA Compliance:**
  - High contrast ratio ($\ge 4.5:1$) for all emergency labels and controls.
  - Prominent emergency colors: Pure Emergency Crimson (`#DC2626` / `#EF4444`) with crisp contrasting white glyphs.
  - Large touch targets ($\ge 48 \times 48\text{ pixels}$) to accommodate trembling or impaired motor control during high-stress crises.
- **Zero-Friction Ergonomics:**
  - From opening the web application to submitting an emergency request, a user requires no more than **2 taps** on a mobile screen.
- **Responsive Screen Adaptation:** Flawless visual and operational layout across mobile viewports ($360\text{px}$ width), tablets ($768\text{px}$), and widescreen desktop operations centers ($1920\text{px}$).
- **Accessibility for Screen Readers:** ARIA landmarks, `aria-live="assertive"` for incoming status updates, and semantic HTML5 throughout.

---

## 8. Maintainability, Portability & Code Governance (NFR-MAINT)

- **Modular Decoupling:** Complete separation of the presentation layer (React SPA), API orchestration tier (Node.js/Express), spatial storage tier (PostGIS), and machine learning service (Python FastAPI).
- **Environment Parity:** 100% configuration managed through environment variables (`.env`) adhering to Twelve-Factor App methodology. Zero hardcoded secrets, connection strings, or port numbers.
- **Code Quality & Linting:** Strict adherence to ESLint and Prettier for JavaScript/React, and PEP 8 / Flake8 for Python microservices.
- **Documentation Standard:** All REST endpoints documented with explicit parameter schemas, payload examples, and standard HTTP error status codes.
