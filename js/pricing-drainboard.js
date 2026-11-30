/* ===============================================================
   js/pricing-drainboard.js  —  에너가드컴퍼니 단가표 · 경질배수판 탭 (2026-11-17 신설)
   - 사양은 경질우레탄보드 2종 2호(II-A)와 같다: 1000×2000mm(면적 2.0㎡).
   - 판매 두께 50~150T(10T 단위). 판매처가 없고 가격이 대부분 비공개라 비교가 없다 —
     사용자가 순마진율 50~90T 약 35%, 100~150T 약 40%로 정했다(마진 230/215/250원/mm, 2026-11-30).
   - 원가(원/㎡·mm, 운반비 별도)는 사용자가 준 표: 50~60T 280, 70~90T 260, 100T 이상 240.
     (우레탄 2종 2호 원가 140/135의 약 2배 — 홈 가공품이라 높다고 사용자가 확인)
   - 화면은 경질우레탄보드 탭(pricing.js buildPuTab)과 같은 마크업·스타일·계산 함수를 그대로 쓴다
     (calcSheetRow, _resultThead, _resultRow, _resultCard). 이 파일은 pricing.js 뒤에 불러와야 한다.
   - 장당 판매가 = (원가+마진) × 두께 × 면적 × 1.1, 100원 올림(calcSheetRow).
   - 값은 코드에 고정(에너가드론 탭과 같은 방식). 가격을 바꾸려면 아래 DRAIN_COST_BANDS·DRAIN_MARGIN_BANDS를 고친다.
   =============================================================== */
