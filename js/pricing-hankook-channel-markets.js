// pricing-hankook-channel-markets.js — 쿠팡·11번가형·ESM 표, 판매상태, 몰별 화면 그리기
// 2026-12-22 pricing-hankook.js를 나눔. 로드 순서를 지켜야 한다: pricing-hankook.js → pricing-hankook-iso-shipping.js → pricing-hankook-channel-data.js → pricing-hankook-channel.js → pricing-hankook-channel-markets.js → pricing-hankook-iso-edit.js
/* 쿠팡 채널 표 — Product ID(상품) 하나에 옵션 ID가 옵션마다 따로 있고, 옵션마다 가격이 독립이라
   기준가·옵션가 개념이 없다. 종류가 두 가지라(일반=쿠폰형, 위너) 칸을 이렇게 나눴다:
     계산 과정  : 총판매가 → 판매가(×1.05) → 쿠폰 적용 전 → 쿠폰 할인율 → 쿠폰 적용 최종
     수동 판매가: 위너 옵션만 입력 가능(다른 판매자와 가격을 맞추려고 직접 정한 가격)
     등록 판매가: 쿠팡에 실제로 입력하는 가격 — 초록 강조는 이 칸 하나만. 일반은 쿠폰 적용 전 판매가,
                  위너는 수동 판매가(있으면) 아니면 판매가(×1.05)
     수정 전 판매가·차액은 등록 판매가 기준, 메모는 옵션마다 자유롭게 남긴다(위너 관련 메모 등). */
/* 몰별 표 머리 아래 메모 줄 — 값이 몰마다 일부러 다른 곳을 나중에 헷갈리지 않게 적어 둔다(2026-10-22 사용자 요청). 채널|카테고리 → 글. */
const HK_CHANNEL_NOTES = {
  'coupang|hk_bead': '스티로폼·네오폴의 "한국단열 배송비" 칸(6,500원, 일부 6,000원)은 **일부러 예전 값 그대로 둔 것**입니다. 한국단열 스마트스토어는 스티로폼·네오폴 모두 2026-10-22에 5,500원으로 내렸지만 이 몰은 옵션마다 배송비를 직접 적어 둔 값(6,500/6,000)으로 가격을 계산하고, 사용자가 따로 수정하지 않기로 했습니다. 한국단열과 달라도 오류가 아닙니다. 바꾸려면 옵션별 hkdShipping을 고치세요.',
  'esm|hk_bead': '스티로폼·네오폴의 "한국단열 배송비" 칸(6,500원)은 **일부러 예전 값 그대로 둔 것**입니다. 한국단열 스마트스토어는 스티로폼·네오폴 모두 2026-10-22에 5,500원으로 내렸지만 이 몰은 옵션마다 6,500원을 직접 적어 둔 값으로 가격을 계산하고, 사용자가 따로 수정하지 않기로 했습니다. 한국단열과 달라도 오류가 아닙니다.',
  '11st|hk_bead': '스티로폼·네오폴의 "한국단열 배송비" 칸(6,500원)은 **일부러 예전 값 그대로 둔 것**입니다. 한국단열 스마트스토어는 스티로폼·네오폴 모두 2026-10-22에 5,500원으로 내렸지만 이 몰은 옵션마다 6,500원을 직접 적어 둔 값으로 가격을 계산하고, 사용자가 따로 수정하지 않기로 했습니다. 한국단열과 달라도 오류가 아닙니다.',
};
function _hkChannelNoteHtml(channelId, categoryId) {
  const note = HK_CHANNEL_NOTES[`${channelId}|${categoryId}`];
  if (!note) return '';
  const html = String(note).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return `<div class="hk-channel-note" style="margin:10px 16px 0;padding:10px 14px;border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;color:#92400e;font-size:12.5px;line-height:1.55;">※ 메모 · ${html}</div>`;
}

/* 쿠팡 표의 Product ID 칸 버튼 — 위에서부터 [상품코드 복사](네이버 표와 같은 공용 버튼, 누구에게나 보임), 이 상품의 옵션을 쿠팡 일괄변경 양식으로 내려받는 [쿠팡 양식](js/pricing-hankook-coupang-excel.js, 관리자에게만). */
function _hkCoupangExcelButtonHtml(channelId, product) {
  return window.currentUser?.role !== 'admin' || typeof window.hkCoupangExcelDownload !== 'function' ? ''
    : `<button type="button" class="pgl-btn pgl-btn-wide" onclick="hkCoupangExcelDownload('${channelId}',{productId:'${product.productId}'})" title="이 상품의 옵션을 쿠팡 일괄변경 양식으로 내려받습니다(단가표 값이 쿠팡 목록과 다른 옵션만 변경 칸이 채워집니다)">쿠팡 양식</button>`;
}
function _hkCoupangExcelProductButtonHtml(channelId, product) {
  return `<div class="pgl-btns pgl-btns-fit">${_hkCopyProductCodeButtonHtml(product)}${_hkCoupangExcelButtonHtml(channelId, product)}</div>`;
}

