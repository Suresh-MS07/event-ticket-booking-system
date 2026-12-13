from datetime import datetime, timedelta
from .conftest import auth, make_event


def test_register_login_and_protected_route(client):
    assert client.get("/api/events").status_code == 401
    h = auth(client, "a@b.com")
    assert client.get("/api/events", headers=h).status_code == 200


def test_only_admin_can_create_event(client, user):
    assert make_event(client, user).status_code == 403


def test_duplicate_event_code_rejected(client, admin):
    assert make_event(client, admin).status_code == 201
    r = make_event(client, admin)
    assert r.status_code == 409 and "already exists" in r.json()["detail"]


def test_update_to_existing_code_rejected(client, admin):
    make_event(client, admin, code="A")
    b = make_event(client, admin, code="B").json()
    r = client.put(f"/api/events/{b['id']}", headers=admin, json={**b, "code": "A"})
    assert r.status_code == 409


def test_booking_reduces_seats_and_stores_total(client, admin, user):
    e = make_event(client, admin).json()
    r = client.post(f"/api/events/{e['id']}/book", json={"tickets": 3}, headers=user)
    assert r.status_code == 201
    assert r.json()["total_price"] == 300.0 and r.json()["status"] == "confirmed"
    assert client.get("/api/events", headers=user).json()[0]["seats_available"] == 7


def test_invalid_ticket_counts_rejected_and_seats_unchanged(client, admin, user):
    e = make_event(client, admin, seats_available=5).json()
    for bad in (0, -1, 6, 1.5):
        r = client.post(f"/api/events/{e['id']}/book", json={"tickets": bad}, headers=user)
        assert r.status_code in (400, 422)
    assert client.get("/api/events", headers=user).json()[0]["seats_available"] == 5


def test_cannot_book_past_event(client, admin, user):
    past = (datetime.utcnow() - timedelta(days=1)).isoformat()
    e = make_event(client, admin, starts_at=past).json()
    r = client.post(f"/api/events/{e['id']}/book", json={"tickets": 1}, headers=user)
    assert r.status_code == 400


def test_cancel_returns_seats_and_cannot_repeat(client, admin, user):
    e = make_event(client, admin).json()
    b = client.post(f"/api/events/{e['id']}/book", json={"tickets": 4}, headers=user).json()
    assert client.post(f"/api/bookings/{b['id']}/cancel", headers=user).json()["status"] == "cancelled"
    assert client.get("/api/events", headers=user).json()[0]["seats_available"] == 10
    assert client.post(f"/api/bookings/{b['id']}/cancel", headers=user).status_code == 400


def test_only_owner_can_cancel(client, admin, user):
    e = make_event(client, admin).json()
    b = client.post(f"/api/events/{e['id']}/book", json={"tickets": 1}, headers=user).json()
    other = auth(client, "eve@test.com")
    assert client.post(f"/api/bookings/{b['id']}/cancel", headers=other).status_code == 403


def test_add_seats_admin_only(client, admin, user):
    e = make_event(client, admin).json()
    assert client.post(f"/api/events/{e['id']}/add-seats", json={"seats": 5}, headers=user).status_code == 403
    r = client.post(f"/api/events/{e['id']}/add-seats", json={"seats": 5}, headers=admin)
    assert r.json()["seats_available"] == 15


def test_search_filters(client, admin, user):
    make_event(client, admin, code="A", name="Rock Night", price=100)
    make_event(client, admin, code="B", name="Tech Talk", category="conference", price=20)
    r = client.get("/api/events/search", params={"category": "conference", "max_price": 50}, headers=user)
    assert [e["code"] for e in r.json()] == ["B"]
    assert len(client.get("/api/events/search", params={"name": "rock"}, headers=user).json()) == 1


def test_my_bookings_lists_only_own(client, admin, user):
    e = make_event(client, admin).json()
    client.post(f"/api/events/{e['id']}/book", json={"tickets": 1}, headers=user)
    assert len(client.get("/api/bookings/me", headers=user).json()) == 1
    assert client.get("/api/bookings/me", headers=auth(client, "z@z.com")).json() == []
