// pricing-moeum-excel.js — 엑셀 서식과 모음전 옵션 엑셀
// 2026-12-22 pricing.js를 나눔. 로드 순서를 지켜야 한다: pricing.js → pricing-save.js → pricing-tabs.js → pricing-moeum-excel.js → pricing-app.js
/* ═══════════════════════════════════════
   엑셀 서식 유틸
═══════════════════════════════════════ */

/* 경쟁사 데이터 조회 */
function _getCompData(tabId, gradeId, t) {
  return window._compCache?.[tabId]?.[gradeId]?.[t] || {};
}

/* 2026-09-02: 경쟁사 이름/헤더는 _doExport() 안에서 실제 DB(competitor_names) 기준으로
   compHeaderCells를 미리 계산해서 쓴다 — _compExportNames/_compHeaders(localStorage
   기반, 실제 이름 변경이 반영 안 되던 낡은 방식)는 제거함. */

/* 경쟁사 데이터 셀: 단가 / 차이(우리-경쟁사) / 링크 */
function _compCells(tabId, gradeId, t, ourPrice) {
  const d = _getCompData(tabId, gradeId, t);
  const result = [];
  for (let i = 1; i <= 3; i++) {
    const price = d[`comp${i}_price`];
    const link  = d[`comp${i}_link`];
    const diff  = (ourPrice != null && price != null) ? (ourPrice - price) : null;
    result.push(price != null ? price : '-');
    result.push(diff  != null ? diff  : '-');
    result.push(link  ? link  : '-');
  }
  return result;
}

