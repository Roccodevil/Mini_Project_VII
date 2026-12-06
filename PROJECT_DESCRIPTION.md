# HealthAI - Project Description Report

## Project Overview

**HealthAI** is a full-stack health companion platform that combines routine tracking, specialist consultations, emergency care coordination, and AI-powered wellness guidance. It enables users (called "Achievers") to manage their health goals, book consultations with medical experts, handle emergencies, and receive AI-generated personalized insights.

---

## Technology Stack

### Frontend
- **Framework**: React 19 + Vite 8
- **Styling**: Tailwind CSS 3.4 + PostCSS
- **State Management**: Zustand 5
- **Routing**: React Router DOM 7
- **UI/Animation**: Framer Motion 14, Lucide React icons
- **Charts**: Recharts 3
- **Real-time**: Socket.IO Client 4
- **Forms/Utils**: Axios, date-fns, clsx, tailwind-merge
- **Notifications**: React Hot Toast
- **Maps**: Leaflet + React Leaflet
- **Linting**: Oxlint
- **Package Manager**: npm

### Backend
- **Framework**: FastAPI 0.115 (Python 3.13)
- **ASGI Server**: Uvicorn
- **Database ORM**: SQLAlchemy 2.0 (async)
- **Migrations**: Alembic 1.13
- **Databases**: SQLite (dev), PostgreSQL (production via psycopg2/asyncpg)
- **Authentication**: JWT (python-jose), bcrypt, passlib, Google OAuth
- **Validation**: Pydantic 2, email-validator
- **Real-time**: python-socketio 5 (ASGI integration)
- **Task Queue**: Celery 5 + Redis 5
- **AI/ML**: Groq, LangChain, LangGraph, Pinecone, tiktoken
- **Payments**: Razorpay
- **Video/Voice**: LiveKit
- **Scheduling**: APScheduler
- **Utilities**: python-dotenv, httpx, requests, google-auth, python-dateutil, aiosqlite

### Infrastructure
- **Containerization**: Docker (backend/Dockerfile, frontend/Dockerfile)
- **Orchestration**: docker-compose.yml
- **Reverse Proxy**: Nginx (frontend/nginx.conf)
- **Database Migrations**: Alembic

---

## Project Structure

```
/home/dev/Documents/mini7/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 # FastAPI app + Socket.IO ASGI mount
│   │   ├── config.py               # Settings management (Pydantic Settings)
│   │   ├── database.py             # SQLAlchemy async engine/session
│   │   ├── scheduler.py            # APScheduler background jobs
│   │   ├── auth/
│   │   │   ├── jwt_handler.py      # JWT create/verify, password hashing
│   │   │   ├── google_oauth.py     # Google ID token verification
│   │   │   └── otp.py              # OTP generation/storage/verification
│   │   ├── models/
│   │   │   ├── user.py             # User model (roles: achiever, expert, admin)
│   │   │   ├── expert.py           # Expert profile + travel mode
│   │   │   ├── routine.py          # Routine + RoutineItem
│   │   │   ├── memory.py           # DailyMemory + PermanentMemory
│   │   │   ├── consultation.py     # Consultation + ConsultationMessage
│   │   │   ├── emergency.py        # EmergencyRequest + EmergencyMessage + DoctorTravelStatus
│   │   │   └── availability.py     # ExpertAvailability + ExpertSlot
│   │   ├── routers/
│   │   │   ├── auth.py             # Register, login, Google OAuth, OTP, profile
│   │   │   ├── onboarding.py       # User onboarding flow
│   │   │   ├── experts.py          # Expert listing, profiles, travel mode
│   │   │   ├── consultations.py    # Booking, payment, chat, status
│   │   │   ├── availability.py     # Expert slots/availability
│   │   │   ├── emergency.py        # Emergency requests, chat, location sharing
│   │   │   ├── notifications.py    # Notification endpoints
│   │   │   ├── memory.py           # Daily/permanent memory CRUD
│   │   │   ├── tracking.py         # Goal/routine progress tracking
│   │   │   └── admin.py            # Admin endpoints
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── socket_service.py   # Socket.IO server + event handlers
│   │   │   ├── notification_service.py
│   │   │   ├── razorpay_service.py
│   │   │   ├── location_service.py
│   │   │   └── ai_service.py       # LangGraph/Pinecone integration
│   │   └── utils/
│   │       └── seed_experts.py     # Demo data seeding
│   ├── alembic/                    # Database migrations
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env / .env.example
├── frontend/
│   ├── src/
│   │   ├── main.jsx                # Entry point
│   │   ├── App.jsx                 # Routes + role-based guards
│   │   ├── api/axios.js            # Axios instance with auth interceptor
│   │   ├── components/
│   │   │   ├── common/             # Navbar, Button, Input, Modal, Loader, EmergencyRoom
│   │   │   └── consultation/       # PaymentModal
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Onboarding.jsx
│   │   │   ├── Dashboard.jsx       # Main user dashboard (tabs: Today, Routine, Progress, Memory)
│   │   │   ├── ExpertsPage.jsx     # Browse/search/filter experts + booking
│   │   │   ├── ConsultationPage.jsx
│   │   │   ├── CalendarPage.jsx
│   │   │   ├── EmergencyPage.jsx   # Emergency request + map + chat
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── ExpertDashboard.jsx # Expert view: consultations, travel mode, earnings
│   │   │   └── ChatConsultation.jsx
│   │   ├── store/
│   │   │   ├── authStore.js        # User auth state (Zustand)
│   │   │   ├── memoryStore.js      # Daily/permanent memory state
│   │   │   └── routineStore.js     # Routine state
│   │   ├── hooks/
│   │   │   └── useSocket.js        # Socket.IO client hook
│   │   └── utils/
│   │       ├── formatters.js
│   │       ├── constants.js
│   │       └── mockData.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env / .env.example
├── public/                         # Static assets (favicon, manifest, icons)
├── dist/                           # Production build output
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── docker-compose.yml
└── README.md
```

