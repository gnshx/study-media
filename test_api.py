from fastapi.testclient import TestClient
from api import app, connect, migrate
import secrets, pytest


@pytest.fixture
def client():
    migrate()
    name = "test_" + secrets.token_hex(6)
    c = TestClient(app, headers={"X-Study": "1"})
    assert c.post(
        "/api/auth/register", json={"name": name, "password": secrets.token_hex(10)}
    ).is_success
    yield c
    with connect() as db:
        db.execute("delete from users where name=%s", (name,))


def test_import(client):
    data = {
        "items": [
            dict(title="Test", url="https://example.org/?utm_source=a", saved=True)
        ]
    }
    for _ in range(2):
        assert client.post("/api/import", json=data).is_success
    items = client.get("/api/library").json()["items"]
    assert len(items) == 1 and items[0]["url"] == "https://example.org/"
    assert (
        client.post(
            "/api/item", json=dict(title="bad", url="javascript:bad")
        ).status_code
        == 422
    )
    client.post("/api/logout")
    assert client.get("/api/library").status_code == 401


def test_replay(client):
    from worker import ingest

    with connect() as db:
        name = secrets.token_hex()
        db.execute("insert into sources(name) values(%s)", (name,))
        raw = f'<rss version="2.0"><channel><item><link>https://example.org/{name}</link><title>Unity game engine</title></item></channel></rss>'.encode()
        assert ingest(db, name, raw) == 1 and ingest(db, name, raw) == 0
        db.rollback()


def test_research(client):
    doc = dict(
        title="CUDA tuning",
        url="https://example.com",
        saved=True,
        extra={"notes": "Test batches"},
    )
    client.post("/api/item", json=doc).raise_for_status()

    def ask(text, semantic=False):
        return client.post(
            "/api/research", json=dict(question=text, semantic=semantic)
        ).json()

    assert ask("batches")[0]["url"] == "https://example.com/"
    assert not ask("GPU") and not ask("unrelated", True)
    assert ask("GPU", True)[0]["exact"] == False
    client.post("/api/item", json=dict(doc, hidden=True))
    assert not ask("CUDA")


def test_account_boundary(client, monkeypatch):
    other = TestClient(app, headers={"X-Study": "1"})
    login = dict(name="test_" + secrets.token_hex(8), password=secrets.token_hex())
    other.post("/api/auth/register", json=login).raise_for_status()
    grant = dict(collection="Club", member=login["name"])
    item = dict(
        title="Example",
        url="https://example.org/",
        saved=True,
        extra=dict(collection="Club", notes="private"),
    )
    client.post("/api/item", json=item).raise_for_status()

    def inbox():
        return other.get("/api/community").json()["shared"]

    assert not inbox() and not other.get("/api/library").json()["items"]
    client.post("/api/group", json=grant).raise_for_status()
    assert len(inbox()) == 1 and "private" not in str(inbox())
    report = dict(owner=inbox()[0]["owner"], url=item["url"], reason="spam")
    client.post("/api/group", json=dict(grant, revoke=True))
    assert not inbox() and other.post("/api/report", json=report).status_code == 403
    client.post("/api/group", json=grant)
    other.post("/api/report", json=report).raise_for_status()
    assert other.post("/api/moderate", json=dict(id=1, block=True)).status_code == 403
    with connect() as db:
        db.execute("update users set moderator=true where name=%s", (login["name"],))
    case = next(
        r
        for r in other.get("/api/community").json()["reports"]
        if r["owner"] == report["owner"]
    )
    other.post("/api/moderate", json=dict(id=case["id"], block=True)).raise_for_status()
    assert not inbox()
    other.post("/api/delete", json=login).raise_for_status()
    assert other.get("/api/library").status_code == 401
    assert not client.get("/api/community").json()["groups"]
