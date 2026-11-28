# LifeLink – Frontend Architecture Document (FAD)

| Specification | Details |
| :--- | :--- |
| **System** | LifeLink Emergency Healthcare & Intelligence Platform |
| **Framework & Core Tech** | React 18, Vite, JavaScript (ESNext), Tailwind CSS |
| **Document Version** | 1.1.0 (Phase 1 Refinement Deliverable) |
| **Status** | Approved Specification |

---

## 1. Architectural Philosophy & Emergency Ergonomics

The LifeLink frontend is engineered for **instantaneous load times, zero-latency emergency access, and high-contrast, stress-tolerant human-computer interaction**.
- **Zero Registration Barrier:** Emergency SOS, hospital ranking, and ambulance requests boot directly without requiring authentication.
- **Resilient Geolocation Handling:** If browser GPS is denied or unavailable, the UI immediately displays an interactive location pin dropper and landmark selector.
- **Data Freshness & Provenance Badging:** Visual badges distinguish fresh telemetry from stale data (`STALE_DATA_WARNING`) and real-world verified data from synthetic prototype data (`[DEMO DATA]`).
- **Safety-First AI Interface:** Persistent emergency top banner and automatic escalation modals prevent chat delays during acute crises.

---

## 2. Directory & Component Structure

```
lifelink-frontend/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   ├── favicon.ico
│   ├── icons/
│   │   ├── ambulance-marker.svg
│   │   ├── hospital-marker.svg
│   │   └── user-marker.svg
│   └── sounds/
│       └── emergency-alert.mp3
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── routes/
    │   ├── AppRoutes.jsx
    │   ├── ProtectedRoute.jsx
    │   └── RoleBasedRoute.jsx
    ├── contexts/
    │   ├── AuthContext.jsx
    │   ├── EmergencyContext.jsx
    │   ├── SocketContext.jsx
    │   └── NotificationContext.jsx
    ├── hooks/
    │   ├── useAuth.js
    │   ├── useEmergency.js
    │   ├── useSocket.js
    │   ├── useGeolocation.js
    │   └── useDebounce.js
    ├── services/
    │   ├── api.js                 # Axios base instance with CSRF headers & interceptors
    │   ├── authService.js
    │   ├── emergencyService.js
    │   ├── hospitalService.js
    │   ├── ambulanceService.js
    │   ├── aiService.js
    │   └── analyticsService.js
    ├── components/
    │   ├── common/
    │   │   ├── Navbar.jsx
    │   │   ├── Footer.jsx
    │   │   ├── Button.jsx
    │   │   ├── Modal.jsx
    │   │   ├── Input.jsx
    │   │   ├── Select.jsx
    │   │   ├── Badge.jsx          # Badges: FRESH, STALE, VERIFIED, DEMO_DATA
    │   │   ├── AlertBanner.jsx
    │   │   └── Card.jsx
    │   ├── emergency/
    │   │   ├── QuickSosButton.jsx
    │   │   ├── EmergencyCategoryPicker.jsx
    │   │   ├── LocationPickerModal.jsx # Map pin + landmark fallback
    │   │   ├── ActiveEmergencyTracker.jsx
    │   │   ├── HelplineGrid.jsx
    │   │   └── FamilyAlertModal.jsx
    │   ├── hospital/
    │   │   ├── HospitalCard.jsx
    │   │   ├── SuitabilityScoreBadge.jsx
    │   │   ├── StaleDataWarningBadge.jsx
    │   │   ├── SyntheticDataBadge.jsx
    │   │   ├── HospitalFilterBar.jsx
    │   │   └── HospitalComparisonModal.jsx
    │   ├── map/
    │   │   ├── EmergencyMap.jsx
    │   │   ├── HospitalMarker.jsx
    │   │   ├── AmbulanceMarker.jsx # Displays LIVE_GPS vs SIMULATED badge
    │   │   ├── RoutePolyline.jsx
    │   │   └── InteractivePinSelector.jsx
    │   ├── ai/
    │   │   ├── AiChatWidget.jsx
    │   │   ├── PersistentSosTopBar.jsx # Unmissable 1-tap SOS trigger
    │   │   ├── ImmediateEscalationModal.jsx
    │   │   └── FirstAidGuidanceCard.jsx
    │   └── analytics/
    │       ├── DemandForecastChart.jsx
    │       ├── BedOccupancyTrendChart.jsx
    │       └── ModelEvaluationCard.jsx
    └── pages/
        ├── public/
        │   ├── LandingPage.jsx
        │   ├── EmergencySosPage.jsx
        │   ├── HospitalFinderPage.jsx
        │   ├── HospitalDetailPage.jsx
        │   ├── HospitalComparePage.jsx
        │   ├── AiAssistantPage.jsx
        │   └── HelplinesPage.jsx
        ├── auth/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   └── ForgotPasswordPage.jsx
        ├── user/
        │   ├── UserDashboard.jsx
        │   ├── UserEmergencyHistory.jsx
        │   ├── UserMedicalProfile.jsx
        │   └── UserSavedContacts.jsx
        ├── hospital-admin/
        │   ├── HospitalAdminDashboard.jsx
        │   ├── BedManagementPage.jsx
        │   ├── DoctorRosterPage.jsx
        │   ├── InboundEmergenciesPage.jsx
        │   ├── FacilitiesConfigPage.jsx
        │   └── HospitalAnalyticsPage.jsx
        ├── doctor/
        │   ├── DoctorDashboard.jsx
        │   ├── AssignedPatientsPage.jsx
        │   └── DoctorProfilePage.jsx
        ├── ambulance/
        │   ├── AmbulanceDashboard.jsx
        │   ├── ActiveMissionPage.jsx
        │   └── AmbulanceVehicleConfigPage.jsx
        └── super-admin/
            ├── SuperAdminDashboard.jsx
            ├── VerificationQueuePage.jsx
            ├── UserManagementPage.jsx
            ├── AuditLogsPage.jsx
            └── SystemTelemetryPage.jsx
```

