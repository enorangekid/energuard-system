// 2026-12-22 파일을 나눔(로드 순서 유지): pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
//   pricing-hankook.js — 설정·아이소핑크 기준 데이터, 탭, 아이소핑크 표 공통 계산
//   pricing-hankook-iso-shipping.js — 2단계 상품번호별 배송비·실판매가 블록
//   pricing-hankook-channel-data.js — 몰별 등록 상품 데이터(HK_CHANNEL_LISTINGS)와 1회성 값 이전
//   pricing-hankook-channel.js — 판매가 조회·채널 가격 규칙·상품 구분·기본 몰별 표
//   pricing-hankook-channel-markets.js — 쿠팡·11번가형·ESM 표, 판매상태, 몰별 화면 그리기
//   pricing-hankook-iso-edit.js — 아이소핑크 탭 입력 처리(원가·마진·접착 가공비)
/* ═══════════════════════════════════════
   한국단열 단가표 — 전용 파일 (2026-09-04 신설)

   에너가드컴퍼니 단가표(js/pricing.js)와 완전히 분리된 별도 엔진이다.
   합치지 않고 파일을 나눈 이유: pricing.js가 이미 3,000줄이 넘고,
   한국단열 원본 자료(한국단열단가표.xlsx)가 에너가드보다 카테고리도
   많고(아이소핑크/스티로폼/열반사단열재/단열벽지/창문형단열재/기타단열재/부자재)
   카테고리마다 단위·계산방식이 서로 달라서(장당·두께별 / m당·롤당 / 개당 등)
   pricing.js의 기존 엔진(_gradesOf/_getCostId/calcSheetRow 등)에 억지로
   끼워맞추면 관리가 더 어려워진다.

   tabId는 전부 hk_ 접두어를 붙여 에너가드 tabId(isopink/bead/pu/pf/fr)와
   절대 겹치지 않게 한다.

   아이소핑크는 새 사이즈별 단가표와 공통 원가·마진 계산 구조를 사용한다.
   나머지 카테고리는 자료를 받는 순서대로 renderHkCategoryPane()에 추가한다.
═══════════════════════════════════════ */

const HK_CATEGORIES = [
  { id: 'hk_isopink',    label: '아이소핑크' },
  { id: 'hk_bead',       label: '스티로폼' },
  { id: 'hk_reflective', label: '열반사단열재' },
  { id: 'hk_wallpaper',  label: '단열벽지' },
  { id: 'hk_window',     label: '창문형단열재' },
  { id: 'hk_etc',        label: '기타단열재' },
  { id: 'hk_sub',        label: '부자재' },
  { id: 'hk_supp',       label: '추가상품' },
  { id: 'hk_coupon',     label: '쿠폰' },   // 네이버 쿠폰 목록(읽기 전용 기록, js/pricing-hankook-coupon.js)
];

// 판매 채널 — 특정 카테고리에 속하지 않는 전사 상품 보기다. 한 채널 안에
// 아이소핑크·스티로폼·PF보드 등 그 몰에서 판매하는 모든 제품을 모으고,
// categoryId로 필터링한다(2026-09-21).
const HK_CHANNELS = [
  { id: 'hkd',         label: '한국단열' },
  { id: 'hkd_life',    label: '한국단열라이프' },
  { id: 'homepage',    label: '홈페이지' },
  { id: 'coupang',     label: '쿠팡' },
  { id: 'coupang_sub', label: '쿠팡_부자재' },
  { id: 'esm',         label: 'ESM' },
  { id: '11st',        label: '11번가' },
];
let _activeHkChannel = HK_CHANNELS[0].id;
window._activeHkChannel = _activeHkChannel;
let _activeHkChannelCategory = 'all';

// 한국단열 아이소핑크 — 상위 탭(일반/접착식/쿠팡 위너) 안에 사이즈·판매방식별
// 아코디언을 두는 구조(2026-09-16). 아코디언은 각각 독립적으로 열고 닫으며,
// 상위 탭을 바꿔도 그 탭에서 열어둔 상태를 유지한다.
// accordions[].id는 HK_ISO_CONNECTED_DRAFTS의 키와 그대로 맞물린다 — 이후
// 실제 상품 매핑의 기준키로 쓸 값이라 바꾸지 않는다.
const HK_ISO_SUPER_TABS = [
  {
    id: 'general',
    label: '일반 아이소핑크',
    sub: '600x900 · 900x1800 · 고티',
    accordions: [
      { id: 'iso_600x900',         label: '600x900 일반' },
      { id: 'iso_600x900_high_t',  label: '600 계열 고티', sub: '600×860 · 600×430' },
      { id: 'iso_900x1800_single', label: '900x1800 단품' },
      { id: 'iso_900x1800_bundle', label: '900x1800 묶음' },
      { id: 'iso_900x1800_high_t', label: '900x1800 고티' },
    ],
  },
  {
    id: 'adhesive',
    label: '접착식 아이소핑크',
    sub: '600x900 · 900x1800',
    accordions: [
      { id: 'adhesive_600x900_a',       label: '600x900' },
      { id: 'adhesive_900x1800_single', label: '900x1800 단품' },
      { id: 'adhesive_900x1800_bundle', label: '900x1800 묶음' },
    ],
  },
  {
    id: 'coupang',
    label: '쿠팡 위너',
    sub: '쿠팡 전용',
    accordions: [
      { id: 'iso_coupang_winner', label: '쿠팡 위너 전체' },
    ],
  },
];

