// pricing-save.js — 저장·앱 가격 동기화·불러오기·이력·원가 입력창
// 2026-12-22 pricing.js를 나눔. 로드 순서를 지켜야 한다: pricing.js → pricing-save.js → pricing-tabs.js → pricing-moeum-excel.js → pricing-app.js
/* ═══════════════════════════════════════
   통합 저장
═══════════════════════════════════════ */
window.savePricingCosts = async function() {
  if (typeof supabaseClient==='undefined'||!supabaseClient) {
    if (typeof showToast==='function') showToast('Supabase 연결 오류','error'); return;
  }

  /* 원가: DB 컬럼으로 직접 저장 */
  const payload = { product_type:'all', updated_at: new Date().toISOString() };
  ALL_COST_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    payload[f] = (el && el.value.trim()) ? parseFloat(el.value) : null;
  });
  const mEl = document.getElementById('cost_base_month');
  payload.cost_base_month = mEl?.value.trim() || null;

  /* 마진: margins JSON 컬럼에 저장 */
  const margins = {};
  ALL_MARGIN_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    margins[f] = (el && el.value.trim()) ? parseFloat(el.value) : null;
  });
  payload.margins = margins;

  const { error } = await supabaseClient.from('pricing_costs').upsert(payload, { onConflict:'product_type' });
  if (error) { if (typeof showToast==='function') showToast('저장 실패: '+error.message,'error'); return; }

  const histLabel = payload.cost_base_month || new Date().toISOString().slice(0,7);
  const histPayload = { ...payload, saved_at: new Date().toISOString(), label: histLabel };
  delete histPayload.updated_at;

  /* 같은 label이 이미 있으면 update, 없으면 insert — saved_at 확실히 갱신 */
  const { data: existingHist } = await supabaseClient
    .from('pricing_costs_history').select('id, is_live')
    .eq('product_type','all').eq('label', histLabel).maybeSingle();
  if (existingHist?.id) {
    /* 이 라벨이 "실제 적용중"이었어도, 값이 바뀐 이상 지금부터는 실제 적용가와
       다른 draft가 된다 — is_live를 내려서 다시 헷갈리지 않게 한다. 실제 적용된
       값(app_product_prices/_cachedLiveCosts) 자체는 재적용 전까지 그대로 유지됨(2026-08-20). */
    await supabaseClient.from('pricing_costs_history').update({ ...histPayload, is_live: false }).eq('id', existingHist.id);
    if (existingHist.is_live && typeof showToast === 'function') {
      showToast(`"${histLabel}"은 실제 적용 중이던 값이었는데, 수정해서 적용 상태가 해제됐습니다. 다시 반영하려면 이력에서 "실제 적용"을 눌러주세요.`, 'warning');
    }
  } else {
    await supabaseClient.from('pricing_costs_history').insert(histPayload);
  }

  const now = new Date().toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const el = document.getElementById('pricingLastUpdated');
  if (el) el.textContent = '최근 저장: ' + now;
  if (typeof showToast==='function') showToast('단가표가 저장되었습니다','success');
  _viewingIdx = null;
  await loadHistoryList();
  /* 현재 label과 다른 가장 최근 이력을 직전 비교 기준으로 사용 */
  if (window._historyCache?.length) {
    const currentLabel = payload.cost_base_month || '';
    const prevEntry = window._historyCache.find(h => h.label !== currentLabel);
    _compareData = prevEntry || null;
  }
  if (_compareMode === 'live') _compareData = _liveCompareRow(); // 실제 적용가 대비 모드면 덮어씀
  renderAllInputDiff();

  /* 여기서는 이력에 스냅샷만 남긴다 — 앱가격/견적서에 실제로 반영하려면
     이력 목록에서 "실제 적용"을 별도로 눌러야 한다(2026-08-20, applyLivePrice 참고).
     저장 즉시 자동 반영하던 걸 없애서 "조정만 해봄"과 "실제 웹에 반영함"을 분리했다. */
};

/* ═══════════════════════════════════════
   앱 가격 동기화 — app_product_prices 테이블 업데이트
   단가표 저장 시 realPrice → 앱 가격 자동 반영
═══════════════════════════════════════ */
/* source = { costs: {...}, margins: {...} } — 실제 적용(applyLivePrice)으로 지정된
   이력 스냅샷의 값만 사용한다. 화면(DOM)에 지금 입력 중인 값은 절대 참조하지 않는다
   — "조정만 해보는 중"인 값이 저장 없이도 앱/견적서에 새는 것을 막기 위함(2026-08-20). */
