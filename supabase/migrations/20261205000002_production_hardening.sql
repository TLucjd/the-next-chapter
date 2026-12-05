-- Production hardening migration for The Next Chapter
-- Safe, idempotent, non-destructive. Can be run after 20261205000001_initial_schema.sql.

-- 1. Ensure all columns exist on existing tables before adding constraints/indexes
alter table public.guests add column if not exists status text;
alter table public.guests add column if not exists wish text;
alter table public.guests add column if not exists opened_at timestamptz;
alter table public.guests add column if not exists created_at timestamptz not null default now();
alter table public.guests add column if not exists updated_at timestamptz not null default now();
alter table public.invitation_events add column if not exists created_at timestamptz not null default now();

-- 2. Normalize and enforce check constraints on guests & event_settings
alter table public.guests drop constraint if exists guests_name_check;
alter table public.guests add constraint guests_name_check check (char_length(name) between 1 and 100);

alter table public.guests drop constraint if exists guests_category_check;
alter table public.guests add constraint guests_category_check check (category in ('friend','close_friend','family','teacher','colleague'));

alter table public.guests drop constraint if exists guests_salutation_check;
alter table public.guests add constraint guests_salutation_check check (salutation is null or char_length(salutation) <= 120);

alter table public.guests drop constraint if exists guests_message_check;
alter table public.guests add constraint guests_message_check check (message is null or char_length(message) <= 3000);

alter table public.guests drop constraint if exists guests_status_check;
alter table public.guests add constraint guests_status_check check (status is null or status in ('yes','maybe','no'));

alter table public.guests drop constraint if exists guests_wish_check;
alter table public.guests add constraint guests_wish_check check (wish is null or char_length(wish) <= 1000);

alter table public.event_settings drop constraint if exists event_settings_venue_check;
alter table public.event_settings add constraint event_settings_venue_check check (venue is null or char_length(venue) <= 200);

alter table public.event_settings drop constraint if exists event_settings_address_check;
alter table public.event_settings add constraint event_settings_address_check check (address is null or char_length(address) <= 300);

alter table public.event_settings drop constraint if exists event_settings_map_url_check;
alter table public.event_settings add constraint event_settings_map_url_check check (map_url is null or char_length(map_url) <= 1000);

alter table public.event_settings drop constraint if exists event_settings_audio_url_check;
alter table public.event_settings add constraint event_settings_audio_url_check check (audio_url is null or char_length(audio_url) <= 1000);

-- 3. Enable ON UPDATE CASCADE on foreign keys so admin token regeneration works cleanly
do $$
declare
  fk record;
begin
  for fk in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'invitation_events'
      and c.contype = 'f'
  loop
    execute format('alter table public.invitation_events drop constraint %I', fk.conname);
  end loop;

  for fk in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'invite_limits'
      and c.contype = 'f'
  loop
    execute format('alter table public.invite_limits drop constraint %I', fk.conname);
  end loop;
end $$;

alter table public.invitation_events
  add constraint invitation_events_token_fkey
  foreign key (token) references public.guests(token)
  on update cascade on delete cascade;

alter table public.invite_limits
  add constraint invite_limits_token_fkey
  foreign key (token) references public.guests(token)
  on update cascade on delete cascade;

-- 4. Additional indexes for admin filters, stats, and invitation lookups
create index if not exists guests_category_idx on public.guests (category);
create index if not exists guests_opened_at_idx on public.guests (opened_at);
create index if not exists guests_active_token_idx on public.guests (token) where revoked_at is null;
create index if not exists invitation_events_type_created_idx on public.invitation_events (event_type, created_at desc);

-- 5. Keep updated_at current on updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists guests_set_updated_at on public.guests;
create trigger guests_set_updated_at
before update on public.guests
for each row execute function public.set_updated_at();

drop trigger if exists event_settings_set_updated_at on public.event_settings;
create trigger event_settings_set_updated_at
before update on public.event_settings
for each row execute function public.set_updated_at();

-- 6. Strict RLS, privilege revocation, and explicit deny-all policies for client roles
-- All application reads/writes happen server-side via Next.js API routes using service_role.
alter table public.guests enable row level security;
alter table public.event_settings enable row level security;
alter table public.invitation_events enable row level security;
alter table public.invite_limits enable row level security;

revoke all on public.guests, public.event_settings, public.invitation_events, public.invite_limits from public, anon, authenticated;
grant all on public.guests, public.event_settings, public.invitation_events, public.invite_limits to service_role;
grant usage, select on all sequences in schema public to service_role;

drop policy if exists "deny_anon_authenticated_guests" on public.guests;
create policy "deny_anon_authenticated_guests" on public.guests
  for all to anon, authenticated using (false) with check (false);

drop policy if exists "deny_anon_authenticated_event_settings" on public.event_settings;
create policy "deny_anon_authenticated_event_settings" on public.event_settings
  for all to anon, authenticated using (false) with check (false);

drop policy if exists "deny_anon_authenticated_invitation_events" on public.invitation_events;
create policy "deny_anon_authenticated_invitation_events" on public.invitation_events
  for all to anon, authenticated using (false) with check (false);

drop policy if exists "deny_anon_authenticated_invite_limits" on public.invite_limits;
create policy "deny_anon_authenticated_invite_limits" on public.invite_limits
  for all to anon, authenticated using (false) with check (false);

-- 7. Ensure rate-limit function is restricted to service_role only
revoke all on function public.consume_invite_limit(uuid) from public, anon, authenticated;
grant execute on function public.consume_invite_limit(uuid) to service_role;