// 아이소핑크 600x900 원본 표. 첫 번째 하위 탭에만 연결한다.
const HK_ISO_DRAFT_600X900_ROWS = [
  { name:'아이소핑크 10T',  unit:250, spec:'10*900*1800',  sheetCost:2500,  sheetPrice:6800,  saleSize:'430*430-3', saleCost:938,  price:2600,  margin:1663,  fee:156,  vat:260,  shipping:'', netMargin:1247, rate:48, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-3', saleCost:2500, price:6800,  margin:4300,  fee:408,  vat:680,  shipping:'', netMargin:3212, rate:47, refMargin:50 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-10', saleCost:8333, price:22700, margin:14367, fee:1362, vat:2270, shipping:'', netMargin:10735, rate:47, refMargin:50 },
  { name:'아이소핑크 20T',  unit:250, spec:'20*900*1800',  sheetCost:5000,  sheetPrice:12900, saleSize:'430*430-3', saleCost:1875, price:6400,  margin:4525,  fee:384,  vat:640,  shipping:'', netMargin:3501, rate:55, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:1667, price:4300,  margin:2633,  fee:258,  vat:430,  shipping:'', netMargin:1945, rate:45, refMargin:50 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-5', saleCost:8333, price:21500, margin:13167, fee:1290, vat:2150, shipping:'', netMargin:9727, rate:45, refMargin:50 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,  sheetPrice:17700, saleSize:'430*430-2', saleCost:1688, price:5700,  margin:4013,  fee:342,  vat:570,  shipping:'', netMargin:3101, rate:54, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:2250, price:5900,  margin:3650,  fee:354,  vat:590,  shipping:'', netMargin:2706, rate:46, refMargin:50 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-3', saleCost:6750, price:17700, margin:10950, fee:1062, vat:1770, shipping:'', netMargin:8118, rate:46, refMargin:50 },
  { name:'아이소핑크 40T',  unit:225, spec:'40*900*1800',  sheetCost:9000,  sheetPrice:24600, saleSize:'430*430-2', saleCost:2250, price:7700,  margin:5450,  fee:462,  vat:770,  shipping:'', netMargin:4218, rate:55, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:3000, price:8200,  margin:5200,  fee:492,  vat:820,  shipping:'', netMargin:3888, rate:47, refMargin:50 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-2', saleCost:6000, price:16400, margin:10400, fee:984, vat:1640, shipping:'', netMargin:7776, rate:47, refMargin:50 },
  { name:'아이소핑크 50T',  unit:220, spec:'50*900*1800',  sheetCost:11000, sheetPrice:30000, saleSize:'430*430-2', saleCost:2750, price:9200,  margin:6450,  fee:552,  vat:920,  shipping:'', netMargin:4978, rate:54, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:3667, price:10000, margin:6333,  fee:600,  vat:1000, shipping:'', netMargin:4733, rate:47, refMargin:50 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-2', saleCost:7333, price:20000, margin:12667, fee:1200, vat:2000, shipping:'', netMargin:9467, rate:47, refMargin:50 },
  { name:'아이소핑크 70T',  unit:220, spec:'70*900*1800',  sheetCost:15400, sheetPrice:41700, saleSize:'430*430-1', saleCost:1925, price:6700,  margin:4775,  fee:402,  vat:670,  shipping:'', netMargin:3703, rate:55, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:5133, price:13900, margin:8767,  fee:834,  vat:1390, shipping:'', netMargin:6543, rate:47, refMargin:50 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000, sheetPrice:59700, saleSize:'430*430-1', saleCost:2750, price:9100,  margin:6350,  fee:546,  vat:910,  shipping:'', netMargin:4894, rate:54, refMargin:55 },
  { name:'',                unit:'',  spec:'',             sheetCost:'',    sheetPrice:'',    saleSize:'600*900-1', saleCost:7333, price:19900, margin:12567, fee:1194, vat:1990, shipping:'', netMargin:9383, rate:47, refMargin:50 },
];

const HK_ISO_DRAFT_ADHESIVE_600X900_ROWS = [
  { name:'아이소핑크 10T', unit:250, spec:'10*900*1800', sheetCost:3850,  sheetPrice:37500, saleSize:'600*900-3', saleCost:3850, price:12500, margin:8650, fee:750, vat:1250, shipping:'', netMargin:6650, rate:53, refMargin:55 },
  { name:'',               unit:'',  spec:'',            sheetCost:'',    sheetPrice:480000, saleSize:'600*900-10', saleCost:12833, price:48000, margin:35167, fee:2880, vat:4800, shipping:'', netMargin:27487, rate:57, refMargin:55 },
  { name:'아이소핑크 20T', unit:250, spec:'20*900*1800', sheetCost:6350,  sheetPrice:7100,  saleSize:'600*900-1', saleCost:2117, price:7100,  margin:4983, fee:426, vat:710,  shipping:'', netMargin:3847, rate:54, refMargin:55 },
  { name:'',               unit:'',  spec:'',            sheetCost:'',    sheetPrice:177500, saleSize:'600*900-5', saleCost:10583, price:35500, margin:24917, fee:2130, vat:3550, shipping:'', netMargin:19237, rate:54, refMargin:55 },
  { name:'아이소핑크 30T', unit:225, spec:'30*900*1800', sheetCost:8100,  sheetPrice:9100,  saleSize:'600*900-1', saleCost:2700, price:9100,  margin:6400, fee:546, vat:910,  shipping:'', netMargin:4944, rate:54, refMargin:55 },
  { name:'',               unit:'',  spec:'',            sheetCost:'',    sheetPrice:82800, saleSize:'600*900-3', saleCost:8100, price:27600, margin:19500, fee:1656, vat:2760, shipping:'', netMargin:15084, rate:55, refMargin:55 },
  { name:'아이소핑크 40T', unit:225, spec:'40*900*1800', sheetCost:10350, sheetPrice:11500, saleSize:'600*900-1', saleCost:3450, price:11500, margin:8050, fee:690, vat:1150, shipping:'', netMargin:6210, rate:54, refMargin:55 },
  { name:'',               unit:'',  spec:'',            sheetCost:'',    sheetPrice:46800, saleSize:'600*900-2', saleCost:6900, price:23400, margin:16500, fee:1404, vat:2340, shipping:'', netMargin:12756, rate:55, refMargin:55 },
  { name:'아이소핑크 50T', unit:220, spec:'50*900*1800', sheetCost:12350, sheetPrice:13900, saleSize:'600*900-1', saleCost:4117, price:13900, margin:9783, fee:834, vat:1390, shipping:'', netMargin:7559, rate:54, refMargin:55 },
  { name:'',               unit:'',  spec:'',            sheetCost:'',    sheetPrice:58000, saleSize:'600*900-2', saleCost:8233, price:29000, margin:20767, fee:1740, vat:2900, shipping:'', netMargin:16127, rate:56, refMargin:55 },
];

const HK_ISO_DRAFT_900X1800_BUNDLE_ROWS = [
  { name:'아이소핑크 10T',  unit:250, spec:'10*900*1800',  sheetCost:2500,  sheetPrice:4150,  saleSize:'900*1800-10', saleCost:25000, price:41500, margin:16500, fee:2490, vat:4150, shipping:'', netMargin:9860,  rate:24, refMargin:30 },
  { name:'아이소핑크 20T',  unit:250, spec:'20*900*1800',  sheetCost:5000,  sheetPrice:8300,  saleSize:'900*1800-5',  saleCost:25000, price:41500, margin:16500, fee:2490, vat:4150, shipping:'', netMargin:9860,  rate:24, refMargin:30 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,  sheetPrice:12500, saleSize:'900*1800-3',  saleCost:20250, price:37500, margin:17250, fee:2250, vat:3750, shipping:'', netMargin:11250, rate:30, refMargin:30 },
  { name:'아이소핑크 40T',  unit:225, spec:'40*900*1800',  sheetCost:9000,  sheetPrice:15500, saleSize:'900*1800-2',  saleCost:18000, price:31000, margin:13000, fee:1860, vat:3100, shipping:'', netMargin:8040,  rate:26, refMargin:30 },
  { name:'아이소핑크 50T',  unit:220, spec:'50*900*1800',  sheetCost:11000, sheetPrice:20000, saleSize:'900*1800-2',  saleCost:22000, price:40000, margin:18000, fee:2400, vat:4000, shipping:'', netMargin:11600, rate:29, refMargin:30 },
  { name:'아이소핑크 70T',  unit:220, spec:'70*900*1800',  sheetCost:15400, sheetPrice:26500, saleSize:'900*1800-1',  saleCost:15400, price:26500, margin:11100, fee:1590, vat:2650, shipping:'', netMargin:6860,  rate:26, refMargin:25 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000, sheetPrice:35500, saleSize:'900*1800-1',  saleCost:22000, price:35500, margin:13500, fee:2130, vat:3550, shipping:'', netMargin:7820,  rate:22, refMargin:25 },
];

const HK_ISO_DRAFT_900X1800_SINGLE_ROWS = [
  { name:'아이소핑크 10T', unit:250, spec:'10*900*1800', sheetCost:2500, sheetPrice:5500, saleSize:'900*1800-1', saleCost:2500, price:5500, margin:3000, fee:330, vat:550, shipping:'', netMargin:2120, rate:39, refMargin:30 },
  { name:'아이소핑크 20T', unit:250, spec:'20*900*1800', sheetCost:5000, sheetPrice:9600, saleSize:'900*1800-1', saleCost:5000, price:9600, margin:4600, fee:576, vat:960, shipping:'', netMargin:3064, rate:32, refMargin:30 },
  { name:'아이소핑크 30T', unit:225, spec:'30*900*1800', sheetCost:6750, sheetPrice:14600, saleSize:'900*1800-1', saleCost:6750, price:14600, margin:7850, fee:876, vat:1460, shipping:'', netMargin:5514, rate:38, refMargin:30 },
  { name:'아이소핑크 40T', unit:225, spec:'40*900*1800', sheetCost:9000, sheetPrice:19300, saleSize:'900*1800-1', saleCost:9000, price:19300, margin:10300, fee:1158, vat:1930, shipping:'', netMargin:7212, rate:37, refMargin:30 },
  { name:'아이소핑크 50T', unit:220, spec:'50*900*1800', sheetCost:11000, sheetPrice:24500, saleSize:'900*1800-1', saleCost:11000, price:24500, margin:13500, fee:1470, vat:2450, shipping:'', netMargin:9580, rate:39, refMargin:30 },
  { name:'아이소핑크 70T', unit:220, spec:'70*900*1800', sheetCost:15400, sheetPrice:35900, saleSize:'900*1800-1', saleCost:15400, price:35900, margin:20500, fee:2154, vat:3590, shipping:'', netMargin:14756, rate:41, refMargin:25 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000, sheetPrice:46000, saleSize:'900*1800-1', saleCost:22000, price:46000, margin:24000, fee:2760, vat:4600, shipping:'', netMargin:16640, rate:36, refMargin:25 },
];

const HK_ISO_DRAFT_900X1800_HIGH_T_ROWS = [
  { name:'아이소핑크 70T',  unit:220, spec:'70*900*1800',  sheetCost:15400,  sheetPrice:26000,  saleSize:'900*1800-3', saleCost:46200,  price:78000,  margin:31800,  fee:4680,  vat:7800,  shipping:'', netMargin:19320,  rate:25, refMargin:25 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000,  sheetPrice:36667,  saleSize:'900*1800-3', saleCost:66000,  price:110000, margin:44000,  fee:6600,  vat:11000, shipping:'', netMargin:26400,  rate:24, refMargin:25 },
  { name:'아이소핑크 250T', unit:230, spec:'250*900*1800', sheetCost:57500,  sheetPrice:155000, saleSize:'900*1800-1', saleCost:57500,  price:155000, margin:97500,  fee:9300,  vat:15500, shipping:'', netMargin:72700,  rate:47, refMargin:45 },
  { name:'아이소핑크 500T', unit:230, spec:'500*900*1800', sheetCost:115000, sheetPrice:315000, saleSize:'900*1800-1', saleCost:115000, price:315000, margin:200000, fee:18900, vat:31500, shipping:'', netMargin:149600, rate:47, refMargin:45 },
];

const HK_ISO_DRAFT_600X900_HIGH_T_ROWS = [
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000,  sheetPrice:93000,  saleSize:'600*860-1', saleCost:7333,  price:31000,  margin:23667, fee:1860, vat:3100,  shipping:5500,  netMargin:13207, rate:43, refMargin:40 },
  { name:'아이소핑크 250T', unit:230, spec:'250*900*1800', sheetCost:57500,  sheetPrice:120000, saleSize:'600*430-1', saleCost:9583,  price:40000,  margin:30417, fee:2400, vat:4000,  shipping:5500,  netMargin:18517, rate:46, refMargin:45 },
  { name:'아이소핑크 250T', unit:230, spec:'250*900*1800', sheetCost:57500,  sheetPrice:210000, saleSize:'600*860-1', saleCost:19167, price:70000,  margin:50833, fee:4200, vat:7000,  shipping:9300,  netMargin:30333, rate:43, refMargin:45 },
  { name:'아이소핑크 500T', unit:230, spec:'500*900*1800', sheetCost:115000, sheetPrice:225000, saleSize:'600*430-1', saleCost:19167, price:75000,  margin:55833, fee:4500, vat:7500,  shipping:9300,  netMargin:34533, rate:46, refMargin:45 },
  { name:'아이소핑크 500T', unit:230, spec:'500*900*1800', sheetCost:115000, sheetPrice:405000, saleSize:'600*860-1', saleCost:38333, price:135000, margin:96667, fee:8100, vat:13500, shipping:17000, netMargin:58067, rate:43, refMargin:45 },
];

const HK_ISO_DRAFT_COUPANG_WINNER_ROWS = [
  { name:'아이소핑크 10T',  unit:250, spec:'10*900*1800',  sheetCost:2500,   sheetPrice:'',     saleSize:'600*900-10',  saleCost:8333,  price:24400,  margin:16067, fee:1464, vat:2440,  shipping:'',    netMargin:12163, rate:50, refMargin:50 },
  { name:'아이소핑크 10T',  unit:250, spec:'10*900*1800',  sheetCost:2500,   sheetPrice:'',     saleSize:'600*900-20',  saleCost:16667, price:48700,  margin:32033, fee:2922, vat:4870,  shipping:'',    netMargin:24241, rate:50, refMargin:50 },
  { name:'아이소핑크 20T',  unit:250, spec:'20*900*1800',  sheetCost:5000,   sheetPrice:'',     saleSize:'600*900-5',   saleCost:8333,  price:23500,  margin:15167, fee:1410, vat:2350,  shipping:'',    netMargin:11407, rate:49, refMargin:50 },
  { name:'아이소핑크 20T',  unit:250, spec:'20*900*1800',  sheetCost:5000,   sheetPrice:'',     saleSize:'600*900-10',  saleCost:16667, price:47000,  margin:30333, fee:2820, vat:4700,  shipping:'',    netMargin:22813, rate:49, refMargin:50 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,   sheetPrice:'',     saleSize:'600*900-1',   saleCost:2250,  price:6900,   margin:4650,  fee:414,  vat:690,   shipping:'',    netMargin:3546,  rate:51, refMargin:50 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,   sheetPrice:'',     saleSize:'600*900-3',   saleCost:6750,  price:20700,  margin:13950, fee:1242, vat:2070,  shipping:'',    netMargin:10638, rate:51, refMargin:50 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,   sheetPrice:'',     saleSize:'600*900-5',   saleCost:11250, price:34500,  margin:23250, fee:2070, vat:3450,  shipping:'',    netMargin:17730, rate:51, refMargin:50 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,   sheetPrice:'',     saleSize:'600*900-10',  saleCost:22500, price:69000,  margin:46500, fee:4140, vat:6900,  shipping:'',    netMargin:35460, rate:51, refMargin:50 },
  { name:'아이소핑크 40T',  unit:225, spec:'40*900*1800',  sheetCost:9000,   sheetPrice:'',     saleSize:'600*900-2',   saleCost:6000,  price:18400,  margin:12400, fee:1104, vat:1840,  shipping:'',    netMargin:9456,  rate:51, refMargin:50 },
  { name:'아이소핑크 40T',  unit:225, spec:'40*900*1800',  sheetCost:9000,   sheetPrice:'',     saleSize:'600*900-5',   saleCost:15000, price:46000,  margin:31000, fee:2760, vat:4600,  shipping:'',    netMargin:23640, rate:51, refMargin:50 },
  { name:'아이소핑크 50T',  unit:220, spec:'50*900*1800',  sheetCost:11000,  sheetPrice:'',     saleSize:'600*900-1',   saleCost:3667,  price:11400,  margin:7733,  fee:684,  vat:1140,  shipping:'',    netMargin:5909,  rate:52, refMargin:50 },
  { name:'아이소핑크 50T',  unit:220, spec:'50*900*1800',  sheetCost:11000,  sheetPrice:'',     saleSize:'600*900-2',   saleCost:7333,  price:20800,  margin:13467, fee:1248, vat:2080,  shipping:'',    netMargin:10139, rate:49, refMargin:50 },
  { name:'아이소핑크 70T',  unit:220, spec:'70*900*1800',  sheetCost:15400,  sheetPrice:'',     saleSize:'600*900-1',   saleCost:5133,  price:16300,  margin:11167, fee:978,  vat:1630,  shipping:'',    netMargin:8559,  rate:53, refMargin:50 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000,  sheetPrice:'',     saleSize:'600*900-1',   saleCost:7333,  price:23100,  margin:15767, fee:1386, vat:2310,  shipping:'',    netMargin:12071, rate:52, refMargin:50 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000,  sheetPrice:'',     saleSize:'600*860-1',   saleCost:7333,  price:31000,  margin:23667, fee:1860, vat:3100,  shipping:5500,  netMargin:13207, rate:43, refMargin:43 },
  { name:'아이소핑크 250T', unit:230, spec:'250*900*1800', sheetCost:57500,  sheetPrice:210000, saleSize:'600*860-1',   saleCost:19167, price:70000,  margin:50833, fee:4200, vat:7000,  shipping:9300,  netMargin:30333, rate:43, refMargin:43 },
  { name:'아이소핑크 250T', unit:230, spec:'250*900*1800', sheetCost:57500,  sheetPrice:120000, saleSize:'600*430-1',   saleCost:9583,  price:40000,  margin:30417, fee:2400, vat:4000,  shipping:5500,  netMargin:18517, rate:46, refMargin:47 },
  { name:'아이소핑크 500T', unit:230, spec:'500*900*1800', sheetCost:115000, sheetPrice:405000, saleSize:'600*860-1',   saleCost:38333, price:135000, margin:96667, fee:8100, vat:13500, shipping:17000, netMargin:58067, rate:43, refMargin:43 },
  { name:'아이소핑크 500T', unit:230, spec:'500*900*1800', sheetCost:115000, sheetPrice:225000, saleSize:'600*430-1',   saleCost:19167, price:75000,  margin:55833, fee:4500, vat:7500,  shipping:9300,  netMargin:34533, rate:46, refMargin:47 },
  { name:'아이소핑크 10T',  unit:250, spec:'10*900*1800',  sheetCost:2500,   sheetPrice:4150,   saleSize:'900*1800-10', saleCost:25000, price:41500,  margin:16500, fee:2490, vat:4150,  shipping:'',    netMargin:9860,  rate:24, refMargin:23 },
  { name:'아이소핑크 20T',  unit:250, spec:'20*900*1800',  sheetCost:5000,   sheetPrice:8200,   saleSize:'900*1800-5',  saleCost:25000, price:41000,  margin:16000, fee:2460, vat:4100,  shipping:'',    netMargin:9440,  rate:23, refMargin:24 },
  { name:'아이소핑크 30T',  unit:225, spec:'30*900*1800',  sheetCost:6750,   sheetPrice:13500,  saleSize:'900*1800-3',  saleCost:20250, price:40500,  margin:20250, fee:2430, vat:4050,  shipping:'',    netMargin:13770, rate:34, refMargin:33 },
  { name:'아이소핑크 40T',  unit:225, spec:'40*900*1800',  sheetCost:9000,   sheetPrice:18000,  saleSize:'900*1800-2',  saleCost:18000, price:36000,  margin:18000, fee:2160, vat:3600,  shipping:'',    netMargin:12240, rate:34, refMargin:32 },
  { name:'아이소핑크 50T',  unit:220, spec:'50*900*1800',  sheetCost:11000,  sheetPrice:20000,  saleSize:'900*1800-2',  saleCost:22000, price:40000,  margin:18000, fee:2400, vat:4000,  shipping:'',    netMargin:11600, rate:29, refMargin:29 },
  { name:'아이소핑크 70T',  unit:220, spec:'70*900*1800',  sheetCost:15400,  sheetPrice:33000,  saleSize:'900*1800-1',  saleCost:15400, price:33000,  margin:17600, fee:1980, vat:3300,  shipping:'',    netMargin:12320, rate:37, refMargin:36 },
  { name:'아이소핑크 100T', unit:220, spec:'100*900*1800', sheetCost:22000,  sheetPrice:39000,  saleSize:'900*1800-1',  saleCost:22000, price:39000,  margin:17000, fee:2340, vat:3900,  shipping:'',    netMargin:10760, rate:28, refMargin:28 },
];

const HK_ISO_DRAFT_ADHESIVE_900X1800_SINGLE_ROWS = [
  { name:'아이소핑크 10T', unit:250, spec:'10*900*1800', sheetCost:3850,  sheetPrice:9500,  saleSize:'900*1800-1', saleCost:3850,  price:9500,  margin:5650,  fee:570,  vat:950,  shipping:'', netMargin:4130,  rate:43, refMargin:45 },
  { name:'아이소핑크 20T', unit:250, spec:'20*900*1800', sheetCost:6350,  sheetPrice:17100, saleSize:'900*1800-1', saleCost:6350,  price:17100, margin:10750, fee:1026,  vat:1710, shipping:'', netMargin:8014,  rate:47, refMargin:45 },
  { name:'아이소핑크 30T', unit:225, spec:'30*900*1800', sheetCost:8100,  sheetPrice:21500, saleSize:'900*1800-1', saleCost:8100,  price:21500, margin:13400, fee:1290, vat:2150, shipping:'', netMargin:9960,  rate:46, refMargin:45 },
  { name:'아이소핑크 40T', unit:225, spec:'40*900*1800', sheetCost:10350, sheetPrice:26800, saleSize:'900*1800-1', saleCost:10350, price:26800, margin:16450, fee:1608, vat:2680, shipping:'', netMargin:12162, rate:45, refMargin:45 },
  { name:'아이소핑크 50T', unit:220, spec:'50*900*1800', sheetCost:12350, sheetPrice:34000, saleSize:'900*1800-1', saleCost:12350, price:34000, margin:21650, fee:2040, vat:3400, shipping:'', netMargin:16210, rate:48, refMargin:45 },
];

const HK_ISO_DRAFT_ADHESIVE_900X1800_BUNDLE_ROWS = [
  { name:'아이소핑크 10T', unit:250, spec:'10*900*1800', sheetCost:3850,  sheetPrice:9050,  saleSize:'900*1800-10', saleCost:38500, price:90500, margin:52000, fee:5430, vat:9050, shipping:'', netMargin:37520, rate:41, refMargin:45 },
  { name:'아이소핑크 20T', unit:250, spec:'20*900*1800', sheetCost:6350,  sheetPrice:15100, saleSize:'900*1800-5',  saleCost:31750, price:75500, margin:43750, fee:4530, vat:7550, shipping:'', netMargin:31670, rate:42, refMargin:45 },
  { name:'아이소핑크 30T', unit:225, spec:'30*900*1800', sheetCost:8100,  sheetPrice:21833, saleSize:'900*1800-3',  saleCost:24300, price:65500, margin:41200, fee:3930, vat:6550, shipping:'', netMargin:30720, rate:47, refMargin:45 },
  { name:'아이소핑크 40T', unit:225, spec:'40*900*1800', sheetCost:10350, sheetPrice:26750, saleSize:'900*1800-2',  saleCost:20700, price:53500, margin:32800, fee:3210, vat:5350, shipping:'', netMargin:24240, rate:45, refMargin:45 },
  { name:'아이소핑크 50T', unit:220, spec:'50*900*1800', sheetCost:12350, sheetPrice:33500, saleSize:'900*1800-2',  saleCost:24700, price:67000, margin:42300, fee:4020, vat:6700, shipping:'', netMargin:31580, rate:47, refMargin:45 },
];

// 2026-10-12(사용자 지시): 30T~180T를 30T~40T(mid_lo) / 50T~180T(mid)로 나눴다. 기존 mid 값·이력은 그대로고 mid_lo만 새 구간이며,
// 처음 값은 기존 30T~180T 값(198)과 같아서 가격이 안 바뀐다(옛 저장분에 mid_lo가 없으면 불러올 때 mid 값으로 채운다 — pricing-hankook-db.js).
const HK_ISO_DRAFT_BASE_COSTS = {
  thin: 260,   // 10T~20T
  mid_lo: 198, // 30T~40T
  mid: 198,    // 50T~180T
  thick: 201,  // 185T 이상
};
const HK_ISO_DRAFT_EXTRA_MARGINS = {
  10:-10, 20:-10, 30:27, 40:27, 50:22,
  70:22, 100:22, 250:29, 500:29,
};
// DB에 저장된 값을 불러올 때 js/pricing-hankook-db.js가 바꿀 수 있어 let이다.
let HK_ISO_DRAFT_ADHESIVE_ADDON = 1350;
// 단가 기준 년월(YYYY-MM) — 에너가드 단가표의 "단가 기준 년월"과 같은 역할. 저장할 때
// 이 값이 이력 이름이 되고, 같은 년월로 다시 저장하면 그 년월 이력을 덮어쓴다.
let HK_ISO_DRAFT_BASE_MONTH = '';

const HK_ISO_CONNECTED_DRAFTS = {
  iso_600x900: {
    rows: HK_ISO_DRAFT_600X900_ROWS,
    priceHeader: '원장<br>판매가',
    saleGroupLabel: '600*900',
    fixedCostAddon: 0,
  },
  adhesive_600x900_a: {
    rows: HK_ISO_DRAFT_ADHESIVE_600X900_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '600*900',
    fixedCostAddon: HK_ISO_DRAFT_ADHESIVE_ADDON,
  },
  iso_900x1800_bundle: {
    rows: HK_ISO_DRAFT_900X1800_BUNDLE_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '900*1800',
    fixedCostAddon: 0,
  },
  iso_900x1800_single: {
    rows: HK_ISO_DRAFT_900X1800_SINGLE_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '900*1800',
    fixedCostAddon: 0,
  },
  iso_900x1800_high_t: {
    rows: HK_ISO_DRAFT_900X1800_HIGH_T_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '900*1800',
    fixedCostAddon: 0,
  },
  adhesive_900x1800_single: {
    rows: HK_ISO_DRAFT_ADHESIVE_900X1800_SINGLE_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '900*1800',
    fixedCostAddon: HK_ISO_DRAFT_ADHESIVE_ADDON,
  },
  adhesive_900x1800_bundle: {
    rows: HK_ISO_DRAFT_ADHESIVE_900X1800_BUNDLE_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '900*1800',
    fixedCostAddon: HK_ISO_DRAFT_ADHESIVE_ADDON,
  },
  iso_600x900_high_t: {
    rows: HK_ISO_DRAFT_600X900_HIGH_T_ROWS,
    priceHeader: '판매가',
    saleGroupLabel: '600*900',
    fixedCostAddon: 0,
  },
  iso_coupang_winner: {
    rows: HK_ISO_DRAFT_COUPANG_WINNER_ROWS,
    priceHeader: '원장<br>판매가',
    saleGroupLabel: '쿠팡 위너',
    fixedCostAddon: 0,
  },
};

let _activeHkTab = HK_CATEGORIES[0].id;
window._activeHkTab = _activeHkTab;

/* ═══════════════════════════════════════
   탭바 + 빈 콘텐츠 초기 렌더
═══════════════════════════════════════ */
function initHkPricingTabs() {
  const tabsBar  = document.getElementById('hkPricingTabsBar');
  const bodyWrap = document.getElementById('hkPricingBodyWrap');
  if (!tabsBar || !bodyWrap) return;

  // 두 줄로 나눈 이유: 윗줄은 제품 카테고리별 "단가 정리", 아랫줄은 그 단가를 몰(채널)
  // 단위로 적용·검증하는 화면이라 성격이 다르다. 줄마다 이름표와 색(인디고/청록)을 달리해서
  // 구분한다. 선택 표시가 두 줄에서 동시에 켜지지 않는 규칙은 그대로다(setHkPricingTab/setHkChannel).
  tabsBar.innerHTML = `
    <div class="hk-tab-group hk-tab-group-category">
      <div class="hk-tab-group-label"><i class="fa-solid fa-table-list"></i><span><strong>제품별 단가</strong><small>카테고리</small></span></div>
      <div class="pricing-tabs" id="hkCategoryTabs">${HK_CATEGORIES.map((c, i) =>
        `<button class="pricing-tab${i === 0 ? ' active' : ''}" onclick="setHkPricingTab('${c.id}',this)">${c.label}</button>`
      ).join('')}</div>
    </div>
    <div class="hk-tab-group hk-tab-group-channel">
      <div class="hk-tab-group-label"><i class="fa-solid fa-store"></i><span><strong>몰별 적용</strong><small>판매 채널</small></span></div>
      <div class="pricing-tabs" id="hkChannelTabs">${HK_CHANNELS.map(c =>
        `<button class="pricing-tab" onclick="setHkChannel('${c.id}',this)">${c.label}</button>`
      ).join('')}</div>
    </div>`;

  window._hkRenderBody();
}

/* 본문(카테고리 패널 + 채널 목록 영역)만 다시 그린다. 초기 렌더와, DB에서 불러온 값을
   화면에 반영할 때(js/pricing-hankook-db.js) 함께 쓴다. */
window._hkRenderBody = function() {
  const bodyWrap = document.getElementById('hkPricingBodyWrap');
  if (!bodyWrap) return;
  bodyWrap.innerHTML = HK_CATEGORIES.map((c, i) =>
    `<div id="pricing-tab-${c.id}" class="pricing-tab-pane${i === 0 ? ' active' : ''}">${renderHkCategoryPane(c.id)}</div>`
  ).join('') + '<div class="hk-channel-catalog-section" id="hkChannelListingSection" hidden></div>';

  _hkIsoDraftRefreshAllTooltips();
};
document.addEventListener('DOMContentLoaded', initHkPricingTabs);

/* ═══════════════════════════════════════
   탭 전환
═══════════════════════════════════════ */
window.setHkPricingTab = function(tabId, el) {
  _activeHkTab = tabId;
  window._activeHkTab = tabId;
  document.querySelectorAll('#hkCategoryTabs .pricing-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('#hkPricingBodyWrap .pricing-tab-pane').forEach(p => p.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('pricing-tab-' + tabId)?.classList.add('active');
  // 추가상품 탭은 다른 카테고리 단가표의 현재 판매가에서 가격이 계산되므로, 열 때마다 다시 그려서 방금 고친 값이 바로 보이게 한다.
  if (tabId === 'hk_supp' && typeof renderHkSupplementPane === 'function') {
    if (typeof window.hkSupplementLeaveEdit === 'function') window.hkSupplementLeaveEdit(); // 탭을 열 때마다 수정 모드는 꺼진다
    const suppPane = document.getElementById('pricing-tab-hk_supp');
    if (suppPane) suppPane.innerHTML = renderHkSupplementPane();
  }
  // 쿠폰 탭은 처음 열 때 저장된 쿠폰 기록(hk_settings 'coupon_list')을 불러온다.
  if (tabId === 'hk_coupon' && typeof window.hkCouponOnOpen === 'function') window.hkCouponOnOpen();
  // 아이소핑크·열반사단열재 맨 위 경쟁사 가격 구역은 탭을 열 때마다 한국단열 판매가를 다시 읽어 와서 방금 고친 값이 바로 비교에 반영되게 한다.
  if (typeof window.hkCompareOnOpen === 'function') window.hkCompareOnOpen();
  // 카테고리 탭을 고르면 "카테고리 모드" — 기준단가(1·2단계)는 보이고
  // 채널의 3단계 실제 등록 상품 표는 숨긴다. 채널 탭 쪽은 선택 표시를 지워서
  // 지금 보고 있는 화면과 맞지 않는 버튼이 같이 눌려 보이지 않게 한다.
  document.querySelectorAll('#hkChannelTabs .pricing-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('hkIsoBaseDataSection')?.removeAttribute('hidden');
  const listingSection = document.getElementById('hkChannelListingSection');
  if (listingSection) listingSection.hidden = true;
};

/* 채널 선택 — 고르면 "채널 모드"로 바뀐다: 기준단가(1·2단계)는 숨기고
   그 채널의 3단계 실제 등록 상품 표만 보여준다. */
window.setHkChannel = function(channelId, el, categoryId) {
  _activeHkChannel = channelId;
  window._activeHkChannel = channelId;
  _activeHkChannelCategory = categoryId || 'all'; // 검색에서 이동할 때(pricing-hankook-search.js)는 그 카테고리 표만 바로 그린다
  document.querySelectorAll('#hkChannelTabs .pricing-tab').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  // 카테고리 탭 쪽 선택 표시도 지운다 — 지금은 채널 모드라 카테고리 탭 내용이
  // 안 보이는데 그 탭만 계속 눌려 보이면(파란 강조) 헷갈린다.
  document.querySelectorAll('#hkCategoryTabs .pricing-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('#hkPricingBodyWrap .pricing-tab-pane').forEach(pane => pane.classList.remove('active'));
  const listingSection = document.getElementById('hkChannelListingSection');
  if (listingSection) listingSection.hidden = false;
  if (typeof window._hkRefreshChannelListing === 'function') window._hkRefreshChannelListing();
};

/* ═══════════════════════════════════════
   카테고리별 콘텐츠 — 실제 데이터 들어오면 이 분기를 채운다.
   아직 미입력 카테고리는 빈 상태를 반환.
═══════════════════════════════════════ */
function renderHkCategoryPane(tabId) {
  const cat = HK_CATEGORIES.find(c => c.id === tabId);
  if (!cat) return '';

  if (tabId === 'hk_isopink') return renderHkIsopinkPane();
  // 스티로폼(비드법)은 아이소핑크 표 엔진을 그대로 쓰고 데이터·화면은 js/pricing-hankook-bead.js가 맡는다.
  if (tabId === 'hk_bead' && typeof renderHkBeadPane === 'function') return renderHkBeadPane();
  // 부자재는 두께·규격 그룹이 없는 상품코드별 평면 표라 전용 파일에서 렌더한다.
  if (tabId === 'hk_sub' && typeof renderHkSubPane === 'function') return renderHkSubPane();
  // 열반사단열재는 두께·판매길이 구조가 아이소핑크·스티로폼과 달라(면적이 아니라 길이) 전용 파일에서 렌더한다.
  if (tabId === 'hk_reflective' && typeof renderHkReflectivePane === 'function') return renderHkReflectivePane();
  // 단열벽지도 판매길이 구조라 열반사단열재와 같은 패턴으로 전용 파일에서 렌더한다.
  if (tabId === 'hk_wallpaper' && typeof renderHkWallpaperPane === 'function') return renderHkWallpaperPane();
  // 기타단열재도 같은 패턴으로 전용 파일에서 렌더한다.
  if (tabId === 'hk_etc' && typeof renderHkEtcPane === 'function') return renderHkEtcPane();
  // 창문형단열재는 사이즈를 고객이 정하는 주문제작 상품(100원 상품 × 수량)이라 mvalue 기준값 화면을 전용 파일에서 렌더한다.
  if (tabId === 'hk_window' && typeof renderHkWindowPane === 'function') return renderHkWindowPane();
  // 추가상품은 단가표에서 가격이 계산되는 목록이라(저장값 없음) 전용 파일에서 렌더한다.
  if (tabId === 'hk_supp' && typeof renderHkSupplementPane === 'function') return renderHkSupplementPane();
  // 쿠폰은 계산에 쓰이지 않는 읽기 전용 목록이라 전용 파일에서 렌더한다.
  if (tabId === 'hk_coupon' && typeof renderHkCouponPane === 'function') return renderHkCouponPane();

  // 카테고리가 채워지면 여기에 전용 렌더 함수를 추가하면 됨 (renderHkIsopinkPane와 같은 패턴).

  return `
    <div class="pricing-coming-soon">
      <i class="fa-solid fa-file-excel"></i>
      <p>${cat.label} 원가표는 아직 입력 전입니다.</p>
    </div>`;
}

/* 한국단열 아이소핑크 단가표 공통 계산 */
// Number#toLocaleString()은 호출마다 포맷터를 새로 만들어서 느리다(몰별 표 하나를 그리며 5천 번 가까이
// 불러 46ms를 썼다) — 같은 결과를 내는 포맷터 하나를 재사용한다(2026-09-29).
const _hkNumberFormat = new Intl.NumberFormat();
function _hkIsoDraftNumber(value, suffix = '') {
  return value === '' || value == null ? '—' : _hkNumberFormat.format(Number(value)) + suffix;
}

function _hkIsoDraftParseNumber(value) {
  return parseFloat(String(value ?? '').replace(/,/g, '')) || 0;
}

function _hkIsoDraftDivisor(saleSize) {
  if (String(saleSize).startsWith('430*430')) return 8;
  if (String(saleSize).startsWith('600*430')) return 6;
  if (String(saleSize).startsWith('600*860')) return 3;
  if (String(saleSize).startsWith('600*900')) return 3;
  // 900*1800 원장을 반으로 자른 1200*900(스티로폼) — 정확히 1.5장분이라 1.5로 나눈다.
  if (String(saleSize).startsWith('1200*900') || String(saleSize).startsWith('900*1200')) return 1.5;
  return 1;
}

function _hkIsoDraftSetTooltip(element, text) {
  if (!element) return;
  element.title = text;
  element.classList.add('hk-iso-calc-cell');
}

function _hkIsoDraftUpdateRowTooltip(row) {
  if (!row) return;
  const thickness = _hkIsoDraftParseNumber(row.dataset.thickness);
  const marginPerMm = _hkIsoDraftParseNumber(row.dataset.marginPerMm);
  const fixedCostAddon = _hkIsoDraftParseNumber(row.dataset.fixedCostAddon);
  const sheetCost = _hkIsoDraftParseNumber(row.dataset.sheetCost);
  const saleCost = _hkIsoDraftParseNumber(row.dataset.saleCost);
  const rawSaleCost = row.dataset.saleCostRaw !== undefined
    ? _hkIsoDraftParseNumber(row.dataset.saleCostRaw)
    : saleCost;
  const shipping = _hkIsoDraftParseNumber(row.dataset.shipping);
  const referenceMargin = _hkIsoDraftParseNumber(row.dataset.referenceMargin);
  const saleSize = row.dataset.saleSize || '';
  const divisor = _hkIsoDraftDivisor(saleSize);
  const quantity = Number(saleSize.split('-').pop()) || 1;
  const finalPriceInput = row.querySelector('.hk-iso-final-price-input');
  const finalPrice = _hkIsoDraftParseNumber(finalPriceInput?.value);
  const rawMargin = finalPrice - rawSaleCost;
  const margin = Math.round(rawMargin);
  const fee = Math.round(finalPrice * 0.06);
  const vat = Math.round(finalPrice * 0.10);
  const rawNetMargin = rawMargin - fee - vat - shipping;
  const netMargin = Math.round(rawNetMargin);
  const rate = finalPrice > 0 ? Math.round(rawNetMargin / finalPrice * 100) : 0;
  const expectedPrice = _hkIsoDraftExpectedPrice(rawSaleCost, referenceMargin, shipping);
  const hasFractionalSaleCost = rawSaleCost !== saleCost;
  const saleCostFormulaResult = hasFractionalSaleCost
    ? `${_hkIsoDraftNumber(rawSaleCost)}원 (표시는 ${_hkIsoDraftNumber(saleCost)}원으로 반올림)`
    : `${_hkIsoDraftNumber(saleCost)}원`;

  const addonText = fixedCostAddon ? ` + 접착 가공비 ${_hkNumberFormat.format(fixedCostAddon)}원` : '';
  const isBead = row.dataset.line === 'bead';
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-margin-per-mm'), isBead
    ? `적용 원가: ${_hkNumberFormat.format(marginPerMm)}원/mm\n기본 원가(원/㎡·mm) × 원장 면적 + 추가마진(공통 원가 설정 카드)이고 두께와 관계없이 같습니다.`
    : `적용 원가: ${_hkNumberFormat.format(marginPerMm)}원/mm\n구간 실제 원가 ${_hkNumberFormat.format(_hkIsoDraftBaseCost(thickness))}원/mm와 별개로 직접 입력한 값입니다(공통 원가 카드 ② 적용 원가 표).`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-sheet-cost'),
    `원가 = 적용 원가 ${_hkNumberFormat.format(marginPerMm)}원/mm × ${thickness}T${addonText}\n= ${_hkNumberFormat.format(sheetCost)}원`);
  _hkIsoDraftSetTooltip(row.children[4],
    `원본 엑셀에 기록된 판매가입니다.\n자동 계산값이 아니라 기존 기준값을 그대로 표시합니다.`);
  _hkIsoDraftSetTooltip(row.children[5],
    `판매사이즈 ${saleSize}\n원장 ${divisor}분할 × ${quantity}장 묶음`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-sale-cost'),
    `판매원가 = 원가 ${_hkNumberFormat.format(sheetCost)}원 ÷ ${divisor} × ${quantity}장\n= ${saleCostFormulaResult}`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-expected-price'),
    `예상판매가 = 참고마진 ${referenceMargin}%를 달성하는 최소 가격\n판매원가 ${saleCostFormulaResult}에서 수수료 6%, 부가세 10%${shipping ? `, 배송비 ${_hkNumberFormat.format(shipping)}원` : ''}를 차감한 순수마진율 기준\n100원 단위 올림 = ${_hkIsoDraftNumber(expectedPrice)}`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-price'),
    `판매가: ${_hkNumberFormat.format(finalPrice)}원\n예상판매가를 참고해 직접 정한 값입니다. 금액이나 연필 버튼을 누르면 이 행만 수정할 수 있습니다.`);
  if (finalPriceInput) finalPriceInput.title = row.querySelector('.hk-iso-draft-price').title;
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-margin'),
    `마진 = 최종 판매가 ${_hkNumberFormat.format(finalPrice)}원 - 판매원가 ${saleCostFormulaResult}\n= ${_hkIsoDraftNumber(rawMargin)}원${rawMargin !== margin ? ` → 반올림 ${_hkNumberFormat.format(margin)}원` : ''}`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-fee'),
    `판매수수료 = 최종 판매가 ${_hkNumberFormat.format(finalPrice)}원 × 6%\n= ${_hkNumberFormat.format(fee)}원`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-vat'),
    `부가세 = 최종 판매가 ${_hkNumberFormat.format(finalPrice)}원 × 10%\n= ${_hkNumberFormat.format(vat)}원`);
  const refShipping = _hkIsoDraftParseNumber(row.dataset.refShipping);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-shipping'), isBead
    ? (refShipping ? `참고용 배송비 ${_hkNumberFormat.format(refShipping)}원\n원본 엑셀과 같이 장당마진에서는 빼지 않습니다.` : '표시할 배송비가 없습니다.')
    : (shipping ? `판매 시 차감하는 배송비\n= ${_hkNumberFormat.format(shipping)}원` : '차감할 배송비가 없습니다.'));
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-net-margin'),
    `장당마진 = 마진 ${_hkIsoDraftNumber(rawMargin)}원 - 수수료 ${_hkNumberFormat.format(fee)}원 - 부가세 ${_hkNumberFormat.format(vat)}원${shipping ? ` - 배송비 ${_hkNumberFormat.format(shipping)}원` : ''}\n= ${_hkIsoDraftNumber(rawNetMargin)}원${rawNetMargin !== netMargin ? ` → 반올림 ${_hkNumberFormat.format(netMargin)}원` : ''}`);
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-rate'),
    `순수마진율(적용) = 장당마진 ${_hkNumberFormat.format(netMargin)}원 ÷ 최종 판매가 ${_hkNumberFormat.format(finalPrice)}원 × 100\n= ${rate}%\n직접 입력한 적용 원가 기준입니다.`);
  const actualRateCell = row.querySelector('.hk-iso-draft-rate-actual');
  if (actualRateCell) {
    const actual = _hkIsoDraftActualMargin(thickness, fixedCostAddon, saleSize, finalPrice, shipping);
    const actualNet = finalPrice - actual.saleCost - fee - vat - shipping;
    _hkIsoDraftSetTooltip(actualRateCell,
      `순수마진율(실제) = (최종 판매가 ${_hkNumberFormat.format(finalPrice)}원 - 실제 판매원가 ${_hkNumberFormat.format(Math.round(actual.saleCost))}원 - 수수료 ${_hkNumberFormat.format(fee)}원 - 부가세 ${_hkNumberFormat.format(vat)}원${shipping ? ` - 배송비 ${_hkNumberFormat.format(shipping)}원` : ''}) ÷ 최종 판매가\n= ${_hkNumberFormat.format(Math.round(actualNet))}원 → ${actual.rate}%\n실제 원가 ${_hkNumberFormat.format(_hkIsoDraftBaseCost(thickness))}원/mm 기준입니다.`);
  }
  _hkIsoDraftSetTooltip(row.querySelector('.hk-iso-draft-ref-margin'),
    `참고마진 ${referenceMargin}%\n예상판매가가 달성해야 하는 목표 순수마진율입니다.`);
}