async function syncAppProductPrices(source) {
  if (typeof supabaseClient === 'undefined' || !supabaseClient) return;
  const costsData   = source?.costs || {};
  const marginsData = source?.margins || {};
  // 새 원가 구간(30T~40T)은 margins JSON에 있고 비어 있으면 기존 구간 값을 쓴다(ISO_COST_FALLBACK)
  const cval = (id) => {
    if (!id) return 0;
    const raw = costsData[id] != null ? costsData[id] : marginsData[id];
    const n = parseFloat(raw) || 0;
    return n || (ISO_COST_FALLBACK[id] ? cval(ISO_COST_FALLBACK[id]) : 0);
  };

  const updates = [];

  function push(product_code, price) {
    if (!product_code || !price || price <= 0) return;
    updates.push({ product_code, price });
  }

  /* 1. 아이소핑크
     2026-09-16: 1호/특호가 30T~300T 구간에서 서로 다른 원가·마진(및 오버라이드)을
     쓰는데, 예전 코드는 등급 구분 없이 ISOPINK_ROWS 한 번만 돌면서 항상 특호의
     원가 필드(cost_900_1800_mid/thick)로 계산해 특호 코드(Iso_900_1800_{t}_E)에만
     썼다 — 그래서 1호는 앱 DB(app_product_prices)에 30T~300T 행 자체가 없었다
     (사용자 발견). ISOPINK_GRADES 두 등급을 각자의 실제 필드(_getCostId/_getMargin/
     _getOverrideId, 단가표·앱가격 미리보기와 동일 소스)로 따로 돌려서 등급별로
     동기화한다 — 특호는 기존 코드를 그대로 쓰고, 1호가 특호와 겹치는 t>=30 구간만
     별도 코드(Iso_1ho_900_1800_{t}_E)를 쓴다(10·20T는 원래부터 1호 전용이라 겹치지
     않음). */
  ISOPINK_GRADES.forEach(grade => {
    grade.rows.forEach(t => {
      const costId = _getCostId('isopink', grade, t);
      const cost = costId ? cval(costId) : 0;
      if (!cost) return;
      const margin = _getMargin('isopink', grade, t, marginsData);
      // "동일가로만 맞춤" 오버라이드도 margins JSON에 같이 저장돼 있으니(2026-09-04,
      // ALL_PRICE_OVERRIDE_FIELDS 참고) 여기서도 반영 — 안 그러면 화면엔 파란색으로
      // 표시된 강제 가격이 실제 앱/견적서에는 마진 계산값으로 새는 문제가 생김.
      const overrideVal = marginsData?.[_getOverrideId('isopink', grade, t)];
      const sellPerSheet = Math.round(t * (cost + margin) * 1.1);
      const realPrice = overrideVal ? overrideVal : Math.ceil(sellPerSheet / 100) * 100;
      const code = (grade.id === '1ho' && t >= 30) ? `Iso_1ho_900_1800_${t}_E` : `Iso_900_1800_${t}_E`;
      push(code, realPrice);
    });
  });

  /* 2. 비드법단열재 */
  const BEAD_CODE_MAP = {
    'iiia2': 'St_1',
    'iia1':  'St_2',
    'ia1':   'St_3',
    'iiib':  'Neo_1',
    'iia2':  'Neo_2',
    'ia2':   'Neo_3',
  };
  // "동일가로만 맞춤" 오버라이드(2026-09-04) — margins JSON에 같이 저장돼 있으니
  // 여기서도 반영. 안 그러면 화면엔 파란색으로 보여도 실제 앱 가격엔 마진 계산값이 샘.
  const overrideFor = (tabId, grade, t) => marginsData?.[_getOverrideId(tabId, grade, t)] || null;

  BEAD_GRADES.forEach(grade => {
    const prefix = BEAD_CODE_MAP[grade.id];
    if (!prefix) return;
    BEAD_ROWS.forEach(t => {
      const costId = _getCostId('bead', grade, t);
      const cost = costId ? cval(costId) : 0;
      const margin = _getMargin('bead', grade, t, marginsData);
      const r = cost ? calcSheetRow(cost, margin, t, grade.area) : null;
      if (!r) return;
      push(`${prefix}_900_1800_${t}_E`, overrideFor('bead', grade, t) ?? r.realPrice);
    });
  });

  // 준불연 비드법 — 2026-12-04: 규격마다 자기 등급(ib_09=0.9×1.8, ib_06=0.6×1.2)의 원가·마진·고정가로 계산한다.
  // 예전엔 600×1200 코드에도 0.9×1.8 가격을 그대로 넣어서 앱에 두 규격이 같은 가격으로 나갔다(사용자 발견).
  const JUN_CODE_MAP = { 'ib_09': 'NeoQF_900_1800', 'ib_06': 'NeoQF_600_1200' };
  BEAD_GRADES.filter(g => JUN_CODE_MAP[g.id]).forEach(grade => {
    _rowsOf('bead', grade).forEach(t => { // 50T부터(10~40T는 2026-12-04 판매 중단)
      const costId = _getCostId('bead', grade, t);
      const cost = costId ? cval(costId) : 0;
      const margin = _getMargin('bead', grade, t, marginsData);
      const r = cost ? calcSheetRow(cost, margin, t, grade.area) : null;
      if (!r) return;
      push(`${JUN_CODE_MAP[grade.id]}_${t}_E`, overrideFor('bead', grade, t) ?? r.realPrice);
    });
  });

  /* 3. 경질우레탄 */
  const PU_CODE_MAP = {
    'ic':    'U1_3',
    'iiia':  'U2_1',
    'iia':   'U2_2',
    'id_in': 'UQ',
    'id_out': 'UQF', // 심재 준불연(외단열) — 2026-12-01까지 빠져 있어 앱 가격이 따라오지 않았다
  };
  PU_GRADES.forEach(grade => {
    const prefix = PU_CODE_MAP[grade.id];
    if (!prefix) return;
    grade.rows.forEach(t => {
      const costId = _getCostId('pu', grade, t);
      const cost = costId ? cval(costId) : 0;
      const margin = _getMargin('pu', grade, t, marginsData);
      const tEff = grade.tFactor ?? t;
      const r = cost ? calcSheetRow(cost, margin, tEff, grade.area) : null;
      if (!r) return;
      push(`${prefix}_1000_2000_${t}_E`, overrideFor('pu', grade, t) ?? r.realPrice);
    });
  });

  /* 4. PF보드 */
  const PF_CODE_MAP = {
    'lxo_s': 'LXPF_QF_600_1200',
    'lxo_l': 'LXPF_QF_1200_2000',
    'lxi_s': 'LXPF_Q_600_1200',
    'lxi_l': 'LXPF_Q_1200_2000',
    'kdo_s': 'KRPF_QF_600_1200',
    'kdo_l': 'KRPF_QF_1200_2000',
    'kdi_s': 'KRPF_Q_600_1200',
    'kdi_l': 'KRPF_Q_1200_2000',
    'imo_s': 'IMPF_QF_600_1200', // 수입산 600×1200 두 품목도 2026-12-01 추가(위 UQF와 같은 누락)
    'imo_l': 'IMPF_QF_1000_1200',
    'imi_s': 'IMPF_Q_600_1200',
    'imi_l': 'IMPF_Q_1000_1200',
  };
  PF_GRADES.forEach(grade => {
    const prefix = PF_CODE_MAP[grade.id];
    if (!prefix) return;
    PF_ROWS.forEach(t => {
      const cost = cval(grade.costId);
      const margin = _getMargin('pf', grade, t, marginsData);
      const r = cost ? calcSheetRow(cost, margin, t, grade.area) : null;
      if (!r) return;
      push(`${prefix}_${t}_E`, overrideFor('pf', grade, t) ?? r.realPrice);
    });
  });

  /* 5. 미네랄울 불연단열재 */
  const frBul = FR_GRADES.find(g => g.id === 'fr_bul');
  if (frBul) {
    frBul.rows.forEach(t => {
      const costId = _getCostId('fr', frBul, t);
      const cost = costId ? cval(costId) : 0;
      const margin = _getMargin('fr', frBul, t, marginsData);
      const r = cost ? calcFrSheetRow(cost, margin, frBul.area) : null;
      if (!r) return;
      push(`HR_F_1000_1200_${t}_E`, overrideFor('fr', frBul, t) ?? r.realPrice);
    });
  }

  /* 6. 열반사·단열벽지·PU폼 — 에너가드론·한국단열 단가표 값(원가 이력과 무관), 앱 DB의 id로 갱신 */
  await _appHkReady();
  _appLinkedIds().forEach(id => {
    const price = _appLinkedPrice(id);
    if (price) updates.push({ id, price });
  });

  if (updates.length === 0) return;

  /* 기존 행만 UPDATE (INSERT 없음 — product_name NOT NULL 제약 때문) */
  let successCount = 0;
  let failCount = 0;
  await Promise.all(updates.map(async u => {
    const { error } = await supabaseClient
      .from('app_product_prices')
      .update({ price: u.price })
      .eq(u.id ? 'id' : 'product_code', u.id || u.product_code);
    if (error) failCount++;
    else successCount++;
  }));
  if (window._appManualPrices) updates.forEach(u => { if (u.id) window._appManualPrices[u.id] = u.price; });

  if (failCount > 0) {
    console.error(`앱 가격 동기화 일부 실패: 성공 ${successCount}건, 실패 ${failCount}건`);
  } else {
    console.log(`앱 가격 동기화 완료: ${successCount}건`);
  }
}

