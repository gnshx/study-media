from fastapi.testclient import TestClient
from api import app,connect,migrate
import secrets, pytest

@pytest.fixture
def client():
    migrate()
    name='test_'+secrets.token_hex(6)
    c=TestClient(app,headers={'X-Study':'1'})
    assert c.post('/api/auth/register',json={'name':name,'password':secrets.token_hex(10)}).is_success
    yield c
    with connect() as db: db.execute('delete from users where name=%s',(name,))

def test_import(client):
    data={'items':[dict(title='Test',url='https://example.org/?utm_source=a',saved=True)]}
    for _ in range(2): assert client.post('/api/import',json=data).is_success
    items=client.get('/api/library').json()['items']
    assert len(items)==1 and items[0]['url']=='https://example.org/'
    assert client.post('/api/item',json=dict(title='bad',url='javascript:bad')).status_code==422
    client.post('/api/logout')
    assert client.get('/api/library').status_code==401

def test_replay(client):
    from worker import ingest
    with connect() as db:
        name=secrets.token_hex()
        db.execute('insert into sources(name) values(%s)',(name,))
        raw=f'<rss version="2.0"><channel><item><link>https://example.org/{name}</link><title>Unity game engine</title></item></channel></rss>'.encode()
        assert ingest(db,name,raw)==1 and ingest(db,name,raw)==0
        db.rollback()

def test_research(client):
    doc=dict(title='CUDA tuning',url='https://example.com',saved=True,extra={'notes':'Test batches'})
    client.post('/api/item',json=doc).raise_for_status()
    def ask(text,semantic=False):
        return client.post('/api/research',json=dict(question=text,semantic=semantic)).json()
    assert ask('batches')[0]['url']=='https://example.com/'
    assert not ask('GPU') and not ask('unrelated',True)
    assert ask('GPU',True)[0]['exact']==False
    client.post('/api/item',json=dict(doc,hidden=True))
    assert not ask('CUDA')
