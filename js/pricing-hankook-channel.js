// pricing-hankook-channel.js — 판매가 조회·채널 가격 규칙·상품 구분·기본 몰별 표
// 2026-12-22 pricing-hankook.js를 나눔. 로드 순서를 지켜야 한다: pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
/* 상품코드로 2단계 실판매가를 찾는다(VLOOKUP과 같은 방식) — 2단계 블록들을
   순서대로 뒤져서 코드가 일치하는 행을 찾고, 1단계의 지금 DOM 값 기준으로
   basePrice + 배송비플러스금액을 계산해 돌려준다. 못 찾으면 null. */
/* 조회 색인 — 몰별 표 하나를 그릴 때 옵션마다 이 조회를 부르는데, 조회 한 번이 2단계 블록 전체와 화면의
   입력칸(querySelectorAll)을 매번 처음부터 훑어서 옵션이 수백 개면 그것만으로 수십 ms가 걸렸다(2026-09-29).
   그려지는 동안(_hkRunLookupPass)만 코드→값 색인을 한 번 만들어 재사용하고, 끝나면 버린다 — 입력칸을 고친
   뒤에는 항상 새로 만들어지니 화면과 어긋날 일이 없다. 색인은 원래 조회와 같은 순서로 훑어서 같은 코드가
   여럿이면 먼저 나온 행이 이기는 규칙도 그대로다. 그려지는 중이 아니면 예전 방식(아래 전체 훑기)을 쓴다. */
let _hkLookupPass = null;
function _hkRunLookupPass(fn) {
  if (_hkLookupPass) return fn();
  _hkLookupPass = { isoPrice: null, hkdShipping: null };
  try { return fn(); } finally { _hkLookupPass = null; }
}

function _hkIsoBuildPriceIndex() {
  const index = new Map();
  for (const block of HK_ISO_SHIPPING_BLOCKS) {
    const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
    const livePriceInputs = document.querySelectorAll(`#hkIsoAcc-${block.sourceAccordion} .hk-iso-final-price-input`);
    let currentThickness = null;
    for (let i = 0; i < sourceRows.length; i++) {
      const row = sourceRows[i];
      const thicknessMatch = row.name.match(/(\d+)T/);
      if (thicknessMatch) currentThickness = Number(thicknessMatch[1]);
      const ship = block.rows[i] || {};
      const rowCode = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, currentThickness, block.isAdhesive, block.codePrefix);
      if (index.has(rowCode)) continue;
      const basePrice = livePriceInputs[i] ? _hkIsoDraftParseNumber(livePriceInputs[i].value) : Number(row.price);
      index.set(rowCode, _hkIsoBlockRowFinalPrice(block, ship, basePrice));
    }
  }
  return index;
}

function _hkIsoLookupFinalPriceByCode(code) {
  // 스티로폼의 별칭 코드(예: St_1800_900_… → St_900_1800_…)는 기준 코드로 바꿔서 찾는다.
  if (typeof window.hkBeadNormalizeCode === 'function') code = window.hkBeadNormalizeCode(code);
  if (_hkLookupPass) {
    const index = _hkLookupPass.isoPrice || (_hkLookupPass.isoPrice = _hkIsoBuildPriceIndex());
    return index.has(code) ? index.get(code) : null;
  }
  for (const block of HK_ISO_SHIPPING_BLOCKS) {
    const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
    const livePriceInputs = document.querySelectorAll(`#hkIsoAcc-${block.sourceAccordion} .hk-iso-final-price-input`);
    let currentThickness = null;
    for (let i = 0; i < sourceRows.length; i++) {
      const row = sourceRows[i];
      const thicknessMatch = row.name.match(/(\d+)T/);
      if (thicknessMatch) currentThickness = Number(thicknessMatch[1]);
      const ship = block.rows[i] || {};
      const rowCode = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, currentThickness, block.isAdhesive, block.codePrefix);
      if (rowCode !== code) continue;
      const basePrice = livePriceInputs[i] ? _hkIsoDraftParseNumber(livePriceInputs[i].value) : Number(row.price);
      // schema별 실판매가 공식이 다르다(per5·per1Coupon·free90) — _hkIsoBlockRowFinalPrice 참고.
      return _hkIsoBlockRowFinalPrice(block, ship, basePrice);
    }
  }
  return null;
}

/* 채널별 표 모양·판매가 규칙. 등록이 없는 채널은 한국단열 스마트스토어처럼 기준 판매가를
   그대로 쓰는 기본 표를 쓴다.
   - esm / 11st: 판매가 = (한국단열 판매가 + 한국단열 배송비) × markupPercent/100 을 roundUp원 단위로
     올림(2026-09-21, 사용자가 준 ESM·11번가 표). 배송비는 판매가에 포함해서 받으니 이 채널의 배송비는 0.
     layout 'esm'은 행마다 상품번호가 따로인 표, 'markupOptions'는 상품 하나에 옵션이 여러 개인 표
     (기준가 옵션 지정·옵션가 계산)다. */
const HK_CHANNEL_CONFIG = {
  esm:   { layout: 'esm',           label: 'ESM',    markupPercent: 108, roundUp: 100 },
  '11st': { layout: 'markupOptions', label: '11번가', markupPercent: 108, roundUp: 100 },
  // 쿠팡(2026-09-21, 사용자가 준 표): 쿠팡에 등록하는 "쿠폰 적용 전 판매가" = (한국단열 판매가+배송비)×1.16을
  // 100원 올림. 그 위에 쿠팡 쿠폰 할인이 붙어 고객이 내는 "쿠폰 적용 최종 판매가"는 쿠폰 적용 전 판매가에서
  // 쿠폰 할인율(couponOff)만큼 뺀 값이다. 쿠폰은 상품마다 10%를 먹이기도 하고 12%를 먹이기도 하는데(사용자
  // 설명), 표 39행에서는 한국단열 배송비가 있는 상품이 10%, 없는 상품이 12%였다 — 그래서 옵션에
  // couponOff(10|12)를 따로 적지 않으면 이 기본값을 쓴다. "판매가" 열(×1.05를 100원 올림)은 참고값이고, 등록
  // 가격(=수정 전 판매가와 비교하는 값)은 쿠폰 적용 전 판매가로 봤다.
  // 위너 상품(product.pricing === 'winner', 표의 "위너_/위너아님_" 상품)은 규칙이 다르다: 쿠폰 할인 없이
  // 판매가(총판매가×1.05)를 그대로 받고, 자동 계산은 1,000원 단위 올림(winnerRoundUnit, 사용자 지시 2026-09-21)이다.
  // 등록 가격은 그 판매가이고 최종 판매가와 같다. 위너는 쿠폰을 먹이지 않아 쿠폰 적용 전 판매가가 없다.
  coupang: {
    layout: 'coupang', label: '쿠팡', preCouponPercent: 116, listPercent: 105, roundUp: 100,
    couponOffShipping: 10, couponOffFree: 12, winnerRoundUnit: 1000,
  },
};

/* 한국단열 채널에 등록된 같은 상품코드의 배송비(다른 채널 가격 계산의 기준). 한국단열에는 없고 다른
   채널에만 있는 코드(예: 쿠팡전용 접착식 600x900 10T_10장)는 2단계 배송 블록의 기준 배송비로 대신한다.
   그것도 못 찾으면 null. */
function _hkHkdShippingByCode(productCode) {
  if (_hkLookupPass) {
    // 그려지는 동안은 코드→배송비를 한 번만 계산해 둔다(못 찾아 2단계 블록까지 가는 경우도 포함).
    const cache = _hkLookupPass.hkdShipping || (_hkLookupPass.hkdShipping = new Map());
    if (!cache.has(productCode)) cache.set(productCode, _hkHkdShippingByCodeScan(productCode));
    return cache.get(productCode);
  }
  return _hkHkdShippingByCodeScan(productCode);
}

function _hkHkdShippingByCodeScan(productCode) {
  const product = (HK_CHANNEL_LISTINGS.hkd || []).find(p => p.items.some(item => item.productCode === productCode));
  if (product) return Number(product.baseShipping || 0);
  return _hkIsoBlockShippingByCode(productCode);
}

/* 2단계 배송 블록에서 상품코드의 기준 배송비 — "5장당" 방식(per5) 블록만 안다(행별 기준배송비가
   null이면 5장당 개념이 없는 규격이라 0). 행에 기준배송비가 따로 없으면 블록의 5장당 배송비에 박스 수
   (장수 ÷ 5 올림)를 곱한다 — 배송비는 5장 기준이다(사용자 확인 2026-09-21: 1~5장 6,000 / 6~10장 12,000 /
   20장 24,000). 다른 방식 블록은 뜻이 확실하지 않아 null로 남긴다. */
