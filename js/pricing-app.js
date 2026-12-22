// pricing-app.js — 앱 가격 탭·앱 공지
// 2026-12-22 pricing.js를 나눔. 로드 순서를 지켜야 한다: pricing.js → pricing-save.js → pricing-tabs.js → pricing-moeum-excel.js → pricing-app.js
/* ═══════════════════════════════════════════════════════════════
   앱 가격 탭
   - 연동 상품: 단가표 realPrice 자동 표시 (읽기전용)
   - 직접 입력: 열반사단열재, 접착식 단열벽지
═══════════════════════════════════════════════════════════════ */

/* 앱 가격 탭 내부 서브탭 상태 */
let _appPriceSubTab = 'isopink';

/* 직접 입력 상품 데이터 (id 기반) */
const APP_MANUAL_PRODUCTS = {
  reflective: {
    label: '열반사단열재',
    items: [
      { id: 601, name: '고급형 비접착',  spec: '1M×40M', thickness: 5,  unit: '롤' },
      { id: 603, name: '고급형 비접착',  spec: '1M×20M', thickness: 10, unit: '롤' },
      { id: 605, name: '고급형 비접착',  spec: '1M×10M', thickness: 20, unit: '롤' },
      { id: 602, name: '고급형 한쪽접착', spec: '1M×40M', thickness: 5,  unit: '롤' },
      { id: 604, name: '고급형 한쪽접착', spec: '1M×20M', thickness: 10, unit: '롤' },
      { id: 606, name: '고급형 한쪽접착', spec: '1M×10M', thickness: 20, unit: '롤' },
    ]
  },
  wallpaper: {
    label: '접착식 단열벽지',
    items: [
      { id: 607, name: '고급형',   spec: '1M×20M', thickness: 5, unit: '롤' },
      { id: 608, name: '3D실크형', spec: '1M×20M', thickness: 5, unit: '롤' },
    ]
  },
  pufoam: {
    label: '이액형 폴리우레탄폼',
    items: [
      { id: 701, sub1: '경질', name: '타이거폼 2K', unit: '세트' },
      { id: 702, sub1: '경질', name: '라이트폼',    unit: '세트' },
      { id: 703, sub1: '연질', name: '타이거폼 2K', unit: '세트' },
      { id: 704, sub1: '연질', name: '라이트폼',    unit: '세트' },
    ]
  }
};

/* 열반사·단열벽지·PU폼 앱 가격 — 단가표를 자동으로 따른다(2026-11-26, 예전엔 직접 입력이었다). 앱 DB id → 단가표 상품코드.
   · 열반사: 에너가드론 단가표(js/pricing-eguardron.js의 새 가격 next)
   · 단열벽지·PU폼: 한국단열 단가표의 저장된 판매가. 벽지 "고급형"은 고급형1·2 중 저렴한 고급형1(사용자 결정).
   DB 반영은 다른 자동 상품처럼 이력의 "실제 적용" 또는 앱 가격 화면의 [앱에 저장]을 눌러야 된다. */
const APP_REFLECTIVE_EGR_CODES = {
  601: 'EG_5_40_DN', 602: 'EG_5_40_DA',
  603: 'EG_10_20_DN', 604: 'EG_10_20_DA',
  605: 'EG_20_10_DN', 606: 'EG_20_10_DA',
};
const APP_HK_WALLPAPER_CODES = { 607: 'WP_P1_5_20', 608: 'WP_SK_5_20' };
const APP_HK_SUB_CODES = { 701: 'T_2K_H', 702: 'TW_LF_H', 703: 'T_2K_S', 704: 'TW_LF_S' };

/* 한국단열 단가표를 불러오고, 앱에 써도 되는 상태인지 돌려준다. 못 불러왔거나(코드 기본값) 저장 안 한 수정이 있으면 쓰지 않는다. */
function _appHkUsable() {
  return typeof _hkDb !== 'undefined' && _hkDb.loaded && _hkDb.hasSavedData && !_hkDb.dirty;
}
async function _appHkReady() {
  if (typeof _hkDb === 'undefined' || typeof window.hkDbLoad !== 'function') return false;
  if (!_hkDb.loaded && !_hkDb.loading) await window.hkDbLoad();
  for (let i = 0; _hkDb.loading && i < 150; i++) await new Promise(resolve => setTimeout(resolve, 200));
  return _appHkUsable();
}