/* 셀 서식 적용
   - 1~2행: 제목/기준월 (병합+굵게+배경)
   - 4행: 헤더 (배경+굵게+가운데)
   - 데이터행: 숫자 천단위, 마진율 %, 차이 양수빨강/음수파랑, 링크 파란색
*/
function _styleSheet(ws, totalRows, XL) {
  const LAST_COL = 21;         // 13개 값 열 + 경쟁사 3 × (단가·차이·링크)
  const HEADER_ROW = 3;        // 0부터: 제목(0) · 기준월(1) · 경쟁사 묶음(2) · 머리글(3) · 데이터(4~)
  const FONT = '맑은 고딕';
  const thin = c => ({ style: 'thin', color: { rgb: c } });
  const borderAll = c => ({ top: thin(c), bottom: thin(c), left: thin(c), right: thin(c) });

  ws['!cols'] = [
    { wch: 30 }, { wch: 8 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
    { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 9 },
    { wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 12 }, { wch: 10 }, { wch: 40 },
  ];
  if (!XL || !XL.utils || !XL.utils.encode_cell) return;

  const at = (r, c) => XL.utils.encode_cell({ r, c });
  const cellOf = (r, c) => ws[at(r, c)];
  const put = (r, c, value, style, extra) => {
    ws[at(r, c)] = Object.assign({ t: typeof value === 'number' ? 'n' : 's', v: value, s: style }, extra || {});
  };

  // 병합: 제목·기준월은 전체 폭, 값 열 묶음과 경쟁사 묶음은 3개 열씩
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: LAST_COL } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: LAST_COL } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 12 } },
    { s: { r: 2, c: 13 }, e: { r: 2, c: 15 } },
    { s: { r: 2, c: 16 }, e: { r: 2, c: 18 } },
    { s: { r: 2, c: 19 }, e: { r: 2, c: 21 } },
  ];

  // 제목·기준월
  const title = cellOf(0, 0), sub = cellOf(1, 0);
  put(0, 0, title ? String(title.v) : '', { font: { name: FONT, sz: 16, bold: true, color: { rgb: '1E293B' } }, alignment: { horizontal: 'left', vertical: 'center' } });
  put(1, 0, sub ? String(sub.v) : '', { font: { name: FONT, sz: 10, color: { rgb: '64748B' } }, alignment: { horizontal: 'left', vertical: 'center' } });

  // 경쟁사 묶음 줄(원래 빈 줄) — 업체 이름을 단가·차이·링크 위에 묶어 보여 준다
  const groupStyle = fill => ({ font: { name: FONT, sz: 10, bold: true, color: { rgb: 'FFFFFF' } }, fill: { patternType: 'solid', fgColor: { rgb: fill } }, alignment: { horizontal: 'center', vertical: 'center' }, border: borderAll('94A3B8') });
  put(2, 0, '단가 계산', groupStyle('334155'));
  for (let c = 1; c <= 12; c++) put(2, c, '', groupStyle('334155'));
  [13, 16, 19].forEach(c0 => {
    const head = cellOf(HEADER_ROW, c0);
    const name = head ? String(head.v).replace(/\s*단가\s*$/, '') : '';
    put(2, c0, name, groupStyle('4F46E5'));
    put(2, c0 + 1, '', groupStyle('4F46E5'));
    put(2, c0 + 2, '', groupStyle('4F46E5'));
  });

  // 머리글 줄
  for (let c = 0; c <= LAST_COL; c++) {
    const cell = cellOf(HEADER_ROW, c);
    const value = cell ? cell.v : '';
    const isComp = c >= 13;
    put(HEADER_ROW, c, value, {
      font: { name: FONT, sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: isComp ? '6366F1' : '1E293B' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: borderAll('94A3B8'),
    });
  }

  // 데이터 줄 — 등급이 바뀌면 굵은 위쪽 선과 연한 배경으로 구분한다
  let prevName = null, band = 0;
  for (let r = HEADER_ROW + 1; r < totalRows; r++) {
    const nameCell = cellOf(r, 0);
    const name = nameCell ? String(nameCell.v) : '';
    const newGroup = name !== prevName;
    if (newGroup && prevName !== null) band = 1 - band;
    prevName = name;
    const bg = band ? 'F8FAFC' : 'FFFFFF';
    for (let c = 0; c <= LAST_COL; c++) {
      const cell = cellOf(r, c) || { t: 's', v: '' };
      let v = cell.v;
      const isNum = cell.t === 'n' && typeof v === 'number';
      const border = borderAll('E2E8F0');
      if (newGroup && r > HEADER_ROW + 1) border.top = { style: 'medium', color: { rgb: '94A3B8' } };
      const style = {
        font: { name: FONT, sz: 10, color: { rgb: '1E293B' } },
        fill: { patternType: 'solid', fgColor: { rgb: bg } },
        alignment: { horizontal: c === 0 ? 'left' : (c === 1 ? 'center' : 'right'), vertical: 'center' },
        border,
      };
      const next = { t: cell.t, v };
      const isLinkCol = c >= 13 && (c - 13) % 3 === 2;
      const isDiffCol = c >= 13 && (c - 13) % 3 === 1;
      if (c === 0) { style.font.bold = newGroup; }
      if (!isNum && (v === '-' || v == null)) { next.t = 's'; next.v = ''; }       // 값이 없는 칸은 '-' 글자 대신 비워 둔다
      if (isNum) {
        next.z = c === 12 ? '0"%"' : (isDiffCol ? '+#,##0;-#,##0;0' : '#,##0');
        if (c === 7) { style.font.bold = true; style.fill = { patternType: 'solid', fgColor: { rgb: 'EEF2FF' } }; } // 최종판매가 강조
        if (isDiffCol) style.font.color = { rgb: v > 0 ? 'DC2626' : (v < 0 ? '2563EB' : '64748B') }; // 우리가 비싸면 빨강, 싸면 파랑
        if (c === 12 && v < 0) style.font.color = { rgb: 'DC2626' };
      }
      if (c === 1 && isNum) next.z = '0';
      if (isLinkCol && typeof v === 'string') {
        // 링크는 클릭 가능한 하이퍼링크로 만들지 않고 주소 글자 그대로 둔다 — 엑셀이 네이버 주소를 못 열어 오류가 나서(2026-10-16),
        // 주소를 복사해 브라우저에 붙여 넣어 보도록 한다.
        next.v = v.trim();
        style.font = { name: FONT, sz: 9, color: { rgb: '64748B' } };
        style.alignment = { horizontal: 'left', vertical: 'center' };
      }
      next.s = style;
      ws[at(r, c)] = next;
    }
  }

  // 행 높이·필터 (틀 고정은 이 라이브러리가 지원하지 않아 넣지 않았다)
  ws['!rows'] = [{ hpt: 28 }, { hpt: 18 }, { hpt: 20 }, { hpt: 34 }];
  ws['!autofilter'] = { ref: `A${HEADER_ROW + 1}:${XL.utils.encode_col(LAST_COL)}${Math.max(totalRows, HEADER_ROW + 2)}` };
}

