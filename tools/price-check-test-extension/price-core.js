const BEAD_ROWS = [10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220,230,240,250,260,270,280,290,300];
const BEAD_FB = (() => {
  const fb = {};
  const m2 = [85,75,65,55,45,40,35,35,35,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  const m1 = [75,65,55,45,35,30,25,25,25,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20];
  const mj = [80,70,60,50,35,35,35,35,35,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  BEAD_ROWS.forEach((t, i) => {
    fb[`bead_m2_3_t${t}`] = m2[i]; fb[`bead_m2_2_t${t}`] = m2[i]; fb[`bead_m2_1_t${t}`] = m2[i];
    fb[`bead_m1_3_t${t}`] = m1[i]; fb[`bead_m1_2_t${t}`] = m1[i]; fb[`bead_m1_1_t${t}`] = m1[i];
    fb[`bead_mj_t${t}`]   = mj[i];
  });
  return fb;
})();
const BEAD_MARGIN_KEY_MAP = {
  ia1: 'bead_m2_3', iia1: 'bead_m2_2', iiia2: 'bead_m2_1',
  ia2: 'bead_m1_3', iia2: 'bead_m1_2', iiib: 'bead_m1_1',
};
const PU_FB = {
  ic:    {40:100,50:90,60:70,70:55,80:50,90:45,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35,230:35},
  iiia:  {30:45,40:95,50:85,60:65,70:50,80:45,90:40,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30,230:30},
  iia:   {30:40,40:42,50:35,60:35,70:30,80:30,90:30,100:22,110:22,120:22,130:22,140:22,150:22,160:25,170:25,180:25,190:25,200:25,210:25,220:22,230:25,240:40,250:40,260:40},
  id_in: {30:100,40:100,50:45,60:40,70:40,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
  id_out:{50:85,60:80,70:75,80:75,90:70,100:70,110:70,120:70,130:70,140:70,150:70,160:70,170:70,180:70,190:70,200:70,210:70,220:70},
};
const PF_FB = {
  lxo:{50:35,60:35,70:35,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
  lxi:{50:45,60:45,70:45,80:45,90:45,100:45,110:45,120:45,130:45,140:45,150:45,160:45,170:45,180:45,190:45,200:45,210:45,220:45},
  kdo:{50:30,60:30,70:30,80:30,90:30,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30},
  kdi:{50:40,60:30,70:30,80:30,90:30,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30},
  imo:{50:35,60:35,70:35,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
  imi:{50:50,60:50,70:40,80:40,90:40,100:40,110:40,120:40,130:40,140:40,150:40,160:40,170:40,180:40,190:40,200:40,210:40,220:40},
};
const FR_FB = { fr_bul:{40:3000,50:4000,60:4000,70:5000}, fr_jun:{40:3000,50:4000} };
const FR_COST_DEF = { fr_bul:{40:7000,50:9000,60:13000,70:13000}, fr_jun:{40:12600,50:15000} };

function getVal(obj, key, fallback) {
  const v = obj?.[key];
  return (v != null) ? v : fallback;
}
function calcRealPrice(costPerM2, marginPerM2, t, area) {
  if (!costPerM2) return null;
  const sellPerSheet = Math.round((costPerM2 + marginPerM2) * t * area * 1.1);
  return Math.ceil(sellPerSheet / 100) * 100;
}
const ISO_DEFS = {10:35,20:70,30:60,40:60,50:60,60:60,70:60,80:60,90:60,100:60,110:60,120:60,130:60,140:60,150:60,160:60,170:60,180:60,190:55,200:55,210:55,220:55,230:55,240:55,250:55,260:55,270:55,280:55,290:55,300:55};
// 2026-09-08: 아이소핑크 1호 신설(커밋 248a760) 이후 특호(grade_id='isopink')와 원가/마진
// 필드가 t>=30 구간에서 갈라졌다 — gradeId를 안 받고 무조건 특호 필드만 보고 있어서
// 1호 매핑이 생기면 계속 특호 가격으로 잘못 계산할 뻔했다. gradeId로 분기.
function calcIsoRealPrice(data, t, gradeId) {
  const margins = data.margins || {};
  const is1ho = gradeId === '1ho';
  let cost;
  if (t <= 15) cost = data.cost_900_1800_thin1 || 0;
  else if (t <= 25) cost = data.cost_900_1800_thin2 || 0;
  else if (t <= 40) {
    // 30T~40T 구간 원가(2026-10-12 단가표에 새 구간, 값은 margins JSON에 저장) — 비어 있으면 50T~180T 원가를 그대로 쓴다(pricing.js ISO_COST_FALLBACK과 동일).
    const s30 = Number(is1ho ? (data.cost_900_1800_1ho_s30 ?? margins.cost_900_1800_1ho_s30) : (data.cost_900_1800_s30 ?? margins.cost_900_1800_s30)) || 0;
    cost = s30 || (is1ho ? data.cost_900_1800_1ho_mid : data.cost_900_1800_mid) || 0;
  }
  else if (t <= 180) cost = (is1ho ? data.cost_900_1800_1ho_mid : data.cost_900_1800_mid) || 0;
  else cost = (is1ho ? data.cost_900_1800_1ho_thick : data.cost_900_1800_thick) || 0;
  if (!cost) return null;
  const marginKey = (is1ho && t >= 30) ? `margin_iso_1ho_t${t}` : `margin_iso_t${t}`;
  const margin = getVal(margins, marginKey, ISO_DEFS[t] ?? 55);
  return Math.ceil(Math.round(t * (cost + margin) * 1.1) / 100) * 100;
}
function calcFrRealPrice(costPerM2, marginPerSheet, area) {
  if (!costPerM2) return null;
  const costPerSheet = Math.round(costPerM2 * area);
  const sellPerSheet = costPerSheet + marginPerSheet;
  const vatSell = Math.round(sellPerSheet * 1.1);
  return Math.ceil(vatSell / 100) * 100;
}
// "동일가로만 맞춤" 오버라이드(pricing.js _getOverrideId와 동일 규칙) — 정수 마진으로
// 경쟁사가를 정확히 못 맞출 때 마진 계산 대신 가격 자체를 강제 고정해둔 값. 이 필드가
// 있으면 그게 진짜 표시가라 마진 계산을 건너뛰고 그대로 써야 한다(2026-09-08, 이 체커가
// 오버라이드를 전혀 안 보고 있어서 "동일가 맞춤" 걸린 행은 항상 불일치로 잡히던 문제).
function getOverrideId(type, gradeId, t) {
  if (type === 'iso') {
    // 1호 신설 전부터 등록된 product_mapping 행들은 grade_id를 비워두거나 다른 값을
    // 써도 무조건 특호로 취급하고 있었다(calcIsoRealPrice와 동일한 이유) — 여기서
    // gradeId==='isopink'만 정확히 일치해야 한다고 해뒀더니 그 행들만 오버라이드를
    // 못 찾아서 여전히 마진 계산값(실제보다 살짝 낮음)으로 나오고 있었다. 1호만
    // 명시적으로 걸러내고 나머지는 전부 특호로 처리하도록 통일.
    if (gradeId === '1ho') return t < 30 ? `iso_price_override_t${t}` : `iso_price_override_1ho_t${t}`;
    return `iso_price_override_t${t}`;
  }
  return `${type}_price_override_${gradeId}_t${t}`;
}
function getTablePrice(mapping, pricingData) {
  if (!mapping || !pricingData) return null;
  const { product_type: type, thickness: t, area } = mapping;
  if (!area) return null;
  // 경질배수판(0.32.8) — 판매가는 단가표 코드에 고정이라 관리자 화면이 두께별 가격(pricingData.drain)을 같이 넘긴다(여기서 공식을 다시 만들지 않는다).
  if (type === 'drain') return (pricingData.drain || []).find(p => p.thickness === Number(t))?.price ?? null;
  const margins = pricingData.margins || {};
  // 아이소핑크는 기본 등급이 1호 — grade_id가 명시적으로 'isopink'(특호)가 아니면
  // (비어있음/null/'mix' 등 포함) 1호로 본다. 단품 목록 체크는 라벨이 없어서 이
  // 기본값이 곧 판정값이 된다(단품은 전부 1호 판매).
  const gradeId = (type === 'iso') ? (mapping.grade_id === 'isopink' ? 'isopink' : '1ho') : mapping.grade_id;

  const overrideId = getOverrideId(type, gradeId, t);
  const overrideVal = overrideId != null ? Number(margins[overrideId]) : NaN;
  if (Number.isFinite(overrideVal) && overrideVal > 0) return overrideVal;

  if (type === 'iso') return calcIsoRealPrice(pricingData, t, gradeId);

  if (type === 'bead') {
    const COST_MAP = { ia1:'bead_cost_ia1', iia1:'bead_cost_iia1', iiia2:'bead_cost_iiia2', ia2:'bead_cost_ia2', iia2:'bead_cost_iia2', iiib:'bead_cost_iiib', ib_09:'bead_cost_ib', ib_06:'bead_cost_ib' };
    const cost = pricingData[COST_MAP[gradeId]] || 0;
    const tKey = Math.min(300, Math.max(10, Math.round(t / 10) * 10));
    // 2026-09-08: 준불연(ib_09/ib_06)은 pricing.js에서 마진 필드를 규격별로 완전히
    // 독립시켰다(bead_mj_t{T} 공유 → bead_mj_ib_09_t{T}/bead_mj_ib_06_t{T} 분리,
    // 커밋 761c3e1) — 여기서 옛 공유 키만 보고 있어서 분리 이후 값이 바뀌어도 체커가
    // 계속 예전 값으로 계산해 실제 가격과 안 맞았다.
    const marginKey = (gradeId === 'ib_09' || gradeId === 'ib_06')
      ? `bead_mj_${gradeId}_t${tKey}`
      : `${BEAD_MARGIN_KEY_MAP[gradeId]}_t${tKey}`;
    const fallbackKey = (gradeId === 'ib_09' || gradeId === 'ib_06') ? `bead_mj_t${tKey}` : marginKey;
    const margin = getVal(margins, marginKey, getVal(margins, fallbackKey, BEAD_FB[fallbackKey] ?? 0));
    return calcRealPrice(cost, margin, t, area);
  }
  if (type === 'pu') {
    const BANDS = {
      ic:     [{min:40,max:45,id:'pu_cost_ic_b1'},{min:50,max:65,id:'pu_cost_ic_b2'},{min:70,max:300,id:'pu_cost_ic_b3'}],
      iiia:   [{min:30,max:35,id:'pu_cost_iiia_b1'},{min:40,max:45,id:'pu_cost_iiia_b2'},{min:50,max:65,id:'pu_cost_iiia_b3'},{min:70,max:230,id:'pu_cost_iiia_b4'}],
      iia:    [{min:30,max:35,id:'pu_cost_iia_b1'},{min:40,max:45,id:'pu_cost_iia_b2'},{min:50,max:65,id:'pu_cost_iia_b3'},{min:70,max:230,id:'pu_cost_iia_b4'},{min:235,max:260,id:'pu_cost_iia_b5'}],
      id_in:  [{min:30,max:30,id:'pu_cost_id_in_b1'},{min:40,max:40,id:'pu_cost_id_in_b2'},{min:50,max:70,id:'pu_cost_id_in_b3'},{min:80,max:225,id:'pu_cost_id_in_b4'}],
      id_out: [{min:50,max:60,id:'pu_cost_id_out_b1'},{min:70,max:220,id:'pu_cost_id_out_b2'}],
    };
    const band = (BANDS[gradeId] || []).find(b => t >= b.min && t <= b.max);
    if (!band) return null;
    const cost = pricingData[band.id] || 0;
    const marginKey = `pu_m_${gradeId}_t${t}`;
    const margin = getVal(margins, marginKey, PU_FB[gradeId]?.[t] ?? 0);
    return calcRealPrice(cost, margin, t, area);
  }
  if (type === 'pf') {
    const COST_MAP = { lxo_s:'pf_cost_lx_out',lxo_l:'pf_cost_lx_out', lxi_s:'pf_cost_lx_in',lxi_l:'pf_cost_lx_in', kdo_s:'pf_cost_kd_out',kdo_l:'pf_cost_kd_out', kdi_s:'pf_cost_kd_in',kdi_l:'pf_cost_kd_in', imo_s:'pf_cost_im_out',imo_l:'pf_cost_im_out', imi_s:'pf_cost_im_in',imi_l:'pf_cost_im_in' };
    const MK = { lxo_s:'lxo',lxo_l:'lxo', lxi_s:'lxi',lxi_l:'lxi', kdo_s:'kdo',kdo_l:'kdo', kdi_s:'kdi',kdi_l:'kdi', imo_s:'imo',imo_l:'imo', imi_s:'imi',imi_l:'imi' };
    const cost = pricingData[COST_MAP[gradeId]] || 0;
    const mk = MK[gradeId];
    // 2026-09-08: 소형(_s)/대형(_l) 마진도 pricing.js에서 완전히 독립시켰다(pf_m_{mk}_t{T}
    // 공유 → pf_m_{gradeId}_t{T} 분리, 커밋 761c3e1) — 옛 공유 키만 보던 걸 새 키 우선으로
    // 고치고, 없으면(마이그레이션 전 데이터) 옛 키로 폴백한다.
    const marginKey = `pf_m_${gradeId}_t${t}`;
    const legacyKey = `pf_m_${mk}_t${t}`;
    const margin = getVal(margins, marginKey, getVal(margins, legacyKey, PF_FB[mk]?.[t] ?? 35));
    return calcRealPrice(cost, margin, t, area);
  }
  if (type === 'fr') {
    const costKey = `fr_cost_${gradeId}_t${t}`;
    const costPerM2 = pricingData[costKey] || FR_COST_DEF[gradeId]?.[t] || 0;
    const marginKey = `fr_m_${gradeId}_t${t}`;
    const marginPerSheet = getVal(margins, marginKey, FR_FB[gradeId]?.[t] ?? 0);
    return calcFrRealPrice(costPerM2, marginPerSheet, area);
  }
  return null;
}

function extractThicknessMm(label) {
  // 시트 규격 표기(900x1800, 1000x2000 등)의 숫자가 두께로 잘못 잡히지 않게 먼저 지운다.
  const cleaned = String(label || '').replace(/\d+\s*[xX*×]\s*\d+/g, ' ');
  const m = cleaned.match(/(\d+)\s*T\b/i) || cleaned.match(/(\d+)\s*(?:mm|밀리|미리)\b/i);
  return m ? Number(m[1]) : null;
}

// 비드법은 모음전 엑셀(pricing.js _doBeadExport)이 등급까지 옵션축에 실어보낸다 — 등급이
// 상품 하나에 고정이 아니라 옵션마다 바뀐다. 그 export 로직을 기준(정답)으로 역파싱한다.
//   1jong/2jong: optionName1="비드법단열재 1종3호" 형태, optionName2="900x1800 30T"
//   junbul:      optionName1="심재준불연 비드법 단열재 30T", optionName2="600x1200"|"900x1800"
// (pricing.js BEAD_GRADES의 sub 필드와 정확히 일치해야 함 — 거기 값 바뀌면 여기도 같이 바꿀 것)
const BEAD_SUB_TO_GRADE_ID = {
  '2종 3호': 'ia1', '2종 2호': 'iia1', '2종 1호': 'iiia2',
  '1종 3호': 'ia2', '1종 2호': 'iia2', '1종 1호': 'iiib',
};
const BEAD_GRADE_AREA = { ia1: 1.62, iia1: 1.62, iiia2: 1.62, ia2: 1.62, iia2: 1.62, iiib: 1.62, ib_09: 1.62, ib_06: 0.72 };

// PF보드도 비드법과 마찬가지로 모음전 엑셀(pricing.js _doPfExport)이 옵션축 2개(두께+규격)를
// 쓴다 — 규격(600x1200 등 작은 사이즈 vs 큰 사이즈)에 따라 실제 등급(PF_GRADES의 _s/_l)이
// 갈린다. product_mapping에는 mk 접두어만 등록(예: 'lxo')하고, 규격 옵션값으로 _s/_l을
// 붙여 완성한다. 작은 사이즈는 전부 "600x1200"으로 동일 — 그 외 값이면 큰 사이즈로 간주.
const PF_GRADE_AREA = {
  lxo_s: 0.72, lxo_l: 2.4, lxi_s: 0.72, lxi_l: 2.4,
  kdo_s: 0.72, kdo_l: 2.4, kdi_s: 0.72, kdi_l: 2.4,
  imo_s: 0.72, imo_l: 1.2, imi_s: 0.72, imi_l: 1.2,
};

// ── 한국단열(hkdy) 몰별 적용 검사 ─────────────────────────────────────────
// 기대가격은 관리자 화면(단가표 몰별 적용 표)이 옵션마다 계산해서 넘겨준다 — 여기서 공식을 다시
// 구현하지 않는다. 여기서는 스토어 옵션 행과 우리 옵션을 짝지어 비교만 한다.
//   1) 옵션 관리코드 = 우리 상품코드
//   2) 옵션 이름(띄어쓰기·기호 무시) = 우리 상품명, 아니면 한쪽이 다른 쪽을 포함하는 후보가 딱 하나일 때
//   3) 스토어 옵션 1개·우리 옵션 1개면 그대로 짝
// 어느 것도 확실하지 않으면 추측하지 않고 "단가표에 없음"으로 남긴다.
function normalizeOptionText(text) {
  return String(text || '').toLowerCase().replace(/[×*]/g, 'x').replace(/[\s\/_\-(),.·:]+/g, '');
}
function matchHkdOptions(storeRows, options) {
  const claimed = new Set();
  const byCode = new Map();
  for (const o of options) { const key = o.code ? String(o.code).toLowerCase() : null; if (key && !byCode.has(key)) byCode.set(key, o); }
  const results = [];
  const single = storeRows.length === 1 && options.length === 1;
  for (const row of storeRows) {
    let option = null, source = null;
    const code = row.code ? String(row.code).toLowerCase() : null;
    // 코드 매칭은 다대일이다 — 스토어에서 같은 관리코드를 옵션 여러 개에 붙여 쓰는 경우(예: 이중화이트 색상 옵션
    // 수십 개가 전부 WP_DW_5_1)가 있어서, 이미 짝지어진 우리 옵션이라도 같은 코드의 스토어 행은 그 옵션의 가격과
    // 비교한다. (이름 매칭은 그대로 일대일 — 이름으로는 같은 옵션을 두 번 짝짓지 않는다.)
    if (code && byCode.has(code)) { option = byCode.get(code); source = '코드 매칭'; }
    if (!option) {
      const label = normalizeOptionText(row.label);
      const open = options.filter(o => !claimed.has(o));
      let candidates = label ? open.filter(o => normalizeOptionText(o.name) === label) : [];
      if (!candidates.length && label) candidates = open.filter(o => { const name = normalizeOptionText(o.name); return name && (name.includes(label) || label.includes(name)); });
      if (candidates.length === 1) { option = candidates[0]; source = '이름 매칭'; }
    }
    if (!option && single) { option = options[0]; source = '단일 옵션'; }
    // 즉시할인만 적용된 가격("상품 가격")으로 비교한다 — 한국단열 스토어는 판매가를 높게 적고 즉시할인을 거는
    // 상품이 많아서 할인 전 판매가로 비교하면 상품마다 할인액만큼 전부 틀어진다(2026-09-28 첫 실검사:
    // 439103571 +18,000, 439904706 +28,900). 반대로 최대할인가(알림받기·쿠폰까지 뺀 값)로 비교하면 쿠폰이
    // 걸린 상품이 틀어진다(5697937041 전 옵션 -2,000 — 알림쿠폰). 수집기가 즉시할인가를 못 찾으면
    // (instantPrice 없음) 예전처럼 최대할인가로 비교하고 그 사실을 표시한다.
    const hasInstant = Number.isFinite(row.instantPrice) && row.instantPrice > 0;
    const actual = hasInstant ? row.instantPrice : row.finalPrice;
    const priceKind = hasInstant ? '즉시할인가' : '쿠폰 포함가';
    const listPrice = Number.isFinite(row.salePrice) && row.salePrice !== actual ? row.salePrice : null;
    const maxPrice = Number.isFinite(row.finalPrice) && row.finalPrice !== actual ? row.finalPrice : null;
    if (!option) {
      results.push({ label: row.label, code: row.code || null, actual, listPrice, maxPrice, priceKind, expected: null, diff: null, status: row.soldOut ? '품절' : '단가표에 없음', source: '매칭 안 됨' });
      continue;
    }
    claimed.add(option);
    const expected = Number(option.expected);
    let status;
    if (row.soldOut) status = '품절';
    else if (option.status) status = '판매상태 불일치';
    else if (!(expected > 0)) status = '단가 확인 불가';
    else status = actual === expected ? '일치' : '불일치';
    results.push({ label: row.label, code: option.code, name: option.name, actual, listPrice, maxPrice, priceKind, expected: expected > 0 ? expected : null, diff: expected > 0 ? actual - expected : null, status, source: hasInstant ? source : source + ' · 쿠폰 포함가' });
  }
  // 우리 표엔 판매중인데 스토어에서 짝을 못 찾은 옵션 — 품절·판매중지로 둔 옵션은 빼고 알린다.
  for (const option of options) {
    if (claimed.has(option) || option.status) continue;
    results.push({ label: option.name, code: option.code, name: option.name, actual: null, listPrice: null, maxPrice: null, priceKind: null, expected: Number(option.expected) > 0 ? Number(option.expected) : null, diff: null, status: '스토어에 없음', source: '매칭 안 됨' });
  }
  return results;
}

// 한국단열 추가상품 검사 — 스토어 상품 페이지의 추가상품(collector supplements)을 관리자 화면의 추가상품 목록(catalog:
// {code,name,expected,use})과 관리코드 → 이름 순으로 짝지어 가격을 비교한다. 상품별 목록이 아니라 한국단열 전체 마스터라서
// "목록에 있는데 이 상품엔 없는 추가상품"은 알리지 않고, 스토어에 있는데 목록에 없는 것(추가상품 목록에 없음)만 알린다.
// 사용여부 N인 추가상품이 스토어에서 쓰이고 있으면(품절·사용안함이 아니면) 사용여부 불일치.
function normalizeSupplementName(text) {
  return normalizeOptionText(String(text || '').replace(/[●★☆◆■※]/g, ''));
}
function matchHkdSupplements(storeSupplements, catalog) {
  const byCode = new Map(), byName = new Map();
  for (const c of catalog || []) {
    const code = c.code ? String(c.code).toLowerCase() : null;
    if (code && !byCode.has(code)) byCode.set(code, c);
    const name = normalizeSupplementName(c.name);
    if (name && !byName.has(name)) byName.set(name, c);
  }
  const results = [];
  for (const row of storeSupplements || []) {
    const code = row.code ? String(row.code).toLowerCase() : null;
    let entry = null, source = null;
    if (code && byCode.has(code)) { entry = byCode.get(code); source = '코드 매칭'; }
    if (!entry) { const name = normalizeSupplementName(row.label); if (name && byName.has(name)) { entry = byName.get(name); source = '이름 매칭'; } }
    const actual = Number.isFinite(row.finalPrice) ? row.finalPrice : null;
    const label = '[추가상품] ' + (row.label || '');
    if (!entry) {
      results.push({ kind: '추가상품', label, code: row.code || null, actual, expected: null, diff: null, status: row.soldOut ? '품절' : '추가상품 목록에 없음', source: '매칭 안 됨' });
      continue;
    }
    const expected = Number(entry.expected);
    let status;
    if (entry.use === 'N') status = row.soldOut ? '품절' : '사용여부 불일치';
    else if (row.soldOut) status = '품절';
    else if (!(expected > 0)) status = '단가 확인 불가';
    else status = actual === expected ? '일치' : '불일치';
    results.push({ kind: '추가상품', label, code: entry.code, name: entry.name, actual, expected: expected > 0 ? expected : null, diff: expected > 0 && actual != null ? actual - expected : null, status, source });
  }
  return results;
}

// 옵션 1개(row)를 보고 실제 계산에 쓸 {gradeId, thickness, area}를 알아낸다.
// 비드법/PF보드가 아니면 단순히 mapping의 고정 grade_id/area + 라벨에서 두께만 뽑으면 된다.
function resolveOptionMapping(mapping, row) {
  if (mapping.product_type === 'pf') {
    const opt2 = String(row.optionName2 || '').trim();
    const suffix = opt2 === '600x1200' ? '_s' : '_l';
    const gradeId = `${mapping.grade_id}${suffix}`;
    const t = extractThicknessMm(row.optionName1);
    return (t == null || !PF_GRADE_AREA[gradeId]) ? null : { gradeId, thickness: t, area: PF_GRADE_AREA[gradeId] };
  }
  if (mapping.product_type === 'iso') {
    // 2026-09-10: 아이소핑크 옵션 등급은 라벨의 "특호"/"1호" 키워드로 행마다 판정한다.
    //   • 통합 모음전: 옵션마다 "아이소핑크 KS정품 1호|특호 / 900x1800 30T" → 키워드로 갈림
    //   • 단품(두께 1개) + 1호/특호 선택옵션: "1호"/"특호" 옵션 → 키워드로 갈림, 두께는
    //     상품명/매핑(thickness)에서
    //   • 키워드가 전혀 없는 행(단품 기본옵션 등)은 product_mapping.grade_id로 판정하되,
    //     아이소핑크 기본 등급은 1호이므로 'isopink'가 명시된 경우만 특호로 본다.
    const combined = [row.label, row.optionName1, row.optionName2].map(x => String(x || '')).join(' ');
    const t = extractThicknessMm(row.optionName2) ?? extractThicknessMm(row.optionName1)
      ?? extractThicknessMm(combined) ?? (Number(mapping.thickness) || null);
    if (t == null) return null;
    let gradeId;
    if (/특호/.test(combined)) gradeId = 'isopink';
    else if (/1호/.test(combined)) gradeId = '1ho';
    else gradeId = mapping.grade_id === 'isopink' ? 'isopink' : '1ho';
    return { gradeId, thickness: t, area: mapping.area };
  }
  if (mapping.product_type !== 'bead') {
    // 경질배수판은 옵션 이름에 두께가 없으면(단품) 매핑에 적은 두께를 쓴다.
    const t = extractThicknessMm(row.label) ?? (mapping.product_type === 'drain' ? (Number(mapping.thickness) || null) : null);
    return t == null ? null : { gradeId: mapping.grade_id, thickness: t, area: mapping.area };
  }
  // 준불연: optionName2가 "600x1200"/"900x1800" 그 자체(두께 표기가 없음)면 이쪽
  const opt2 = String(row.optionName2 || '').trim();
  if (opt2 === '600x1200' || opt2 === '900x1800') {
    const gradeId = opt2 === '600x1200' ? 'ib_06' : 'ib_09';
    const t = extractThicknessMm(row.optionName1);
    return t == null ? null : { gradeId, thickness: t, area: BEAD_GRADE_AREA[gradeId] };
  }
  // 1종/2종: optionName1에서 "1종3호" 같은 걸 읽어 등급으로 역매칭, 두께는 optionName2에서
  const jongMatch = String(row.optionName1 || '').match(/([12]종)\s*(\d호)/);
  if (!jongMatch) return null;
  const subKey = `${jongMatch[1]} ${jongMatch[2]}`;
  const gradeId = BEAD_SUB_TO_GRADE_ID[subKey];
  const t = extractThicknessMm(row.optionName2);
  if (!gradeId || t == null) return null;
  return { gradeId, thickness: t, area: BEAD_GRADE_AREA[gradeId] };
}

