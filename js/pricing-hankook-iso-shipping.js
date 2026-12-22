// pricing-hankook-iso-shipping.js — 2단계 상품번호별 배송비·실판매가 블록
// 2026-12-22 pricing-hankook.js를 나눔. 로드 순서를 지켜야 한다: pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
/* ═══════════════════════════════════════
   2단계 — 상품번호(실제 등록 상품)별 배송비/실판매가

   1단계 판매가는 "이론상 기준가"이고, 실제로는 상품번호(리스팅)마다 배송비
   정책이 달라서 같은 옵션도 최종 판매가가 달라진다(2026-09-16, 사용자가 준
   원본 엑셀 "아이소핑크_실제단가.xlsx"로 확인) — 그래서 1단계 표 안에서
   자동 계산으로 흡수하지 않고 이렇게 별도 블록으로 관리한다.

   블록 하나 = 같은 배송비 정책을 쓰는 상품번호 묶음 하나. rows는
   sourceAccordion의 원본 행(HK_ISO_CONNECTED_DRAFTS[...].rows)과 같은
   순서로 1:1 대응 — thickness/saleSize를 다시 안 적어도 되게.

   실제 계산 관계(엑셀 역산으로 확인):
   - 배송비차액 = 5장당실제배송비 − 5장당배송비(기준)
   - 1장당배송비차액 = 배송비차액 ÷ 5 (참고용, 실제 판매수량과 무관하게 항상 5로 나눔)
   - 배송비 플러스 금액은 1장당배송비차액을 "참고"해서 사람이 100원 단위로
     반올림/결정하는 값이라 순수 계산으로 못 만든다 — 그래서 직접입력(노란색).
   - 실판매가 = 1단계 판매가 + 배송비 플러스 금액
   ═══════════════════════════════════════ */