function _hkIsoDraftRefreshAllTooltips() {
  document.querySelectorAll('.hk-iso-draft-table tbody tr').forEach(_hkIsoDraftUpdateRowTooltip);
}

function _hkIsoDraftExpectedPrice(saleCost, referenceMargin, shipping = 0) {
  if (!saleCost || referenceMargin == null || isNaN(referenceMargin)) return null;
  let price = Math.ceil(Number(saleCost) / 100) * 100;
  for (let i = 0; i < 5000; i++) {
    const margin = price - Number(saleCost);
    const fee = Math.round(price * 0.06);
    const vat = Math.round(price * 0.10);
    const netMargin = margin - fee - vat - Number(shipping || 0);
    const rate = price > 0 ? netMargin / price * 100 : 0;
    if (rate >= Number(referenceMargin)) return price;
    price += 100;
  }
  return price;
}

/* 실제 원가 기준 순수마진율 — 직접 입력한 적용 원가로 계산한 순수마진율과 따로 본다.
   실제 원가 = 구간 실제 원가 × 두께 + 접착 가공비. 반환: { saleCost, rate } */
function _hkIsoDraftActualMargin(thickness, fixedCostAddon, saleSize, price, shipping) {
  const divisor = _hkIsoDraftDivisor(saleSize);
  const quantity = Number(String(saleSize).split('-').pop()) || 1;
  const saleCost = (_hkIsoDraftBaseCost(thickness) * Number(thickness) + Number(fixedCostAddon || 0)) / divisor * quantity;
  if (!(price > 0)) return { saleCost, rate: 0 };
  const net = price - saleCost - Math.round(price * 0.06) - Math.round(price * 0.10) - Number(shipping || 0);
  return { saleCost, rate: Math.round(net / price * 100) };
}

