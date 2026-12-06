---
sdk: gradio
app_file: app.py
---

# HealthAI

HealthAI is a full-stack health companion platform that combines routine tracking, specialist consultations, emergency care coordination, and AI-powered wellness guidance.

## Stack

- Frontend: React + Vite + Tailwind
- Backend: FastAPI + SQLAlchemy + Pydantic
- Realtime: Socket.IO
- Database: SQLite for local development, PostgreSQL for production
- Integrations: Groq, LangGraph, Pinecone, Razorpay, LiveKit, Redis

## Local development

1. Install frontend dependencies:
   npm install
2. Install backend dependencies:
   cd backend
   python -m venv .venv
   . .venv/bin/activate
   pip install -r requirements.txt
3. Copy environment templates:
   cp .env.example .env
   cp frontend/.env.example frontend/.env
4. Start the backend:
   cd backend
   uvicorn app.main:socket_app --reload --host 0.0.0.0 --port 8001
5. Start the frontend:
   npm run dev

## Production deployment

This repository includes the production scaffolding needed to containerize the app:

- backend/Dockerfile
- frontend/Dockerfile
- docker-compose.yml
- frontend/nginx.conf
- backend/alembic.ini
- backend/alembic/env.py

## Notes

- SQLite is the default development database for quick local bootstrapping.
- For production, update the env files and database connection strings.
- Socket.IO is mounted through the ASGI app for consultation rooms, presence updates, and emergency alerts.
