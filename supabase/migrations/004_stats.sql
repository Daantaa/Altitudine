begin;
create function public.metrics() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date:=timezone('Europe/Chisinau',now())::date;
begin
if not public.is_admin() then raise exception 'denied';end if;
return jsonb_build_object(
 'customers',(select count(*) from public.profiles where role='customer'),
 'fleet',(select count(*) from public.drones),
 'enabled',(select count(*) from public.drones where is_active),
 'counts',(select jsonb_object_agg(status,c) from (select status,count(*) c from public.rentals group by status)t),
 'value',(select coalesce(sum(total_price_mdl),0)::text from public.rentals where status='completed'),
 'days',(select jsonb_agg(jsonb_build_object('day',to_char(today-i,'DD.MM'),'requests',
 (select count(*) from public.rentals where created_at >= ((today-i)::timestamp at time zone 'Europe/Chisinau') and created_at < ((today-i+1)::timestamp at time zone 'Europe/Chisinau'))) order by i desc) from generate_series(0,13)i),
 'out',(select count(*) from public.rentals where status='active'));
end $$;
revoke execute on function public.metrics() from public,anon;
grant execute on function public.metrics() to authenticated;
commit;