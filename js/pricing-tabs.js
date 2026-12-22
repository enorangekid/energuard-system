// pricing-tabs.js — 탭 화면 생성·회사 선택·전체 엑셀 저장
// 2026-12-22 pricing.js를 나눔. 로드 순서를 지켜야 한다: pricing.js → pricing-save.js → pricing-tabs.js → pricing-moeum-excel.js → pricing-app.js
/* ═══════════════════════════════════════
   탭 HTML 동적 생성
═══════════════════════════════════════ */
function _resultThead(extraCols, sellUnit) {
  /* sellUnit: 'mm' = mm당 판매가(아이소핑크), 'm2' = m²당 판매가(기타) */
  const sellLabel = sellUnit === 'mm' ? 'mm당<br>판매가' : 'm²당<br>판매가';
  return `<thead>
    <tr>
      ${extraCols.map(c=>`<th rowspan="2">${c}</th>`).join('')}
      <th rowspan="2" class="th-thick">두께<br>(mm)</th>
      <th rowspan="2">원가</th><th rowspan="2">마진</th><th rowspan="2">${sellLabel}</th>
      <th rowspan="2">장당원가<br><span class="pricing-th-tiny">VAT포함</span></th>
      <th rowspan="2">장당판매가<br><span class="pricing-th-tiny">VAT포함</span></th>
      <th rowspan="2" class="pricing-col-highlight">실제<br>장당판매가</th>
      <th rowspan="2" class="pricing-col-diff">이전<br>대비</th>
      <th colspan="5" class="pricing-col-margin-group">마진 분석</th>
      <th rowspan="2" class="pricing-col-diff">마진율<br>이전대비</th>
    </tr>
    <tr>
      <th class="pricing-col-margin">마진금액</th>
      <th class="pricing-col-margin">부가세</th>
      <th class="pricing-col-margin">수수료 6%</th>
      <th class="pricing-col-margin">장당마진</th>
      <th class="pricing-col-margin">순수마진율</th>
    </tr>
  </thead>`;
}
function _costCard(tabId, modalType, titleSub, tableBodyHtml, hiddenHtml) {
  const monthId = tabId === 'isopink' ? 'cost_base_month' : `${tabId}_base_month`;
  return `<div class="card pricing-cost-card">
    <div class="pricing-section-title">원가 입력 <span class="pricing-section-sub">— ${titleSub}</span></div>
    <div class="pricing-cost-footer">
      <div class="pricing-base-month-wrap">
        <label class="pricing-base-month-label">단가 기준 년월</label>
        <input type="month" id="${monthId}" class="pricing-input-field pricing-month-field" oninput="syncBaseMonth(this.value)">
      </div>
      <button class="pricing-margin-edit-btn" onclick="openPricingModal('${modalType}')">
        <i class="fa-solid fa-sliders"></i> 마진 편집
      </button>
      <button type="button" class="pricing-margin-edit-btn" onclick="openPriceCheckTest('${tabId}')" title="지금 보고 있는 카테고리 상품을 실제 적용 단가와 비교합니다(다른 카테고리도 창에서 바로 바꿀 수 있음)">스토어 가격검사</button>
      <button type="button" class="pricing-margin-edit-btn" onclick="openCompetitorPriceCheck('${tabId}')" title="이 탭에 등록해둔 경쟁사 가격/링크가 실제 스마트스토어 가격과 같은지 확인합니다(스마트스토어 링크만 지원)">
        <i class="fa-solid fa-people-arrows"></i> 경쟁사 가격 확인
      </button>
      <button class="pricing-margin-edit-btn" onclick="autoMatchCompetitorPrice()" title="두께별 경쟁사 최저가보다 100원 단위로 한 단계 낮게 마진을 맞추고, 그로 인한 두께 역전도 같이 보정합니다. 비교할 경쟁가가 없는 두께는 마진을 추가 인상하지 않습니다(아이소핑크/비드법/PU/PF는 지금 선택된 등급 기준)">
        <i class="fa-solid fa-bolt"></i> 경쟁사 최저가 맞춤
      </button>
      ${tabId === 'isopink' ? `<span style="display:inline-flex;align-items:center;gap:6px">
        <select id="isopinkGradeGapRate" class="pricing-margin-edit-btn" aria-label="특호 대비 1호 할인율" title="특호 대비 1호 할인율" style="width:auto;cursor:pointer">
          <option value="1">1%</option><option value="2">2%</option><option value="3" selected>3%</option><option value="4">4%</option><option value="5">5%</option>
        </select>
        <button class="pricing-margin-edit-btn" onclick="alignIsopinkGradeGap()" title="특호 대비 선택한 할인율(%)로 1호 판매가를 계산하고 100원 단위로 반올림합니다. 1호 경쟁가가 있는 두께와 특호 가격은 유지합니다. 경쟁사 최저가 맞춤 후 사용하세요.">
        <i class="fa-solid fa-arrows-left-right"></i> 1호·특호 비율 맞춤
      </button></span>` : ''}
      ${tabId === 'bead' ? `<button class="pricing-margin-edit-btn" onclick="checkBeadHoPriceOrder()" title="1종과 2종을 각각 검사합니다. 같은 두께에서 1호 > 2호 > 3호인지 확인하며 가격은 변경하지 않습니다.">
        <i class="fa-solid fa-check-double"></i> 호수별 가격 검증
      </button>` : ''}
      ${tabId === 'pu' ? `<button class="pricing-margin-edit-btn" onclick="checkPuHoPriceOrder()" title="같은 두께에서 2종1호 > 2종2호인지 확인합니다. 가격은 변경하지 않습니다.">
        <i class="fa-solid fa-check-double"></i> 2종1호·2종2호 가격 검증
      </button>` : ''}
      ${tabId === 'pf' ? `<button class="pricing-margin-edit-btn" onclick="checkPfBrandPriceOrder()" title="같은 종류·두께의 ㎡당 판매가로 LX > 국내산 > 수입산인지 검증합니다. 가격은 변경하지 않습니다.">
        <i class="fa-solid fa-check-double"></i> 브랜드 가격 검증
      </button>` : ''}
      <button class="pricing-margin-edit-btn" onclick="checkThicknessPriceOrder('${tabId}')" title="각 등급 안에서 두께가 두꺼울수록 가격이 비싼지(역전/동일가 없는지) 확인합니다. 가격은 변경하지 않습니다.">
        <i class="fa-solid fa-arrow-down-1-9"></i> 두께 역전 검증
      </button>
    </div>
    <div class="pricing-cost-card-inner">
      <div class="pricing-input-table-wrap">${tableBodyHtml}</div>
    </div>
    <div style="display:none">${hiddenHtml}</div>
  </div>`;
}
function _resultCard(title, specBadge, subtabBarHtml, tableHtml) {
  return `<div class="card pricing-result-card">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${title}<span class="pricing-spec-badge">${specBadge}</span></div>
      <span class="pricing-result-hint">수수료 6% 기준</span>
    </div>
    ${subtabBarHtml}
    <div class="pricing-table-scroll">${tableHtml}</div>
  </div>`;
}
function _hiddenFields(ids, recalcFn) {
  return ids.map(id => `<input type="text" id="${id}" oninput="${recalcFn}()"><span id="diff_${id}"></span>`).join('');
}

