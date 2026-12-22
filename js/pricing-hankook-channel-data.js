// pricing-hankook-channel-data.js — 몰별 등록 상품 데이터(HK_CHANNEL_LISTINGS)와 1회성 값 이전
// 2026-12-22 pricing-hankook.js를 나눔. 로드 순서를 지켜야 한다: pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
/* ═══════════════════════════════════════
   몰별 적용·검증 — 채널별 실제 등록 상품

   상품코드를 키로 2단계 실판매가를 그대로 가져와서(엑셀에서 VLOOKUP으로 하던
   것과 같은 방식, 2026-09-16) "네이버판매가"를 만들고, 같은 상품ID 안에서
   첫 번째 옵션 가격을 "기준가"로 잡아 옵션추가금을 계산한다(첫 옵션보다 싼
   옵션이 있으면 옵션추가금이 음수). "수정 전 판매가"는
   실제 스토어에 지금 올라가 있던 값(사람이 확인해서 넣어둠)이고, 가격차이는
   그것과 새로 계산한 네이버판매가의 차이 — 이 값 보고 실제 스토어 옵션가를
   얼마나 고쳐야 하는지 판단한다.

   채널(HK_CHANNELS)별로 키를 나눠서 관리한다 — 지금은 'hkd'(한국단열)만
   실제 자료가 있고 나머지는 준비중으로 뜬다. */
