begin;
create extension if not exists btree_gist;
create type public.stage as enum ('pending','confirmed','active','completed','cancelled','rejected');
create table public.profiles(
 id uuid primary key references auth.users on delete restrict,
 first_name text not null check(length(trim(first_name)) between 1 and 80),
 last_name text not null check(length(trim(last_name)) between 1 and 80),
 phone text not null check(phone ~ '^\+373([23567][0-9]|[89]0)[0-9]{6}$'),
 birth_date date not null check(isfinite(birth_date)),
 role text not null default 'customer' check(role in ('customer','admin')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.drones(id uuid primary key default gen_random_uuid(),model text not null check(trim(model)<>''),
 description text not null check(trim(description)<>''),category text not null check(trim(category)<>''),
 autonomy_minutes int not null check(autonomy_minutes>0),
 weight_kg numeric(8,3) not null check(weight_kg>0 and weight_kg<'Infinity'),
 hourly_price_mdl numeric(10,2) not null check(hourly_price_mdl>0 and hourly_price_mdl<'Infinity'),
 is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.drone_images(id uuid primary key default gen_random_uuid(), drone_id uuid not null references public.drones,
 storage_path text not null unique check(storage_path ~ ('^'||drone_id||'/[a-f0-9-]{36}\.(jpg|png|webp)$')),
 alt_text text not null check(trim(alt_text)<>''),sort_order int not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index images_order on public.drone_images(drone_id,sort_order);
create table public.locations(id uuid primary key default gen_random_uuid(),name text not null check(trim(name)<>''),city text not null check(trim(city)<>''),address text not null check(trim(address)<>''),
 is_active boolean not null default true,is_permitted boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.rentals(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles,
 drone_id uuid not null references public.drones,location_id uuid not null references public.locations,
 start_at timestamptz not null,end_at timestamptz not null,
 check(isfinite(start_at) and isfinite(end_at) and end_at>start_at),
 status public.stage not null default 'pending',
 hourly_price_mdl_snapshot numeric(10,2) not null check(hourly_price_mdl_snapshot>0),
 total_price_mdl numeric(22,2) not null check(total_price_mdl>=0),
 model text not null, pickup text not null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint no_overlap exclude using gist(drone_id with =, tstzrange(start_at,end_at,'[)') with &&)
 where(status in ('pending','confirmed','active')));
create unique index one_handover on public.rentals(drone_id) where status='active';
create index customer_period on public.rentals(customer_id,start_at);
create index rental_queue on public.rentals(status,created_at);
create index location_rentals on public.rentals(location_id);
create table public.flight_checklists(id uuid primary key default gen_random_uuid(),rental_id uuid not null unique references public.rentals,
 battery_ok boolean not null,propellers_ok boolean not null,gps_ok boolean not null,notes text,
 inspected_at timestamptz not null, inspected_by uuid not null references public.profiles,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.inspection_log(id uuid primary key default gen_random_uuid(),rental_id uuid not null references public.rentals, record jsonb not null);
create index inspection_rental on public.inspection_log(rental_id);
create table public.rental_status_history(id uuid primary key default gen_random_uuid(),rental_id uuid not null references public.rentals,
 previous_status public.stage,new_status public.stage not null,changed_by uuid not null references public.profiles,
 changed_at timestamptz not null default clock_timestamp(),reason text);
create index history_rental on public.rental_status_history(rental_id,changed_at);
create function public.touch_row() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=clock_timestamp();return new;end $$;
create function public.check_age() returns trigger language plpgsql set search_path='' as $$
begin
 if new.birth_date > (timezone('Europe/Chisinau',now())::date-interval '18 years')::date then raise exception 'age';end if;
 return new;
end $$;
create trigger adult before insert or update on public.profiles for each row execute function public.check_age();
create function public.signup_profile() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb:=new.raw_user_meta_data;
begin
 insert into public.profiles(id,first_name,last_name,phone,birth_date)
 values(new.id,trim(m->>'first_name'),trim(m->>'last_name'),m->>'phone',(m->>'birth_date')::date);
 return new;
end $$;
create trigger signup after insert on auth.users for each row execute function public.signup_profile();
create function public.is_admin() returns boolean stable language sql security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid() and role='admin')
$$;
alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
grant select on public.profiles to authenticated;
create policy admin_all on public.profiles to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.profiles for each row execute function public.touch_row();
alter table public.drones enable row level security;
revoke all on public.drones from public,anon,authenticated;
grant select on public.drones to authenticated;
create policy admin_all on public.drones to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.drones for each row execute function public.touch_row();
alter table public.locations enable row level security;
revoke all on public.locations from public,anon,authenticated;
grant select on public.locations to authenticated;
create policy admin_all on public.locations to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.locations for each row execute function public.touch_row();
alter table public.drone_images enable row level security;
revoke all on public.drone_images from public,anon,authenticated;
grant select on public.drone_images to authenticated;
create policy admin_all on public.drone_images to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.drone_images for each row execute function public.touch_row();
alter table public.rentals enable row level security;
revoke all on public.rentals from public,anon,authenticated;
grant select on public.rentals to authenticated;
create policy admin_all on public.rentals to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.rentals for each row execute function public.touch_row();
alter table public.flight_checklists enable row level security;
revoke all on public.flight_checklists from public,anon,authenticated;
grant select on public.flight_checklists to authenticated;
create policy admin_all on public.flight_checklists to authenticated using(public.is_admin()) with check(public.is_admin());
create trigger modified before update on public.flight_checklists for each row execute function public.touch_row();
alter table public.inspection_log enable row level security;
revoke all on public.inspection_log from public,anon,authenticated;
grant select on public.inspection_log to authenticated;
create policy admin_all on public.inspection_log to authenticated using(public.is_admin()) with check(public.is_admin());

alter table public.rental_status_history enable row level security;
revoke all on public.rental_status_history from public,anon,authenticated;
grant select on public.rental_status_history to authenticated;
create policy admin_all on public.rental_status_history to authenticated using(public.is_admin()) with check(public.is_admin());

grant select on public.drones,public.locations,public.drone_images to anon;
grant insert,update on public.drones,public.locations,public.drone_images to authenticated;
grant delete on public.drone_images to authenticated;
grant update(first_name,last_name,birth_date,phone) on public.profiles to authenticated;
create policy own on public.profiles for select to authenticated using(id=auth.uid());
create policy edit on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy catalog on public.drones for select using(is_active);
create policy points on public.locations for select using(is_active and is_permitted);
create policy gallery on public.drone_images for select using(exists(select from public.drones d where d.id=drone_id and d.is_active));
create policy own on public.rentals for select to authenticated using(customer_id=auth.uid());
create policy own on public.rental_status_history for select to authenticated using(exists(select from public.rentals r where r.id=rental_id and r.customer_id=auth.uid()));
revoke execute on function public.signup_profile(),public.touch_row(),public.check_age(),public.is_admin() from public,anon,authenticated;
grant execute on function public.is_admin() to authenticated;
commit;