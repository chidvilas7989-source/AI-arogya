# AI Arogya — User Manual

Welcome to the **AI Arogya** platform. This user manual guides you through using the application portals, operating the voice-assisted logging capabilities, managing inventory, tracking hospital assets, and resolving supply deficits.

---

## Table of Contents
1. [General Navigation & Sign In](#1-general-navigation--sign-in)
2. [Clinic Staff Portal Guide](#2-clinic-staff-portal-guide)
   - [Daily Dashboard](#daily-dashboard)
   - [Stock & Inventory Ledger](#stock--inventory-ledger)
   - [Dispensing Medicines & Supplies](#dispensing-medicines--supply-disbursals)
   - [Tracking Patient Footfall](#tracking-patient-footfall)
   - [Bed Occupancy Tracking](#bed-occupancy-tracking)
   - [Doctor Attendance Punch-In/Out](#doctor-attendance-punch-inout)
   - [Rapid Diagnostic Kit Inventory](#rapid-diagnostic-kit-inventory)
3. [Voice Command Quick-Reference Guide](#3-voice-command-quick-reference-guide)
4. [District Admin Portal Guide](#4-district-admin-portal-guide)
   - [District Dashboard & Geographical Map](#district-dashboard--geographical-map)
   - [Alerts & Incidents Monitoring](#alerts--incidents-monitoring)
   - [Gemini AI Demand Forecasting](#gemini-ai-demand-forecasting)
   - [AI-Driven Supply Redistribution](#ai-driven-supply-redistribution)
   - [Setting Warning Thresholds](#setting-warning-thresholds)
5. [Super Admin Portal Guide](#5-super-admin-portal-guide)
6. [Troubleshooting & Browser Settings](#6-troubleshooting--browser-settings)

---

## 1. General Navigation & Sign In

### Accessing the Portal
1. Open your browser and navigate to the application address: `http://localhost:3000` (or your deployed domain).
2. Click **"Access Your Portal"** or **"Sign In"** on the top right.
3. On the Login page:
   - Enter your email address and password (provided by your Super Administrator).
   - Click **"Sign In"**.
4. The system will automatically direct you to your role-specific dashboard. You do not need to choose your role.

### Changing System Language
In the top navigation header, click the language dropdown (globe icon) to switch the display language:
- **English**
- **हिंदी** (Hindi)
- **తెలుగు** (Telugu)

All page titles, navbars, and buttons will adapt to your selected language.

---

## 2. Clinic Staff Portal Guide

As clinic staff, you manage all day-to-day operations for your specific Primary Health Centre (PHC) or Community Health Centre (CHC).

### Daily Dashboard
- **Low Stock Items**: Displays the count of medicines below critical levels. Click to open the stock ledger.
- **Today's Footfall**: Total patient registrations recorded.
- **Bed Occupancy**: The percentage of general, ICU, and maternity beds currently occupied.
- **Doctors Present**: Count of checked-in medical officers.
- **Recent Footfall Trend**: A 7-day bar chart showing clinic patient traffic.

### Stock & Inventory Ledger
*Route:* `/stock`
- **Reviewing Stock**: Check current stock levels. Colors indicate status:
  - 🔴 **Red**: Out of stock (0 units).
  - 🟡 **Yellow**: Below warning/reorder threshold.
  - 🟢 **Green**: Adequate stock level.
- **Filtering by Category**: Click tabs (e.g. *Tablets*, *Vials*, *Syrup*, *Kits*, *Equipment*) to filter the list.
- **Updating Stock Counts**:
  1. Click **"Edit"** next to any medicine row.
  2. Input the physical count count.
  3. Click the checkmark symbol (Save) to update.
- **Replenishment Reorders**:
  - For items in yellow or red, click **"Request Supply"**.
  - Specify the quantity needed and submit. Your request is logged directly in the district dashboard.

### Dispensing Medicines & Supply Disbursals
*Route:* `/dispense`
Use this screen whenever a doctor prescribes a medicine to a patient or inventory is used in the surgery room.
1. Select **Patient Prescription** or **Surgery / Kit Supply**.
2. Enter the **Patient Name** (or surgery reference room code).
3. Choose the medicine from the dropdown search list.
4. Input the quantity to dispense.
5. Click **"Save"**. The database will verify availability and decrement the inventory count.

### Tracking Patient Footfall
*Route:* `/footfall`
Register patient volumes at the close of every shift.
1. Enter the date (defaults to today).
2. Enter outpatient counts for:
   - **OPD Patients**
   - **Pediatrics**
   - **Gynecology**
   - **Emergency**
3. Click **"Save Footfall"** to log. Review the history list on the right side to compare.

### Bed Occupancy Tracking
*Route:* `/beds`
Keep bed occupancy metrics updated to ensure emergency referrals are routed to appropriate locations.
1. In the **Update Occupancy** form:
   - Enter **Occupied** and **Total** counts for the **General Ward**, **ICU**, and **Maternity Ward**.
2. Click **"Save to Firestore"**.
3. Indicator bars will show capacity alerts (e.g., Red warning when occupancy exceeds 85%).

### Doctor Attendance Punch-In/Out
*Route:* `/doctors`
1. The screen lists all doctors registered at your clinic.
2. When a doctor reports for a shift, click **"Punch In"**. This logs their check-in timestamp.
3. At the end of the shift, click **"Punch Out"** to close their active session.

### Rapid Diagnostic Kit Inventory
*Route:* `/tests`
1. Monitor available rapid tests (Malaria kits, Dengue kits, Pregnancy strips, COVID-19 cartridges).
2. Click **"Update Count"**, enter the physical inventory level, and click Save.

---

## 3. Voice Command Quick-Reference Guide

Clinic Staff can use voice recognition to log daily data quickly. 

### How to use Voice Entry:
1. Click the microphone button (labeled **"Voice Entry"** or mic icon) on the top right of the page.
2. If this is your first time clicking, a popup will display sample command formats.
3. Click **"Start Listening"** (or click the microphone a second time). The button turns red, and wave animation bars will begin moving.
4. **Speak your command clearly** in Telugu, Hindi, or English (see formats below).
5. Click **"Stop"** when you are done speaking.
6. An **Interactive Confirmation Dialog** will display:
   - **Recorded text**: Review the transcription. If there was a mispronunciation, click **"Update Text"**, type the correction, and click Save.
   - **System Action Plan**: Review what the system parsed (e.g. *Mark Dr. Prasad as Present* or *Update Paracetamol to 500*).
   - If correct, click **"Yes, Confirm Action"** to write the change to the database.

---

### Voice Command Templates

| Screen | English Phrase | Telugu Phrase | Hindi Phrase |
|---|---|---|---|
| **Stock Inventory** | *"Set Paracetamol to 500"*<br/>*"Amoxicillin 250"* | *"పారాసెటమాల్ ఐదు వందలు"*<br/>*"అమోక్సిసిలిన్ 250"* | *"पैरासिटामोल पांच सौ"*<br/>*"एमोक्सिसिलिन 250"* |
| **Dispensing Ledger** | *"Dispense 20 Paracetamol to John Doe"*<br/>*"Surgery supply 5 Gloves for Room A"* | *"జాన్ డో కి ఇరవై పారాసెటమాల్ ఇవ్వండి"*<br/>*"రూమ్ ఏ కోసం ఐదు సర్జికల్ గ్లోవ్స్"* | *"जॉन डो को बीस पैरासिटामोल दें"*<br/>*"कमरा ए के लिए पांच सर्जिकल ग्लव्स"* |
| **Footfall Counts** | *"OPD 120, pediatrics 40, emergency 10"* | *"ఓపిడి 120, పీడియాట్రిక్స్ 40, ఎమర్జెన్సీ 10"* | *"ओपीडी 120, पीडियाट्रिक्स 40, इमरजेंसी 10"* |
| **Doctor Roster** | *"Dr. Ravi present"*<br/>*"Mark Doctor Prasad absent"* | *"డాక్టర్ రవి ప్రెసెంట్"*<br/>*"డాక్టర్ ప్రసాద్ లీవ్"* | *"डॉक्टर रवि उपस्थित"*<br/>*"डॉक्टर प्रसाद छुट्टी पर हैं"* |

---

## 4. District Admin Portal Guide

As a District Admin, you oversee logistics across the district network.

### District Dashboard & Geographical Map
- **Geographic Node Map**: The SVG map displays clinics as dots colored by urgency:
  - 🟢 **Green**: Adequate stock levels and no active incidents.
  - 🟡 **Yellow**: Medium alert (at least one medicine below threshold).
  - 🔴 **Red**: Critical alert (stockouts or severe bed capacity shortages).
- **Clickable Pins**: Click on any clinic pin on the map to view active issues and click **"Inspect Logistics"** to open its detailed ledger.

### Alerts & Incidents Monitoring
*Route:* `/admin/alerts`
- Lists all active alerts in the district.
- Click **"Acknowledge"** or **"Resolve"** to coordinate action. Once a shortage is replenished by a transfer or purchase, the system automatically resolves the corresponding alert.

### Gemini AI Demand Forecasting
*Route:* `/admin/forecasts`
1. Open the page to load historical consumption trends.
2. Click **"Run Gemini 7-Day Forecast"**.
3. Gemini AI will analyze daily dispensing records and display:
   - Predicted stockout dates for each medicine.
   - Recommended procurement units.
   - Alert notifications for high-risk items.

### AI-Driven Supply Redistribution
*Route:* `/admin/redistribution`
Instead of purchasing new inventory, this page uses AI to identify surplus supplies in one clinic and suggest transfers to clinics in need.
1. Click **"Generate Rebalance Suggestions"**.
2. Review the recommendations (e.g. *Transfer 200 tablets of Paracetamol from Madanapalle Town CHC to Vayalpadu PHC*).
3. Review the **Rationale** detailing the buffer levels.
4. Click **"Approve Transfer"**. The database will execute the stock adjustment instantly.

### Setting Warning Thresholds
*Route:* `/admin/thresholds`
1. Select a clinic and a medicine template.
2. Adjust the reorder level count.
3. Click Save. This updates when warning flags are triggered for that clinic.

---

## 5. Super Admin Portal Guide

*Route:* `/superadmin`

Use this portal to configure the base system parameters:
1. **Centres Tab**: Click **"Add Facility"** to register new clinics. Enter coordinates carefully to place the clinic pin correctly on the district map.
2. **Users Tab**: Click **"Register New User"**. Fill in details, select their role, and assign their centre (for clinic staff). The system creates their login credentials.
3. **Medicine Templates Tab**: Add medicine entries (Name, Category, Unit, and default Reorder levels) to make them available across the district network.

---

## 6. Troubleshooting & Browser Settings

### Speech Recognition Does Not Start
- **Browser Compatibility**: Voice entry is supported on **Google Chrome** and **Microsoft Edge** (Chromium). Safari, Firefox, and older browsers do not support the Web Speech API.
- **Microphone Permissions**:
  1. When clicking the mic button, look for the browser popup asking for microphone access.
  2. Click **Allow**.
  3. If blocked, click the lock icon next to the URL in your browser address bar and change Microphone permissions to **Allow**.

### Stale Callback or Freezing on Voice Input
- If the browser freezes when listening, click the microphone button again to stop the session, wait 3 seconds, and start again.
- Make sure you speak in a quiet environment to ensure clear transcription.

### Firestore Connection Issues
- Look for the green indicator: **"Live · Firestore Connected"** in the top navigation header.
- If it changes to red/grey, check your local internet connection. Firestore will queue changes locally and sync automatically once you are back online.
