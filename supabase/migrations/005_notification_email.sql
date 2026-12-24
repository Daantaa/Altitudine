begin;
-- Optional recipient lookup for transactional mail. No email mirror.
create or replace function public.rental_recipient(r uuid)
returns text language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_admin() then raise exception 'denied'; end if;
 return (select u.email from public.rentals a join auth.users u on u.id=a.customer_id
   where a.id=r and u.email_confirmed_at is not null and exists(
    select 1 from public.rental_status_history h where h.rental_id=r and h.changed_by=auth.uid() and h.new_status=a.status));
end $$;
revoke all on function public.rental_recipient(uuid) from public,anon,authenticated;
grant execute on function public.rental_recipient(uuid) to authenticated;
create index if not exists rental_feed_time on public.rental_status_history(changed_at desc);
commit;