const HK_CHANNEL_LISTINGS = {
  hkd: [
    {
      categoryId: 'hk_isopink',
      productId: '439103571',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      moeumLive: true, // [모음전 엑셀] — 확장이 스토어 페이지에서 옵션명·옵션 항목 제목을 읽어 만든다(js/pricing-hankook-moeum.js). 못 읽으면 아래 이름으로 만든다.
      // storeName = 스마트스토어에 올라간 실제 옵션명(2026-10-01 사용자 확인). 단가표 이름과 달라서(예: "벽산아이소핑크 1호 10T 430x430 3장",
      // 20T 600x900은 "세경아이소핑크 특호") 모음전 옵션 엑셀(js/pricing-hankook-moeum.js)은 이 이름을 그대로 쓴다.
      items: [
        { productCode: 'Iso_430_430_10_3',  prevPrice: 2500,  prevShipping: 6000, storeName: '벽산아이소핑크 1호 10T 430x430 3장' },
        { productCode: 'Iso_600_900_10_3',  prevPrice: 6500,  prevShipping: 6000, storeName: '벽산아이소핑크 1호 10T 600x900 3장' },
        { productCode: 'Iso_430_430_20_3',  prevPrice: 5400,  prevShipping: 6000, storeName: '벽산아이소핑크 특호 20T 430x430 3장' },
        { productCode: 'Iso_600_900_20_1',  prevPrice: 4000,  prevShipping: 6000, storeName: '세경아이소핑크 특호 20T 600x900 1장' },
        { productCode: 'Iso_430_430_30_2',  prevPrice: 5300,  prevShipping: 6000, storeName: '벽산아이소핑크 특호 30T 430x430 2장' },
        { productCode: 'Iso_600_900_30_1',  prevPrice: 6700,  prevShipping: 6000, storeName: '벽산아이소핑크 특호 30T 600x900 1장' },
        { productCode: 'Iso_430_430_40_2',  prevPrice: 7100,  prevShipping: 6000, storeName: '벽산아이소핑크 특호 40T 430x430 2장' },
        { productCode: 'Iso_600_900_40_1',  prevPrice: 8300,  prevShipping: 6000, storeName: '벽산아이소핑크 특호 40T 600x900 1장' },
        { productCode: 'IsoA_600_900_10_3', prevPrice: 11500, prevShipping: 6000, storeName: '★접착벽산아이소핑크 10T 600x900 3장' },
        { productCode: 'IsoA_600_900_20_1', prevPrice: 6000,  prevShipping: 6000, storeName: '★접착벽산아이소핑크 20T 600x900 1장' },
        { productCode: 'IsoA_600_900_30_1', prevPrice: 8200,  prevShipping: 6000, storeName: '★접착벽산아이소핑크 30T 600x900 1장' },
        { productCode: 'IsoA_600_900_40_1', prevPrice: 10600, prevShipping: 6000, storeName: '★접착벽산아이소핑크 40T 600x900 1장' },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '2229818356',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      moeumLive: true, // [모음전 엑셀] — 옵션명·옵션 항목 제목은 확장이 스토어 상품 페이지에서 직접 읽는다(js/pricing-hankook-moeum.js)
      items: [
        { productCode: 'Iso_430_430_10_3',  prevPrice: 2500,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_10_3',  prevPrice: 5400,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_20_3',  prevPrice: 5300,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_20_1',  prevPrice: 7100,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_30_2',  prevPrice: 6500,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_30_1',  prevPrice: 4000,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_40_2',  prevPrice: 6700,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_40_1',  prevPrice: 8300,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_10_3', prevPrice: 11500, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_20_1', prevPrice: 6000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_30_1', prevPrice: 9000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_40_1', prevPrice: 10600, prevShipping: 6000 },
      ],
    },
    // ── 아래는 2026-09-21에 추가(엑셀 3단계 원본 그대로) ──
    {
      categoryId: 'hk_isopink',
      productId: '3020442618',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      items: [
        { productCode: 'Iso_430_430_10_3',  prevPrice: 2500,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_10_3',  prevPrice: 6500,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_20_3',  prevPrice: 5400,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_20_1',  prevPrice: 4000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_10_3', prevPrice: 11500, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_20_1', prevPrice: 6000,  prevShipping: 6000 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '439904706',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      items: [
        { productCode: 'Iso_600_900_20_1',   prevPrice: 4000,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_30_2',   prevPrice: 5300,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_30_1',   prevPrice: 6700,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_40_2',   prevPrice: 7100,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_40_1',   prevPrice: 8300,  prevShipping: 6000 },
        { productCode: 'Iso_430_430_50_2',   prevPrice: 8700,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_50_1',   prevPrice: 11000, prevShipping: 6000 },
        { productCode: 'Iso_430_430_70_1',   prevPrice: 6000,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_70_1',   prevPrice: 14950, prevShipping: 6000 },
        { productCode: 'Iso_430_430_100_1',  prevPrice: 8700,  prevShipping: 6000 },
        { productCode: 'Iso_600_900_100_1',  prevPrice: 21850, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_10_3',  prevPrice: 11500, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_20_1',  prevPrice: 6000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_30_1',  prevPrice: 8200,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_40_1',  prevPrice: 10600, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_50_1',  prevPrice: 13650, prevShipping: 6000 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '3736232926',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      items: [
        { productCode: 'IsoA_600_900_10_3', prevPrice: 11500, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_20_1', prevPrice: 6000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_30_1', prevPrice: 9000,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_40_1', prevPrice: 10600, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_50_1', prevPrice: 15000, prevShipping: 6000 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '442086644',
      baseShipping: 6000,
      shippingBasis: '5개마다',
      jejuShipping: 10000,
      returnExchange: '8500/17000',
      // 이 상품만 "수정 전 배송비"가 6500(현재 배송비 6000과 다름)
      items: [
        { productCode: 'Iso_430_430_70_1',  prevPrice: 6000,  prevShipping: 6500 },
        { productCode: 'Iso_600_900_70_1',  prevPrice: 13900, prevShipping: 6500 },
        { productCode: 'Iso_430_430_100_1', prevPrice: 8500,  prevShipping: 6500 },
        { productCode: 'Iso_600_900_100_1', prevPrice: 20300, prevShipping: 6500 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '4995022274',
      baseShipping: 0,
      shippingBasis: '-',
      jejuShipping: 30000,
      returnExchange: '20000/40000',
      items: [
        { productCode: 'Iso_600_860_100_1', prevPrice: 29500,  prevShipping: 0 },
        { productCode: 'Iso_600_430_250_1', prevPrice: 38000,  prevShipping: 0 },
        { productCode: 'Iso_600_860_250_1', prevPrice: 65000,  prevShipping: 0 },
        { productCode: 'Iso_600_430_500_1', prevPrice: 72000,  prevShipping: 0 },
        { productCode: 'Iso_600_860_500_1', prevPrice: 126000, prevShipping: 0 },
        // 2026-11-05 사용자 지시 — 이형 사이즈 550x450 400T 옵션 추가. 아이소핑크 단가와 연동하지 않는 **고정 판매가 60,000원**이라
        // 공통 단가표에 없는 코드로 두고 targetPrice(채널 전용 옵션의 직접 판매가)로 못 박았다. 무료배송 상품이라 배송비 0.
        { productCode: 'Iso_550_450_400_1', productName: '아이소핑크 550x450 400T (이형)', targetPrice: 60000, prevPrice: 60000, prevShipping: 0 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '5695312387',
      baseShipping: 0,
      shippingBasis: '-',
      jejuShipping: 30000,
      returnExchange: '31000/62000',
      // 70T·100T 코드가 "IIso_"(I 두 번)인 건 실제 등록 코드 그대로(2단계와 동일).
      items: [
        { productCode: 'Iso_900_1800_10_10',   prevPrice: 51500, prevShipping: 0 },
        { productCode: 'Iso_900_1800_20_5',    prevPrice: 52000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_30_3',    prevPrice: 46900, prevShipping: 0 },
        { productCode: 'Iso_900_1800_40_2',    prevPrice: 42600, prevShipping: 0 },
        { productCode: 'Iso_900_1800_50_2',    prevPrice: 50100, prevShipping: 0 },
        { productCode: 'IIso_900_1800_70_1',   prevPrice: 39500, prevShipping: 0 },
        { productCode: 'IIso_900_1800_100_1',  prevPrice: 49500, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_10_10',  prevPrice: 98500, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_20_5',   prevPrice: 85000, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_30_3',   prevPrice: 75000, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_40_2',   prevPrice: 58500, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_50_2',   prevPrice: 77500, prevShipping: 0 },
      ],
    },
    {
      categoryId: 'hk_isopink',
      productId: '5697937041',
      baseShipping: 0,
      shippingBasis: '-',
      jejuShipping: 70000,
      returnExchange: '40000/80000',
      items: [
        { productCode: 'Iso_900_1800_70_3',  prevPrice: 111000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_100_3', prevPrice: 141000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_250_1', prevPrice: 178000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_500_1', prevPrice: 353000, prevShipping: 0 },
      ],
    },
    // ── 2026-09-21 추가 2차: 900x1800 단품은 옵션 하나마다 상품ID가 따로(상품당 옵션 1개),
    //    배송비/배송비기준/제주/편도교환도 상품마다 다르다(엑셀 원본 그대로).
    { categoryId: 'hk_isopink', productId: '8324406068',  baseShipping: 5500, shippingBasis: '5개마다', jejuShipping: 20000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_900_1800_10_1',   prevPrice: 3800,  prevShipping: 10400 }] },
    { categoryId: 'hk_isopink', productId: '8456757485',  baseShipping: 8000, shippingBasis: '5개마다', jejuShipping: 20000, returnExchange: '11000/22000',
      items: [{ productCode: 'Iso_900_1800_20_1',   prevPrice: 7700,  prevShipping: 11700 }] },
    { categoryId: 'hk_isopink', productId: '11097629335', baseShipping: 9500, shippingBasis: '4개마다', jejuShipping: 20000, returnExchange: '13000/26000',
      items: [{ productCode: 'Iso_900_1800_30_1',   prevPrice: 11000, prevShipping: 11700 }] },
    { categoryId: 'hk_isopink', productId: '8324375715',  baseShipping: 9500, shippingBasis: '3개마다', jejuShipping: 20000, returnExchange: '13000/26000',
      items: [{ productCode: 'Iso_900_1800_40_1',   prevPrice: 15800, prevShipping: 10000 }] },
    { categoryId: 'hk_isopink', productId: '8131395351',  baseShipping: 12000, shippingBasis: '3개마다', jejuShipping: 30000, returnExchange: '17000/34000',
      items: [{ productCode: 'Iso_900_1800_50_1',   prevPrice: 17300, prevShipping: 10400 }] },
    { categoryId: 'hk_isopink', productId: '8324347562',  baseShipping: 10500, shippingBasis: '2개마다', jejuShipping: 20000, returnExchange: '14000/28000',
      items: [{ productCode: 'Iso_900_1800_70_1',   prevPrice: 29000, prevShipping: 13000 }] },
    { categoryId: 'hk_isopink', productId: '8324352040',  baseShipping: 16000, shippingBasis: '2개마다', jejuShipping: 20000, returnExchange: '22000/44000',
      items: [{ productCode: 'Iso_900_1800_100_1',  prevPrice: 35500, prevShipping: 17000 }] },
    { categoryId: 'hk_isopink', productId: '10181453964', baseShipping: 5500, shippingBasis: '5개마다', jejuShipping: 20000, returnExchange: '8000/16000',
      items: [{ productCode: 'IsoA_900_1800_10_1',  prevPrice: 8500,  prevShipping: 10400 }] },
    { categoryId: 'hk_isopink', productId: '10181564057', baseShipping: 8000, shippingBasis: '5개마다', jejuShipping: 20000, returnExchange: '11000/22000',
      items: [{ productCode: 'IsoA_900_1800_20_1',  prevPrice: 14250, prevShipping: 11700 }] },
    { categoryId: 'hk_isopink', productId: '10181571912', baseShipping: 9500, shippingBasis: '4개마다', jejuShipping: 20000, returnExchange: '13000/26000',
      items: [{ productCode: 'IsoA_900_1800_30_1',  prevPrice: 20200, prevShipping: 11700 }] },
    { categoryId: 'hk_isopink', productId: '10181582241', baseShipping: 9500, shippingBasis: '3개마다', jejuShipping: 20000, returnExchange: '13000/26000',
      items: [{ productCode: 'IsoA_900_1800_40_1',  prevPrice: 23750, prevShipping: 10000 }] },
    { categoryId: 'hk_isopink', productId: '10181586522', baseShipping: 12000, shippingBasis: '3개마다', jejuShipping: 30000, returnExchange: '17000/34000',
      items: [{ productCode: 'IsoA_900_1800_50_1',  prevPrice: 31300, prevShipping: 10400 }] },
    // 600 계열 고티: 상품 하나에 옵션 2개(600x430, 600x860) — 기준가는 첫 옵션(600x430)
    { categoryId: 'hk_isopink', productId: '10185646787', baseShipping: 0, shippingBasis: '-', jejuShipping: 30000, returnExchange: '20000/40000',
      items: [
        { productCode: 'Iso_600_430_250_1', prevPrice: 38000, prevShipping: 0 },
        { productCode: 'Iso_600_860_250_1', prevPrice: 65000, prevShipping: 0 },
      ] },
    { categoryId: 'hk_isopink', productId: '10185649832', baseShipping: 0, shippingBasis: '-', jejuShipping: 30000, returnExchange: '20000/40000',
      items: [
        { productCode: 'Iso_600_430_500_1', prevPrice: 72000,  prevShipping: 0 },
        { productCode: 'Iso_600_860_500_1', prevPrice: 126000, prevShipping: 0 },
      ] },
  ],

  // 홈페이지 채널(2026-09-21, 사용자가 준 엑셀). 상품ID는 홈페이지 상품번호(스마트스토어와 다름).
  // 재고는 전부 99,999,999(기본값)라 stock을 생략했다. prevPrice/prevShipping은 엑셀의 예전
  // 수정 전 값이 아니라 **현재 판매가·배송비에 맞춰서** 넣었다(사용자 지시 2026-09-21 — 새 채널은
  // 항상 이렇게 넣는다). 그래서 차액은 0에서 시작하고, 앞으로 단가를 고치면 그때부터 차액이
  // 쌓인다. 한국단열라이프에는 아이소핑크가 없다(사용자 확인).
  homepage: [
    // 430x430·600x900·600 계열 고티는 옵션 하나가 상품 하나
    { categoryId: 'hk_isopink', productId: '187', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_10_3',  prevPrice: 2400,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '188', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_20_3',  prevPrice: 6300,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '189', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_30_2',  prevPrice: 5600,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '235', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_40_2',  prevPrice: 7700,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '190', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_50_2',  prevPrice: 9300,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '214', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_70_1',  prevPrice: 6600,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '192', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_430_430_100_1', prevPrice: 9200,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '113', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_10_3',  prevPrice: 6800,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '260', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_20_1',  prevPrice: 4300,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '115', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_30_1',  prevPrice: 5900,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '236', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_40_1',  prevPrice: 8200,  prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '116', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_50_1',  prevPrice: 10000, prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '217', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_70_1',  prevPrice: 14600, prevShipping: 6000 }] },
    { categoryId: 'hk_isopink', productId: '117', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_900_100_1', prevPrice: 20900, prevShipping: 6000 }] },
    // 고티 250T·500T(600×430·600×860)는 한국단열·쿠팡과 같은 무료배송이다(사용자 확인 2026-10-21 — 예전에 600×900과 같이 6,000원/5개마다로 잘못 들어가 있었다. 수정 전 배송비 6,000도 잘못 들어간 값이라 0으로).
    { categoryId: 'hk_isopink', productId: '216', baseShipping: 0, shippingBasis: '-', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_430_250_1', prevPrice: 40000, prevShipping: 0 }] },
    { categoryId: 'hk_isopink', productId: '215', baseShipping: 0, shippingBasis: '-', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_860_250_1', prevPrice: 70000, prevShipping: 0 }] },
    { categoryId: 'hk_isopink', productId: '228', baseShipping: 0, shippingBasis: '-', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_430_500_1', prevPrice: 75000, prevShipping: 0 }] },
    { categoryId: 'hk_isopink', productId: '229', baseShipping: 0, shippingBasis: '-', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [{ productCode: 'Iso_600_860_500_1', prevPrice: 135000, prevShipping: 0 }] },
    // 접착식 600x900: 상품 하나(184)에 옵션 5개 — 기준가는 첫 옵션(10T 3장 12,600)
    { categoryId: 'hk_isopink', productId: '184', baseShipping: 6000, shippingBasis: '5개마다', jejuShipping: 10000, returnExchange: '8000/16000',
      items: [
        { productCode: 'IsoA_600_900_10_3', prevPrice: 12600, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_20_1', prevPrice: 7100,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_30_1', prevPrice: 9200,  prevShipping: 6000 },
        { productCode: 'IsoA_600_900_40_1', prevPrice: 11700, prevShipping: 6000 },
        { productCode: 'IsoA_600_900_50_1', prevPrice: 14500, prevShipping: 6000 },
      ] },
    // 900x1800 묶음(일반+접착식) 상품 239에 옵션 12개 — 기준가는 첫 옵션(20T 5장 55,000).
    // IIso_ 코드는 실제 등록된 오타를 그대로 둔 것(2단계 codeOverride와 같다).
    { categoryId: 'hk_isopink', productId: '239', baseShipping: 0, shippingBasis: '-', jejuShipping: 20000, returnExchange: '20000/40000',
      items: [
        { productCode: 'Iso_900_1800_20_5',    prevPrice: 55000,  prevShipping: 0 },
        { productCode: 'Iso_900_1800_10_10',   prevPrice: 55000,  prevShipping: 0 },
        { productCode: 'Iso_900_1800_30_3',    prevPrice: 49500,  prevShipping: 0 },
        { productCode: 'Iso_900_1800_40_2',    prevPrice: 42000,  prevShipping: 0 },
        { productCode: 'Iso_900_1800_50_2',    prevPrice: 53500,  prevShipping: 0 },
        { productCode: 'IIso_900_1800_70_1',   prevPrice: 37000,  prevShipping: 0 },
        { productCode: 'IIso_900_1800_100_1',  prevPrice: 49000,  prevShipping: 0 },
        { productCode: 'IsoA_900_1800_10_10',  prevPrice: 104000, prevShipping: 0 },
        { productCode: 'IsoA_900_1800_20_5',   prevPrice: 89000,  prevShipping: 0 },
        { productCode: 'IsoA_900_1800_30_3',   prevPrice: 77500,  prevShipping: 0 },
        { productCode: 'IsoA_900_1800_40_2',   prevPrice: 64500,  prevShipping: 0 },
        { productCode: 'IsoA_900_1800_50_2',   prevPrice: 80500,  prevShipping: 0 },
      ] },
    // 900x1800 고티 묶음 상품 242에 옵션 4개 — 기준가는 첫 옵션(70T 3장 102,000)
    { categoryId: 'hk_isopink', productId: '242', baseShipping: 0, shippingBasis: '-', jejuShipping: 20000, returnExchange: '20000/40000',
      items: [
        { productCode: 'Iso_900_1800_70_3',   prevPrice: 102000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_100_3',  prevPrice: 143000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_250_1',  prevPrice: 183000, prevShipping: 0 },
        { productCode: 'Iso_900_1800_500_1',  prevPrice: 368000, prevShipping: 0 },
      ] },
  ],
};

/* ESM 채널(2026-09-21, 사용자가 준 표 — 원본 표에는 "EMS"로 적혀 있음). 옵션 하나가 상품 하나이고
   행마다 마스터상품번호·상품번호가 따로 있다. productId=상품번호, masterId=마스터상품번호.
   ESM 판매가는 HK_CHANNEL_CONFIG.esm 규칙((한국단열 판매가+배송비)×1.08을 100원 올림)으로 계산하므로
   여기에는 값이 아니라 식별자와 "수정 전 판매가"만 둔다 — 수정 전 판매가는 새 채널 규칙대로 현재
   판매가에 맞췄고, 엑셀의 "판매가" 열과도 같다. 행: [그룹명, 마스터상품번호, 상품번호, 상품코드, 수정 전 판매가] */
const HK_ESM_ROWS = [
  ['아이소 430x430 / 600x900', '1410007860', '2000609425', 'Iso_430_430_10_3',   9100],
  ['아이소 430x430 / 600x900', '1479728994', '824834566',  'Iso_600_900_10_3',   13900],
  ['아이소 430x430 / 600x900', '6603546620', '4872491873', 'Iso_600_900_10_10', 37500],
  ['아이소 430x430 / 600x900', '1410003376', '2000601679', 'Iso_430_430_20_3',   13300],
  ['아이소 430x430 / 600x900', '1410001856', '2000599257', 'Iso_600_900_20_1',   11200],
  ['아이소 430x430 / 600x900', '6603548983', '4872492706', 'Iso_600_900_20_5', 29700],
  ['아이소 430x430 / 600x900', '1409988101', '4584539277', 'Iso_430_430_30_2',   12600],
  ['아이소 430x430 / 600x900', '1409399287', '1999789822', 'Iso_600_900_30_1',   12900],
  ['아이소 430x430 / 600x900', '6603550686', '4872493126', 'Iso_600_900_30_3', 25600],
  ['아이소 430x430 / 600x900', '1409396498', '4584540437', 'Iso_430_430_40_2',   14800],
  ['아이소 430x430 / 600x900', '1409386506', '1999768739', 'Iso_600_900_40_1',   15400],
  ['아이소 430x430 / 600x900', '6603552662', '4872493955', 'Iso_600_900_40_2', 24200],
  ['아이소 430x430 / 600x900', '1497356401', '4584541458', 'Iso_430_430_50_2',   16600],
  ['아이소 430x430 / 600x900', '1409303659', '4584536315', 'Iso_600_900_50_1',   17300],
  ['아이소 430x430 / 600x900', '6603551919', '4872493565', 'Iso_600_900_50_2', 28100],
  ['아이소 430x430 / 600x900', '1409286096', '4584542450', 'Iso_430_430_70_1',   13700],
  ['아이소 430x430 / 600x900', '1409282926', '1999605382', 'Iso_600_900_70_1',   22300],
  ['아이소 430x430 / 600x900', '1409271005', '1999588383', 'Iso_430_430_100_1',  16500],
  ['아이소 430x430 / 600x900', '1409125583', '1999397668', 'Iso_600_900_100_1',  29100],
  ['아이소 430x430 / 600x900', '1408580294', '4584550740', 'IsoA_600_900_10_3',  20100],
  ['아이소 430x430 / 600x900', '6603553656', '4872494384', 'IsoA_600_900_10_10', 58400],
  ['아이소 430x430 / 600x900', '1447895669', '2045905739', 'IsoA_600_900_20_1',  14200],
  ['아이소 430x430 / 600x900', '6603555198', '4872495324', 'IsoA_600_900_20_5', 44900],
  ['아이소 430x430 / 600x900', '1408577801', '1998640196', 'IsoA_600_900_30_1',  16500],
  ['아이소 430x430 / 600x900', '6603557502', '4872497038', 'IsoA_600_900_30_3', 36300],
  ['아이소 430x430 / 600x900', '1408577016', '4584551143', 'IsoA_600_900_40_1',  19200],
  ['아이소 430x430 / 600x900', '6603556507', '4872496308', 'IsoA_600_900_40_2', 31800],
  ['아이소 430x430 / 600x900', '1408428358', '4584551627', 'IsoA_600_900_50_1',  22200],
  ['아이소 430x430 / 600x900', '6603558491', '4872497713', 'IsoA_600_900_50_2', 37800],
  ['아이소 600x430 / 600x860', '1387636008', '4584562167', 'Iso_600_430_250_1',  43200],
  ['아이소 600x430 / 600x860', '1387637649', '1964461987', 'Iso_600_430_500_1',  81000],
  ['아이소 600x430 / 600x860', '1387637073', '4584561479', 'Iso_600_860_250_1',  75600],
  ['아이소 600x430 / 600x860', '1387638171', '4584562726', 'Iso_600_860_500_1',  145800],
  ['아이소 900x1800',          '1587166394', '2201390136', 'Iso_900_1800_10_10', 59400],
  ['아이소 900x1800',          '1587167122', '2201390848', 'Iso_900_1800_20_5',  59400],
  ['아이소 900x1800',          '1587168848', '2201392850', 'Iso_900_1800_30_3',  53500],
  ['아이소 900x1800',          '1587172224', '2201396340', 'Iso_900_1800_40_2',  45400],
  ['아이소 900x1800',          '1587176392', '2201400767', 'Iso_900_1800_50_2',  57800],
  ['아이소 900x1800',          '1587183911', '4584541997', 'IIso_900_1800_70_1', 40000],
  ['아이소 900x1800',          '1587185047', '4584555746', 'IIso_900_1800_100_1', 53000],
  ['아이소 900x1800',          '1587198946', '4584555135', 'Iso_900_1800_250_1', 197700],
  ['아이소 900x1800',          '1587200935', '4584555000', 'Iso_900_1800_500_1', 397500],
  ['아이소 900x1800',          '1587188671', '4584555386', 'IsoA_900_1800_10_10', 112400],
  ['아이소 900x1800',          '1587189446', '4584555264', 'IsoA_900_1800_20_5', 96200],
  ['아이소 900x1800',          '1587191837', '4584538977', 'IsoA_900_1800_30_3', 83700],
  ['아이소 900x1800',          '1587195146', '4584540052', 'IsoA_900_1800_40_2', 69700],
  ['아이소 900x1800',          '1587195873', '4584541142', 'IsoA_900_1800_50_2', 87000],
];
HK_CHANNEL_LISTINGS.esm = HK_ESM_ROWS.map(([groupName, masterId, productId, productCode, prevPrice]) => ({
  categoryId: 'hk_isopink', productId, masterId, groupName,
  items: [{ productCode, prevPrice }],
}));

/* 11번가 채널(2026-09-21, 사용자가 준 표). 상품 하나에 옵션이 여러 개이고 기준가 옵션은 첫 옵션이
   아닌 경우가 있다(baseCode) — 1534504863·1541883159는 600x900 20T(11,200), 2221701321은 접착식 20T,
   3666826849는 900x1800 30T 3장(53,500). 가격은 HK_CHANNEL_CONFIG['11st'] 규칙((한국단열 판매가+배송비)
   ×1.08 을 100원 올림)으로 계산하므로 옵션별 값은 "수정 전 판매가"(=현재 최종 판매가)만 둔다.
   1534504863과 1541883159는 옵션 구성이 똑같은 별개 상품이다(원본 표 그대로). */
const HK_11ST_OPTIONS_A = [
  ['Iso_430_430_10_3', 9100], ['Iso_600_900_10_3', 13900], ['Iso_430_430_20_3', 13300], ['Iso_600_900_20_1', 11200],
  ['Iso_430_430_30_2', 12600], ['Iso_600_900_30_1', 12900], ['Iso_430_430_40_2', 14800], ['Iso_600_900_40_1', 15400],
  ['Iso_430_430_50_2', 16600], ['Iso_600_900_50_1', 17300], ['Iso_430_430_70_1', 13700], ['Iso_600_900_70_1', 22300],
  ['Iso_430_430_100_1', 16500],
  ['IsoA_600_900_10_3', 20100], ['IsoA_600_900_20_1', 14200], ['IsoA_600_900_30_1', 16500], ['IsoA_600_900_40_1', 19200], ['IsoA_600_900_50_1', 22200],
];
/* 11번가에 올라간 옵션명(필수옵션선택) — 11번가 옵션 엑셀(js/pricing-hankook-11st-excel.js)이 그대로 쓴다. HK_11ST_OPTIONS_A와 같은 순서.
   1534504863의 이름은 사용자가 준 옵션 엑셀(2026-10-08) 그대로다. 20T·70T의 600x900만 세경 제품이다. */
const HK_11ST_NAMES_1534504863 = [
  '벽산아이소핑크 KS정품_10T-430㎜x430㎜(3장)', '벽산아이소핑크 KS정품_10T-600㎜x900㎜(3장)', '벽산아이소핑크 KS정품_20T-430㎜x430㎜(3장)', '세경아이소핑크 KS정품_20T-600㎜x900㎜(1장)',
  '벽산아이소핑크 KS정품_30T-430㎜x430㎜(2장)', '벽산아이소핑크 KS정품_30T-600㎜x900㎜(1장)', '벽산아이소핑크 KS정품_40T-430㎜x430㎜(2장)', '벽산아이소핑크 KS정품_40T-600㎜x900㎜(1장)',
  '벽산아이소핑크 KS정품_50T-430㎜x430㎜(2장)', '벽산아이소핑크 KS정품_50T-600㎜x900㎜(1장)', '벽산아이소핑크 KS정품_70T-430㎜x430㎜(1장)', '세경아이소핑크 KS정품_70T-600㎜x900㎜(1장)',
  '벽산아이소핑크 KS정품_100T-430㎜x430㎜(1장)',
  '★ 접착식 벽산아이소핑크_10T-600㎜x900㎜(3장)', '★ 접착식 벽산아이소핑크_20T-600㎜x900㎜(1장)', '★ 접착식 벽산아이소핑크_30T-600㎜x900㎜(1장)', '★ 접착식 벽산아이소핑크_40T-600㎜x900㎜(1장)', '★ 접착식 벽산아이소핑크_50T-600㎜x900㎜(1장)',
];
HK_CHANNEL_LISTINGS['11st'] = [
  { productId: '1534504863', baseCode: 'Iso_600_900_20_1',  names11st: HK_11ST_NAMES_1534504863, items: HK_11ST_OPTIONS_A },
  { productId: '1541883159', baseCode: 'Iso_600_900_20_1',  items: HK_11ST_OPTIONS_A },
  { productId: '1536001162', items: [['Iso_600_900_70_1', 22300], ['Iso_600_900_100_1', 29100]] },
  { productId: '2929100660', items: [['Iso_600_430_250_1', 43200], ['Iso_600_860_250_1', 75600], ['Iso_600_430_500_1', 81000], ['Iso_600_860_500_1', 145800]] },
  { productId: '2221701321', baseCode: 'IsoA_600_900_20_1', items: [['IsoA_600_900_10_3', 20100], ['IsoA_600_900_20_1', 14200], ['IsoA_600_900_30_1', 16500], ['IsoA_600_900_40_1', 19200], ['IsoA_600_900_50_1', 22200]] },
  { productId: '3666826849', baseCode: 'Iso_900_1800_30_3', items: [
    ['Iso_900_1800_10_10', 59400], ['Iso_900_1800_20_5', 59400], ['Iso_900_1800_30_3', 53500], ['Iso_900_1800_40_2', 45400], ['Iso_900_1800_50_2', 57800],
    ['IIso_900_1800_70_1', 40000], ['IIso_900_1800_100_1', 53000],
    ['IsoA_900_1800_10_10', 112400], ['IsoA_900_1800_20_5', 96200], ['IsoA_900_1800_30_3', 83700], ['IsoA_900_1800_40_2', 69700], ['IsoA_900_1800_50_2', 87000],
  ] },
  { productId: '3680740710', items: [['Iso_900_1800_70_3', 110200], ['Iso_900_1800_100_3', 154500], ['Iso_900_1800_250_1', 197700], ['Iso_900_1800_500_1', 397500]] },
].map(product => ({
  categoryId: 'hk_isopink',
  ...product,
  // 옵션 객체는 상품마다 따로 만든다(같은 배열을 두 상품이 공유하면 한쪽의 판매상태 변경이 다른 쪽에 번진다)
  items: product.items.map(([productCode, prevPrice], i) => ({ productCode, prevPrice, ...(product.names11st ? { name11st: product.names11st[i] } : {}) })),
}));

/* 쿠팡 채널(2026-09-21, 사용자가 준 표). productId=Product ID, 옵션마다 옵션 ID(optionId)가 따로다.
   상품(Product ID)마다 교환/반품비가 다르고 배송비는 전부 무료, 제주배송비 8,000, 재고 99,999다.
   수정 전 판매가(prevPrice)는 새 채널 규칙대로 현재 등록 가격에 맞췄다 — 일반 상품은 쿠폰 적용 전 판매가,
   위너 상품(pricing:'winner')은 판매가(엑셀의 "판매가"·최종 판매가 열)다.
   - Product ID 5830333163은 일반 900x1800 10T·20T와 접착식 10T(표에서 떨어져 있음)를 한 상품으로 가진다.
   - 5202287414는 "쿠팡전용_" 접착식 600x900(한국단열에는 없는 코드).
   - 9474591055·8202426484·8080424483은 위너 상품(이름이 "위너_"/"위너아님_"). 위너는 쿠폰을 먹이지 않아
     쿠폰 적용 전 판매가·쿠폰 할인율 칸은 화면에서 "—"/"쿠폰 없음"으로 비운다(사용자 확인). 위너 옵션의 이름은
     코드로 만들 수 없어 직접 적는다.
   - 배송비는 5장 기준이다(사용자 확인 2026-09-21): 1~5장 6,000 / 6~10장 12,000 / 20장 24,000. 그래서 위너 10T 600x900 10장·20장은 배송 설정 값(12,000 / 24,000)을 그대로 따른다 — 엑셀에는 6,000 / 12,000으로 적혀 있었지만 엑셀이 틀린 것으로 정리했다. 그 3행의 수정 전 판매가는 엑셀 값 그대로(32,030 / 63,840 / 32,030)라 새 계산가와 차액(+6,300 / +12,600 / +6,300)이 반영 대기로 뜬다.
   행: [상품코드, 옵션 ID, 수정 전 판매가, (선택) 표시 상품명, (선택) 옵션 덮어쓰기 값 {hkdPrice, hkdShipping, couponOff, couponCap}] */
const _hkWinnerName = (spec, notWinner) => `${notWinner ? '위너아님_' : '위너_'}벽산아이소핑크 특호 ${spec}`;
// 2026-11-04 사용자 지시 — 위너 600x900의 묶음 옵션(10T 10장 · 20T 5장 · 30T 3장 · 40T 2장 · 50T 2장 · 100T 1장)은 판매중지(코드 기본 상태 seedStatus — DB를 불러와도 유지).
const _hkWinnerStop = { status: 'stopped', seedStatus: 'stopped' };
const HK_COUPANG_PRODUCTS = [
  ['6410758339', '5000', [['Iso_430_430_10_3', '91272690373', 9800], ['Iso_430_430_20_3', '91272690376', 14300], ['Iso_430_430_30_2', '91272690380', 13500], ['Iso_430_430_40_2', '91272690392', 15900],
                          ['Iso_430_430_50_2', '91272690383', 17800], ['Iso_430_430_70_1', '91272690387', 14700], ['Iso_430_430_100_1', '91272690389', 17700]]],
  // 2026-11-05 사용자 지시 — 8115891747의 옵션은 **전부 정액 25,000원 쿠폰**으로 바꾼다(10%가 아니라). 기존 1장·3장 옵션 7개도 couponFlat 25,000이라 등록가 = 참고 판매가(×1.05) + 25,000, 최종가 = 참고 판매가다.
  // 쿠팡에는 아직 반영 전이라 수정 전 판매가(앞 값)와 큰 차액(약 +25,000)이 반영 대기로 뜬다 — 쿠팡 등록가를 올리고 쿠폰을 25,000원으로 바꾼 뒤 단가표를 저장하면 정리된다.
  // 2026-12-17 사용자 지시 — 계산식 옵션 7개(10T 3장 · 20~100T 1장)는 쿠팡 반품 손해 때문에 판매가 비율 ×1.05 → ×1.18(listPercent 118, 스티로폼 174891106과 같게).
  ['8115891747', '5000', [['Iso_600_900_10_3', '91273057157', 38500, null, { couponFlat: 25000, listPercent: 118 }], ['Iso_600_900_20_1', '91273057163', 35900, null, { couponFlat: 25000, listPercent: 118 }], ['Iso_600_900_30_1', '91273057151', 37500, null, { couponFlat: 25000, listPercent: 118 }], ['Iso_600_900_40_1', '91273057134', 40000, null, { couponFlat: 25000, listPercent: 118 }],
                          ['Iso_600_900_50_1', '91273057139', 41800, null, { couponFlat: 25000, listPercent: 118 }], ['Iso_600_900_70_1', '91273057129', 46700, null, { couponFlat: 25000, listPercent: 118 }], ['Iso_600_900_100_1', '91273057143', 53300, null, { couponFlat: 25000, listPercent: 118 }],
                          // 2026-11-04 사용자 지시 — 위너 600x900 묶음 옵션(10-10·20-5·30-3·40-2·50-2)을 중지하고 이 상품에 새 옵션으로 넣는다(100T 1장은 이미 있음).
                          // 2026-11-05 쿠팡에 등록되어 옵션 ID를 모두 채웠다(price_inventory_261105 기준). 일부 옵션은 쿠팡 노출상품ID가 8115891747이 아니라 9806360494·9806362446(10T×10은 8202426484)로 나온다.
                          // 가격은 계산식이 아니라 **고정 등록가(fixedRegistered, 쿠폰 적용 전)**다(사용자 지시 — 한국단열·아이소핑크 단가·배송비가 바뀌어도 안 따라간다). 수동 가격이라 바꾸려면 여기 값을 직접 고친다.
                          // 쿠폰은 10%가 아니라 **정액 25,000원**(couponFlat) — 스티로폼 174891106처럼(사용자 결정, 판매량이 많이 늘어서). 최종가 = 등록가 − 25,000.
                          // 최종가는 이 옵션들이 위너(8202426484·9474591055)로 팔던 가격(32,030·31,080·28,250·25,940·28,670)을 100원 올림한 값(32,100·31,100·28,300·26,000·28,700)이고, 등록가 = 최종가 + 25,000.
                          // 수정 전 판매가도 같은 값(반영 대기 안 뜸). 10T 10장은 배송비를 1번만 받는 구성이다(사용자 결정).
                          // 2026-12-17 사용자 지시 — 아래 5개 고정 등록가도 최종가를 ×1.18/1.05(+12.4%) 올려 100원 올림한 값으로 바꿨다(앞 값 = 올리기 전 등록가).
                          ['Iso_600_900_10_10', '96279108226', 57100, null, { fixedRegistered: 61100, couponFlat: 25000 }], ['Iso_600_900_20_5', '96279108227', 56100, null, { fixedRegistered: 60000, couponFlat: 25000 }],
                          ['Iso_600_900_30_3', '96279102919', 53300, null, { fixedRegistered: 56900, couponFlat: 25000 }], ['Iso_600_900_40_2', '96279102928', 51000, null, { fixedRegistered: 54300, couponFlat: 25000 }],
                          ['Iso_600_900_50_2', '96279102923', 53700, null, { fixedRegistered: 57300, couponFlat: 25000 }],
                          // 2026-11-05 가상 옵션 17개(판매중지 예정) — 쿠팡에서 수량에 2개·5개·10개를 추가하면 두께(10·20·30·40·50·70·100T) 7종과 곱해 21개 조합이 자동으로 생기고, 그중 위 실제 옵션 4개(10T×10·20T×5·40T×2·50T×2)를 뺀 나머지다.
                          // 쿠팡 옵션은 삭제가 안 되어 판매중지로 막아야 하므로, 만들어지는 대로 판매중지로 두려고 미리 단가표에 넣었다. 옵션 ID는 쿠팡에 만들어지면 채운다.
                          // 가격은 대충 맞춘 값이다 — 기존 최종가(1장·묶음)에서 두께별 "장당 증가분×수량 + 배송 등 고정분"으로 추정해 최종가를 만들고(100원 반올림), 등록가 = 최종가 + 25,000(정액 쿠폰 25,000원 기준 — 2026-11-05 사용자 지시, 이 상품은 전부 정액 쿠폰). 쿠팡에 만들 때 값 입력용이라 정확할 필요는 없다.
                          // 30T×3은 수량 3개가 이미 있는 값이라 자동 생성 조합이 아니고 위 실제 옵션에서 직접 추가한다.
                          ['Iso_600_900_10_2', '96279102924', 50000, '(가상·판매중지예정) 아이소핑크 600x900 10T 2장', { fixedRegistered: 37400, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_20_2', '96279102922', 50000, '(가상·판매중지예정) 아이소핑크 600x900 20T 2장', { fixedRegistered: 41800, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_30_2', '96279102937', 50000, '(가상·판매중지예정) 아이소핑크 600x900 30T 2장', { fixedRegistered: 46100, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_70_2', '96279102925', 62300, '(가상·판매중지예정) 아이소핑크 600x900 70T 2장', { fixedRegistered: 62300, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_100_2', '96279102918', 75900, '(가상·판매중지예정) 아이소핑크 600x900 100T 2장', { fixedRegistered: 75900, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_10_5', '96279108222', 50000, '(가상·판매중지예정) 아이소핑크 600x900 10T 5장', { fixedRegistered: 44800, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_30_5', '96279108231', 67700, '(가상·판매중지예정) 아이소핑크 600x900 30T 5장', { fixedRegistered: 67700, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_40_5', '96279108230', 79500, '(가상·판매중지예정) 아이소핑크 600x900 40T 5장', { fixedRegistered: 79500, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_50_5', '96279108220', 84000, '(가상·판매중지예정) 아이소핑크 600x900 50T 5장', { fixedRegistered: 84000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_70_5', '96279108224', 107000, '(가상·판매중지예정) 아이소핑크 600x900 70T 5장', { fixedRegistered: 107000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_100_5', '96279108229', 141000, '(가상·판매중지예정) 아이소핑크 600x900 100T 5장', { fixedRegistered: 141000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_20_10', '96279108223', 80000, '(가상·판매중지예정) 아이소핑크 600x900 20T 10장', { fixedRegistered: 80000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_30_10', '96279108225', 103700, '(가상·판매중지예정) 아이소핑크 600x900 30T 10장', { fixedRegistered: 103700, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_40_10', '96279108218', 127000, '(가상·판매중지예정) 아이소핑크 600x900 40T 10장', { fixedRegistered: 127000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_50_10', '96279108228', 134500, '(가상·판매중지예정) 아이소핑크 600x900 50T 10장', { fixedRegistered: 134500, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_70_10', '96279108232', 181500, '(가상·판매중지예정) 아이소핑크 600x900 70T 10장', { fixedRegistered: 181500, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_100_10', '96279108233', 200000, '(가상·판매중지예정) 아이소핑크 600x900 100T 10장', { fixedRegistered: 249500, couponFlat: 25000, ..._hkWinnerStop }],
                          // 2026-11-05 쿠팡이 만든 나머지 가상 옵션 6개 — 수량 1·3개와 두께의 빈 조합(10T×1·20T×3·40T×3·50T×3·70T×3·100T×3). 30T×3은 실제 옵션이라 위에 이미 있다.
                          ['Iso_600_900_10_1', '96279102926', 50000, '(가상·판매중지예정) 아이소핑크 600x900 10T 1장', { fixedRegistered: 35000, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_100_3', '96279102930', 97600, '(가상·판매중지예정) 아이소핑크 600x900 100T 3장', { fixedRegistered: 97600, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_20_3', '96279102929', 50000, '(가상·판매중지예정) 아이소핑크 600x900 20T 3장', { fixedRegistered: 46600, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_40_3', '96279102920', 60500, '(가상·판매중지예정) 아이소핑크 600x900 40T 3장', { fixedRegistered: 60500, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_50_3', '96279102927', 63800, '(가상·판매중지예정) 아이소핑크 600x900 50T 3장', { fixedRegistered: 63800, couponFlat: 25000, ..._hkWinnerStop }],
                          ['Iso_600_900_70_3', '96279102921', 77200, '(가상·판매중지예정) 아이소핑크 600x900 70T 3장', { fixedRegistered: 77200, couponFlat: 25000, ..._hkWinnerStop }]]],
  // 10T 10장 묶음은 엑셀 메모 기준 네이버 장당 4,200원×10장=42,000원이고,
  // 5장당 배송비를 두 번 부과해 배송비가 2박스분이다(6,000원 × 2 = 12,000원 → 2026-10-21 배송비 5,500원으로 11,000원). 1단계 공용 묶음 행의 48,000원과
  // 뜻이 다르므로 이 쿠팡 옵션만 한국단열 판매가·배송비를 함께 명시한다.
  ['5202287414', '5000', [['IsoA_600_900_10_10', '94167230936', 62700, null, { hkdPrice: 42000, hkdShipping: 11000 }], ['IsoA_600_900_20_5', '94167383082', 48200], ['IsoA_600_900_30_3', '91272792504', 39000],
                          ['IsoA_600_900_40_2', '91272792494', 34200], ['IsoA_600_900_50_2', '91272792491', 40600]], { namePrefix: '쿠팡전용_' }],
  ['4868769393', '10000', [['Iso_600_860_250_1', '91273210993', 81200], ['Iso_600_860_500_1', '91273210984', 156600], ['Iso_600_430_250_1', '91273234966', 46400], ['Iso_600_430_500_1', '91273234957', 87000]]],
  ['5830333163', '20000', [['Iso_900_1800_10_10', '91463660435', 63800], ['Iso_900_1800_20_5', '91463708028', 63800], ['IsoA_900_1800_10_10', '91463921374', 120700]]],
  ['8450863543', '20000', [['Iso_900_1800_30_3', '91463719200', 57500]]],
  ['8698533041', '20000', [['Iso_900_1800_40_2', '91463733992', 48800]]],
  ['8817063904', '20000', [['Iso_900_1800_50_2', '91463792954', 62100]]],
  ['8450892441', '20000', [['IIso_900_1800_70_1', '91463808392', 43000]]],
  ['8456728137', '20000', [['IIso_900_1800_100_1', '91463869289', 56900]]],
  ['8698561781', '20000', [['IsoA_900_1800_20_5', '91463936177', 103300]]],
  ['8698533025', '20000', [['IsoA_900_1800_30_3', '91463978903', 89900]]],
  ['8698420299', '20000', [['IsoA_900_1800_40_2', '91463993265', 74900]]],
  ['8817063902', '20000', [['IsoA_900_1800_50_2', '91464002011', 93400]]],
  ['8194369597', '40000', [['Iso_900_1800_70_3', '91273033944', 118400], ['Iso_900_1800_100_3', '91273033938', 165900], ['Iso_900_1800_250_1', '91273033924', 212300], ['Iso_900_1800_500_1', '91273033932', 426900, null, { couponCap: 30000 }]]],
  // 위너 상품
  ['9474591055', '20000', [
    ['IsoC_600_900_10_10',  '93925000104', 32030,  _hkWinnerName('10T 600x900 10장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_10_20',  '94008697002', 63840,  _hkWinnerName('10T 600x900 20장')],
    ['IsoC_600_900_20_5',   '93925000102', 31080,  _hkWinnerName('20T 600x900 5장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_20_10',  '94008697001', 62060,  _hkWinnerName('20T 600x900 10장')],
    ['IsoC_600_900_30_1',   '91503440235', 14070,  _hkWinnerName('30T 600x900 1장')],
    ['IsoC_600_900_30_3',   '93925000106', 28250,  _hkWinnerName('30T 600x900 3장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_30_5',   '94008697003', 42630,  _hkWinnerName('30T 600x900 5장')],
    ['IsoC_600_900_30_10',  '94008697000', 85260,  _hkWinnerName('30T 600x900 10장', true)],
    ['IsoC_600_900_40_2',   '93925000103', 25940,  _hkWinnerName('40T 600x900 2장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_40_5',   '94008696999', 55130,  _hkWinnerName('40T 600x900 5장')],
    ['IsoC_600_900_50_1',   '91503440231', 18800,  _hkWinnerName('50T 600x900 1장', true)],
    ['IsoC_600_900_70_1',   '93875453759', 23940,  _hkWinnerName('70T 600x900 1장')],
    ['IsoC_600_900_100_1',  '93875453758', 31080,  _hkWinnerName('100T 600x900 1장'), { ..._hkWinnerStop }],
    ['IsoC_600_860_100_1',  '93925381543', 38330,  _hkWinnerName('100T 600x860 1장')],
    ['IsoC_600_860_250_1',  '93925381545', 83270,  _hkWinnerName('250T 600x860 1장')],
    ['IsoC_600_430_250_1',  '93925381546', 47780,  _hkWinnerName('250T 600x430 1장')],
    ['IsoC_600_860_500_1',  '93925381544', 159600, _hkWinnerName('500T 600x860 1장')],
    ['IsoC_600_430_500_1',  '93925381550', 88520,  _hkWinnerName('500T 600x430 1장')],
    ['Iso_900_1800_10_10',  '94175599348', 57750,  _hkWinnerName('10T 900x1800 10장')],
    ['Iso_900_1800_20_5',   '94175599349', 57750,  _hkWinnerName('20T 900x1800 5장')],
    ['Iso_900_1800_30_3',   '94175599347', 51980,  _hkWinnerName('30T 900x1800 3장')],
    ['Iso_900_1800_40_2',   '94175599344', 44100,  _hkWinnerName('40T 900x1800 2장')],
    ['Iso_900_1800_50_2',   '94175599345', 56180,  _hkWinnerName('50T 900x1800 2장')],
    ['IIso_900_1800_70_1',  '94175599350', 38850,  _hkWinnerName('70T 900x1800 1장')],
    ['IIso_900_1800_100_1', '94175599346', 51450,  _hkWinnerName('100T 900x1800 1장')],
  ], { pricing: 'winner' }],
  ['8202426484', '20000', [
    ['IsoC_600_900_10_10', '94009132140', 32030, _hkWinnerName('10T 600x900 10장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_20_5',  '94009132139', 31080, _hkWinnerName('20T 600x900 5장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_30_3',  '94009132141', 28250, _hkWinnerName('30T 600x900 3장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_40_2',  '94009132138', 25940, _hkWinnerName('40T 600x900 2장'), { ..._hkWinnerStop }],
    ['IsoC_600_900_50_2',  '94008868288', 28670, _hkWinnerName('50T 600x900 2장', true), { ..._hkWinnerStop }],
    ['IsoC_600_900_100_1', '94008868289', 31080, _hkWinnerName('100T 600x900 1장', true), { ..._hkWinnerStop }],
  ], { pricing: 'winner' }],
  ['8080424483', '20000', [
    ['IsoC_900_1800_10_10',  '94131179325', 56390, _hkWinnerName('10T 900x1800 10장')],
    ['IsoC_900_1800_20_5',   '94131179326', 55860, _hkWinnerName('20T 900x1800 5장')],
    ['IsoC_900_1800_30_3',   '94131179323', 54080, _hkWinnerName('30T 900x1800 3장')],
    ['IsoC_900_1800_50_2',   '94131179324', 54810, _hkWinnerName('50T 900x1800 2장')],
    ['IsoC_900_1800_70_1',   '94131179321', 44420, _hkWinnerName('70T 900x1800 1장')],
    ['IsoC_900_1800_100_1',  '94131179322', 53760, _hkWinnerName('100T 900x1800 1장')],
  ], { pricing: 'winner' }],
];
HK_CHANNEL_LISTINGS.coupang = HK_COUPANG_PRODUCTS.map(([productId, returnExchange, options, extra]) => ({
  categoryId: 'hk_isopink',
  productId,
  baseShipping: 0, shippingBasis: '무료', jejuShipping: 8000, returnExchange,
  ...(extra || {}),
  items: options.map(([productCode, optionId, prevPrice, productName, override]) => {
    const item = { productCode, optionId, prevPrice, stock: 99999, ...(override || {}) };
    const name = productName || (extra && extra.namePrefix ? extra.namePrefix + _hkIsoProductNameFromCode(productCode) : '');
    if (name) item.productName = name;
    return item;
  }),
}));

/* 코드에 미리 적어둔 기준가 옵션(baseCode)은 "기본값"이다 — DB에서 불러오거나 이력을 복원할 때
   이 기본값으로 되돌린 뒤 저장된 지정을 얹는다(js/pricing-hankook-db.js). */
Object.values(HK_CHANNEL_LISTINGS).forEach(list => list.forEach(product => {
  if (product.baseCode) product.seedBaseCode = product.baseCode;
}));

/* ═══════════════════════════════════════
   아이소핑크 900x1800 일반 단품 — 배송 기준·배송비 재조정 (2026-12-21, 사용자 결정 B안)
   · 배송 기준을 박스 두께에 맞춰 10T 5 · 20T 5 · 30T 4 · 40T 3 · 50T 3 · 70T 2 · 100T 2개마다로.
   · 대신택배 부피(가로×세로×높이 cm) 운임표로 박스 하나 실제 택배비를 냈다: 7,000 · 10,000 · 12,000 · 12,000 · 15,000 · 13,000 · 20,000.
   · 박스 가득 금액이 실제 택배비 ×1.1이 되게 하되, 배송비는 약 80%만 보이게(5,500 · 8,000 · 9,500 · 9,500 · 12,000 · 10,500 · 16,000)
     하고 나머지를 장당 판매가에 나눠 얹었다: 5,500 · 9,600 · 14,600 · 19,300 · 24,500 · 35,900 · 46,000.
   · 10/21 정리(나라단열 가격, 12,000원 통일)를 불러올 때 자동으로 덮어쓰던 일반 단품 마이그레이션은 이번 값을 되돌리지 않게 뺐다. 반품·교환비(편도/왕복)도 박스 실제 택배비 +1,000~2,000원으로 맞췄다: 8,000 · 11,000 · 13,000 · 13,000 · 17,000 · 14,000 · 22,000(왕복은 두 배).
   · 접착식 단품(10~50T)도 같은 기준·배송비로 바꾸고(사용자 지시) 판매가를 같은 몫만큼 올렸다: 9,500 · 17,100 · 21,500 · 26,800 · 34,000(스토어 판매가는 +500 쿠폰분 그대로 — pricing-hankook-store-price.js).
═══════════════════════════════════════ */
/* ═══════════════════════════════════════
   아이소핑크 900x1800 단품 — 판매가 나라단열과 같게 + 배송비·조건 정리 (2026-10-21, 사용자 결정)
   · 일반 단품 7개 판매가를 나라단열 1장 가격과 같게 올린다: 10T 5,000 · 20T 9,000 · 30T 13,600 · 40T 18,000 · 50T 23,000 · 70T 34,000 · 100T 43,000.
   · 일반·접착식 단품 12개의 배송비·조건을 나라단열 조건(N개마다)에 맞추고 배송비만 낮게: 전부 12,000원(2026-10-21 최종 — 처음엔 20T·30T 8,500원이었다가 통일)
     (우리 박스 기준 10T 10개마다 · 20T 5 · 30T 4 · 40T 4 · 50T 4 · 70T 4 · 100T 2개마다). 접착식 단품 판매가는 그대로.
   DB에 저장된 값이 있으면 코드 기본값을 덮어쓰므로, **저장값이 예전 기본값 그대로일 때만** 새 값으로 바꾼다(그 뒤 사용자가 고친 값은 건드리지 않는다).
   단가표를 불러올 때 한 번 적용되고(이력 복원에는 안 씀), [저장]하면 새 값이 DB에 남아 더는 바뀌지 않는다. */
const HK_ISO_SINGLE_PRICE_MIGRATION = [ // 2026-12-21 일반 단품 판매가·배송을 다시 정해서(위 메모) 비웠다 — 예전 값을 새 값으로 바꾸는 일이 더는 없다.
];
const HK_ISO_SINGLE_SHIPPING_MIGRATION = [ // [상품ID, 새 배송비, 새 조건, 바꿀 수 있는 예전 값들 [[배송비, 조건], …]] — 예전 기본값이거나 중간(2026-10-21 1차) 값이면 새 값으로
];
const HK_ISO_SINGLE_BLOCK_MIGRATION = { // 배송 블록 행의 청구 규칙 글자와 배송비 플러스 금액(두께 순서) — 블록 id: { text: [새 목록, [예전 목록들]], plus: [새 목록, [예전 목록들]] }
};
window.hkApplyOneTimeMigrations = function() {
  const index = typeof _hkDbProductIndex === 'function' ? _hkDbProductIndex() : [];
  HK_ISO_SINGLE_PRICE_MIGRATION.forEach(([code, from, to]) => {
    const entry = index.find(item => item.code === code);
    if (!entry || Number(entry.row.price) !== from) return;
    const row = entry.row;
    row.price = to; row.sheetPrice = to;
    row.margin = to - row.saleCost; row.fee = Math.round(to * 0.06); row.vat = Math.round(to * 0.1);
    row.netMargin = row.margin - row.fee - row.vat; row.rate = Math.round(row.netMargin / to * 100);
  });
  HK_ISO_SINGLE_SHIPPING_MIGRATION.forEach(([productId, newFee, newBasis, olds]) => {
    const product = (HK_CHANNEL_LISTINGS.hkd || []).find(item => String(item.productId) === productId);
    if (product && olds.some(([fee, basis]) => product.baseShipping === fee && product.shippingBasis === basis)) { product.baseShipping = newFee; product.shippingBasis = newBasis; }
  });
  Object.entries(HK_ISO_SINGLE_BLOCK_MIGRATION).forEach(([blockId, change]) => {
    const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.id === blockId);
    if (!block) return;
    block.rows.forEach((row, i) => {
      if (change.text[1].some(list => row.actualShippingText === list[i])) row.actualShippingText = change.text[0][i];
      if (change.plus[1].some(list => Number(row.plusAmount) === list[i])) row.plusAmount = change.plus[0][i];
    });
  });
  // 스티로폼 600x900 5장당 배송비: DB에 저장된 예전 값(6,000)이면 5,500으로(2026-10-22) — 저장값이 코드 기본값을 덮어써서. 상품 배송비·홈페이지도 다시 맞춘다.
  ['bead1_600x900_1', 'bead1_600x900_bundle_1', 'beadA_600x900_1'].forEach(id => {
    const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.id === id);
    if (block && Number(block.baseShipping5) === 6000) block.baseShipping5 = 5500;
  });
  if (typeof window._hkIsoSyncSharedShippingToListings === 'function') window._hkIsoSyncSharedShippingToListings();
  // 스티로폼 메인 437331834 반품·교환배송비: 저장된 예전 값(10,500/25,000)이면 8,500/17,000으로(2026-10-22 사용자가 스토어에서 먼저 바꿈)
  const beadMain = (HK_CHANNEL_LISTINGS.hkd || []).find(item => String(item.productId) === '437331834');
  if (beadMain && String(beadMain.returnExchange) === '10500/25000') beadMain.returnExchange = '8500/17000';
  if (typeof window.hkReflectiveApplyRollMigration === 'function') window.hkReflectiveApplyRollMigration(); // 열반사 롤 판매가·배송비(2026-10-21)
  if (typeof window.hkWallpaperApplyPriceMigration === 'function') window.hkWallpaperApplyPriceMigration(); // 단열벽지 2.3M·10M·20M 판매가(2026-10-22)
};

/* "Iso_430_430_10_3" → "아이소핑크 430x430 10T_3장" — 상품코드 자체가
   품목·규격·두께·수량을 다 담고 있어서 상품명을 따로 안 적어도 만들어낼 수 있다. */
function _hkIsoProductNameFromCode(code) {
  const isAdhesive = code.startsWith('IsoA_');
  // 실제 등록 코드에 "IIso_"(I 두 번) 오타가 있어서 앞의 I 반복을 허용한다.
  const body = code.replace(/^I+soA?_/, '');
  const [w, h, thickness, qty] = body.split('_');
  const prefix = isAdhesive ? '접착식_아이소핑크' : '아이소핑크';
  return `${prefix} ${w}x${h} ${thickness}T_${qty}장`;
}

