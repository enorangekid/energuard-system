-- 2026-12-04: 준불연 비드법단열재(I-B) 10T~40T는 더 이상 팔지 않아 단가표(js/pricing.js BEAD_JUN_ROWS)에서 뺐다.
-- 앱 가격 DB(app_product_prices)에 남아 있는 해당 8행을 지운다 — 단가표의 "실제 적용"은 행을 만들거나 고치기만 하고 지우지는 않는다.
-- Supabase SQL Editor에서 실행(화면의 anon 키로는 이 테이블 삭제 권한이 없다).
-- 되살리려면 아래 주석의 값으로 insert 한다(백업, 지우기 전 값 — 2026-12-04 조회).
--   공통: product_name='준불연 비드법단열재', sub1='', sub2='', unit='장'
--   id 241 NeoQF_600_1200_10_E 600x1200 10T 4200 / id 242 …_20_E 8100 / id 243 …_30_E 11500 / id 244 …_40_E 13500
--   id 211 NeoQF_900_1800_10_E 900x1800 10T 4200 / id 212 …_20_E 8100 / id 213 …_30_E 11500 / id 214 …_40_E 13500

-- ※ 2026-12-04 Claude가 `supabase db query --remote`로 2·2-2번을 실행 완료(앱 가격 60→52행, 두께 표기 50T~300T 확인).
-- 1) 조회 — 정확히 8행이 나와야 한다.
select id, product_code, product_name, spec, thickness, price
from public.app_product_prices
where product_code in (
  'NeoQF_600_1200_10_E','NeoQF_600_1200_20_E','NeoQF_600_1200_30_E','NeoQF_600_1200_40_E',
  'NeoQF_900_1800_10_E','NeoQF_900_1800_20_E','NeoQF_900_1800_30_E','NeoQF_900_1800_40_E'
)
order by spec, thickness;

-- 2) 삭제 — 위 조회가 8행이고 준불연 비드법단열재가 맞을 때만 실행한다.
begin;

delete from public.app_product_prices
where product_name = '준불연 비드법단열재'
  and product_code in (
    'NeoQF_600_1200_10_E','NeoQF_600_1200_20_E','NeoQF_600_1200_30_E','NeoQF_600_1200_40_E',
    'NeoQF_900_1800_10_E','NeoQF_900_1800_20_E','NeoQF_900_1800_30_E','NeoQF_900_1800_40_E'
  )
returning *;

commit;

-- 2-2) 앱 상품 카드의 두께 표기도 50T부터로 바꾼다(고객 앱 상품 목록·상세에 "10T~300T"로 보이던 글자). 이전 값 '10T~300T'.
update public.app_products
set thickness = '50T~300T'
where id = 4 and name = '준불연 비드법단열재'
returning id, name, thickness;

-- 3) (선택) 가격검사 목록에 준불연 10~40T 단품 행이 남아 있는지 확인 — 시드(pricing_seed_product_codes_2026-09-08.sql)에는 준불연 단품이 50T 이상뿐이라 없을 가능성이 높다.
--    조회 결과가 나오면 그 product_id만 골라 아래 삭제로 지운다(없으면 건너뜀).
-- select product_id, product_type, grade_id, thickness
-- from public.product_mapping
-- where grade_id in ('ib_09','ib_06') and thickness < 50
-- order by grade_id, thickness;