const HK_ISO_SHIPPING_BLOCKS = [
  {
    id: 'iso_600x900_1',
    title: '아이소핑크 600x900',
    productNumbers: ['439103571', '2229818356', '3020442618', '439904706', '442086644'],
    sourceAccordion: 'iso_600x900',
    saleGroupLabel: '600*900',
    isAdhesive: false,
    schema: 'per5',
    sharedBaseShipping: true,
    baseShipping5: 6000,
    // HK_ISO_DRAFT_600X900_ROWS와 같은 순서(10T 430*430-3, 10T 600*900-3, 10T 600*900-10, 20T ... ) — 묶음 5행(10장·5장·3장·2장·2장)은 2026-10-08에 추가, 단품과 같은 5장당 배송비·플러스 0
    rows: [
      { actualShipping5: 5200,  plusAmount: -200 },
      { actualShipping5: 6500,  plusAmount: 0 },
      { actualShipping5: 6500,  plusAmount: 0 },
      { actualShipping5: 5500,  plusAmount: -100 },
      { actualShipping5: 5500,  plusAmount: 0 },
      { actualShipping5: 5500,  plusAmount: 0 },
      { actualShipping5: 5500,  plusAmount: -100 },
      { actualShipping5: 6500,  plusAmount: 0 },
      { actualShipping5: 6500,  plusAmount: 0 },
      { actualShipping5: 6000,  plusAmount: 0 },
      { actualShipping5: 7000,  plusAmount: 0 },
      { actualShipping5: 7000,  plusAmount: 0 },
      { actualShipping5: 6500,  plusAmount: 100 },
      { actualShipping5: 8700,  plusAmount: 0 },
      { actualShipping5: 8700,  plusAmount: 0 },
      { actualShipping5: 5500,  plusAmount: -100 },
      { actualShipping5: 12200, plusAmount: 700 },
      { actualShipping5: 6500,  plusAmount: 100 },
      { actualShipping5: 17000, plusAmount: 1000 },
    ],
  },
  {
    id: 'adhesive_600x900_1',
    followsBlock: 'iso_600x900_1', // 같은 상품 페이지라 5장당 배송비는 일반 600x900 블록 값을 따른다(행마다 따로 입력하지 않는다 — 10장 묶음은 5장당 값 × 2박스로 계산되어야 한다)
    title: '접착식 아이소핑크 600x900',
    // 첫 변형(3/1/1/1/1장) 행은 439103571 등 스마트스토어 상품번호들이 쓰고,
    // 묶음(10/5/3/2/2장) 행은 "쿠팡전용"(별도 상품, 상품번호 없이 채널명으로만
    // 구분됨)이 쓴다 — 같은 표 안에 두 채널이 같이 있다(2026-09-16).
    productNumbers: ['439103571', '2229818356', '3020442618', '439904706', '3736232926'],
    sourceAccordion: 'adhesive_600x900_a',
    saleGroupLabel: '600*900',
    isAdhesive: true,
    schema: 'per5',
    baseShipping5: 6000,
    // HK_ISO_DRAFT_ADHESIVE_600X900_ROWS와 같은 순서(10T-3장, 10T-10장(묶음),
    // 20T-1장, 20T-5장(묶음), ... )
    rows: [
      { actualShipping5: 6500, plusAmount: 100 },  // 10T 600*900-3
      { actualShipping5: 6500, plusAmount: 0 },    // 10T 600*900-10 (쿠팡전용)
      { actualShipping5: 5500, plusAmount: 0 },    // 20T 600*900-1
      { actualShipping5: 5500, plusAmount: 0 },    // 20T 600*900-5 (쿠팡전용)
      { actualShipping5: 6500, plusAmount: 100 },  // 30T 600*900-1
      { actualShipping5: 6500, plusAmount: 0 },    // 30T 600*900-3 (쿠팡전용)
      { actualShipping5: 7000, plusAmount: 200 },  // 40T 600*900-1
      { actualShipping5: 7000, plusAmount: 0 },    // 40T 600*900-2 (쿠팡전용)
      { actualShipping5: 8700, plusAmount: 600 },  // 50T 600*900-1
      { actualShipping5: 8700, plusAmount: 0 },    // 50T 600*900-2 (쿠팡전용)
    ],
  },
  /* 900x1800 계열은 600x900과 배송비 구조 자체가 다르다(2026-09-16, 원본
     엑셀로 확인) — "5장당" 기준이 아니라 "1장당 배송비 + 몇 개마다 배송비
     청구하는지(실제배송비가 숫자가 아니라 텍스트 규칙)" 구조이고, 알림쿠폰
     칸이 따로 있다. 결정적으로 실판매가 공식 자체가 다르다:
     - 유료배송 상품(아래 첫 블록): 실판매가 = 판매가 그대로. 배송비 플러스
       금액은 "이걸 가격에 얹으면 얼마일지"의 참고값일 뿐 실제로는 안 얹는다
       (배송비는 결제 시 별도로 받으니까).
     - 무료배송 상품(상품번호 "(무료)" 표시): 실판매가 = 판매가 + 배송비
       플러스 금액(무료배송으로 보이게 하려고 배송비를 가격에 얹음).
     schema:'per1Coupon'으로 구분해서 별도 렌더러(_hkIsoShippingBlockHtmlPerUnit)
     로 그린다. */
  /* 알림 쿠폰 칸은 2026-10-21 전부 0으로 바꿨다(사용자 지시 — 알림 쿠폰을 더 쓰지 않고, 칸이 헷갈려서). 이 칸은 값을 저장만 하고 가격 계산에는 안 쓰인다 —
     실판매가 = 기준 판매가 + 배송비 플러스 금액이라, 플러스 금액(예전에 실제 택배비 + 쿠폰 1,000원을 올림해 직접 입력한 값)은 그대로 두었다. DB에 저장된 예전 값(1,000)은 불러올 때 무시한다. */
  {
    id: 'iso_900x1800_single_1',
    title: '아이소핑크 900x1800 단품',
    productNumbers: [], // 원본 엑셀에 상품번호 표시 없음(유료배송 기본값으로 보임)
    sourceAccordion: 'iso_900x1800_single',
    saleGroupLabel: '900*1800',
    isAdhesive: false,
    schema: 'per1Coupon',
    isFreeShipping: false,
    // HK_ISO_DRAFT_900X1800_SINGLE_ROWS와 같은 순서(10T~100T, 전부 -1)
    rows: [
      { perUnitShipping: 7000, actualShippingText: '5개마다', coupon: 0, plusAmount: 5500 },
      { perUnitShipping: 8000, actualShippingText: '5개마다', coupon: 0, plusAmount: 8000 },
      { perUnitShipping: 8000, actualShippingText: '4개마다', coupon: 0, plusAmount: 9500 },
      { perUnitShipping: 6500, actualShippingText: '3개마다', coupon: 0, plusAmount: 9500 },
      { perUnitShipping: 7000, actualShippingText: '3개마다', coupon: 0, plusAmount: 12000 },
      { perUnitShipping: 9000, actualShippingText: '2개마다', coupon: 0, plusAmount: 10500 },
      { perUnitShipping: 12000, actualShippingText: '2개마다', coupon: 0, plusAmount: 16000 },
    ],
  },
  {
    id: 'iso_900x1800_bundle_1',
    title: '아이소핑크 900x1800 묶음(무료배송)',
    productNumbers: ['5695312387'],
    sourceAccordion: 'iso_900x1800_bundle',
    saleGroupLabel: '900*1800',
    isAdhesive: false,
    schema: 'per1Coupon',
    isFreeShipping: true,
    // HK_ISO_DRAFT_900X1800_BUNDLE_ROWS와 같은 순서(10T-10,20T-5,30T-3,40T-2,50T-2,70T-1,100T-1)
    // 상품코드가 원본 엑셀에 70T·100T만 "IIso_"(I가 두 번)로 돼있다 — 실제 등록된
    // 코드를 그대로 옮긴 것(오타로 보이지만 사용자 확인 전까지 원본 그대로 둠).
    rows: [
      { actualShipping: 12200, coupon: 0, plusAmount: 13500, codeOverride: null },
      { actualShipping: 12200, coupon: 0, plusAmount: 13500, codeOverride: null },
      { actualShipping: 11000, coupon: 0, plusAmount: 12000, codeOverride: null },
      { actualShipping: 9900,  coupon: 0, plusAmount: 11000, codeOverride: null },
      { actualShipping: 12200, coupon: 0, plusAmount: 13500, codeOverride: null },
      { actualShipping: 9300,  coupon: 0, plusAmount: 10500, codeOverride: 'IIso_900_1800_70_1' },
      { actualShipping: 12200, coupon: 0, plusAmount: 13500, codeOverride: 'IIso_900_1800_100_1' },
    ],
  },
  {
    id: 'adhesive_900x1800_single_1',
    title: '접착식 아이소핑크 900x1800 단품',
    productNumbers: [], // 원본 엑셀에 상품번호 표시 없음(유료배송 기본값)
    sourceAccordion: 'adhesive_900x1800_single',
    saleGroupLabel: '900*1800',
    isAdhesive: true,
    schema: 'per1Coupon',
    isFreeShipping: false,
    // HK_ISO_DRAFT_ADHESIVE_900X1800_SINGLE_ROWS와 같은 순서(10T~50T, 전부 -1)
    rows: [
      { perUnitShipping: 7000, actualShippingText: '5개마다', coupon: 0, plusAmount: 5500 },
      { perUnitShipping: 8000, actualShippingText: '5개마다', coupon: 0, plusAmount: 8000 },
      { perUnitShipping: 8000, actualShippingText: '4개마다', coupon: 0, plusAmount: 9500 },
      { perUnitShipping: 6500, actualShippingText: '3개마다', coupon: 0, plusAmount: 9500 },
      { perUnitShipping: 7000, actualShippingText: '3개마다', coupon: 0, plusAmount: 12000 },
    ],
  },
  {
    id: 'adhesive_900x1800_bundle_1',
    title: '접착식 아이소핑크 900x1800 묶음(무료배송)',
    productNumbers: ['5695312387'],
    sourceAccordion: 'adhesive_900x1800_bundle',
    saleGroupLabel: '900*1800',
    isAdhesive: true,
    schema: 'per1Coupon',
    isFreeShipping: true,
    // HK_ISO_DRAFT_ADHESIVE_900X1800_BUNDLE_ROWS와 같은 순서(10T-10,20T-5,30T-3,40T-2,50T-2)
    rows: [
      { actualShipping: 12200, coupon: 0, plusAmount: 13500 },
      { actualShipping: 12200, coupon: 0, plusAmount: 13500 },
      { actualShipping: 11000, coupon: 0, plusAmount: 12000 },
      { actualShipping: 9900,  coupon: 0, plusAmount: 11000 },
      { actualShipping: 12200, coupon: 0, plusAmount: 13500 },
    ],
  },
  {
    id: 'iso_900x1800_high_t_1',
    title: '아이소핑크 900x1800 고티(무료배송)',
    productNumbers: ['5697937041'],
    sourceAccordion: 'iso_900x1800_high_t',
    saleGroupLabel: '900*1800',
    isAdhesive: false,
    schema: 'per1Coupon',
    isFreeShipping: true,
    // HK_ISO_DRAFT_900X1800_HIGH_T_ROWS와 같은 순서(70T-3,100T-3,250T-1,500T-1)
    // 이 상품번호에서는 "1장당배송비차액" 칸이 원본 엑셀에도 비어있다(빈 칸 그대로 둠).
    rows: [
      { actualShipping: 22700, coupon: 0, plusAmount: 24000 },
      { actualShipping: 31500, coupon: 0, plusAmount: 33000 },
      { actualShipping: 26800, coupon: 0, plusAmount: 28000 },
      { actualShipping: 51300, coupon: 0, plusAmount: 53000 },
    ],
  },
  {
    id: 'iso_600x900_high_t_1',
    title: '아이소핑크 600 계열 고티(무료배송)',
    productNumbers: ['4995022274'],
    sourceAccordion: 'iso_600x900_high_t',
    saleGroupLabel: '600*900',
    isAdhesive: false,
    schema: 'per5',
    baseShipping5: 0, // "배송비 무료" 기준(0원)
    divisor: 1,       // 900*1800/600 계열 고티는 원장 1장 단위라 5로 안 나눈다
    // HK_ISO_DRAFT_600X900_HIGH_T_ROWS와 같은 순서(100T-600*860-1,250T-600*430-1,
    // 250T-600*860-1,500T-600*430-1,500T-600*860-1) — 원본 엑셀에 배송비 플러스
    // 금액이 전부 빈 칸이라(무료배송인데 아직 가격에 안 얹은 상태) 0으로 둔다.
    rows: [
      { actualShipping5: 5500, plusAmount: 0 },
      { actualShipping5: 5500, plusAmount: 0 },
      { actualShipping5: 9300, plusAmount: 0 },
      { actualShipping5: 9300, plusAmount: 0 },
      { actualShipping5: 17000, plusAmount: 0 },
    ],
  },
  {
    id: 'iso_coupang_winner_1',
    title: '아이소핑크 쿠팡 위너',
    productNumbers: [], // 채널명("쿠팡전용")으로만 구분, 상품번호 없음
    sourceAccordion: 'iso_coupang_winner',
    saleGroupLabel: '쿠팡 위너',
    isAdhesive: false,
    schema: 'per5',
    codePrefix: 'IsoC', // 쿠팡 위너 전용 상품코드 접두어(원본 엑셀에서 확인)
    baseShipping5: 6000, // 600*900 행들의 기본값(수량 많은 행은 행별로 덮어씀)
    perRowDivisor: true, // "1장당배송비차액" 칼럼이 5장 고정이 아니라 행의 판매수량으로 나뉜다
    // HK_ISO_DRAFT_COUPANG_WINNER_ROWS와 같은 순서(26행). 600*860/600*430/
    // 900*1800 규격은 "5장당" 개념이 없어서(원본 엑셀에도 그 칸들이 비어있음)
    // baseShipping:null로 표시해 차액 계산을 건너뛰고 배송비 플러스 금액만 그대로 쓴다.
    // ※ 30T-5장/40T-5장, 50T-1장/50T-2장처럼 같은 수량인데 "1장당배송비차액"이
    // 원본 엑셀에서도 서로 다르게 적혀있는 행이 있다(40T-5장·50T-2장) — 그 칸은
    // 참고용 표시일 뿐 실판매가 계산에는 안 쓰여서, 여기서는 행의 실제 판매수량
    // 기준으로 일관되게 계산한다(원본의 그 두 칸과는 다르게 보일 수 있음).
    rows: [
      { baseShipping: 12000, actualShipping5: 13000, plusAmount: 100 },  // 10T 600*900-10
      { baseShipping: 24000, actualShipping5: 26000, plusAmount: 100 },  // 10T 600*900-20
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 100 },  // 20T 600*900-5
      { baseShipping: 12000, actualShipping5: 13000, plusAmount: 100 },  // 20T 600*900-10
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 30T 600*900-1
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 200 },  // 30T 600*900-3
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 100 },  // 30T 600*900-5
      { baseShipping: 12000, actualShipping5: 13000, plusAmount: 200 },  // 30T 600*900-10
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 300 },  // 40T 600*900-2
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 40T 600*900-5
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 50T 600*900-1
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 50T 600*900-2
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 70T 600*900-1
      { baseShipping: 6000,  actualShipping5: 6500,  plusAmount: 500 },  // 100T 600*900-1
      { baseShipping: null,  actualShipping5: 5500,  plusAmount: 5500 }, // 100T 600*860-1
      { baseShipping: null,  actualShipping5: 9300,  plusAmount: 9300 }, // 250T 600*860-1
      { baseShipping: null,  actualShipping5: 5500,  plusAmount: 5500 }, // 250T 600*430-1
      { baseShipping: null,  actualShipping5: 17000, plusAmount: 17000 }, // 500T 600*860-1
      { baseShipping: null,  actualShipping5: 9300,  plusAmount: 9300 }, // 500T 600*430-1
      { baseShipping: null,  actualShipping5: 12200, plusAmount: 12200 }, // 10T 900*1800-10
      { baseShipping: null,  actualShipping5: 12200, plusAmount: 12200 }, // 20T 900*1800-5
      { baseShipping: null,  actualShipping5: 11000, plusAmount: 11000 }, // 30T 900*1800-3
      { baseShipping: null,  actualShipping5: 9900,  plusAmount: 9900 }, // 40T 900*1800-2
      { baseShipping: null,  actualShipping5: 12200, plusAmount: 12200 }, // 50T 900*1800-2
      { baseShipping: null,  actualShipping5: 9300,  plusAmount: 9300 }, // 70T 900*1800-1
      { baseShipping: null,  actualShipping5: 12200, plusAmount: 12200 }, // 100T 900*1800-1
    ],
  },
];