/* ── 아이소핑크 탭 ── */
function buildIsopinkTab() {
  // 2026-09-08: 1호(10~300T) 신설 — 특호와 겹치는 30T~180T/185T+ 구간은 독립 원가 필드
  // (cost_900_1800_1ho_mid/thick), 안 겹치는 10T~25T는 특호도 안 쓰던 thin1/thin2를 같이 씀.
  const costTableHtml = `
    <table class="pricing-cost-unified-table">
      <colgroup><col style="width:150px"><col style="width:140px"><col style="width:155px"><col style="width:80px"></colgroup>
      <thead><tr><th>품명</th><th>두께 구간</th><th>원가 (원/mm)<br><span class="pricing-th-tiny" style="font-weight:400;color:#94a3b8">= 원/m² ÷ 두께(mm)</span></th><th class="pricing-col-diff">이전대비</th></tr></thead>
      <tbody>
        <tr class="pcut-grade-row">
          <td rowspan="5" class="pcut-name-cell pcut-grade1">Ⅱ-A<br><span class="pcut-name-sub">압출법 단열재<br>(1호)</span></td>
          <td><span class="pricing-range-label">10T ~ 15T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_thin1" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_thin1"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">20T ~ 25T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_thin2" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_thin2"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">30T ~ 40T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_1ho_s30" class="pricing-input-field pcut-cost-field" placeholder="비우면 50T~180T 값" title="비워 두면 50T~180T 원가를 그대로 씁니다" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_1ho_s30"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">50T ~ 180T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_1ho_mid" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_1ho_mid"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">185T 이상</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_1ho_thick" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_1ho_thick"><span class="pcut-diff-empty">—</span></td>
        </tr>
        <tr class="pcut-grade-row">
          <td rowspan="3" class="pcut-name-cell pcut-special">Ⅱ-B-2<br><span class="pcut-name-sub">압출법 단열재<br>(특호)</span></td>
          <td><span class="pricing-range-label">30T ~ 40T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_s30" class="pricing-input-field pcut-cost-field" placeholder="비우면 50T~180T 값" title="비워 두면 50T~180T 원가를 그대로 씁니다" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_s30"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">50T ~ 180T</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_mid" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_mid"><span class="pcut-diff-empty">—</span></td>
        </tr><tr>
          <td><span class="pricing-range-label">185T 이상</span></td>
          <td><input type="text" inputmode="numeric" id="cost_900_1800_thick" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcIsopink()"></td>
          <td class="pcut-diff-cell" id="diff_cost_900_1800_thick"><span class="pcut-diff-empty">—</span></td>
        </tr>
      </tbody>
    </table>`;
  const marginIds   = ISOPINK_GRADES.flatMap(g => g.rows.map(t => _getMarginId('isopink', g, t)));
  const overrideIds = ISOPINK_GRADES.flatMap(g => g.rows.map(t => _getOverrideId('isopink', g, t)));
  const hiddenHtml = _hiddenFields(marginIds, 'recalcIsopink') + _hiddenFields(overrideIds, 'recalcIsopink');
  const subtabBar = `<div class="bead-subtab-bar">
    ${ISOPINK_GRADES.map((g,i)=>`<button class="bead-subtab isopink-subtab${i===0?' active':''}" onclick="setIsopinkSubtab('${g.id}',this)">${g.label}<span class="bead-subtab-sub">${g.sub}</span></button>`).join('')}
  </div>`;
  const resultTableHtml = `<table class="pricing-table">
    <colgroup>
      <col style="width:100px"><col style="width:60px"><col style="width:72px"><col style="width:55px"><col style="width:72px">
      <col style="width:90px"><col style="width:90px"><col style="width:90px"><col style="width:72px">
      <col style="width:85px"><col style="width:72px"><col style="width:70px"><col style="width:70px"><col style="width:66px"><col style="width:66px">
    </colgroup>
    ${_resultThead(['품명'], 'mm')}
    <tbody id="isopinkTableBody"></tbody>
  </table>`;
  document.getElementById('pricing-tab-isopink').innerHTML =
    _costCard('isopink','isopink','매월 업체 고지 단가 기준으로 변경된 항목만 수정하세요', costTableHtml, hiddenHtml) +
    _resultCard('아이소핑크 단가표','규격: 900×1800mm', subtabBar, resultTableHtml);
}