/* ═══════════════════════════════════════
   통합 로드
═══════════════════════════════════════ */
/* 2026-09-08: 비드법 준불연(ib_09/ib_06)·PF보드 소형/대형 마진 필드를 grade별로
   독립시키면서 필드 id가 바뀌었다(bead_mj_t{T} → bead_mj_ib_09_t{T}/…_ib_06_t{T},
   pf_m_{mk}_t{T} → pf_m_{gradeId}_t{T}). DB엔 예전 공유 id로 저장된 값이 이미
   있으니, 로드할 때 새 필드가 비어있으면 예전 값으로 한 번 채워준다(다음에 저장하면
   새 id로 다시 저장되니 1회성 호환용) — 안 그러면 기존에 입력해둔 마진이 화면에서
   전부 빈칸으로 보이는 것처럼 나온다. */
function _migrateLegacySharedMargins(marginsData) {
  BEAD_ROWS.forEach(t => {
    const legacy = marginsData[`bead_mj_t${t}`];
    if (legacy == null) return;
    ['ib_09', 'ib_06'].forEach(gid => {
      const newKey = `bead_mj_${gid}_t${t}`;
      if (marginsData[newKey] == null) marginsData[newKey] = legacy;
    });
  });
  PF_ROWS.forEach(t => {
    ['lxo', 'lxi', 'kdo', 'kdi', 'imo', 'imi'].forEach(mk => {
      const legacy = marginsData[`pf_m_${mk}_t${t}`];
      if (marginsData[`pf_base_${mk}_t${t}`] == null && legacy != null) marginsData[`pf_base_${mk}_t${t}`] = legacy;
      if (legacy == null) return;
      PF_GRADES.filter(g => g.mk === mk).forEach(g => {
        const newKey = `pf_m_${g.id}_t${t}`;
        if (marginsData[newKey] == null) marginsData[newKey] = legacy;
      });
    });
  });
}

/* 2026-09-08: 아이소핑크 1호 신설 — "가격은 특호와 동일하게" 요청에 따라, 특호와 겹치는
   30T~300T 구간의 1호 전용 필드(cost_900_1800_1ho_mid/thick, margin_iso_1ho_t{T},
   iso_price_override_1ho_t{T})가 비어있을 때만 특호의 현재 DOM 값을 복사해 1회성 기본값으로
   채워준다(DOM만 채움 — 실제 DB 저장은 사용자가 [저장]을 눌러야 반영됨). 겹치는 두께의
   1호가 한 번이라도 설정된 적 있으면(마진 필드에 값이 있으면) 그 두께는 통째로 건드리지
   않는다 — 오버라이드가 비어있어도 그건 "마진으로 계산"하겠다는 의도이기 때문. */
function _seedIsopink1hoFromTeukho() {
  const copyIfEmpty = (fromId, toId) => {
    const to = document.getElementById(toId);
    if (!to || to.value.trim() !== '') return;
    const from = document.getElementById(fromId);
    if (from && from.value.trim() !== '') to.value = from.value;
  };
  copyIfEmpty('cost_900_1800_mid', 'cost_900_1800_1ho_mid');
  copyIfEmpty('cost_900_1800_thick', 'cost_900_1800_1ho_thick');
  ISOPINK_ROWS.filter(t => t >= 30).forEach(t => {
    /* 2026-09-10 버그 수정: 마진/오버라이드를 한 두께 단위로 묶어서 판단한다.
       기존엔 둘을 따로 copyIfEmpty 해서, 사용자가 "1호·특호 비율 맞춤"으로 1호
       마진만 조정하고 오버라이드는 비운(= 마진으로 계산) 두께에서, 재로딩 때
       빈 1호 오버라이드에 특호 오버라이드가 복사돼 1호 가격이 특호값으로 되돌아갔다.
       1호 마진 필드에 값이 있으면(= 이 두께 1호가 한 번이라도 설정된 적 있으면)
       오버라이드가 비어있어도 그건 의도된 상태이므로 아무것도 건드리지 않는다.
       마진까지 비어있는 두께(1호 신설 이전 이력 등)만 특호 값으로 시드한다. */
    const m1ho = document.getElementById(`margin_iso_1ho_t${t}`);
    if (m1ho && m1ho.value.trim() !== '') return;
    copyIfEmpty(`margin_iso_t${t}`, `margin_iso_1ho_t${t}`);
    copyIfEmpty(`iso_price_override_t${t}`, `iso_price_override_1ho_t${t}`);
  });
}