function _appLinkedPrice(id) {
  if (APP_REFLECTIVE_EGR_CODES[id]) {
    if (typeof EGR_PRODUCTS === 'undefined') return null;
    const item = EGR_PRODUCTS.flatMap(block => block.items).find(i => i.code === APP_REFLECTIVE_EGR_CODES[id]);
    return item?.next || null;
  }
  if (!_appHkUsable()) return null;
  if (APP_HK_WALLPAPER_CODES[id]) return window.hkWallpaperPriceByCode?.(APP_HK_WALLPAPER_CODES[id]) || null;
  if (APP_HK_SUB_CODES[id]) return window.hkSubPriceByCode?.(APP_HK_SUB_CODES[id]) || null;
  return null;
}

function _appLinkedIds() {
  return [APP_REFLECTIVE_EGR_CODES, APP_HK_WALLPAPER_CODES, APP_HK_SUB_CODES].flatMap(map => Object.keys(map).map(Number));
}

/* 앱 가격 탭 서브탭 목록 */
const APP_PRICE_SUBTABS = [
  { id: 'isopink',    label: '아이소핑크' },
  { id: 'bead',       label: '비드법단열재' },
  { id: 'pu',         label: '경질우레탄' },
  { id: 'pf',         label: 'PF보드' },
  { id: 'fr',         label: '미네랄울 불연' },
  { id: 'drainboard', label: '경질배수판' },
  { id: 'reflective', label: '열반사단열재' },
  { id: 'wallpaper',  label: '접착식 단열벽지' },
  { id: 'pufoam',     label: '이액형 PU폼' },
];

/* 앱 가격 탭 초기화 */
async function initAppPriceTab() {
  const wrap = document.getElementById('pricing-tab-app');
  if (!wrap) return;

  // 로딩
  wrap.innerHTML = `<div style="padding:40px;text-align:center;color:#94a3b8;">
    <i class="fa-solid fa-spinner fa-spin"></i> 가격 데이터 불러오는 중...
  </div>`;

  await _appHkReady(); // 단열벽지·PU폼이 따라가는 한국단열 단가표

  // 앱에 지금 들어 있는 가격("앱 반영 전" 표시용)
  let manualPrices = {};
  if (typeof supabaseClient !== 'undefined') {
    const allIds = [
      ...APP_MANUAL_PRODUCTS.reflective.items.map(i => i.id),
      ...APP_MANUAL_PRODUCTS.wallpaper.items.map(i => i.id),
      ...APP_MANUAL_PRODUCTS.pufoam.items.map(i => i.id),
    ];
    const { data } = await supabaseClient
      .from('app_product_prices')
      .select('id, price')
      .in('id', allIds);
    if (data) data.forEach(r => { manualPrices[r.id] = r.price; });
  }

  // 서브탭 버튼 — 에너가드탭의 단열재 종류 탭(.pricing-tab)과 같은 스타일로 통일(2026-08-18)
  const tabBtns = APP_PRICE_SUBTABS.map(t =>
    `<button class="pricing-tab${t.id === _appPriceSubTab ? ' active' : ''}"
      onclick="switchAppPriceSubTab('${t.id}',this)">${t.label}</button>`
  ).join('');

  // 공지 데이터 로드
  let existingNotices = [];
  if (typeof supabaseClient !== 'undefined') {
    const { data: nData } = await supabaseClient
      .from('app_notices')
      .select('*')
      .order('created_at', { ascending: false });
    if (nData) existingNotices = nData;
  }
  window._appNotices = existingNotices;

  wrap.innerHTML = `
    <!-- 카테고리 탭 — 에너가드탭의 .pricing-tabs-bar와 같은 별도 카드로 분리(2026-08-18,
         이전엔 앱 판매가 현황 카드 안에 붙어있었음) -->
    <div class="pricing-tabs-bar">
      <div class="pricing-tabs" id="appPriceSubtabBar">${tabBtns}</div>
    </div>

    <div class="card pricing-result-card">
      <div class="pricing-result-header">
        <div class="pricing-result-title">앱 판매가 현황<span class="pricing-spec-badge">단가표 자동 연동</span></div>
      </div>
      <div class="pricing-table-scroll" id="app-price-content"></div>
    </div>

    <!-- ── 공지 관리 섹션 ── -->
    <div class="card pricing-cost-card app-notice-section">
      <div class="app-notice-section-title">
        <i class="fa-solid fa-bell" style="color:#e85d2f;"></i> 앱 공지사항 관리
      </div>

      <div class="app-notice-form">
        <div class="app-notice-form-row">
          <label class="app-notice-label">제목 <span style="color:#e85d2f;">*</span></label>
          <input type="text" id="noticeInputTitle" class="app-notice-input"
            placeholder="예: 2026년 6월 단가가 업데이트 되었습니다">
        </div>
        <div class="app-notice-form-row">
          <label class="app-notice-label">내용 <span style="color:#e85d2f;">*</span></label>
          <textarea id="noticeInputContent" class="app-notice-textarea"
            placeholder="공지 내용을 입력하세요."></textarea>
        </div>
        <div class="app-notice-form-row" style="display:flex;gap:12px;align-items:flex-end;">
          <div style="flex:1;">
            <label class="app-notice-label">만료일 <span style="color:#94a3b8;font-weight:400;">(비워두면 상시 표시)</span></label>
            <input type="date" id="noticeInputExpires" class="app-notice-input">
          </div>
          <label style="display:flex;align-items:center;gap:6px;padding-bottom:10px;cursor:pointer;white-space:nowrap;font-size:13px;font-weight:600;color:#e85d2f;">
            <input type="checkbox" id="noticeInputImportant" style="width:16px;height:16px;accent-color:#e85d2f;cursor:pointer;">
            📌 중요공지
          </label>
          <button class="btn-notice-add" onclick="addAppNotice()">
            <i class="fa-solid fa-plus"></i> 공지 등록
          </button>
        </div>
      </div>

      <div class="app-notice-list-title">등록된 공지</div>
      <div id="appNoticeList"></div>
    </div>
  `;

  // 현재 서브탭 렌더
  window._appManualPrices = manualPrices;
  renderAppPriceSubTab(_appPriceSubTab);
  renderAppNoticeList();
}

