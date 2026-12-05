-- Consolidated idempotent schema for The Next Chapter
-- Safe to run in Supabase SQL Editor on a new or existing database.
-- Equivalent to applying supabase/migrations/20261205000001_initial_schema.sql
-- followed by supabase/migrations/20261205000002_production_hardening.sql.
create table if not exists public.guests (
  token uuid primary key,
  name text not null check (
    char_length(name) between 1 and 100
  ),
  category text not null default 'friend' check (
    category in (
      'friend',
      'close_friend',
      'family',
      'teacher',
      'colleague'
    )
  ),
  salutation text check (
    salutation is null
    or char_length(salutation) <= 120
  ),
  message text check (
    message is null
    or char_length(message) <= 3000
  ),
  status text check (
    status is null
    or status in ('yes', 'maybe', 'no')
  ),
  wish text check (
    wish is null
    or char_length(wish) <= 1000
  ),
  opened_at timestamptz,
  last_opened_at timestamptz,
  responded_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.guests
add column if not exists category text not null default 'friend';
alter table public.guests
add column if not exists salutation text;
alter table public.guests
add column if not exists message text;
alter table public.guests
add column if not exists status text;
alter table public.guests
add column if not exists wish text;
alter table public.guests
add column if not exists opened_at timestamptz;
alter table public.guests
add column if not exists last_opened_at timestamptz;
alter table public.guests
add column if not exists responded_at timestamptz;
alter table public.guests
add column if not exists expires_at timestamptz;
alter table public.guests
add column if not exists revoked_at timestamptz;
alter table public.guests
add column if not exists created_at timestamptz not null default now();
alter table public.guests
add column if not exists updated_at timestamptz not null default now();
alter table public.guests drop constraint if exists guests_name_check;
alter table public.guests
add constraint guests_name_check check (
    char_length(name) between 1 and 100
  );
alter table public.guests drop constraint if exists guests_category_check;
alter table public.guests
add constraint guests_category_check check (
    category in (
      'friend',
      'close_friend',
      'family',
      'teacher',
      'colleague'
    )
  );
alter table public.guests drop constraint if exists guests_salutation_check;
alter table public.guests
add constraint guests_salutation_check check (
    salutation is null
    or char_length(salutation) <= 120
  );
alter table public.guests drop constraint if exists guests_message_check;
alter table public.guests
add constraint guests_message_check check (
    message is null
    or char_length(message) <= 3000
  );
alter table public.guests drop constraint if exists guests_status_check;
alter table public.guests
add constraint guests_status_check check (
    status is null
    or status in ('yes', 'maybe', 'no')
  );
alter table public.guests drop constraint if exists guests_wish_check;
alter table public.guests
add constraint guests_wish_check check (
    wish is null
    or char_length(wish) <= 1000
  );
create index if not exists guests_created_at_idx on public.guests (created_at desc);
create index if not exists guests_status_idx on public.guests (status);
create index if not exists guests_category_idx on public.guests (category);
create index if not exists guests_opened_at_idx on public.guests (opened_at);
create index if not exists guests_active_token_idx on public.guests (token)
where revoked_at is null;
create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  date date not null default '2026-12-20',
  time time,
  venue text check (
    venue is null
    or char_length(venue) <= 200
  ),
  address text check (
    address is null
    or char_length(address) <= 300
  ),
  map_url text check (
    map_url is null
    or char_length(map_url) <= 1000
  ),
  audio_url text check (
    audio_url is null
    or char_length(audio_url) <= 1000
  ),
  updated_at timestamptz not null default now()
);
alter table public.event_settings drop constraint if exists event_settings_venue_check;
alter table public.event_settings
add constraint event_settings_venue_check check (
    venue is null
    or char_length(venue) <= 200
  );
alter table public.event_settings drop constraint if exists event_settings_address_check;
alter table public.event_settings
add constraint event_settings_address_check check (
    address is null
    or char_length(address) <= 300
  );
alter table public.event_settings drop constraint if exists event_settings_map_url_check;
alter table public.event_settings
add constraint event_settings_map_url_check check (
    map_url is null
    or char_length(map_url) <= 1000
  );