function _hkIsoDraftBaseBand(thickness) {
  if (Number(thickness) <= 20) return 'thin';
  if (Number(thickness) <= 40) return 'mid_lo';
  if (Number(thickness) <= 180) return 'mid';
  return 'thick';
}

function _hkIsoDraftBaseCost(thickness) {
  const band = _hkIsoDraftBaseBand(thickness);
  const input = document.getElementById(`hkIsoDraftBaseCost-${band}`);
  return input ? _hkIsoDraftParseNumber(input.value) : HK_ISO_DRAFT_BASE_COSTS[band];
}

function _hkIsoDraftMarginCard() {
  const rangeRows = [
    { band:'thin', label:'10T ~ 20T' },
    { band:'mid_lo', label:'30T ~ 40T' },
    { band:'mid', label:'50T ~ 180T' },
    { band:'thick', label:'185T 이상' },
  ].map(({ band, label }) => `<tr>
    <td><span class="pricing-range-label">${label}</span></td>
    <td><input type="text" inputmode="numeric" id="hkIsoDraftBaseCost-${band}" class="pricing-input-field hk-iso-base-cost-input" value="${HK_ISO_DRAFT_BASE_COSTS[band]}" oninput="updateHkIsoDraftBaseCost('${band}',this)" onblur="formatHkIsoDraftPrice(this)"></td>
  </tr>`).join('');

  // 두께별 적용 원가 표 — 적용 원가는 직접 입력한다(updateHkIsoAppliedCost). 저장 형식은 그대로 '추가마진'(= 적용 − 실제)이다.
  const appliedRows = Object.keys(HK_ISO_DRAFT_EXTRA_MARGINS).map(thickness => {
    const base = _hkIsoDraftBaseCost(Number(thickness));
    const extra = Number(HK_ISO_DRAFT_EXTRA_MARGINS[thickness] || 0);
    return `<tr>
    <td><span class="pricing-range-label">${thickness}T</span></td>
    <td class="hk-iso-base-cost-preview" data-thickness="${thickness}">${_hkIsoDraftNumber(base)}</td>
    <td><input type="text" inputmode="numeric" class="pricing-input-field hk-iso-base-cost-input hk-iso-applied-cost-input" data-thickness="${thickness}" value="${base + extra}" oninput="updateHkIsoAppliedCost(${thickness},this)" onblur="formatHkIsoDraftPrice(this)"></td>
  </tr>`;
  }).join('');

  return `<div class="card pricing-cost-card hk-iso-draft-margin-card" data-draft-tab="shared">
    <div class="pricing-section-title">공통 원가·배송 설정 <span class="pricing-section-sub">— 두께구간 실제 원가 · 두께별 적용 원가 · 배송 정책</span></div>
    <div class="pricing-cost-footer hk-iso-shared-cost-controls">
      <div class="pricing-base-month-wrap">
        <label class="pricing-base-month-label" for="hkIsoBaseMonth">단가 기준 년월</label>
        <input type="month" id="hkIsoBaseMonth" class="pricing-input-field pricing-month-field" value="${HK_ISO_DRAFT_BASE_MONTH}" oninput="hkIsoSetBaseMonth(this.value)">
      </div>
      <button type="button" class="pricing-margin-edit-btn" onclick="openHkIsoAdhesiveModal()" title="접착식 원장 한 장마다 원가에 더하는 가공비를 수정합니다.">
        <i class="fa-solid fa-layer-group"></i> 접착 가공비
      </button>
      <button type="button" class="pricing-margin-edit-btn" onclick="toggleHkIsoShippingSection()" title="규격 그룹별 배송비·쿠폰·무료배송 정책을 수정합니다(일반·접착식·쿠팡 위너 전체).">
        <i class="fa-solid fa-truck-fast"></i> 배송 세부설정
      </button>
    </div>
    <div class="pricing-cost-card-inner">
      <div class="pricing-input-table-wrap">
        <div class="pricing-section-sub" style="margin-bottom:6px;font-weight:700;color:#334155;">① 실제 원가 <span style="font-weight:400;">— 매입 기준(마진율 '실제'의 기준)</span></div>
        <table class="pricing-cost-unified-table hk-iso-base-cost-table">
          <thead><tr><th>두께 구간</th><th>실제 원가<br><span class="pricing-th-tiny">원/mm</span></th></tr></thead>
          <tbody>${rangeRows}</tbody>
        </table>
      </div>
      <div class="pricing-input-table-wrap" style="margin-left:28px;">
        <div class="pricing-section-sub" style="margin-bottom:6px;font-weight:700;color:#334155;">② 적용 원가 <span style="font-weight:400;">— 직접 입력 · 판매원가와 '적용' 마진율의 기준</span></div>
        <table class="pricing-cost-unified-table hk-iso-base-cost-table">
          <thead><tr><th>두께</th><th>실제 원가<br><span class="pricing-th-tiny">원/mm</span></th><th>적용 원가<br><span class="pricing-th-tiny">원/mm</span></th></tr></thead>
          <tbody>${appliedRows}</tbody>
        </table>
      </div>
    </div>
  </div>`;
}

