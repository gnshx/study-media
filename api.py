from research import vector, search
import os, secrets, hashlib, re
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl, urlencode
from datetime import datetime, timezone
import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from fastapi import FastAPI, HTTPException, Request, Response, Depends
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from pydantic import BaseModel, Field

app = FastAPI()
hasher = PasswordHasher()


def connect():
    return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)


def migrate():
    with connect() as db:
        db.execute(Path("schema.sql").read_text())


def connection(request: Request):
    if request.method != "GET" and request.headers.get("x-study") != "1":
        raise HTTPException(403)
    with connect() as db:
        yield db


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def user(request: Request, db=Depends(connection, scope="function")):
    row = db.execute(
        "select owner from sessions where token=%s and expires>now()",
        (digest(request.cookies.get("session", "")),),
    ).fetchone()
    if not row:
        raise HTTPException(401, "Sign in first")
    return row["owner"]


class Login(BaseModel):
    name: str = Field(pattern=r"^[a-z0-9_]{3,32}$")
    password: str = Field(min_length=10, max_length=128)


@app.post("/api/auth/{mode}")
def auth(
    mode: str, data: Login, response: Response, db=Depends(connection, scope="function")
):
    if mode == "register":
        if not db.execute(
            "insert into users(name,password) values(%s,%s) on conflict do nothing",
            (data.name, hasher.hash(data.password)),
        ).rowcount:
            raise HTTPException(409, "Name taken")
    else:
        row = db.execute(
            "select password from users where name=%s", (data.name,)
        ).fetchone()
        try:
            if not row:
                raise VerifyMismatchError()
            hasher.verify(row["password"], data.password)
        except VerifyMismatchError:
            raise HTTPException(401, "Invalid credentials")
    token = secrets.token_urlsafe(32)
    db.execute(
        "insert into sessions(token,owner) values(%s,%s)", (digest(token), data.name)
    )
    response.set_cookie(
        "session",
        token,
        httponly=True,
        samesite="strict",
        secure=os.getenv("HTTPS") == "1",
    )
    return data.name


@app.post("/api/logout")
def logout(
    request: Request, response: Response, db=Depends(connection, scope="function")
):
    db.execute(
        "delete from sessions where token=%s",
        (digest(request.cookies.get("session", "")),),
    )
    response.delete_cookie("session")


def canonical(url):
    try:
        u = urlsplit(url.strip())
        if (
            u.scheme not in ("http", "https")
            or not u.hostname
            or u.username != None
            or "\\" in url
            or re.search(r"[\s\x00-\x1f]", url)
        ):
            raise ValueError()
        port = u.port
        query = urlencode(
            [
                (k, v)
                for k, v in parse_qsl(u.query, keep_blank_values=True)
                if not k.lower().startswith(("utm_", "fbclid", "igsh", "gclid"))
            ]
        )
        return u._replace(
            netloc=u.netloc.lower(), path=u.path or "/", query=query
        ).geturl()
    except ValueError:
        raise HTTPException(422, "Invalid HTTP link")


class Item(BaseModel):
    url: str = Field(max_length=2048)
    title: str = Field(min_length=1, max_length=300)
    topic: str = "Review"
    project: str = ""
    saved: bool = False
    hidden: bool = False
    published: datetime | None = None
    extra: dict[str, str] = {}


class Library(BaseModel):
    items: list[Item] = Field(max_length=3000)
    interests: list[str] = []
    following: list[str] = []


def put(db, name, item, update):
    url = canonical(item.url)
    creator = urlsplit(url).hostname
    known = db.execute("select creator from catalog where url=%s", (url,)).fetchone()
    if known:
        creator = known["creator"]
    if not db.execute(
        "insert into items(owner,url,title,creator,published,extra) values(%s,%s,%s,%s,%s,%s) on conflict do nothing",
        (
            name,
            url,
            item.title,
            creator,
            item.published or datetime.now(timezone.utc),
            Jsonb(item.extra),
        ),
    ).rowcount:
        if not update:
            return
        db.execute(
            "update items set extra=%s,title=%s where owner=%s and url=%s",
            (Jsonb(item.extra), item.title, name, url),
        )
    db.execute(
        "update items set embedding=%s::vector where owner=%s and url=%s",
        (str(vector(item.title + " " + item.extra.get("notes", ""))), name, url),
    )
    db.execute(
        "insert into assignments values(%s,%s,%s,%s) on conflict(owner,url) do update set topic=excluded.topic,project=excluded.project",
        (name, url, item.topic, item.project),
    )
    db.execute(
        "insert into feedback values(%s,%s,%s,%s) on conflict(owner,url) do update set saved=excluded.saved,hidden=excluded.hidden",
        (name, url, item.saved, item.hidden),
    )


@app.post("/api/import")
def restore(
    data: Library, name=Depends(user), db=Depends(connection, scope="function")
):
    for item in data.items:
        put(db, name, item, False)
    db.execute(
        "update users set settings=%s where name=%s and settings='{}'",
        (Jsonb(data.model_dump(exclude={"items"})), name),
    )


