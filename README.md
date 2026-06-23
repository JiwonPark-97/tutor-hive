# TutorHive

TutorHive is a capstone tutoring management application with a Django REST backend and a React frontend.

## Setup

Backend configuration is environment-based. Copy `backend/.env.example` to `backend/.env` for local development and fill in your own values. Do not commit real `.env` files or private keys.

Install and run the backend:

```bash
cd backend
pip install -r ../requirements.txt
python manage.py migrate
python manage.py runserver
```

Install and run the frontend:

```bash
cd frontend
npm install
npm start
```

The frontend expects the backend at `http://localhost:8000` by default.

## Security Notes

Secrets are intentionally not committed. Required runtime values include Django, database, email, and OpenAI settings listed in `backend/.env.example`.