/* 실제 스마트스토어 등록 상품코드 — 규격·두께·수량으로 결정되는 값이라 여기서
   기계적으로 만들어낼 수 있다(2026-09-16, 사용자가 준 코드 목록과 대조 완료).
   패턴: (일반)Iso_ / (접착식)IsoA_ + 규격(430_430 등) + 두께 + 판매수량.
   1단계 기준단가표에는 안 보여주고(2026-09-16, 사용자 지시로 제거) 2단계
   배송비/실판매가 표에서만 쓴다. 쿠팡 위너는 실제로 IsoC_ 접두어를 쓰는 걸
   원본 엑셀에서 확인했다 — 2단계 쿠팡 위너 블록을 만들 때 반영할 것. */
function _hkIsoDraftProductCode(saleSize, thickness, isAdhesive, codePrefix) {
  const [sizePart, qtyPart] = String(saleSize).split('-');
  const sizeCode = sizePart.replace(/\*/g, '_');
  const prefix = codePrefix || (isAdhesive ? 'IsoA' : 'Iso');
  return `${prefix}_${sizeCode}_${thickness}_${qtyPart}`;
}

/* "무료배송 + 10% 네고"(schema 'free90', 스티로폼 쿠팡전용 900*1800 — 사용자 엑셀 2026-09-21) 계산.
   배송비 플러스 금액 = 판매가 + 실제배송비, 그 90%가 원장판매할인금액, 그 100원 미만이 단수정리,
   실판매가 = 90% 금액 − 단수정리(= 100원 단위 버림). 엑셀 13행 전부 이 식과 일치를 확인했다.
   정수만 쓴다(90%를 ×9÷10으로) — 소수 오차로 1원 어긋나는 걸 막는다. */
