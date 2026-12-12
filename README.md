# Ticket-Booking-System
A full-stack Event Ticket Booking System built using React, TypeScript, FastAPI, PostgreSQL, and Docker. Supports user authentication, event management, ticket booking, cancellation, and seat availability tracking with role-based access control.
Commands to Execute 
cd C:\Users
git clone YOUR_GITHUB_REPOSITORY_URL
cd event-ticket-booking
POSTGRES_DB=event_booking
POSTGRES_USER=event_user
POSTGRES_PASSWORD=YourNewLocalPassword123
docker compose up -d
docker compose ps
cd C:\Users\event-ticket-booking\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m alembic upgrade head
uvicorn app.main:app --reload
cd C:\Users\event-ticket-booking\frontend
npm install
npm run dev
