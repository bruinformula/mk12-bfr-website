-- Publishing a page asks GitHub to run the Deploy workflow, which puts it live.
-- The GitHub token is in Supabase's Vault as github_deploy_token. Never put it here.
create extension if not exists pg_net with schema extensions;

create function private.deploy_site() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  token text;
begin
  select decrypted_secret into token
    from vault.decrypted_secrets where name = 'github_deploy_token';
  if token is null then
    raise warning 'No github_deploy_token in the Vault, so the site was not updated.';
    return null;
  end if;

  -- Sent only once the publish has been saved.
  perform net.http_post(
    url := 'https://api.github.com/repos/bruinformula/mk12-bfr-website/actions/workflows/deploy.yml/dispatches',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || token,
      'Accept', 'application/vnd.github+json',
      'User-Agent', 'bfr-site'
    ),
    body := '{"ref": "main"}'::jsonb
  );
  return null;
exception when others then
  -- A problem here must never stop someone from publishing.
  raise warning 'The site was not updated: %', sqlerrm;
  return null;
end;
$$;
revoke execute on function private.deploy_site() from public, anon, authenticated;

create trigger deploy_site after update on public.pages
  for each row when (new.content is distinct from old.content)
  execute function private.deploy_site();
