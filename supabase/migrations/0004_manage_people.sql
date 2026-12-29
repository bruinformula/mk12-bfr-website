-- Helpers the website can't call directly.
create schema private;
grant usage on schema private to authenticated;

-- A rule on people can't look inside people itself, so this does it.
create function private.is_director() returns boolean
language sql stable security definer set search_path = '' as $$
select exists (
    select 1 from public.people
    where email = lower(auth.jwt() ->> 'email') and role = 'director'
);
$$;
revoke execute on function private.is_director() from public;
grant execute on function private.is_director() to authenticated;

grant insert, delete on public.people to authenticated;

create policy "Directors see everyone" on public.people
for select to authenticated
using ((select private.is_director()));

create policy "Directors add people" on public.people
for insert to authenticated
with check ((select private.is_director()));

-- Not yourself, so there is always a director left.
create policy "Directors remove others" on public.people
for delete to authenticated
using (
    (select private.is_director())
    and email <> lower((select auth.jwt()) ->> 'email')
);