/* 배송비 블록 하나를 표로 그린다 — KS정품/호수/규격/판매사이즈/상품코드는
   sourceAccordion 원본 행에서 그대로 읽고, 배송비 관련 칸만 이 블록 고유 값.
   판매가(basePrice)는 1단계 표의 실제 입력칸(.hk-iso-final-price-input) 값을
   그때그때 읽어온다 — 1단계에서 "판매가 편집"으로 값을 바꿨으면 그 값이
   반영된다(정적 시드 데이터가 아니라 살아있는 DOM 값). 아직 1단계가 그려지기
   전이면(초기 로드 순서상 있을 수 없지만 방어적으로) 시드값으로 대체한다. */
function _hkIsoShippingBlockHtml(block) {
  const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
  const livePriceInputs = document.querySelectorAll(`#hkIsoAcc-${block.sourceAccordion} .hk-iso-final-price-input`);
  const divisor = block.divisor ?? 5;
  // divisor가 1인 블록(예: 600 계열 고티 — 원장 1장 단위 무료배송)은 "5장당"이
  // 아니라 "배송비 무료" 기준이라 칼럼 이름을 다르게 붙인다(2026-09-16).
  const shippingLabel = divisor === 1 ? '배송비 무료' : `${divisor}장당<br>배송비`;
  const actualLabel = divisor === 1 ? '실제배송비' : `${divisor}장당<br>실제배송비`;
  let currentThickness = null;
  const rows = sourceRows.map((row, i) => {
    const thicknessMatch = row.name.match(/(\d+)T/);
    if (thicknessMatch) currentThickness = Number(thicknessMatch[1]);
    const ship = block.rows[i] || {};
    const code = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, currentThickness, block.isAdhesive, block.codePrefix);
    const basePrice = livePriceInputs[i] ? _hkIsoDraftParseNumber(livePriceInputs[i].value) : Number(row.price);
    // 행마다 기준배송비가 다른 블록(쿠팡 위너 — 수량 많으면 기준배송비도 배수로
    // 올라감)을 위해 행별 baseShipping을 우선 쓴다. null이면 "이 규격은 5장당
    // 개념이 없다"는 뜻(600*860/900*1800류 큰 두께) — 그 경우 차액 계산 자체를
    // 건너뛰고 배송비 플러스 금액을 그대로 표시만 한다(2026-09-16).
    const hasBase = ship.baseShipping !== null;
    const baseShipping = hasBase ? (ship.baseShipping ?? block.baseShipping5) : null;
    const actualShipping = ship.actualShipping5 ?? 0;
    const shippingDiff = hasBase ? actualShipping - baseShipping : null;
    const rowDivisor = block.perRowDivisor ? (Number(String(row.saleSize).split('-').pop()) || 1) : divisor;
    const perUnitDiff = hasBase ? shippingDiff / rowDivisor : null;
    const plusAmount = ship.plusAmount ?? 0;
    const finalPrice = basePrice + plusAmount;
    const usesSharedBase = (!!block.sharedBaseShipping || !!block.followsBlock) && hasBase;
    const baseShippingCell = hasBase
      ? (usesSharedBase
        ? `<span class="hk-iso-shared-base-value">${_hkIsoDraftNumber(baseShipping)}</span>`
        : `<input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-base-input" value="${baseShipping.toLocaleString()}" oninput="recalcHkIsoShippingRow(this)" onblur="formatHkIsoDraftPrice(this)">`)
      : `<span class="hk-iso-ship-blank-cell">—</span>`;
    return `<tr data-shipping-block-id="${block.id}" data-source-accordion="${block.sourceAccordion}" data-row-index="${i}" data-product-code="${code}" data-base-price="${basePrice}" data-base-shipping="${baseShipping ?? ''}" data-has-base="${hasBase ? 1 : 0}" data-shared-base="${usesSharedBase ? 1 : 0}" data-divisor="${rowDivisor}">
      <td class="hk-iso-draft-name">${row.name || '　'}</td>
      <td>${_hkIsoDraftNumber(row.unit)}</td>
      <td>${row.spec || '—'}</td>
      <td>${row.saleSize}</td>
      <td class="hk-iso-draft-code">${_hkIsoCodeCellInner(code)}</td>
      <td class="hk-iso-ship-base-price">${_hkIsoDraftNumber(basePrice)}</td>
      <td>${baseShippingCell}</td>
      <td><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-actual-input" value="${actualShipping.toLocaleString()}" oninput="recalcHkIsoShippingRow(this)" onblur="formatHkIsoDraftPrice(this)"></td>
      <td class="hk-iso-ship-diff">${hasBase ? _hkIsoDraftNumber(shippingDiff) : '—'}</td>
      <td class="hk-iso-ship-per-unit">${hasBase ? _hkIsoDraftNumber(perUnitDiff) : '—'}</td>
      <td class="hk-iso-ship-plus-cell"><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-plus-input" value="${plusAmount.toLocaleString()}" oninput="recalcHkIsoShippingRow(this)" onblur="formatHkIsoDraftPrice(this)" title="1장당배송비차액을 참고해서 직접 정하는 값입니다(100원 단위로 반올림 등)."></td>
      <td class="hk-iso-ship-final-price">${_hkIsoDraftNumber(finalPrice)}</td>
    </tr>`;
  }).join('');

  const sharedBaseEditor = block.sharedBaseShipping
    ? `<label class="hk-iso-shared-shipping-editor">
        <span>판매 시 ${divisor}장당 배송비</span>
        <input type="text" inputmode="numeric" class="pricing-input-field" value="${Number(block.baseShipping5 || 0).toLocaleString()}" oninput="recalcHkIsoSharedBaseShipping('${block.id}',this)" onblur="formatHkIsoDraftPrice(this)">
        <em>원</em>
      </label>`
    : '';

  return `<div class="card pricing-cost-card hk-iso-shipping-block">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${block.title}<span class="pricing-spec-badge">배송 상세</span></div>
      <div class="hk-iso-header-actions">
        ${sharedBaseEditor}
        <span class="pricing-result-hint">${block.productNumbers.length ? '상품번호 ' + block.productNumbers.join(' // ') : '상품번호 미지정(기본값)'}</span>
        <button type="button" class="pricing-margin-edit-btn hk-iso-ship-refresh-btn" onclick="_hkIsoRefreshShippingSection()" title="기준 판매가를 바꿨으면 눌러서 다시 불러옵니다">
          <i class="fa-solid fa-rotate"></i> 기준 판매가 새로고침
        </button>
      </div>
    </div>
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-shipping-table">
        <thead><tr>
          <th class="hk-iso-head-base">KS정품</th>
          <th class="hk-iso-head-base">호수</th>
          <th class="hk-iso-head-base">규 격</th>
          <th class="hk-iso-head-size">판매사이즈</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">${block.saleGroupLabel}<br><span class="pricing-th-tiny">기준 판매가</span></th>
          <th class="hk-iso-head-sale-price">${shippingLabel}</th>
          <th class="hk-iso-head-sale-price">${actualLabel}</th>
          <th class="hk-iso-head-margin">배송비차액</th>
          <th class="hk-iso-head-margin">1장당<br>배송비차액</th>
          <th class="hk-iso-head-plus">배송비<br>플러스 금액</th>
          <th class="hk-iso-head-rate">실판매가</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>`;
}