/* ── 비드법 탭 ── */
function buildBeadTab() {
  const costGrades = [
    { id:'ia1',   cls:'pcut-grade1',  label:'2종',   name:'I-A-1 (2종 3호)',   rowspan:3 },
    { id:'iia1',  cls:'pcut-grade1',  label:null,    name:'II-A-1 (2종 2호)',  rowspan:0 },
    { id:'iiia2', cls:'pcut-grade1',  label:null,    name:'III-A-2 (2종 1호)', rowspan:0 },
    { id:'ia2',   cls:'pcut-special', label:'1종',   name:'I-A-2 (1종 3호)',   rowspan:3 },
    { id:'iia2',  cls:'pcut-special', label:null,    name:'II-A-2 (1종 2호)',  rowspan:0 },
    { id:'iiib',  cls:'pcut-special', label:null,    name:'III-B (1종 1호)',   rowspan:0 },
    { id:'ib',    cls:'bead-junbul',  label:'준불연', name:'I-B (준불연)',      rowspan:1 },
  ];
  const costRows = costGrades.map((g, i) => `
    <tr${i===0||i===3||i===6?' class="pcut-grade-row"':''}>
      ${g.rowspan>0?`<td rowspan="${g.rowspan}" class="pcut-name-cell ${g.cls}" style="border-bottom:none !important;">${g.label}</td>`:''}
      <td><span class="pricing-range-label">${g.name}</span></td>
      <td><input type="text" inputmode="numeric" id="bead_cost_${g.id}" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcBead()"></td>
      <td class="pcut-diff-cell" id="diff_bead_cost_${g.id}"><span class="pcut-diff-empty">—</span></td>
    </tr>`).join('');
  const costTableHtml = `<table class="pricing-cost-unified-table">
    <colgroup><col style="width:80px"><col style="width:210px"><col style="width:155px"><col style="width:80px"></colgroup>
    <thead><tr><th>종류</th><th>품명</th><th>단가 (원/m²)</th><th class="pricing-col-diff">이전대비</th></tr></thead>
    <tbody>${costRows}</tbody>
  </table>`;
  const hiddenHtml = _hiddenFields(BEAD_ROWS.flatMap(t=>[`bead_m2_3_t${t}`,`bead_m2_2_t${t}`,`bead_m2_1_t${t}`,`bead_m1_3_t${t}`,`bead_m1_2_t${t}`,`bead_m1_1_t${t}`,`bead_mj_ib_09_t${t}`,`bead_mj_ib_06_t${t}`]),'recalcBead')
    + _hiddenFields(BEAD_GRADES.flatMap(g => BEAD_ROWS.map(t => _getOverrideId('bead', g, t))), 'recalcBead');
  const subtabBar = `<div class="bead-subtab-bar">
    ${BEAD_GRADES.map((g,i)=>`<button class="bead-subtab${i===0?' active':''}" onclick="setBeadSubtab('${g.id}',this)">${g.label}<span class="bead-subtab-sub">${g.sub}</span></button>`).join('')}
  </div>`;
  const resultTableHtml = `<table class="pricing-table">
    <colgroup>
      <col style="width:100px"><col style="width:60px"><col style="width:72px"><col style="width:55px"><col style="width:72px">
      <col style="width:90px"><col style="width:90px"><col style="width:90px"><col style="width:72px">
      <col style="width:85px"><col style="width:72px"><col style="width:70px"><col style="width:70px"><col style="width:66px"><col style="width:66px">
    </colgroup>
    ${_resultThead(['품명'])}
    <tbody id="beadTableBody"></tbody>
  </table>`;
  document.getElementById('pricing-tab-bead').innerHTML =
    _costCard('bead','bead','품종별 m²당 원가를 입력하세요', costTableHtml, hiddenHtml) +
    _resultCard('비드법 단열재 단가표','규격: 900×1800mm / 600×1200mm(준불연)', subtabBar, resultTableHtml);
}

/* ── 경질우레탄 탭 ── */
function buildPuTab() {
  const ordered = [
    { g:PU_GRADES.find(g=>g.id==='id_out'), cls:'pu-id-out', label:'I-D', sub:'심재 준불연' },
    { g:PU_GRADES.find(g=>g.id==='id_in'),  cls:'pu-id',     label:'I-D', sub:'준불연' },
    { g:PU_GRADES.find(g=>g.id==='iia'),    cls:'pu-iia',    label:'II-A',         sub:'2종 2호' },
    { g:PU_GRADES.find(g=>g.id==='iiia'),   cls:'pu-iiia',   label:'III-A',        sub:'2종 1호' },
    { g:PU_GRADES.find(g=>g.id==='ic'),     cls:'pu-ic',     label:'I-C',          sub:'1종 3호' },
  ];
  const gradeTables = ordered.map(({ g, cls, label, sub }) => `
    <table class="pricing-cost-unified-table pu-cost-sub-table">
      <colgroup><col style="width:27%"><col style="width:28%"><col style="width:31%"><col style="width:14%"></colgroup>
      <thead><tr><th>품명</th><th>두께 구간</th><th>단가 (원/m²)</th><th class="pricing-col-diff">이전<br>대비</th></tr></thead>
      <tbody>${g.costBands.map((band, bi) => `
        <tr${bi===0?' class="pcut-grade-row"':''}>
          ${bi===0?`<td rowspan="${g.costBands.length}" class="pcut-name-cell ${cls}">${label}<br><span class="pcut-name-sub">${sub}</span></td>`:''}
          <td><span class="pricing-range-label">${band.label}</span></td>
          <td><input type="text" inputmode="numeric" id="${band.costId}" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcPu()"></td>
          <td class="pcut-diff-cell" id="diff_${band.costId}"><span class="pcut-diff-empty">—</span></td>
        </tr>`).join('')}
      </tbody>
    </table>`).join('');
  const hiddenIds = [...new Set(PU_GRADES.flatMap(g=>[...g.rows.map(t=>`pu_m_${g.id}_t${t}`),...g.costBands.map(b=>b.costId)]))];
  const subtabBar = `<div class="bead-subtab-bar">
    ${PU_GRADES.map((g,i)=>`<button class="bead-subtab pu-subtab${i===0?' active':''}" onclick="setPuSubtab('${g.id}',this)">${g.label}<span class="bead-subtab-sub">${g.sub2}</span></button>`).join('')}
  </div>`;
  const resultTableHtml = `<table class="pricing-table">
    <colgroup>
      <col style="width:100px"><col style="width:60px"><col style="width:72px"><col style="width:55px"><col style="width:72px">
      <col style="width:90px"><col style="width:90px"><col style="width:90px"><col style="width:72px">
      <col style="width:85px"><col style="width:72px"><col style="width:70px"><col style="width:70px"><col style="width:66px"><col style="width:66px">
    </colgroup>
    ${_resultThead(['품명'])}
    <tbody id="puTableBody"></tbody>
  </table>`;
  const puOverrideIds = PU_GRADES.flatMap(g => g.rows.map(t => _getOverrideId('pu', g, t)));
  document.getElementById('pricing-tab-pu').innerHTML =
    _costCard('pu','pu','품종별 m²당 원가를 입력하세요', `<div class="pu-cost-tables-row">${gradeTables}</div>`, _hiddenFields(hiddenIds,'recalcPu') + _hiddenFields(puOverrideIds,'recalcPu')) +
    _resultCard('경질우레탄보드 단가표','규격: 1000×2000mm', subtabBar, resultTableHtml);
}

