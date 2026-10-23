-- Guestbook for the Play page (assets/js/guestbook.js).
-- Paste this whole file into Supabase → SQL Editor → New query, and click Run. Safe to run again.
--
-- How it's locked down:
--  * Visitors can only READ the public columns of stamps that aren't hidden.
--  * They can't write to the table directly. Adding goes through add_stamp(), which checks every field,
--    runs a word filter, and allows one stamp per visitor (by IP) every 10 minutes.
--  * add_stamp() returns a private key that only that browser keeps; remove_stamp() needs it.
--    Only a hash of the key is stored.
--  * To hide or delete a stamp yourself: Table Editor → guestbook_stamps → set hidden = true, or delete the row.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.guestbook_stamps (
  id uuid primary key default gen_random_uuid(),
  no bigint generated always as identity,
  name text not null default '' check (char_length(name) <= 24),
  place text not null default '' check (char_length(place) <= 32),
  icon text not null check (icon in ('cat','boba','yarn','coffee','plant','camera','plane','flower','sun','heart','star','ramen')),
  paper text not null check (paper in ('butter','blush','mint','sky','lilac','sand')),
  created_at timestamptz not null default now(),
  hidden boolean not null default false,
  key_hash text not null,
  ip_hash text
);
create index if not exists guestbook_stamps_created_idx on public.guestbook_stamps (created_at desc);
create index if not exists guestbook_stamps_ip_idx on public.guestbook_stamps (ip_hash, created_at desc);

alter table public.guestbook_stamps enable row level security;

-- Reading: public columns only, visible stamps only.
revoke all on public.guestbook_stamps from anon, authenticated;
grant select (id, no, name, place, icon, paper, created_at) on public.guestbook_stamps to anon, authenticated;
drop policy if exists "Anyone can see visible stamps" on public.guestbook_stamps;
create policy "Anyone can see visible stamps" on public.guestbook_stamps
  for select to anon, authenticated using (not hidden);

-- Text check shared by add_stamp(): no links, no blocked words (also catches l33t spellings).
create or replace function public.guestbook_text_ok(t text) returns boolean
language sql immutable as $$
  select t !~* '(https?:|www\.|\.(com|net|org|io|xyz|ru)\M)'
     and translate(regexp_replace(lower(t), '[^a-z0-9$]', '', 'g'), '01345$', 'oieass')
         !~ '(fuck|shit|bitch|cunt|dick|cock|pussy|asshole|bastard|slut|whore|nigg|fag|retard|rape|nazi|porn|sex)'
$$;

create or replace function public.add_stamp(p_name text, p_place text, p_icon text, p_paper text)
returns table (id uuid, no bigint, name text, place text, icon text, paper text, created_at timestamptz, key text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_name text := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 24);
  v_place text := left(btrim(regexp_replace(coalesce(p_place, ''), '\s+', ' ', 'g')), 32);
  v_key text := encode(gen_random_bytes(18), 'hex');
  v_ip text := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  v_ip_hash text := case when v_ip = '' then null else encode(digest(v_ip || 'guestbook', 'sha256'), 'hex') end;
begin
  if not (public.guestbook_text_ok(v_name) and public.guestbook_text_ok(v_place)) then
    raise exception 'not_friendly' using errcode = 'P0001';
  end if;
  if v_ip_hash is not null and exists (
    select 1 from public.guestbook_stamps s where s.ip_hash = v_ip_hash and s.created_at > now() - interval '10 minutes'
  ) then
    raise exception 'too_soon' using errcode = 'P0001';
  end if;
  -- A gentle global brake in case something goes wrong: at most 60 new stamps an hour.
  if (select count(*) from public.guestbook_stamps s where s.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'busy' using errcode = 'P0001';
  end if;

  return query
    insert into public.guestbook_stamps as s (name, place, icon, paper, key_hash, ip_hash)
    values (v_name, v_place, p_icon, p_paper, encode(digest(v_key, 'sha256'), 'hex'), v_ip_hash)
    returning s.id, s.no, s.name, s.place, s.icon, s.paper, s.created_at, v_key;
end $$;

create or replace function public.remove_stamp(p_id uuid, p_key text)
returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from public.guestbook_stamps s
   where s.id = p_id and s.key_hash = encode(digest(coalesce(p_key, ''), 'sha256'), 'hex');
  return found;
end $$;

revoke all on function public.add_stamp(text, text, text, text) from public;
revoke all on function public.remove_stamp(uuid, text) from public;
grant execute on function public.add_stamp(text, text, text, text) to anon, authenticated;
grant execute on function public.remove_stamp(uuid, text) to anon, authenticated;
