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