function _hkCoupangCategoryTableHtml(channelId, categoryId, products) {
  const categoryLabel = HK_CATEGORIES.find(c => c.id === categoryId)?.label || categoryId;
  const config = HK_CHANNEL_CONFIG[channelId];
  const num = _hkIsoDraftNumber;
  // 창문형단열재 표는 한국단열(네이버) 판매가에서 계산하는 열(네이버 판매가·배송비, 총판매가, 판매가 ×1.05, 쿠폰 적용 전 판매가, 쿠폰 할인율, 쿠폰 적용 최종 판매가)이 필요 없어 뺀다
  // (사용자 지시 2026-09-30) — 등록 판매가는 쿠팡가 탭의 반영 개당단가(재질·두께)다.
  const slim = categoryId === 'hk_window';
  const columnCount = slim ? 14 : 21;
  let rowsHtml = '';
  let optionCount = 0;
  let manualCount = 0;
  // 옵션에 section(업체 등록 상품명)·sectionId(업체상품 ID)가 있으면 그 단위로 접는다 — 창문형단열재는 옵션이 640개라 접힌 채로도 다 그리면 표가 너무 크고 느려서,
  // 접힌 구간은 요약 줄만 그리고 펼칠 때(hkToggleChannelSection) 표를 다시 그려 그 구간 행만 채운다. 상품이 여러 개(Product ID가 옵션마다 다름)여도 구간 하나로 묶는다.
  const sectionStats = {};
  products.forEach(product => product.items.forEach(item => {
    if (!item.section) return;
    const key = `${channelId}|${item.sectionId || ''}|${item.section}`;
    const stat = sectionStats[key] || (sectionStats[key] = { count: 0, products: new Set(), min: null, max: null, changed: 0 });
    stat.count++;
    stat.products.add(product.productId);
    if (item.prevPrice != null) {
      stat.min = stat.min == null ? item.prevPrice : Math.min(stat.min, item.prevPrice);
      stat.max = stat.max == null ? item.prevPrice : Math.max(stat.max, item.prevPrice);
    }
    const target = _hkChannelTargetPrice(categoryId, item.productCode, channelId, product, item);
    if (!item.status && target != null && item.prevPrice != null && target !== item.prevPrice) stat.changed++;
  }));
  let lastSectionKey = '';
  products.forEach((product, groupIndex) => {
    product.items.forEach((item, i) => {
      optionCount += 1;
      const sectionKey = item.section ? `${channelId}|${item.sectionId || ''}|${item.section}` : '';
      // 상품 하나가 구간 하나로만 이뤄진 상품(단열벽지 2.3m·10m·20m)은 구간 줄 위에 상품 줄을 둔다(한국단열 스마트스토어 단열벽지 표와 같은 구조, 2026-10-22):
      // 상품번호 · 옵션 개수 · [상품코드 복사] · [쿠팡 양식]. 옵션 행이 접혀 있어도 보인다.
      const soleSection = !!item.section && sectionStats[sectionKey].products.size === 1
        && product.items.every(it => it.section === item.section && (it.sectionId || '') === (item.sectionId || ''));
      if (i === 0 && soleSection) {
        const productLink = _hkChannelProductLink(channelId, product);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-product-row">
          <td colspan="${columnCount}">
            <div class="hk-kind-head">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-box"></i></span>
              <strong>${productLink ? `<a href="${productLink}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId}</strong>
              <span class="hk-group-count">옵션 ${product.items.length}개</span>
              ${_hkCopyProductCodeButtonHtml(product)}${_hkCoupangExcelButtonHtml(channelId, product)}
            </div>
          </td>
        </tr>`;
      }
      if (sectionKey && sectionKey !== lastSectionKey) {
        const stat = sectionStats[sectionKey];
        const sectionExpanded = _hkExpandedChannelSections.has(sectionKey);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-summary-row${sectionExpanded ? ' is-expanded' : ''}" data-section-key="${sectionKey}">
          <td colspan="${columnCount}">
            <button type="button" class="hk-group-toggle" aria-expanded="${sectionExpanded}" onclick="hkToggleChannelSection(this)">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-table-cells"></i></span>
              <strong>${item.section}</strong>
              ${item.sectionId ? `<span class="hk-group-representative">업체상품 ${item.sectionId}</span>` : ''}
              <span class="hk-group-count">상품 ${stat.products.size}개 · 옵션 ${stat.count}개${stat.min != null ? ` · 판매가 ${_hkIsoDraftNumber(stat.min)} ~ ${_hkIsoDraftNumber(stat.max)}원` : ''}</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
              <span class="hk-group-toggle-label">${sectionExpanded ? '옵션 접기' : '옵션 보기'}</span>
              <i class="fa-solid fa-chevron-down hk-group-chevron"></i>
            </button>
          </td>
        </tr>`;
      }
      lastSectionKey = sectionKey;
      if (sectionKey && !_hkExpandedChannelSections.has(sectionKey)) return;
      // 관리코드가 없는 옵션(창문형단열재)은 계산할 수 없는 칸을 "—" 대신 공백으로 둔다(사용자 요청 — 없는 데이터는 공백).
      const blankMissing = !item.productCode || !!item.windowKey; // 창문형단열재는 한국단열 판매가에서 계산하는 옵션이 아니라 그 칸들이 비어 있다
      const num = blankMissing ? (value, suffix) => (value == null ? '' : _hkIsoDraftNumber(value, suffix)) : _hkIsoDraftNumber;
      const parts = _hkCoupangPriceParts(categoryId, item.productCode, config, item, product);
      // 등록 판매가 — 일반 옵션은 한국단열 판매가에서 계산(parts), 창문형단열재 옵션은 재질·두께의 쿠팡 반영 개당단가(windowKey).
      const windowPrice = item.windowKey && typeof window.hkWindowCoupangPriceByKey === 'function' ? window.hkWindowCoupangPriceByKey(item.windowKey) : null;
      const registered = windowPrice != null ? windowPrice : (parts ? parts.registered : (item.targetPrice != null ? Number(item.targetPrice) : null)); // 계산식에 아직 안 연결한 옵션(쿠팡 신규 추가)은 받은 현재 판매가(targetPrice)
      const isWinner = !!parts && parts.winner;
      const isPlain = isWinner || (!!parts && !!parts.noCoupon); // 쿠폰이 없는 옵션(위너·쿠폰 없는 기타단열재) — 쿠폰 칸을 '쿠폰 없음'으로
      const isManual = isWinner && parts.manual != null;
      if (isManual) manualCount += 1;
      const inactive = !!item.status;
      const priceDiff = (registered != null && item.prevPrice != null) ? registered - item.prevPrice : null;
      const priceChanged = !inactive && !!priceDiff;
      const link = _hkChannelProductLink(channelId, product);
      const idValue = (link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId) + _hkChannelGroupBadge(product);
      // 구간(section)으로 접히는 옵션은 첫 줄이 없을 수 있어 rowspan 대신 줄마다 Product ID를 적는다.
      const idCell = item.section
        ? `<td class="hk-iso-listing-id">${idValue}</td>`
        : (i === 0 ? `<td class="hk-iso-listing-id" rowspan="${product.items.length}">${idValue}${_hkCoupangExcelProductButtonHtml(channelId, product)}</td>` : '');
      const statusOptions = [['', '판매중'], ['soldout', '품절'], ['stopped', '판매중지']]
        .map(([value, label]) => `<option value="${value}"${(item.status || '') === value ? ' selected' : ''}>${label}</option>`).join('');
      const rowClass = `${i === 0 && groupIndex > 0 && !item.section ? 'hk-iso-listing-group-start' : ''}${inactive ? ` is-inactive is-${item.status}` : ''}${sectionKey ? ' hk-section-member-row' : ''}`.trim();
      // 수동 판매가 — 위너 옵션만. 계산한 판매가와 얼마나 다른지 작게 보여준다.
      const manualGap = isManual ? parts.manual - parts.listPrice : 0;
      const manualCell = isWinner
        ? `<td class="hk-manual-cell${isManual ? ' is-manual' : ''}"><input type="text" inputmode="numeric" class="pricing-input-field hk-manual-input" value="${isManual ? parts.manual.toLocaleString() : ''}" placeholder="자동" title="다른 판매자와 가격을 맞추려고 직접 정한 판매가입니다. 비우면 계산한 판매가(×${config.listPercent / 100})를 씁니다." onchange="hkCoupangSetManualPrice('${channelId}','${product.productId}',${i},this.value)">${isManual ? `<small class="hk-manual-gap">계산가 ${manualGap > 0 ? '+' : ''}${num(manualGap)}</small>` : ''}</td>`
        : `<td class="hk-manual-cell is-none">${blankMissing ? '' : '—'}</td>`;
      rowsHtml += `<tr class="${rowClass}" data-hk-key="${product.productId}|${i}"${sectionKey ? ` data-section-key="${sectionKey}"` : ''}>
        ${idCell}
        <td>${_hkCoupangOptionLink(channelId, product, item) ? `<a class="hk-option-link" href="${_hkCoupangOptionLink(channelId, product, item)}" target="_blank" rel="noopener noreferrer" title="쿠팡에서 이 옵션 열기">${item.optionId}</a>` : (item.optionId || '—')}</td>
        <td class="hk-iso-draft-name">${_hkChannelItemName(categoryId, product, item)}</td>
        <td class="hk-iso-draft-code">${item.productCode || ''}</td>
        <td class="hk-iso-listing-status"><select class="hk-channel-status-select${inactive ? ' is-' + item.status : ''}" onchange="hkChannelSetStatus('${channelId}','${product.productId}',${i},this.value)" title="옵션 판매상태">${statusOptions}</select></td>
        ${slim ? '' : `<td>${num(parts?.hkdPrice)}</td>
        <td>${num(parts?.hkdShipping)}</td>
        <td>${num(parts?.total)}</td>
        <td>${num(parts?.listPrice)}${parts && parts.listPercent != null && parts.listPercent !== config.listPercent ? `<span class="hk-list-percent-badge" title="이 옵션만 판매가 비율이 다릅니다(기본 ×${config.listPercent / 100})">×${parts.listPercent / 100}</span>` : ''}</td>
        <td${isPlain ? ' title="쿠폰이 없는 상품이라 쿠폰 적용 전 판매가가 없습니다"' : ''}>${isPlain ? '—' : num(parts?.preCoupon)}</td>
        <td class="hk-coupon-off is-off-${parts && parts.couponOff != null ? parts.couponOff : (parts && parts.couponFlat != null ? 'flat' : 'none')}"${isPlain ? ' title="쿠폰이 없고 판매가를 그대로 받습니다"' : (parts && parts.couponFlat != null ? ' title="퍼센트가 아니라 원 단위 정액 쿠폰입니다"' : '')}>${isPlain ? '쿠폰 없음' : (parts && parts.couponFlat != null ? num(parts.couponFlat) + '원' : (parts && parts.couponOff != null ? parts.couponOff + '%' : (blankMissing ? '' : '—')))}</td>
        <td class="hk-price-final${isPlain ? ' is-plain' : ''}"${isPlain ? ' title="쿠폰이 없어서 등록 판매가와 같은 값입니다"' : ''}>${num(parts?.finalPrice)}</td>`}
        ${manualCell}
        <td class="hk-iso-ship-final-price${priceChanged ? ' is-changed' : ''}"${isManual ? ' title="수동 판매가를 쓰고 있습니다"' : (parts && parts.fixed ? ' title="고정 등록가입니다 — 한국단열·아이소핑크 단가가 바뀌어도 이 값은 그대로입니다"' : '')}>${num(registered)}${isManual ? '<span class="hk-manual-tag">수동</span>' : (parts && parts.fixed ? '<span class="hk-manual-tag">고정</span>' : '')}</td>
        <td class="hk-iso-listing-prev-price">${num(item.prevPrice)}</td>
        <td class="hk-iso-listing-diff${priceChanged ? ' is-changed' : ''}">${priceDiff == null ? (blankMissing ? '' : '—') : (priceDiff > 0 ? '+' : '') + num(priceDiff)}</td>
        ${item.stockFixed != null
          ? `<td>${num(item.stockFixed)}</td>` // 재고는 판매중·품절·판매중지 상관없이 늘 이 값(창문형단열재 = 99,999, 사용자 지시 2026-09-30)
          : `<td${_hkChannelStockCellAttrs(item)}>${item.stockUnknown && !item.status ? '' : num(_hkChannelStock(item, 99999))}</td>`}
        <td>${product.baseShipping == null ? '' : (product.baseShipping ? num(product.baseShipping) : '무료')}</td>
        <td>${num(product.jejuShipping)}</td>
        <td>${product.returnExchange || (blankMissing ? '' : '—')}</td>
        <td class="hk-memo-cell"><input type="text" class="pricing-input-field hk-memo-input" value="${_hkEscapeAttr(item.memo || '')}" placeholder="메모" oninput="hkCoupangSetMemo('${channelId}','${product.productId}',${i},this.value)"></td>
      </tr>`;
    });
  });

  const manualBadge = manualCount ? `<span class="hk-channel-status-badge is-manual">수동 판매가 ${manualCount}</span>` : '';
  return `<div class="card pricing-cost-card hk-iso-channel-listing">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${categoryLabel}<span class="pricing-spec-badge">상품 ${products.length} · 옵션 ${optionCount}</span>${manualBadge}</div>
      <span class="pricing-result-hint">${slim
        ? '초록 칸 = <b>등록 판매가</b>(쿠팡에 입력하는 가격) = 쿠팡가 탭의 반영 개당단가(옵션명의 재질·두께 기준)'
        : `초록 칸 = <b>등록 판매가</b>(쿠팡에 입력하는 가격) · 일반: 쿠폰 적용 전 판매가(총판매가×${config.preCouponPercent / 100}, ${config.roundUp.toLocaleString()}원 올림)에 쿠폰(${config.couponOffShipping}%/${config.couponOffFree}%) · 위너: 쿠폰 없음, 수동 판매가가 있으면 그 값, 없으면 총판매가×${config.listPercent / 100}(${config.winnerRoundUnit.toLocaleString()}원 올림) · 쿠폰 없음(기타단열재): 총판매가×${config.listPercent / 100}(10원 올림)`}</span>
    </div>
    ${_hkChannelNoteHtml(channelId, categoryId)}
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-listing-table hk-esm-table hk-coupang-table">
        <colgroup>
          <col style="width:100px"><col style="width:105px"><col style="width:300px"><col style="width:140px"><col style="width:100px">
          ${slim ? '' : `<col style="width:100px"><col style="width:100px"><col style="width:110px"><col style="width:110px">
          <col style="width:130px"><col style="width:90px"><col style="width:130px">`}
          <col style="width:120px"><col style="width:130px"><col style="width:110px"><col style="width:100px">
          <col style="width:100px"><col style="width:90px"><col style="width:100px"><col style="width:100px"><col style="width:220px">
        </colgroup>
        <thead><tr>
          <th class="hk-iso-head-base">Product ID</th>
          <th class="hk-iso-head-base">옵션 ID</th>
          <th class="hk-iso-head-base">상품명</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">판매상태</th>
          ${slim ? '' : `<th class="hk-iso-head-base">네이버<br>판매가</th>
          <th class="hk-iso-head-base">네이버<br>배송비</th>
          <th class="hk-iso-head-base">총판매가<br>(배송비 포함)</th>
          <th class="hk-iso-head-base">판매가<br>(×${config.listPercent / 100} 계산)</th>
          <th class="hk-iso-head-base">쿠폰 적용 전<br>판매가</th>
          <th class="hk-iso-head-base">쿠폰<br>할인율</th>
          <th class="hk-iso-head-base">쿠폰 적용<br>최종 판매가</th>`}
          <th class="hk-iso-head-manual">수동 판매가<br><span class="pricing-th-tiny">위너만 입력</span></th>
          <th class="hk-iso-head-rate">등록 판매가<br><span class="pricing-th-tiny">쿠팡에 입력</span></th>
          <th class="hk-iso-head-prev">수정 전 판매가</th>
          <th class="hk-iso-head-diff">차액</th>
          <th class="hk-iso-head-base">재고수량</th>
          <th class="hk-iso-head-base">배송비</th>
          <th class="hk-iso-head-base">제주배송비</th>
          <th class="hk-iso-head-base">교환/반품</th>
          <th class="hk-iso-head-base">메모</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>`;
}

/* 옵션 판매가(수동) 입력 — 위너 옵션만. 비우면 계산한 판매가(×1.05)로 돌아간다. */
window.hkCoupangSetManualPrice = function(channelId, productId, index, value) {
  const item = _hkChannelFindProduct(channelId, productId)?.items[index];
  if (!item) return;
  const number = Math.round(Number(String(value).replace(/[^\d.]/g, '')));
  if (!String(value).trim() || !Number.isFinite(number) || number <= 0) delete item.manualPrice;
  else item.manualPrice = number;
  window._hkRefreshChannelListing();
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

/* 옵션 메모 — 글자를 칠 때마다 저장값만 바꾸고 표는 다시 그리지 않는다(입력 중인 칸이 풀리지 않게). */
window.hkCoupangSetMemo = function(channelId, productId, index, value) {
  const item = _hkChannelFindProduct(channelId, productId)?.items[index];
  if (!item) return;
  if (value.trim()) item.memo = value;
  else delete item.memo;
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

function _hkEscapeAttr(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
/* 11번가처럼 "상품 하나에 옵션 여럿 + 가격을 한국단열 판매가에서 계산"하는 채널 표. 상품번호를 옵션
   수만큼 묶어 보여주고, 옵션이 둘 이상이면 라디오로 기준가 옵션을 고른다(파란 칸). 옵션가 = 그 옵션
   최종 판매가 − 기준가 옵션 최종 판매가(음수 가능). 가격 규칙은 HK_CHANNEL_CONFIG[channelId]. */
function _hkMarkupOptionsTableHtml(channelId, categoryId, products) {
  const categoryLabel = HK_CATEGORIES.find(c => c.id === categoryId)?.label || categoryId;
  const config = HK_CHANNEL_CONFIG[channelId];
  const channelLabel = config.label || channelId;
  const multiplier = (config.markupPercent / 100).toLocaleString();

  let rowsHtml = '';
  let optionCount = 0;
  // 옵션이 많은 상품(11번가 단열벽지 — 유형·길이마다 색상 수십 개)은 옵션에 section을 적어 두면 구간마다 한 줄 요약으로 접는다(쿠팡·한국단열 표와 같은 방식:
  // hkToggleChannelSection, 기본 접힘, 펼침 상태는 표를 다시 그려도 기억). 요약 줄에 옵션 수·품절·판매중지 수를 보여 준다.
  const sectionStats = {};
  products.forEach(product => product.items.forEach(item => {
    if (!item.section) return;
    const key = `${channelId}|${product.productId}|${item.section}`;
    const stat = sectionStats[key] || (sectionStats[key] = { count: 0, soldout: 0, stopped: 0, changed: 0 });
    stat.count += 1;
    if (item.status === 'soldout') stat.soldout += 1;
    if (item.status === 'stopped') stat.stopped += 1;
    const price = _hkEsmPriceParts(categoryId, item.productCode, config, item)?.finalPrice;
    if (!item.status && price != null && item.prevPrice != null && price !== item.prevPrice) stat.changed += 1;
  }));
  // 구간 위 묶음(item.sectionGroup — 단열벽지 종류) 요약
  const groupStats = {};
  products.forEach(product => product.items.forEach(item => {
    if (!item.sectionGroup) return;
    const key = `${channelId}|${product.productId}|${item.sectionGroup}`;
    const stat = groupStats[key] || (groupStats[key] = { count: 0, soldout: 0, stopped: 0, changed: 0 });
    stat.count += 1;
    if (item.status === 'soldout') stat.soldout += 1;
    if (item.status === 'stopped') stat.stopped += 1;
    const price = _hkEsmPriceParts(categoryId, item.productCode, config, item)?.finalPrice;
    if (!item.status && price != null && item.prevPrice != null && price !== item.prevPrice) stat.changed += 1;
  }));
  products.forEach((product, groupIndex) => {
    const baseIndex = _hkChannelBaseIndex(product);
    const baseParts = _hkEsmPriceParts(categoryId, product.items[baseIndex]?.productCode, config, product.items[baseIndex]);
    // product.basePrice가 있으면(상품 기준가가 어느 옵션 가격도 아닌 경우 — 2K·라이트폼 세트) 그 값을 기준가로 쓰고 기준 옵션 라디오는 없다(한국단열 표와 같은 규칙).
    const fixedBase = product.basePrice != null;
    const basePrice = fixedBase ? Number(product.basePrice) : (baseParts ? baseParts.finalPrice : null);
    product.items.forEach((item, i) => {
      optionCount += 1;
      // 구간으로 접히는 상품은 맨 위에 상품 줄(상품번호·[상품코드 복사]·[모음전 엑셀])을 둔다 — 옵션 행이 접혀 있으면 상품번호 칸의 버튼이 안 보여서(한국단열 단열벽지 표와 같은 구조, 2026-10-22).
      if (i === 0 && item.section) {
        const productLink = _hkChannelProductLink(channelId, product);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-product-row">
          <td colspan="13">
            <div class="hk-kind-head">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-box"></i></span>
              <strong>${productLink ? `<a href="${productLink}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId}</strong>
              <span class="hk-group-count">옵션 ${product.items.length}개</span>
              ${_hkCopyProductCodeButtonHtml(product)}${_hkMoeumExcelButtonHtml(channelId, product)}
            </div>
          </td>
        </tr>`;
      }
      if (item.sectionGroup && (i === 0 || product.items[i - 1].sectionGroup !== item.sectionGroup)) {
        const stat = groupStats[`${channelId}|${product.productId}|${item.sectionGroup}`];
        rowsHtml += `<tr class="hk-group-summary-row hk-section-group-row is-expanded">
          <td colspan="13">
            <div class="hk-group-toggle">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-folder"></i></span>
              <strong>${item.sectionGroup}</strong>
              <span class="hk-group-count">옵션 ${stat.count}개${stat.soldout ? ` · 품절 ${stat.soldout}개` : ''}${stat.stopped ? ` · 판매중지 ${stat.stopped}개` : ''}</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
            </div>
          </td>
        </tr>`;
      }
      const sectionKey = item.section ? `${channelId}|${product.productId}|${item.section}` : '';
      if (sectionKey && (i === 0 || product.items[i - 1].section !== item.section)) {
        const stat = sectionStats[sectionKey];
        const sectionExpanded = _hkExpandedChannelSections.has(sectionKey);
        const link = _hkChannelProductLink(channelId, product);
        rowsHtml += `<tr class="hk-group-summary-row hk-section-summary-row${item.sectionGroup ? ' hk-section-in-group' : ''}${sectionExpanded ? ' is-expanded' : ''}" data-section-key="${sectionKey}">
          <td colspan="13">
            <button type="button" class="hk-group-toggle" aria-expanded="${sectionExpanded}" onclick="hkToggleChannelSection(this)">
              <span class="hk-group-toggle-icon"><i class="fa-solid fa-table-cells"></i></span>
              <strong>${item.section}</strong>
              <span class="hk-group-representative">${link ? `<a href="${link}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${product.productId}</a>` : product.productId}</span>
              <span class="hk-group-count">옵션 ${stat.count}개${stat.soldout ? ` · 품절 ${stat.soldout}개` : ''}${stat.stopped ? ` · 판매중지 ${stat.stopped}개` : ''}</span>
              ${stat.changed ? `<span class="hk-section-changed">가격 변경 ${stat.changed}개</span>` : ''}
              <span class="hk-group-toggle-label">${sectionExpanded ? '옵션 접기' : '옵션 보기'}</span>
              <i class="fa-solid fa-chevron-down hk-group-chevron"></i>
            </button>
          </td>
        </tr>`;
      }
      if (sectionKey && !_hkExpandedChannelSections.has(sectionKey)) return; // 접힌 구간은 행을 만들지 않는다
      const parts = _hkEsmPriceParts(categoryId, item.productCode, config, item);
      const finalPrice = parts ? parts.finalPrice : null;
      const inactive = !!item.status;
      const isBase = !fixedBase && i === baseIndex;
      const multi = product.items.length > 1;
      const baseInactive = isBase && inactive && multi && product.items.some(other => !other.status);
      const priceDiff = (finalPrice != null && item.prevPrice != null) ? finalPrice - item.prevPrice : null;
      const priceChanged = !inactive && !!priceDiff;
      const optionAdd = (finalPrice != null && basePrice != null) ? finalPrice - basePrice : null;
      const link = _hkChannelProductLink(channelId, product);
      const idValue = (link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId) + _hkChannelGroupBadge(product);
      // 구간으로 접히는 상품은 구간의 첫 줄이 없을 수 있어 rowspan 대신 줄마다 상품번호를 적는다(버튼은 첫 줄에만).
      const idCell = item.section
        ? `<td class="hk-iso-listing-id">${idValue}${i === 0 ? _hkProductButtonsHtml(channelId, product) : ''}</td>`
        : (i === 0 ? `<td class="hk-iso-listing-id" rowspan="${product.items.length}">${idValue}${_hkProductButtonsHtml(channelId, product)}</td>` : '');
      const priceNumber = _hkIsoDraftNumber(finalPrice);
      const priceContent = multi && !fixedBase
        ? `<label class="hk-base-pick" title="${isBase ? '이 상품의 기준가가 되는 옵션입니다' : '눌러서 이 옵션을 기준가로 지정'}"><input type="radio" name="hkbase-${channelId}-${product.productId}"${isBase ? ' checked' : ''} onchange="hkChannelSetBase('${channelId}','${product.productId}',${i})"><span>${priceNumber}</span></label>`
        : priceNumber;
      const statusOptions = [['', '판매중'], ['soldout', '품절'], ['stopped', '판매중지']]
        .map(([value, label]) => `<option value="${value}"${(item.status || '') === value ? ' selected' : ''}>${label}</option>`).join('');
      const rowClass = `${i === 0 && groupIndex > 0 ? 'hk-iso-listing-group-start' : ''}${inactive ? ` is-inactive is-${item.status}` : ''}`.trim();
      rowsHtml += `<tr class="${rowClass}${sectionKey ? ' hk-section-member-row' : ''}" data-hk-key="${product.productId}|${i}"${sectionKey ? ` data-section-key="${sectionKey}"` : ''}>
        ${idCell}
        <td class="hk-iso-draft-name">${_hkChannelItemName(categoryId, product, item)}</td>
        <td class="hk-iso-draft-code">${item.productCode}</td>
        <td class="hk-iso-listing-status"><select class="hk-channel-status-select${inactive ? ' is-' + item.status : ''}" onchange="hkChannelSetStatus('${channelId}','${product.productId}',${i},this.value)" title="옵션 판매상태">${statusOptions}</select></td>
        <td>${_hkIsoDraftNumber(parts?.hkdPrice)}</td>
        <td>${_hkIsoDraftNumber(parts?.hkdShipping)}</td>
        <td>${_hkIsoDraftNumber(parts?.total)}</td>
        <td>${_hkIsoDraftNumber(parts?.esmPrice)}</td>
        <td class="hk-iso-ship-final-price${isBase ? ' is-base-option' : ''}${baseInactive ? ' is-base-inactive' : ''}${priceChanged ? ' is-changed' : ''}"${baseInactive ? ' title="기준가 옵션이 품절·판매중지 상태입니다 — 다른 옵션을 기준으로 지정하세요"' : ''}>${priceContent}</td>
        <td>${_hkIsoDraftNumber(basePrice)}</td>
        <td>${optionAdd == null ? '—' : _hkIsoDraftNumber(optionAdd)}</td>
        <td class="hk-iso-listing-prev-price">${_hkIsoDraftNumber(item.prevPrice)}</td>
        <td class="hk-iso-listing-diff${priceChanged ? ' is-changed' : ''}">${priceDiff == null ? '—' : (priceDiff > 0 ? '+' : '') + _hkIsoDraftNumber(priceDiff)}</td>
      </tr>`;
    });
  });

  return `<div class="card pricing-cost-card hk-iso-channel-listing">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${categoryLabel}<span class="pricing-spec-badge">상품 ${products.length} · 옵션 ${optionCount}</span></div>
      <span class="pricing-result-hint">${channelLabel} 최종 판매가 = (한국단열 판매가 + 배송비) × ${multiplier}, ${config.roundUp.toLocaleString()}원 단위 올림 · <span class="hk-base-legend">파란 칸</span> = 기준가 옵션(옵션 옆 동그라미를 눌러 변경)</span>
    </div>
    ${_hkChannelNoteHtml(channelId, categoryId)}
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-listing-table hk-esm-table">
        <colgroup>
          <col style="width:120px"><col style="width:270px"><col style="width:150px"><col style="width:100px">
          <col style="width:110px"><col style="width:90px"><col style="width:110px"><col style="width:110px">
          <col style="width:130px"><col style="width:100px"><col style="width:100px"><col style="width:110px"><col style="width:100px">
        </colgroup>
        <thead><tr>
          <th class="hk-iso-head-base">상품번호</th>
          <th class="hk-iso-head-base">상품명</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">판매상태</th>
          <th class="hk-iso-head-base">한국단열<br>판매가</th>
          <th class="hk-iso-head-base">한국단열<br>배송비</th>
          <th class="hk-iso-head-base">한국단열<br>총판매가</th>
          <th class="hk-iso-head-base">${channelLabel}<br>판매가</th>
          <th class="hk-iso-head-rate">${channelLabel} 최종<br>판매가</th>
          <th class="hk-iso-head-base">기준가</th>
          <th class="hk-iso-head-base">옵션가</th>
          <th class="hk-iso-head-prev">수정 전 판매가</th>
          <th class="hk-iso-head-diff">차액</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>`;
}

/* ESM 채널 표 — 한국단열 표와 모양이 다르다. 상품마다 마스터상품번호·상품번호가 따로 있고(옵션 하나가
   상품 하나), 판매가는 한국단열 판매가+배송비에 배율을 곱해 올림한 값(HK_CHANNEL_CONFIG.esm)이다.
   그룹명이 같은 연속 행은 그룹명 칸 하나로 묶는다. */
function _hkEsmCategoryTableHtml(channelId, categoryId, products) {
  const categoryLabel = HK_CATEGORIES.find(c => c.id === categoryId)?.label || categoryId;
  const config = HK_CHANNEL_CONFIG[channelId];
  const rows = [];
  products.forEach(product => product.items.forEach((item, index) => rows.push({ product, item, index })));

  let rowsHtml = '';
  rows.forEach((row, r) => {
    const { product, item, index } = row;
    const parts = _hkEsmPriceParts(categoryId, item.productCode, config, item);
    const finalPrice = parts ? parts.finalPrice : null;
    const inactive = !!item.status;
    const priceDiff = (finalPrice != null && item.prevPrice != null) ? finalPrice - item.prevPrice : null;
    const priceChanged = !inactive && !!priceDiff;
    const startsGroup = r === 0 || rows[r - 1].product.groupName !== product.groupName;
    let groupCell = '';
    if (startsGroup) {
      let span = 1;
      while (rows[r + span] && rows[r + span].product.groupName === product.groupName) span += 1;
      // 그룹 칸 아래 [상품코드 복사] — 그 그룹 상품들의 G마켓 상품번호를 줄바꿈으로 복사한다(ESM+ 상품관리에서 한꺼번에 검색할 때 붙여넣기).
      const copyButton = `<div class="pgl-btns pgl-btns-fit"><button type="button" class="pgl-btn pgl-btn-wide" data-group="${_hkEscapeAttr(product.groupName || '—')}" onclick="hkCopyEsmGroupCodes(this,'${channelId}','${categoryId}')" title="이 그룹 상품들의 G마켓 상품번호를 줄바꿈으로 복사합니다 — ESM+ 상품관리에서 한꺼번에 검색할 때 붙여넣으세요">상품코드 복사</button>${categoryId === 'hk_wallpaper' && window.currentUser?.role === 'admin' && typeof window.hkEsmOptionFileReady === 'function' && window.hkEsmOptionFileReady(product.productId) ? `<button type="button" class="pgl-btn pgl-btn-wide" onclick="hkEsmOptionFileDownload('${product.productId}')" title="단가표 새 가격으로 만든 ESM+ 옵션 일괄 입력 엑셀을 내려받습니다 — ESM+에 그대로 올리세요(올리면 옵션 전체를 덮어씁니다)">ESM 옵션 엑셀</button>` : ''}</div>`;
      groupCell = `<td class="hk-iso-listing-id" rowspan="${span}">${product.groupName || '—'}${copyButton}</td>`;
    }
    const statusOptions = [['', '판매중'], ['soldout', '품절'], ['stopped', '판매중지']]
      .map(([value, label]) => `<option value="${value}"${(item.status || '') === value ? ' selected' : ''}>${label}</option>`).join('');
    // 재등록 계획 표시(js/pricing-hankook-bead.js planEsmNear100T) — plan 'stop' = 판매중단 예정(지금도 판매 중이라 상태는 그대로), 'new' = 신규 등록 예정(상품번호 없는 가상 상품).
    const plan = item.plan === 'stop' || item.plan === 'new' ? item.plan : '';
    const planBadge = plan === 'stop' ? '<span class="hk-channel-status-badge is-stopped hk-esm-plan-badge">판매중단 예정</span>'
      : plan === 'new' ? '<span class="pricing-spec-badge hk-esm-plan-badge">신규 등록 예정</span>' : '';
    const rowClass = `${startsGroup && r > 0 ? 'hk-iso-listing-group-start' : ''}${inactive ? ` is-inactive is-${item.status}` : ''}${plan ? ` hk-esm-plan-${plan}` : ''}`.trim();
    rowsHtml += `<tr class="${rowClass}" data-hk-key="${product.productId}|${index}">
      ${groupCell}
      <td>${product.masterId || '—'}</td>
      <td class="hk-esm-product-id">${product.planned === 'new' ? '<small>등록 전</small>' : (_hkChannelProductLink(channelId, product) ? `<a href="${_hkChannelProductLink(channelId, product)}" target="_blank" rel="noopener noreferrer">${product.productId}</a>` : product.productId)}</td>
      <td class="hk-esm-product-id">${_hkEsmAuctionProductLink(product) ? `<a href="${_hkEsmAuctionProductLink(product)}" target="_blank" rel="noopener noreferrer">${product.auctionProductId}</a>` : '—'}</td>
      <td class="hk-iso-draft-name">${_hkChannelItemName(categoryId, product, item)} ${planBadge}</td>
      <td class="hk-iso-draft-code">${item.productCode}</td>
      <td class="hk-iso-listing-status"><select class="hk-channel-status-select${inactive ? ' is-' + item.status : ''}" onchange="hkChannelSetStatus('${channelId}','${product.productId}',${index},this.value)" title="옵션 판매상태">${statusOptions}</select></td>
      <td>${_hkIsoDraftNumber(parts?.hkdPrice)}</td>
      <td>${_hkIsoDraftNumber(parts?.hkdShipping)}</td>
      <td>${_hkIsoDraftNumber(parts?.total)}</td>
      <td>${_hkIsoDraftNumber(parts?.esmPrice)}</td>
      <td class="hk-iso-ship-final-price${priceChanged ? ' is-changed' : ''}">${_hkIsoDraftNumber(finalPrice)}</td>
      <td class="hk-iso-listing-prev-price">${_hkIsoDraftNumber(item.prevPrice)}</td>
      <td class="hk-iso-listing-diff${priceChanged ? ' is-changed' : ''}">${priceDiff == null ? '—' : (priceDiff > 0 ? '+' : '') + _hkIsoDraftNumber(priceDiff)}</td>
    </tr>`;
  });

  const multiplier = (config.markupPercent / 100).toLocaleString();
  const planStop = rows.filter(row => row.item.plan === 'stop').length, planNew = rows.filter(row => row.item.plan === 'new').length;
  const planBadges = `${planStop ? `<span class="hk-channel-status-badge is-stopped">판매중단 예정 ${planStop}</span>` : ''}${planNew ? `<span class="pricing-spec-badge">신규 등록 예정 ${planNew}</span>` : ''}`;
  return `<div class="card pricing-cost-card hk-iso-channel-listing">
    <div class="pricing-result-header">
      <div class="pricing-result-title">${categoryLabel}<span class="pricing-spec-badge">상품 ${products.length} · 옵션 ${rows.length}</span>${planBadges}</div>
      <span class="pricing-result-hint">ESM 최종 판매가 = (한국단열 판매가 + 배송비) × ${multiplier}, ${config.roundUp.toLocaleString()}원 단위 올림</span>
    </div>
    ${_hkChannelNoteHtml(channelId, categoryId)}
    <div class="pricing-table-scroll">
      <table class="pricing-table hk-iso-draft-table hk-iso-listing-table hk-esm-table">
        <colgroup>
          <col style="width:150px"><col style="width:120px"><col style="width:125px"><col style="width:125px"><col style="width:270px"><col style="width:150px">
          <col style="width:100px"><col style="width:110px"><col style="width:90px"><col style="width:110px">
          <col style="width:110px"><col style="width:120px"><col style="width:110px"><col style="width:100px">
        </colgroup>
        <thead><tr>
          <th class="hk-iso-head-base">그룹명</th>
          <th class="hk-iso-head-base">마스터상품번호</th>
          <th class="hk-iso-head-base">G마켓<br>상품번호</th>
          <th class="hk-iso-head-base">옥션<br>상품번호</th>
          <th class="hk-iso-head-base">상품명</th>
          <th class="hk-iso-head-code">상품코드</th>
          <th class="hk-iso-head-base">판매상태</th>
          <th class="hk-iso-head-base">한국단열<br>판매가</th>
          <th class="hk-iso-head-base">한국단열<br>배송비</th>
          <th class="hk-iso-head-base">한국단열<br>총판매가</th>
          <th class="hk-iso-head-base">ESM<br>판매가</th>
          <th class="hk-iso-head-rate">ESM 최종<br>판매가</th>
          <th class="hk-iso-head-prev">수정 전 판매가</th>
          <th class="hk-iso-head-diff">차액</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>`;
}

/* 현재 판매가·배송비가 "수정 전" 값과 달라서 스토어에 반영해야 하는 옵션 목록.
   categoryId를 주면 그 제품 종류만 센다. */
function _hkChannelPendingItems(channelId, categoryId = 'all') {
  const pending = [];
  (HK_CHANNEL_LISTINGS[channelId] || []).forEach(product => {
    if (categoryId !== 'all' && product.categoryId !== categoryId) return;
    product.items.forEach(item => {
      if (item.status) return; // 품절·판매중지 옵션은 스토어 가격을 맞출 필요가 없다
      const target = _hkChannelTrackedPrice(product.categoryId, item.productCode, channelId, product, item);
      const priceChanged = target != null && item.prevPrice != null && target !== item.prevPrice;
      const shippingChanged = item.prevShipping != null && product.baseShipping != null && item.prevShipping !== product.baseShipping;
      if (priceChanged || shippingChanged) pending.push({ product, item, target });
    });
  });
  return pending;
}

function _hkChannelPendingCount(channelId) {
  return _hkChannelPendingItems(channelId).length;
}

function _hkChannelStatusCounts(channelId) {
  const counts = { soldout: 0, stopped: 0 };
  (HK_CHANNEL_LISTINGS[channelId] || []).forEach(product => product.items.forEach(item => {
    if (item.status && counts[item.status] !== undefined) counts[item.status] += 1;
  }));
  return counts;
}

/* 옵션 판매상태 변경(판매중/품절/판매중지). 저장은 "단가표 저장"으로. */
window.hkChannelSetStatus = function(channelId, productId, index, value) {
  const item = _hkChannelFindProduct(channelId, productId)?.items[index];
  if (!item) return;
  if (value && HK_CHANNEL_STATUS[value]) item.status = value;
  else delete item.status;
  window._hkRefreshChannelListing();
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

/* 상품의 기준가 옵션 지정 — 이후 그 옵션이 기준가가 되고 다른 옵션의 옵션추가금이 다시 계산된다. */
window.hkChannelSetBase = function(channelId, productId, index) {
  const product = _hkChannelFindProduct(channelId, productId);
  const item = product?.items[index];
  if (!item) return;
  product.baseCode = item.productCode;
  window._hkRefreshChannelListing();
  if (typeof window.hkDbMarkDirty === 'function') window.hkDbMarkDirty();
};

/* 수정 전 판매가·배송비는 "마지막으로 저장한 값"이다(2026-09-21, 사용자 지시로 "적용 완료" 버튼을
   없애고 자동화). 단가표를 저장할 때 모든 채널의 수정 전 값을 그 시점의 현재 판매가·배송비로
   맞춘다(js/pricing-hankook-db.js의 hkDbSave가 호출). 그래서 차액·반영 대기는 "마지막 저장
   이후에 고친 것"만 보여준다. 저장이 실패하면 돌려놓을 수 있게 되돌리기 함수를 준다. */
window.hkChannelAlignBaselines = function() {
  const backup = [];
  _hkRunLookupPass(() => Object.entries(HK_CHANNEL_LISTINGS).forEach(([channelId, products]) => (products || []).forEach(product => {
    product.items.forEach(item => {
      backup.push([item, item.prevPrice, item.prevShipping]);
      const target = _hkChannelTrackedPrice(product.categoryId, item.productCode, channelId, product, item);
      if (target != null) item.prevPrice = target;
      if (product.baseShipping != null) item.prevShipping = product.baseShipping;
    });
  })));
  return () => backup.forEach(([item, price, shipping]) => { item.prevPrice = price; item.prevShipping = shipping; });
};

function _hkChannelListingHtml(channelId) {
  return _hkRunLookupPass(() => _hkChannelListingHtmlBody(channelId));
}

function _hkChannelListingHtmlBody(channelId) {
  const channelLabel = HK_CHANNELS.find(c => c.id === channelId)?.label || channelId;
  const products = HK_CHANNEL_LISTINGS[channelId] || [];
  if (!products.length) {
    return `<div class="card pricing-cost-card hk-iso-channel-listing">
      <div class="pricing-result-header"><div class="pricing-result-title">${channelLabel} — 몰별 적용·검증</div></div>
      <div class="pricing-coming-soon"><i class="fa-solid fa-store"></i><p>${channelLabel} 채널의 실제 등록 상품 자료는 아직 입력 전입니다.</p></div>
    </div>`;
  }

  const counts = products.reduce((result, product) => {
    result[product.categoryId] = (result[product.categoryId] || 0) + 1;
    return result;
  }, {});
  const filters = [{ id:'all', label:'전체', count:products.length }]
    .concat(HK_CATEGORIES.filter(category => counts[category.id]).map(category => ({ ...category, count:counts[category.id] })));
  const filterButtons = filters.map(filter => `<button type="button" class="hk-channel-category-filter${_activeHkChannelCategory === filter.id ? ' active' : ''}" onclick="setHkChannelCategory('${filter.id}',this)">${filter.label}<span>${filter.count}</span></button>`).join('');
  const visibleCategories = HK_CATEGORIES.filter(category => counts[category.id] && (_activeHkChannelCategory === 'all' || _activeHkChannelCategory === category.id));
  // 상품 탭(HK_CHANNEL_PRODUCT_TABS) — 그 카테고리를 골랐을 때만. '전체'에서는 예전처럼 모든 상품을 한 표로 보여준다.
  const tabCategory = _hkChannelProductTabbed(channelId, _activeHkChannelCategory) && counts[_activeHkChannelCategory] ? _activeHkChannelCategory : '';
  let productTabButtons = '', tabProducts = null;
  if (tabCategory) {
    const tabs = _hkChannelProductTabsOf(products.filter(product => product.categoryId === tabCategory));
    const selected = tabs.find(tab => tab.key === _hkChannelProductTabState.get(`${channelId}|${tabCategory}`)) || tabs[0];
    tabProducts = selected.products;
    productTabButtons = `<div class="hk-channel-category-filters hk-channel-product-tabs">${tabs.map(tab => `<button type="button" class="hk-channel-category-filter${tab.key === selected.key ? ' active' : ''}" onclick="setHkChannelProductTab('${channelId}','${tabCategory}','${tab.key}')">${tab.label}<span>${tab.options}</span></button>`).join('')}</div>`;
  }
  const optionCount = products.reduce((sum, product) => sum + product.items.length, 0);
  const pending = _hkChannelPendingCount(channelId);
  const statusCounts = _hkChannelStatusCounts(channelId);
  const statusBadges = [['soldout', '품절'], ['stopped', '판매중지']]
    .filter(([key]) => statusCounts[key])
    .map(([key, label]) => `<span class="hk-channel-status-badge is-${key}">${label} ${statusCounts[key]}</span>`).join('');
  // 스토어 가격검사: 스마트스토어 2곳·부니몰·ESM(G마켓/옥션)·11번가·쿠팡. 모두 읽기 전용이며 가격은 바꾸지 않는다.
  const storeCheckButton = (channelId === 'hkd' || channelId === 'hkd_life' || channelId === 'homepage' || channelId === 'esm' || channelId === '11st' || channelId === 'coupang' || channelId === 'coupang_sub') && window.currentUser?.role === 'admin'
    ? `<button type="button" class="pricing-margin-edit-btn" onclick="openHkStorePriceCheck('${channelId}')" title="실제 스토어의 옵션별 판매가가 이 표의 현재 판매가와 같은지 확인합니다(가격은 바꾸지 않음)">스토어 가격검사</button>`
    : '';
  // 쿠팡 윙 일괄변경 엑셀(js/pricing-hankook-coupang-excel.js, 2026-10-08) — 짝짓기는 전부 옵션 ID로(Product ID는 쿠팡에서 바뀔 수 있다).
  //  [쿠팡 수정 엑셀] 지금 고른 분류(전체·아이소핑크…)의 옵션 전부를 쿠팡 양식으로 내려받기 — 단가표를 안 고쳤어도 나온다(단가표 값이 쿠팡 목록과 다른 옵션만 변경 칸이 채워짐). 상품 한 개만은 상품 줄의 [쿠팡 양식].
  //  [쿠팡 목록 등록] 쿠팡의 전체 옵션 목록 엑셀을 올려 목록을 갱신(쿠팡에 상품·옵션이 바뀔 때만)
  const coupangExcelButton = (channelId === 'coupang' || channelId === 'coupang_sub') && window.currentUser?.role === 'admin'
    ? `<button type="button" class="pricing-margin-edit-btn" onclick="hkCoupangExcelDownload('${channelId}')" title="지금 고른 분류(전체·아이소핑크·스티로폼…)의 옵션 전부를 쿠팡 일괄변경 양식으로 내려받습니다. 단가표를 안 고쳤어도 나오고, 단가표 값이 쿠팡 목록과 다른 옵션만 판매가격·판매상태 칸이 채워집니다(단가표는 바꾸지 않음)">쿠팡 수정 엑셀</button>`
      + `<button type="button" class="pricing-margin-edit-btn" onclick="hkCoupangCatalogPick()" title="쿠팡 윙에서 내려받은 전체 옵션 목록 엑셀(여러 개 가능)을 옵션 ID별로 저장해 목록을 갱신합니다. 쿠팡에 상품·옵션이 바뀌었을 때만 하면 됩니다.">쿠팡 목록 등록</button>`
    : '';

  return `<div class="hk-channel-catalog-header card pricing-cost-card">
      <div class="pricing-result-header">
        <div class="pricing-result-title">${channelLabel} — 몰별 적용·검증<span class="pricing-spec-badge">전체 상품 ${products.length} · 옵션 ${optionCount}</span><span class="hk-channel-pending-badge${pending ? ' has-pending' : ''}">반영 대기 ${pending}</span>${statusBadges}</div>
        <span class="pricing-result-hint">수정 전 판매가·배송비 = 마지막으로 저장한 값 (단가표를 저장하면 현재 값으로 바뀝니다)</span>
        ${storeCheckButton}${coupangExcelButton}
      </div>
      <div class="hk-channel-category-filters">${filterButtons}</div>
      ${productTabButtons}
    </div>
    ${visibleCategories.map(category => _hkChannelCategoryTableHtml(channelId, category.id, category.id === tabCategory ? tabProducts : products.filter(product => product.categoryId === category.id))).join('')}`;
}

window.setHkChannelCategory = function(categoryId) {
  _activeHkChannelCategory = categoryId;
  window._hkRefreshChannelListing();
};

/* 채널 탭은 특정 품목 화면과 무관한 전사 상품 목록이다. */
/* 표를 옆으로 넘겨 본 위치 — 다시 그리기 직전에 scrollLeft를 읽으면 화면 밖이라 그리기를 미룬 카드까지
   배치가 강제돼서(수백 ms) 스크롤 이벤트로 그때그때 기억해 둔다. 표 순서 번호(data-scroll-index) 기준이고,
   채널을 바꾸면 비운다(예전엔 다른 채널에서 넘겨 둔 위치가 새 채널 표에 그대로 적용되곤 했다). */
let _hkScrollMemory = { channel: null, left: [] };

window._hkRefreshChannelListing = function() {
  const section = document.getElementById('hkChannelListingSection');
  if (!section) return;
  if (!section._hkScrollBound) {
    section._hkScrollBound = true;
    section.addEventListener('scroll', event => {
      const el = event.target;
      if (!el.classList || !el.classList.contains('pricing-table-scroll')) return;
      const index = Number(el.dataset.scrollIndex);
      if (Number.isInteger(index)) _hkScrollMemory.left[index] = el.scrollLeft;
    }, { capture: true, passive: true });
  }
  // 다시 그려도 표를 옆으로 넘겨 보던 위치는 유지한다(상태·기준 옵션을 바꿀 때마다 왼쪽 끝으로 튀지 않게).
  if (_hkScrollMemory.channel !== window._activeHkChannel) _hkScrollMemory = { channel: window._activeHkChannel, left: [] };
  const scrolls = _hkScrollMemory.left.slice();
  section.innerHTML = _hkChannelListingHtml(window._activeHkChannel);
  // 화면 밖 카드는 그려지기 전까지 CSS의 기본 높이(800px)로 잡히는데 실제로는 수천 px이라 스크롤바가 튄다 —
  // 행 수로 대충 높이를 잡아 둔다(한 번 그려지면 실제 높이를 기억한다: contain-intrinsic-size의 auto).
  section.querySelectorAll('.hk-iso-channel-listing').forEach(card => {
    const rows = card.querySelectorAll('tbody tr').length;
    if (rows) card.style.containIntrinsicSize = `auto ${rows * 56 + 140}px`;
  });
  section.querySelectorAll('.pricing-table-scroll').forEach((el, index) => {
    el.dataset.scrollIndex = index;
    if (scrolls[index]) el.scrollLeft = scrolls[index];
  });
  _hkFreezeListingColumns(section);
};

/* 엑셀의 "틀 고정"처럼 몰별 표의 왼쪽 열(상품코드 열까지)을 좌우로 스크롤해도 화면에 남겨 둔다.
   쿠팡 표만 고정한다(열이 21개로 길어서 — 다른 채널은 짧아서 없는 게 낫다는 사용자 지시 2026-09-21).
   상품ID·Product ID처럼 세로로 병합된(rowspan) 칸이 있는 행은 칸 개수가 달라서, 자식 순서가 아니라
   병합을 반영한 열 번호로 위치(left)를 정한다. 고정한 칸이 투명하면 뒤로 지나가는 내용이 비쳐 보이니
   흰 배경을 깔아준다(이미 색이 있는 칸은 그대로). */
function _hkFreezeListingColumns(root) {
  // 읽기와 쓰기를 섞으면 셀마다 스타일을 다시 계산해서 느리다(쿠팡 표 하나에 셀이 수천 개) — 배치로 나눠서
  // 읽기(열 너비·배경색)를 전부 끝낸 다음 한꺼번에 쓴다(2026-09-29).
  const targets = []; // { cell, left, last }
  let sharedWidths = null; // 카드마다 같은 열 구성이라 첫 표에서 잰 실제 너비를 다른 표에도 쓴다
  let sharedKey = null;
  root.querySelectorAll('table.hk-coupang-table').forEach(table => {
    const headRow = table.tHead && table.tHead.rows[0];
    if (!headRow) return;
    const codeIndex = [...headRow.cells].findIndex(th => th.textContent.trim() === '상품코드');
    if (codeIndex < 0) return;
    const count = codeIndex + 1;
    const declared = [...table.querySelectorAll('colgroup col')].slice(0, count).map(col => parseFloat(col.style.width) || 0);
    const key = declared.join(',');
    // 실제 화면에 그려진 열 너비를 우선 쓰고(표가 넓어서 열이 늘어날 수 있음), 아직 안 그려졌으면(숨김) 선언한 폭으로 대신한다.
    let widths;
    if (sharedWidths && sharedKey === key) {
      widths = sharedWidths;
    } else {
      widths = [...headRow.cells].slice(0, count).map(th => th.getBoundingClientRect().width);
      if (widths.some(width => !width)) widths = declared;
      if (!(widths.length < count || widths.some(width => !width))) { sharedWidths = widths; sharedKey = key; }
    }
    if (widths.length < count || widths.some(width => !width)) return;
    const lefts = [];
    let offset = 0;
    widths.forEach(width => { lefts.push(offset); offset += width; });

    const occupied = []; // 열 번호별로 위 행에서 내려온 rowspan이 남은 행 수
    [...table.rows].forEach(tr => {
      let col = 0;
      const blocked = occupied.slice();
      [...tr.cells].forEach(cell => {
        while (blocked[col] > 0) col += 1;
        const span = cell.colSpan || 1;
        if (span === 1 && col < count) targets.push({ cell, left: lefts[col], last: col === count - 1 });
        for (let k = 0; k < span; k++) occupied[col + k] = cell.rowSpan || 1;
        col += span;
      });
      for (let i = 0; i < occupied.length; i++) occupied[i] = Math.max(0, (occupied[i] || 0) - 1);
    });
  });
  // 읽기: 아직 아무것도 안 바꾼 상태에서 배경이 비어 있는 셀만 골라낸다(고정 열이 비치지 않게 흰색으로 채우려는 것).
  // 이 표들의 배경은 칸·행의 클래스 조합으로만 정해진다(지그재그·호버 규칙이 안 걸림, 2026-09-29 673칸 전수 확인 —
  // 25가지 조합마다 값이 하나) — 그래서 칸마다 읽지 않고 조합마다 한 번만 읽는다. 칸을 읽으면 화면 밖이라
  // 그리기를 미룬 카드까지 스타일 계산이 강제돼서 쿠팡 탭이 60ms 넘게 더 걸렸다.
  const whiteByClass = new Map();
  const needsWhite = targets.map(({ cell }) => {
    if (cell.tagName !== 'TD') return false;
    const key = `${cell.className}|${cell.parentElement.className}`;
    if (!whiteByClass.has(key)) {
      const bg = getComputedStyle(cell).backgroundColor;
      whiteByClass.set(key, bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent');
    }
    return whiteByClass.get(key);
  });
  // 쓰기
  targets.forEach(({ cell, left, last }, index) => {
    cell.classList.add('hk-freeze');
    cell.style.left = `${left}px`;
    if (last) cell.classList.add('hk-freeze-last');
    if (needsWhite[index]) cell.style.backgroundColor = '#fff';
  });
}

