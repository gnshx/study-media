create extension if not exists vector;
create table if not exists users(
 name text primary key, password text not null, settings jsonb not null default '{}');
create table if not exists sessions(
 token text primary key, owner text references users on delete cascade, expires timestamptz default now()+interval '7 days');
create table if not exists sources(
 name text primary key, cursor text, synced timestamptz, error text);
create table if not exists catalog(
 url text primary key, title text, topic text, creator text references sources, published timestamptz);
create table if not exists items(
 owner text references users on delete cascade, url text, title text, creator text,
 published timestamptz, extra jsonb, primary key(owner,url));
create index if not exists titles on items using gin(to_tsvector('english',title));
create table if not exists assignments(
 owner text,url text,topic text, project text, primary key(owner,url),
 foreign key(owner,url) references items on delete cascade);
create table if not exists feedback(
 owner text,url text,saved boolean,hidden boolean, primary key(owner,url),
 foreign key(owner,url) references items on delete cascade);
alter table items add column if not exists embedding vector(10);
create index if not exists research_docs on items using gin(to_tsvector('english',title||' '||coalesce(extra->>'notes','')));