function _hkIsoFree90Parts(basePrice, actualShipping) {
  const plus = Math.round(Number(basePrice || 0) + Number(actualShipping || 0));
  const discounted = Math.round(plus * 9 / 10);
  const finalPrice = Math.floor(discounted / 100) * 100;
  return { plus, discounted, rounding: discounted - finalPrice, finalPrice };
}

/* 블록 행 하나의 실판매가 — schema별 공식이 다르다: per5(600x900류)는 항상 플러스 금액을 더하고,
   per1Coupon(900x1800류)은 무료배송 상품만 더하며, free90은 위의 10% 네고 식이다. */
function _hkIsoBlockRowFinalPrice(block, ship, basePrice) {
  if (block.schema === 'free90') return _hkIsoFree90Parts(basePrice, ship.actualShipping).finalPrice;
  const plusAmount = ship.plusAmount ?? 0;
  const applyPlus = block.schema === 'per1Coupon' ? !!block.isFreeShipping : true;
  return basePrice + (applyPlus ? plusAmount : 0);
}

/* 상품코드 칸 — 같은 옵션이 다른 코드로도 등록돼 있으면(js/pricing-hankook-bead.js의 별칭) 아래에 작게 함께 보여준다. */
function _hkIsoCodeCellInner(code) {
  const aliases = typeof window.hkBeadCodeAliasesFor === 'function' ? window.hkBeadCodeAliasesFor(code) : [];
  return aliases.length ? `${code}<small class="hk-iso-code-alias">= ${aliases.join(' · ')}</small>` : code;
}