/* ═══════════════════════════════════════
   모음전 옵션 엑셀 — 스마트스토어 업로드용
═══════════════════════════════════════ */

// 비드법 단일 등급 realPrice 계산 헬퍼
function _beadRealPrice(grade, t) {
  // "동일가로만 맞춤" 오버라이드가 걸려있으면 그게 진짜 표시가(2026-09-04) — 마진
  // 계산값이 아니라 이걸 반환해야 가격역전 보정 등 다른 로직도 실제 화면과 일치함.
  const overrideEl = document.getElementById(_getOverrideId('bead', grade, t));
  const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
  if (overrideVal) return overrideVal;
  const costId = _getCostId('bead', grade, t);
  const cost   = costId ? fieldVal(costId) : 0;
  const margin = _getMargin('bead', grade, t);
  if (!cost) return null;
  return calcSheetRow(cost, margin, t, grade.area).realPrice;
}

/* 모음전 상품 자체의 대표가(정가/즉시할인가/실제판매가) 요약 행 — 2026-09-08, 비드법
   2종에서 시작해 전 제품군 모음전 엑셀에 공통 적용. 네이버 옵션 추가금액에 상한이
   있어서, 아이소핑크처럼 두께별 가격폭이 1천원대~수십만원대까지 넓은 상품은 판매가
   (기준가)를 넉넉히 잡아야 최고가 옵션의 추가금액도 그 상한 안에 들어온다 — 그래서
   판매가는 실제가가 아니라 "옵션표에 찍히는 차액(옵션가)" 중 가장 큰 값을 기준으로
   잡는다. allPrices는 그 시트에 들어갈 모든 옵션의 실제가 목록(null 제외), basePrice는
   기준행(0원 옵션)의 실제가. */
function _moeumSummaryRows(basePrice, allPrices) {
  const maxOptionOffset = Math.max(...allPrices) - basePrice;
  const minPrice = Math.min(...allPrices);
  const listPrice = maxOptionOffset * 2;
  return [
    ['판매가', listPrice],
    ['즉시할인가', listPrice - minPrice],
    ['실제판매가', minPrice],
    [],
  ];
}

// ── 비드법 1종 모음전 ──
window.exportBeadOptionExcel1jong = function() {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doBeadExport('1jong');
    document.head.appendChild(s);
  } else { _doBeadExport('1jong'); }
};

// ── 비드법 2종 모음전 ──
window.exportBeadOptionExcel2jong = function() {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doBeadExport('2jong');
    document.head.appendChild(s);
  } else { _doBeadExport('2jong'); }
};

// ── 비드법 준불연 모음전 ──
window.exportBeadOptionExcelJunbul = function() {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doBeadExport('junbul');
    document.head.appendChild(s);
  } else { _doBeadExport('junbul'); }
};