/* 서브탭 전환 */
window.switchAppPriceSubTab = function(tabId, el) {
  _appPriceSubTab = tabId;
  document.querySelectorAll('#appPriceSubtabBar .pricing-tab').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  renderAppPriceSubTab(tabId);
};

/* 서브탭 콘텐츠 렌더 */
function renderAppPriceSubTab(tabId) {
  const content = document.getElementById('app-price-content');
  if (!content) return;

  if (tabId === 'reflective' || tabId === 'wallpaper' || tabId === 'pufoam') {
    content.innerHTML = buildLinkedPriceTable(tabId);
    return;
  }
  content.innerHTML = buildAutoPriceTable(tabId);
}

/* 자동 연동 가격 테이블 (읽기전용) */
function buildAutoPriceTable(tabId) {
  const fmt = v => v ? v.toLocaleString() + '원' : '—';
  let rows = '';

  if (tabId === 'isopink') {
    // 2026-09-08 1호 신설(10T~300T 전 구간) 이전엔 두께 하나에 상품이 하나뿐이라
    // (10·20T=1호 전용, 30T 이상=특호 전용) _isoCalcRow(t) 하나로 계산해도 맞았다.
    // 지금은 30T~300T 구간에 1호·특호가 각자 다른 원가/마진 필드로 독립 존재하는데
    // 이 표는 여전히 두께당 한 줄만 만들고 30T 이상은 전부 "특호"로만 찍어서, 1호가
    // 앱가격엔 10·20T만 있고 30T 이상은 아예 안 보이던 버그였다(사용자 발견,
    // 2026-09-16) — ISOPINK_GRADES 두 등급을 각자의 실제 계산 함수(_isoGradeRealPrice,
    // 단가표·스마트스토어 export와 동일 소스)로 따로 돌려서 등급별 줄을 전부 만든다.
    ISOPINK_GRADES.forEach(grade => {
      grade.rows.forEach(t => {
        const price = _isoGradeRealPrice(grade, t);
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">아이소핑크 압출법단열재</td>
          <td style="text-align:center;">${grade.sub}</td><td style="text-align:center;">900×1800</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(price)}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    });
  }

  else if (tabId === 'bead') {
    const BEAD_CODE_MAP = {
      'iiia2': { name: '비드법단열재 1종', sub: '1호' },
      'iia1':  { name: '비드법단열재 1종', sub: '2호' },
      'ia1':   { name: '비드법단열재 1종', sub: '3호' },
      'iiib':  { name: '비드법단열재 2종', sub: '1호' },
      'iia2':  { name: '비드법단열재 2종', sub: '2호' },
      'ia2':   { name: '비드법단열재 2종', sub: '3호' },
    };
    BEAD_GRADES.forEach(grade => {
      const info = BEAD_CODE_MAP[grade.id];
      if (!info) return;
      BEAD_ROWS.forEach(t => {
        const costId = _getCostId('bead', grade, t);
        const cost = costId ? fieldVal(costId) : 0;
        const margin = _getMargin('bead', grade, t);
        const r = cost ? calcSheetRow(cost, margin, t, grade.area) : null;
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">${info.name}</td>
          <td style="text-align:center;">${info.sub}</td><td style="text-align:center;">900×1800</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(r?.realPrice)}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    });
    // 준불연 비드법 — 앱 DB에 있는데 이 표에만 없었다(2026-12-04 사용자 발견). 규격별 등급(ib_06=600×1200, ib_09=900×1800),
    // 50T부터. 앱 동기화(syncAppProductPrices)와 같이 고정가(오버라이드)까지 반영한 _beadRealPrice로 계산한다.
    [['ib_06', '600×1200'], ['ib_09', '900×1800']].forEach(([gid, spec]) => {
      const grade = BEAD_GRADES.find(g => g.id === gid);
      if (!grade) return;
      _rowsOf('bead', grade).forEach(t => {
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">준불연 비드법단열재</td>
          <td style="text-align:center;">—</td><td style="text-align:center;">${spec}</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(_beadRealPrice(grade, t))}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    });
  }

  else if (tabId === 'pu') {
    const PU_NAME_MAP = {
      'ic':    { name: '경질우레탄보드', sub: '1종 3호' },
      'iiia':  { name: '경질우레탄보드', sub: '2종 1호' },
      'iia':   { name: '경질우레탄보드', sub: '2종 2호' },
      'id_in': { name: '준불연 경질우레탄보드', sub: '준불연' },
    };
    PU_GRADES.forEach(grade => {
      const info = PU_NAME_MAP[grade.id];
      if (!info) return;
      grade.rows.forEach(t => {
        const costId = _getCostId('pu', grade, t);
        const cost = costId ? fieldVal(costId) : 0;
        const margin = _getMargin('pu', grade, t);
        const tEff = grade.tFactor ?? t;
        const r = cost ? calcSheetRow(cost, margin, tEff, grade.area) : null;
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">${info.name}</td>
          <td style="text-align:center;">${info.sub}</td><td style="text-align:center;">1000×2000</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(r?.realPrice)}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    });
  }

  else if (tabId === 'pf') {
    const PF_NAME_MAP = {
      'lxo_s': { name: '준불연 PF보드', sub1: 'LX하우시스', sub2: '심재준불연', spec: '600×1200' },
      'lxo_l': { name: '준불연 PF보드', sub1: 'LX하우시스', sub2: '심재준불연', spec: '1200×2000' },
      'lxi_s': { name: '준불연 PF보드', sub1: 'LX하우시스', sub2: '준불연',    spec: '600×1200' },
      'lxi_l': { name: '준불연 PF보드', sub1: 'LX하우시스', sub2: '준불연',    spec: '1200×2000' },
      'kdo_s': { name: '준불연 PF보드', sub1: '국내산',     sub2: '심재준불연', spec: '600×1200' },
      'kdo_l': { name: '준불연 PF보드', sub1: '국내산',     sub2: '심재준불연', spec: '1200×2000' },
      'kdi_s': { name: '준불연 PF보드', sub1: '국내산',     sub2: '준불연',    spec: '600×1200' },
      'kdi_l': { name: '준불연 PF보드', sub1: '국내산',     sub2: '준불연',    spec: '1200×2000' },
      'imo_l': { name: '준불연 PF보드', sub1: '수입산',     sub2: '심재준불연', spec: '1000×1200' },
      'imi_l': { name: '준불연 PF보드', sub1: '수입산',     sub2: '준불연',    spec: '1000×1200' },
    };
    PF_GRADES.forEach(grade => {
      const info = PF_NAME_MAP[grade.id];
      if (!info) return;
      PF_ROWS.forEach(t => {
        const cost = fieldVal(grade.costId);
        const margin = _getMargin('pf', grade, t);
        const r = cost ? calcSheetRow(cost, margin, t, grade.area) : null;
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">${info.name}</td>
          <td style="text-align:center;">${info.sub1} ${info.sub2}</td><td style="text-align:center;">${info.spec}</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(r?.realPrice)}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    });
  }

  else if (tabId === 'fr') {
    const frBul = FR_GRADES.find(g => g.id === 'fr_bul');
    if (frBul) {
      frBul.rows.forEach(t => {
        const costId = _getCostId('fr', frBul, t);
        const cost = costId ? fieldVal(costId) : 0;
        const margin = _getMargin('fr', frBul, t);
        const r = cost ? calcFrSheetRow(cost, margin, frBul.area) : null;
        rows += `<tr>
          <td style="text-align:left;font-weight:600;">미네랄울 불연단열재</td>
          <td style="text-align:center;">—</td><td style="text-align:center;">1000×1200</td><td class="td-thick">${t}T</td>
          <td class="td-highlight">${fmt(r?.realPrice)}</td><td style="text-align:center;">장</td>
        </tr>`;
      });
    }
  }

  /* 경질배수판(2026-11-17) — 값은 js/pricing-drainboard.js가 단가표를 그릴 때 window.DRAINBOARD_PRICES로 내놓는다 */
  else if (tabId === 'drainboard') {
    (window.DRAINBOARD_PRICES || []).forEach(p => {
      rows += `<tr>
        <td style="text-align:left;font-weight:600;">경질배수판</td>
        <td style="text-align:center;">2종 2호 사양</td><td style="text-align:center;">1000×2000</td><td class="td-thick">${p.thickness}T</td>
        <td class="td-highlight">${fmt(p.price)}</td><td style="text-align:center;">장</td>
      </tr>`;
    });
  }

  return `
    <table class="pricing-table">
      <thead><tr>
        <th style="text-align:left;">상품명</th>
        <th>등급</th><th>규격</th><th>두께</th>
        <th class="pricing-col-highlight">앱 판매가</th>
        <th>단위</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/* 열반사·단열벽지·PU폼 가격 테이블 — 단가표 자동 연동(읽기전용). 앱 DB 값이 다르면 "앱 반영 전"으로 알려준다. */
function buildLinkedPriceTable(tabId) {
  const product = APP_MANUAL_PRODUCTS[tabId];
  const savedPrices = window._appManualPrices || {};
  const source = tabId === 'reflective' ? '에너가드론 단가표 연동' : '한국단열 단가표 연동';
  const badge = `<span class="pricing-spec-badge" style="vertical-align:middle;font-size:10px;">${source}</span>`;
  const warn = tabId !== 'reflective' && !_appHkUsable()
    ? `<div style="padding:12px 16px;color:#dc2626;font-size:12px;font-weight:600;">${
        typeof _hkDb !== 'undefined' && _hkDb.dirty
          ? '한국단열 단가표에 저장 안 한 수정이 있습니다. 단가표를 저장한 뒤 다시 열어 주세요.'
          : '한국단열 단가표의 저장값을 불러오지 못했습니다. 새로고침 후 다시 열어 주세요.'}</div>` : '';
  const priceCell = item => {
    const price = _appLinkedPrice(item.id);
    const saved = savedPrices[item.id];
    const pending = price && saved != null && Number(saved) !== price
      ? `<div style="font-size:11px;font-weight:500;color:#dc2626;margin-top:3px;">앱 반영 전 (앱: ${Number(saved).toLocaleString()}원)</div>` : '';
    return `<td class="td-highlight">${price ? price.toLocaleString() + '원' : '—'}${pending}</td>`;
  };

  if (tabId === 'pufoam') {
    const rows = product.items.map(item => `<tr>
        <td style="text-align:center;font-weight:600;">${item.sub1}</td>
        <td style="text-align:center;">${item.name}</td>
        ${priceCell(item)}
        <td style="text-align:center;">${item.unit}</td>
      </tr>`).join('');
    return `${warn}
      <table class="pricing-table">
        <thead><tr>
          <th>종류 ${badge}</th>
          <th>브랜드</th>
          <th class="pricing-col-highlight">앱 판매가</th>
          <th>단위</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  const rows = product.items.map(item => `<tr>
      <td style="text-align:left;font-weight:600;">${item.name}</td>
      <td style="text-align:center;">${item.spec}</td>
      <td class="td-thick">${item.thickness}T</td>
      ${priceCell(item)}
      <td style="text-align:center;">${item.unit}</td>
    </tr>`).join('');
  return `${warn}
    <table class="pricing-table">
      <thead><tr>
        <th style="text-align:left;">종류 ${badge}</th>
        <th>규격</th><th>두께</th>
        <th class="pricing-col-highlight">앱 판매가</th>
        <th>단위</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/* [앱에 저장] — 연동 상품 전부를 단가표 값으로 앱 DB에 쓴다 */
window.saveAppManualPrices = async function() {
  if (typeof supabaseClient === 'undefined') return;

  const statusEl = document.getElementById('appPriceSaveStatus');
  if (statusEl) statusEl.textContent = '저장 중...';

  const hkReady = await _appHkReady();
  let successCount = 0, failCount = 0;

  await Promise.all(_appLinkedIds().map(async id => {
    const val = _appLinkedPrice(id);
    if (!val || val <= 0) return;

    const { error } = await supabaseClient
      .from('app_product_prices')
      .update({ price: val })
      .eq('id', id);

    if (error) failCount++;
    else {
      successCount++;
      if (window._appManualPrices) window._appManualPrices[id] = val;
    }
  }));

  renderAppPriceSubTab(_appPriceSubTab); // "앱 반영 전" 표시 갱신
  if (!hkReady && typeof showToast === 'function') {
    showToast('단열벽지·PU폼은 저장하지 않았습니다 — 한국단열 단가표를 저장하거나 다시 불러온 뒤 눌러 주세요.', 'warning');
  }
  const now = new Date().toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  if (statusEl) {
    statusEl.textContent = failCount > 0
      ? `일부 실패 (성공 ${successCount}건, 실패 ${failCount}건)`
      : `저장 완료: ${now}`;
  }
  if (typeof showToast === 'function') {
    showToast(failCount > 0 ? `일부 저장 실패 (${failCount}건)` : `앱 가격 저장 완료 (${successCount}건)`, failCount > 0 ? 'error' : 'success');
  }
};

/* ═══════════════════════════════════════════════════════════════
   앱 공지 관리
═══════════════════════════════════════════════════════════════ */

function renderAppNoticeList() {
  const el = document.getElementById('appNoticeList');
  if (!el) return;
  const notices = window._appNotices || [];
  if (!notices.length) {
    el.innerHTML = '<div class="app-notice-empty">등록된 공지가 없습니다.</div>';
    return;
  }
  el.innerHTML = notices.map(n => {
    const date = new Date(n.created_at).toLocaleDateString('ko-KR', { year:'numeric', month:'long', day:'numeric' });
    const expires = n.expires_at
      ? `· 만료: ${new Date(n.expires_at).toLocaleDateString('ko-KR')}`
      : '· 상시 표시';
    const isActive = n.is_active;
    const isImportant = !!n.is_important;
    const borderStyle = isImportant ? 'border-left:3px solid #e85d2f;' : '';
    return `
      <div class="app-notice-item${isActive ? '' : ' inactive'}" style="${borderStyle}">
        <div class="app-notice-item-header">
          <span class="app-notice-item-badge${isActive ? '' : ' off'}">${isActive ? '게시중' : '비활성'}</span>
          ${isImportant ? '<span style="font-size:11px;font-weight:700;color:#e85d2f;background:#fff1ec;padding:2px 7px;border-radius:4px;margin-right:4px;">📌 중요</span>' : ''}
          <span class="app-notice-item-title">${escapeAdminHtml(n.title)}</span>
          <div class="app-notice-item-actions">
            <button class="btn-notice-toggle" onclick="toggleImportantNotice(${n.id}, ${isImportant})" title="${isImportant ? '중요 해제' : '중요 설정'}" style="color:${isImportant ? '#e85d2f' : '#94a3b8'};">
              <i class="fa-solid fa-thumbtack"></i>
            </button>
            <button class="btn-notice-toggle" onclick="toggleAppNotice(${n.id}, ${isActive})" title="${isActive ? '비활성화' : '활성화'}">
              <i class="fa-solid fa-${isActive ? 'eye-slash' : 'eye'}"></i>
            </button>
            <button class="btn-notice-del" onclick="deleteAppNotice(${n.id})" title="삭제">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
        <div class="app-notice-item-content">${escapeAdminHtml(n.content)}</div>
        <div class="app-notice-item-meta">${escapeAdminHtml(date)} ${escapeAdminHtml(expires)}</div>
      </div>`;
  }).join('');
}

window.addAppNotice = async function() {
  const title   = document.getElementById('noticeInputTitle')?.value.trim();
  const content = document.getElementById('noticeInputContent')?.value.trim();
  const expires = document.getElementById('noticeInputExpires')?.value;

  if (!title)   { if(typeof showToast==='function') showToast('제목을 입력해주세요.', 'error'); return; }
  if (!content) { if(typeof showToast==='function') showToast('내용을 입력해주세요.', 'error'); return; }
  if (!supabaseClient) return;

  const btn = document.querySelector('.btn-notice-add');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }

  const isImportant = document.getElementById('noticeInputImportant')?.checked || false;

  const payload = {
    title,
    content,
    is_active: true,
    is_important: isImportant,
    expires_at: expires ? new Date(expires).toISOString() : null,
  };

  const { data, error } = await supabaseClient
    .from('app_notices')
    .insert([payload])
    .select()
    .single();

  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-plus"></i> 공지 등록'; }

  if (error) {
    console.error('공지 등록 오류:', error.code, error.message, error.details);
    if(typeof showToast==='function') showToast(`공지 등록 실패: ${error.message}`, 'error');
    return;
  }

  window._appNotices = [data, ...(window._appNotices || [])];
  document.getElementById('noticeInputTitle').value = '';
  document.getElementById('noticeInputContent').value = '';
  document.getElementById('noticeInputExpires').value = '';
  document.getElementById('noticeInputImportant').checked = false;
  renderAppNoticeList();
  if(typeof showToast==='function') showToast('공지가 등록되었습니다.', 'success');
};

window.deleteAppNotice = async function(id) {
  if (!confirm('공지를 삭제하시겠습니까?')) return;
  if (typeof supabaseClient === 'undefined') return;

  const { error } = await supabaseClient.from('app_notices').delete().eq('id', id);
  if (error) { if(typeof showToast==='function') showToast('삭제 실패', 'error'); return; }

  window._appNotices = (window._appNotices || []).filter(n => n.id !== id);
  renderAppNoticeList();
  if(typeof showToast==='function') showToast('공지가 삭제되었습니다.', 'success');
};

window.toggleImportantNotice = async function(id, currentImportant) {
  if (typeof supabaseClient === 'undefined') return;

  const { error } = await supabaseClient
    .from('app_notices')
    .update({ is_important: !currentImportant })
    .eq('id', id);

  if (error) { if(typeof showToast==='function') showToast('변경 실패', 'error'); return; }

  window._appNotices = (window._appNotices || []).map(n =>
    n.id === id ? { ...n, is_important: !currentImportant } : n
  );
  renderAppNoticeList();
  if(typeof showToast==='function') showToast(currentImportant ? '중요 공지를 해제했습니다.' : '중요 공지로 설정했습니다.', 'success');
};

window.toggleAppNotice = async function(id, currentActive) {
  if (typeof supabaseClient === 'undefined') return;

  const { error } = await supabaseClient
    .from('app_notices')
    .update({ is_active: !currentActive })
    .eq('id', id);

  if (error) { if(typeof showToast==='function') showToast('변경 실패', 'error'); return; }

  window._appNotices = (window._appNotices || []).map(n =>
    n.id === id ? { ...n, is_active: !currentActive } : n
  );
  renderAppNoticeList();
  if(typeof showToast==='function') showToast(currentActive ? '공지를 비활성화했습니다.' : '공지를 활성화했습니다.', 'success');
};