function _hkIsoBlockShippingByCode(productCode) {
  if (typeof window.hkBeadNormalizeCode === 'function') productCode = window.hkBeadNormalizeCode(productCode);
  for (const block of HK_ISO_SHIPPING_BLOCKS) {
    const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
    let thickness = null;
    for (let i = 0; i < sourceRows.length; i++) {
      const row = sourceRows[i];
      const thicknessMatch = row.name.match(/(\d+)T/);
      if (thicknessMatch) thickness = Number(thicknessMatch[1]);
      const ship = block.rows[i] || {};
      const rowCode = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, thickness, block.isAdhesive, block.codePrefix);
      if (rowCode !== productCode) continue;
      if (block.schema !== 'per5') return null;
      if (ship.baseShipping === null) return 0;
      if (ship.baseShipping !== undefined) return Number(ship.baseShipping);
      const quantity = Number(String(row.saleSize).split('-').pop()) || 1;
      const boxes = (block.divisor ?? 5) === 5 ? Math.ceil(quantity / 5) : 1;
      return Number(block.baseShipping5 ?? 0) * boxes;
    }
  }
  return null;
}

/* ESM 가격 계산 — 정수로만 계산해서 43,200처럼 딱 떨어지는 값이 소수 오차로 100원 올라가지 않게 한다.
   반환: { hkdPrice, hkdShipping, total, esmPrice(올림 전), finalPrice } 또는 null */
/* 채널 상품의 한국단열 판매가(2단계 실판매가) — 아이소핑크와 스티로폼은 상품코드로 2단계 블록을 뒤진다
   (스티로폼 상품 안에 아이소핑크 코드가 섞여 있어도 코드로 찾으니 카테고리와 무관하게 찾는다). */
function _hkChannelHkdPrice(categoryId, productCode) {
  if (categoryId === 'hk_isopink' || categoryId === 'hk_bead') return _hkIsoLookupFinalPriceByCode(productCode);
  if (categoryId === 'hk_reflective' && typeof window.hkReflectivePriceByCode === 'function') return window.hkReflectivePriceByCode(productCode);
  if (categoryId === 'hk_wallpaper' && typeof window.hkWallpaperPriceByCode === 'function') return window.hkWallpaperPriceByCode(productCode);
  if (categoryId === 'hk_etc' && typeof window.hkEtcPriceByCode === 'function') return window.hkEtcPriceByCode(productCode);
  // 11번가 부자재(2026-09-30) — 부자재 판매가에 배율만 곱한다(옵션에 hkdShipping:0을 적어 배송비는 안 더함).
  if (categoryId === 'hk_sub' && typeof window.hkSubPriceByCode === 'function') return window.hkSubPriceByCode(productCode);
  return null;
}

function _hkEsmPriceParts(categoryId, productCode, config, item) {
  // 고정가 옵션(11번가 창문형단열재 — 100원 상품 × 결제수량)은 한국단열 판매가에서 계산하지 않고 이 값이 그대로 판매가다.
  if (item && item.fixedPrice != null) return { hkdPrice: null, hkdShipping: null, total: null, esmPrice: null, finalPrice: Number(item.fixedPrice) };
  // 채널 전용 묶음처럼 공용 단가표 행과 판매가 구성이 다른 옵션은 item.hkdPrice로 기준 상품가를 명시한다.
  const hkdPrice = item && item.hkdPrice != null ? Number(item.hkdPrice) : _hkChannelHkdPrice(categoryId, productCode);
  // item.hkdShipping이 있으면(엑셀의 한국단열 배송비가 배송 설정 조회값과 다른 옵션 — 스티로폼 430/600은 전부 6,500) 그 값을 쓴다.
  const hkdShipping = item && item.hkdShipping != null ? Number(item.hkdShipping) : _hkHkdShippingByCode(productCode);
  if (hkdPrice == null || hkdShipping == null) return null;
  const total = hkdPrice + hkdShipping;
  const scaled = total * config.markupPercent; // 퍼센트 배율을 곱한 정수(÷100 하면 ESM 판매가)
  const unit = config.roundUp * 100;
  return {
    hkdPrice,
    hkdShipping,
    total,
    esmPrice: Math.round(scaled / 100),
    finalPrice: Math.ceil(scaled / unit) * config.roundUp,
  };
}

/* 쿠팡 가격 계산 — 전부 정수 계산(총판매가가 100원 단위라 ×1.16·×1.05도 정수다).
   일반(쿠폰형) 상품: 쿠폰 적용 전 = 총판매가×1.16을 100원 올림(딱 떨어지면 그대로), 참고 판매가 = ×1.05 100원 올림,
     최종 = 쿠폰 적용 전 − 쿠폰 할인율을 계산한 뒤 쿠팡 표시 방식대로 10원 단위 버림. 등록 가격(registered) = 쿠폰 적용 전.
   위너 상품(product.pricing === 'winner'): 판매가 = 총판매가×1.05를 1,000원 단위 올림(winnerRoundUnit), 쿠폰 할인 없음
     (couponOff null·쿠폰 적용 전 없음), 최종 = 판매가 = 등록 가격. item.manualPrice(수동 판매가)가 있으면 그 값이 등록 가격.
   반환: { hkdPrice, hkdShipping, total, preCoupon, listPrice, couponOff, finalPrice, registered, winner }
   item.noCoupon이 있으면(쿠팡 기타단열재) 쿠폰 없이 등록가 = 최종가 = 총판매가×1.05(10원 올림)다.
   item.couponOff(10 또는 12)가 있으면 그 옵션은 그 할인율을 쓴다. item.couponCap이 있으면 할인액은 그 금액을 넘지 않는다. */
function _hkCoupangPriceParts(categoryId, productCode, config, item, product) {
  // 관리코드가 없는 옵션은 계산할 게 없다. 쿠팡 창문형단열재(item.windowKey)는 코드를 만들어 붙였지만 한국단열 판매가에서 계산하는 옵션이 아니라(쿠팡가 탭의 반영 개당단가를 쓴다)
  // 여기서는 건너뛴다 — 안 그러면 없는 코드를 찾느라 한국단열 표 전체를 옵션마다 훑는다.
  if (!productCode || (item && item.windowKey)) return null;
  // 채널 전용 묶음처럼 공용 단가표 행과 판매가 구성이 다른 옵션은 item.hkdPrice로 기준 상품가를 명시한다.
  const hkdPrice = item && item.hkdPrice != null ? Number(item.hkdPrice) : _hkChannelHkdPrice(categoryId, productCode);
  // item.hkdShipping이 있으면(쿠팡 표의 배송비가 배송 설정과 다른 옵션) 그 값을 우선한다.
  const hkdShipping = item && item.hkdShipping != null ? Number(item.hkdShipping) : _hkHkdShippingByCode(productCode);
  // item.fixedRegistered(고정 등록가, 쿠폰 적용 전) — 일반(쿠폰형) 옵션의 등록 판매가를 계산식에서 떼어 이 값으로 못 박는다(2026-11-04 사용자 지시,
  // 위너의 수동 판매가처럼). 아이소핑크·한국단열 단가나 배송비가 바뀌어도 움직이지 않는다. 쿠폰 할인율(item.couponOff)과 최종가는 이 값에서 계산한다.
  const fixed = item && item.fixedRegistered != null && Number.isFinite(Number(item.fixedRegistered)) ? Number(item.fixedRegistered) : null;
  if ((hkdPrice == null || hkdShipping == null) && fixed == null) return null;
  const total = (hkdPrice ?? 0) + (hkdShipping ?? 0);
  const unit = config.roundUp * 100;
  // item.listPercent — 옵션별 판매가 비율(기본 config.listPercent 105). 쿠팡 백색 스티로폼 600x900 10~100T만 118(2026-12-17 사용자 지시: 반품 손해 때문에 ×1.05 → ×1.18).
  const listPercent = item && item.listPercent != null ? Number(item.listPercent) : config.listPercent;
  const listPrice = Math.ceil(total * listPercent / unit) * config.roundUp; // 참고 판매가(×1.05, 100원 올림) — 카테고리 공통
  // 정액 쿠폰 상품(스티로폼 쿠팡 일부 — 사용자 확인 2026-09-22): "쿠폰 10%"가 아니라 "25,000원 쿠폰"처럼
  // 원 단위 정액으로 붙는다. 등록가(쿠폰 적용 전) = 참고 판매가 + 쿠폰 금액, 쿠폰을 적용하면 그 금액만큼
  // 그대로 빠져서 최종가 = 참고 판매가가 된다. item.couponFlat(원)에 쿠폰 금액을 적어두면 이 경로를 탄다 —
  // 원본 엑셀은 이 상품들도 퍼센트 쿠폰과 같은 식(×1.16→×0.9)으로 계산해 뒀는데, 그건 틀린 값이었다.
  if (item && item.couponFlat != null) {
    // 고정 등록가(item.fixedRegistered)가 있으면 계산식 대신 그 값이 등록가이고, 쿠폰을 쓴 최종가 = 등록가 − 쿠폰 금액이다.
    const registered = fixed != null ? fixed : listPrice + Number(item.couponFlat);
    return {
      hkdPrice, hkdShipping, total,
      preCoupon: registered, listPrice,
      couponOff: null, couponFlat: Number(item.couponFlat),
      finalPrice: registered - Number(item.couponFlat), registered, winner: false,
      fixed: fixed != null,
      listPercent,
    };
  }
  // 쿠폰이 없는 옵션(item.noCoupon — 쿠팡 기타단열재: 방습단열초배지·캠핑단열재·난방필름, 사용자 확인 2026-10-20 "기타 단열재는 다 쿠폰이 없다"):
  // 쿠폰 적용 전 가격이 따로 없고 등록가 = 최종가 = 총판매가×1.05를 10원 단위로 올림. 쿠팡 현재가(11,030·147,000·8,300)와 정확히 일치한다.
  if (item && item.noCoupon) {
    const registered = Math.ceil(total * config.listPercent / 1000) * 10;
    return {
      hkdPrice, hkdShipping, total,
      preCoupon: null, listPrice: registered, couponOff: null,
      finalPrice: registered, registered, winner: false, noCoupon: true,
    };
  }
  if (product && product.pricing === 'winner') {
    // 자동 판매가는 winnerRoundUnit(1,000원) 단위로 올림한다 — ×1.05는 수수료를 덮는 최소 가격이라 올림이 안전하다.
    // total×105는 정수라 나누기 결과가 딱 떨어지면 올림해도 그대로다.
    const step = config.winnerRoundUnit;
    const listPrice = Math.ceil(total * config.listPercent / (100 * step)) * step;
    // 아이템위너는 다른 판매자와 가격을 맞추려고 판매가를 직접 정하기도 한다 — item.manualPrice가 있으면
    // 그 값이 등록 가격이고, 없으면 계산한 판매가(×1.05)다.
    const manual = item && item.manualPrice != null && Number.isFinite(Number(item.manualPrice)) ? Number(item.manualPrice) : null;
    const registered = manual != null ? manual : listPrice;
    return {
      hkdPrice, hkdShipping, total,
      preCoupon: null, // 위너는 쿠폰을 먹이지 않아 쿠폰 적용 전 판매가가 없다
      listPrice, couponOff: null, finalPrice: registered, registered, manual, winner: true,
    };
  }
  // 등록 판매가(쿠폰 적용 전) 반올림 단위 — 아이소핑크는 100원 올림, 스티로폼은 10원 단위 반올림
  // (사용자 확인 2026-09-22, 엑셀 61행 전부와 정확히 일치), 열반사단열재·단열벽지는 100원 단위 반올림
  // (사용자 확인 2026-09-23, 표 전부와 정확히 일치 — 올림이 아니라 반올림이라 아이소핑크와 다름).
  // 정수 연산만 써서 소수 오차를 피한다.
  const preCoupon = fixed != null ? fixed : categoryId === 'hk_bead'
    ? Math.round(total * config.preCouponPercent / 1000) * 10
    : categoryId === 'hk_reflective' || categoryId === 'hk_wallpaper'
      ? Math.round(total * config.preCouponPercent / unit) * config.roundUp
      : Math.ceil(total * config.preCouponPercent / unit) * config.roundUp;
  const couponOff = item && item.couponOff != null
    ? Number(item.couponOff)
    : (hkdShipping > 0 ? config.couponOffShipping : config.couponOffFree);
  const uncappedDiscount = Math.floor(preCoupon * couponOff / 100);
  const couponCap = item && item.couponCap != null ? Number(item.couponCap) : null;
  const couponDiscount = couponCap != null && Number.isFinite(couponCap)
    ? Math.min(uncappedDiscount, couponCap)
    : uncappedDiscount;
  // 쿠팡은 퍼센트 쿠폰 적용 결과를 10원 단위로 버린다. 할인 상한에 걸린 경우에는 등록가에서
  // 상한액을 정확히 빼므로 별도의 10원 정리가 필요 없다(예: 426,900 - 30,000 = 396,900).
  const finalPrice = couponCap != null && couponDiscount === couponCap
    ? preCoupon - couponDiscount
    : Math.floor((preCoupon - couponDiscount) / 10) * 10;
  return {
    hkdPrice,
    hkdShipping,
    total,
    preCoupon,
    listPrice,
    couponOff,
    couponCap,
    couponDiscount,
    finalPrice,
    registered: preCoupon,
    winner: false,
    fixed: fixed != null,
  };
}

