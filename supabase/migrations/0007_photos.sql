-- 1. Where the photos are kept. Anyone with a photo's link can open it.
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos', 'photos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png']);

-- Upload only into the folder of a page you can edit: software/<random>.webp
-- Nobody can replace, delete or list photos from the website,
-- because drafts and older versions may still use them.
create policy "Editors add photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^[a-z-]+/[0-9a-f-]{36}[.](webp|jpg|png)$'
    and split_part(name, '/', 1) in (select id from public.pages)
    and private.can_edit(split_part(name, '/', 1))
  );

-- 2. A photo is a file in that bucket and a description. Having none is fine.
create function private.photo_fits(photo jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select photo is null or coalesce(
    private.fits(photo -> 'src', 100)
    and photo ->> 'src' ~ '^[a-z-]+/[0-9a-f-]{36}[.](webp|jpg|png)$'
    and private.fits(photo -> 'alt', 200)
    and trim(photo ->> 'alt') <> '',
    false);
$$;

-- 3. Pages can now have a main photo, a photo for each step,
--    and up to 6 people. The other limits are the same as before.
create or replace function private.page_fits(content jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    octet_length(content::text) < 40000
    and private.fits(content -> 'blurb', 200)
    and private.fits(content -> 'makes', 120)
    and private.fits(content -> 'organized', 400)
    and private.photo_fits(content -> 'photo')
    and jsonb_array_length(content -> 'parts') <= 6
    and jsonb_array_length(content -> 'steps') in (0, 3)
    and jsonb_array_length(content -> 'friends') <= 8
    and jsonb_array_length(coalesce(content -> 'leads', '[]')) <= 6
    and not exists (
      select 1 from jsonb_array_elements(content -> 'parts') x
      where not (private.fits(x -> 'name', 40)
        and private.fits(x -> 'text', 140)))
    and not exists (
      select 1 from jsonb_array_elements(content -> 'steps') x
      where not (private.fits(x -> 'title', 30)
        and private.fits(x -> 'text', 160)
        and private.photo_fits(x -> 'photo')))
    and not exists (
      select 1 from jsonb_array_elements(content -> 'friends') x
      where not (private.fits(x -> 'team', 40)
        and private.fits(x -> 'text', 140)))
    and not exists (
      select 1 from jsonb_array_elements(coalesce(content -> 'leads', '[]')) x
      where not (private.fits(x -> 'name', 60)
        and private.fits(x -> 'role', 40)
        and private.photo_fits(x -> 'photo'))),
    false);
$$;
