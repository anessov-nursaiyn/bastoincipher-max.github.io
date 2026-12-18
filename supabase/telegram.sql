-- Bastion Cipher · Telegram notifications (run once in Supabase → SQL Editor)
create table if not exists public.tg_links (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  code       text unique,
  chat_id    bigint unique,
  tg_name    text,
  prefs      jsonb not null default '{}'::jsonb,
  state      jsonb not null default '{}'::jsonb,
  linked_at  timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.tg_links enable row level security;
drop policy if exists tg_own_select on public.tg_links;
drop policy if exists tg_own_insert on public.tg_links;
drop policy if exists tg_own_update on public.tg_links;
drop policy if exists tg_own_delete on public.tg_links;
create policy tg_own_select on public.tg_links for select to authenticated using (user_id = auth.uid());
create policy tg_own_insert on public.tg_links for insert to authenticated with check (user_id = auth.uid());
create policy tg_own_update on public.tg_links for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tg_own_delete on public.tg_links for delete to authenticated using (user_id = auth.uid());
-- the site may only write the link code and the toggles; chat_id is written by the bot only
revoke all on public.tg_links from anon, authenticated;
grant select, delete on public.tg_links to authenticated;
grant insert (code, prefs, updated_at) on public.tg_links to authenticated;
grant update (code, prefs, updated_at) on public.tg_links to authenticated;
-- new Supabase projects don't auto-grant new tables to service_role (the bot uses it)
grant select, insert, update, delete on public.tg_links to service_role;
grant select on public.docs to service_role;
