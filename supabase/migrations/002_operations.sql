begin;
create function public.available(d uuid,s timestamptz,e timestamptz) returns boolean language sql stable security definer set search_path='' as $$
select exists(select from public.drones where id=d and is_active and s>now() and e>s and isfinite(e))
and not exists(select from public.rentals where drone_id=d and status in ('pending','confirmed','active') and start_at<e and end_at>s)
$$;
create function public.book(d uuid,l uuid,s timestamptz,e timestamptz,rate numeric) returns uuid language plpgsql security definer set search_path='' as $$
declare item public.drones; point public.locations; result uuid; u uuid:=auth.uid();
begin
 if not exists(select from public.profiles where id=u and role='customer') then raise exception 'denied';end if;
 select * into item from public.drones where id=d and is_active for share;
 select * into point from public.locations where id=l and is_active and is_permitted for share;
 if item.id is null or point.id is null then raise exception 'unavailable';end if;
 if item.hourly_price_mdl is distinct from rate then raise exception 'rate';end if;
 if s<=clock_timestamp() or e<=s or not isfinite(e) then raise exception 'interval';end if;
 insert into public.rentals(customer_id,drone_id,location_id,start_at,end_at,hourly_price_mdl_snapshot,total_price_mdl,model,pickup)
 values(u,d,l,s,e,item.hourly_price_mdl,round(extract(epoch from e-s)*item.hourly_price_mdl/3600,2),item.model,concat_ws(', ',point.name,point.city,point.address)) returning id into result;
 insert into public.rental_status_history(rental_id,new_status,changed_by) values(result,'pending',u);
 return result;
end $$;
create function public.inspect(r uuid,b boolean,p boolean,g boolean,n text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'denied';end if;
 perform from public.rentals where id=r and status='confirmed' for update;
 if not found then raise exception 'state';end if;
 insert into public.flight_checklists(rental_id,battery_ok,propellers_ok,gps_ok,notes,inspected_at,inspected_by)
 values(r,b,p,g,left(n,1200),clock_timestamp(),auth.uid())
 on conflict(rental_id) do update set battery_ok=b,propellers_ok=p,gps_ok=g,notes=excluded.notes,inspected_at=excluded.inspected_at,inspected_by=excluded.inspected_by;
 insert into public.inspection_log(rental_id,record) select r,to_jsonb(c) from public.flight_checklists c where rental_id=r;
end $$;
create function public.passed(r uuid) returns boolean language sql stable security definer set search_path='' as $$
select c.battery_ok and c.propellers_ok and c.gps_ok from public.flight_checklists c join public.rentals a on a.id=c.rental_id where a.id=r and (a.customer_id=auth.uid() or public.is_admin())
$$;
create function public.transition(r uuid,target public.stage,n text) returns void language plpgsql security definer set search_path='' as $$
declare a public.rentals; u uuid:=auth.uid();
begin
 select * into a from public.rentals where id=r and (customer_id=u or public.is_admin()) for update;
 if not found or u is null then raise exception 'denied';end if;
 if not public.is_admin() and (target<>'cancelled' or a.start_at<=clock_timestamp()) then raise exception 'denied';end if;
 if target is null or not ((a.status='pending' and target in ('confirmed','cancelled','rejected')) or
 (a.status='confirmed' and target in ('active','cancelled')) or (a.status='active' and target='completed')) then raise exception 'state';end if;
 if target in ('cancelled','rejected') and coalesce(n,'') !~ '[^[:space:]]' then raise exception 'reason';end if;
 if target in ('active','confirmed') then
 perform from public.drones where id=a.drone_id and is_active for update;
 if not found then raise exception 'unavailable';end if;
 perform from public.locations where id=a.location_id and is_active and is_permitted for share;
 if not found then raise exception 'unavailable';end if;
 end if;
 if target='active' then
 if not coalesce(public.passed(r),false) then raise exception 'inspection';end if;
 if clock_timestamp()<a.start_at or clock_timestamp()>=a.end_at then raise exception 'window';end if;
 if exists(select from public.rentals where drone_id=a.drone_id and status='active') then raise exception 'handover';end if;
 end if;
 update public.rentals set status=target where id=r;
 insert into public.rental_status_history(rental_id,previous_status,new_status,changed_by,reason) values(r,a.status,target,u,left(n,600));
end $$;
revoke execute on function public.book(uuid,uuid,timestamptz,timestamptz,numeric),public.inspect(uuid,boolean,boolean,boolean,text),public.passed(uuid),public.transition(uuid,public.stage,text),public.available(uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.available(uuid,timestamptz,timestamptz) to anon,authenticated;
grant execute on function public.book(uuid,uuid,timestamptz,timestamptz,numeric),public.inspect(uuid,boolean,boolean,boolean,text),public.passed(uuid),public.transition(uuid,public.stage,text) to authenticated;
commit;