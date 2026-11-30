# KAVACH — AI-Powered Digital Identity Protection & Personal Safety Platform

> **"Your Identity. Your Safety. Your Control."**

KAVACH is a full-stack cybersecurity and personal safety SaaS platform combining **AI-powered Digital Identity & Image Protection** with **Consent-First Voice SOS & Live Emergency Readiness**.

---

## Core Capabilities

### 1. Digital Identity & Image Protection
- **Perceptual Fingerprinting**: Computes a 64-bit difference hash (`dHash`) and a normalized 64-dimensional visual feature vector using `sharp` on every uploaded JPG, JPEG, PNG, or WEBP image.
- **Similarity Scanner**: Compares uploaded assets against your indexed vault and user-submitted direct image URLs, labeling matches as **High Similarity**, **Medium Similarity**, or **Low Similarity** — while explicitly clarifying that similarity scores do not prove unauthorized usage.
- **Gemini AI Analysis**: Server-side `@google/genai` multimodal image fingerprinting insights and similarity explanations (with graceful local fallback if `GEMINI_API_KEY` is unset).
- **Consent Management**: Full CRUD permission ledger (`Pending`, `Approved`, `Rejected`, `Revoked`, `Expired`) with audit history and a separate takedown-request workflow.
- **Extensible Platform Monitoring**: Supports `Public websites` and `Other supported sources` URL checks, and transparently marks unconfigured social APIs (`Instagram`, `Facebook`, `X`) as **Integration Coming Soon** rather than fabricating scan results.

### 2. Personal Safety & Voice SOS (Upgraded)
- **Voice-Activated SOS & 5-Second Cancellation Window**: Browser Speech Recognition API (`SpeechRecognition` / `webkitSpeechRecognition`) with custom wake phrases (`KAVACH HELP`, `I NEED HELP`, `EMERGENCY`, etc.), animated listening indicator, and configurable 5-second accidental trigger cancellation window before alerts dispatch.
- **Automatic Emergency SMS System**: Supports Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`) and India-compatible Fast2SMS (`FAST2SMS_API_KEY`), with explicit SMS authorization, duplicate alert prevention, Safe Test SMS mode, and honest delivery reporting.
- **Emergency Calling Workflow**: One-tap `CALL NOW` (`tel:`) button for primary or selected emergency contacts, plus an intentional India **112** national emergency response button with confirmation guard.
- **Nearby Police Stations Finder**: Uses Google Maps Places API (`GOOGLE_MAPS_API_KEY`) or authorized OpenStreetMap Overpass + Nominatim lookup (supporting manual city/locality search if GPS is denied), with distance/contact filters, map interface, navigation links, and preferred police station persistence.
- **Advanced Live Location Sharing**: Selectable trusted contacts, configurable duration (`15`/`30`/`60`/`120` min), SOS-triggered sharing, auto-expiry, and Socket.io live coordinate sync.
- **KAVACH SAFETY AI**: Gemini-powered personal safety & emergency preparedness assistant with quick prompts and a non-blocking **EMERGENCY SOS** button.
- **Offline Emergency Mode & Mobile-First Bottom Nav**: Caches trusted contacts, last known GPS + timestamp, and preferred police station for limited offline access (`tel:` dialer & offline queue), paired with a 1-tap mobile bottom navigation bar.

### 3. KAVACH AI Assistant & Demo Mode
- **KAVACH AI**: Floating chat assistant powered by Gemini API on the backend, grounded in your live account statistics.
- **Clearly Labeled Demo Mode**: Toggleable Demo Mode seeds clearly-tagged `DEMO` sample matches, consent requests, monitoring records, and simulated SOS previews without mixing them with verified detections.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, Framer Motion, Lucide React, React Router v7, Axios, Recharts, Socket.io Client
- **Backend**: Node.js, Express.js, MongoDB + Mongoose, JWT + bcryptjs, Socket.io, Multer, Sharp, Helmet, Express Rate Limit
- **AI & Services**: Google Gemini API (`@google/genai`), Cloudinary (optional with local `/uploads` fallback), Nodemailer (optional SMTP), Web Push (`web-push`)

---

## Project Structure

```text
kavach/
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Auth, Dashboard, Images, Consent, Monitoring, Contacts, Emergency, Location, Notifications, Activity, AI
│   ├── middleware/      # JWT auth, Multer upload validation, error handling
│   ├── models/          # Mongoose schemas (User, ProtectedImage, ImageMatch, Consent, MonitoringSource, EmergencyContact, EmergencyEvent, LocationShare, Notification, ActivityLog)
│   ├── routes/          # Express REST API routes
│   ├── services/        # Perceptual hashing, Gemini AI, Cloudinary/local storage, Nodemailer/WebPush, Demo Mode seeder
│   ├── sockets/         # Socket.io authentication & real-time events
│   ├── utils/           # Response & activity logger helpers
│   ├── .env.example     # Environment variable template
│   └── server.js        # Express + Socket.io entrypoint
├── frontend/
│   ├── src/
│   │   ├── components/  # KavachLogo, ParticleBackground, HeroShieldVisual, KavachAssistant, ProtectedRoute
│   │   ├── context/     # AuthContext, SocketContext
│   │   ├── layouts/     # Responsive DashboardLayout
│   │   ├── pages/       # All 14 application pages
│   │   ├── services/    # Axios client & media URL resolver
│   │   └── utils/       # HTML5 Audio API alert synthesizer
│   └── .env.example
└── README.md
```

---

## Local Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested with v24.12.0)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/kavach`) or a MongoDB Atlas URI

### 1. Configure Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env`:
- Set `MONGODB_URI` (default `mongodb://127.0.0.1:27017/kavach`)
- Set a strong `JWT_SECRET`
- Optionally configure `GEMINI_API_KEY`, `CLOUDINARY_*`, `SMTP_*`, and `VAPID_*` keys (the app runs fully even without optional external keys, and clearly displays service status).

Start the backend:
```bash
npm run dev
```
Backend API runs at `http://localhost:5050`.

### 2. Configure Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` and proxies `/api`, `/uploads`, and `/socket.io` directly to `http://localhost:5050`.

---

## API Overview

| Group | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `POST /api/auth/forgot-password`, `DELETE /api/auth/account` |
| Dashboard | `GET /api/dashboard/overview` |
| Images & Matches | `POST /api/images/upload`, `GET /api/images`, `DELETE /api/images/:id`, `POST /api/images/:id/scan`, `GET /api/matches`, `GET /api/matches/:id` |
| Consent | `POST /api/consent`, `GET /api/consent`, `PATCH /api/consent/:id/approve`, `PATCH /api/consent/:id/reject`, `PATCH /api/consent/:id/revoke`, `POST /api/consent/:id/takedown` |
| Monitoring | `GET /api/monitoring`, `POST /api/monitoring`, `PATCH /api/monitoring/:id/toggle`, `POST /api/monitoring/:id/check`, `DELETE /api/monitoring/:id` |
| Contacts | `POST /api/contacts`, `GET /api/contacts`, `PUT /api/contacts/:id`, `DELETE /api/contacts/:id` |
| Emergency SOS | `POST /api/emergency/activate`, `POST /api/emergency/cancel`, `POST /api/emergency/send-update`, `POST /api/emergency/test-sms`, `POST /api/emergency/call-log`, `GET /api/emergency/history` |
| Police Stations | `GET /api/police/nearby`, `POST /api/police/preferred` |
| Location | `POST /api/location/share`, `GET /api/location/status` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/clear` |
| Activity & AI | `GET /api/activity`, `POST /api/ai/chat`, `POST /api/ai/safety-chat` |