/* 쿠팡_부자재(2026-09-22, 사용자가 준 엑셀 58행) — 다른 쿠팡 채널과 계산식이 다르다: 배송비를 더하지
   않고 부자재 판매가만 ×1.05 한 뒤 "100원 단위 반올림"(올림이 아니라 반올림, 엑셀 58행 전부와 일치
   확인)한다. 쿠폰·수수료 개념이 없는 단순 채널이라 전용 함수를 따로 둔다. */
function _hkCoupangSubPriceParts(productCode, item) {
  const hkdPrice = typeof window.hkSubPriceByCode === 'function' ? window.hkSubPriceByCode(productCode) : null;
  if (hkdPrice == null) return null;
  // 기본 = 배송비 없이 ×1.05, 100원 단위 반올림. 옵션에 hkdShipping(원)·roundUnit(원)이 적혀 있으면 (한국단열 판매가 + 배송비) ×1.05를 그 단위로 반올림한다
  // — 방수커버·절전커버(쿠팡 신규 추가, 2026-10-08)는 (판매가 + 3,000) ×1.05를 10원 단위로 반올림하는 식이 쿠팡 현재가 14개와 전부 맞는다.
  const shipping = item && item.hkdShipping != null ? Number(item.hkdShipping) : 0;
  const unit = item && item.roundUnit != null ? Number(item.roundUnit) : 100;
  return { hkdPrice, hkdShipping: shipping, registered: Math.round((hkdPrice + shipping) * 105 / (100 * unit)) * unit };
}

/* 한국단열 스마트스토어(hkd)만 단가표 '스토어' 줄에 따로 적은 스토어 판매가를 쓴다(js/pricing-hankook-store-price.js) — 적지 않았으면 실판매가 그대로. 다른 채널은 실판매가 기준. */
function _hkChannelTargetPrice(categoryId, productCode, channelId, product, item) {
  const price = _hkChannelTargetPriceBase(categoryId, productCode, channelId, product, item);
  if (price == null || channelId !== 'hkd' || typeof window.hkStorePriceOf !== 'function') return price;
  const store = window.hkStorePriceOf(product && product.productId, (item && item.priceCode) || productCode);
  return store != null ? store : price;
}
/* '수정 전 판매가 / 차액 / 반영 대기' 같은 변경 추적에 쓰는 현재 판매가 — 한국단열은 스토어 판매가가 아니라 단가표 판매가(원래 가격)다.
   스토어 판매가는 사용자가 직접 정해 둔 값이라 '단가표를 고쳐서 생긴 변화'로 세지 않는다(사용자 지시 2026-10-23: 현재 판매가를 고친 게 아니면 차액이 나오면 안 된다).
   저장할 때 수정 전 값을 맞추는 hkChannelAlignBaselines도 같은 값을 쓴다. 다른 채널은 _hkChannelTargetPrice 그대로. */
function _hkChannelTrackedPrice(categoryId, productCode, channelId, product, item) {
  return channelId === 'hkd'
    ? _hkChannelTargetPriceBase(categoryId, productCode, channelId, product, item)
    : _hkChannelTargetPrice(categoryId, productCode, channelId, product, item);
}
function _hkChannelTargetPriceBase(categoryId, productCode, channelId, product, item) {
  // 아직 공통 원가표 상품코드가 없는 채널 전용 옵션은 받은 현재 판매가를 직접 기준값으로 쓴다.
  if (item && item.targetPrice != null && Number.isFinite(Number(item.targetPrice))) return Number(item.targetPrice);
  // 쿠팡 창문형단열재 — 관리코드는 없지만 옵션명에서 재질·두께(windowKey)를 알아서, 쿠팡가 탭의 반영 개당단가가 등록 판매가다(js/pricing-hankook-window.js).
  if (item && item.windowKey && typeof window.hkWindowCoupangPriceByKey === 'function') return window.hkWindowCoupangPriceByKey(item.windowKey);
  // 한 상품 안에 다른 카테고리 옵션이 섞인 경우(예: 아이소핑크 상품 439904706에 단열벽지 옵션) — 옵션에
  // categoryId를 적어두면 그 카테고리 가격표에서 가격을 가져온다(2026-09-29).
  if (item && item.categoryId) categoryId = item.categoryId;
  // priceCode — 스토어 관리코드(productCode)는 색상별로 따로 붙였지만 가격은 원래 상품코드의 가격표를 쓰는 옵션(단열벽지 색상 옵션, 2026-10-02).
  if (item && item.priceCode) productCode = item.priceCode;
  if (channelId === 'coupang_sub') return _hkCoupangSubPriceParts(productCode, item)?.registered ?? null;
  const config = HK_CHANNEL_CONFIG[channelId];
  if (config && config.layout === 'coupang') return _hkCoupangPriceParts(categoryId, productCode, config, item, product)?.registered ?? null;
  if (config && config.markupPercent) return _hkEsmPriceParts(categoryId, productCode, config, item)?.finalPrice ?? null;
  if (categoryId === 'hk_isopink' || categoryId === 'hk_bead') return _hkChannelHkdPrice(categoryId, productCode);
  if (categoryId === 'hk_sub' && typeof window.hkSubPriceByCode === 'function') return window.hkSubPriceByCode(productCode);
  if (categoryId === 'hk_reflective' && typeof window.hkReflectivePriceByCode === 'function') return window.hkReflectivePriceByCode(productCode);
  if (categoryId === 'hk_wallpaper' && typeof window.hkWallpaperPriceByCode === 'function') return window.hkWallpaperPriceByCode(productCode);
  if (categoryId === 'hk_etc' && typeof window.hkEtcPriceByCode === 'function') return window.hkEtcPriceByCode(productCode);
  // 창문형단열재 구간 상품(스마트스토어 옵션 490개씩) — 가격은 mvalue에서 계산한다(js/pricing-hankook-window.js).
  if (categoryId === 'hk_window' && typeof window.hkWindowPriceByCode === 'function') return window.hkWindowPriceByCode(productCode);
  return null;
}

