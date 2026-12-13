# Event Ticket Booking System

Full-stack app: FastAPI + SQLite + JWT backend, React + Tailwind (Vite) frontend.

## Run backend
```
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
ADMIN_EMAILS=admin@example.com uvicorn app.main:app --reload
```
## Run frontend
```
cd frontend
npm install
npm run dev   # http://localhost:5173
```
Set `VITE_API_URL` if the backend is not on http://localhost:8000.
Admin: register with an email listed in `ADMIN_EMAILS`.

## Tests
```
cd backend && pytest --cov=app
```

## My AI Usage
TODO: tools used (Claude), how I used them, my reflection.

## Test report
TODO: paste pytest output.