/* 1단계 행에 대응하는 배송 정책을 상품코드 기준의 한 개 요약으로 만든다.
   기존 2단계의 계산 규칙은 그대로 유지하고 화면만 기준가격 표 안으로 합친다. */
function _hkIsoUnifiedShippingInfo(tabId, rowIndex, row, thickness, basePrice) {
  const block = HK_ISO_SHIPPING_BLOCKS.find(item => item.sourceAccordion === tabId);
  if (!block) {
    // 2단계 배송 블록이 아직 없는 그룹(스티로폼 등) — 코드는 그룹의 접두어(St/StA/Neo)로 만든다.
    const fallbackCode = _hkIsoDraftProductCode(row.saleSize, thickness, false, HK_ISO_CONNECTED_DRAFTS[tabId]?.codePrefix);
    return { code:fallbackCode, mode:'미설정', policy:'배송 설정 없음', adjustment:0, applyAdjustment:false, targetPrice:basePrice };
  }

  const ship = block.rows[rowIndex] || {};
  const code = ship.codeOverride || _hkIsoDraftProductCode(row.saleSize, thickness, block.isAdhesive, block.codePrefix);
  const adjustment = Number(ship.plusAmount || 0);
  if (block.schema === 'free90') {
    const parts = _hkIsoFree90Parts(basePrice, ship.actualShipping);
    return {
      code,
      mode: '무료배송 · 10% 네고',
      policy: `실제배송비 ${_hkIsoDraftNumber(ship.actualShipping || 0)}원 → 90% 적용`,
      adjustment: parts.finalPrice - basePrice,
      applyAdjustment: true,
      targetPrice: parts.finalPrice,
    };
  }
  if (block.schema === 'per1Coupon') {
    const applyAdjustment = !!block.isFreeShipping;
    const policy = block.isFreeShipping
      ? `실제배송비 ${_hkIsoDraftNumber(ship.actualShipping || 0)}원`
      : `별도 ${_hkIsoDraftNumber(ship.perUnitShipping || 0)}원 · ${ship.actualShippingText || '기준 미정'}`;
    return {
      code,
      mode: block.isFreeShipping ? '무료배송' : '유료배송',
      policy,
      adjustment,
      applyAdjustment,
      targetPrice: basePrice + (applyAdjustment ? adjustment : 0),
    };
  }

  const hasBase = ship.baseShipping !== null;
  const baseShipping = hasBase ? Number(ship.baseShipping ?? block.baseShipping5 ?? 0) : null;
  const actualShipping = Number(ship.actualShipping5 || 0);
  const isIncluded = baseShipping === 0 || !hasBase;
  return {
    code,
    mode: isIncluded ? '배송비 포함' : '배송 보정',
    policy: hasBase
      ? `${_hkIsoDraftNumber(baseShipping)} → ${_hkIsoDraftNumber(actualShipping)}원`
      : `실제배송비 ${_hkIsoDraftNumber(actualShipping)}원`,
    adjustment,
    applyAdjustment: true,
    targetPrice: basePrice + adjustment,
  };
}

function _hkIsoUnifiedShippingCells(info) {
  const adjustmentText = info.applyAdjustment
    ? `${info.adjustment > 0 ? '+' : ''}${_hkIsoDraftNumber(info.adjustment)}`
    : `참고 ${info.adjustment > 0 ? '+' : ''}${_hkIsoDraftNumber(info.adjustment)}`;
  return `<td class="hk-iso-unified-shipping" title="${info.policy} — 눌러서 배송 세부설정 열기" onclick="openHkIsoShippingFor(this)">
      <span class="hk-iso-shipping-mode">${info.mode}</span>
      <span class="hk-iso-shipping-policy">${info.policy}</span>
    </td>
    <td class="hk-iso-unified-adjustment${info.applyAdjustment ? '' : ' is-reference'}">${adjustmentText}</td>
    <td class="hk-iso-unified-target">${_hkIsoDraftNumber(info.targetPrice)}</td>`;
}

/* draft(선택): 스티로폼처럼 아이소핑크와 계산 규칙이 조금 다른 그룹의 옵션.
   line:'bead' → 행에 data-line/data-unit-key를 달아 아이소핑크의 공통 원가 갱신이 건드리지 않게 하고,
   isAdhesive → 접착식 여부를 명시, deductShipping:false → 배송비 칸은 참고용(장당마진에서 안 뺌),
   hideUnifiedShipping → 2단계 배송 연결 전이라 배송 정책·가격 조정·현재 판매가 열을 숨김. */
