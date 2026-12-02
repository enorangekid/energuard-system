-- 2026-12-02 아이소핑크 특호 230T~300T 상품을 스토어/단가표에서 지운 뒤에도 가격검사 목록(product_mapping)에 남아 있어
-- 검사가 "수집 실패"로 멈추는 문제 정리용. 코드는 sql/pricing_seed_isopink_codes.sql의 특호 단품 230~300T 8개다.
-- Supabase SQL Editor에서 1번(조회)으로 지울 행을 먼저 확인하고, 맞으면 2번(삭제)을 실행한다.

-- 1) 조회 — 8행 이하로 나와야 한다(없는 코드는 안 나옴). 두께·등급이 230~300T 특호가 맞는지 본다.
select product_id, product_type, grade_id, thickness
from public.product_mapping
where product_id::text in (
  '10310626366',  -- 230T
  '11292422519',  -- 240T
  '11292426358',  -- 250T
  '11311408861',  -- 260T
  '11311410355',  -- 270T
  '11311411664',  -- 280T
  '11311412668',  -- 290T
  '11311413570'   -- 300T
)
order by thickness;

-- 2) 삭제 — 위 조회 결과가 맞을 때만 실행한다.
begin;

delete from public.product_mapping
where product_id::text in (
  '10310626366',
  '11292422519',
  '11292426358',
  '11311408861',
  '11311410355',
  '11311411664',
  '11311412668',
  '11311413570'
)
returning *;

commit;
