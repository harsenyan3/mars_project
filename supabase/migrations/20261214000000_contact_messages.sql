-- Contact form messages, written only by the site's server (api/contact.ts) with the secret key.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.contact_messages (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null,
  email         text not null,
  phone         text not null,
  message       text not null,
  ip_hash       text not null,          -- sha256 of the sender's IP + a salt; raw IPs are never stored
  notified      boolean not null default false,  -- band email sent through Resend
  auto_replied  boolean not null default false,  -- auto-reply sent through the band Gmail
  error         text                              -- last delivery failure, if any
);

-- Rate limit lookups: recent rows per sender
create index if not exists contact_messages_ip_recent on public.contact_messages (ip_hash, created_at desc);

-- Row Level Security on with no policies: the public (anon/publishable) key can't read or write.
-- Only the server's secret key, which bypasses RLS, can.
alter table public.contact_messages enable row level security;