function _hkIsoDraftSalesTable(tabId, sourceRows, priceHeader, saleGroupLabel, fixedCostAddon = 0, draft = null) {
  const isAdhesive = draft && draft.isAdhesive != null ? !!draft.isAdhesive : Number(fixedCostAddon) > 0;
  const lineAttr = draft && draft.line ? ` data-line="${draft.line}" data-unit-key="${draft.unitKey || ''}"` : '';
  const showUnified = !(draft && draft.hideUnifiedShipping);
  const deductShipping = !(draft && draft.deductShipping === false);
  const shippingHeader = (draft && draft.shippingHeader) || '배송비';
  // 스티로폼 행(draft.line)은 원가 구조가 달라 실제 마진율 칸을 두지 않는다.
  const showActual = !(draft && draft.line);
  let currentThickness = null;
  let currentSheetCost = null;
  let currentMarginPerMm = null;
  const rows = sourceRows.map((row, rowIndex) => {
    const thicknessMatch = row.name.match(/(\d+)T/);
    if (thicknessMatch) {
      currentThickness = Number(thicknessMatch[1]);
      currentMarginPerMm = Number(row.unit);
      currentSheetCost = currentMarginPerMm * currentThickness + Number(fixedCostAddon);
    }
    const sizeGroup = row.saleSize.split('-')[0].replaceAll('*', 'x');
    const divisor = _hkIsoDraftDivisor(row.saleSize);
    const quantity = Number(row.saleSize.split('-').pop()) || 1;
    const rawSaleCost = currentSheetCost / divisor * quantity;
    const saleCost = Math.round(rawSaleCost);
    const calcShipping = deductShipping ? Number(row.shipping || 0) : 0;
    const expectedPrice = _hkIsoDraftExpectedPrice(rawSaleCost, row.refMargin, calcShipping);
    const shippingInfo = _hkIsoUnifiedShippingInfo(tabId, rowIndex, row, currentThickness, Number(row.price));
    return `<tr data-draft-tab="${tabId}" data-row-index="${rowIndex}" data-product-code="${shippingInfo.code}" data-thickness="${currentThickness}" data-size-group="${sizeGroup}" data-sale-cost="${saleCost}" data-sale-cost-raw="${rawSaleCost}" data-sheet-cost="${currentSheetCost}" data-fixed-cost-addon="${fixedCostAddon}" data-margin-per-mm="${currentMarginPerMm}" data-reference-margin="${row.refMargin}" data-sale-size="${row.saleSize}" data-shipping="${calcShipping}" data-ref-shipping="${row.shipping || 0}" data-shipping-adjustment="${shippingInfo.adjustment}" data-shipping-apply="${shippingInfo.applyAdjustment ? 1 : 0}" data-is-adhesive="${isAdhesive ? 1 : 0}"${row.sheetFollow ? ' data-sheet-follow="1"' : ''}${lineAttr}>
    <td class="hk-iso-draft-name">${row.name || '　'}</td>
    <td class="hk-iso-draft-margin-per-mm">${_hkIsoDraftNumber(row.unit)}</td>
    <td>${row.spec || '—'}</td>
    <td class="hk-iso-draft-sheet-cost">${_hkIsoDraftNumber(row.sheetCost)}</td>
    <td class="hk-iso-sheet-price-muted">${_hkIsoDraftNumber(row.sheetPrice)}</td>
    <td class="hk-iso-unified-size"><span>${row.saleSize}</span><small>${shippingInfo.code}</small></td>
    <td class="hk-iso-draft-sale-cost">${_hkIsoDraftNumber(saleCost)}</td>
    <td class="hk-iso-draft-expected-price">${_hkIsoDraftNumber(expectedPrice)}</td>
    <td class="hk-iso-draft-price">
      <div class="hk-iso-price-edit-wrap">
        <input type="text" inputmode="numeric" class="pricing-input-field hk-iso-final-price-input" value="${Number(row.price).toLocaleString()}" data-original-price="${Number(row.price)}" onclick="beginHkIsoRowPriceEdit(this)" oninput="recalcHkIsoDraftRow(this);updateHkIsoPriceHistory(this)" onblur="finishHkIsoRowPriceEdit(this)" onkeydown="handleHkIsoRowPriceKey(event,this)" readonly>
        <button type="button" class="hk-iso-row-price-edit-btn" onclick="beginHkIsoRowPriceEdit(this)" title="이 판매가만 수정"><i class="fa-solid fa-pen"></i></button>
      </div>
      <div class="hk-iso-price-history" hidden>변경 전 <span>${Number(row.price).toLocaleString()}원</span><button type="button" onclick="revertHkIsoRowPrice(this)" title="변경 전 판매가로 되돌리기"><i class="fa-solid fa-rotate-left"></i></button></div>
    </td>
    ${showUnified ? _hkIsoUnifiedShippingCells(shippingInfo) : ''}
    <td class="hk-iso-draft-margin">${_hkIsoDraftNumber(row.margin)}</td>
    <td class="hk-iso-draft-fee">${_hkIsoDraftNumber(row.fee)}</td>
    <td class="hk-iso-draft-vat">${_hkIsoDraftNumber(row.vat)}</td>
    <td class="hk-iso-draft-shipping${deductShipping ? '' : ' hk-iso-ref-only'}">${row.shipping ? _hkIsoDraftNumber(row.shipping) : '—'}</td>
    <td class="hk-iso-draft-net-margin">${_hkIsoDraftNumber(row.netMargin)}</td>
    <td class="hk-iso-draft-rate">${_hkIsoDraftNumber(row.rate, '%')}</td>
    ${showActual ? `<td class="hk-iso-draft-rate-actual">${_hkIsoDraftNumber(_hkIsoDraftActualMargin(currentThickness, fixedCostAddon, row.saleSize, Number(row.price), calcShipping).rate, '%')}</td>` : ''}
    <td class="hk-iso-draft-ref-margin">${_hkIsoDraftNumber(row.refMargin, '%')}</td>
  </tr>`;
  }).join('');

  return `<div class="pricing-table-scroll">
    <table class="pricing-table hk-iso-draft-table">
      <thead>
        <tr>
          <th rowspan="2" class="hk-iso-head-base">KS정품</th>
          <th class="hk-iso-head-base">적용원가</th>
          <th rowspan="2" class="hk-iso-head-base">규 격</th>
          <th class="hk-iso-head-base">원가</th>
          <th rowspan="2" class="hk-iso-head-base hk-iso-sheet-price-muted-head">${priceHeader}</th>
          <th rowspan="2" class="hk-iso-head-size">판매사이즈</th>
          <th rowspan="2" class="hk-iso-head-base">판매원가</th>
          <th colspan="2" class="hk-iso-head-sale-price">${saleGroupLabel}</th>
          ${showUnified ? `<th rowspan="2" class="hk-iso-head-shipping">배송 정책</th>
          <th rowspan="2" class="hk-iso-head-shipping">가격 조정</th>
          <th rowspan="2" class="hk-iso-head-target">현재 판매가</th>` : ''}
          <th class="hk-iso-head-margin">마진</th>
          <th rowspan="2" class="hk-iso-head-margin">판매수수료 6%</th>
          <th rowspan="2" class="hk-iso-head-margin">부가세<br>10%</th>
          <th rowspan="2" class="hk-iso-head-margin">${shippingHeader}</th>
          <th rowspan="2" class="hk-iso-head-margin">장당마진</th>
          <th rowspan="2" class="hk-iso-head-rate">${showActual ? '순수마진율<br>(적용)' : '순수마진율'}</th>
          ${showActual ? '<th rowspan="2" class="hk-iso-head-rate">순수마진율<br>(실제)</th>' : ''}
          <th rowspan="2" class="hk-iso-ref-margin-head">참고마진</th>
        </tr>
        <tr class="hk-iso-draft-unit-row">
          <th class="hk-iso-head-base">원/mm</th><th class="hk-iso-head-base">원</th><th class="hk-iso-head-sale-price">예상판매가</th><th class="hk-iso-head-sale-price">판매가</th><th class="hk-iso-head-margin">원</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

/* 아코디언 섹션 하나(머리글 + 접었다 펴는 표 영역) */
function _hkIsoAccordionSectionHtml(acc, isOpen) {
  const draft = HK_ISO_CONNECTED_DRAFTS[acc.id];
  const count = draft ? draft.rows.length : 0;
  const bodyHtml = draft
    ? _hkIsoDraftSalesTable(acc.id, draft.rows, draft.priceHeader, draft.saleGroupLabel, draft.fixedCostAddon, draft)
    : `<div class="pricing-coming-soon">
        <i class="fa-solid fa-table-list"></i>
        <p>${acc.label}</p>
        <span>구조 연결 전</span>
      </div>`;
  return `<div class="hk-iso-accordion${isOpen ? ' open' : ''}" id="hkIsoAcc-${acc.id}">
    <div class="hk-iso-accordion-head">
      <span class="hk-iso-accordion-title">${acc.label}${acc.sub ? `<span class="hk-iso-accordion-sub">${acc.sub}</span>` : ''}</span>
      <span class="hk-iso-accordion-count">기준단가 ${count}개</span>
      <button type="button" class="hk-iso-accordion-toggle" onclick="toggleHkIsoAccordion('${acc.id}')" title="펼치기 / 접기" aria-label="${acc.label} 펼치기 또는 접기"><i class="fa-solid fa-chevron-down hk-iso-accordion-chevron"></i></button>
    </div>
    <div class="hk-iso-accordion-body">${bodyHtml}</div>
  </div>`;
}

function _hkIsoRefreshUnifiedRowElement(row) {
  if (!row) return;
  const tabId = row.dataset.draftTab;
  const rowIndex = Number(row.dataset.rowIndex);
  const sourceRow = HK_ISO_CONNECTED_DRAFTS[tabId]?.rows?.[rowIndex];
  const basePrice = _hkIsoDraftParseNumber(row.querySelector('.hk-iso-final-price-input')?.value);
  if (!sourceRow) return;
  const info = _hkIsoUnifiedShippingInfo(tabId, rowIndex, sourceRow, Number(row.dataset.thickness), basePrice);
  row.dataset.productCode = info.code;
  row.dataset.shippingAdjustment = info.adjustment;
  row.dataset.shippingApply = info.applyAdjustment ? '1' : '0';
  const shippingCell = row.querySelector('.hk-iso-unified-shipping');
  if (shippingCell) {
    shippingCell.title = `${info.policy} — 눌러서 배송 세부설정 열기`;
    shippingCell.querySelector('.hk-iso-shipping-mode').textContent = info.mode;
    shippingCell.querySelector('.hk-iso-shipping-policy').textContent = info.policy;
  }
  const adjustmentCell = row.querySelector('.hk-iso-unified-adjustment');
  if (adjustmentCell) {
    adjustmentCell.classList.toggle('is-reference', !info.applyAdjustment);
    adjustmentCell.textContent = info.applyAdjustment
      ? `${info.adjustment > 0 ? '+' : ''}${_hkIsoDraftNumber(info.adjustment)}`
      : `참고 ${info.adjustment > 0 ? '+' : ''}${_hkIsoDraftNumber(info.adjustment)}`;
  }
  const targetCell = row.querySelector('.hk-iso-unified-target');
  if (targetCell) targetCell.textContent = _hkIsoDraftNumber(info.targetPrice);
}

function _hkIsoSyncUnifiedShippingRow(sourceAccordion, rowIndex) {
  const row = document.querySelector(`#hkIsoAcc-${sourceAccordion} tr[data-row-index="${rowIndex}"]`);
  _hkIsoRefreshUnifiedRowElement(row);
  const listingSection = document.getElementById('hkChannelListingSection');
  if (listingSection && !listingSection.hidden && typeof window._hkRefreshChannelListing === 'function') {
    window._hkRefreshChannelListing();
  }
}