function _doBeadExport(type) {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  const wb = XLSX.utils.book_new();

  if (type === '1jong' || type === '2jong') {
    const gradeIds  = type === '1jong' ? ['ia2','iia2','iiib'] : ['ia1','iia1','iiia2'];
    const gradeObjs = gradeIds.map(id => BEAD_GRADES.find(g => g.id === id));
    const jong      = type === '1jong' ? '1종' : '2종';
    const basePrice = _beadRealPrice(gradeObjs[0], BEAD_ROWS[0]);
    if (!basePrice) { showToast(`비드법 ${jong} 원가 데이터가 없습니다.`, 'error'); return; }
    const allPrices = BEAD_ROWS.flatMap(t => gradeObjs.map(g => _beadRealPrice(g, t))).filter(p => p != null);
    const rows = [
      ..._moeumSummaryRows(basePrice, allPrices),
      ['종류', '규격', '옵션가', '재고수량', '관리코드', '사용여부'],
    ];
    BEAD_ROWS.forEach(t => {
      gradeObjs.forEach(grade => {
        const rp = _beadRealPrice(grade, t);
        if (rp == null) return;
        const gradeNum = grade.sub.replace(/.*?(\d호)$/, '$1');
        rows.push([`비드법단열재 ${jong}${gradeNum}`, `900x1800 ${t}T`, rp - basePrice, 99999, '', 'Y']);
      });
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws, `비드법${jong} 옵션`);
    XLSX.writeFile(wb, `스마트스토어_비드법${jong}_옵션_${dateStr}.xls`);
    showToast(`비드법 ${jong} 모음전 엑셀 저장 완료!`, 'success');

  } else if (type === 'junbul') {
    const g09 = BEAD_GRADES.find(g => g.id === 'ib_09');
    const g06 = BEAD_GRADES.find(g => g.id === 'ib_06');
    // 기준가: 600x1200 최소 두께(50T) = 0 — 10T~40T는 2026-12-04 판매 중단(BEAD_JUN_ROWS)
    const junRows = _rowsOf('bead', g06);
    const basePrice = _beadRealPrice(g06, junRows[0]);
    if (!basePrice) { showToast('준불연 원가 데이터가 없습니다.', 'error'); return; }
    const allPrices = junRows.flatMap(t => [_beadRealPrice(g06, t), _beadRealPrice(g09, t)]).filter(p => p != null);
    const rows = [
      ..._moeumSummaryRows(basePrice, allPrices),
      ['두께', '규격', '옵션가', '재고수량', '관리코드', '사용여부'],
    ];
    junRows.forEach(t => {
      const rp06 = _beadRealPrice(g06, t);
      const rp09 = _beadRealPrice(g09, t);
      const name = `심재준불연 비드법 단열재 ${t}T`;
      // 순서: 600x1200 → 900x1800
      if (rp06 != null) rows.push([name, '600x1200', rp06 - basePrice, 99999, '', 'Y']);
      if (rp09 != null) rows.push([name, '900x1800', rp09 - basePrice, 99999, '', 'Y']);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 26 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws, '준불연 옵션');
    XLSX.writeFile(wb, `스마트스토어_비드법준불연_옵션_${dateStr}.xls`);
    showToast('준불연 모음전 엑셀 저장 완료!', 'success');
  }
}

// ── 아이소핑크 모음전 ──
window.exportSmartStoreOptionExcel = function() {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doSmartStoreExport();
    document.head.appendChild(s);
  } else {
    _doSmartStoreExport();
  }
};

// 2026-09-10: 실제 네이버 모음전 상품에 1호(10T~300T 전체)·특호(30T~300T)가 둘 다
// 옵션으로 등록된 걸 사용자가 내려받은 optionCombination 엑셀로 확인함 — 그동안
// "1호 모음전 아직 미등록"이라 10T/20T만 특호 값 재탕으로 라벨만 바꿔 내던 걸 걷어내고,
// 실제 1호 독립 원가/마진으로 계산하도록 바꾼다. 컬럼 구성도 실제 네이버 내보내기
// 형식(종류/규격/옵션가/재고수량/관리코드/사용여부, 비드법과 동일한 6열)에 맞춘다.
function _isoGradeRealPrice(grade, t) {
  const costId = _getCostId('isopink', grade, t);
  const costPerM2 = costId ? fieldVal(costId) : 0;
  const marginPerM2 = _getMargin('isopink', grade, t);
  let r = costPerM2 ? calcSheetRow(costPerM2, marginPerM2, t, grade.area) : null;
  const overrideEl = document.getElementById(_getOverrideId('isopink', grade, t));
  const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
  if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
  return r ? r.realPrice : null;
}

function _doSmartStoreExport() {
  const wb = XLSX.utils.book_new();

  const g1ho    = ISOPINK_GRADES.find(g => g.id === '1ho');
  const gTeukho = ISOPINK_GRADES.find(g => g.id === 'isopink');

  const basePrice = _isoGradeRealPrice(g1ho, g1ho.rows[0]);
  if (!basePrice) { showToast('아이소핑크 원가 데이터가 없습니다.', 'error'); return; }
  const allPrices = [g1ho, gTeukho].flatMap(g => g.rows.map(t => _isoGradeRealPrice(g, t))).filter(p => p != null);

  const rows = [
    ..._moeumSummaryRows(basePrice, allPrices),
    ['종류', '규격', '옵션가', '재고수량', '관리코드', '사용여부'],
  ];
  [g1ho, gTeukho].forEach(grade => {
    grade.rows.forEach(t => {
      const rp = _isoGradeRealPrice(grade, t);
      if (rp == null) return;
      rows.push([`아이소핑크 KS정품 ${grade.sub}`, `900x1800 ${t}T`, rp - basePrice, 99999, '', 'Y']);
    });
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws, '아이소핑크 옵션');

  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  XLSX.writeFile(wb, `스마트스토어_아이소핑크_옵션_${dateStr}.xls`);
  showToast('모음전 옵션 엑셀 저장 완료!', 'success');
}

/* ═══════════════════════════════════════
   경질우레탄 모음전 옵션 엑셀
═══════════════════════════════════════ */
function _puRealPrice(grade, t) {
  const overrideEl = document.getElementById(_getOverrideId('pu', grade, t));
  const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
  if (overrideVal) return overrideVal;
  const band = grade.costBands?.find(b => t >= b.min && t <= b.max);
  if (!band) return null;
  const cost   = fieldVal(band.costId);
  const margin = _getMargin('pu', grade, t);
  if (!cost) return null;
  return calcSheetRow(cost, margin, t, grade.area).realPrice;
}

const PU_OPTION_MAP = {
  ic:     { header: '경질 우레탄보드 I-C (1종3호)',    fileName: '경질우레탄_1종3호' },
  iiia:   { header: '경질 우레탄보드 III-A (2종1호)',  fileName: '경질우레탄_2종1호' },
  iia:    { header: '경질 우레탄보드 II-A (2종2호)',   fileName: '경질우레탄_2종2호' },
  id_in:  { header: '준불연 경질 우레탄보드',           fileName: '준불연_경질우레탄' },
  id_out: { header: '심재 준불연 경질 우레탄보드',      fileName: '심재준불연_경질우레탄' },
};

window.exportPuOptionExcel = function(gradeId) {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doPuExport(gradeId);
    document.head.appendChild(s);
  } else { _doPuExport(gradeId); }
};

function _doPuExport(gradeId) {
  const grade = PU_GRADES.find(g => g.id === gradeId);
  const cfg   = PU_OPTION_MAP[gradeId];
  if (!grade || !cfg) { showToast('지원하지 않는 경질우레탄 등급입니다.', 'error'); return; }
  const basePrice = _puRealPrice(grade, grade.rows[0]);
  if (!basePrice) { showToast(`${cfg.header} 원가 데이터가 없습니다.`, 'error'); return; }
  const allPrices = grade.rows.map(t => _puRealPrice(grade, t)).filter(p => p != null);
  const rows = [
    ..._moeumSummaryRows(basePrice, allPrices),
    [cfg.header, '옵션가', '재고수량', '관리코드', '사용여부'],
  ];
  grade.rows.forEach(t => {
    const rp = _puRealPrice(grade, t);
    if (rp == null) return;
    rows.push([`1000x2000 ${t}T`, rp - basePrice, 99999, '', 'Y']);
  });
  const wb  = XLSX.utils.book_new();
  const ws  = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws, '경질우레탄 옵션');
  const now     = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  XLSX.writeFile(wb, `스마트스토어_${cfg.fileName}_옵션_${dateStr}.xls`);
  showToast(`${cfg.header} 모음전 엑셀 저장 완료!`, 'success');
}