/* ── PF 보드 탭 ── */
function buildPfTab() {
  /* PF 원가 테이블: 품명(rowspan2) | 부위 | 단가(m²) | 이전대비 */
  const pfGroups = [
    { nameCell:'I-C 페놀보드<br><span class="pcut-name-sub">(LX: 국내산)</span>', cls:'pf-lx-cell',
      rows:[
        { id:'lx_out', use:'심재 외벽용',   useClass:'pf-use-out' },
        { id:'lx_in',  use:'내단열 내벽용', useClass:'pf-use-in'  },
      ]
    },
    { nameCell:'I-C 페놀보드<br><span class="pcut-name-sub">(국내산)</span>', cls:'pf-kd-cell',
      rows:[
        { id:'kd_out', use:'심재 외벽용',   useClass:'pf-use-out' },
        { id:'kd_in',  use:'내단열 내벽용', useClass:'pf-use-in'  },
      ]
    },
    { nameCell:'I-C 페놀보드<br><span class="pcut-name-sub">(수입산)</span>', cls:'pf-im-cell',
      rows:[
        { id:'im_out', use:'심재 외벽용',   useClass:'pf-use-out' },
        { id:'im_in',  use:'내단열 내벽용', useClass:'pf-use-in'  },
      ]
    },
  ];
  const costRows = pfGroups.map(grp =>
    grp.rows.map((row, ri) => `
    <tr class="pcut-grade-row">
      ${ri === 0 ? `<td rowspan="${grp.rows.length}" class="pcut-name-cell ${grp.cls}">${grp.nameCell}</td>` : ''}
      <td><span class="pricing-range-label ${row.useClass}">${row.use}</span></td>
      <td><input type="text" inputmode="numeric" id="pf_cost_${row.id}" class="pricing-input-field pcut-cost-field" placeholder="0" oninput="recalcPf()"></td>
      <td class="pcut-diff-cell" id="diff_pf_cost_${row.id}"><span class="pcut-diff-empty">—</span></td>
    </tr>`).join('')
  ).join('');
  const costTableHtml = `<table class="pricing-cost-unified-table">
    <colgroup>
      <col style="width:155px">
      <col style="width:100px">
      <col style="width:155px">
      <col style="width:70px">
    </colgroup>
    <thead><tr><th>품명</th><th>부위</th><th>단가 (원/m²)</th><th class="pricing-col-diff">이전대비</th></tr></thead>
    <tbody>${costRows}</tbody>
  </table>`;
  const hiddenHtml = _hiddenFields([...new Set(PF_GRADES.map(g => g.mk))].flatMap(mk => PF_ROWS.map(t => `pf_base_${mk}_t${t}`)), 'recalcPf')
    + _hiddenFields(PF_GRADES.flatMap(g => PF_ROWS.map(t => _getMarginId('pf', g, t))),'recalcPf')
    + _hiddenFields(PF_GRADES.flatMap(g => PF_ROWS.map(t => _getOverrideId('pf', g, t))), 'recalcPf');
  const subtabGroups = [
    { label:'LX 국내산', cls:'pf-lx-label', tabs:[
      {id:'lxo_s',text:'I-C',sub:'심재 준불연 0.6×1.2'},{id:'lxo_l',text:'I-C',sub:'심재 준불연 1.2×2'},
      {id:'lxi_s',text:'I-C',sub:'준불연 0.6×1.2'},{id:'lxi_l',text:'I-C',sub:'준불연1.2×2'}]},
    { label:'국내산', cls:'pf-kd-label', tabs:[
      {id:'kdo_s',text:'I-C',sub:'심재 준불연 0.6×1.2'},{id:'kdo_l',text:'I-C',sub:'심재 준불연 1.2×2'},
      {id:'kdi_s',text:'I-C',sub:'준불연 0.6×1.2'},{id:'kdi_l',text:'I-C',sub:'준불연 1.2×2'}]},
    { label:'수입산', cls:'pf-im-label', tabs:[
      {id:'imo_s',text:'I-C',sub:'심재 준불연 0.6×1.2'},{id:'imo_l',text:'I-C',sub:'심재 준불연 1×1.2'},
      {id:'imi_s',text:'I-C',sub:'준불연 0.6×1.2'},{id:'imi_l',text:'I-C',sub:'준불연 1×1.2'}]},
  ];
  let firstTab = true;
  const subtabBar = `<div class="bead-subtab-bar pf-subtab-bar">
    ${subtabGroups.map(grp=>`<div class="pf-subtab-group">
      <span class="pf-subtab-group-label ${grp.cls}">${grp.label}</span>
      ${grp.tabs.map(t=>{
        const a = firstTab?' active':''; if(firstTab) firstTab=false;
        return `<button class="pf-subtab bead-subtab${a}" onclick="setPfSubtab('${t.id}',this)">${t.text}<span class="bead-subtab-sub">${t.sub}</span></button>`;
      }).join('')}
    </div>`).join('')}
  </div>`;
  const resultTableHtml = `<table class="pricing-table">
    <colgroup>
      <col style="width:100px"><col style="width:60px"><col style="width:72px"><col style="width:55px"><col style="width:72px">
      <col style="width:90px"><col style="width:90px"><col style="width:90px"><col style="width:72px">
      <col style="width:85px"><col style="width:72px"><col style="width:70px"><col style="width:70px"><col style="width:66px"><col style="width:66px">
    </colgroup>
    ${_resultThead(['품명'])}
    <tbody id="pfTableBody"></tbody>
  </table>`;
  document.getElementById('pricing-tab-pf').innerHTML =
    _costCard('pf','pf','품종별 m²당 원가를 입력하세요', costTableHtml, hiddenHtml) +
    _resultCard('PF 보드 단가표','규격: 600×1200mm / 1200×2000mm / 1000×1200mm(수입산)', subtabBar, resultTableHtml);
}