/* 행 하나 재계산 — 5장당배송비/실제배송비/배송비플러스금액 중 아무거나 바뀌면 호출 */
window.recalcHkIsoShippingRow = function(input) {
  const row = input.closest('tr');
  if (!row) return;
  const basePrice = Number(row.dataset.basePrice);
  const divisor = Number(row.dataset.divisor) || 5;
  const hasBase = row.dataset.hasBase === '1';
  const actualShipping = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-actual-input')?.value);
  const plusAmount = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-plus-input')?.value);
  const sourceAccordion = row.dataset.sourceAccordion;
  const rowIndex = Number(row.dataset.rowIndex);
  const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.sourceAccordion === sourceAccordion);
  const ship = block?.rows?.[rowIndex];
  if (hasBase) {
    const baseInput = row.querySelector('.hk-iso-ship-base-input');
    const baseShipping = baseInput
      ? _hkIsoDraftParseNumber(baseInput.value)
      : Number(row.dataset.baseShipping || 0);
    row.dataset.baseShipping = baseShipping;
    const shippingDiff = actualShipping - baseShipping;
    const perUnitDiff = shippingDiff / divisor;
    row.querySelector('.hk-iso-ship-diff').textContent = _hkIsoDraftNumber(shippingDiff);
    row.querySelector('.hk-iso-ship-per-unit').textContent = _hkIsoDraftNumber(perUnitDiff);
    if (ship && row.dataset.sharedBase !== '1') ship.baseShipping = baseShipping;
  }
  if (ship) {
    ship.actualShipping5 = actualShipping;
    ship.plusAmount = plusAmount;
  }
  row.querySelector('.hk-iso-ship-final-price').textContent = _hkIsoDraftNumber(basePrice + plusAmount);
  _hkIsoSyncUnifiedShippingRow(sourceAccordion, rowIndex);
};