/* ═══════════════════════════════════════
   불연/준불연 열반사 모음전 옵션 엑셀
═══════════════════════════════════════ */
const FR_OPTION_MAP = {
  fr_bul: { header: '미네랄울 불연단열재',       fileName: '불연_열반사' },
  fr_jun: { header: '심재 준불연 열반사단열재',   fileName: '준불연_열반사' },
};

function _frRealPriceById(grade, t) {
  const costId  = `fr_cost_${grade.id}_t${t}`;
  const costEl  = document.getElementById(costId);
  const costDefault = FR_COST_DEFAULTS[grade.costId]?.[t] || 0;
  const costPerM2   = (costEl && costEl.value.trim() !== '') ? parseFloat(costEl.value) : costDefault;
  const marginId    = `fr_m_${grade.id}_t${t}`;
  const marginEl    = document.getElementById(marginId);
  const margin      = (marginEl && marginEl.value.trim() !== '') ? parseFloat(marginEl.value) : (grade.fallback?.[t] || 0);
  const r = calcFrSheetRow(costPerM2, margin, grade.area);
  return r ? r.realPrice : null;
}

window.exportFrOptionExcel = function(gradeId) {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doFrExport(gradeId);
    document.head.appendChild(s);
  } else { _doFrExport(gradeId); }
};

