# AI Arogya

**Smart Health Supply Management for Rural India**

## The Problem
Rural health centres (PHCs/CHCs) often struggle with inventory stockouts, manual data entry errors, and language barriers. This leads to inefficient medicine distribution and critical shortages.

## Our Solution
AI Arogya is a unified platform connecting village clinics to district headquarters. By leveraging Firebase and Google Gemini AI, we transform supply management and ensure proactive care.

## Key Features
- **🎤 Voice Quick-Logging:** Staff can speak medicine counts in regional languages (Telugu, Hindi, English). Our AI parses the audio and updates records instantly—eliminating manual typing.
- **📈 Gemini AI Forecasting:** Analyzes daily consumption trends to predict medicine stockouts up to 7 days in advance.
- **🔄 Smart Rebalancing:** The AI identifies surplus centers and recommends targeted transfers to deficit areas, which district admins can approve with one click.
- **🛡️ Role-Based Access:** Secure, customized portals for different staff levels (Admin, Staff, etc.).

## Tech Stack
- **Frontend:** React, Vite, TypeScript, Recharts
- **Backend/Database:** Firebase (Authentication, Firestore)
- **AI Integration:** Google Generative AI (Gemini)

## How to run locally
1. Clone this repository
2. Run `npm install` to install dependencies
3. Create a `.env` file with your Firebase and Gemini API keys.
4. Run `npm run dev` to start the development server.
