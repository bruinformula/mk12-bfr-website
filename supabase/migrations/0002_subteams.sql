create table public.subteams (
    id text primary key,
    blurb text not null check (char_length(blurb) between 1 and 200),
    makes text not null default '' check (char_length(makes) <= 120),
    organized text not null default '' check (char_length(organized) <= 400)
);

create table public.subteam_history (
    id bigint generated always as identity primary key,
    subteam text not null references public.subteams (id),
    blurb text not null,
    makes text not null,
    organized text not null,
    edited_by text not null,
    edited_at timestamptz not null default now()
);

alter table public.subteams enable row level security;
alter table public.subteam_history enable row level security;

revoke all on public.subteams, public.subteam_history from anon, authenticated;
grant select on public.subteams to anon, authenticated;
grant update (blurb, makes, organized) on public.subteams to authenticated;
grant select on public.subteam_history to authenticated;

create policy "Anyone can read" on public.subteams for select to anon, authenticated using (true);
create policy "Edit your own subteam" on public.subteams 
    for update to authenticated using (exists (
        select 1 from public.people p 
        where p.email = lower((select auth.jwt()) ->> 'email')
         and (p.role = 'director' or p.subteam = subteams.id)
));

create policy "Read your own history" on public.subteam_history
    for select to authenticated using (exists (
        select 1 from public.people p 
        where p.email = lower((select auth.jwt()) ->> 'email')
         and (p.role = 'director' or p.subteam = subteam_history.subteam)
));

create function public.log_subteam() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    insert into public.subteam_history (subteam, blurb, makes, organized, edited_by)
    values (new.id, new.blurb, new.makes, new.organized,
            coalesce(auth.jwt() ->> 'email', 'dashboard'));
    return null;
end;
$$;

create trigger log_subteam after insert or update on public.subteams
    for each row execute function public.log_subteam();