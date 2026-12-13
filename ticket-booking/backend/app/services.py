"""Business rules for events and bookings (kept free of HTTP concerns)."""
from datetime import datetime
from sqlalchemy.orm import Session
from .models import Booking, Event


class DomainError(Exception):
    def __init__(self, status: int, message: str):
        self.status, self.message = status, message


def now() -> datetime:
    return datetime.utcnow()


def get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise DomainError(404, "Event not found")
    return event


def ensure_code_free(db: Session, code: str, ignore_id: int | None = None) -> None:
    clash = db.query(Event).filter(Event.code == code).first()
    if clash and clash.id != ignore_id:
        raise DomainError(409, f"Event code '{code}' already exists")


def book(db: Session, user_id: int, event_id: int, tickets: int) -> Booking:
    event = get_event_or_404(db, event_id)
    if event.starts_at <= now():
        raise DomainError(400, "Event has already started")
    if tickets < 1:
        raise DomainError(400, "Tickets must be at least 1")
    if tickets > event.seats_available:
        raise DomainError(400, f"Only {event.seats_available} seats available")
    event.seats_available -= tickets
    booking = Booking(user_id=user_id, event_id=event.id, tickets=tickets,
                      total_price=event.price * tickets, booked_at=now())
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def cancel(db: Session, user_id: int, booking_id: int) -> Booking:
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise DomainError(404, "Booking not found")
    if booking.user_id != user_id:
        raise DomainError(403, "You can only cancel your own bookings")
    if booking.status == "cancelled":
        raise DomainError(400, "Booking already cancelled")
    event = db.get(Event, booking.event_id)
    if event.starts_at <= now():
        raise DomainError(400, "Event has already started")
    booking.status = "cancelled"
    event.seats_available += booking.tickets
    db.commit()
    return booking