---

## 3. Axios Client Configuration with Anti-CSRF Defense

```javascript
// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  withCredentials: true, // Enables sending/receiving httpOnly auth cookies
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest' // Anti-CSRF defense header
  }
});

// Attach Authorization Bearer token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lifelink_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

---

## 4. Protected Route & Role Hierarchy

```mermaid
graph TD
    Root["/"]
    
    subgraph Public_Routes [Unauthenticated Access Allowed]
        SOS["/emergency (Zero-Reg 1-Tap SOS)"]
        Finder["/hospitals (Smart Map & List)"]
        AI["/ai-assistant (Safe First-Aid Chat)"]
        Helplines["/helplines"]
        Login["/login"]
        Register["/register"]
    end

    subgraph User_Dashboard [Role: USER]
        UserHome["/user/dashboard"]
        UserHistory["/user/history"]
        UserProfile["/user/profile"]
        UserContacts["/user/emergency-contacts"]
    end

    subgraph Hospital_Dashboard [Role: HOSPITAL_ADMIN]
        HospHome["/hospital/dashboard"]
        Beds["/hospital/beds"]
        Doctors["/hospital/doctors"]
        Inbound["/hospital/inbound-queue"]
        Analytics["/hospital/analytics"]
    end

    subgraph Doctor_Dashboard [Role: DOCTOR]
        DocHome["/doctor/dashboard"]
        DocPatients["/doctor/patients"]
    end

    subgraph Ambulance_Dashboard [Role: AMBULANCE_OPERATOR]
        AmbHome["/ambulance/dashboard"]
        AmbMission["/ambulance/active-mission"]
    end

    subgraph SuperAdmin_Dashboard [Role: SUPER_ADMIN]
        AdminHome["/admin/dashboard"]
        Verifications["/admin/verifications"]
        Audits["/admin/audit-logs"]
        Health["/admin/system-health"]
    end

    Root --> Public_Routes
    Root --> User_Dashboard
    Root --> Hospital_Dashboard
    Root --> Doctor_Dashboard
    Root --> Ambulance_Dashboard
    Root --> SuperAdmin_Dashboard
```