/* ── 불연단열재 탭 ── */
function buildFrTab() {
  const costGrades = [
    { grade: FR_GRADES[0], cls:'fr-bul-cell',  label:'불연',   name:'불연 열반사단열재 (1×1.2m)',   rowspan:FR_GRADES[0].rows.length },
    { grade: FR_GRADES[1], cls:'fr-jun-cell',  label:'준불연', name:'준불연 열반사단열재 (1×1.2m)', rowspan:FR_GRADES[1].rows.length },
  ];
  const costRows = costGrades.map(({ grade, cls, label, name, rowspan }, gi) =>
    grade.rows.map((t, bi) => `
    <tr${bi===0?' class="pcut-grade-row"':''}>
      ${bi===0 ? `<td rowspan="${rowspan}" class="pcut-name-cell ${cls}" style="border-bottom:none !important;">${label}</td>` : ''}
      <td><span class="pricing-range-label">${t}T</span></td>
      <td><input type="text" inputmode="numeric" id="fr_cost_${grade.id}_t${t}" class="pricing-input-field pcut-cost-field" placeholder="${FR_COST_DEFAULTS[grade.costId]?.[t] ?? 0}" oninput="recalcFr()"></td>
      <td class="pcut-diff-cell" id="diff_fr_cost_${grade.id}_t${t}"><span class="pcut-diff-empty">—</span></td>
    </tr>`).join('')
  ).join('');
  const costTableHtml = `<table class="pricing-cost-unified-table">
    <colgroup><col style="width:80px"><col style="width:210px"><col style="width:155px"><col style="width:80px"></colgroup>
    <thead><tr><th>종류</th><th>두께</th><th>단가 (원/m²)</th><th class="pricing-col-diff">이전대비</th></tr></thead>
    <tbody>${costRows}</tbody>
  </table>`;
  const hiddenHtml = _hiddenFields(
    FR_GRADES.flatMap(g => g.rows.map(t => `fr_m_${g.id}_t${t}`)), 'recalcFr'
  ) + _hiddenFields(
    FR_GRADES.flatMap(g => g.rows.map(t => _getOverrideId('fr', g, t))), 'recalcFr'
  );
  const subtabBar = `<div class="bead-subtab-bar">
    ${FR_GRADES.map((g, i) => `<button class="fr-subtab bead-subtab${i===0?' active':''}" onclick="setFrSubtab('${g.id}',this)">${g.label}<span class="bead-subtab-sub">${g.sub1}</span></button>`).join('')}
  </div>`;
  const resultTableHtml = `<table class="pricing-table">
    <colgroup>
      <col style="width:100px"><col style="width:55px">
      <col style="width:75px"><col style="width:80px">
      <col style="width:85px"><col style="width:85px"><col style="width:90px">
      <col style="width:90px"><col style="width:72px">
      <col style="width:80px"><col style="width:72px"><col style="width:72px"><col style="width:75px"><col style="width:66px"><col style="width:66px">
    </colgroup>
    <thead>
      <tr>
        <th rowspan="2">품명</th>
        <th rowspan="2" class="th-thick">두께<br>(mm)</th>
        <th rowspan="2">m²당<br>원가</th>
        <th rowspan="2">장당<br>마진</th>
        <th rowspan="2">장당원가<br><span class="pricing-th-tiny">VAT미포함</span></th>
        <th rowspan="2">장당판매가<br><span class="pricing-th-tiny">VAT미포함</span></th>
        <th rowspan="2">VAT포함<br>판매가</th>
        <th rowspan="2" class="pricing-col-highlight">최종<br>판매가</th>
        <th rowspan="2" class="pricing-col-diff">이전<br>대비</th>
        <th colspan="5" class="pricing-col-margin-group">마진 분석</th>
        <th rowspan="2" class="pricing-col-diff">마진율<br>이전대비</th>
      </tr>
      <tr>
        <th class="pricing-col-margin">마진금액</th>
        <th class="pricing-col-margin">부가세</th>
        <th class="pricing-col-margin">수수료 6%</th>
        <th class="pricing-col-margin">순수마진</th>
        <th class="pricing-col-margin">마진율</th>
      </tr>
    </thead>
    <tbody id="frTableBody"></tbody>
  </table>`;
  document.getElementById('pricing-tab-fr').innerHTML =
    _costCard('fr', 'fr', '품종별 m²당 원가를 입력하세요', costTableHtml, hiddenHtml) +
    _resultCard('불연단열재 단가표', '규격: 1000×1200mm', subtabBar, resultTableHtml);
}

/* ── 최초 실행 ── */
function initPricingTabs() {
  buildIsopinkTab();
  buildBeadTab();
  buildPuTab();
  buildPfTab();
  buildFrTab();
}
document.addEventListener('DOMContentLoaded', initPricingTabs);

/* ═══════════════════════════════════════
   회사 선택 (에너가드컴퍼니 / 한국단열 / 앱가격)
   업무노트의 일반노트/프로젝트 .store-chips 드롭박스와 같은 패턴(2026-08-18).
   한국단열은 아직 자체 단가 데이터가 없어 "준비중" 안내만 보여준다.
═══════════════════════════════════════ */
const PRICING_COMPANY_LABELS = { energuard: '에너가드컴퍼니', hkd: '한국단열', app: '앱가격' };
let _lastEnerguardTab = 'isopink';

