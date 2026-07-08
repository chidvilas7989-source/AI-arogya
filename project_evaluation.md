# Project Title: AI Arogya
**Smart Health Supply Management for Rural India**

## 1. Overview & Problem Statement
Rural healthcare facilities, such as Primary Health Centres (PHCs) and Community Health Centres (CHCs) in India, face severe operational bottlenecks that compromise patient care:
* **Critical Inventory Stockouts:** Inability to accurately anticipate when essential medicines (like anti-venom, insulin, or antibiotics) will run out.
* **Supply Chain Imbalances:** Severe shortages at one clinic while a neighboring clinic has a surplus of the exact same medicine that may expire unused.
* **Data Entry Overhead:** Heavy manual typing requirements that exhaust clinical staff who are already overwhelmed with high patient loads.
* **Lack of Visibility:** District authorities lack real-time visibility into bed occupancy, diagnostic kit availability, and doctor attendance.

## 2. Our Solution
**AI Arogya** is an enterprise-ready, full-stack health supply chain and operational optimization platform. By leveraging Google Gemini AI, real-time cloud synchronization, and Web Speech APIs, we transform how rural clinics operate—connecting remote villages directly to district headquarters to ensure proactive care and zero stockouts.

## 3. Key Innovations & Features

### 🎤 A. Multilingual Voice-Activated Logging
To eliminate manual data entry errors and save time, AI Arogya incorporates a voice-first interface using the Web Speech API. 
* Clinic staff can simply press a microphone icon and speak commands in regional languages (**Telugu, Hindi, and English**)—for example: *"Set Paracetamol to 450"* or *"Dispense 20 Amoxicillin to Rajesh Kumar"*. 
* The system utilizes local Regex parsers to instantly extract the medicine names, quantities, and intent without needing to consume heavy LLM tokens for basic tasks, updating the database in real-time.

### 📈 B. AI-Powered Predictive Forecasting
We integrated the **Google Gemini API** (`gemini-1.5-flash`) to move healthcare from reactive to proactive.
* Gemini analyzes historical consumption trends, footfall data, and current stock levels to predict medicine shortages up to **7 days in advance**. 
* This allows district administrators to pre-arrange emergency medicine replenishments before a critical zero-inventory situation occurs.

### 🔄 C. Smart Redistribution & Rebalancing
To combat supply chain imbalances and reduce medical waste, AI Arogya features an automated rebalancing engine.
* The system continuously monitors stock levels across all clinics. When it detects a deficit in one clinic and a surplus in another, the Gemini AI engine calculates optimal transfer routes.
* It generates actionable recommendations (e.g., *"Transfer 100 units from Centre B to Centre A"*), which District Admins can execute and approve with a **single click**. The platform then securely processes atomic batch transactions to update the ledgers.

### 🛡️ D. Role-Based Access & Live Dashboards
The platform provides secure, customized portals tailored to different administrative levels:
* **Clinic Staff Portal:** A mobile-responsive interface for daily operations (logging beds, tracking footfall, updating stock, and checking in doctors).
* **District Admin Portal:** A bird’s-eye view featuring an interactive geospatial map of all clinics, centralized alerts for critical bed capacity or missing staff, and AI forecasting tools.
* **Super Admin Portal:** Used for system-wide configuration, registering new centres, and managing global medicine templates.

## 4. Technology Stack
The platform is engineered using modern, lightweight technologies optimized for low-bandwidth rural environments:
* **Frontend:** React 18, Vite, TypeScript, and Vanilla CSS (mobile-responsive).
* **Backend & Database:** Firebase Authentication (Role-based) and Cloud Firestore (Real-time NoSQL database with offline capabilities).
* **AI & Machine Learning:** Google Gemini API (`gemini-1.5-flash`).
* **Voice Processing:** Native Web Speech API (`hi-IN`, `te-IN`, `en-IN`).

## 5. Operational Impact
AI Arogya significantly upgrades standard manual rural health operations into a data-driven ecosystem:
1. **Zero Waste & Cost Savings:** Re-routing surplus medicine saves procurement budgets and stops life-saving drugs from expiring on shelves.
2. **Speed & Efficiency:** Voice-assisted logging allows staff to report daily numbers in less than 15 seconds, returning their focus to patient diagnostics.
3. **Total Transparency:** Eliminates weekly paper logs and reporting delays, giving district health officers real-time monitoring of 30+ clinics simultaneously.