/* 판매 시 N장당 배송비는 상품군 공통 정책이다. 한 번 수정하면 해당 표의
   모든 규격에 같은 기준배송비를 적용하고, 실제배송비 차액만 행별로 다시 계산한다. */
/* 공통 배송 블록(sharedBaseShipping)의 "판매 시 5장당 배송비"는 그 블록의 상품번호를 쓰는 한국단열 스마트스토어 상품들의 배송비이기도 하다 —
   몰별 표·경쟁사 비교의 한국단열 배송비와 다른 몰(쿠팡·ESM·11번가) 가격 계산(_hkHkdShippingByCode)이 이 상품 배송비(product.baseShipping)를 읽는다.
   예전에는 배송 세부설정을 바꿔도 상품 배송비는 그대로(6,000)라 단가표가 반영되지 않았다(2026-10-21 사용자 확인: 6,000 → 5,500).
   그래서 블록 값을 바꾸거나 DB에서 불러온 뒤 상품 배송비를 블록 값에 맞춘다. */
function _hkIsoSyncSharedShippingToListings() {
  // 일반 블록 값을 따르는 블록(접착식)은 5장당 배송비를 그 값으로 맞추고, 행마다 따로 적어 둔 기준 배송비는 지운다 — 예전에 행마다 5,500을 적어서 10장 묶음(2박스 = 11,000원)이 5,500원으로 계산됐다.
  HK_ISO_SHIPPING_BLOCKS.forEach(follower => {
    const primary = follower.followsBlock && HK_ISO_SHIPPING_BLOCKS.find(b => b.id === follower.followsBlock);
    if (!primary) return;
    follower.baseShipping5 = primary.baseShipping5;
    follower.rows.forEach(row => { if (typeof row.baseShipping === 'number') delete row.baseShipping; });
  });
  HK_ISO_SHIPPING_BLOCKS.forEach(block => {
    if (!block.sharedBaseShipping) return;
    const baseShipping = Number(block.baseShipping5);
    if (!Number.isFinite(baseShipping)) return;
    const ids = new Set((block.productNumbers || []).map(String));
    // 같은 상품번호를 쓰는 다른 5장당 블록(접착식 600×900)의 상품도 같은 배송 정책이다 — 접착식 모음전 3736232926 (사용자 확인 2026-10-21 "여전히 6000원")
    HK_ISO_SHIPPING_BLOCKS.forEach(other => {
      if (other !== block && other.schema === 'per5' && (other.productNumbers || []).some(id => ids.has(String(id)))) other.productNumbers.forEach(id => ids.add(String(id)));
    });
    (HK_CHANNEL_LISTINGS.hkd || []).forEach(product => {
      if (ids.has(String(product.productId))) product.baseShipping = baseShipping;
    });
    // 홈페이지(자사몰)도 같은 5장당 배송비를 쓴다(사용자 확인 2026-10-21 "홈페이지 아이소핑크도 5500"). 홈페이지 상품은 번호가 따로(187·113 …)라 코드로 찾는다 —
    // 430×430·600×900 일반과 600×900 접착식 상품(5개마다 배송)만. 고티(600×860·600×430 250T·500T)는 이 블록 규칙이 아니라 그대로 둔다.
    (HK_CHANNEL_LISTINGS.homepage || []).forEach(product => {
      // 스티로폼·네오폴 430×430·600×900(5개마다)도 같다(2026-10-22 사용자 결정 — 스티로폼 600×900 5,500; 한국단열 상품에 430×430 옵션이 같이 들어 있어 같이 맞춘다). 블록 → 그 블록 코드의 홈페이지 상품.
      const isBead = String(block.id).startsWith('bead');
      const category = isBead ? 'hk_bead' : 'hk_isopink';
      const codePattern = isBead ? (String(block.id).startsWith('bead2_') ? /^Neo_(430_430|600_900)_/ : /^(St|StA)_(430_430|600_900)_/) : /^(Iso_(430_430|600_900)|IsoA_600_900)_/;
      if (product.categoryId !== category || !product.items.length) return;
      // 스티로폼·네오폴 100T '2개마다' 상품(121·129)은 5,500원 / 1개마다 — 2026-10-22 사용자(한국단열 446014684의 100T와 같게). 아이소핑크는 5개마다만.
      const basisPattern = isBead ? /(5|2)개마다/ : /5개마다/;
      if (basisPattern.test(String(product.shippingBasis || '')) && product.items.every(item => codePattern.test(String(item.productCode || '')))) {
        product.baseShipping = baseShipping;
        if (isBead && /2개마다/.test(String(product.shippingBasis))) product.shippingBasis = '1개마다';
      }
    });
  });
  _hkIsoSyncHomepageGothicShipping();
}
window._hkIsoSyncSharedShippingToListings = _hkIsoSyncSharedShippingToListings;

