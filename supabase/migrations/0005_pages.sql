-- 1. Committee heads can do everything directors can.
alter table public.people drop constraint people_role_check;
alter table public.people drop constraint people_check;
alter table public.people
  add constraint people_role_check
    check (role in ('director', 'committee_head', 'lead', 're')),
  add constraint people_subteam_check
    check ((role in ('director', 'committee_head')) = (subteam is null));

-- The rules that already use this function follow its new name.
alter function private.is_director() rename to can_edit_all;
create or replace function private.can_edit_all() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.people
    where email = lower(auth.jwt() ->> 'email')
      and role in ('director', 'committee_head')
  );
$$;

create function private.can_edit(page text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.people
    where email = lower(auth.jwt() ->> 'email')
      and (role in ('director', 'committee_head') or subteam = page)
  );
$$;

alter policy "Edit your own subteam" on public.subteams
  using (private.can_edit(id));
alter policy "Read your own history" on public.subteam_history
  using (private.can_edit(subteam));

-- 2. Limits, so text can't break the layout.
create function private.fits(value jsonb, longest int) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    jsonb_typeof(value) = 'string'
    and char_length(value #>> '{}') <= longest, false);
$$;

create function private.page_fits(content jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    octet_length(content::text) < 20000
    and private.fits(content -> 'blurb', 200)
    and private.fits(content -> 'makes', 120)
    and private.fits(content -> 'organized', 400)
    and jsonb_array_length(content -> 'parts') <= 6
    and jsonb_array_length(content -> 'steps') in (0, 3)
    and jsonb_array_length(content -> 'friends') <= 8
    and not exists (
      select 1 from jsonb_array_elements(content -> 'parts') x
      where not (private.fits(x -> 'name', 40)
        and private.fits(x -> 'text', 140)))
    and not exists (
      select 1 from jsonb_array_elements(content -> 'steps') x
      where not (private.fits(x -> 'title', 30)
        and private.fits(x -> 'text', 160)))
    and not exists (
      select 1 from jsonb_array_elements(content -> 'friends') x
      where not (private.fits(x -> 'team', 40)
        and private.fits(x -> 'text', 140))),
    false);
$$;

-- 3. The published words, every past version, and up to 3 drafts.
create table public.pages (
  id      text primary key,
  content jsonb not null check (private.page_fits(content)),
  version int not null default 1
);

create table public.page_history (
  page         text not null references public.pages (id),
  version      int not null,
  content      jsonb not null,
  published_by text not null,
  published_at timestamptz not null default now(),
  primary key (page, version)
);

create table public.drafts (
  page     text not null references public.pages (id),
  slot     int not null check (slot between 1 and 3),
  content  jsonb not null check (private.page_fits(content)),
  -- The published version this draft started from.
  based_on int not null,
  saved_by text not null default '',
  saved_at timestamptz not null default now(),
  primary key (page, slot)
);

alter table public.pages enable row level security;
alter table public.page_history enable row level security;
alter table public.drafts enable row level security;

revoke all on public.pages, public.page_history, public.drafts
  from anon, authenticated;
grant select on public.pages to anon, authenticated;
grant select on public.page_history to authenticated;
grant select, insert, update, delete on public.drafts to authenticated;

create policy "Anyone can read" on public.pages
  for select to anon, authenticated using (true);
create policy "Editors read history" on public.page_history
  for select to authenticated using (private.can_edit(page));
create policy "Editors use drafts" on public.drafts
  for all to authenticated
  using (private.can_edit(page)) with check (private.can_edit(page));

-- The database signs each draft, so nobody can sign as someone else.
create function private.sign_draft() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.saved_by := coalesce(auth.jwt() ->> 'email', 'dashboard');
  new.saved_at := now();
  return new;
end;
$$;
create trigger sign_draft before insert or update on public.drafts
  for each row execute function private.sign_draft();

-- 4. The only way to publish.
create function public.publish_page(
  page_id text, new_content jsonb, from_version int
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  new_version int;
begin
  if not private.can_edit(page_id) then
    raise exception 'You can''t edit this page.' using errcode = '42501';
  end if;
  if trim(coalesce(new_content ->> 'blurb', '')) = '' then
    raise exception 'The description can''t be empty.';
  end if;

  update public.pages
    set content = new_content, version = version + 1
    where id = page_id and version = from_version
    returning version into new_version;
  if new_version is null then
    raise exception 'Someone else published this page first.'
      using errcode = 'PT409';
  end if;

  insert into public.page_history (page, version, content, published_by)
  values (page_id, new_version, new_content,
    coalesce(auth.jwt() ->> 'email', 'dashboard'));
  return new_version;
end;
$$;
revoke execute on function public.publish_page(text, jsonb, int)
  from public, anon;
grant execute on function public.publish_page(text, jsonb, int)
  to authenticated;
