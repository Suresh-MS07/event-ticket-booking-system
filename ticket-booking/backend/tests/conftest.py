import os, tempfile
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["ADMIN_EMAILS"] = "admin@test.com"
import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)


@pytest.fixture
def client():
    return TestClient(app)


def auth(client, email):
    client.post("/api/auth/register", json={"email": email, "password": "secret123"})
    token = client.post("/api/auth/login", json={"email": email, "password": "secret123"}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin(client): return auth(client, "admin@test.com")


@pytest.fixture
def user(client): return auth(client, "bob@test.com")


def make_event(client, admin, **over):
    body = {"code": "EV1", "name": "Rock Night", "venue": "Arena", "category": "concert",
            "starts_at": (datetime.utcnow() + timedelta(days=5)).isoformat(),
            "price": 100.0, "seats_available": 10}
    body.update(over)
    return client.post("/api/events", json=body, headers=admin)