async function loadPricingCosts() {
  if (typeof supabaseClient==='undefined'||!supabaseClient) return;
  const { data, error } = await supabaseClient.from('pricing_costs').select('*').eq('product_type','all').maybeSingle();
  if (error||!data) return;

  /* 이력 목록을 label 내림차순으로 먼저 로드 → [0]이 진짜 최신 */
  await loadHistoryList();

  /* pricing_costs 대신 history [0](label 최대값)을 화면에 표시
     → saved_at 기준이 아니라 label 기준이므로 어떤 순서로 저장해도 항상 최신 label이 표시됨 */
  const displayData = window._historyCache?.[0] || data;
  const displayLabel = displayData.label || displayData.cost_base_month || '';

  /* 원가 필드 복원 */
  ALL_COST_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    if (el && displayData[f] != null) el.value = displayData[f];
    else if (el && data[f] != null && !window._historyCache?.length) el.value = data[f];
  });
  /* 마진 필드 복원 — margins JSON에서 */
  const marginsData = displayData.margins || data.margins || {};
  _migrateLegacySharedMargins(marginsData);
  ALL_MARGIN_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    if (el) el.value = marginsData[f] != null ? marginsData[f] : '';
  });
  if (displayLabel) {
    const mEl = document.getElementById('cost_base_month');
    if (mEl) { mEl.value = displayLabel; syncBaseMonth(displayLabel); }
  }
  /* 최근 저장 표시: history [0]의 saved_at 사용 */
  const savedAt = displayData.saved_at || data.updated_at;
  if (savedAt) {
    const timeLabel = new Date(savedAt).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
    const el = document.getElementById('pricingLastUpdated');
    if (el) el.textContent = '최근 저장: ' + timeLabel;
  }
  /* 견적서 등 외부에서 원가 참조할 수 있도록 메모리 캐시 저장 — 이건 화면에 보이는
     "작업중(draft)" 값이라 견적서가 직접 참조하면 안 된다(2026-08-20). 견적서는
     반드시 _cachedLiveCosts(실제 적용가)만 봐야 하므로 별도로 갱신한다. */
  window._cachedCosts = {
    costs: Object.fromEntries(ALL_COST_FIELDS.map(f => [f, parseFloat(displayData[f] ?? data[f]) || 0])),
    margins: { ...(displayData.margins || data.margins || {}) }
  };
  _refreshLiveCostsCache();
  /* 직전 비교 기준: [0]의 다음 항목(실제 적용가 대비 모드면 그쪽으로 덮어씀) — recalc보다
     먼저 정해둬야 결과표의 "이전대비" 배지가 첫 렌더부터 바로 맞게 나온다. 예전엔 이 줄이
     recalc 호출들 뒤에 있어서, 페이지를 막 열었을 때는 배지가 전부 "—"로 비어있다가 뭔가
     한 번 더 건드려야만 채워지는 순서 문제가 있었다(2026-09-02 발견·수정). */
  _compareData = window._historyCache?.[1] || null;
  if (_compareMode === 'live') _compareData = _liveCompareRow();
  _seedIsopink1hoFromTeukho();
  await _loadGradeLinks();
  // 2026-09-08: 아이소핑크(1호/특호)도 이제 _subtabState에 들어있어서 이 반복문 하나로 처리됨
  Object.keys(_subtabState).forEach(tabId => _recalcTab(tabId));
  _viewingIdx = null;
  /* 경쟁사 단가 컬럼 주입 콜백 (pricing-competitor.js 연동) */
  if (typeof window._onPricingLoaded === 'function') window._onPricingLoaded();
  if (typeof window._applyHighlights === 'function') window._applyHighlights();
  /* 이력 버튼 UI 초기화 */
  const histBtn = document.getElementById('pricingHistoryBtn');
  if (histBtn) {
    histBtn.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> 이력 <i class="fa-solid fa-chevron-down" style="font-size:10px;margin-left:2px;"></i>`;
    histBtn.classList.remove('active');
  }
  renderAllInputDiff();
  _updateCompareModeUI();
}

/* ═══════════════════════════════════════
   이력 목록 & 조회
═══════════════════════════════════════ */
let _viewingIdx = null;

async function loadHistoryList() {
  if (typeof supabaseClient==='undefined'||!supabaseClient) return;
  const { data, error } = await supabaseClient.from('pricing_costs_history').select('*')
    .eq('product_type','all').order('label',{ascending:false}).limit(30);
  if (error) {
    console.error('단가 이력 조회 실패:', error);
    if (typeof showToast === 'function') showToast('단가 이력을 불러오지 못했습니다.', 'error');
    return;
  }
  /* listEl 존재 여부와 관계없이 캐시는 항상 갱신 */
  window._historyCache = (data && data.length > 0) ? data : [];
  _refreshLiveCostsCache();
  const listEl = document.getElementById('pricingHistoryList');
  if (!listEl) return;
  if (!data||data.length===0) { listEl.innerHTML = '<div class="pricing-history-empty">저장된 이력이 없습니다</div>'; return; }
  renderHistoryList();
}

/* ── 실제 적용가(is_live) 캐시/배지 ─────────────────────────
   견적서(estimate.js)는 이 캐시(_cachedLiveCosts)만 참조해야 한다 — 화면에 지금
   입력 중인 값이나 저장만 해둔 값(_cachedCosts, 즉 draft)은 절대 보면 안 된다.
   "실제 적용"으로 지정된 이력 하나만 여기 반영된다(2026-08-20). */
function _refreshLiveCostsCache() {
  const liveRow = (window._historyCache || []).find(h => h.is_live);
  const margins = { ...(liveRow?.margins || {}) };
  // 2026-09-08: "실제 적용" 이력이 마진 필드 분리 이전에 저장됐을 수 있다 — 앱 가격/
  // 견적서가 참조하는 캐시라 여기서도 예전 공유 id를 새 id로 옮겨줘야 한다(안 그러면
  // PF·비드법 준불연 실제 판매가가 기본값으로 조용히 되돌아감).
  _migrateLegacySharedMargins(margins);
  window._cachedLiveCosts = liveRow ? {
    label: liveRow.label,
    costs: Object.fromEntries(ALL_COST_FIELDS.map(f => [f, parseFloat(liveRow[f]) || 0])),
    margins
  } : null;
  _updateLiveBadge();
}

function _updateLiveBadge() {
  const badge = document.getElementById('pricingLiveBadge');
  if (!badge) return;
  const liveLabel  = window._cachedLiveCosts?.label;
  const shownLabel = document.getElementById('cost_base_month')?.value || '';
  if (!liveLabel) {
    badge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> 실제 적용가 미지정';
    badge.className = 'pricing-live-badge warn';
  } else if (shownLabel && shownLabel !== liveLabel) {
    badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> 실제 적용가: ${escapeAdminHtml(liveLabel)} (지금 화면과 다름)`;
    badge.className = 'pricing-live-badge warn';
  } else {
    badge.innerHTML = `<i class="fa-solid fa-check"></i> 실제 적용가: ${escapeAdminHtml(liveLabel)}`;
    badge.className = 'pricing-live-badge ok';
  }
}

