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
alter table users add column if not exists bio text not null default '';
create table if not exists memberships(
 owner text references users on delete cascade,collection text,member text references users on delete cascade,
 primary key(owner,collection,member));
create table if not exists reports(
 id bigserial primary key, reporter text references users on delete cascade,
 owner text,url text,reason text,status text default 'open',
 foreign key(owner,url) references items on delete cascade);
create table if not exists blocked(
 owner text,url text,primary key(owner,url),
 foreign key(owner,url) references items on delete cascade);
alter table users add column if not exists moderator boolean not null default false;
