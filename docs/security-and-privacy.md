# LifeLink – Security, Privacy & Regulatory Compliance Document

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Regulatory Baseline** | Digital Personal Data Protection (DPDP) Act 2023 (India) |
| **Security Standards** | OWASP Top 10, Double-Submit CSRF, Authorized WebSockets |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. Regulatory Compliance: India's DPDP Act 2023 & Healthcare Data Ethics

Operating an emergency healthcare platform in India necessitates strict adherence to the **Digital Personal Data Protection (DPDP) Act 2023**:

```
+---------------------------------------------------------------------------------------+
|                         DPDP ACT 2023 COMPLIANCE PRINCIPLES                          |
+---------------------------------------------------------------------------------------+
| 1. Lawful Basis for Emergency Processing: Sec 7(b) permits processing personal data   |
|    during medical emergencies to provide immediate medical treatment without prior   |
|    cumbersome consent forms.                                                         |
| 2. Data Minimization: Anonymous callers need only provide GPS coordinates & category;  |
|    no mandatory Aadhaar, phone, or identity KYC required to summon emergency aid.     |
| 3. Purpose Limitation: Emergency vitals are shared only with the assigned hospital     |
|    and ambulance crew during active transit, and automatically masked post-handover.  |
| 4. Right to Erasure & Correction: Registered users retain complete control to inspect  |
|    or purge their stored medical history and saved emergency contacts.               |
+---------------------------------------------------------------------------------------+
```

---

## 2. Authentication, Session Security & CSRF Defense

### 2.1 Token Lifecycle
- **Access Tokens:** Signed JWTs with 15-minute lifespan delivered in response bodies and sent via `Authorization: Bearer <token>`.
- **Refresh Tokens:** Long-lived tokens (7 days) stored exclusively in `httpOnly`, `Secure`, `SameSite=Strict` cookies.

### 2.2 Cross-Site Request Forgery (CSRF) Defense
Because refresh tokens and session tokens may be held in browser cookies, the following defense-in-depth mitigations are enforced:
1. **`SameSite=Strict` & `Secure` Flags:** Prevents browser from attaching auth cookies on cross-origin requests.
2. **Anti-CSRF Custom Request Header:** All mutating HTTP verbs (`POST`, `PUT`, `DELETE`, `PATCH`) must include `X-Requested-With: XMLHttpRequest` or `X-CSRF-Token`. Standard browser HTML `<form>` submissions cannot set custom headers, completely neutralizing cross-origin form attacks.
3. **Double-Submit Cookie Verification:** For stateful web actions, a cryptographically random CSRF token is issued in an accessible cookie (`csrf_token`) and validated against the request header.

---

## 3. Real-Time Socket.IO Handshake & Room Authorization

To prevent unauthorized parties from eavesdropping on patient locations or hospital telemetry:
1. **Handshake Authentication:** The connection handshake verifies the client's JWT or valid guest session nonce.
2. **Room Authorization Middleware:** When a socket emits `join_room`:
   - `emergency_{id}`: The server verifies whether the socket belongs to the initiating user, the assigned ambulance driver, or the receiving hospital.
   - `hospital_{id}`: Restricts access to verified medical staff and administrators of that specific hospital.
   - `admin_feed`: Restricts access strictly to users with the `SUPER_ADMIN` role.

---

## 4. Anti-Prank & Anti-Abuse Protection (Zero Friction for Victims)

Because emergency assistance must remain friction-free and accessible to unauthenticated callers, specific safeguards prevent automated bot abuse without hindering human victims:
- **Rate Limiting Tiers:**
  - Emergency SOS endpoint: Capped at 30 requests/min per IP.
  - Auth endpoints: Capped at 5 attempts/min per IP.
  - Standard endpoints: 100 requests/min per IP.
- **Transient Session Fingerprinting:**
  - Unauthenticated calls generate a cryptographic `guest_session_id`.
  - Excessive requests from identical IP/fingerprint pairs trigger automated throttling.
- **No CAPTCHA Barriers:**
  - Graphic CAPTCHAs are omitted to prevent delays for trembling, injured, or panicked callers.

---

## 5. STRIDE Threat Model & Defense Matrix

| Threat Category | Potential Threat Scenario in LifeLink | Mitigation Architecture Implemented |
| :--- | :--- | :--- |
| **Spoofing Identity** | An attacker impersonates a doctor or hospital admin to manipulate bed numbers. | Cryptographically signed JWTs with strict RBAC middleware. Passwords salted with `bcrypt` (cost 12). Institutional accounts require manual Super Admin verification before activation. |
| **Tampering with Data** | A rogue actor alters live ambulance GPS coordinates in transit or modifies hospital ranking scores. | All API communications mandate TLS 1.3 encryption. WebSocket messages are signed and authenticated via token handshake. Two-Stage ranking math executes server-side in Node.js. |
| **Repudiation** | A hospital admin denies having updated bed numbers to zero when turning away a patient. | Immutable `audit_logs` table recording `actor_id`, `action`, `resource_id`, `ip_address`, `user_agent`, and exact timestamp on every state mutation. |
| **Information Disclosure** | An unauthorized party intercepts patient medical records or emergency contact phone numbers. | Strict horizontal and vertical authorization. Patients' blood group and chronic condition data are accessible exclusively to verified medical personnel linked to the active emergency ID. |
| **Denial of Service (DoS)** | Malicious bots flood the emergency SOS endpoint to overload servers or dispatch false ambulances. | Multi-tier rate limiting via `express-rate-limit`. Emergency endpoints capped at 30 requests/min per IP. Reverse proxy Nginx buffering. IP blacklisting for abusive hosts. |
| **Elevation of Privilege** | A standard user passes `role: "SUPER_ADMIN"` in a request body to gain global permissions. | Server-side role assignment validation. Role field cannot be updated via public profile endpoints. Middleware strictly verifies decoded JWT claims. |