function _doFrExport(gradeId) {
  const grade = FR_GRADES.find(g => g.id === gradeId);
  const cfg   = FR_OPTION_MAP[gradeId];
  if (!grade || !cfg) { showToast('지원하지 않는 열반사 등급입니다.', 'error'); return; }
  const basePrice = _frRealPriceById(grade, grade.rows[0]);
  if (!basePrice) { showToast(`${cfg.header} 원가 데이터가 없습니다.`, 'error'); return; }
  const allPrices = grade.rows.map(t => _frRealPriceById(grade, t)).filter(p => p != null);
  const rows = [
    ..._moeumSummaryRows(basePrice, allPrices),
    ['제품선택', '옵션가', '재고수량', '관리코드', '사용여부'],
  ];
  grade.rows.forEach(t => {
    const rp = _frRealPriceById(grade, t);
    if (rp == null) return;
    rows.push([`${cfg.header} ${t}T`, rp - basePrice, 99999, '', 'Y']);
  });
  const wb  = XLSX.utils.book_new();
  const ws  = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws, '열반사 옵션');
  const now     = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  XLSX.writeFile(wb, `스마트스토어_${cfg.fileName}_옵션_${dateStr}.xls`);
  showToast(`${cfg.header} 모음전 엑셀 저장 완료!`, 'success');
}

/* ═══════════════════════════════════════
   PF보드 모음전 옵션 엑셀
═══════════════════════════════════════ */

// PF realPrice 헬퍼
function _pfRealPrice(grade, t) {
  const overrideEl = document.getElementById(_getOverrideId('pf', grade, t));
  const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
  if (overrideVal) return overrideVal;
  const cost   = fieldVal(grade.costId);
  const margin = _getMargin('pf', grade, t);
  if (!cost) return null;
  return calcSheetRow(cost, margin, t, grade.area).realPrice;
}

