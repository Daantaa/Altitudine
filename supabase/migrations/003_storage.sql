begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('drone-images','drone-images',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy fleet_assets on storage.objects for all to authenticated
 using(bucket_id='drone-images' and public.is_admin())
 with check(bucket_id='drone-images' and public.is_admin() and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' and exists(select from public.drones where id::text=split_part(storage.objects.name,'/',1)));
commit;