(function () {
  'use strict';

  const DRAIN_AREA = 2.0;                       // 1000×2000mm
  const DRAIN_ROWS = [50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];

  /* 두께 구간별 원가(원/㎡·mm) */
  const DRAIN_COST_BANDS = [
    { min: 50,  max: 60,  cost: 280, label: '50T ~ 60T'   },
    { min: 70,  max: 90,  cost: 260, label: '70T ~ 90T'   },
    { min: 100, max: 150, cost: 240, label: '100T ~ 150T' },
  ];

  /* 두께 구간별 마진(원/mm) — 50~90T는 순마진율 약 35%, 100~150T는 약 40%(판매가 많을 두께라 높게).
     2026-11-30 사용자 결정(35 / 40). 이전: 11-17에 25% → 30% / 100T 이상 35%(마진 185/170/200) */
  const DRAIN_MARGIN_BANDS = [
    { min: 50,  max: 60,  margin: 230 },
    { min: 70,  max: 90,  margin: 215 },
    { min: 100, max: 150, margin: 250 },
  ];

  /* 에너가드컴퍼니 스마트스토어 상품번호(2026-11-30 등록) — 단품은 두께마다 하나, 모음전은 50~150T 한 상품 */
  const DRAIN_PRODUCT_CODES = {
    150: '13909962193', 140: '13909961195', 130: '13909959539', 120: '13909956914', 110: '13909955656', 100: '13909954568',
    90: '13909953615', 80: '13909943954', 70: '13909941479', 60: '13909940113', 50: '13909937859',
  };
  const DRAIN_MOEUM_CODE = '13909862802';

  /* 품명 셀의 [단품]·[모음전] — 다른 탭처럼 누르면 상품코드를 복사한다(단품은 두께 큰 순서로 전부) */
  window.copyDrainCodes = function (kind) {
    const codes = kind === 'moeum'
      ? [DRAIN_MOEUM_CODE]
      : DRAIN_ROWS.slice().sort((a, b) => b - a).map(t => DRAIN_PRODUCT_CODES[t]).filter(Boolean);
    _copyToClipboard(codes.join('\n'));
  };

  const bandOf = (bands, t) => bands.find(b => t >= b.min && t <= b.max);

  function draw() {
    const pane = document.getElementById('pricing-tab-drainboard');
    if (!pane) return;
    if (typeof calcSheetRow !== 'function' || typeof _resultRow !== 'function'
        || typeof _resultThead !== 'function' || typeof _resultCard !== 'function') {
      pane.innerHTML = '<div style="padding:40px;text-align:center;color:#94a3b8;">경질배수판 단가표를 그리려면 pricing.js가 먼저 불러와져야 합니다.</div>';
      return;
    }

    const rows = DRAIN_ROWS.map(t => {
      const cost = bandOf(DRAIN_COST_BANDS, t).cost;
      const margin = bandOf(DRAIN_MARGIN_BANDS, t).margin;
      return { t, r: { t, ...calcSheetRow(cost, margin, t, DRAIN_AREA) } };
    });

    /* 다른 코드(가격검사·엑셀 등)가 가져다 쓸 수 있게 노출 */
    window.DRAINBOARD_PRICES = rows.map(({ t, r }) => ({ thickness: t, price: r.realPrice, cost: r.costPerSheet }));

    /* 원가 입력 테이블 — 품종이 하나뿐이라 아이소핑크 탭처럼 칸을 넓게 쓰는 표(값은 읽기 전용) */
    const costTable = `
      <table class="pricing-cost-unified-table">
        <colgroup><col style="width:150px"><col style="width:140px"><col style="width:155px"><col style="width:80px"></colgroup>
        <thead><tr><th>품명</th><th>두께 구간</th><th>원가 (원/m²)<br><span class="pricing-th-tiny" style="font-weight:400;color:#94a3b8">1mm 두께당, 운반비 별도</span></th><th class="pricing-col-diff">이전대비</th></tr></thead>
        <tbody>${DRAIN_COST_BANDS.map((b, bi) => `
          <tr${bi === 0 ? ' class="pcut-grade-row"' : ''}>
            ${bi === 0 ? `<td rowspan="${DRAIN_COST_BANDS.length}" class="pcut-name-cell pu-iia">경질배수판<br><span class="pcut-name-sub">2종 2호 사양<br>(1000×2000)</span></td>` : ''}
            <td><span class="pricing-range-label">${b.label}</span></td>
            <td><input type="text" inputmode="numeric" class="pricing-input-field pcut-cost-field" value="${b.cost}" readonly></td>
            <td class="pcut-diff-cell"><span class="pcut-diff-empty">—</span></td>
          </tr>`).join('')}
        </tbody>
      </table>`;

    const codeBtns = `<div class="pgl-btns">
      <button type="button" class="pgl-btn" onclick="event.stopPropagation();copyDrainCodes('danpum')" title="클릭: 단품 코드 ${Object.keys(DRAIN_PRODUCT_CODES).length}개 전체 복사 (150T → 50T)">단품</button>
      <button type="button" class="pgl-btn" onclick="event.stopPropagation();copyDrainCodes('moeum')" title="클릭: 모음전 코드 복사 (${DRAIN_MOEUM_CODE})">모음전</button>
    </div>`;
    const nameTd = `<td rowspan="${rows.length}" class="pricing-name-cell bead-name-cell pu-iia"><span class="pnc-code">배수판</span><span class="pnc-cat">경질배수판</span><span class="pnc-grade">2종 2호 사양</span>${codeBtns}</td>`;
    const dash = '<span style="color:#d1d5db;font-size:12px;">—</span>';
    const tbody = rows.map(({ t, r }, i) => _resultRow(t, r, dash, i === 0 ? nameTd : '', dash)).join('');

    /* 경질우레탄 탭의 등급 서브탭 막대와 같은 모양(등급이 하나라 누를 곳은 없다) */
    const subtabBar = `<div class="bead-subtab-bar">
      <button class="bead-subtab pu-subtab active" type="button">배수판<span class="bead-subtab-sub">2종 2호 사양</span></button>
    </div>`;

    const resultTableHtml = `<table class="pricing-table">
      <colgroup>
        <col style="width:100px"><col style="width:60px"><col style="width:72px"><col style="width:55px"><col style="width:72px">
        <col style="width:90px"><col style="width:90px"><col style="width:90px"><col style="width:72px">
        <col style="width:85px"><col style="width:72px"><col style="width:70px"><col style="width:70px"><col style="width:66px"><col style="width:66px">
      </colgroup>
      ${_resultThead(['품명'])}
      <tbody id="drainboardTableBody">${tbody}</tbody>
    </table>`;

    pane.innerHTML =
      `<div class="card pricing-cost-card">
        <div class="pricing-section-title">원가 입력 <span class="pricing-section-sub">— 품종별 m²당 원가를 입력하세요</span></div>
        <div class="pricing-cost-footer">
          <div class="pricing-base-month-wrap">
            <label class="pricing-base-month-label">단가 기준 년월</label>
            <input type="month" class="pricing-input-field pricing-month-field" value="2026-11" readonly>
          </div>
          ${typeof window.openPriceCheckTest === 'function' ? `<button type="button" class="pricing-margin-edit-btn" onclick="openPriceCheckTest('drainboard')" title="배수판 상품(단품·모음전) 스토어 판매가가 이 표와 같은지 확인합니다(가격은 바꾸지 않음)">스토어 가격검사</button>` : ''}
        </div>
        <div class="pricing-cost-card-inner">
          <div class="pricing-input-table-wrap">${costTable}</div>
        </div>
      </div>` +
      _resultCard('경질배수판 단가표', '규격: 1000×2000mm', subtabBar, resultTableHtml);
  }

  /* 모음전 옵션 엑셀(2026-11-30, 상단 [모음전 옵션] 버튼) — 경질우레탄 탭의 _doPuExport와 같은 서식(.xls, 대표가 요약 + 옵션가는 50T 대비 차액).
     상품명에는 등급(2종 2호)을 넣지 않는다(사용자: 기반 사양일 뿐 배수판의 규격 등급이 아님). */
  const DRAIN_OPTION_HEADER = '경질우레탄 단열배수판';
  /* 관리코드(2026-11-30 확정) — 경질우레탄(U1_·U2_·UQ_…_E)과 같은 방식, UDB = 우레탄 배수판 */
  const drainManageCode = t => `UDB_1000_2000_${t}_E`;

  function saveOptionExcel() {
    const list = window.DRAINBOARD_PRICES || [];
    if (!list.length || typeof _moeumSummaryRows !== 'function') {
      showToast('경질배수판 가격 데이터가 없습니다.', 'error');
      return;
    }
    const basePrice = list[0].price;
    const rows = [
      ..._moeumSummaryRows(basePrice, list.map(p => p.price)),
      [DRAIN_OPTION_HEADER, '옵션가', '재고수량', '관리코드', '사용여부'],
      ...list.map(p => [`1000x2000 ${p.thickness}T`, p.price - basePrice, 99999, drainManageCode(p.thickness), 'Y']),
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 22 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws, '경질배수판 옵션');
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    XLSX.writeFile(wb, `스마트스토어_경질우레탄_단열배수판_옵션_${dateStr}.xls`);
    showToast('경질배수판 모음전 엑셀 저장 완료!', 'success');
  }

  window.exportDrainOptionExcel = function () {
    if (typeof XLSX !== 'undefined') { saveOptionExcel(); return; }
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = saveOptionExcel;
    document.head.appendChild(s);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
})();