---

## Core Features

### 1. Authentication & User Management
- **Multi-role system**: Achiever (patient), Expert (doctor/specialist), Admin
- **Auth methods**: Email/password, Google OAuth, OTP email verification
- **JWT tokens** with role-based access control
- **Profile management**: name, phone, age, weight, height, health goals
- **Data export** (JSON) for GDPR compliance

### 2. User Onboarding
- Multi-step flow collecting health profile, goals, preferences
- Sets up initial routine, memory, and expert matching

### 3. Dashboard (Achiever View)
**Tabs**:
- **Today**: Daily goals (checklist), medicine reminders, AI health tips, AI diet suggestions
- **Routine**: Timeline view of daily scheduled activities
- **Progress**: Body stats (weight, BMI, body fat), weekly calorie/workout charts, weekly goals, milestones
- **Memory**: Daily AI memory (goals progress, health tips), permanent memory (streak, milestones, Pinecone vector DB status)

**Real-time**: Subscribed experts shown with quick chat access

### 4. Expert Marketplace
- Browse/search/filter experts by specialty, name, condition
- Specialties: General Physician, Cardiologist, Dermatologist, Orthopedist, Neurologist, Psychiatrist, Nutritionist
- Expert profiles: rating, reviews, experience, certifications, languages, travel mode
- **Booking modes**: Video call, Voice call, Chat
- **Payment integration**: Razorpay (demo-friendly with fallback)

### 5. Consultations
- Create consultation with expert (mode + duration)
- Payment verification (Razorpay)
- Real-time chat via Socket.IO
- Status flow: PAID → ACTIVE → COMPLETED
- Expert dashboard: view consultations, update status, earnings tracking

### 6. Emergency Care
- **Create emergency request**: Select expert, share location (lat/lng), describe condition
- **Status flow**: PENDING → ACCEPTED → EN_ROUTE → ARRIVED → COMPLETED/CANCELLED
- **Real-time chat** between patient and expert after acceptance
- **Location sharing**: Patient location + expert travel location (live tracking on map)
- **Expert travel mode**: Enable/disable, set travel radius, share live coordinates
- **Nearby experts**: Geospatial search for traveling experts within radius

### 7. AI-Powered Wellness (LangGraph + Pinecone)
- **Daily memory**: AI-generated health tips, diet suggestions, goal progress tracking
- **Permanent memory**: Long-term streaks, milestones, weekly goals, body stats
- **Vector embeddings**: Stored in Pinecone for contextual AI responses
- **Groq + LangChain/LangGraph**: LLM-powered insights

### 8. Routine & Habit Tracking
- Daily routine with timed activities
- Goal completion tracking with progress percentage
- Medicine reminders with taken/not-taken states
- Weekly progress visualization (charts)

### 9. Notifications
- In-app notifications
- Email OTP delivery
- Real-time presence updates via Socket.IO

### 10. Expert Features
- **Profile management**: specialty, bio, experience, fee, languages, certifications
- **Availability/slots**: Manage consultation time slots
- **Travel mode**: Toggle availability for emergency home visits with live location
- **Consultation management**: Accept/start/complete consultations
- **Earnings dashboard**: Track completed consultations and revenue

---

## API Endpoints Summary