@app.post("/api/item")
def edit(item: Item, name=Depends(user), db=Depends(connection, scope="function")):
    put(db, name, item, True)


class Settings(BaseModel):
    interests: list[str]
    following: list[str]


@app.post("/api/settings")
def settings(
    data: Settings, name=Depends(user), db=Depends(connection, scope="function")
):
    db.execute(
        "update users set settings=%s where name=%s", (Jsonb(data.model_dump()), name)
    )


def library(db, name):
    return db.execute(
        "select url,title,creator,published,extra,topic,project,saved,hidden from items join assignments using(owner,url) join feedback using(owner,url) where owner=%s order by published desc",
        (name,),
    ).fetchall()


@app.get("/api/library")
def read(name=Depends(user), db=Depends(connection, scope="function")):
    settings = db.execute(
        "select settings from users where name=%s", (name,)
    ).fetchone()["settings"]
    return dict(
        name=name,
        items=library(db, name),
        catalog=db.execute(
            "select * from catalog order by published desc limit 200"
        ).fetchall(),
        sources=db.execute("select * from sources").fetchall(),
        **settings,
    )


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=300)
    semantic: bool = False


@app.post("/api/research")
def research(
    data: Question, name=Depends(user), db=Depends(connection, scope="function")
):
    return search(db, name, data.question, data.semantic)


class Grant(BaseModel):
    collection: str = Field(min_length=1, max_length=100)
    member: str
    revoke: bool = False


@app.post("/api/group")
def group(data: Grant, name=Depends(user), db=Depends(connection, scope="function")):
    args = (name, data.collection, data.member)
    if data.revoke:
        db.execute(
            "delete from memberships where owner=%s and collection=%s and member=%s",
            args,
        )
    else:
        if (
            data.member == name
            or not db.execute(
                "select 1 from users where name=%s", (data.member,)
            ).fetchone()
        ):
            raise HTTPException(400, "Choose a different registered user")
        db.execute(
            "insert into memberships values(%s,%s,%s) on conflict do nothing", args
        )


def shared(db, name):
    return db.execute(
        """
        select m.owner,m.collection,u.bio,i.title,i.url
        from memberships m join users u on u.name=m.owner
        join items i on i.owner=m.owner and i.extra->>'collection'=m.collection
        join feedback f on f.owner=i.owner and f.url=i.url
        where m.member=%s and f.saved and not f.hidden
        and not exists(select from blocked b where b.owner=i.owner and b.url=i.url)
        order by m.owner,m.collection,i.published desc""",
        (name,),
    ).fetchall()


class Profile(BaseModel):
    bio: str = Field(max_length=240)


@app.post("/api/profile")
def profile(
    data: Profile, name=Depends(user), db=Depends(connection, scope="function")
):
    db.execute("update users set bio=%s where name=%s", (data.bio, name))


class Report(BaseModel):
    owner: str
    url: str
    reason: str = Field(min_length=1, max_length=500)


@app.post("/api/report")
def report(data: Report, name=Depends(user), db=Depends(connection, scope="function")):
    if not any(
        i["owner"] == data.owner and i["url"] == data.url for i in shared(db, name)
    ):
        raise HTTPException(403)
    db.execute(
        "insert into reports(reporter,owner,url,reason) values(%s,%s,%s,%s)",
        (name, data.owner, data.url, data.reason),
    )


def moderator(db, name):
    return db.execute("select moderator from users where name=%s", (name,)).fetchone()[
        "moderator"
    ]


@app.get("/api/community")
def community(name=Depends(user), db=Depends(connection, scope="function")):
    return dict(
        shared=shared(db, name),
        bio=db.execute("select bio from users where name=%s", (name,)).fetchone()[
            "bio"
        ],
        groups=db.execute(
            "select collection,member from memberships where owner=%s", (name,)
        ).fetchall(),
        reports=db.execute(
            "select id,owner,url,reason from reports where status='open'"
        ).fetchall()
        if moderator(db, name)
        else [],
    )


class Decision(BaseModel):
    id: int
    block: bool


@app.post("/api/moderate")
def moderate(
    data: Decision, name=Depends(user), db=Depends(connection, scope="function")
):
    if not moderator(db, name):
        raise HTTPException(403)
    row = db.execute(
        "update reports set status=%s where id=%s and status='open' returning owner,url",
        ("blocked" if data.block else "dismissed", data.id),
    ).fetchone()
    if row and data.block:
        db.execute(
            "insert into blocked values(%s,%s) on conflict do nothing",
            (row["owner"], row["url"]),
        )


class Confirmation(BaseModel):
    password: str


@app.post("/api/delete")
def delete(
    data: Confirmation,
    response: Response,
    name=Depends(user),
    db=Depends(connection, scope="function"),
):
    row = db.execute("select password from users where name=%s", (name,)).fetchone()
    try:
        hasher.verify(row["password"], data.password)
    except VerifyMismatchError:
        raise HTTPException(403, "Incorrect password")
    db.execute("delete from users where name=%s", (name,))
    response.delete_cookie("session")


if __name__ == "__main__":
    migrate()