document.addEventListener('click', (e) => {
    const chips = document.getElementById('pricingCompanyChips');
    if (!chips) return;
    if (e.target.closest('[data-action="toggle-pricing-company-menu"]')) {
        chips.classList.toggle('open');
        return;
    }
    const option = e.target.closest('[data-pricing-company]');
    if (option) {
        chips.classList.remove('open');
        setPricingCompany(option.dataset.pricingCompany);
        return;
    }
    if (!e.target.closest('#pricingCompanyChips')) chips.classList.remove('open');
});

window.setPricingCompany = function(company) {
    const label = document.getElementById('pricingCompanyLabel');
    if (label) label.textContent = PRICING_COMPANY_LABELS[company] || company;
    document.querySelectorAll('#pricingCompanyChips [data-pricing-company]').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.pricingCompany === company);
    });

    const tabsBar    = document.getElementById('pricingTabsBar');
    const comingSoon = document.getElementById('pricingComingSoon');
    const bodyWrap   = document.getElementById('pricingBodyWrap');
    const headerRight = document.getElementById('pricingHeaderRight');
    const appHeaderRight = document.getElementById('pricingAppHeaderRight');
    // 한국단열 전용 영역(js/pricing-hankook.js) — 에너가드컴퍼니 영역과 완전히 분리되어
    // 별도 탭바/바디를 가진다(2026-09-04, 그 전까지는 "준비중" 안내만 있었음).
    const hkTabsBar  = document.getElementById('hkPricingTabsBar');
    const hkBodyWrap = document.getElementById('hkPricingBodyWrap');

    comingSoon.style.display = 'none'; // 더 이상 안 씀, 하위호환으로만 유지

    // 한국단열 헤드 우측(최근 저장/실제 적용가/이력/단가표 저장)은 한국단열일 때만 보인다.
    const hkHeaderRight = document.getElementById('hkPricingHeaderRight');
    if (hkHeaderRight) hkHeaderRight.style.display = company === 'hkd' ? '' : 'none';

    if (company === 'hkd') {
        tabsBar.style.display = 'none';
        bodyWrap.style.display = 'none';
        headerRight.style.display = 'none';
        appHeaderRight.style.display = 'none';
        if (hkTabsBar)  hkTabsBar.style.display = '';
        if (hkBodyWrap) hkBodyWrap.style.display = '';
        if (typeof window.resetHkPricingView === 'function') window.resetHkPricingView();
        return;
    }

    if (hkTabsBar)  hkTabsBar.style.display = 'none';
    if (hkBodyWrap) hkBodyWrap.style.display = 'none';
    bodyWrap.style.display = '';

    if (company === 'app') {
        tabsBar.style.display = 'none';
        headerRight.style.display = 'none';
        appHeaderRight.style.display = 'flex';
        setPricingTab('app', null);
    } else {
        tabsBar.style.display = '';
        headerRight.style.display = '';
        appHeaderRight.style.display = 'none';
        setPricingTab(_lastEnerguardTab, document.querySelector(`.pricing-tab[onclick*="'${_lastEnerguardTab}'"]`));
    }
};

// setPricingTab이 material 탭(아이소핑크 등)으로 이동할 때마다 "마지막 선택"을 기억해둔다 —
// 앱가격에서 에너가드컴퍼니로 돌아올 때 그 탭으로 복귀시키기 위함.
const _origSetPricingTab = window.setPricingTab;
window.setPricingTab = function(tabId, el) {
    _origSetPricingTab(tabId, el);
    if (tabId !== 'app') _lastEnerguardTab = tabId;
};
/* ═══════════════════════════════════════
   엑셀 저장 — 모든 탭 전체 데이터
   SheetJS(XLSX) CDN 사용
═══════════════════════════════════════ */
/* 서식(색·테두리·숫자 표시형식·틀 고정)은 SheetJS 무료판이 못 써서 같은 사용법의 xlsx-js-style을 따로 불러온다.
   전역 XLSX(다른 엑셀 저장 기능이 쓰는 것)는 그대로 두고, 불러오지 못하면 예전처럼 서식 없이 저장한다. */