// PF 모음전 설정: 서브탭 ID → { 소형 grade, 대형 grade, 소형 규격, 대형 규격, 옵션명 prefix, 파일명 }
const PF_OPTION_MAP = {
  lxi_s: { s: 'lxi_s', l: 'lxi_l', sSize: '600x1200', lSize: '1200x2000', prefix: 'LX하우시스 PF보드 준불연',    fileName: 'PF보드_LX_준불연'    },
  lxi_l: { s: 'lxi_s', l: 'lxi_l', sSize: '600x1200', lSize: '1200x2000', prefix: 'LX하우시스 PF보드 준불연',    fileName: 'PF보드_LX_준불연'    },
  lxo_s: { s: 'lxo_s', l: 'lxo_l', sSize: '600x1200', lSize: '1200x2000', prefix: 'LX하우시스 PF보드 심재준불연', fileName: 'PF보드_LX_심재준불연'  },
  lxo_l: { s: 'lxo_s', l: 'lxo_l', sSize: '600x1200', lSize: '1200x2000', prefix: 'LX하우시스 PF보드 심재준불연', fileName: 'PF보드_LX_심재준불연'  },
  kdi_s: { s: 'kdi_s', l: 'kdi_l', sSize: '600x1200', lSize: '1200x2000', prefix: '국산 PF보드 준불연',          fileName: 'PF보드_국산_준불연'   },
  kdi_l: { s: 'kdi_s', l: 'kdi_l', sSize: '600x1200', lSize: '1200x2000', prefix: '국산 PF보드 준불연',          fileName: 'PF보드_국산_준불연'   },
  kdo_s: { s: 'kdo_s', l: 'kdo_l', sSize: '600x1200', lSize: '1200x2000', prefix: '국산 PF보드 심재준불연',       fileName: 'PF보드_국산_심재준불연' },
  kdo_l: { s: 'kdo_s', l: 'kdo_l', sSize: '600x1200', lSize: '1200x2000', prefix: '국산 PF보드 심재준불연',       fileName: 'PF보드_국산_심재준불연' },
  imi_s: { s: 'imi_s', l: 'imi_l', sSize: '600x1200', lSize: '1000x1200',     prefix: '수입산 PF보드 준불연',         fileName: 'PF보드_수입_준불연'   },
  imi_l: { s: 'imi_s', l: 'imi_l', sSize: '600x1200', lSize: '1000x1200',     prefix: '수입산 PF보드 준불연',         fileName: 'PF보드_수입_준불연'   },
  imo_s: { s: 'imo_s', l: 'imo_l', sSize: '600x1200', lSize: '1000x1200',     prefix: '수입산 PF보드 심재준불연',      fileName: 'PF보드_수입_심재준불연' },
  imo_l: { s: 'imo_s', l: 'imo_l', sSize: '600x1200', lSize: '1000x1200',     prefix: '수입산 PF보드 심재준불연',      fileName: 'PF보드_수입_심재준불연' },
};

window.exportPfOptionExcel = function(subtabId) {
  if (typeof XLSX === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => _doPfExport(subtabId);
    document.head.appendChild(s);
  } else { _doPfExport(subtabId); }
};

function _doPfExport(subtabId) {
  const cfg = PF_OPTION_MAP[subtabId];
  if (!cfg) { showToast('지원하지 않는 PF보드 등급입니다.', 'error'); return; }

  const gradeS = PF_GRADES.find(g => g.id === cfg.s);
  const gradeL = PF_GRADES.find(g => g.id === cfg.l);
  if (!gradeS || !gradeL) { showToast('PF보드 등급 데이터가 없습니다.', 'error'); return; }

  const basePrice = _pfRealPrice(gradeS, PF_ROWS[0]);
  if (!basePrice) { showToast(`${cfg.prefix} 원가 데이터가 없습니다.`, 'error'); return; }
  const allPrices = PF_ROWS.flatMap(t => [_pfRealPrice(gradeS, t), _pfRealPrice(gradeL, t)]).filter(p => p != null);

  const rows = [
    ..._moeumSummaryRows(basePrice, allPrices),
    ['두께', '규격', '옵션가', '재고수량', '관리코드', '사용여부'],
  ];
  PF_ROWS.forEach(t => {
    const rpS = _pfRealPrice(gradeS, t);
    const rpL = _pfRealPrice(gradeL, t);
    if (rpS != null) rows.push([`${cfg.prefix} ${t}T`, cfg.sSize, rpS - basePrice, 99999, '', 'Y']);
    if (rpL != null) rows.push([`${cfg.prefix} ${t}T`, cfg.lSize, rpL - basePrice, 99999, '', 'Y']);
  });

  const wb  = XLSX.utils.book_new();
  const ws  = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws, 'PF보드 옵션');

  const now     = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  XLSX.writeFile(wb, `스마트스토어_${cfg.fileName}_옵션_${dateStr}.xls`);
  showToast(`${cfg.prefix} 모음전 엑셀 저장 완료!`, 'success');
}
