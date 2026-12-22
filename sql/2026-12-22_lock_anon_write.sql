-- 2026-12-22: 로그인하지 않은 사용자(anon)의 쓰기·삭제 차단
--
-- 아래 9개 표는 RLS가 꺼져 있고 anon에 모든 권한이 있었다. anon 키는 화면 코드에 공개돼 있다.
-- 적용 후: 읽기는 전과 같다(pricing-view.html·html-codes.html 보기 유지). 쓰기는 통합관리자 계정(is_energuard_admin())만 된다.
-- html-codes.html 저장은 같은 브라우저에서 통합관리자에 로그인해 있어야 한다.
--
-- ※ sql/hankook_pricing_tables.sql · pricing_danpum_codes.sql · pricing_grade_links.sql 을 다시 실행하면
--   RLS가 꺼지고 권한이 다시 열릴 수 있다. 다시 실행했다면 이 파일도 다시 실행한다.

begin;

do $$
declare
  t text;
begin
  foreach t in array array[
    'hk_settings', 'hk_products', 'hk_channel_products', 'hk_channel_items', 'hk_history',
    'pricing_product_codes', 'pricing_grade_links', 'pricing_danpum_codes', 'competitor_price_scans'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_energuard_admin()) with check (public.is_energuard_admin())', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select on public.%I to anon', t);
  end loop;
end $$;

commit;

-- 되돌리기(적용 전 상태: RLS 꺼짐, anon 전체 권한). 문제가 생겼을 때만 아래 주석을 풀어 실행한다.
-- do $$
-- declare
--   t text;
-- begin
--   foreach t in array array[
--     'hk_settings', 'hk_products', 'hk_channel_products', 'hk_channel_items', 'hk_history',
--     'pricing_product_codes', 'pricing_grade_links', 'pricing_danpum_codes', 'competitor_price_scans'
--   ] loop
--     execute format('drop policy if exists "public read" on public.%I', t);
--     execute format('drop policy if exists "admin write" on public.%I', t);
--     execute format('alter table public.%I disable row level security', t);
--     execute format('grant all on public.%I to anon', t);
--   end loop;
-- end $$;