alter table public.event_settings drop constraint if exists event_settings_audio_url_check;
alter table public.event_settings
add constraint event_settings_audio_url_check check (
    audio_url is null
    or char_length(audio_url) <= 1000
  );
insert into public.event_settings (id)
values (1) on conflict (id) do nothing;
create table if not exists public.invitation_events (
  id bigint generated always as identity primary key,
  token uuid not null references public.guests(token) on update cascade on delete cascade,
  event_type text not null check (event_type in ('opened', 'responded')),
  created_at timestamptz not null default now()
);
alter table public.invitation_events
add column if not exists created_at timestamptz not null default now();
create index if not exists invitation_events_token_idx on public.invitation_events(token, created_at desc);
create index if not exists invitation_events_type_created_idx on public.invitation_events (event_type, created_at desc);
create table if not exists public.invite_limits (
  token uuid primary key references public.guests(token) on update cascade on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 0
);
do $$
declare fk record;
begin for fk in
select c.conname
from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and t.relname = 'invitation_events'
  and c.contype = 'f' loop execute format(
    'alter table public.invitation_events drop constraint %I',
    fk.conname
  );
end loop;
for fk in
select c.conname
from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and t.relname = 'invite_limits'
  and c.contype = 'f' loop execute format(
    'alter table public.invite_limits drop constraint %I',
    fk.conname
  );
end loop;
end $$;
alter table public.invitation_events
add constraint invitation_events_token_fkey foreign key (token) references public.guests(token) on update cascade on delete cascade;
alter table public.invite_limits
add constraint invite_limits_token_fkey foreign key (token) references public.guests(token) on update cascade on delete cascade;
create or replace function public.set_updated_at() returns trigger language plpgsql
set search_path = public as $$ begin new.updated_at = now();
return new;
end $$;
drop trigger if exists guests_set_updated_at on public.guests;
create trigger guests_set_updated_at before
update on public.guests for each row execute function public.set_updated_at();
drop trigger if exists event_settings_set_updated_at on public.event_settings;
create trigger event_settings_set_updated_at before
update on public.event_settings for each row execute function public.set_updated_at();
alter table public.guests enable row level security;
alter table public.event_settings enable row level security;
alter table public.invitation_events enable row level security;
alter table public.invite_limits enable row level security;
revoke all on public.guests,
public.event_settings,
public.invitation_events,
public.invite_limits
from public,
  anon,
  authenticated;
grant all on public.guests,
  public.event_settings,
  public.invitation_events,
  public.invite_limits to service_role;
grant usage,
  select on all sequences in schema public to service_role;
drop policy if exists "deny_anon_authenticated_guests" on public.guests;
create policy "deny_anon_authenticated_guests" on public.guests for all to anon,
authenticated using (false) with check (false);
drop policy if exists "deny_anon_authenticated_event_settings" on public.event_settings;
create policy "deny_anon_authenticated_event_settings" on public.event_settings for all to anon,
authenticated using (false) with check (false);
drop policy if exists "deny_anon_authenticated_invitation_events" on public.invitation_events;
create policy "deny_anon_authenticated_invitation_events" on public.invitation_events for all to anon,
authenticated using (false) with check (false);
drop policy if exists "deny_anon_authenticated_invite_limits" on public.invite_limits;
create policy "deny_anon_authenticated_invite_limits" on public.invite_limits for all to anon,
authenticated using (false) with check (false);
create or replace function public.consume_invite_limit(p_token uuid) returns boolean language plpgsql security definer
set search_path = public as $$
declare current_attempts integer;
begin
insert into public.invite_limits(token, window_start, attempts)
values (p_token, now(), 1) on conflict (token) do
update
set attempts = case
    when invite_limits.window_start < now() - interval '1 hour' then 1
    else invite_limits.attempts + 1
  end,
  window_start = case
    when invite_limits.window_start < now() - interval '1 hour' then now()
    else invite_limits.window_start
  end
returning attempts into current_attempts;
return current_attempts <= 6;
end $$;
revoke all on function public.consume_invite_limit(uuid)
from public,
  anon,
  authenticated;
grant execute on function public.consume_invite_limit(uuid) to service_role;