/* 홈페이지 고티(600×430·600×860 250T·500T)의 배송 정책은 한국단열의 같은 코드 상품(무료배송)을 따른다 — 판매가도 한국단열과 같은 값이라 배송비를 따로 받지 않는다.
   DB에 저장된 예전 값(6,000원/5개마다)이 코드 기본값을 덮어써서, 불러온 뒤 다시 맞춘다. */
function _hkIsoSyncHomepageGothicShipping() {
  (HK_CHANNEL_LISTINGS.homepage || []).forEach(product => {
    if (product.categoryId !== 'hk_isopink' || !product.items.length) return;
    if (!product.items.every(item => /^Iso_600_(430|860)_(250|500)_1$/.test(String(item.productCode || '')))) return;
    const hkdProduct = (HK_CHANNEL_LISTINGS.hkd || []).find(p => p.items.some(item => item.productCode === product.items[0].productCode));
    if (!hkdProduct) return;
    product.baseShipping = hkdProduct.baseShipping;
    product.shippingBasis = hkdProduct.shippingBasis;
    product.items.forEach(item => { item.prevShipping = hkdProduct.baseShipping; }); // 수정 전 배송비도 같은 값 — DB에 저장된 예전 6,000이 차이로 보이지 않게
  });
}
window._hkIsoSyncHomepageGothicShipping = _hkIsoSyncHomepageGothicShipping;

window.recalcHkIsoSharedBaseShipping = function(blockId, input) {
  const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.id === blockId);
  if (!block) return;
  const baseShipping = _hkIsoDraftParseNumber(input.value);
  block.baseShipping5 = baseShipping;
  _hkIsoSyncSharedShippingToListings();
  HK_ISO_SHIPPING_BLOCKS.filter(follower => follower.followsBlock === blockId).forEach(follower => {
    document.querySelectorAll(`#hkIsoShippingSection tr[data-shipping-block-id="${follower.id}"]`).forEach(row => {
      if (row.dataset.hasBase !== '1') return;
      row.dataset.baseShipping = baseShipping;
      const value = row.querySelector('.hk-iso-shared-base-value');
      if (value) value.textContent = _hkIsoDraftNumber(baseShipping);
      const actualInput = row.querySelector('.hk-iso-ship-actual-input');
      if (actualInput) window.recalcHkIsoShippingRow(actualInput);
    });
  });
  if (typeof window._hkRefreshChannelListing === 'function') window._hkRefreshChannelListing(); // 몰별 표의 배송비·다른 몰 목표가도 바로 다시 그림
  document.querySelectorAll(`#hkIsoShippingSection tr[data-shipping-block-id="${blockId}"]`).forEach(row => {
    if (row.dataset.hasBase !== '1') return;
    row.dataset.baseShipping = baseShipping;
    const value = row.querySelector('.hk-iso-shared-base-value');
    if (value) value.textContent = _hkIsoDraftNumber(baseShipping);
    const actualInput = row.querySelector('.hk-iso-ship-actual-input');
    if (actualInput) window.recalcHkIsoShippingRow(actualInput);
  });
};

/* 900x1800류(schema:'per1Coupon') 배송비 블록 렌더러 — 600x900류와 표 구조 자체가
   다르다("5장당" 기준이 아니라 1장당배송비/몇개마다/알림쿠폰 구조, 무료배송
   여부에 따라 실판매가 공식이 아예 다름). */