const _XLSX_STYLE_URL = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
function _loadStyledXlsx() {
  return new Promise(resolve => {
    if (window.__XLSX_STYLE) { resolve(window.__XLSX_STYLE); return; }
    const original = window.XLSX;
    const script = document.createElement('script');
    script.src = _XLSX_STYLE_URL;
    script.onload = () => {
      window.__XLSX_STYLE = window.XLSX;
      if (original) window.XLSX = original;
      resolve(window.__XLSX_STYLE || original || null);
    };
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

window.exportPricingExcel = async function() {
  const styled = await _loadStyledXlsx();
  if (!styled && typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doExport();
    document.head.appendChild(s);
    return;
  }
  _doExport();
};

async function _doExport() {
  const XLSX = window.__XLSX_STYLE || window.XLSX; // 이 함수 안의 모든 XLSX 호출은 서식을 쓸 수 있는 판을 쓴다
  /* 엑셀 저장 전 모든 탭/등급 경쟁사 데이터 병렬 로드 */
  if (typeof loadCompPrices === 'function') {
    const loadTasks = [
      loadCompPrices('isopink', 'isopink'),
      loadCompPrices('isopink', '1ho'),
      ...BEAD_GRADES.map(g => loadCompPrices('bead', g.id)),
      ...PU_GRADES.map(g => loadCompPrices('pu', g.id)),
      ...PF_GRADES.map(g => loadCompPrices('pf', g.id)),
      ...FR_GRADES.map(g => loadCompPrices('fr', g.id)),
    ];
    await Promise.all(loadTasks);
  }

  /* 2026-09-02: 헤더의 경쟁사 이름(크린슐라/산일상사/대유물류)이 localStorage에 저장된
     낡은 값(_compExportNames)을 쓰고 있어서, 화면에서 "이름 변경"으로 실제 DB(competitor_names)
     에 저장한 이름(예: 대유물류→바로상사)이 엑셀에는 반영이 안 되던 버그를 고쳤었다.
     2026-09-04(2차): 근데 그 수정도 반쪽짜리였다 — "지금 화면에 보이는 탭 하나"의
     이름을 5개 시트(아이소핑크/비드법/PU/PF/불연) 전부에 그대로 재사용하고 있어서,
     예를 들어 비드법 탭을 보다가 엑셀저장을 누르면 아이소핑크 시트 헤더에도 비드법의
     이름이 찍혔다(사용자가 "아이소핑크에 아직도 대유물류로 나온다"고 재차 지적해서
     발견 — DB엔 이미 바로상사로 정확히 저장돼 있었음). 이제 탭마다 실제 이름을 각각
     따로 불러와서 그 탭의 시트에만 쓴다 — 서브탭(등급)별로 다를 수도 있지만(2026-09-02
     마이그레이션 때 등급별로 분리해뒀음) 시트 하나엔 여러 등급이 섞여 있어 전부
     다르게 낼 수는 없으므로, 각 탭의 "대표 등급"(등급별 분리 마이그레이션 때 옮겨둔
     기본값) 기준으로 통일한다. */
  const TAB_REP_GRADE = { isopink: 'isopink', bead: 'ia1', pu: 'ic', pf: 'lxo_s', fr: 'fr_bul' };
  const compNamesByTab = {};
  for (const tab of Object.keys(TAB_REP_GRADE)) {
    let names = ['크린슐라', '산일상사', '대유물류'];
    if (typeof _compMeta === 'function') {
      try {
        const meta = await _compMeta(tab, TAB_REP_GRADE[tab]);
        if (meta?.names?.length === 3) names = meta.names;
      } catch (_) { /* 조회 실패 시 기본값 유지 */ }
    }
    compNamesByTab[tab] = names;
  }
  function _compHeaderCellsFor(tabId) {
    return compNamesByTab[tabId].flatMap(n => [`${n} 단가`, `${n} 차이`, `${n} 링크`]);
  }
  function _commonHeaderFor(tabId) {
    return ['품명', '두께(mm)', '규격(m²당원가)', '장당마진', 'm²당판매가',
      '장당원가(VAT미포함)', '장당판매가(VAT미포함)', '최종판매가(VAT포함)', '마진금액', '부가세', '수수료6%', '순수마진', '마진율(%)',
      ..._compHeaderCellsFor(tabId)];
  }

  const wb = XLSX.utils.book_new();
  const baseMonth = document.getElementById('cost_base_month')?.value || '';
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}`;

  // ── 헤더 스타일 공통 ──
  const H = (v) => ({ v, t:'s' });

  // ── 숫자 셀 ──
  const N = (v) => v != null && v !== '' && !isNaN(v) ? { v: Number(v), t:'n' } : { v: '-', t:'s' };

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 1. 아이소핑크
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 2026-09-08: 1호/특호가 각자 독립된 원가·마진·오버라이드 필드를 쓰는 별개
  // 등급이 됐는데(커밋 248a760), 여기는 여전히 예전처럼 _isoCalcRow(특호 필드만
  // 읽음)로 전체를 계산하고 10T/20T만 라벨만 "1호"로 바꿔치기하고 있었다 — 실제
  // 1호 원가/마진을 바꿔도 엑셀엔 반영이 안 되고, 경쟁사가도 특호 데이터만 참조해서
  // 1호 두께의 경쟁사 칸이 어긋났다. 다른 탭들(비드법 등)과 똑같이 등급별로 실제
  // 계산 엔진(calcSheetRow)을 쓰도록 고침.
  (function buildIsopink() {
    const rows = [
      ['아이소핑크 단가표', '', '', '', '', '', '', '', '', '', '', '', ''],
      [`기준월: ${baseMonth || dateStr}`, '', '', '', '', '', '', '', '', '', '', '', ''],
      [],
      _commonHeaderFor('isopink'),
    ];
    ISOPINK_GRADES.forEach(grade => {
      grade.rows.forEach(t => {
        const costId = _getCostId('isopink', grade, t);
        const costPerM2 = costId ? fieldVal(costId) : 0;
        const marginPerM2 = _getMargin('isopink', grade, t);
        let r = costPerM2 ? calcSheetRow(costPerM2, marginPerM2, t, grade.area) : null;
        const overrideEl = document.getElementById(_getOverrideId('isopink', grade, t));
        const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
        if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
        const gradeName = `${grade.label} 압출법단열재 ${grade.sub}`;
        if (!r) { rows.push([gradeName, t, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', ..._compCells('isopink', grade.id, t)]); return; }
        rows.push([gradeName, t, r.costPerM2, r.marginPerM2, r.sellPerM2,
          r.costPerSheet, r.sellPerSheet, r.realPrice,
          r.marginAmt, r.vat, r.commission, r.netMargin, r.marginRate,
          ..._compCells('isopink', grade.id, t, r.realPrice)]);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    _styleSheet(ws, rows.length, XLSX);
    XLSX.utils.book_append_sheet(wb, ws, '아이소핑크');
  })();

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 2. 비드법
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  (function buildBead() {
    const rows = [
      ['비드법단열재 단가표', '', '', '', '', '', '', '', '', '', '', '', ''],
      [`기준월: ${baseMonth || dateStr}`, '', '', '', '', '', '', '', '', '', '', '', ''],
      [],
      _commonHeaderFor('bead'),
    ];
    BEAD_GRADES.forEach(grade => {
      _rowsOf('bead', grade).forEach(t => {
        const costId = _getCostId('bead', grade, t);
        const costPerM2 = costId ? fieldVal(costId) : 0;
        const marginPerM2 = _getMargin('bead', grade, t);
        let r = costPerM2 ? calcSheetRow(costPerM2, marginPerM2, t, grade.area) : null;
        const overrideEl = document.getElementById(_getOverrideId('bead', grade, t));
        const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
        if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
        const gradeName = `${grade.label} 비드법단열재 ${grade.sub}`;
        // ⚠️ 여기 'fr'로 돼있던 오타 수정(2026-09-04) — 원가 미입력 행에서 엉뚱하게
        // 불연단열재 캐시를 참조하고 있었음(경쟁사 데이터 안 뜨는 것 외엔 눈에 안 띄던 버그).
        if (!r) { rows.push([gradeName, t, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', ..._compCells('bead', grade.id, t)]); return; }
        rows.push([gradeName, t, r.costPerM2, r.marginPerM2, r.sellPerM2,
          r.costPerSheet, r.sellPerSheet, r.realPrice,
          r.marginAmt, r.vat, r.commission, r.netMargin, r.marginRate,
          ..._compCells('bead', grade.id, t, r.realPrice)]);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    _styleSheet(ws, rows.length, XLSX);
    XLSX.utils.book_append_sheet(wb, ws, '비드법단열재');
  })();

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 3. 경질우레탄
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  (function buildPu() {
    const rows = [
      ['경질우레탄 단가표', '', '', '', '', '', '', '', '', '', '', '', ''],
      [`기준월: ${baseMonth || dateStr}`, '', '', '', '', '', '', '', '', '', '', '', ''],
      [],
      _commonHeaderFor('pu'),
    ];
    PU_GRADES.forEach(grade => {
      grade.rows.forEach(t => {
        const costId = _getCostId('pu', grade, t);
        const costPerM2 = costId ? fieldVal(costId) : 0;
        const marginPerM2 = _getMargin('pu', grade, t);
        const tEff = grade.tFactor ?? t;
        let r = costPerM2 ? calcSheetRow(costPerM2, marginPerM2, tEff, grade.area) : null;
        const overrideEl = document.getElementById(_getOverrideId('pu', grade, t));
        const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
        if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
        const gradeName = `${grade.label} 경질우레탄 ${grade.sub2||grade.sub1}`;
        // ⚠️ 여기도 'fr' 오타 수정(2026-09-04, buildBead와 동일한 문제)
        if (!r) { rows.push([gradeName, t, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', ..._compCells('pu', grade.id, t)]); return; }
        rows.push([gradeName, t, r.costPerM2, r.marginPerM2, r.sellPerM2,
          r.costPerSheet, r.sellPerSheet, r.realPrice,
          r.marginAmt, r.vat, r.commission, r.netMargin, r.marginRate,
          ..._compCells('pu', grade.id, t, r.realPrice)]);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    _styleSheet(ws, rows.length, XLSX);
    XLSX.utils.book_append_sheet(wb, ws, '경질우레탄');
  })();

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 4. PF보드
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  (function buildPf() {
    const rows = [
      ['PF보드 단가표', '', '', '', '', '', '', '', '', '', '', '', ''],
      [`기준월: ${baseMonth || dateStr}`, '', '', '', '', '', '', '', '', '', '', '', ''],
      [],
      _commonHeaderFor('pf'),
    ];
    PF_GRADES.forEach(grade => {
      PF_ROWS.forEach(t => {
        const costPerM2 = fieldVal(grade.costId);
        const marginPerM2 = _getMargin('pf', grade, t);
        let r = costPerM2 ? calcSheetRow(costPerM2, marginPerM2, t, grade.area) : null;
        const overrideEl = document.getElementById(_getOverrideId('pf', grade, t));
        const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
        if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
        const gradeName = `${grade.pfCat} ${grade.pfGrade} ${grade.areaLabel}`;
        // ⚠️ 여기도 'fr' 오타 수정(2026-09-04, buildBead와 동일한 문제)
        if (!r) { rows.push([gradeName, t, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', ..._compCells('pf', grade.id, t)]); return; }
        rows.push([gradeName, t, r.costPerM2, r.marginPerM2, r.sellPerM2,
          r.costPerSheet, r.sellPerSheet, r.realPrice,
          r.marginAmt, r.vat, r.commission, r.netMargin, r.marginRate,
          ..._compCells('pf', grade.id, t, r.realPrice)]);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    _styleSheet(ws, rows.length, XLSX);
    XLSX.utils.book_append_sheet(wb, ws, 'PF보드');
  })();

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 5. 불연단열재 (컬럼 구성이 다름)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  (function buildFr() {
    const rows = [
      ['불연단열재 단가표', '', '', '', '', '', '', '', '', '', '', '', '', ''],
      [`기준월: ${baseMonth || dateStr}`, '', '', '', '', '', '', '', '', '', '', '', '', ''],
      [],
      ['품명', '두께(mm)', 'm²당원가', '장당마진', '장당원가(VAT미포함)', '장당판매가(VAT미포함)',
       'VAT포함판매가', '최종판매가', '마진금액', '부가세', '수수료6%', '순수마진', '마진율(%)',
       ..._compHeaderCellsFor('fr')],
    ];
    FR_GRADES.forEach(grade => {
      grade.rows.forEach(t => {
        const costId = _getCostId('fr', grade, t);
        const costPerM2 = costId ? fieldVal(costId) : 0;
        const marginSheet = _getMargin('fr', grade, t);
        let r = calcFrSheetRow(costPerM2, marginSheet, grade.area);
        const overrideEl = document.getElementById(_getOverrideId('fr', grade, t));
        const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
        if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.vatCost);
        const gradeName = `${grade.sub1} ${grade.sub2}`;
        if (!r) { rows.push([gradeName, t, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', ..._compCells('fr', grade.id, t)]); return; }
        rows.push([gradeName, t, r.costPerM2, r.marginPerSheet,
          r.costPerSheet, r.sellPerSheet, r.vatSell, r.realPrice,
          r.marginAmt, r.vat, r.commission, r.netMargin, r.marginRate,
          ..._compCells('fr', grade.id, t, r.realPrice)]);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    _styleSheet(ws, rows.length, XLSX);
    XLSX.utils.book_append_sheet(wb, ws, '불연단열재');
  })();

  // 파일 저장
  const fileName = `단가표_${baseMonth || dateStr}.xlsx`;
  XLSX.writeFile(wb, fileName);
  if (typeof showToast === 'function') showToast(`${fileName} 저장 완료`, 'success');
}

/* 공통 시트 스타일 적용 */
