# AI Arogya — Comprehensive Site Documentation

> **AI-Powered Rural Healthcare Logistics, Diagnostic Tracking, and Roster Management Platform**
> *Predict · Prevent · Care*

---

## Table of Contents
1. [Overview & Vision](#1-overview--vision)
2. [Technology Stack](#2-technology-stack)
3. [User Roles & Routing Architecture](#3-user-roles--routing-architecture)
4. [Platform Workflows](#4-platform-workflows)
5. [Operational Impact Analysis](#5-operational-impact-analysis)
6. [Portals & Page References](#6-portals--page-references)
   - [Super Admin Portal](#super-admin-portal)
   - [District Admin Portal](#district-admin-portal)
   - [Clinic Staff Portal](#clinic-staff-portal)
7. [Gemini AI API — Codebase Integration Directory](#7-gemini-ai-api--codebase-integration-directory)
8. [Voice Recognition & Heuristic Parsers](#8-voice-recognition--heuristic-parsers)
9. [AI Forecasting & Redistribution Heuristics](#9-ai-forecasting--redistribution-heuristics)
10. [Firestore Data Schema (Fully Detailed)](#10-firestore-data-schema-fully-detailed)
11. [Mobile Responsiveness & UI Design System](#11-mobile-responsiveness--ui-design-system)
12. [Environment Configurations & Secrets](#12-environment-configurations--secrets)
13. [Local Setup & Deployment Guide](#13-local-setup--deployment-guide)

---

## 1. Overview & Vision

**AI Arogya** is a full-stack, enterprise-ready health supply chain and operational optimization system designed for rural India's Primary Health Centres (PHCs) and Community Health Centres (CHCs). 

Rural healthcare facilities face four distinct operational challenges:
1. **Critical Inventory Runouts**: Inability to anticipate when key medicines (e.g., anti-venom, insulin, antibiotics) will expire or run out.
2. **Supply Chain Imbalances**: Severe stock shortages at one clinic while a neighboring clinic has a surplus of the exact same medicine expiring unused.
3. **Data Logging Overhead**: Heavy manual typing requirements that exhaust clinical staff already facing severe patient loads.
4. **Roster and Bed Visibility Deficits**: Lack of real-time visibility for district authorities into whether doctors are checked in, which diagnostic kits are out of stock, and what the ICU/ward bed occupancy stands at.

AI Arogya addresses these challenges through a unified portal powered by real-time Firestore synchronization, Google Gemini AI predictive rebalancing, and multilingual Web Speech API voice capture.

---

## 2. Technology Stack

The platform is engineered using modern, lightweight web technologies optimized for low-bandwidth environments:

| Layer | Technology | Key Purpose |
|---|---|---|
| **Frontend Framework** | React 18 + TypeScript | Component-driven UI architecture, strict types |
| **Build Tool** | Vite | Ultra-fast bundling, hot-module replacement |
| **Authentication** | Firebase Auth | Secure user sign-in via Email/Password credentials |
| **Database** | Cloud Firestore | Real-time database updates, offline capability support |
| **AI Orchestration** | Google Gemini API (`gemini-1.5-flash`) | Natural language parsing and resource redistribution optimization |
| **Voice Processing** | Web Speech API | Client-side capturing in Hindi (`hi-IN`), Telugu (`te-IN`), and English (`en-IN`) |
| **Design Language** | Custom Vanilla CSS | Responsive layouts, Outfit (headings) and Inter (body) fonts, native custom variables |
| **Icons Library** | Lucide React | Clean, scalable vector indicators |

---

## 3. User Roles & Routing Architecture

### Role Matrix
Access is governed by three roles. A user is assigned a single role by the Super Admin at registration, which is stored in their Firestore user profile.

| Role ID | Display Title | Monitored Scope | Login Redirection Target |
|---|---|---|---|
| `super_admin` | Super Admin | System-wide configuration (Centres, Templates, Admins) | `/superadmin` |
| `district_admin` | District Admin | District-wide dashboard (All centres, forecasts, recommendations) | `/admin/dashboard` |
| `staff` | Clinic Staff | Single centre dashboard (Inventory entries, beds, roster, kits, logs) | `/stock` |

### Routing Flow
On user authentication:
1. The app initializes the `AuthProvider` (`src/context/AuthContext.tsx`), which tracks the `uid` of the authenticated user.
2. The user profile is retrieved from the Firestore path `/users/{uid}`.
3. The app directs the user through a gateway component (`DashboardGateway` in `src/App.tsx`). This gateway matches the profile's `role` property and automatically redirects the browser to the correct homepage.
4. Unauthorized attempts to access `/admin/*` or `/superadmin` are blocked by a wrapper component (`ProtectedRoute.tsx`), which redirects back to `/login`.

---

## 4. Platform Workflows

AI Arogya structures complex interactions into automated workflows. The following sequence details how data flow coordinates local actions with centralized administration:

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Clinic Staff
    actor Admin as District Admin
    actor Super as Super Admin
    participant FS as Cloud Firestore
    participant Gem as Gemini API

    Super->>FS: Register New Centre & Users
    Super->>FS: Add Global Medicine Templates
    Staff->>FS: Check in Doctors & Log Daily Beds
    Staff->>Staff: Speak: "Set Paracetamol to 450"
    Note over Staff: Local Regex parses speech,<br/>displays confirm dialog.
    Staff->>FS: Commit Stock Count (Qty: 450)
    Note over FS: Trigger evaluateStockAlert()
    FS->>FS: Auto-create Shortage Alert (Qty < Threshold)
    Admin->>FS: Load Alerts & Incidents
    Admin->>Gem: Request Stock Redistribution Suggestion
    Gem->>Admin: Return suggested transfers (JSON format)
    Admin->>FS: Click "Approve" -> Executes Atomic Batch Write
    Note over FS: Deducts from Surplus Centre Stock,<br/>Adds to Deficit Centre Stock.
    FS->>FS: Auto-resolves Alert (Stock replenished)
    Staff->>FS: Dispense 10 Paracetamol to Patient (Real-time count decremented)
```

### Workflow Steps
1. **Initial Provisioning**: The Super Admin registers health centres and creates user accounts, then populates the global template catalog.
2. **Daily Operations**: Clinic staff punch in doctor attendance, log beds, and record inventory levels.
3. **Voice Assistance**: If logging by voice, the staff clicks the mic, speaks, reviews the extracted values in the dialog box, corrects if necessary, and saves.
4. **Alert Triggering**: As soon as a stock level changes, the database checks the warning/reorder threshold. If the quantity drops below the threshold, a Firestore document is added to `/alerts` in real-time.
5. **Predictive Balancing**: The District Admin views active shortage alerts. They can trigger the Gemini AI forecasting tool, which analyzes stock levels and suggests optimal transfers.
6. **Execution**: The District Admin approves a suggestion. Firestore executes a database batch transaction: subtracting the medicine from the source clinic's subcollection, adding it to the destination clinic's subcollection, updating the status of the recommendation to `approved`, and marking the shortage alert as `resolved`.

---

## 5. Operational Impact Analysis

AI Arogya transforms standard manual rural health operations into a data-driven ecosystem:

- **Mitigation of Stockouts**: By alerting District Admins to impending shortages up to 7 days in advance, emergency medicine replenishment can be pre-arranged, preventing zero-inventory situations.
- **Resource Conservation and Zero Waste**: Re-routing surplus medicine (which would otherwise expire unused) to nearby deficit clinics saves procurement budgets and reduces medical waste.
- **Data Capture Speed**: Clinic staff can report daily numbers via voice in less than 15 seconds, saving time for patient diagnostics.
- **Administrative Transparency**: Eliminates reporting delays. District health officers can monitor staff check-ins, bed availability, and diagnostic counts across 30+ clinics in real-time, replacing weekly paper logs.

---

## 6. Portals & Page References

### Super Admin Portal
*Route:* `/superadmin`

A single, unified setup dashboard containing four tabs:
1. **Overview Tab**: Displays total registered centres, registered users, and active medicine templates in the database.
2. **Centres Tab**: Creates and deletes health facilities. Each entry requires a Name, Type (`PHC` or `CHC`), District ID (e.g., `district-chittoor`), Latitude, Longitude, Address, and Phone. Saving a centre auto-provisions a metadata document for beds initialized to default counts (General: 20, ICU: 4, Maternity: 6).
3. **Users Tab**: Registers staff and admins. Registers accounts in Firebase Auth without logging out the current Super Admin session by spinning up a secondary Firebase App instance in the background.
4. **Medicine Templates Tab**: Adds global medicine descriptions (Name, Category, Packaging Unit, and default Reorder Level).

---

### District Admin Portal
*Route:* `/admin/*`

Designed for district medical officers to analyze supply chains and manage clinic networks.

```
District Admin Navigation:
├── Dashboard (/admin/dashboard)
├── Centres Grid (/admin/centres)
│   └── Centre Detail View (/admin/centres/:id)
├── Staff & Roster (/admin/staff)
├── Alerts Center (/admin/alerts)
├── Gemini Forecasts (/admin/forecasts)
├── Redistribution Screen (/admin/redistribution)
├── Thresholds Config (/admin/thresholds)
└── Export Reports (/admin/reports)
```

- **Dashboard** (`/admin/dashboard`): Displays aggregate stats, an interactive geospatial SVG node map showing clinic status colors, and a sidebar for rapid clinic metrics retrieval.
- **Centres** (`/admin/centres`): Grid showing all district clinics with active shortage indicators.
- **Centre Detail** (`/admin/centres/:id`): Complete look at a single centre's live medicine stock ledger, bed counts, doctor attendance logs, patient footfall charts, and dispensing transaction history.
- **Staff** (`/admin/staff`): Roster editor to assign doctors to clinics, schedule duty shifts, and check current check-in times.
- **Thresholds** (`/admin/thresholds`): View and update warning reorder levels for any medicine template in specific centres.
- **Alerts** (`/admin/alerts`): Central listing of all unresolved stockouts, doctor absence alerts, critical bed capacity alarms, and patient footfall spikes.
- **Forecasts** (`/admin/forecasts`): Launches Gemini AI forecasting analysis to project stockouts over the next 7 days based on local consumption logs.
- **Redistribution** (`/admin/redistribution`): AI-rebalancing recommendations. Displays recommended source, destination, transfer quantity, and explanation. Provides single-click approval.
- **Reports** (`/admin/reports`): Export logs of stock, alerts, and dispensing history.

---

### Clinic Staff Portal
*Route:* `/staff-dashboard`, `/stock`, `/dispense`, `/footfall`, `/beds`, `/doctors`, `/tests`, `/alerts`

A simplified, mobile-friendly interface designed for doctors, pharmacists, and administrative staff at a specific clinic.

- **Dashboard** (`/staff-dashboard`): High-level overview displaying stats (Low Stock Items, Today's Footfall, Bed Occupancy %, Doctors Present, Open Alerts, Diagnostic Kits OK) and a bar chart showing the last 7 days of footfall trends.
- **Stock Ledger** (`/stock`): List of all medicine levels. Contains quick-filters for packaging units (e.g., Tablets, Vials, Syrup, Kits, Equipment) and a search box. Provides inline inputs to save counts, single-click buttons to send reorder requests to the district, and a "Voice Stock Update" mic button.
- **Dispense Form** (`/dispense`): Pharmacist logger for medicine utilization. Verifies available counts in real-time, preventing overdraft logs. Includes a voice-assisted capture system to parse spoken prescriptions.
- **Patient Footfall** (`/footfall`): Logs daily patient volumes across clinics (OPD, pediatrics, gynecology, emergency). Includes a voice input module and displays a history log for the last 7 days.
- **Bed Management** (`/beds`): Real-time occupancy tool for General Wards, ICU, and Maternity Wards. Automatically flags critical levels (>85% full in red; >60% in yellow).
- **Doctors Attendance** (`/doctors`): Displays registered doctors with specialization, phone, and presence toggle. Doctors check in and out, which logs their punch-in/out times in the database.
- **Diagnostic Kits** (`/tests`): Monitored inventory tracker for rapid testing kits (e.g., Malaria, Dengue, COVID-19, Pregnancy tests).
- **Alerts** (`/alerts`): Shows warning messages specific to the clinic (e.g., "Paracetamol below reorder level").

---

## 7. Gemini AI API — Codebase Integration Directory

The **Google Gemini API** plays a key role in supply optimization and analytics. The following outlines exactly where it is integrated and called:

### 1. Integration Service File
- **Location**: [src/services/gemini.ts](file:///c:/Users/chidv_8uibc32/Desktop/arogya%20ai/src/services/gemini.ts)
- **Primary Function**: `generateRedistributionRecommendations(centres, allStock)`
- **Mechanism**:
  - Initializes the SDK via `new GoogleGenerativeAI(API_KEY)`.
  - Configures the generative model to use `gemini-1.5-flash` with `responseMimeType: 'application/json'` to enforce structured object output.
  - Feeds current inventory levels and clinic locations into the model.
  - Receives the optimal transfer matches, parses the JSON payload, maps them to standard database objects, and stores them in the Firestore collection `redistributionRecommendations`.

### 2. UI Invocation Screen
- **Location**: [src/pages/admin/Forecasts.tsx](file:///c:/Users/chidv_8uibc32/Desktop/arogya%20ai/src/pages/admin/Forecasts.tsx)
- **Primary Trigger**: Inside `handleRunAI()` (invoked when the administrator clicks **"Run Gemini 7-Day Forecast"**).
- **Behavior**:
  1. Calls `generateRedistributionRecommendations` passing the district clinics and compilation state.
  2. Renders the AI-generated transfer details and rationale strings into a formatted Markdown report panel on the forecasting interface.

---

## 8. Voice Recognition & Heuristic Parsers

AI Arogya processes spoken phrases using the native browser **Web Speech API** for translation, then runs local regex scripts. This keeps speech-to-text response times fast and offline-capable without consuming LLM API tokens.

### Codebase Integration
- **Hook Location**: [src/hooks/useSpeechToText.ts](file:///c:/Users/chidv_8uibc32/Desktop/arogya%20ai/src/hooks/useSpeechToText.ts)
  - Manages browser speech-to-text cycles.
  - Uses `useRef` for callbacks to prevent stale event handlers.
  - Normalizes 2-letter lang settings (`en`, `hi`, `te`) to Indian regional variants (`en-IN`, `hi-IN`, `te-IN`) for optimal accent recognition.
- **Button Component**: [src/components/shared/VoiceMicButton.tsx](file:///c:/Users/chidv_8uibc32/Desktop/arogya%20ai/src/components/shared/VoiceMicButton.tsx)
  - Houses the trigger button, animated audio wave bars, examples drawer, and the confirmation dialog modal.

### Local Parser Mechanics

#### A. Stock Entry Parser (`src/pages/staff/Stock.tsx`)
- **Example Command**: `"Set Paracetamol to 500"` or `"Amoxicillin 250"`
- **Regex logic**:
  1. Searches the local inventory array for a match where the spoken word matches the medicine name or its prefix.
  2. Extracts the first numerical sequence: `text.match(/\d+/g)`.
  3. Maps to: `{ itemId: matched.id, qty: Number(value), unit: matched.unit }`.

#### B. Doctor Attendance Parser (`src/pages/staff/Doctors.tsx`)
- **Example Command**: `"Dr. Ravi present"` or `"Mark Doctor Prasad absent"`
- **Regex logic**:
  1. Inspects text for absence indicators (`absent`, `away`, `out`, `off duty`, `leave`). If found, sets target status to `false` (Absent); otherwise defaults to `true` (Present).
  2. Matches names against the active doctor roster, checking full names and single parts.
  3. Maps to: `{ doctorId: matched.id, isPresentTarget: true/false }`.

#### C. Medicine Dispensing Parser (`src/pages/staff/Dispense.tsx`)
- **Example Command**: `"Dispense 20 Amoxicillin to Rajesh Kumar"` or `"Dispense 5 surgical gloves for surgery room"`
- **Regex logic**:
  1. Checks if the transcript contains the word `surgery` or `surgical` to set the purpose type.
  2. Extracts the recipient's name by finding the index of `"to "` or `"for "` and capturing the trailing substring.
  3. Matches the medicine name against active stock.
  4. Extracts the dispensing count via digit regex.
  5. Validates that the requested quantity is available in stock before displaying the confirmation dialog.

#### D. Patient Footfall Parser (`src/pages/staff/Footfall.tsx`)
- **Example Command**: `"OPD 120, pediatrics 40, emergency 10"`
- **Regex logic**:
  1. Matches keys: `/opd\D*(\d+)/`, `/(pediatrics|pediatric|peds)\D*(\d+)/`, `/(emergency|emerg)\D*(\d+)/`, `/(gynecology|gynec|gyn)\D*(\d+)/`.
  2. Directly parses integers from capture groups and populates the database input form.

---

## 9. AI Forecasting & Redistribution Heuristics

The system combines LLM intelligence with statistical fallbacks.

### Google Gemini API Integration
- **Model**: `gemini-1.5-flash`
- **MIME Type**: `application/json` (strict JSON enforcement)
- **Prompt Details**: The engine constructs a comprehensive prompt containing:
  - Active clinics in the district.
  - Inventory matrices for each clinic (item name, ID, quantity, reorder level, unit).
  - Instructions to identify clinics facing stockouts (where `quantity < reorderLevel`) and find nearby source clinics with stock surpluses (`quantity > reorderLevel`).
- **Required JSON Schema Output**:
  ```json
  {
    "recommendations": [
      {
        "fromCentreId": "string",
        "toCentreId": "string",
        "itemId": "string",
        "suggestedQty": 100,
        "rationale": "Transfer 100 units because Centre A is below 20% capacity while Centre B has a 60-day surplus."
      }
    ]
  }
  ```

---

### Client-Side Fallback Heuristics
If `VITE_GEMINI_API_KEY` is missing or the API call fails, the application switches to a local rule-based rebalancing script:

1. **Surplus/Deficit Classification**:
   - Loops through every unique medicine name.
   - Clinics with `quantity < reorderLevel` are added to a **Deficit List** with `deficitQty = reorderLevel - quantity`.
   - Clinics with `quantity > reorderLevel` are added to a **Surplus List** with `surplusQty = quantity - reorderLevel`.
2. **Pairing & Allocation Math**:
   - Sorts the Surplus list in descending order of surplus quantity.
   - Pairs the clinic with the largest surplus to the clinic with the largest deficit.
   - Calculates transfer amount: `Math.min(Math.round(surplus * 0.4), deficitQty + Math.round(reorderLevel * 0.5))`.
   - Ensures the source clinic maintains its own safety buffer (doesn't drop below its own reorder level).
   - Generates a recommendation detailing the mathematical justification.

---

## 10. Firestore Data Schema (Fully Detailed)

Here is the Firestore database schema mapping, showing all paths, fields, and relations:

```
Firestore Root
├── users/                           # User Profiles
│   └── {uid}/
│       ├── name: string
│       ├── email: string
│       ├── role: 'super_admin' | 'district_admin' | 'staff'
│       ├── centreId: string         # ID of clinic (null for admins)
│       ├── districtId: string       # e.g., "district-chittoor"
│       ├── preferredLanguage: 'en' | 'hi' | 'te'
│       └── createdAt: timestamp
│
├── medicineTemplates/               # Global Catalog Templates
│   └── {medicineId}/
│       ├── name: string
│       ├── category: string
│       ├── unit: string             # e.g., "Tablets", "Vials"
│       └── defaultReorderLevel: number
│
├── thresholds/                      # Custom Clinic Thresholds
│   └── {centreId_medicineId}/
│       ├── itemId: string
│       ├── itemName: string
│       ├── districtId: string
│       └── reorderLevel: number
│
├── alerts/                          # Central Incident System
│   └── {alertId}/
│       ├── centreId: string
│       ├── centreName: string
│       ├── districtId: string
│       ├── type: 'stockout' | 'attendance' | 'bed_critical' | 'footfall_spike'
│       ├── severity: 'high' | 'medium' | 'low'
│       ├── message: string
│       ├── createdAt: timestamp
│       ├── resolved: boolean
│       ├── resolvedBy: string | null
│       └── resolvedAt: timestamp | null
│
├── redistributionRecommendations/    # Transfer Recommendations
│   └── {recId}/
│       ├── districtId: string
│       ├── itemId: string
│       ├── itemName: string
│       ├── fromCentreId: string
│       ├── fromCentreName: string
│       ├── toCentreId: string
│       ├── toCentreName: string
│       ├── suggestedQty: number
│       ├── rationale: string
│       ├── status: 'pending' | 'approved' | 'rejected'
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
├── reorderRequests/                 # Supply Reorder Form Logs
│   └── {reqId}/
│       ├── centreId: string
│       ├── centreName: string
│       ├── districtId: string
│       ├── itemId: string
│       ├── itemName: string
│       ├── category: string
│       ├── unit: string
│       ├── quantityRequested: number
│       ├── status: 'pending' | 'completed' | 'cancelled'
│       ├── createdAt: timestamp
│       └── completedAt: timestamp | null
│
├── dispensing/                      # Dispensation Transaction Root
│   └── {centreId}/
│       └── logs/                    # Subcollection
│           └── {logId}/
│               ├── medicine: string
│               ├── itemId: string
│               ├── quantity: number
│               ├── dispensedBy: string
│               ├── patientName: string
│               ├── purpose: 'Patient' | 'Surgery'
│               └── timestamp: timestamp
│
└── centres/                         # Health Centres (Clinics)
    └── {centreId}/
        ├── name: string
        ├── type: 'PHC' | 'CHC'
        ├── districtId: string
        ├── lat: number
        ├── lng: number
        ├── address: string
        ├── phone: string
        │
        ├── stock/                   # Subcollection: Medicine Stock
        │   └── {medicineId}/
        │       ├── name: string
        │       ├── category: string
        │       ├── quantity: number
        │       ├── unit: string
        │       ├── reorderLevel: number
        │       ├── lastUpdated: timestamp
        │       └── updatedBy: string
        │
        ├── footfall/                # Subcollection: Daily Counts
        │   └── {footfallId}/
        │       ├── date: string     # Format: YYYY-MM-DD
        │       ├── opd: number
        │       ├── pediatrics: number
        │       ├── gynecology: number
        │       ├── emergency: number
        │       └── centreId: string
        │
        ├── doctors/                 # Subcollection: Doctor Presence
        │   └── {doctorId}/
        │       ├── name: string
        │       ├── specialty: string
        │       ├── email: string
        │       ├── phone: string
        │       ├── isPresent: boolean
        │       ├── checkInTime: timestamp | null
        │       └── checkOutTime: timestamp | null
        │
        ├── tests/                   # Subcollection: Diagnostic Kits
        │   └── {kitId}/
        │       ├── name: string
        │       ├── available: number
        │       ├── reorderLevel: number
        │       └── updatedAt: timestamp
        │
        └── metadata/                # Subcollection: Wards Stats
            └── beds/                # Single Doc
                ├── generalOccupied: number
                ├── generalTotal: number
                ├── icuOccupied: number
                ├── icuTotal: number
                ├── maternityOccupied: number
                ├── maternityTotal: number
                └── updatedAt: timestamp
```

---

## 11. Mobile Responsiveness & UI Design System

AI Arogya uses vanilla CSS with responsive structures that adapt smoothly across mobile viewports (minimum width 320px).

### Layout Adjustments
1. **Collapsible Sidebar**: On screens `<= 768px`, the sidebar shifts out of view (`left: -100%`). A fixed floating hamburger button (`top: 14px, left: 14px`) displays to toggle the menu open.
2. **Page Content Margins**:
   - Desktop: Content is padded by `calc(var(--sidebar-width) + 28px)` on the left.
   - Mobile (`<= 768px`): Sidebar shifts, reducing left padding to a standard `12px` or `16px`.
3. **Reflowing Grid Layouts**: CSS grid utilities (`.grid-2`, `.grid-3`, `.grid-4`) use media queries that collapse multi-column layouts into a single column on screens `<= 640px` to maintain text legibility.
4. **Touch Target Dimensions**: Buttons (`.btn`) and form inputs (`.input`, `.select`) use height bounds (`>= 38px` up to `44px`) with internal vertical centering, making them easy to tap on mobile screens.
5. **Geospatial SVG Scaling**: The district node map uses responsive percentage styling (`width="100%"` with a fixed `viewBox="0 0 500 300"`). This scales the coordinate system down smoothly on mobile screens, and the container is set to `overflow-x: auto` to prevent layout breaking.

---

## 12. Environment Configurations & Secrets

Rename `.env.example` (or create `.env`) in the project root to set the following parameters:

```env
VITE_FIREBASE_API_KEY=AIzaSyA1...
VITE_FIREBASE_AUTH_DOMAIN=arogya-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=arogya-ai
VITE_FIREBASE_STORAGE_BUCKET=arogya-ai.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=8972...
VITE_FIREBASE_APP_ID=1:8972:web:a2c...
VITE_GEMINI_API_KEY=AIzaSyD...

# SuperAdmin Initial Seed Settings
VITE_SUPERADMIN_EMAIL=admin@arogya.gov.in
VITE_SUPERADMIN_PASSWORD=DistrictSecurePass2026
```

> [!WARNING]
> Do not commit `.env` containing production keys to version control. Confirm that `.env` is listed in your project `.gitignore`.

---

## 12. Local Setup & Deployment Guide

### Prerequisites
- Install **Node.js** (v18 or higher recommended).
- Set up a **Firebase Project** with Authentication (Email/Password enabled) and Cloud Firestore.

### Installation
1. Clone the repository and navigate to the project directory:
   ```bash
   cd "arogya ai"
   ```
2. Install the package dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root directory and add your keys (see configuration above).

### Initializing the Database (Seeding)
1. Run the local development server:
   ```bash
   npm run dev
   ```
2. Navigate to `http://localhost:5173/login`.
3. Create the SuperAdmin user in your Firebase console under **Authentication** using the email and password specified in your `.env` variables (`VITE_SUPERADMIN_EMAIL` and `VITE_SUPERADMIN_PASSWORD`). Copy the generated user UID.
4. In the Firestore database console, create a document in the `users` collection with the user's UID as the document ID:
   ```json
   {
     "email": "admin@arogya.gov.in",
     "name": "Super Admin",
     "role": "super_admin",
     "districtId": "all",
     "centreId": null,
     "preferredLanguage": "en",
     "createdAt": "[serverTimestamp]"
   }
   ```
5. Log in to the application at `http://localhost:5173/login` using the SuperAdmin credentials.
6. Open the Super Admin panel to register your clinics, medical staff, and medicine templates.

---

*AI Arogya — Built for India's rural healthcare frontlines.*
