
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Replace broad select policy on storage.objects with a no-op: bucket is public so files served via public URL still work.
drop policy if exists "Pin images public read" on storage.objects;
