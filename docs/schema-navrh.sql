-- Návrh schémy pre Domácich pekárov (PostgreSQL). Podklad pre migrácie, nespúšťa sa priamo.
-- Úloha U02 z neho vytvorí migrations/0001_init.sql; označené časti pridajú neskoršie úlohy.
-- Overené cez node-pg-migrate 9 na PostgreSQL 16: up, down, up.

-- Up Migration
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 254),
  role text not null default 'user' check (role in ('user', 'admin')),
  public_name text check (
    public_name = btrim(public_name) and char_length(public_name) between 3 and 30
  ),
  suggested_name text check (char_length(suggested_name) <= 30),  -- návrh z Google, po potvrdení mena null
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  blocked_at timestamptz
);
create unique index users_email_uq on users (lower(email));
create unique index users_public_name_uq on users (lower(public_name));

-- prihlasovacie identity: teraz 'dev', pred spustením pribudne 'google'
create table identities (
  provider text not null check (provider in ('dev', 'google')),
  subject text not null,
  user_id uuid not null references users (id) on delete cascade,
  primary key (provider, subject)
);
create index identities_user_idx on identities (user_id);

create table sessions (
  token_hash bytea primary key,             -- sha-256 tokenu, nikdy nie token
  user_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expires_idx on sessions (expires_at);

create table categories (
  id smallint generated always as identity primary key,
  slug text not null unique,
  name text not null unique,
  icon text not null,
  position smallint not null
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 140),
  origin text not null check (origin in ('editorial', 'community')),
  author_id uuid references users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  reject_reason text check (char_length(reject_reason) <= 1000),
  category_id smallint not null references categories (id),
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 600),
  ingredients jsonb not null check (jsonb_typeof(ingredients) = 'array' and jsonb_array_length(ingredients) between 1 and 40),
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 30),
  time_minutes integer not null check (time_minutes between 1 and 10080),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  servings numeric(7, 2) not null check (servings > 0 and servings <= 1000),
  servings_unit text not null check (char_length(servings_unit) between 1 and 30),
  video_url text,
  search_text text not null,                -- názov, popis, kategória, suroviny; malé písmená bez diakritiky
  version integer not null default 1,       -- optimistické zamykanie
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  check (status not in ('approved', 'hidden') or published_at is not null),
  check (status = 'rejected' or reject_reason is null)
);
create index recipes_public_idx on recipes (published_at desc, id) where status = 'approved';
create index recipes_category_idx on recipes (category_id, published_at desc) where status = 'approved';
create index recipes_queue_idx on recipes (created_at) where status = 'pending';
create index recipes_author_idx on recipes (author_id);

-- === samostatná migrácia, úloha U10 ===
-- úprava cudzieho receptu administrátorom; podklad pre upozornenie autora
create table recipe_edits (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  editor_id uuid references users (id) on delete set null,
  before_content jsonb not null,
  after_content jsonb not null,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  seen_at timestamptz                       -- kedy úpravu videl autor
);
create index recipe_edits_recipe_idx on recipe_edits (recipe_id, created_at desc);

-- === samostatná migrácia, úloha U11 (rozhodnutie R2) ===
-- navrhnutá úprava už zverejneného receptu; pôvodná verzia ostáva na webe
create table recipe_revisions (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text check (char_length(reject_reason) <= 1000),
  base_version integer not null,
  content jsonb not null,                   -- rovnaký tvar ako telo RecipeInput vrátane photoIds
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index recipe_revisions_one_pending_uq on recipe_revisions (recipe_id) where status = 'pending';

-- === späť v 0001 ===
create table photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users (id) on delete set null,
  recipe_id uuid references recipes (id),   -- null = nepripojená; pred zmazaním receptu ju aplikácia odpojí
  position smallint check (position between 0 and 4),
  storage_key text not null unique,
  width integer not null,
  height integer not null,
  credit_author text,
  credit_license text,
  credit_url text,
  created_at timestamptz not null default now(),
  check ((recipe_id is null) = (position is null)),
  constraint photos_position_uq unique (recipe_id, position) deferrable initially deferred
);
create index photos_unattached_idx on photos (created_at) where recipe_id is null;

create table favorites (
  user_id uuid not null references users (id) on delete cascade,
  recipe_id uuid not null references recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index favorites_recipe_idx on favorites (recipe_id);

create table shared_lists (
  user_id uuid primary key references users (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);

-- === samostatná migrácia, úloha U12 (rozhodnutie R1) ===
create table comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes (id) on delete cascade,
  author_id uuid not null references users (id) on delete cascade,
  body text not null check (char_length(body) between 2 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index comments_recipe_idx on comments (recipe_id, created_at);
create index comments_queue_idx on comments (created_at) where status = 'pending';
create index comments_author_idx on comments (author_id, created_at);

-- === samostatná migrácia, úloha U14 ===
create table featured_recipe (
  only_row boolean primary key default true check (only_row),
  recipe_id uuid references recipes (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- === samostatná migrácia, úloha U17 ===
create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 3 and 254),
  body text not null check (char_length(body) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'done')),
  sender_hash bytea,                        -- HMAC z IP adresy, po 24 hodinách null
  created_at timestamptz not null default now(),
  done_at timestamptz,
  check ((status = 'done') = (done_at is not null))
);
create index contact_messages_status_idx on contact_messages (status, created_at desc);
create index contact_messages_sender_idx on contact_messages (sender_hash, created_at) where sender_hash is not null;
create index contact_messages_created_idx on contact_messages (created_at);

create table used_challenges (
  challenge_hash bytea primary key,
  expires_at timestamptz not null
);

-- === samostatná migrácia, úloha U15 ===
alter table recipes
  add column seo_title text check (char_length(seo_title) between 1 and 120),
  add column seo_description text check (char_length(seo_description) between 1 and 320),
  add column seo_noindex boolean not null default false;
alter table photos add column alt_text text check (char_length(alt_text) between 1 and 250);

-- Down Migration
drop table used_challenges, contact_messages, recipe_edits, featured_recipe, comments, shared_lists, favorites, photos,
  recipe_revisions, recipes, categories, sessions, identities, users;