/* 상품명을 따로 적지 않은 옵션(ESM·쿠팡 열반사단열재 등 — 상품코드만 있음)은 같은 코드가 다른 채널(한국단열·11번가·홈페이지…)에
   이름과 함께 올라가 있으면 그 이름을 쓴다. 안 그러면 상품명 칸에도 상품코드가 또 나온다. 처음 한 번 만들어 둔다. */
let _hkNameByCode = null;
function _hkChannelNameFromOtherChannels(categoryId, code) {
  if (!_hkNameByCode) {
    _hkNameByCode = new Map();
    ['hkd', '11st', 'homepage', 'hkd_life', 'esm', 'coupang', 'coupang_sub'].forEach(channelId => (HK_CHANNEL_LISTINGS[channelId] || []).forEach(product => product.items.forEach(item => {
      if (!item.productName || item.productName === item.productCode || !item.productCode) return;
      const key = `${item.categoryId || product.categoryId}|${item.productCode}`;
      if (!_hkNameByCode.has(key)) _hkNameByCode.set(key, item.productName);
    })));
  }
  return _hkNameByCode.get(`${categoryId}|${code}`) || '';
}

function _hkChannelItemName(categoryId, product, item) {
  if (item.productName) return item.productName;
  if (categoryId === 'hk_isopink') return _hkIsoProductNameFromCode(item.productCode);
  if (categoryId === 'hk_bead' && typeof window.hkBeadProductNameFromCode === 'function') return window.hkBeadProductNameFromCode(item.productCode);
  return product.productName || _hkChannelNameFromOtherChannels(categoryId, item.productCode) || item.productCode;
}

function _hkChannelProductLink(channelId, product) {
  if (product.productUrl) return product.productUrl;
  if (channelId === 'hkd') return `https://smartstore.naver.com/hkdy/products/${product.productId}`;
  if (channelId === 'hkd_life') return `https://smartstore.naver.com/hkdylife/products/${product.productId}`;
  if (channelId === 'homepage') return `https://boonimall.kr/goods/view?no=${product.productId}`;
  // ESM 채널의 상품번호는 지마켓 상품코드(goodscode)다.
  if (channelId === 'esm') return `https://item.gmarket.co.kr/Item?goodscode=${product.productId}`;
  if (channelId === '11st') return `https://www.11st.co.kr/products/${product.productId}`;
  // 쿠팡: Product ID(노출상품ID)로 상품 페이지, 옵션은 뒤에 ?vendorItemId=옵션ID를 붙인다(_hkCoupangOptionLink).
  // 등록 전 상품은 번호 대신 임시 이름('신규_5M')을 쓴다 — 숫자가 아니면 링크를 만들지 않는다.
  if (channelId === 'coupang' || channelId === 'coupang_sub') return /^\d+$/.test(String(product.productId)) ? `https://www.coupang.com/vp/products/${product.productId}` : '';
  return '';
}

function _hkEsmAuctionProductLink(product) {
  const itemNo=String(product?.auctionProductId||'').trim();
  return /^[A-Z]\d+$/.test(itemNo) ? `https://itempage3.auction.co.kr/DetailView.aspx?ItemNo=${itemNo}` : '';
}

/* 옵션 판매상태 — item.status: 없음(판매중) / 'soldout'(품절) / 'stopped'(판매중지).
   품절·판매중지 옵션은 스토어에 가격을 맞출 필요가 없으니 "반영 대기"에서 빠지고 표에서 흐리게
   보인다. DB에는 hk_settings.channel_options(js/pricing-hankook-db.js)로 저장된다. */
const HK_CHANNEL_STATUS = { soldout: '품절', stopped: '판매중지' };

/* 판매상태에 따른 재고수량 — 품절·판매중지 옵션은 재고 0으로 보여준다. 판매중으로 돌리면 원래 재고
   (item.stock, 없으면 표의 기본값)가 다시 나온다(item.stock 자체는 바꾸지 않으므로 저장값이 사라지지 않는다). */
const HK_CHANNEL_STATUS_STOCK = { soldout: 0, stopped: 0 };

function _hkChannelStock(item, defaultStock) {
  if (item.status && HK_CHANNEL_STATUS_STOCK[item.status] !== undefined) return HK_CHANNEL_STATUS_STOCK[item.status];
  return item.stock ?? defaultStock;
}

/* 재고수량 칸 — 상태 때문에 0이 된 경우 붉게 표시하고 이유를 툴팁으로 알려준다. */
function _hkChannelStockCellAttrs(item) {
  if (item.status && HK_CHANNEL_STATUS_STOCK[item.status] !== undefined) {
    return ` class="hk-stock-zero" title="${HK_CHANNEL_STATUS[item.status]} 상태라 재고수량 ${HK_CHANNEL_STATUS_STOCK[item.status]}으로 표시됩니다"`;
  }
  return '';
}

/* 상품의 기준가가 되는 옵션 순번 — 사용자가 지정한 옵션(product.baseCode)이 있으면 그것,
   없으면 판매중인 첫 옵션, 전부 품절·판매중지면 첫 옵션. 옵션추가금은 이 옵션 가격과의 차이. */
function _hkChannelBaseIndex(product) {
  const pinned = product.baseCode ? product.items.findIndex(item => item.productCode === product.baseCode) : -1;
  if (pinned >= 0) return pinned;
  const firstOnSale = product.items.findIndex(item => !item.status);
  return firstOnSale >= 0 ? firstOnSale : 0;
}

// 네이버 그룹상품(별도 상품번호의 상품들을 한 페이지로 묶은 것) — 상품번호 아래에 표시한다.
// 그룹상품은 묶인 상품마다 상품번호가 따로라서 상품(항목 1개)마다 하나씩 등록한다(product.groupProduct: true).
function _hkChannelGroupBadge(product) {
  return product && product.groupProduct
    ? '<div class="hk-group-badge" title="네이버 그룹상품에 묶인 상품 — 상품번호가 각자 따로입니다">그룹상품</div>'
    : '';
}

/* 옵션이 아주 많은 상품(창문형단열재 구간 상품 — 상품당 490개)은 옵션에 section(예: "가로 500 미만")을 적어 두면
   구간마다 한 줄 요약(옵션 수·가격 범위·변경 수)으로 접어서 보여준다. 기본은 접힘, 펼친 구간은 표가 다시 그려져도 기억한다. */
const _hkExpandedChannelSections = new Set();
function hkToggleChannelSection(button) {
  const summaryRow = button?.closest('.hk-section-summary-row');
  const key = summaryRow?.dataset.sectionKey;
  if (!key) return;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  if (expanded) _hkExpandedChannelSections.delete(key); else _hkExpandedChannelSections.add(key);
  // 접힌 구간은 행을 만들어 두지 않으므로 표를 다시 그린다. 누른 요약 줄이 화면에서 움직이지 않게 스크롤을 맞춘다.
  const before = summaryRow.getBoundingClientRect().top;
  window._hkRefreshChannelListing();
  const after = [...document.querySelectorAll('.hk-section-summary-row')].find(row => row.dataset.sectionKey === key);
  if (after) window.scrollBy(0, after.getBoundingClientRect().top - before);
}

/* 모음전 상품(옵션 여럿)·단품(옵션 하나) 아코디언 — 채널 표의 카테고리 중 이 목록에 든 것만 두 묶음으로 나눈다(한국단열 아이소핑크).
   네이버(스마트스토어) 채널 — hkd 한국단열 · hkd_life 한국단열라이프 — 의 다른 카테고리에도 같은 방식으로 늘릴 거라 공용으로 만들었다:
   카테고리를 이 목록에 추가하면 되고('*' = 그 채널의 모든 카테고리), 머리 모양·[상품코드 복사]·펼침 기억·검색 연동은 전부 그대로 따라간다.
   버튼 모양도 단가표 공용 작은 버튼(.pgl-btn)을 쓴다. 모음전 엑셀은 상품에 moeumLive: true를 적으면 된다(js/pricing-hankook-moeum.js). */
