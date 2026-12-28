create table public.people (
    email text primary key check (email = lower(email)),
    name text not null,
    role text not null check (role in ('director', 'lead', 're')),
    subteam text,
    check ((role = 'director') = (subteam is null))
);

alter table public.people enable row level security;

revoke all on public.people from anon, authenticated;
grant select on public.people to authenticated;

create policy "Read your own row" on public.people
    for select to authenticated
    using (email = lower((select auth.jwt()) ->> 'email'));