| Router | Prefix | Key Endpoints |
|--------|--------|---------------|
| auth | `/api/v1/auth` | POST /register, /login, /google, /otp/send, /otp/verify, GET /me, PUT /me |
| onboarding | `/api/v1/onboarding` | Onboarding flow endpoints |
| experts | `/api/v1/experts` | GET /, /nearby, /me, PATCH /travel-mode, /profile |
| consultations | `/api/v1/consultations` | GET /, POST /create, POST /payment/verify, GET /expert, PATCH /{id}/status, GET/POST /{id}/messages |
| availability | `/api/v1/availability` | Expert slot management |
| emergency | `/api/v1/emergency` | POST /, GET /, PATCH /{id}/status, GET /{id}/room, GET/POST /{id}/messages, PATCH /{id}/location |
| notifications | `/api/v1/notifications` | Notification CRUD |
| memory | `/api/v1/memory` | Daily/permanent memory CRUD |
| tracking | `/api/v1/tracking` | Goal/routine progress |
| admin | `/api/v1/admin` | Admin-only endpoints |

---

## Database Models

1. **User**: id, email, name, hashed_password, role (achiever/expert/admin), avatar, google_id, phone, age, weight, height, goal, onboarding_complete
2. **Expert**: id, user_id, specialty, bio, experience_years, rating, fee, languages, certifications, online, travel_mode, travel_lat/lng, travel_radius_km, video/voice/chat_enabled, subscription_end
3. **Routine**: id, user_id, name, description
4. **RoutineItem**: id, routine_id, time, activity, details
5. **DailyMemory**: id, user_id, date, goals (JSON), progress (JSON), health_tips, diet_suggestions, routine (JSON)
6. **PermanentMemory**: id, user_id, streak, body_stats (JSON), weekly_goals, weekly_progress, milestones
7. **Consultation**: id, user_id, expert_id, mode (video/voice/chat), duration_minutes, amount, status (paid/active/completed/cancelled), room_name, razorpay_order_id, razorpay_payment_id, started_at, ended_at, notes
8. **ConsultationMessage**: id, consultation_id, sender_id, content, created_at
9. **EmergencyRequest**: id, user_id, expert_id, lat, lng, message, status (pending/accepted/en_route/arrived/completed/cancelled), created_at, resolved_at
10. **EmergencyMessage**: id, request_id, sender_id, content, created_at
11. **DoctorTravelStatus**: id, expert_id, lat, lng, status, updated_at
12. **ExpertAvailability**: id, expert_id, day_of_week, start_time, end_time
13. **ExpertSlot**: id, availability_id, date, start_time, end_time, is_booked

---

## Real-time Architecture (Socket.IO)

**Server** (`backend/app/services/socket_service.py`):
- Mounted as ASGI app alongside FastAPI
- Namespaces/rooms for consultations and emergencies
- Events: join/leave rooms, chat messages, presence, location updates, emergency alerts

**Client** (`frontend/src/hooks/useSocket.js`):
- Auto-connects on auth
- Listens for: new messages, expert status changes, emergency updates, location sharing

---

## Development Workflow

### Local Setup
```bash
# Frontend
npm install
npm run dev          # Vite dev server on :5173

# Backend
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:socket_app --reload --host 0.0.0.0 --port 8000
```

### Production Deployment
```bash
docker-compose up -d --build
```
Services:
- frontend (Nginx + static files) → port 80/443
- backend (FastAPI + Socket.IO) → port 8000
- postgres → port 5432
- redis → port 6379

---

## Key Integrations

| Service | Purpose |
|---------|---------|
| Groq | LLM inference for AI health tips |
| LangChain/LangGraph | Agentic AI workflows for memory/insights |
| Pinecone | Vector database for memory embeddings |
| Razorpay | Payment processing for consultations |
| LiveKit | WebRTC video/voice calls |
| Redis | Celery broker, caching, session store |
| Google OAuth | Social login |
| Email (SMTP) | OTP delivery |

---

## Security Considerations

- JWT-based authentication with short-lived access tokens
- Password hashing with bcrypt
- CORS restricted to frontend origin
- Role-based route guards (frontend + backend)
- Input validation via Pydantic schemas
- SQL injection prevention via SQLAlchemy ORM
- Environment-based secrets management

---

## Current Status

- **Development**: Active (SQLite for local dev)
- **Production Ready**: Docker scaffolding complete, needs env configuration
- **Database**: SQLite (dev), PostgreSQL migrations ready via Alembic
- **Real-time**: Socket.IO integrated for chat, emergencies, presence
- **AI**: LangGraph + Pinecone pipeline implemented
- **Payments**: Razorpay integration with demo fallback

---

## Future Enhancements

1. **Video/Voice calls**: Full LiveKit integration in consultation rooms
2. **Push notifications**: Mobile/desktop push via service workers
3. **Advanced AI**: Symptom checker, personalized meal/exercise plans
4. **Wearable integration**: Apple Health, Google Fit, Fitbit sync
5. **Telemedicine compliance**: HIPAA/GDPR audit, audit logs
6. **Multi-language support**: i18n for UI and AI responses
7. **Admin analytics**: Platform usage, expert performance, revenue dashboards
8. **Mobile app**: React Native version sharing business logic

---

*Generated on: 2026-11-30*
*Project: HealthAI (mini7)*
*Location: /home/dev/Documents/mini7*