const HK_CHANNEL_KIND_SPLIT = { hkd: ['hk_isopink', 'hk_bead', 'hk_reflective'], hkd_life: [] };
function _hkChannelKindSplit(channelId, categoryId) {
  const list = HK_CHANNEL_KIND_SPLIT[channelId];
  return !!list && (list.includes('*') || list.includes(categoryId));
}
const HK_CHANNEL_KIND_ORDER_ONLY = { hkd: ['hk_wallpaper'], hkd_life: [] }; // 모음전 → 단품 → 그룹상품 순서로만 정렬하고 아코디언은 안 나누는 카테고리(단열벽지 — 아래 상품 탭으로 나눔, '전체'에서만 이 순서로 한 표에 보임)
function _hkChannelKindOrderOnly(channelId, categoryId) {
  const list = HK_CHANNEL_KIND_ORDER_ONLY[channelId];
  return !!list && (list.includes('*') || list.includes(categoryId));
}
/* 상품마다 탭 — 이 목록의 카테고리를 고르면 상품(모음전·단품은 상품 하나씩, 그룹상품은 묶어서 하나)별 탭이 뜨고 고른 탭의 상품만 표로 보인다(한국단열 단열벽지,
   옵션이 상품마다 수백 개라 한 표로 길어서 사용자 요청 2026-10-02). 탭 모양은 카테고리 칩(.hk-channel-category-filter) 그대로. 상품에 tabHint를 적으면 탭 글자에 덧붙는다. */
