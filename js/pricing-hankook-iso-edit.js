// pricing-hankook-iso-edit.js — 아이소핑크 탭 입력 처리(원가·마진·접착 가공비)
// 2026-12-22 pricing-hankook.js를 나눔. 로드 순서를 지켜야 한다: pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
function renderHkIsopinkPane() {
  const marginCard = _hkIsoDraftMarginCard();
  const superTabs = HK_ISO_SUPER_TABS.map((s, index) => `
    <button class="bead-subtab${index === 0 ? ' active' : ''}" onclick="setHkIsoSuperTab('${s.id}',this)">${s.label}<span class="bead-subtab-sub">${s.sub}</span></button>`
  ).join('');
  const superPanes = HK_ISO_SUPER_TABS.map((s, index) => `
    <div id="hkIsoSuper-${s.id}" class="hk-iso-super-pane${index === 0 ? ' active' : ''}">
      <div class="hk-iso-accordion-list" id="hkIsoAccordionList-${s.id}">
        ${s.accordions.map((acc, ai) => _hkIsoAccordionSectionHtml(acc, ai === 0)).join('')}
      </div>
    </div>`
  ).join('');

  // 맨 위: 경쟁사 가격 · 가격 경쟁력 구역(js/pricing-hankook-compare.js를 불러온 화면에서만 나온다).
  const compareSection = typeof window.hkCompareSectionHtml === 'function' ? window.hkCompareSectionHtml('hk_isopink') : '';
  // 경쟁사 비교(js/pricing-hankook-compare.js) — 카드 제목 옆 [경쟁사 비교] 단추, 누르면 이 카드의 단가표 전체가 경쟁사 화면으로 바뀐다.
  const cmp = typeof window.hkCompareCardParts === 'function' ? window.hkCompareCardParts('hk_isopink') : { btn: '', panel: '', view: 'calc' };
  return `<div id="hkIsoBaseDataSection">
    ${compareSection}${marginCard}<div data-cmp-view="${cmp.view}" class="card pricing-result-card">
      <div class="pricing-result-header">
        <div class="pricing-result-title">한국단열 아이소핑크 기준 판매가<span class="pricing-spec-badge">원가·배송 통합</span></div>
        ${cmp.btn}
      </div>
      ${cmp.panel}
      <div class="bead-subtab-bar" id="hkIsoSuperTabBar">${superTabs}</div>
      ${superPanes}
    </div>
  </div>`;
}

/* 상위 탭(일반/접착식/쿠팡 위너) 전환 — 각 탭 안 아코디언은 열고 닫은 상태를
   그대로 유지한다(탭을 다시 눌러도 초기화하지 않음). */
