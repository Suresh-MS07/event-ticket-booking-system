"""FastAPI app: routes only; rules live in services.py."""
import os
from datetime import datetime
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from . import services
from .database import Base, engine, get_db
from .models import Booking, Event, User
from .security import admin_only, create_token, current_user, hash_password, verify_password

Base.metadata.create_all(engine)
app = FastAPI(title="Event Ticket Booking API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(services.DomainError)
def domain_error_handler(_, exc: services.DomainError):
    return JSONResponse(status_code=exc.status, content={"detail": exc.message})


class Credentials(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=6)


class EventIn(BaseModel):
    code: str = Field(min_length=1)
    name: str = Field(min_length=1)
    venue: str
    category: str
    starts_at: datetime
    price: float = Field(ge=0)
    seats_available: int = Field(ge=0)


class BookIn(BaseModel):
    tickets: int = Field(ge=1)


class SeatsIn(BaseModel):
    seats: int = Field(ge=1)


def event_out(e: Event) -> dict:
    return {c.name: getattr(e, c.name) for c in Event.__table__.columns}


def booking_out(b: Booking) -> dict:
    return {c.name: getattr(b, c.name) for c in Booking.__table__.columns}


# ---- Auth ----
@app.post("/api/auth/register", status_code=201)
def register(body: Credentials, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "Email already registered")
    admins = [a.strip().lower() for a in os.getenv("ADMIN_EMAILS", "").split(",") if a.strip()]
    user = User(email=email, password_hash=hash_password(body.password),
                role="admin" if email in admins else "user")
    db.add(user)
    db.commit()
    return {"id": user.id, "email": user.email, "role": user.role}


@app.post("/api/auth/login")
def login(body: Credentials, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return {"token": create_token(user), "role": user.role}


# ---- Events ----
@app.get("/api/events/search")
def search_events(
    name: str | None = None, venue: str | None = None, category: str | None = None,
    date_from: datetime | None = None, date_to: datetime | None = None,
    min_price: float | None = None, max_price: float | None = None,
    db: Session = Depends(get_db), _: User = Depends(current_user),
):
    q = db.query(Event)
    if name: q = q.filter(Event.name.ilike(f"%{name}%"))
    if venue: q = q.filter(Event.venue.ilike(f"%{venue}%"))
    if category: q = q.filter(Event.category.ilike(category))
    if date_from: q = q.filter(Event.starts_at >= date_from)
    if date_to: q = q.filter(Event.starts_at <= date_to)
    if min_price is not None: q = q.filter(Event.price >= min_price)
    if max_price is not None: q = q.filter(Event.price <= max_price)
    return [event_out(e) for e in q.order_by(Event.starts_at).all()]


@app.get("/api/events")
def list_events(db: Session = Depends(get_db), _: User = Depends(current_user)):
    events = db.query(Event).filter(Event.starts_at > services.now()).order_by(Event.starts_at)
    return [event_out(e) for e in events]


@app.post("/api/events", status_code=201)
def create_event(body: EventIn, db: Session = Depends(get_db), _: User = Depends(admin_only)):
    services.ensure_code_free(db, body.code)
    event = Event(**body.model_dump())
    db.add(event)
    db.commit()
    return event_out(event)


@app.put("/api/events/{event_id}")
def update_event(event_id: int, body: EventIn, db: Session = Depends(get_db),
                 _: User = Depends(admin_only)):
    event = services.get_event_or_404(db, event_id)
    services.ensure_code_free(db, body.code, ignore_id=event_id)
    for key, value in body.model_dump().items():
        setattr(event, key, value)
    db.commit()
    return event_out(event)


@app.delete("/api/events/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db), _: User = Depends(admin_only)):
    event = services.get_event_or_404(db, event_id)
    db.query(Booking).filter(Booking.event_id == event_id).delete()
    db.delete(event)
    db.commit()


# ---- Bookings ----
@app.post("/api/events/{event_id}/book", status_code=201)
def book_event(event_id: int, body: BookIn, db: Session = Depends(get_db),
               user: User = Depends(current_user)):
    return booking_out(services.book(db, user.id, event_id, body.tickets))


@app.post("/api/events/{event_id}/add-seats")
def add_seats(event_id: int, body: SeatsIn, db: Session = Depends(get_db),
              _: User = Depends(admin_only)):
    event = services.get_event_or_404(db, event_id)
    event.seats_available += body.seats
    db.commit()
    return event_out(event)


@app.get("/api/bookings/me")
def my_bookings(db: Session = Depends(get_db), user: User = Depends(current_user)):
    rows = db.query(Booking).filter(Booking.user_id == user.id).order_by(Booking.booked_at.desc())
    out = []
    for b in rows:
        ev = db.get(Event, b.event_id)
        out.append({**booking_out(b), "event_name": ev.name, "event_starts_at": ev.starts_at,
                    "can_cancel": b.status == "confirmed" and ev.starts_at > services.now()})
    return out


@app.post("/api/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: int, db: Session = Depends(get_db),
                   user: User = Depends(current_user)):
    return booking_out(services.cancel(db, user.id, booking_id))