function renderHistoryList() {
  const listEl = document.getElementById('pricingHistoryList');
  const data = window._historyCache;
  if (!listEl||!data) return;
  // 2026-09-02: 날짜 글자(.phi-label) 클릭해야만 조회되던 걸, 박스(.pricing-history-item)
  // 어디를 눌러도 조회되도록 onclick을 바깥으로 옮김 — "실제 적용" 버튼의
  // event.stopPropagation()은 이걸 염두에 두고 이미 있던 코드라 그대로 맞물림.
  listEl.innerHTML = data.map((row,idx) => `
    <div class="pricing-history-item${_viewingIdx===idx?' selected':''}" onclick="viewHistory(${idx})">
      <div class="phi-left">
        <span class="phi-label">${escapeAdminHtml(row.label || '-')}</span>
        ${idx===0?'<span class="phi-badge phi-badge-latest">최신</span>':''}
        ${_viewingIdx===idx?'<span class="phi-badge phi-badge-viewing">조회중</span>':''}
      </div>
      ${row.is_live
        ? '<span class="phi-badge phi-badge-live"><i class="fa-solid fa-check"></i> 적용중</span>'
        : `<button type="button" class="phi-apply-btn" onclick="event.stopPropagation(); applyLivePrice(${idx})">실제 적용</button>`}
    </div>`).join('');
}