window.setHkIsoSuperTab = function(superId, el) {
  document.querySelectorAll('#hkIsoSuperTabBar .bead-subtab').forEach(button => button.classList.remove('active'));
  document.querySelectorAll('.hk-iso-super-pane').forEach(pane => pane.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('hkIsoSuper-' + superId)?.classList.add('active');
  _lockHkIsoRowPriceEditors();
};

/* 아코디언 머리글 클릭 — 그 아코디언만 독립적으로 열고 닫는다(다 접을 수도,
   다 펼칠 수도 있음. 다른 아코디언 상태에는 영향 없음). */
window.toggleHkIsoAccordion = function(accId) {
  document.getElementById('hkIsoAcc-' + accId)?.classList.toggle('open');
  _lockHkIsoRowPriceEditors();
};

function _lockHkIsoRowPriceEditors() {
  document.querySelectorAll('.hk-iso-final-price-input').forEach(input => {
    input.readOnly = true;
    input.closest('.hk-iso-draft-price')?.classList.remove('editing');
  });
}

window.beginHkIsoRowPriceEdit = function(source) {
  const cell = source.closest('.hk-iso-draft-price');
  const input = cell?.querySelector('.hk-iso-final-price-input');
  if (!input) return;
  input.dataset.editStartPrice = String(_hkIsoDraftParseNumber(input.value));
  input.readOnly = false;
  cell.classList.add('editing');
  input.focus();
  input.select();
};

window.finishHkIsoRowPriceEdit = function(input) {
  window.formatHkIsoDraftPrice(input);
  input.readOnly = true;
  input.closest('.hk-iso-draft-price')?.classList.remove('editing');
  window.updateHkIsoPriceHistory(input);
};

window.updateHkIsoPriceHistory = function(input) {
  const cell = input.closest('.hk-iso-draft-price');
  const history = cell?.querySelector('.hk-iso-price-history');
  if (!history) return;
  const originalPrice = Number(input.dataset.originalPrice || 0);
  const currentPrice = _hkIsoDraftParseNumber(input.value);
  const changed = currentPrice !== originalPrice;
  history.hidden = !changed;
  cell.classList.toggle('changed', changed);
};

window.revertHkIsoRowPrice = function(button) {
  const cell = button.closest('.hk-iso-draft-price');
  const input = cell?.querySelector('.hk-iso-final-price-input');
  if (!input) return;
  input.value = Number(input.dataset.originalPrice || 0).toLocaleString();
  window.recalcHkIsoDraftRow(input);
  window.updateHkIsoPriceHistory(input);
  input.readOnly = true;
  cell.classList.remove('editing');
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

window.handleHkIsoRowPriceKey = function(event, input) {
  if (event.key === 'Enter') input.blur();
  if (event.key === 'Escape') {
    input.value = Number(input.dataset.editStartPrice || input.dataset.originalPrice || 0).toLocaleString();
    window.recalcHkIsoDraftRow(input);
    window.updateHkIsoPriceHistory(input);
    input.blur();
  }
};

/* 접착 가공비(접착식 원장 한 장당 원가에 더하는 고정 금액) 편집 창 */
window.openHkIsoAdhesiveModal = function() {
  const modal = document.getElementById('hkIsoAdhesiveModal');
  const input = document.getElementById('hkIsoAdhesiveFeeInput');
  if (!modal || !input) return;
  input.value = HK_ISO_DRAFT_ADHESIVE_ADDON.toLocaleString();
  modal.style.display = 'flex';
  input.focus();
  input.select();
};

window.closeHkIsoAdhesiveModal = function() {
  const modal = document.getElementById('hkIsoAdhesiveModal');
  if (modal) modal.style.display = 'none';
};

window.confirmHkIsoAdhesiveModal = function() {
  const input = document.getElementById('hkIsoAdhesiveFeeInput');
  if (!input) return;
  const fee = _hkIsoDraftParseNumber(input.value);
  if (fee !== HK_ISO_DRAFT_ADHESIVE_ADDON) {
    HK_ISO_DRAFT_ADHESIVE_ADDON = fee;
    Object.values(HK_ISO_CONNECTED_DRAFTS).forEach(draft => {
      if (Number(draft.fixedCostAddon) > 0) draft.fixedCostAddon = fee;
    });
    window.updateHkIsoDraftFixedCost('shared', { value: fee });
    // 스티로폼 접착식 행도 같은 접착 가공비를 쓴다(js/pricing-hankook-bead.js).
    if (typeof window.hkBeadApplyUnits === 'function') window.hkBeadApplyUnits();
    if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
  }
  closeHkIsoAdhesiveModal();
};

window.hkIsoSetBaseMonth = function(value) {
  HK_ISO_DRAFT_BASE_MONTH = String(value || '');
  // 단가 기준 년월은 한국단열 전체에 하나다 — 아이소핑크·스티로폼 카드의 입력칸을 같이 맞춘다.
  ['hkIsoBaseMonth', 'hkBeadBaseMonth', 'hkSubBaseMonth'].forEach(id => {
    const input = document.getElementById(id);
    if (input && input.value !== HK_ISO_DRAFT_BASE_MONTH) input.value = HK_ISO_DRAFT_BASE_MONTH;
  });
};

function _hkIsoDraftApplySharedCost(thickness) {
  const baseCost = _hkIsoDraftBaseCost(thickness);
  const extraMargin = Number(HK_ISO_DRAFT_EXTRA_MARGINS[thickness] || 0);
  const appliedCost = baseCost + extraMargin;
  document.querySelectorAll(`.hk-iso-base-cost-preview[data-thickness="${thickness}"]`).forEach(cell => {
    cell.textContent = _hkIsoDraftNumber(baseCost);
  });
  document.querySelectorAll(`.hk-iso-applied-cost-input[data-thickness="${thickness}"]`).forEach(input => {
    if (document.activeElement !== input) input.value = _hkIsoDraftNumber(appliedCost);
  });
  window.updateHkIsoDraftMargin('shared', Number(thickness), { value: appliedCost });
}

/* 실제 원가를 바꿔도 적용 원가는 그대로 둔다(적용 원가는 사람이 정한 값) — 저장 값인 추가마진(= 적용 − 실제)을 그만큼 맞춘다. */
window.updateHkIsoDraftBaseCost = function(band) {
  const input = document.getElementById(`hkIsoDraftBaseCost-${band}`);
  const previous = Number(HK_ISO_DRAFT_BASE_COSTS[band] || 0);
  const next = input ? _hkIsoDraftParseNumber(input.value) : previous;
  if (next !== previous) {
    Object.keys(HK_ISO_DRAFT_EXTRA_MARGINS).forEach(thickness => {
      if (_hkIsoDraftBaseBand(thickness) === band) {
        HK_ISO_DRAFT_EXTRA_MARGINS[thickness] = Number(HK_ISO_DRAFT_EXTRA_MARGINS[thickness] || 0) + previous - next;
      }
    });
    HK_ISO_DRAFT_BASE_COSTS[band] = next;
  }
  Object.keys(HK_ISO_DRAFT_EXTRA_MARGINS).forEach(thickness => {
    if (_hkIsoDraftBaseBand(thickness) === band) _hkIsoDraftApplySharedCost(Number(thickness));
  });
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

/* 두께별 적용 원가를 직접 입력한다 — 저장은 예전 형식 그대로 추가마진(= 적용 원가 − 실제 원가)으로 한다. */
window.updateHkIsoAppliedCost = function(thickness, input) {
  const applied = _hkIsoDraftParseNumber(input.value);
  HK_ISO_DRAFT_EXTRA_MARGINS[thickness] = applied - _hkIsoDraftBaseCost(Number(thickness));
  _hkIsoDraftApplySharedCost(Number(thickness));
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

/* 행 하나의 원가(mm당 원가 × 두께 + 접착 가공비)를 새로 계산해서 판매원가·예상판매가·마진을 갱신한다.
   아이소핑크(두께별 추가마진)와 스티로폼(등급·원장별 원가)이 함께 쓴다. */
function _hkIsoDraftApplyRowCost(row, thickness, marginPerMm) {
  const saleSize = row.dataset.saleSize;
  const divisor = _hkIsoDraftDivisor(saleSize);
  const quantity = Number(saleSize.split('-').pop()) || 1;
  const fixedCostAddon = _hkIsoDraftParseNumber(row.dataset.fixedCostAddon);
  const sheetCost = marginPerMm * Number(thickness) + fixedCostAddon;
  const rawSaleCost = sheetCost / divisor * quantity;
  const saleCost = Math.round(rawSaleCost);
  const referenceMargin = _hkIsoDraftParseNumber(row.dataset.referenceMargin);
  const shipping = _hkIsoDraftParseNumber(row.dataset.shipping);
  const expectedPrice = _hkIsoDraftExpectedPrice(rawSaleCost, referenceMargin, shipping);
  row.dataset.saleCost = saleCost;
  row.dataset.saleCostRaw = rawSaleCost;
  row.dataset.sheetCost = sheetCost;
  row.dataset.marginPerMm = marginPerMm;
  row.querySelector('.hk-iso-draft-sale-cost').textContent = _hkIsoDraftNumber(saleCost);
  row.querySelector('.hk-iso-draft-expected-price').textContent = _hkIsoDraftNumber(expectedPrice);
  if (row.querySelector('.hk-iso-draft-name').textContent.trim()) {
    row.querySelector('.hk-iso-draft-sheet-cost').textContent = _hkIsoDraftNumber(sheetCost);
    row.querySelector('.hk-iso-draft-margin-per-mm').textContent = _hkIsoDraftNumber(marginPerMm);
  }
  // 원장 판매가 칸이 원가와 같은 표(스티로폼 KS 표)는 원가를 따라간다.
  if (row.dataset.sheetFollow === '1') row.children[4].textContent = _hkIsoDraftNumber(sheetCost);
  const finalPriceInput = row.querySelector('.hk-iso-final-price-input');
  if (finalPriceInput) window.recalcHkIsoDraftRow(finalPriceInput);
}

window.updateHkIsoDraftMargin = function(tabId, thickness, input) {
  const marginPerMm = _hkIsoDraftParseNumber(input.value);
  // 'shared'는 아이소핑크 공통 원가 — 스티로폼 행(data-line="bead")은 자기 원가를 따로 쓰니 건드리지 않는다.
  const rowSelector = tabId === 'shared'
    ? `.hk-iso-draft-table tbody tr[data-thickness="${thickness}"]:not([data-line="bead"])`
    : `.hk-iso-draft-table tbody tr[data-draft-tab="${tabId}"][data-thickness="${thickness}"]`;
  document.querySelectorAll(rowSelector).forEach(row => _hkIsoDraftApplyRowCost(row, thickness, marginPerMm));
};

window.updateHkIsoDraftFixedCost = function(tabId, input) {
  const fixedCostAddon = _hkIsoDraftParseNumber(input.value);
  const thicknesses = new Set();
  const rowSelector = tabId === 'shared'
    ? '.hk-iso-draft-table tbody tr[data-is-adhesive="1"]'
    : `.hk-iso-draft-table tbody tr[data-draft-tab="${tabId}"]`;
  document.querySelectorAll(rowSelector).forEach(row => {
    row.dataset.fixedCostAddon = fixedCostAddon;
    thicknesses.add(row.dataset.thickness);
  });
  thicknesses.forEach(thickness => {
    if (tabId === 'shared') {
      _hkIsoDraftApplySharedCost(Number(thickness));
    } else {
      const marginInput = document.querySelector(`.hk-iso-draft-margin-input[data-draft-tab="${tabId}"][data-thickness="${thickness}"]`);
      if (marginInput) window.updateHkIsoDraftMargin(tabId, Number(thickness), marginInput);
    }
  });
};

window.recalcHkIsoDraftRow = function(input) {
  const row = input.closest('tr');
  if (!row) return;
  const saleCost = row.dataset.saleCostRaw !== undefined
    ? _hkIsoDraftParseNumber(row.dataset.saleCostRaw)
    : _hkIsoDraftParseNumber(row.dataset.saleCost);
  const shipping = _hkIsoDraftParseNumber(row.dataset.shipping);
  const price = _hkIsoDraftParseNumber(input.value);
  const rawMargin = price - saleCost;
  const margin = Math.round(rawMargin);
  const fee = Math.round(price * 0.06);
  const vat = Math.round(price * 0.10);
  const rawNetMargin = rawMargin - fee - vat - shipping;
  const netMargin = Math.round(rawNetMargin);
  const rate = price > 0 ? Math.round(rawNetMargin / price * 100) : 0;
  row.querySelector('.hk-iso-draft-margin').textContent = _hkIsoDraftNumber(margin);
  row.querySelector('.hk-iso-draft-fee').textContent = _hkIsoDraftNumber(fee);
  row.querySelector('.hk-iso-draft-vat').textContent = _hkIsoDraftNumber(vat);
  row.querySelector('.hk-iso-draft-net-margin').textContent = _hkIsoDraftNumber(netMargin);
  row.querySelector('.hk-iso-draft-rate').textContent = _hkIsoDraftNumber(rate, '%');
  const actualCell = row.querySelector('.hk-iso-draft-rate-actual');
  if (actualCell) {
    const actual = _hkIsoDraftActualMargin(row.dataset.thickness, _hkIsoDraftParseNumber(row.dataset.fixedCostAddon), row.dataset.saleSize, price, shipping);
    actualCell.textContent = _hkIsoDraftNumber(actual.rate, '%');
  }
  _hkIsoDraftUpdateRowTooltip(row);
  _hkIsoRefreshUnifiedRowElement(row);
};

window.formatHkIsoDraftPrice = function(input) {
  const value = _hkIsoDraftParseNumber(input.value);
  input.value = value ? value.toLocaleString() : '';
};

document.addEventListener('click', function(event) {
  const adhesiveModal = document.getElementById('hkIsoAdhesiveModal');
  if (adhesiveModal && event.target === adhesiveModal) closeHkIsoAdhesiveModal();
  const shippingModal = document.getElementById('hkIsoShippingModal');
  if (shippingModal && event.target === shippingModal) closeHkIsoShippingModal();
});

/* 한국단열 단가표에 진입할 때 항상 맨 앞의 아이소핑크(일반 > 600x900 일반)부터
   보여준다 — 아코디언을 전부 접어놓고 나갔다 들어와도 다시 첫 아코디언만 열어준다. */
window.resetHkPricingView = function() {
  const firstCategoryButton = document.querySelector('#hkCategoryTabs .pricing-tab');
  const firstSuperButton = document.querySelector('#hkIsoSuperTabBar .bead-subtab');
  window.setHkPricingTab(HK_CATEGORIES[0].id, firstCategoryButton);
  window.setHkIsoSuperTab(HK_ISO_SUPER_TABS[0].id, firstSuperButton);
  const firstSuperTab = HK_ISO_SUPER_TABS[0];
  if (firstSuperTab && firstSuperTab.accordions[0]) {
    const list = document.getElementById('hkIsoAccordionList-' + firstSuperTab.id);
    list?.querySelectorAll('.hk-iso-accordion').forEach(section => {
      section.classList.toggle('open', section.id === 'hkIsoAcc-' + firstSuperTab.accordions[0].id);
    });
  }
  _lockHkIsoRowPriceEditors();
  // 처음 들어올 때 한 번 DB에서 저장값을 불러온다(js/pricing-hankook-db.js).
  if (typeof window.hkDbEnsureLoaded === 'function') window.hkDbEnsureLoaded();
};