const HK_CHANNEL_PRODUCT_TABS = { hkd: ['hk_wallpaper'], hkd_life: [] };
function _hkChannelProductTabbed(channelId, categoryId) {
  const list = HK_CHANNEL_PRODUCT_TABS[channelId];
  return !!list && (list.includes('*') || list.includes(categoryId));
}
const _hkChannelProductTabState = new Map(); // `${채널}|${카테고리}` → 고른 탭 키('p:상품ID' 또는 'group')
const _hkProductTabKey = product => (product.groupProduct ? 'group' : `p:${product.productId}`);
function _hkChannelProductTabsOf(products) {
  const rank = product => _hkKindRank[_hkKindOfProduct(product)];
  const ordered = products.map((product, index) => [product, index]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(pair => pair[0]);
  const tabs = new Map();
  ordered.forEach(product => {
    const key = _hkProductTabKey(product);
    if (!tabs.has(key)) tabs.set(key, { key, label: key === 'group' ? '그룹상품' : `${product.productId}${product.tabHint ? ' ' + product.tabHint : ''}`, options: 0, products: [] });
    const tab = tabs.get(key);
    tab.products.push(product);
    tab.options += product.items.length;
  });
  return [...tabs.values()];
}
window.setHkChannelProductTab = function(channelId, categoryId, key) {
  _hkChannelProductTabState.set(`${channelId}|${categoryId}`, key);
  window._hkRefreshChannelListing();
};
/* 검색으로 상품·옵션을 찾아 이동할 때 그 상품의 탭으로 맞춘다(js/pricing-hankook-search.js). */
window.hkChannelShowProductTab = function(channelId, product) {
  if (product && _hkChannelProductTabbed(channelId, product.categoryId)) _hkChannelProductTabState.set(`${channelId}|${product.categoryId}`, _hkProductTabKey(product));
};
const _hkChannelKindState = new Map(); // `${채널}|${카테고리}|moeum|single|group` → 펼침 여부(표를 다시 그려도 유지). 기본: 모음전 펼침, 단품·그룹상품 접힘.
function _hkChannelKindOpen(key, kind) {
  return _hkChannelKindState.has(key) ? _hkChannelKindState.get(key) : kind === 'moeum';
}

/* ── 공용 부품 — 모음전·단품 구분과 그 버튼은 아래 함수만 쓴다. 다른 레이아웃·카테고리·채널에 같은 구분이나 같은 버튼을 넣을 때
   새 HTML·스타일을 따로 만들지 말고 이 함수를 그대로 부를 것(모양은 공용 .pgl-btn / .hk-group-summary-row 계열 CSS). ── */
// 묶음 판정 — 네이버 그룹상품에 묶인 상품(groupProduct)이면 그룹상품, 아니면 옵션이 둘 이상이면 모음전, 하나면 단품. 화면 순서는 모음전 → 단품 → 그룹상품.
const _hkKindOfProduct = product => (product.groupProduct ? 'group' : product.items.length > 1 ? 'moeum' : 'single');
const _hkKindRank = { moeum: 0, single: 1, group: 2 };
const _hkKindLabel = { moeum: '모음전 상품', single: '단품 상품', group: '그룹상품' };
const _hkKindHint = { moeum: '옵션이 여러 개인 상품', single: '옵션이 하나인 상품', group: '네이버 그룹상품에 묶인 상품(상품번호가 각자 따로)' };
const _hkKindIcon = { moeum: 'fa-layer-group', single: 'fa-cube', group: 'fa-boxes-stacked' };
/* [상품코드 복사] 글자 버튼 — 어디에 놓든 이 함수 하나로 만든다(묶음 머리·상품ID 칸이 같은 모양). 복사할 내용만 onclick으로 다르다. */
function _hkCopyButtonHtml(onclick, title, extraClass = '') {
  return `<button type="button" class="pgl-btn pgl-btn-wide${extraClass ? ' ' + extraClass : ''}" onclick="${onclick}" title="${title}">상품코드 복사</button>`;
}
/* 묶음 머리용 — 누르면 그 묶음 상품들의 상품번호가 줄바꿈으로 복사된다(hkCopyChannelKindCodes). */
function _hkCopyCodesButtonHtml(channelId, categoryId, kind, count) {
  return _hkCopyButtonHtml(`hkCopyChannelKindCodes(this,'${channelId}','${categoryId}','${kind}')`, `이 묶음 상품 ${count}개의 상품코드(상품번호)를 줄바꿈으로 복사합니다 — 네이버 상품관리에서 한꺼번에 검색할 때 붙여넣으세요`, 'hk-kind-copy');
}
/* [모음전 엑셀] 버튼 — 상품ID 칸용. 엑셀을 만들 수 있는 상품(moeumLive 등)에만 보인다(js/pricing-hankook-moeum.js). */
function _hkMoeumExcelButtonHtml(channelId, product) {
  // 11번가는 같은 이름의 버튼이 11번가 옵션 엑셀(.xls, js/pricing-hankook-11st-excel.js)을 내려받는다.
  if (channelId === '11st') {
    if (typeof window.hk11stExcelReady !== 'function' || !window.hk11stExcelReady(product)) return '';
    return `<button type="button" class="pgl-btn pgl-btn-wide" onclick="hk11stExcel('${product.productId}')" title="이 상품의 옵션 가격을 11번가 옵션 일괄 수정 엑셀(.xls)로 내려받습니다(옵션가격 = 옵션 판매가 − 기준가, 옵션명은 11번가에서 읽어 옵니다)">모음전 엑셀</button>`;
  }
  if (typeof window.hkMoeumReady !== 'function' || !window.hkMoeumReady(channelId, product)) return '';
  return `<button type="button" class="pgl-btn pgl-btn-wide" onclick="hkMoeumExcel('${channelId}','${product.productId}')" title="이 상품의 옵션 가격을 스마트스토어 옵션 일괄 수정 엑셀로 내려받습니다(대표가 = 기준가 옵션, 옵션가 = 현재 판매가 − 대표가)">모음전 엑셀</button>`;
}
/* 상품 한 개의 [상품코드 복사] — 상품ID 칸용. 묶음 머리와 같은 버튼 모양. */
function _hkCopyProductCodeButtonHtml(product) {
  return _hkCopyButtonHtml(`hkCopyProductCode(this,'${product.productId}')`, `이 상품의 상품코드(${product.productId})를 복사합니다`);
}
/* 상품ID 칸 아래 버튼 묶음 — 위에서부터 [상품코드 복사], (모음전 엑셀을 만들 수 있는 상품이면) [모음전 엑셀]. 상품ID 칸에는 이 함수만 쓴다. */
function _hkProductButtonsHtml(channelId, product) {
  return `<div class="pgl-btns pgl-btns-fit">${_hkCopyProductCodeButtonHtml(product)}${_hkMoeumExcelButtonHtml(channelId, product)}</div>`;
}
/* 한 카테고리 표의 구분 계획 — split(이 채널·카테고리에 적용하는지), ordered(모음전 → 단품 순서의 상품 목록), stats(묶음별 상품·옵션·가격 변경 수). */
function _hkKindPlan(channelId, categoryId, products) {
  const split = _hkChannelKindSplit(channelId, categoryId);
  const kindOf = _hkKindOfProduct;
  // 순서: 모음전 → 단품 → 그룹상품. 같은 묶음 안의 순서는 원래대로(안정 정렬이라 같은 그룹상품 코드의 상품은 붙어 있다).
  const rank = p => _hkKindRank[kindOf(p)];
  const ordered = split || _hkChannelKindOrderOnly(channelId, categoryId) ? products.map((p, i) => [p, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(pair => pair[0]) : products;
  const stats = {};
  if (split) {
    products.forEach(product => {
      const stat = stats[kindOf(product)] || (stats[kindOf(product)] = { products: 0, options: 0, changed: 0 });
      stat.products++;
      product.items.forEach(item => {
        stat.options++;
        const price = _hkChannelTrackedPrice(categoryId, item.productCode, channelId, product, item);
        if (!item.status && price != null && item.prevPrice != null && price !== item.prevPrice) stat.changed++;
      });
    });
  }
  return { split, kindOf, ordered, stats, key: kind => `${channelId}|${categoryId}|${kind}`, open: kind => _hkChannelKindOpen(`${channelId}|${categoryId}|${kind}`, kind) };
}
/* 묶음 머리 줄(<tr>) — 제목·개수 쪽 / [상품코드 복사] / 접기 표시 쪽. 묶음의 상품 행에는 data-kind-key(plan.key(kind))를 붙이고 접혀 있으면 hidden을 준다. */
function _hkKindHeaderRowHtml(channelId, categoryId, plan, kind, colspan) {
  const stat = plan.stats[kind], open = plan.open(kind);
  return `<tr class="hk-group-summary-row hk-kind-summary-row is-kind-${kind}${open ? ' is-expanded' : ''}" data-kind-key="${plan.key(kind)}">
        <td colspan="${colspan}">
          <div class="hk-kind-head">
            <button type="button" class="hk-group-toggle hk-kind-toggle-main" aria-expanded="${open}" onclick="hkToggleChannelKind(this)">
              <span class="hk-group-toggle-icon"><i class="fa-solid ${_hkKindIcon[kind]}"></i></span>
              <strong>${_hkKindLabel[kind]}</strong>
              <span class="hk-group-representative">${_hkKindHint[kind]}</span>
              <span class="hk-group-count">상품 ${stat.products}개 · 옵션 ${stat.options}개</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
            </button>
            ${_hkCopyCodesButtonHtml(channelId, categoryId, kind, stat.products)}
            <button type="button" class="hk-group-toggle hk-kind-toggle-rest" aria-expanded="${open}" onclick="hkToggleChannelKind(this)" aria-label="${_hkKindLabel[kind]} 접기·펼치기">
              <span class="hk-group-toggle-label">${open ? '접기' : '보기'}</span>
              <i class="fa-solid fa-chevron-down hk-group-chevron"></i>
            </button>
          </div>
        </td>
      </tr>`;
}
window.hkToggleChannelKind = function(button) {
  const summaryRow = button?.closest('.hk-kind-summary-row');
  const key = summaryRow?.dataset.kindKey;
  if (!key) return;
  const open = !summaryRow.classList.contains('is-expanded');
  _hkChannelKindState.set(key, open);
  summaryRow.classList.toggle('is-expanded', open);
  summaryRow.querySelectorAll('.hk-group-toggle').forEach(toggle => toggle.setAttribute('aria-expanded', String(open)));
  summaryRow.parentElement.querySelectorAll('tr[data-kind-key]').forEach(row => {
    if (row === summaryRow || row.dataset.kindKey !== key) return;
    // 그룹상품 구성 행은 묶음을 펼쳐도 자기 그룹 줄이 접혀 있으면 계속 숨긴다.
    row.hidden = !open || (row.classList.contains('hk-group-member-row') && !_hkExpandedChannelGroups.has(row.dataset.groupCode));
  });
  const label = summaryRow.querySelector('.hk-group-toggle-label');
  if (label) label.textContent = open ? '접기' : '보기';
};
/* 모음전·단품 머리의 [상품코드 복사] — 그 묶음 상품들의 상품번호를 한 줄에 하나씩 클립보드로 복사한다(에너가드 단가표의 [모음전]·[단품] 코드 복사와 같은 방식). */
/* 텍스트를 클립보드로 복사하고 결과(true/false)를 돌려준다 — 권한이 없으면 임시 입력칸으로 복사한다. 복사 버튼은 전부 이 함수를 쓴다. */
async function _hkCopyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const area = document.createElement('textarea');
    area.value = text; area.style.position = 'fixed'; area.style.opacity = '0';
    document.body.appendChild(area); area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}
/* 복사한 직후 버튼 글자를 잠깐 "복사됨"으로 바꿔 결과를 보여 준다. */
function _hkCopyFeedback(button, ok) {
  if (!button) return;
  const original = button.textContent;
  button.textContent = ok ? '복사됨' : '복사 실패';
  button.classList.toggle('is-done', ok);
  setTimeout(() => { button.textContent = original; button.classList.remove('is-done'); }, 1400);
}
window.hkCopyChannelKindCodes = async function(button, channelId, categoryId, kind) {
  const ids = [...new Set((HK_CHANNEL_LISTINGS[channelId] || [])
    .filter(product => product.categoryId === categoryId && _hkKindOfProduct(product) === kind)
    .map(product => String(product.productId)))];
  if (!ids.length) return;
  const ok = await _hkCopyText(ids.join('\n'));
  const label = { moeum: '모음전', single: '단품', group: '그룹상품' }[kind] || '';
  if (typeof showToast === 'function') showToast(ok ? `${label} 상품코드 ${ids.length}개가 복사되었습니다.` : '클립보드 복사에 실패했습니다.', ok ? 'success' : 'error');
  _hkCopyFeedback(button, ok);
};
/* ESM 표 그룹 칸의 [상품코드 복사] — 그 그룹(같은 카테고리·같은 그룹명) 상품들의 G마켓 상품번호를 한 줄에 하나씩 복사한다. 등록 전(planned) 상품은 번호가 없어 뺀다. */
window.hkCopyEsmGroupCodes = async function(button, channelId, categoryId) {
  const group = button.dataset.group;
  const ids = [...new Set((HK_CHANNEL_LISTINGS[channelId] || [])
    .filter(product => product.categoryId === categoryId && (product.groupName || '—') === group && product.planned !== 'new' && product.productId)
    .map(product => String(product.productId)))];
  if (!ids.length) return;
  const ok = await _hkCopyText(ids.join('\n'));
  if (typeof showToast === 'function') showToast(ok ? `${group} 상품코드 ${ids.length}개가 복사되었습니다.` : '클립보드 복사에 실패했습니다.', ok ? 'success' : 'error');
  _hkCopyFeedback(button, ok);
};
/* 상품ID 칸의 [상품코드 복사] — 그 상품의 상품코드(상품번호) 하나만 복사한다. */
window.hkCopyProductCode = async function(button, productId) {
  const ok = await _hkCopyText(String(productId));
  if (typeof showToast === 'function') showToast(ok ? `상품코드 복사됨 — ${productId}` : '클립보드 복사에 실패했습니다.', ok ? 'success' : 'error');
  _hkCopyFeedback(button, ok);
};
/* 검색(pricing-hankook-search.js)에서 그 상품으로 이동하기 전에 상품이 속한 묶음을 펼친다. */
window.hkChannelKindExpand = function(channelId, product) {
  if (!product || !_hkChannelKindSplit(channelId, product.categoryId)) return;
  _hkChannelKindState.set(`${channelId}|${product.categoryId}|${_hkKindOfProduct(product)}`, true);
};

/* 그룹상품 구성원은 가격검사 때문에 각 상품번호를 그대로 보존하되, 화면에서는 대표 그룹상품 한 줄 아래 접어 둔다. */
const _hkExpandedChannelGroups = new Set(); // 펼쳐 둔 그룹 — 표가 다시 그려져도(상태·메모 수정 등) 접히지 않게 기억한다
function hkToggleChannelGroup(button) {
  const summaryRow = button?.closest('.hk-group-summary-row');
  const tbody = summaryRow?.parentElement;
  const groupCode = summaryRow?.dataset.groupCode;
  if (!tbody || !groupCode) return;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  if (expanded) _hkExpandedChannelGroups.delete(groupCode); else _hkExpandedChannelGroups.add(groupCode);
  button.setAttribute('aria-expanded', String(!expanded));
  summaryRow.classList.toggle('is-expanded', !expanded);
  tbody.querySelectorAll('.hk-group-member-row').forEach(row => {
    if (row.dataset.groupCode === groupCode) row.hidden = expanded;
  });
  const label = button.querySelector('.hk-group-toggle-label');
  if (label) label.textContent = expanded ? '구성상품 보기' : '구성상품 접기';
}

function _hkChannelFindProduct(channelId, productId) {
  return (HK_CHANNEL_LISTINGS[channelId] || []).find(product => String(product.productId) === String(productId));
}

/* 쿠팡 옵션 링크 — 상품 페이지에서 그 옵션(vendorItemId)이 선택된 상태로 열린다. */
function _hkCoupangOptionLink(channelId, product, item) {
  const base = _hkChannelProductLink(channelId, product);
  return base && item.optionId ? `${base}?vendorItemId=${item.optionId}` : '';
}

/* 한 카테고리의 상품표. 상품코드 해석은 카테고리별 가격 엔진에 맡기므로
   한국단열 탭 하나에 아이소핑크 외 모든 제품을 같은 형식으로 추가할 수 있다. */
function _hkChannelCategoryTableHtml(channelId, categoryId, products) {
  const layout = HK_CHANNEL_CONFIG[channelId]?.layout;
  if (layout === 'esm') return _hkEsmCategoryTableHtml(channelId, categoryId, products);
  if (layout === 'markupOptions') return _hkMarkupOptionsTableHtml(channelId, categoryId, products);
  if (layout === 'coupang') return _hkCoupangCategoryTableHtml(channelId, categoryId, products);
  const categoryLabel = HK_CATEGORIES.find(c => c.id === categoryId)?.label || categoryId;
  // 한국단열 스마트스토어 표에만 '스토어 판매가' 칸이 하나 더 있다(js/pricing-hankook-store-price.js) — 그 칸 때문에 열이 16개다.
  const storeCol = channelId === 'hkd';
  const span = storeCol ? 16 : 15;
  const baseIndexByProduct = {};
  const baseByProduct = {};
  products.forEach(product => {
    baseIndexByProduct[product.productId] = _hkChannelBaseIndex(product);
    const baseItem = product.items[baseIndexByProduct[product.productId]];
    baseByProduct[product.productId] = product.basePrice != null
      ? Number(product.basePrice)
      : _hkChannelTargetPrice(categoryId, baseItem?.productCode, channelId, product, baseItem);
  });

  // 구간(section)별 요약 — 옵션 수, 가격 범위, 수정 전 판매가와 달라진 옵션 수.
  const sectionStats = {};
  products.forEach(product => product.items.forEach(item => {
    if (!item.section) return;
    const key = `${channelId}|${product.productId}|${item.section}`;
    const stat = sectionStats[key] || (sectionStats[key] = { count: 0, min: null, max: null, changed: 0 });
    const price = _hkChannelTrackedPrice(categoryId, item.productCode, channelId, product, item);
    stat.count++;
    if (price != null) {
      stat.min = stat.min == null ? price : Math.min(stat.min, price);
      stat.max = stat.max == null ? price : Math.max(stat.max, price);
      if (!item.status && item.prevPrice != null && price !== item.prevPrice) stat.changed++;
    }
  }));

  // 구간 위 묶음(item.sectionGroup — 단열벽지 종류) 요약: 옵션 수·판매중지·품절 수·가격 범위·변경 수.
  const sectionGroupStats = {};
  products.forEach(product => product.items.forEach(item => {
    if (!item.sectionGroup) return;
    const key = `${channelId}|${product.productId}|${item.sectionGroup}`;
    const stat = sectionGroupStats[key] || (sectionGroupStats[key] = { count: 0, inactive: 0, min: null, max: null, changed: 0 });
    const price = _hkChannelTrackedPrice(categoryId, item.productCode, channelId, product, item);
    stat.count++;
    if (item.status) stat.inactive++;
    if (price != null) {
      stat.min = stat.min == null ? price : Math.min(stat.min, price);
      stat.max = stat.max == null ? price : Math.max(stat.max, price);
      if (!item.status && item.prevPrice != null && price !== item.prevPrice) stat.changed++;
    }
  }));

  let rowsHtml = '';
  const renderedGroupCodes = new Set();
  const groupedProducts = new Map();
  products.forEach(product => {
    if (!product.groupProductCode) return;
    const key = String(product.groupProductCode);
    groupedProducts.set(key, (groupedProducts.get(key) || 0) + 1);
  });
  // 모음전 상품(옵션 여럿)과 단품(옵션 하나)을 아코디언 두 개로 나눠 보여준다(한국단열 아이소핑크, 2026-10-01 사용자 요청) — 공용 부품(_hkKindPlan 등) 사용.
  // 모음전 → 단품 순서, 각 묶음 안의 순서는 그대로. 기본은 모음전 펼침·단품 접힘이고 펼침 상태는 표를 다시 그려도 기억한다.
  const kindPlan = _hkKindPlan(channelId, categoryId, products);
  const orderedProducts = kindPlan.ordered;
  let lastKind = '';
  orderedProducts.forEach((product, groupIndex) => {
    const kind = kindPlan.split ? kindPlan.kindOf(product) : '';
    const kindKey = kind ? kindPlan.key(kind) : '';
    const kindOpen = kind ? kindPlan.open(kind) : true;
    if (kind && kind !== lastKind) {
      lastKind = kind;
      rowsHtml += _hkKindHeaderRowHtml(channelId, categoryId, kindPlan, kind, span);
    }
    const groupProductCode = product.groupProductCode ? String(product.groupProductCode) : '';
    if (groupProductCode && !renderedGroupCodes.has(groupProductCode)) {
      renderedGroupCodes.add(groupProductCode);
      const memberCount = groupedProducts.get(groupProductCode) || 0;
      const groupExpanded = _hkExpandedChannelGroups.has(groupProductCode);
      rowsHtml += `<tr class="hk-group-summary-row${groupExpanded ? ' is-expanded' : ''}" data-group-code="${groupProductCode}"${kindKey ? ` data-kind-key="${kindKey}"` : ''}${kindOpen ? '' : ' hidden'}>
        <td colspan="${span}">
          <button type="button" class="hk-group-toggle" aria-expanded="${groupExpanded}" onclick="hkToggleChannelGroup(this)">
            <span class="hk-group-toggle-icon"><i class="fa-solid fa-layer-group"></i></span>
            <strong>${product.groupProductLabel || '그룹상품'}</strong>
            <span class="hk-group-representative">대표 그룹상품 ${groupProductCode}</span>
            <span class="hk-group-count">구성상품 ${memberCount}개</span>
            <span class="hk-group-toggle-label">${groupExpanded ? '구성상품 접기' : '구성상품 보기'}</span>
            <i class="fa-solid fa-chevron-down hk-group-chevron"></i>
          </button>
        </td>
      </tr>`;
    }
    product.items.forEach((item, i) => {
      // 구간(section)으로 접히는 상품 — 구간마다 요약 줄 하나를 그리고, 접힌 구간은 옵션 행을 아예 만들지 않는다
      // (창문형단열재는 상품당 490행이라 접힌 채로도 다 그리면 표가 1.2MB·DOM 2만 개 늘어 채널 전환·불러오기가 느려졌다 — 2026-09-30).
      // 펼치면(hkToggleChannelSection) 표를 다시 그려서 그 구간 행만 채운다.
      // 구간 위에 묶음(item.sectionGroup)이 있으면 묶음 줄(접히지 않는 제목) → 구간 줄(접힘) → 옵션 행 순으로 보여준다(단열벽지 647994348·11502054249: 종류 → 사이즈, 상품 탭 안에서, 2026-10-02).
      // 옵션 행이 접히면 상품ID 칸의 버튼이 안 보이니 맨 위에 상품 줄(상품ID·[상품코드 복사]·[모음전 엑셀])을 하나 둔다. 접힌 구간은 행을 만들지 않는다.
      // 종류 묶음(sectionGroup)이 없어도 구간으로 접히면서 [모음전 엑셀]이 열린 상품(창문형 구간 상품 5012855593, 2026-10-08)에는 같은 상품 줄을 둔다.
      const sectionGroupKey = item.sectionGroup ? `${channelId}|${product.productId}|${item.sectionGroup}` : '';
      const needsProductRow = !!sectionGroupKey || (!!item.section && typeof window.hkMoeumReady === 'function' && window.hkMoeumReady(channelId, product));
      if (i === 0 && needsProductRow) {
        const link = _hkChannelProductLink(channelId, product);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-product-row">
          <td colspan="${span}">
            <div class="hk-kind-head">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-box"></i></span>
              <strong>${link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId}</strong>
              <span class="hk-group-count">옵션 ${product.items.length}개</span>
              ${_hkCopyProductCodeButtonHtml(product)}${_hkMoeumExcelButtonHtml(channelId, product)}
            </div>
          </td>
        </tr>`;
      }
      if (sectionGroupKey && (i === 0 || product.items[i - 1].sectionGroup !== item.sectionGroup)) {
        const stat = sectionGroupStats[sectionGroupKey];
        rowsHtml += `<tr class="hk-group-summary-row hk-section-group-row is-expanded" data-section-group-key="${sectionGroupKey}">
          <td colspan="${span}">
            <div class="hk-group-toggle">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-folder"></i></span>
              <strong>${item.sectionGroup}</strong>
              <span class="hk-group-count">옵션 ${stat.count}개${stat.inactive ? ` · 판매중지·품절 ${stat.inactive}개` : ''}${stat.min != null ? ` · ${_hkIsoDraftNumber(stat.min)} ~ ${_hkIsoDraftNumber(stat.max)}원` : ''}</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
            </div>
          </td>
        </tr>`;
      }
      const sectionKey = item.section ? `${channelId}|${product.productId}|${item.section}` : '';
      if (sectionKey && (i === 0 || product.items[i - 1].section !== item.section)) {
        const stat = sectionStats[sectionKey];
        const sectionExpanded = _hkExpandedChannelSections.has(sectionKey);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-summary-row${item.sectionGroup ? ' hk-section-in-group' : ''}${sectionExpanded ? ' is-expanded' : ''}" data-section-key="${sectionKey}">
          <td colspan="${span}">
            <button type="button" class="hk-group-toggle" aria-expanded="${sectionExpanded}" onclick="hkToggleChannelSection(this)">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-table-cells"></i></span>
              <strong>${product.sectionLabel ? product.sectionLabel + ' · ' : ''}${item.section}</strong>
              <span class="hk-group-representative">${product.productId}</span>
              <span class="hk-group-count">옵션 ${stat.count}개${stat.min != null ? ` · ${_hkIsoDraftNumber(stat.min)} ~ ${_hkIsoDraftNumber(stat.max)}원` : ''}</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
              <span class="hk-group-toggle-label">${sectionExpanded ? '옵션 접기' : '옵션 보기'}</span>
              <i class="fa-solid fa-chevron-down hk-group-chevron"></i>
            </button>
          </td>
        </tr>`;
      }
      if (sectionKey && !_hkExpandedChannelSections.has(sectionKey)) return;
      const targetPrice = _hkChannelTargetPrice(categoryId, item.productCode, channelId, product, item); // 스마트스토어에 올리는 값(스토어 판매가가 있으면 그 값) — 기준가·옵션추가금 계산용
      const trackedPrice = _hkChannelTrackedPrice(categoryId, item.productCode, channelId, product, item); // 단가표 판매가 — '현재 판매가'·차액·변경 표시용
      const basePrice = baseByProduct[product.productId];
      const optionAdd = (targetPrice != null && basePrice != null) ? targetPrice - basePrice : null;
      const inactive = !!item.status;
      // 일부 실제 상품은 어느 옵션보다도 낮은 별도 기준가를 쓴다(2K·라이트폼 세트).
      const isBase = product.basePrice == null && i === baseIndexByProduct[product.productId];
      const priceDiff = (trackedPrice != null && item.prevPrice != null) ? trackedPrice - item.prevPrice : null;
      const shippingChanged = !inactive && item.prevShipping != null && product.baseShipping != null && item.prevShipping !== product.baseShipping;
      const priceChanged = !inactive && !!priceDiff;
      const productLink = _hkChannelProductLink(channelId, product);
      const productIdValue = (productLink
        ? `<a href="${productLink}" target="_blank" rel="noopener noreferrer">${product.productId}</a>`
        : product.productId) + _hkChannelGroupBadge(product);
      // 구간으로 접히는 상품은 구간의 첫 줄이 없을 수 있어 rowspan 대신 줄마다 상품ID를 적는다.
      // 스토어 옵션명(storeName)이 전부 적힌 모음전 상품은 상품ID 칸 아래에 [모음전 엑셀] 버튼 — 스마트스토어 옵션 가격 일괄 수정 파일(js/pricing-hankook-moeum.js).
      const productButtons = _hkProductButtonsHtml(channelId, product); // 상품코드 복사 + 모음전 엑셀 버튼(공용 부품)
      const productIdCell = item.section
        ? `<td class="hk-iso-listing-id">${productIdValue}</td>`
        : (i === 0 ? `<td class="hk-iso-listing-id" rowspan="${product.items.length}">${productIdValue}${productButtons}</td>` : '');
      const sectionClass = sectionKey ? ' hk-section-member-row' : '';
      const sectionAttr = sectionKey ? ` data-section-key="${sectionKey}"` : '';
      const groupStartClass = (i === 0 && groupIndex > 0) ? ' hk-iso-listing-group-start' : '';
      const statusClass = inactive ? ` is-inactive is-${item.status}` : '';
      // 옵션이 둘 이상인 상품은 라디오로 기준가 옵션을 고른다(하나뿐이면 그 옵션이 곧 기준).
      // 한국단열 스마트스토어 표는 '현재 판매가' 칸에 단가표 판매가(원래 가격)를 보이고, 스토어에 올리는 값은 바로 옆 '스토어 판매가' 칸에서 따로 본다.
      const listedPrice = trackedPrice;
      const priceNumber = _hkIsoDraftNumber(listedPrice);
      const priceContent = product.items.length > 1 && product.basePrice == null
        ? `<label class="hk-base-pick" title="${isBase ? '이 상품의 기준가가 되는 옵션입니다' : '눌러서 이 옵션을 기준가로 지정'}"><input type="radio" name="hkbase-${channelId}-${product.productId}"${isBase ? ' checked' : ''} onchange="hkChannelSetBase('${channelId}','${product.productId}',${i})"><span>${priceNumber}</span></label>`
        : priceNumber;
      // 옵션이 하나뿐이거나 전 옵션이 품절·판매중지(상품 자체가 품절)면 기준으로 삼을 다른 옵션이 없으니 경고하지 않는다.
      const baseInactive = isBase && inactive && product.items.length > 1 && product.items.some(other => !other.status);
      const baseTitle = baseInactive ? ' title="기준가 옵션이 품절·판매중지 상태입니다 — 다른 옵션을 기준으로 지정하세요"' : '';
      const statusOptions = [['', '판매중'], ['soldout', '품절'], ['stopped', '판매중지']]
        .map(([value, label]) => `<option value="${value}"${(item.status || '') === value ? ' selected' : ''}>${label}</option>`).join('');
      const memberClass = groupProductCode ? ' hk-group-member-row' : '';
      const hiddenByGroup = !!groupProductCode && !_hkExpandedChannelGroups.has(groupProductCode);
      rowsHtml += `<tr class="${(groupStartClass + statusClass + memberClass + sectionClass).trim()}" data-hk-key="${product.productId}|${i}"${groupProductCode ? ` data-group-code="${groupProductCode}"` : ''}${kindKey ? ` data-kind-key="${kindKey}"` : ''}${hiddenByGroup || !kindOpen ? ' hidden' : ''}${sectionAttr}>
        <td class="hk-iso-draft-name">${_hkChannelItemName(categoryId, product, item)}</td>
        <td class="hk-iso-draft-code">${item.displayCode ?? item.productCode}</td>
        ${productIdCell}
        ${storeCol ? `<td class="hk-store-price-cell${priceChanged ? ' is-changed' : ''}">${typeof window.hkStoreCellHtml === 'function' ? window.hkStoreCellHtml(product.productId, item.priceCode || item.productCode, listedPrice) : '—'}</td>` : ''}
        <td class="hk-iso-ship-final-price${isBase ? ' is-base-option' : ''}${baseInactive ? ' is-base-inactive' : ''}${priceChanged ? ' is-changed' : ''}"${baseTitle}>${priceContent}</td>
        <td>${_hkIsoDraftNumber(basePrice)}</td>
        <td>${optionAdd == null ? '—' : _hkIsoDraftNumber(optionAdd)}</td>
        <td${_hkChannelStockCellAttrs(item)}>${_hkIsoDraftNumber(_hkChannelStock(item, 99999999))}</td>
        <td class="hk-iso-listing-status"><select class="hk-channel-status-select${inactive ? ' is-' + item.status : ''}" onchange="hkChannelSetStatus('${channelId}','${product.productId}',${i},this.value)" title="옵션 판매상태">${statusOptions}</select></td>
        <td>${_hkIsoDraftNumber(product.baseShipping)}</td>
        <td>${product.shippingBasis || '—'}</td>
        <td>${_hkIsoDraftNumber(product.jejuShipping)}</td>
        <td>${product.returnExchange || '—'}</td>
        <td class="hk-iso-listing-prev-price">${_hkIsoDraftNumber(item.prevPrice)}</td>
        <td class="hk-iso-listing-diff${priceChanged ? ' is-changed' : ''}">${priceDiff == null ? '—' : (priceDiff > 0 ? '+' : '') + _hkIsoDraftNumber(priceDiff)}</td>
        <td class="hk-iso-listing-prev-shipping${shippingChanged ? ' is-changed' : ''}">${_hkIsoDraftNumber(item.prevShipping)}</td>
      </tr>`;
    });
  });

  const optionCount = products.reduce((sum, product) => sum + product.items.length, 0);
  const groupedProductCount = [...groupedProducts.values()].reduce((sum, count) => sum + count, 0);
  const displayProductCount = products.length - groupedProductCount + groupedProducts.size;
  const groupCountLabel = groupedProductCount ? ` · 그룹 구성 ${groupedProductCount}` : '';
  return `<div class="card pricing-cost-card hk-iso-channel-listing">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${categoryLabel}<span class="pricing-spec-badge">상품 ${displayProductCount}${groupCountLabel} · 옵션 ${optionCount}</span></div>
      <span class="pricing-result-hint">상품코드 기준 현재 판매가와 수정 전 판매가 비교 · <span class="hk-base-legend">파란 칸</span> = 기준가 옵션(옵션 옆 동그라미를 눌러 변경)</span>
    </div>
    ${_hkChannelNoteHtml(channelId, categoryId)}
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-listing-table">
        <colgroup>
          <col style="width:300px"><col style="width:130px"><col style="width:100px">
          ${storeCol ? '<col style="width:140px">' : ''}<col style="width:120px"><col style="width:90px"><col style="width:100px">
          <col style="width:110px"><col style="width:110px"><col style="width:80px"><col style="width:90px">
          <col style="width:90px"><col style="width:100px"><col style="width:100px">
          <col style="width:100px"><col style="width:100px">
        </colgroup>
        <thead><tr>
          <th class="hk-iso-head-base">상품명</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">상품ID</th>
          ${storeCol ? '<th class="hk-iso-head-store">스토어 판매가</th>' : ''}
          <th class="hk-iso-head-rate">현재 판매가</th>
          <th class="hk-iso-head-base">기준가</th>
          <th class="hk-iso-head-base">옵션추가금</th>
          <th class="hk-iso-head-base">재고수량</th>
          <th class="hk-iso-head-base">판매상태</th>
          <th class="hk-iso-head-base">배송비</th>
          <th class="hk-iso-head-base">배송비 기준</th>
          <th class="hk-iso-head-base">제주배송비</th>
          <th class="hk-iso-head-base">편도/교환</th>
          <th class="hk-iso-head-prev">수정 전 판매가</th>
          <th class="hk-iso-head-diff">차액</th>
          <th class="hk-iso-head-prev">수정 전 배송비</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>`;
}

