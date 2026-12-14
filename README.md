# Trivia Tournament

A real-time multiplayer quiz game built with Django, Django Channels, Redis, React and TypeScript.

## Setup (Windows)

You need Python 3.12+, Node.js 22.12+, Git and Docker Desktop.

### Redis
```powershell
docker run -d --name trivia-redis -p 127.0.0.1:6379:6379 redis
```
After the first time, use `docker start trivia-redis`.

### Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
$env:AUTOBAHN_USE_NVX="0"   # needed on Python 3.15 without C++ build tools
pip install -r requirements.txt
copy .env.example .env      # then set DJANGO_SECRET_KEY in .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend (second terminal)
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The admin panel is at http://127.0.0.1:8000/admin/.

## Features
1. Registration with validation
2. Login and logout
3. Admin roles and admin panel
4. Profile bio
5. Friend requests
6. Game invites
7. Create, edit and delete quizzes
8. Public and private quizzes
9. Quiz search
10. Host or join a lobby with a code
11. Teacher mode
12. Timed live questions
13. Shuffled answers
14. Live scoring and results
15. Game history

## Security
- Django password hashing and validation
- CSRF protection and server-side permission checks
- ORM queries (SQL injection) and React escaping (XSS)
- Server-side timing and scoring
- Login attempt limit
- Secrets kept in `.env`