window.viewHistory = function(idx) {
  const data = window._historyCache;
  if (!data||!data[idx]) return;
  const row = data[idx];
  ALL_COST_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    if (el) el.value = row[f] != null ? row[f] : '';
  });
  const rowMargins = row.margins || {};
  _migrateLegacySharedMargins(rowMargins); // 2026-09-08: 예전 이력엔 공유 id로 저장돼있음
  ALL_MARGIN_FIELDS.forEach(f => {
    const el = document.getElementById(f);
    if (el) el.value = rowMargins[f] != null ? rowMargins[f] : '';
  });
  const mEl = document.getElementById('cost_base_month');
  if (mEl) { mEl.value = row.label||''; syncBaseMonth(row.label||''); }
  _compareData = data[idx+1]||null;
  if (_compareMode === 'live') _compareData = _liveCompareRow();
  _viewingIdx  = idx;
  const btn = document.getElementById('pricingHistoryBtn');
  if (btn) {
    if (idx===0) {
      btn.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> 이력 <i class="fa-solid fa-chevron-down" style="font-size:10px;margin-left:2px;"></i>`;
      btn.classList.remove('active');
    } else {
      btn.innerHTML = `<i class="fa-solid fa-calendar-days"></i> ${escapeAdminHtml(row.label || '-')} <i class="fa-solid fa-chevron-down" style="font-size:10px;margin-left:2px;"></i>`;
      btn.classList.add('active');
    }
  }
  closeHistoryDropdown();
  renderHistoryList();
  // 2026-09-08: 이 이력이 1호 신설 이전에 저장됐다면 1호 전용 필드가 비어있을 테니,
  // 특호 값으로 한 번 채워준다(로드 때와 동일한 기본값 규칙).
  _seedIsopink1hoFromTeukho();
  Object.keys(_subtabState).forEach(tabId => _recalcTab(tabId));
  renderAllInputDiff();
  _updateLiveBadge();
  _updateCompareModeUI();
};

/* ── 실제 적용 지정 — 이력 스냅샷 하나를 "웹/앱에 실제 반영된 값"으로 확정한다.
   저장(savePricingCosts)만으로는 여기까지 안 오므로, 조정만 해보고 아직 실제로는
   반영 안 한 값이 견적서로 새는 문제를 막는다(2026-08-20). ── */
window.applyLivePrice = async function(idx) {
  const data = window._historyCache;
  if (!data || !data[idx]) return;
  const row = data[idx];
  if (row.is_live) return;
  if (!confirm(`"${row.label}" 단가를 실제 적용가로 지정하시겠습니까?\n앱 가격과 견적서에 이 값이 바로 반영됩니다.`)) return;

  const { error: e1 } = await supabaseClient.from('pricing_costs_history')
    .update({ is_live: false }).eq('product_type', 'all').eq('is_live', true);
  if (e1) { if (typeof showToast==='function') showToast('적용 실패: '+e1.message, 'error'); return; }
  const { error: e2 } = await supabaseClient.from('pricing_costs_history')
    .update({ is_live: true }).eq('id', row.id);
  if (e2) { if (typeof showToast==='function') showToast('적용 실패: '+e2.message, 'error'); return; }

  await syncAppProductPrices({ costs: row, margins: row.margins || {} });
  await loadHistoryList();
  if (typeof showToast==='function') showToast(`"${row.label}" 단가가 실제 적용가로 지정되었습니다.`, 'success');
};

window.toggleHistoryDropdown = function() {
  document.getElementById('pricingHistoryDropdown')?.classList.toggle('open');
};
function closeHistoryDropdown() {
  document.getElementById('pricingHistoryDropdown')?.classList.remove('open');
}
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('pricingHistoryWrap');
  if (wrap&&!wrap.contains(e.target)) closeHistoryDropdown();
});

/* showPage 래퍼 */
(function() {
  const _orig = window.showPage;
  window.showPage = function(pageId, element, isHistoryAction) {
    _orig(pageId, element, isHistoryAction);  // _orig 내부에서 loader를 none으로 끔
    if (pageId === 'pricing') {
      /* _orig 실행 후 loader를 다시 켜고 데이터 로드 완료 시 끄기 */
      const loader = document.getElementById('loader');
      if (loader) loader.style.display = 'flex';
      loadPricingCosts().finally(() => {
        if (loader) loader.style.display = 'none';
      });
    }
  };
})();

/* ═══════════════════════════════════════
   원가·마진 입력 모달
═══════════════════════════════════════ */
let _pimBuffer = {};
let _pimType   = null;
function _pimId(id) { return 'pim_' + id; }
function _realVal(id) { return document.getElementById(id)?.value || ''; }

/* ── 모달 바디 빌더: 아이소핑크 ── */
/* 2026-09-08: 아이소핑크 1호 신설 — 1호(10~300T)/특호(30~300T) 두 등급이 이제 완전히
   독립된 마진 필드를 쓰므로(_getMarginId 참고), PU 모달처럼 두 컬럼으로 나란히 보여준다.
   특호가 없는 10T~25T 구간은 "—"로 표시. */
function buildIsopinkModalBody() {
  const g1ho  = ISOPINK_GRADES.find(g => g.id === '1ho');
  const gTeuk = ISOPINK_GRADES.find(g => g.id === 'isopink');
  let html = `<div class="pim-section-title">아이소핑크 — 두께별 마진 (원/mm)</div>
    <div class="pim-margin-hint">각 두께마다 개별 마진을 설정합니다. 비어있으면 기본값이 사용됩니다. — 는 해당 등급에 없는 두께입니다.</div>
    <div class="pim-table-scroll-wrap">
    <table class="pim-table pim-margin-only-table" style="min-width:420px">
      <thead><tr>
        <th style="width:64px">두께</th>
        <th class="pim-th-margin" style="width:90px">1호</th><th class="pim-th-diff">이전대비</th>
        <th class="pim-th-margin" style="width:90px">특호</th><th class="pim-th-diff">이전대비</th>
      </tr></thead><tbody>`;
  ISOPINK_ROWS.forEach(t => {
    html += `<tr><td class="pim-td-t">${t}T</td>`;
    const id1 = _getMarginId('isopink', g1ho, t);
    html += `<td><input type="text" inputmode="numeric" id="${_pimId(id1)}" class="pim-input pim-input-margin" placeholder="${ISO_MARGIN_DEFS[t]??55}" value="${_realVal(id1)}" style="width:74px"></td>
      <td class="pim-td-diff" id="pimdiff_${id1}"><span class="pcut-diff-empty">—</span></td>`;
    if (t < 30) {
      html += `<td class="pim-td-na">—</td><td class="pim-td-na pim-td-diff-na"></td>`;
    } else {
      const id2 = _getMarginId('isopink', gTeuk, t);
      html += `<td><input type="text" inputmode="numeric" id="${_pimId(id2)}" class="pim-input pim-input-margin" placeholder="${ISO_MARGIN_DEFS[t]??55}" value="${_realVal(id2)}" style="width:74px"></td>
        <td class="pim-td-diff" id="pimdiff_${id2}"><span class="pcut-diff-empty">—</span></td>`;
    }
    html += `</tr>`;
  });
  return html + `</tbody></table></div>`;
}

/* ── 모달 바디 빌더: 비드법 ── */
function buildBeadModalBody() {
  // 2종 3개, 1종 3개, 준불연 1개 — 각 등급별 개별 마진
  const grades = [
    { key:'bead_m2_3', label:'2종 3호', cls:'bead-2jong-th' },
    { key:'bead_m2_2', label:'2종 2호', cls:'bead-2jong-th' },
    { key:'bead_m2_1', label:'2종 1호', cls:'bead-2jong-th' },
    { key:'bead_m1_3', label:'1종 3호', cls:'bead-1jong-th' },
    { key:'bead_m1_2', label:'1종 2호', cls:'bead-1jong-th' },
    { key:'bead_m1_1', label:'1종 1호', cls:'bead-1jong-th' },
    { key:'bead_mj',   label:'준불연',  cls:'bead-junbul-th' },
  ];
  let html = `<div class="pim-section-title">비드법 단열재 — 두께별 마진 (원/m²)</div>
    <div class="pim-table-scroll-wrap">
    <table class="pim-table pim-margin-only-table" style="min-width:720px">
      <thead><tr>
        <th>두께</th>
        ${grades.map(g => `<th class="${g.cls}" style="min-width:68px">${g.label}</th><th class="pim-th-diff">이전대비</th>`).join('')}
      </tr></thead><tbody>`;
  BEAD_ROWS.forEach(t => {
    html += `<tr><td class="pim-td-t">${t}T</td>`;
    grades.forEach(g => {
      // 준불연은 10T~40T를 안 팔아서(2026-12-04) 칸을 비운다 — 입력칸이 없어도 저장·계산에는 영향이 없다
      if (g.key === 'bead_mj' && !BEAD_JUN_ROWS.includes(t)) {
        html += `<td class="pim-td-na">—</td><td class="pim-td-na pim-td-diff-na"></td>`;
        return;
      }
      const fieldId = `${g.key}_t${t}`;
      // 준불연은 대표(가상) id라 실제 값은 첫 번째 실 필드(ib_09)에서 읽어온다(2026-09-08).
      const realId = _modalFieldTargets('bead', fieldId)[0];
      const fb = BEAD_MARGIN_FALLBACK[realId] ?? 0;
      html += `<td><input type="text" inputmode="numeric" id="${_pimId(fieldId)}" class="pim-input pim-input-margin" placeholder="${fb}" value="${_realVal(realId)}" style="width:58px"></td>
      <td class="pim-td-diff" id="pimdiff_${fieldId}"><span class="pcut-diff-empty">—</span></td>`;
    });
    html += `</tr>`;
  });
  return html + `</tbody></table></div>`;
}

/* ── 모달 바디 빌더: PU ── */
function buildPuModalBody() {
  const colIds = ['ic','iiia','iia','id_in','id_out'];
  const colLabels = { ic:'I-C', iiia:'III-A', iia:'II-A', id_in:'I-D내', id_out:'I-D외' };
  const colTh     = { ic:'pu-ic-th', iiia:'pu-iiia-th', iia:'pu-iia-th', id_in:'pu-id-th', id_out:'pu-id-out-th' };
  const allT = [...new Set(PU_GRADES.flatMap(g=>g.rows))].sort((a,b)=>a-b);
  let html = `<div class="pim-section-title">경질우레탄보드 — 두께별 마진 (원/m²)</div>
    <div class="pim-margin-hint">각 두께마다 개별 마진을 설정합니다. — 는 해당 등급에 없는 두께입니다.</div>
    <div class="pim-table-scroll-wrap">
    <table class="pim-table pim-margin-only-table pim-pu-table">
      <thead><tr>
        <th style="width:72px">두께</th>
        ${colIds.map(c=>`<th class="pim-th-margin ${colTh[c]}">${colLabels[c]}</th><th class="pim-th-diff">이전대비</th>`).join('')}
      </tr></thead><tbody>`;
  allT.forEach(t => {
    html += `<tr><td class="pim-td-t">${t}T</td>`;
    colIds.forEach(col => {
      const grade = PU_GRADES.find(g=>g.id===col);
      if (!grade||!grade.rows.includes(t)) {
        html += `<td class="pim-td-na">—</td><td class="pim-td-na pim-td-diff-na"></td>`;
      } else {
        const fieldId = `pu_m_${col}_t${t}`;
        html += `<td><input type="text" inputmode="numeric" id="${_pimId(fieldId)}" class="pim-input pim-input-margin" placeholder="${grade.fallback[t]??''}" value="${_realVal(fieldId)}" style="width:52px"></td>
          <td class="pim-td-diff" id="pimdiff_${fieldId}"><span class="pcut-diff-empty">—</span></td>`;
      }
    });
    html += `</tr>`;
  });
  return html + `</tbody></table></div>`;
}

/* ── 모달 바디 빌더: PF ── */
function buildPfModalBody() {
  const groups = [
    { mk:'lxo', label:'LX국산\n외단열', cls:'pf-lx-th' },
    { mk:'lxi', label:'LX국산\n내단열', cls:'pf-lx-th' },
    { mk:'kdo', label:'국내산\n외단열', cls:'pf-kd-th' },
    { mk:'kdi', label:'국내산\n내단열', cls:'pf-kd-th' },
    { mk:'imo', label:'수입산\n외단열', cls:'pf-im-th' },
    { mk:'imi', label:'수입산\n내단열', cls:'pf-im-th' },
  ];
  // 두께50 + (마진65 + 이전대비44) × 6 = 704px → 모달 760px에 맞음
  const colW = { t:'50px', m:'65px', d:'44px' };
  let html = `<div class="pim-section-title">PF 보드 — 두께별 마진 (원/m²)</div>
    <div class="pim-margin-hint">소·대 공통 기본 마진. 경쟁가가 없는 규격에 적용됩니다. 최초 설정 시 값을 확인해주세요. 빈칸은 표시된 기본값을 사용합니다.</div>
    <div class="pim-table-scroll-wrap">
    <table class="pim-table pim-margin-only-table pim-pf-table">
      <colgroup>
        <col style="width:${colW.t}">
        ${groups.map(()=>`<col style="width:${colW.m}"><col style="width:${colW.d}">`).join('')}
      </colgroup>
      <thead><tr>
        <th>두께</th>
        ${groups.map(g=>`<th class="${g.cls}" style="font-size:11px;line-height:1.4;white-space:pre">${g.label}</th><th class="pim-th-diff">이전대비</th>`).join('')}
      </tr></thead><tbody>`;
  PF_ROWS.forEach(t => {
    html += `<tr><td class="pim-td-t">${t}T</td>`;
    groups.forEach(g => {
      const id = `pf_m_${g.mk}_t${t}`; // 대표(가상) id
      // 소형/대형 마진이 독립 필드라(2026-09-08) 실제 값은 첫 번째(소형)에서 읽어온다.
      const realId = `pf_base_${g.mk}_t${t}`;
      html += `<td><input type="text" inputmode="numeric" id="${_pimId(id)}" class="pim-input pim-input-margin" placeholder="${PF_FB[g.mk]?.[t]??35}" value="${_realVal(realId)}"></td>
        <td class="pim-td-diff" id="pimdiff_${id}"><span class="pcut-diff-empty">—</span></td>`;
    });
    html += `</tr>`;
  });
  return html + `</tbody></table></div>`;
}

/* ── 모달 바디 빌더: 불연단열재 ── */
function buildFrModalBody() {
  let html = `<div class="pim-section-title">불연단열재 — 두께별 마진 (원/장)</div>
    <div class="pim-table-scroll-wrap">
    <table class="pim-table pim-margin-only-table" style="min-width:420px">
      <thead><tr>
        <th style="width:60px">두께</th>
        <th class="fr-bul-th pim-th-margin">불연</th><th class="pim-th-diff">이전대비</th>
        <th class="fr-jun-th pim-th-margin">준불연</th><th class="pim-th-diff">이전대비</th>
      </tr></thead><tbody>`;
  const allT = [...new Set(FR_GRADES.flatMap(g => g.rows))].sort((a,b) => a-b);
  allT.forEach(t => {
    html += `<tr><td class="pim-td-t">${t}T</td>`;
    FR_GRADES.forEach(g => {
      if (!g.rows.includes(t)) {
        html += `<td class="pim-td-na">—</td><td class="pim-td-na pim-td-diff-na"></td>`;
      } else {
        const id = `fr_m_${g.id}_t${t}`;
        html += `<td><input type="text" inputmode="numeric" id="${_pimId(id)}" class="pim-input pim-input-margin" placeholder="${g.fallback[t]??0}" value="${_realVal(id)}" style="width:70px"></td>
          <td class="pim-td-diff" id="pimdiff_${id}"><span class="pcut-diff-empty">—</span></td>`;
      }
    });
    html += `</tr>`;
  });
  return html + `</tbody></table></div>`;
}

/* ── 모달 열기 ── */
const _modalConfig = {
  isopink: { title:'아이소핑크 마진 편집',    sub:'압출법단열재 — 두께별 마진 (원/mm)', width:'500px', builder: buildIsopinkModalBody },
  bead:    { title:'비드법 단열재 마진 편집',  sub:'두께별 마진 (원/m²)',               width:'560px', builder: buildBeadModalBody    },
  pu:      { title:'경질우레탄보드 마진 편집', sub:'두께별 마진 (원/m²)',               width:'720px', builder: buildPuModalBody      },
  pf:      { title:'PF 보드 마진 편집',       sub:'두께별 마진 (원/m²)',               width:'760px', builder: buildPfModalBody      },
  fr:      { title:'불연단열재 마진 편집',     sub:'두께별 마진 (원/장)',               width:'500px', builder: buildFrModalBody      },
};
window.openPricingModal = function(type) {
  if (window.currentUser?.role !== 'admin') return; // general 계정 접근 차단
  _pimType = type;
  const cfg = _modalConfig[type];
  if (!cfg) return;
  const modal = document.getElementById('pricingInputModal');
  modal.querySelector('.pricing-input-modal-box').style.width = cfg.width;
  document.getElementById('pimTitle').textContent = cfg.title;
  document.getElementById('pimSub').textContent   = cfg.sub;
  document.getElementById('pimBody').innerHTML    = cfg.builder();
  renderModalDiff(type);
  modal.style.display = 'flex';
};

/* ── 모달 이전대비 diff ──
   compareFieldId: 2026-09-08 — 비드법 준불연/PF 소형·대형처럼 모달의 대표(가상)
   fieldId가 실제 저장 필드와 다른 경우, 비교에 쓸 진짜 필드 id를 따로 받는다
   (안 주면 fieldId 그대로 사용 — 기존 1:1 타입은 동작 그대로). */
function _renderPimDiff(el, fieldId, fallback, compareFieldId) {
  if (!el) return;
  const inputEl = document.getElementById(_pimId(fieldId));
  const curr = parseFloat(inputEl?.value) || parseFloat(inputEl?.placeholder) || fallback || 0;
  const cmpId = compareFieldId || fieldId;
  /* 마진 필드는 _compareData.margins 에서, 원가 필드는 직접 */
  const prevRaw = ALL_MARGIN_FIELDS.includes(cmpId)
    ? (_compareData?.margins?.[cmpId])
    : (_compareData?.[cmpId]);
  const prev = prevRaw!=null ? parseFloat(prevRaw) : fallback;
  if (prev==null||(curr===0&&prev===0)) { el.innerHTML='<span class="pcut-diff-empty">—</span>'; return; }
  const diff = curr - prev;
  if (diff===0) { el.innerHTML='<span class="pcut-diff-same">±0</span>'; return; }
  const sign = diff>0?'+':'';
  el.innerHTML = `<span class="pricing-diff-badge ${diff>0?'up':'down'}">${sign}${Number(diff).toLocaleString('ko-KR')}</span>`;
}


/* ── 타입별 마진 fieldId 목록 ──
   2026-09-08: 여기 나오는 bead_mj_t{T} / pf_m_{mk}_t{T}는 이제 "대표(가상) id"다 —
   실제 DOM 필드는 규격별로 분리됐지만(_getMarginId 참고), "마진 편집" 모달에는
   여전히 하나로 보여주고 싶다는 요청(어차피 대부분 같은 값을 쓸 거라서) —
   _modalFieldTargets()가 이 대표 id 하나를 실제 필드 여러 개로 풀어준다. */
function _modalMarginFields(type) {
  // 2026-09-08: 1호/특호가 이제 완전히 독립된 필드라 두 등급 것 전부 나열(가상 id 아님)
  if (type === 'isopink') return ISOPINK_GRADES.flatMap(g => g.rows.map(t => _getMarginId('isopink', g, t)));
  if (type === 'bead')    return BEAD_ROWS.flatMap(t => [`bead_m2_3_t${t}`,`bead_m2_2_t${t}`,`bead_m2_1_t${t}`,`bead_m1_3_t${t}`,`bead_m1_2_t${t}`,`bead_m1_1_t${t}`,`bead_mj_t${t}`]);
  if (type === 'pu')      return [...new Set(PU_GRADES.flatMap(g => g.rows.map(t => `pu_m_${g.id}_t${t}`)))];
  if (type === 'pf')      return PF_ROWS.flatMap(t => ['lxo','lxi','kdo','kdi','imo','imi'].map(mk => `pf_m_${mk}_t${t}`));
  if (type === 'fr')      return FR_GRADES.flatMap(g => g.rows.map(t => `fr_m_${g.id}_t${t}`));
  return [];
}

/* "마진 편집" 모달의 대표(가상) 필드 id 하나가 실제로 반영해야 할 진짜 필드 목록.
   기본은 1:1이지만, 비드법 준불연(ib_09/ib_06)과 PF 소형/대형(_s/_l)처럼 화면엔
   하나로 보여주되 실제 저장은 독립적인 경우 여기서 묶는다(2026-09-08). */
function _modalFieldTargets(type, repId) {
  if (type === 'bead') {
    const m = repId.match(/^bead_mj_t(\d+)$/);
    if (m) return [`bead_mj_ib_09_t${m[1]}`, `bead_mj_ib_06_t${m[1]}`];
  }
  if (type === 'pf') {
    const m = repId.match(/^pf_m_([^_]+)_t(\d+)$/);
    if (m) return [`pf_base_${m[1]}_t${m[2]}`];
  }
  return [repId];
}

function renderModalDiff(type) {
  if (!_compareData) return;
  _modalMarginFields(type).forEach(id => {
    const el = document.getElementById('pimdiff_' + id);
    if (!el) return;
    // 기본값: isopink는 ISO_MARGIN_DEFS, 나머지는 _getMarginFallback 활용
    let fb = 0;
    if (type === 'isopink') {
      // margin_iso_t{T} / margin_iso_1ho_t{T} 둘 다 매칭되도록 끝의 _t(\d+)만 뽑는다
      const m = id.match(/_t(\d+)$/);
      fb = m ? (ISO_MARGIN_DEFS[+m[1]] ?? 55) : 55;
    } else if (type === 'bead') {
      fb = BEAD_MARGIN_FALLBACK[_modalFieldTargets('bead', id)[0]] ?? 0;
    } else if (type === 'pu') {
      const m = id.match(/^pu_m_(.+)_t(\d+)$/);
      if (m) { const g = PU_GRADES.find(g => g.id === m[1]); fb = g?.fallback?.[+m[2]] ?? 0; }
    } else if (type === 'pf') {
      const m = id.match(/^pf_m_([^_]+)_t(\d+)$/);
      if (m) fb = PF_FB[m[1]]?.[+m[2]] ?? 35;
    } else if (type === 'fr') {
      const m = id.match(/^fr_m_(.+)_t(\d+)$/);
      if (m) { const g = FR_GRADES.find(g => g.id === m[1]); fb = g?.fallback?.[+m[2]] ?? 0; }
    }
    _renderPimDiff(el, id, fb, _modalFieldTargets(type, id)[0]);
  });
}

/* ── 모달 닫기 / 확인 ── */
window.closePricingModal = function() {
  document.getElementById('pricingInputModal').style.display = 'none';
  _pimType = null;
};
window.confirmPricingModal = async function() {
  if (!_pimType) return;
  // 2026-09-08: 대표(가상) 필드 하나가 실제로는 여러 필드(비드법 준불연/PF 소형·대형)에
  // 반영돼야 할 수 있어서 _modalFieldTargets로 풀어서 전부 써준다.
  _modalMarginFields(_pimType).forEach(id => {
    const modalEl = document.getElementById(_pimId(id));
    if (!modalEl) return;
    _modalFieldTargets(_pimType, id).forEach(realId => {
      const realEl = document.getElementById(realId);
      if (realEl) realEl.value = _pimType === 'pf' && modalEl.value.trim() === '' ? modalEl.placeholder : modalEl.value;
    });
  });
  if (_pimType === 'pf') await window.restorePfBaseMargins();
  const recalc = { isopink: window.recalcIsopink, bead: recalcBead, pu: recalcPu, pf: recalcPf, fr: recalcFr };
  recalc[_pimType]?.();
  renderAllInputDiff();
  closePricingModal();
  savePricingCosts().then(() => {
    if (typeof showToast==='function') showToast('마진이 저장되었습니다', 'success');
  }).catch(() => {
    if (typeof showToast==='function') showToast('마진 저장 실패', 'error');
  });
};
document.addEventListener('click', function(e) {
  const modal = document.getElementById('pricingInputModal');
  if (modal && e.target === modal) closePricingModal();
});