function _hkIsoShippingBlockHtmlPerUnit(block) {
  const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
  const livePriceInputs = document.querySelectorAll(`#hkIsoAcc-${block.sourceAccordion} .hk-iso-final-price-input`);
  let currentThickness = null;
  const rows = sourceRows.map((row, i) => {
    const thicknessMatch = row.name.match(/(\d+)T/);
    if (thicknessMatch) currentThickness = Number(thicknessMatch[1]);
    const ship = block.rows[i] || {};
    const code = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, currentThickness, block.isAdhesive, block.codePrefix);
    const basePrice = livePriceInputs[i] ? _hkIsoDraftParseNumber(livePriceInputs[i].value) : Number(row.price);
    const plusAmount = ship.plusAmount ?? 0;
    const finalPrice = block.isFreeShipping ? basePrice + plusAmount : basePrice;
    const shippingColHtml = block.isFreeShipping
      ? `<span class="hk-iso-ship-free-label">배송비 무료</span>`
      : `<input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-perunit-input" value="${(ship.perUnitShipping ?? 0).toLocaleString()}" oninput="recalcHkIsoShippingRowPerUnit(this)" onblur="formatHkIsoDraftPrice(this)">`;
    const actualShippingHtml = block.isFreeShipping
      ? `<input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-actual-input" value="${(ship.actualShipping ?? 0).toLocaleString()}" oninput="recalcHkIsoShippingRowPerUnit(this)" onblur="formatHkIsoDraftPrice(this)">`
      : `<input type="text" class="pricing-input-field hk-iso-ship-actual-text-input" value="${ship.actualShippingText ?? ''}" oninput="recalcHkIsoShippingRowPerUnit(this)">`;
    return `<tr data-source-accordion="${block.sourceAccordion}" data-row-index="${i}" data-product-code="${code}" data-base-price="${basePrice}" data-free-shipping="${block.isFreeShipping ? 1 : 0}">
      <td class="hk-iso-draft-name">${row.name || '　'}</td>
      <td>${_hkIsoDraftNumber(row.unit)}</td>
      <td>${row.spec || '—'}</td>
      <td>${row.saleSize}</td>
      <td class="hk-iso-draft-code">${_hkIsoCodeCellInner(code)}</td>
      <td class="hk-iso-ship-base-price">${_hkIsoDraftNumber(basePrice)}</td>
      <td>${shippingColHtml}</td>
      <td>${actualShippingHtml}</td>
      <td><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-coupon-input" value="${(ship.coupon ?? 0).toLocaleString()}" oninput="recalcHkIsoShippingRowPerUnit(this)" onblur="formatHkIsoDraftPrice(this)"></td>
      <td class="hk-iso-ship-blank-cell">—</td>
      <td class="hk-iso-ship-plus-cell"><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-plus-input" value="${plusAmount.toLocaleString()}" oninput="recalcHkIsoShippingRowPerUnit(this)" onblur="formatHkIsoDraftPrice(this)" title="${block.isFreeShipping ? '실판매가에 그대로 더해지는 값입니다.' : '참고용입니다 — 배송비를 결제 시 별도로 받는 상품이라 실판매가에는 안 더해집니다.'}"></td>
      <td class="hk-iso-ship-final-price">${_hkIsoDraftNumber(finalPrice)}</td>
    </tr>`;
  }).join('');

  return `<div class="card pricing-cost-card hk-iso-shipping-block">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${block.title}<span class="pricing-spec-badge">배송 상세</span>${block.isFreeShipping ? '<span class="hk-iso-free-badge">무료배송</span>' : ''}</div>
      <div class="hk-iso-header-actions">
        <span class="pricing-result-hint">${block.productNumbers.length ? '상품번호 ' + block.productNumbers.join(' // ') : '상품번호 미지정(기본값)'}</span>
        <button type="button" class="pricing-margin-edit-btn hk-iso-ship-refresh-btn" onclick="_hkIsoRefreshShippingSection()" title="기준 판매가를 바꿨으면 눌러서 다시 불러옵니다">
          <i class="fa-solid fa-rotate"></i> 기준 판매가 새로고침
        </button>
      </div>
    </div>
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-shipping-table">
        <thead><tr>
          <th class="hk-iso-head-base">KS정품</th>
          <th class="hk-iso-head-base">호수</th>
          <th class="hk-iso-head-base">규 격</th>
          <th class="hk-iso-head-size">판매사이즈</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">${block.saleGroupLabel}<br><span class="pricing-th-tiny">기준 판매가</span></th>
          <th class="hk-iso-head-sale-price">${block.isFreeShipping ? '배송비' : '1장당<br>배송비'}</th>
          <th class="hk-iso-head-sale-price">실제배송비</th>
          <th class="hk-iso-head-margin">알림 쿠폰</th>
          <th class="hk-iso-head-margin">1장당<br>배송비차액</th>
          <th class="hk-iso-head-plus">배송비<br>플러스 금액</th>
          <th class="hk-iso-head-rate">실판매가</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>`;
}

/* per1Coupon 스키마 행 재계산 — 무료배송이면 배송비플러스금액이 실판매가에
   그대로 더해지고, 유료배송이면 실판매가는 판매가 그대로(플러스금액은 참고용). */
window.recalcHkIsoShippingRowPerUnit = function(input) {
  const row = input.closest('tr');
  if (!row) return;
  const basePrice = Number(row.dataset.basePrice);
  const isFree = row.dataset.freeShipping === '1';
  const plusAmount = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-plus-input')?.value);
  const sourceAccordion = row.dataset.sourceAccordion;
  const rowIndex = Number(row.dataset.rowIndex);
  const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.sourceAccordion === sourceAccordion);
  const ship = block?.rows?.[rowIndex];
  if (ship) {
    ship.plusAmount = plusAmount;
    ship.coupon = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-coupon-input')?.value);
    if (isFree) {
      ship.actualShipping = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-actual-input')?.value);
    } else {
      ship.perUnitShipping = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-perunit-input')?.value);
      ship.actualShippingText = row.querySelector('.hk-iso-ship-actual-text-input')?.value || '';
    }
  }
  row.querySelector('.hk-iso-ship-final-price').textContent = _hkIsoDraftNumber(isFree ? basePrice + plusAmount : basePrice);
  _hkIsoSyncUnifiedShippingRow(sourceAccordion, rowIndex);
};

/* "무료배송 + 10% 네고"(schema 'free90') 블록 렌더러 — 실제배송비만 입력하고 나머지(플러스 금액·90%·단수정리·
   실판매가)는 _hkIsoFree90Parts로 계산한다. */
