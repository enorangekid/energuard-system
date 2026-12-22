-- 2026-12-22: 파일 저장소의 로그인 없는(anon) 조회·업로드·삭제 차단, 자료실(archives) 비공개
--
-- 적용 전: archives·images 버킷에 anon 조회·업로드·삭제 정책이 있었고, archives는 public 버킷이었다.
-- 적용 후: 로그인한 계정의 정책은 그대로다. 자료실 화면은 createSignedUrl·download로 열어서 영향 없다.
--         images는 public 버킷으로 남긴다(업무 노트·원고에 넣은 이미지 주소가 계속 보여야 한다).

begin;

drop policy if exists "anon 삭제 허용" on storage.objects;              -- DELETE archives
drop policy if exists "anon 업로드 허용" on storage.objects;            -- INSERT archives
drop policy if exists "anon 조회 허용" on storage.objects;              -- SELECT archives
drop policy if exists "anon 삭제 허용 1ffg0oo_0" on storage.objects;    -- DELETE images
drop policy if exists "anon 삭제 허용 1ffg0oo_1" on storage.objects;    -- SELECT images
drop policy if exists "anon 업로드 허용 1ffg0oo_0" on storage.objects;  -- INSERT images
drop policy if exists "anon 조회 허용 1ffg0oo_0" on storage.objects;    -- SELECT images

update storage.buckets set public = false where id = 'archives';

commit;

-- 되돌리기(문제가 생겼을 때만 주석을 풀어 실행)
-- create policy "anon 삭제 허용" on storage.objects for delete to anon using (bucket_id = 'archives');
-- create policy "anon 업로드 허용" on storage.objects for insert to anon with check (bucket_id = 'archives');
-- create policy "anon 조회 허용" on storage.objects for select to anon using (bucket_id = 'archives');
-- create policy "anon 삭제 허용 1ffg0oo_0" on storage.objects for delete to anon using (bucket_id = 'images');
-- create policy "anon 삭제 허용 1ffg0oo_1" on storage.objects for select to anon using (bucket_id = 'images');
-- create policy "anon 업로드 허용 1ffg0oo_0" on storage.objects for insert to anon with check (bucket_id = 'images');
-- create policy "anon 조회 허용 1ffg0oo_0" on storage.objects for select to anon using (bucket_id = 'images');
-- update storage.buckets set public = true where id = 'archives';
