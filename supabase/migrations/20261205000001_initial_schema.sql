-- Baseline schema for The Next Chapter (matches initial schema.sql)

create table if not exists public.guests (
  token uuid primary key,
  name text not null check (char_length(name) between 1 and 100),
  category text not null default 'friend' check (category in ('friend','close_friend','family','teacher','colleague')),
  salutation text check (char_length(salutation) <= 120),
  message text check (char_length(message) <= 3000),
  status text check (status in ('yes','maybe','no')),
  wish text check (char_length(wish) <= 1000),
  opened_at timestamptz,
  last_opened_at timestamptz,
  responded_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists guests_created_at_idx on public.guests (created_at desc);
create index if not exists guests_status_idx on public.guests (status);

create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  date date not null default '2026-12-20',
  time time,
  venue text,
  address text,
  map_url text,
  audio_url text,
  updated_at timestamptz not null default now()
);

insert into public.event_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.invitation_events (
  id bigint generated always as identity primary key,
  token uuid not null references public.guests(token) on delete cascade,
  event_type text not null check (event_type in ('opened','responded')),
  created_at timestamptz not null default now()
);

create index if not exists invitation_events_token_idx on public.invitation_events(token, created_at desc);

alter table public.guests enable row level security;
alter table public.event_settings enable row level security;
alter table public.invitation_events enable row level security;

revoke all on public.guests, public.event_settings, public.invitation_events from anon, authenticated;

alter table public.guests add column if not exists category text not null default 'friend';
alter table public.guests add column if not exists salutation text;
alter table public.guests add column if not exists message text;
alter table public.guests add column if not exists last_opened_at timestamptz;
alter table public.guests add column if not exists responded_at timestamptz;
alter table public.guests add column if not exists expires_at timestamptz;
alter table public.guests add column if not exists revoked_at timestamptz;
alter table public.guests drop constraint if exists guests_status_check;
alter table public.guests add constraint guests_status_check check (status in ('yes','maybe','no'));

create table if not exists public.invite_limits (
  token uuid primary key references public.guests(token) on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 0
);

alter table public.invite_limits enable row level security;
revoke all on public.invite_limits from anon, authenticated;

create or replace function public.consume_invite_limit(p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare current_attempts integer;
begin
  insert into public.invite_limits(token, window_start, attempts)
  values (p_token, now(), 1)
  on conflict (token) do update set
    attempts = case when invite_limits.window_start < now() - interval '1 hour' then 1 else invite_limits.attempts + 1 end,
    window_start = case when invite_limits.window_start < now() - interval '1 hour' then now() else invite_limits.window_start end
  returning attempts into current_attempts;
  return current_attempts <= 6;
end $$;

revoke all on function public.consume_invite_limit(uuid) from public, anon, authenticated;
grant execute on function public.consume_invite_limit(uuid) to service_role;