function _hkIsoShippingBlockHtmlFree90(block) {
  const sourceRows = HK_ISO_CONNECTED_DRAFTS[block.sourceAccordion]?.rows || [];
  const livePriceInputs = document.querySelectorAll(`#hkIsoAcc-${block.sourceAccordion} .hk-iso-final-price-input`);
  let currentThickness = null;
  const rows = sourceRows.map((row, i) => {
    const thicknessMatch = row.name.match(/(\d+)T/);
    if (thicknessMatch) currentThickness = Number(thicknessMatch[1]);
    const ship = block.rows[i] || {};
    const code = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, currentThickness, block.isAdhesive, block.codePrefix);
    const basePrice = livePriceInputs[i] ? _hkIsoDraftParseNumber(livePriceInputs[i].value) : Number(row.price);
    const parts = _hkIsoFree90Parts(basePrice, ship.actualShipping);
    return `<tr data-shipping-block-id="${block.id}" data-source-accordion="${block.sourceAccordion}" data-row-index="${i}" data-product-code="${code}" data-base-price="${basePrice}">
      <td class="hk-iso-draft-name">${row.name || '　'}</td>
      <td>${_hkIsoDraftNumber(row.unit)}</td>
      <td>${row.spec || '—'}</td>
      <td>${row.saleSize}</td>
      <td class="hk-iso-draft-code">${_hkIsoCodeCellInner(code)}</td>
      <td class="hk-iso-ship-base-price">${_hkIsoDraftNumber(basePrice)}</td>
      <td><span class="hk-iso-ship-free-label">배송비 무료</span></td>
      <td><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-ship-actual-input" value="${Number(ship.actualShipping || 0).toLocaleString()}" oninput="recalcHkIsoShippingRowFree90(this)" onblur="formatHkIsoDraftPrice(this)"></td>
      <td class="hk-iso-ship-free90-plus">${_hkIsoDraftNumber(parts.plus)}</td>
      <td class="hk-iso-ship-free90-discounted">${_hkIsoDraftNumber(parts.discounted)}</td>
      <td class="hk-iso-ship-free90-rounding">${_hkIsoDraftNumber(parts.rounding)}</td>
      <td class="hk-iso-ship-final-price">${_hkIsoDraftNumber(parts.finalPrice)}</td>
    </tr>`;
  }).join('');

  return `<div class="card pricing-cost-card hk-iso-shipping-block">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${block.title}<span class="pricing-spec-badge">배송 상세</span><span class="hk-iso-free-badge">무료배송 · 10% 네고</span></div>
      <div class="hk-iso-header-actions">
        <span class="pricing-result-hint">${block.productNumbers.length ? '상품번호 ' + block.productNumbers.join(' // ') : '상품번호 미지정(기본값)'}</span>
        <button type="button" class="pricing-margin-edit-btn hk-iso-ship-refresh-btn" onclick="_hkIsoRefreshShippingSection()" title="기준 판매가를 바꿨으면 눌러서 다시 불러옵니다">
          <i class="fa-solid fa-rotate"></i> 기준 판매가 새로고침
        </button>
      </div>
    </div>
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-shipping-table">
        <thead><tr>
          <th class="hk-iso-head-base">KS정품</th>
          <th class="hk-iso-head-base">호수</th>
          <th class="hk-iso-head-base">규 격</th>
          <th class="hk-iso-head-size">판매사이즈</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">${block.saleGroupLabel}<br><span class="pricing-th-tiny">기준 판매가</span></th>
          <th class="hk-iso-head-sale-price">배송비</th>
          <th class="hk-iso-head-sale-price">실제배송비</th>
          <th class="hk-iso-head-margin">배송비<br>플러스 금액</th>
          <th class="hk-iso-head-margin">원장판매<br>할인금액 90%</th>
          <th class="hk-iso-head-plus">단수정리</th>
          <th class="hk-iso-head-rate">실판매가<br><span class="pricing-th-tiny">10% 네고</span></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>`;
}

/* free90 행 재계산 — 실제배송비가 바뀌면 플러스 금액·90%·단수정리·실판매가를 다시 계산한다. */
window.recalcHkIsoShippingRowFree90 = function(input) {
  const row = input.closest('tr');
  if (!row) return;
  const basePrice = Number(row.dataset.basePrice);
  const actualShipping = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-ship-actual-input')?.value);
  const sourceAccordion = row.dataset.sourceAccordion;
  const rowIndex = Number(row.dataset.rowIndex);
  const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.sourceAccordion === sourceAccordion);
  const ship = block?.rows?.[rowIndex];
  if (ship) ship.actualShipping = actualShipping;
  const parts = _hkIsoFree90Parts(basePrice, actualShipping);
  row.querySelector('.hk-iso-ship-free90-plus').textContent = _hkIsoDraftNumber(parts.plus);
  row.querySelector('.hk-iso-ship-free90-discounted').textContent = _hkIsoDraftNumber(parts.discounted);
  row.querySelector('.hk-iso-ship-free90-rounding').textContent = _hkIsoDraftNumber(parts.rounding);
  row.querySelector('.hk-iso-ship-final-price').textContent = _hkIsoDraftNumber(parts.finalPrice);
  _hkIsoSyncUnifiedShippingRow(sourceAccordion, rowIndex);
};

/* 배송 상세를 현재 기준 판매가로 다시 그린다. 새로고침 버튼과 팝업을 열 때
   호출하며, 블록의 schema에 따라 렌더러를 나눈다. 아이소핑크 팝업에는 아이소핑크 블록만,
   스티로폼 팝업에는 스티로폼 블록만 보여준다(window._hkIsoShippingCategory). */
window._hkIsoShippingCategory = 'hk_isopink';
window._hkIsoRefreshShippingSection = function() {
  const section = document.getElementById('hkIsoShippingSection');
  if (!section) return;
  section.innerHTML = HK_ISO_SHIPPING_BLOCKS
    .filter(block => (block.categoryId || 'hk_isopink') === window._hkIsoShippingCategory)
    .map(block => {
      if (block.schema === 'per1Coupon') return _hkIsoShippingBlockHtmlPerUnit(block);
      if (block.schema === 'free90') return _hkIsoShippingBlockHtmlFree90(block);
      return _hkIsoShippingBlockHtml(block);
    })
    .join('');
};

/* 배송 상세값은 통합 기준가격 표에서 버튼을 눌렀을 때 팝업으로 연다. categoryId를 주면 그 카테고리의 블록만 연다. */
window.toggleHkIsoShippingSection = function(categoryId) {
  const modal = document.getElementById('hkIsoShippingModal');
  const section = document.getElementById('hkIsoShippingSection');
  if (!modal || !section) return;
  window._hkIsoShippingCategory = categoryId || 'hk_isopink';
  const title = document.getElementById('hkIsoShippingModalTitle');
  if (title) title.textContent = window._hkIsoShippingCategory === 'hk_bead' ? '스티로폼 배송 세부설정' : '아이소핑크 배송 세부설정';
  window._hkIsoRefreshShippingSection();
  modal.style.display = 'flex';
};

/* 기준 판매가 표의 "배송 정책" 칸을 누르면 배송 세부설정을 열고, 그 행이 속한 그룹의
   같은 행(상품코드)으로 이동해서 잠깐 강조한다. */
window.openHkIsoShippingFor = function(cell) {
  const row = cell?.closest('tr');
  if (!row) return;
  window.toggleHkIsoShippingSection(HK_ISO_CONNECTED_DRAFTS[row.dataset.draftTab]?.line === 'bead' ? 'hk_bead' : 'hk_isopink');
  const target = document.querySelector(
    `#hkIsoShippingSection tr[data-source-accordion="${row.dataset.draftTab}"][data-row-index="${row.dataset.rowIndex}"]`);
  if (!target) return;
  target.scrollIntoView({ block: 'center', inline: 'nearest' });
  target.classList.add('hk-iso-ship-focus');
  setTimeout(() => target.classList.remove('hk-iso-ship-focus'), 2500);
};

window.closeHkIsoShippingModal = function() {
  const modal = document.getElementById('hkIsoShippingModal');
  if (modal) modal.style.display = 'none';
};

