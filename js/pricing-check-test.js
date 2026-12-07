/* 소수 상품 읽기 전용 검사. 가격 변경/외부 결과 저장 없이 테스트 확장과 통신한다. */
(() => {
  // 카테고리별 상품목록 URL — 전체상품(/category/ALL)에서 찾는 대신 이 URL부터 훑는다
  // (상품 수가 적어 더 빠르고 확실함). 사장님이 카테고리별로 직접 주는 값을 채워넣음.
  const CATEGORY_LIST_URL = {
    iso: 'https://smartstore.naver.com/energuardcompany/category/3e62f78f221c422c98cc2d7ac478f93f?st=POPULAR&dt=IMAGE&page=1&size=80',
    bead: 'https://smartstore.naver.com/energuardcompany/category/38f210d3ece044c7a24c0bb59888f4cf?st=POPULAR&dt=IMAGE&page=1&size=80',
    pu: 'https://smartstore.naver.com/energuardcompany/category/27e0203b3cc04dae977af6bc68cd236b?st=POPULAR&dt=IMAGE&page=1&size=80',
    pf: 'https://smartstore.naver.com/energuardcompany/category/7aec947b2ffc4fdbb4d9259f9fd452dd?st=POPULAR&dt=IMAGE&page=1&size=80',
    fr_jun: 'https://smartstore.naver.com/energuardcompany/category/aae6c720b4294fd4b970cd1d4c1fcfe0?st=POPULAR&dt=IMAGE&page=1&size=80',
    fr_bul: 'https://smartstore.naver.com/energuardcompany/category/0b7747111429487e8d7fe05fefe1853b?st=POPULAR&dt=IMAGE&page=1&size=80',
  };
  function mappingMatchesCategory(mapping, category){
    if(category==='all')return true;
    if(category==='fr_jun'||category==='fr_bul')return mapping.product_type==='fr'&&mapping.grade_id===category;
    return mapping.product_type===category;
  }
  function compareExtensionVersions(a,b){
    const left=String(a).split('.').map(Number),right=String(b).split('.').map(Number);
    for(let i=0;i<Math.max(left.length,right.length);i++){const diff=(left[i]||0)-(right[i]||0);if(diff)return diff;}
    return 0;
  }
  let busy=false;
  function request(action,payload) {
    return new Promise((resolve,reject)=>{
      const requestId=crypto.randomUUID();
      const timer=setTimeout(()=>{window.removeEventListener('message',listener);reject(Error('확장 연결이 없습니다. 통합 확장을 업데이트·리로드한 뒤 이 관리자 페이지도 새로고침해주세요.'));},8000);
      function listener(event) {
        if(event.source!==window || event.origin!==location.origin || event.data?.type!=='EG_PRICE_TEST_RESPONSE' || event.data.requestId!==requestId)return;
        clearTimeout(timer);window.removeEventListener('message',listener);
        event.data.result?.ok ? resolve(event.data.result) : reject(Error(event.data.result?.error || '검사 요청 실패'));
      }
      window.addEventListener('message',listener);
      window.postMessage({type:'EG_PRICE_TEST_REQUEST',requestId,action,payload},location.origin);
    });
  }
  function statusBadgeClass(status){
    if(status==='일치'||status==='대표가 일치')return 'good';
    if(status==='품절')return 'neutral';
    if(status==='불일치'||status==='할인가 불일치'||status==='대표가 불일치'||status==='수집 실패')return 'low';
    return 'mid'; // 매핑 필요 / 단가 확인 불가 / 목록 수집 누락 등
  }
  // 탭에서 누른 버튼의 tabId → 검사 카테고리. 불연은 탭 안에 준불연/불연 서브탭이
  // 있어서 고정 매핑이 안 되고, 지금 선택된 서브탭(window._subtabState.fr)을 클릭
  // 시점에 읽어야 한다(2026-09-15, 카테고리별 버튼 배치로 변경하며 추가).
  function tabIdToCategory(tabId){
    if(tabId==='isopink')return 'iso';
    if(tabId==='fr')return window._subtabState?.fr || 'fr_bul';
    if(tabId==='bead'||tabId==='pu'||tabId==='pf')return tabId;
    if(tabId==='drainboard')return 'drain';
    return null;
  }
  window.openPriceCheckTest=function(tabId) {
    if(window.currentUser?.role!=='admin')return;
    const category=tabIdToCategory(tabId);
    const existing=document.getElementById('priceCheckTestDialog');
    if(existing){if(category)existing.querySelector('[data-category]').value=category;existing.showModal();return;}
    const dialog=document.createElement('dialog');dialog.id='priceCheckTestDialog';dialog.className='pv-dialog';
    dialog.innerHTML=`<div class="pricing-input-modal-header">
        <div class="pim-header-left">
          <span class="pim-title"><i class="fa-solid fa-magnifying-glass-dollar"></i> 스토어 가격검사</span>
          <span class="pim-sub">읽기 전용 · 가격 변경 없음</span>
        </div>
        <button type="button" class="pim-close-btn" data-close><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="pv-body">
        <div class="pv-hint"><i class="fa-solid fa-circle-info"></i>
          <span>선택한 카테고리의 등록 상품을 실제 적용 단가 기준으로 비교합니다. 상품 탭에서 수집한 할인·옵션 가격을 쓰며, 직접 API 조회는 사용하지 않습니다.<br>통합 확장 0.29.13 이상을 설치한 Chrome에서 실행하세요.</span>
        </div>
        <div class="pctd-controls">
          <label class="pctd-field">
            <span class="pctd-field-label">카테고리</span>
            <select class="pim-input" data-category>
              <option value="all">전체</option>
              <option value="iso">아이소핑크</option>
              <option value="bead">비드법단열재</option>
              <option value="pu">경질우레탄보드</option>
              <option value="pf">PF보드</option>
              <option value="fr_jun">준불연열반사</option>
              <option value="fr_bul">불연열반사</option>
              <option value="drain">경질배수판</option>
            </select>
          </label>
        </div>
        <div class="pctd-actions">
          <button type="button" class="pim-btn-confirm" data-run><i class="fa-solid fa-play"></i> 검사 시작</button>
          <button type="button" class="pim-btn-cancel" data-pause><i class="fa-solid fa-pause"></i> 일시정지</button>
          <button type="button" class="pim-btn-cancel" data-resume><i class="fa-solid fa-forward"></i> 이어서 검사</button>
          <label class="pctd-checkbox"><input type="checkbox" data-only checked> 확인 필요한 항목만</label>
          <button type="button" class="pim-expand-btn" data-export><i class="fa-solid fa-file-csv"></i> CSV 저장</button>
        </div>
        <div class="pctd-status-bar" data-statusbar><span data-status role="status">검사 전</span></div>
        <div class="pv-summary" data-summary></div>
        <div class="pctd-table-wrap" data-result></div>
      </div>`;
    document.body.appendChild(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    if(category)dialog.querySelector('[data-category]').value=category;
    dialog.showModal();
    let snapshot=null,polling=false;
    const status=dialog.querySelector('[data-status]'),result=dialog.querySelector('[data-result]');
    const statusBar=dialog.querySelector('[data-statusbar]'),summary=dialog.querySelector('[data-summary]');
    function render(){
      const state=snapshot;
      // kind==='competitor'면 경쟁사 가격 확인 창이 돌려놓은 상태다 — 워커 큐(chrome.storage)가
      // 공유라 두 도구를 동시에 못 돌리므로, 이 창엔 "이력 없음"으로 보여준다(2026-09-15).
      if(!state || state.kind==='competitor' || state.kind==='compscan' || state.kind==='hkd'){status.textContent='검사 이력이 없습니다.';statusBar.classList.remove('running','error');summary.replaceChildren();return;}
      const counts={};for(const row of state.rows)counts[row.status]=(counts[row.status]||0)+1;
      // 목록 단계가 몇 페이지까지 갔는지 · 연속으로 몇 페이지 못 맞혔는지 보여준다 —
      // 특정 상품군이 목록에서 안 잡히고 계속 상세로 새는 게 페이지네이션이 안 가서인지
      // (페이지 수가 안 늘어남), 3연속 무매칭으로 목록을 포기해서인지 바로 구분하려는
      // 용도(2026-09-11, 심재준불연 상세 스캔 문제 진단 중 추가).
      const listInfo=state.listVisited?.length ? ` · 목록 ${state.listVisited.length}페이지 확인(연속무매칭 ${state.listNoHitStreak||0})` : '';
      status.textContent=`적용 단가 ${state.liveId} · ${state.done}/${state.total}개 상품 · ${state.running?'진행 중':state.reason||'완료'}${listInfo}`;
      statusBar.classList.toggle('running',!!state.running);
      statusBar.classList.toggle('error',!state.running && /실패|오류/.test(state.reason||''));
      summary.replaceChildren(...Object.entries(counts).map(([k,v])=>{
        const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(k);badge.textContent=k+' '+v+'건';return badge;
      }));
      dialog.querySelector('[data-run]').disabled=busy||state.running;
      dialog.querySelector('[data-resume]').disabled=state.running||state.done>=state.total;
      dialog.querySelector('[data-pause]').disabled=!state.running;
      const rows=state.rows.filter(row=>!dialog.querySelector('[data-only]').checked||!['일치','대표가 일치','품절'].includes(row.status));
      if(!rows.length){result.innerHTML='<p class="pricing-empty-msg"><i class="fa-solid fa-circle-check"></i> 표시할 항목이 없습니다.</p>';return;}
      const table=document.createElement('table');
      const header=table.insertRow();for(const text of ['상품번호','옵션 / 사유','스토어','단가표','차액','판정','수집 방식']){const th=document.createElement('th');th.textContent=text;header.appendChild(th);}
      for(const row of rows.slice(-500)){
        const tr=table.insertRow();
        for(const key of ['productId','label','actual','expected','diff','status','source']){
          const td=tr.insertCell();const value=row[key];
          if(key==='status'){const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(value);badge.textContent=value;td.appendChild(badge);}
          else{td.textContent=value==null?'—':typeof value==='number'?value.toLocaleString('ko-KR'):String(value);if(typeof value==='number')td.classList.add('pctd-num');}
        }
      }
      result.replaceChildren(table);
      if(rows.length>500){const note=document.createElement('p');note.className='pv-note';note.textContent='화면은 최근 500행만 표시합니다. 전체 결과는 CSV로 저장하세요.';result.appendChild(note);}
    }
    async function refresh(){if(polling)return;polling=true;try{const r=await request('status');snapshot=r.state;render();}catch(e){status.textContent=e.message;}finally{polling=false;}}
    dialog.querySelector('[data-only]').onchange=render;
    for(const action of ['pause','resume'])dialog.querySelector('[data-'+action+']').onclick=async()=>{try{await request(action);await refresh();}catch(e){status.textContent=e.message;}};
    dialog.querySelector('[data-export]').onclick=()=>{
      if(!snapshot)return;
      const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
      const lines=[['상품번호','옵션/사유','스토어','단가표','차액','판정','수집 방식','적용단가ID'],...snapshot.rows.map(r=>[r.productId,r.label,r.actual,r.expected,r.diff,r.status,r.source,snapshot.liveId])];
      const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='가격검사-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    setInterval(()=>{if(dialog.open)refresh();},3000);refresh();
    dialog.querySelector('[data-run]').onclick=async()=>{
      if(busy)return;busy=true;const button=dialog.querySelector('[data-run]'),status=dialog.querySelector('[data-status]'),result=dialog.querySelector('[data-result]');button.disabled=true;result.replaceChildren();
      try {
        status.textContent='확장 연결 확인 중…';const extension=await request('ping');if(!extension.version || compareExtensionVersions(extension.version,'0.29.13')<0)throw Error('통합 확장을 0.29.13 이상으로 업데이트·리로드해주세요.');
        const live=await supabaseClient.from('pricing_costs_history').select('*').eq('product_type','all').eq('is_live',true).limit(2);
        if(live.error)throw live.error;if(live.data?.length!==1)throw Error('실제 적용 단가가 정확히 1개 있어야 합니다.');
        const mappingRows=[];
        for(let offset=0;;offset+=500){const r=await supabaseClient.from('product_mapping').select('*').order('product_id').range(offset,offset+499);if(r.error)throw r.error;mappingRows.push(...r.data);if(r.data.length<500)break;}
        if(!mappingRows.length)throw Error('등록된 상품 매핑이 없습니다.');
        const byId=new Map(mappingRows.map(m=>[String(m.product_id),m]));
        const category=dialog.querySelector('[data-category]').value;
        const selected=[...byId.keys()].filter(id=>mappingMatchesCategory(byId.get(id),category));
        if(!selected.length)throw Error('해당 카테고리에 등록된 상품 매핑이 없습니다.');
        // 경질배수판은 판매가가 단가표 코드에 고정이라 이 화면의 두께별 가격을 함께 넘긴다(확장 0.32.8부터 읽는다).
        const pricing={...live.data[0]};
        if(selected.some(id=>byId.get(id).product_type==='drain')){
          if(compareExtensionVersions(extension.version,'0.32.8')<0)throw Error('경질배수판 검사는 통합 확장 0.32.8 이상이 필요합니다. 확장을 리로드한 뒤 이 페이지도 새로고침해주세요.');
          if(!window.DRAINBOARD_PRICES?.length)throw Error('경질배수판 단가를 읽지 못했습니다.');
          pricing.drain=window.DRAINBOARD_PRICES.map(p=>({thickness:p.thickness,price:p.price}));
        }
        const listUrl=CATEGORY_LIST_URL[category]||null;
        await request('start',{pricing,listUrl,items:selected.map(productId=>({productId,productUrl:byId.get(productId).product_url||`https://smartstore.naver.com/energuardcompany/products/${productId}`,mapping:byId.get(productId)}))});
        await refresh();
      } catch(error){status.textContent=error.message || '검사 실패';}
      finally{busy=false;button.disabled=!!snapshot?.running;}
    };
  };

  // ── 경쟁사 가격 확인(2026-09-15) ──────────────────────────────────────────
  // competitor_prices에 등급·두께별로 기록해둔 comp1~3 가격/링크가 실제 경쟁사
  // 페이지 가격과 여전히 맞는지 확인한다. 같은 워커 큐를 그대로 쓰되(kind:'competitor'),
  // 대상이 우리 상품이 아니라 남의 스토어 링크라 카테고리 select 없이 버튼을 누른 탭
  // 범위로 바로 돈다. 스마트스토어 링크만 지원 — 그 외(쿠팡 등)는 건너뛰고 안내만 한다.
  async function gatherCompetitorEntries(tabId){
    const frGrade = tabId==='fr' ? (window._subtabState?.fr || 'fr_bul') : null;
    let q = supabaseClient.from('competitor_prices').select('*').eq('tab_id', tabId);
    if (frGrade) q = q.eq('grade_id', frGrade);
    const { data, error } = await q;
    if (error) throw error;
    const rows = data || [];
    const gradeIds = [...new Set(rows.map(r => r.grade_id))];
    const namesByGrade = new Map(await Promise.all(gradeIds.map(async g => [g, await _compNames(tabId, g)])));
    const linkGroups = new Map();
    let skipped = 0;
    for (const row of rows) {
      const names = namesByGrade.get(row.grade_id) || [];
      for (let i = 0; i < 3; i++) {
        const link = row['comp'+(i+1)+'_link'], price = row['comp'+(i+1)+'_price'];
        if (!link || !Number.isFinite(price) || price <= 0) continue;
        let parsed;
        try { parsed = new URL(link); } catch { skipped++; continue; }
        if (parsed.origin !== 'https://smartstore.naver.com' || !/^\/[^/]+\/products\/\d+\/?$/.test(parsed.pathname)) { skipped++; continue; }
        const entry = { gradeId: row.grade_id, thickness: row.thickness, compIdx: i, compName: names[i] || `경쟁사${i+1}`, recordedPrice: price, link: parsed.href };
        if (!linkGroups.has(parsed.href)) linkGroups.set(parsed.href, []);
        linkGroups.get(parsed.href).push(entry);
      }
    }
    return { items: [...linkGroups.entries()].map(([link, entries]) => ({ link, entries })), skipped };
  }
  window.openCompetitorPriceCheck=function(tabId) {
    if(window.currentUser?.role!=='admin')return;
    const existing=document.getElementById('competitorPriceCheckDialog');
    if(existing){existing.dataset.tabId=tabId||'';existing.showModal();return;}
    const dialog=document.createElement('dialog');dialog.id='competitorPriceCheckDialog';dialog.className='pv-dialog';
    dialog.dataset.tabId=tabId||'';
    dialog.innerHTML=`<div class="pricing-input-modal-header">
        <div class="pim-header-left">
          <span class="pim-title"><i class="fa-solid fa-people-arrows"></i> 경쟁사 가격 확인</span>
          <span class="pim-sub">읽기 전용 · 가격 변경 없음</span>
        </div>
        <button type="button" class="pim-close-btn" data-close><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="pv-body">
        <div class="pv-hint"><i class="fa-solid fa-circle-info"></i>
          <span>등록해둔 경쟁사 링크를 열어 실제 판매가가 기록해둔 값과 같은지 확인합니다. 스마트스토어 링크만 지원합니다(그 외 링크는 건너뜁니다). 옵션이 여러 개인 페이지는 두께로 유일하게 매칭될 때만 비교하고, 애매하면 "옵션 자동 매칭 불가"로 표시합니다.</span>
        </div>
        <div class="pctd-actions">
          <button type="button" class="pim-btn-confirm" data-run><i class="fa-solid fa-play"></i> 검사 시작</button>
          <button type="button" class="pim-btn-cancel" data-pause><i class="fa-solid fa-pause"></i> 일시정지</button>
          <button type="button" class="pim-btn-cancel" data-resume><i class="fa-solid fa-forward"></i> 이어서 검사</button>
          <label class="pctd-checkbox"><input type="checkbox" data-only checked> 확인 필요한 항목만</label>
          <button type="button" class="pim-expand-btn" data-export><i class="fa-solid fa-file-csv"></i> CSV 저장</button>
        </div>
        <div class="pctd-status-bar" data-statusbar><span data-status role="status">검사 전</span></div>
        <div class="pv-summary" data-summary></div>
        <div class="pv-table" data-result></div>
      </div>`;
    document.body.appendChild(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    let snapshot=null,polling=false;
    // "적용" 누른 항목의 (등급,두께,경쟁사) 키 — 실제 저장은 competitor_prices로 바로
    // 들어가지만, 이 검사 결과(state.rows)는 워커가 그때 스캔한 스냅샷이라 안 바뀐다.
    // 3초마다 도는 자동 refresh가 그 스냅샷으로 snapshot을 덮어써서 방금 적용한 행이
    // 다시 "불일치"로 되돌아가 보이는 걸 막으려고, 렌더링 시점에 이 키에 해당하는 행만
    // 표시상 "일치"로 보정한다(2026-09-16).
    const appliedKeys=new Set();
    const rowKey=r=>`${r.gradeId}:${r.thickness}:${r.compIdx}`;
    const status=dialog.querySelector('[data-status]'),result=dialog.querySelector('[data-result]');
    const statusBar=dialog.querySelector('[data-statusbar]'),summary=dialog.querySelector('[data-summary]');
    function render(){
      const state=snapshot;
      if(!state || state.kind!=='competitor'){status.textContent='검사 이력이 없습니다.';statusBar.classList.remove('running','error');summary.replaceChildren();result.replaceChildren();return;}
      const displayRows=state.rows.map(r=>appliedKeys.has(rowKey(r))?{...r,recordedPrice:r.actual,diff:0,status:'일치'}:r);
      const counts={};for(const row of displayRows)counts[row.status]=(counts[row.status]||0)+1;
      status.textContent=`${state.done}/${state.total}개 링크 · ${state.running?'진행 중':state.reason||'완료'}`;
      statusBar.classList.toggle('running',!!state.running);
      statusBar.classList.toggle('error',!state.running && /실패|오류/.test(state.reason||''));
      summary.replaceChildren(...Object.entries(counts).map(([k,v])=>{
        const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(k);badge.textContent=k+' '+v+'건';return badge;
      }));
      dialog.querySelector('[data-run]').disabled=busy||state.running;
      dialog.querySelector('[data-resume]').disabled=state.running||state.done>=state.total;
      dialog.querySelector('[data-pause]').disabled=!state.running;
      const rows=displayRows.filter(row=>!dialog.querySelector('[data-only]').checked||!['일치','품절'].includes(row.status));
      if(!rows.length){result.innerHTML='<p class="pricing-empty-msg"><i class="fa-solid fa-circle-check"></i> 표시할 항목이 없습니다.</p>';return;}
      const table=document.createElement('table');
      const header=table.insertRow();for(const {text,left} of [{text:'경쟁사',left:true},{text:'등급·두께',left:true},{text:'기록된 가격'},{text:'실제 가격'},{text:'차액'},{text:'판정',left:true},{text:''}]){const th=document.createElement('th');th.textContent=text;if(left)th.className='pv-td-left';header.appendChild(th);}
      for(const row of rows.slice(-500)){
        const tr=table.insertRow();
        for(const {value,left} of [{value:row.compName,left:true},{value:`${row.gradeId} ${row.thickness}T`,left:true},{value:row.recordedPrice},{value:row.actual},{value:row.diff}]){
          const td=tr.insertCell();td.textContent=value==null?'—':typeof value==='number'?value.toLocaleString('ko-KR'):String(value);if(left)td.className='pv-td-left';
        }
        const statusTd=tr.insertCell();statusTd.className='pv-td-left';
        const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(row.status);badge.textContent=row.status+(row.errorMsg?` (${row.errorMsg})`:'');statusTd.appendChild(badge);
        // 판정만 보고는 단가표 어느 칸인지 안 보인다는 피드백 — 행을 클릭하면 그 등급·두께·
        // 경쟁사 칸으로 이동해서 잠깐 강조해준다(2026-09-16).
        const actionTd=tr.insertCell();actionTd.className='pv-td-left pctd-action-cell';
        const jumpBtn=document.createElement('button');jumpBtn.type='button';jumpBtn.className='pctd-jump-btn';jumpBtn.title='단가표의 이 칸으로 이동';jumpBtn.innerHTML='<i class="fa-solid fa-arrow-up-right-from-square"></i>';
        jumpBtn.onclick=(e)=>{e.stopPropagation();window.jumpToCompetitorCell?.({tabId:dialog.dataset.tabId,gradeId:row.gradeId,thickness:row.thickness,compIdx:row.compIdx});};
        actionTd.appendChild(jumpBtn);
        // 링크 확인 후 "지금 스캔한 실제 가격이 맞다"고 판단되면 기록값을 바로 그걸로
        // 갱신할 수 있게 — 불일치·실제가가 유효한 행에만 노출(2026-09-16).
        if(row.status==='불일치' && Number.isFinite(row.actual)){
          const applyBtn=document.createElement('button');applyBtn.type='button';applyBtn.className='pctd-apply-btn';
          applyBtn.title=`기록된 가격을 실제 가격(${row.actual.toLocaleString('ko-KR')}원)으로 바로 적용`;
          applyBtn.innerHTML='<i class="fa-solid fa-check"></i>';
          applyBtn.onclick=async(e)=>{
            e.stopPropagation();
            if(applyBtn.disabled)return;
            applyBtn.disabled=true;applyBtn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>';
            const ok=await window.saveCompPrice?.(dialog.dataset.tabId,row.gradeId,row.thickness,row.compIdx,row.actual,row.link||'');
            if(ok){appliedKeys.add(rowKey(row));render();}
            else{applyBtn.disabled=false;applyBtn.innerHTML='<i class="fa-solid fa-check"></i>';}
          };
          actionTd.appendChild(applyBtn);
        }
        tr.style.cursor='pointer';tr.title='클릭하면 단가표의 이 칸으로 이동합니다';
        tr.onclick=(e)=>{if(e.target.closest('.pctd-action-cell'))return;jumpBtn.click();};
      }
      result.replaceChildren(table);
      if(rows.length>500){const note=document.createElement('p');note.className='pv-note';note.textContent='화면은 최근 500행만 표시합니다. 전체 결과는 CSV로 저장하세요.';result.appendChild(note);}
    }
    async function refresh(){if(polling)return;polling=true;try{const r=await request('status');snapshot=r.state;render();}catch(e){status.textContent=e.message;}finally{polling=false;}}
    dialog.querySelector('[data-only]').onchange=render;
    for(const action of ['pause','resume'])dialog.querySelector('[data-'+action+']').onclick=async()=>{try{await request(action);await refresh();}catch(e){status.textContent=e.message;}};
    dialog.querySelector('[data-export]').onclick=()=>{
      if(!snapshot)return;
      const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
      const lines=[['경쟁사','등급','두께','기록된 가격','실제 가격','차액','판정','링크'],...snapshot.rows.map(r=>appliedKeys.has(rowKey(r))?{...r,recordedPrice:r.actual,diff:0,status:'일치'}:r).map(r=>[r.compName,r.gradeId,r.thickness,r.recordedPrice,r.actual,r.diff,r.status,r.link])];
      const url=URL.createObjectURL(new Blob(['﻿'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='경쟁사가격검사-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    setInterval(()=>{if(dialog.open)refresh();},3000);refresh();
    dialog.querySelector('[data-run]').onclick=async()=>{
      if(busy)return;busy=true;const button=dialog.querySelector('[data-run]');button.disabled=true;result.replaceChildren();
      try {
        status.textContent='확장 연결 확인 중…';const extension=await request('ping');if(!extension.version || compareExtensionVersions(extension.version,'0.29.13')<0)throw Error('통합 확장을 0.29.13 이상으로 업데이트·리로드해주세요.');
        status.textContent='경쟁사 링크 불러오는 중…';
        const { items, skipped } = await gatherCompetitorEntries(dialog.dataset.tabId);
        if(!items.length)throw Error(skipped ? `검사할 스마트스토어 경쟁사 링크가 없습니다(다른 사이트 링크 ${skipped}개는 건너뜀).` : '등록된 경쟁사 가격/링크가 없습니다.');
        await request('start',{kind:'competitor',items});
        await refresh();
        if(skipped)status.textContent+=` · 스마트스토어가 아닌 링크 ${skipped}개는 건너뛰었습니다.`;
      } catch(error){status.textContent=error.message || '검사 실패';}
      finally{busy=false;button.disabled=!!snapshot?.running;}
    };
  };

  // ── 한국단열 몰별 적용 검사 ─────────────────────────────────────────────
  // 한국단열 네이버스토어(hkdy)의 옵션별 판매가가 몰별 적용 표의 "현재 판매가"와 같은지 본다.
  // 기대가격은 표와 똑같이 _hkChannelTargetPrice로 여기서 계산해 확장에 넘긴다 — 확장에 공식을
  // 따로 두지 않는다(에너가드 검사는 price-core.js에 공식을 이중으로 둬서 어긋난 적이 여러 번 있었다).
  // 스토어 쪽은 즉시할인만 적용된 "상품 가격"으로 비교한다 — 한국단열은 판매가를 높게 적고 즉시할인을 거는
  // 상품이 많아서 할인 전 판매가로 비교하면 할인액만큼 전부 틀어지고, 알림쿠폰까지 뺀 최대할인가로 비교하면
  // 쿠폰이 걸린 상품(5697937041)이 전부 -2,000으로 틀어진다.
  const HKD_MIN_EXTENSION='0.32.7'; // 0.32.7: 한국단열 몰별 검사가 에너가드컴퍼니 스토어(smartstore.naver.com/energuardcompany) 상품 주소도 허용 — 에너가드론 검사용 / 0.32.2: 모음전 엑셀 — 옵션 항목 제목을 페이지 inline 데이터에서도 찾고, 못 찾으면 단서(optionHints)를 돌려줌 / 0.32.0: 한국단열 모음전 옵션 엑셀 — 확장이 스마트스토어 상품 페이지에서 옵션명·옵션 항목 제목·관리코드를 읽어 줌(moeum 요청) / 0.31.20: ESM 봇 확인 화면은 바로 실패하지 않고 약 20초까지 기다려 다시 읽고, 상품 사이 대기를 3~5.5초(무작위)로 늘림 / 0.31.19: 11번가 성인 인증 상품이 login.11st.co.kr 외 인증·member 주소로 넘어가도 '성인인증 필요'로 표시(이동한 주소 포함), 그 밖의 주소 이동은 멈추지 않는 일반 실패 / 0.31.18: 쿠팡 성인 인증은 login.coupang.com/login/adult.pang 주소로 구분(그냥 로그인 주소면 로그인 풀림으로 즉시 중지) / 0.31.16: 쿠팡 성인 인증 상품은 실패가 아니라 '성인인증 필요'로 표시 / 0.31.15: 쿠팡 접근 차단 메시지에 차단으로 본 문구와 페이지 첫 글을 함께 표시 / 0.31.14: 쿠팡 단열벽지 일반 3상품은 이름 탐색을 없애고 유형별 대표 옵션 ID(고급형1·2·이중화이트·실크)로 검사 + 접근 제한 화면 감지 / 0.31.12: 단열벽지 일반 3상품은 판매 중인 대표 유형 4개를 자동 확인
  // 그룹상품(groupProduct)도 구성 상품마다 스토어 페이지를 하나씩 전부 검사한다(사용자 결정 2026-09-29 — 느려도 전체 검증).
  // 한때 같은 관리코드는 대표 1개만 보는 샘플링을 뒀다가 뺐다.
  function gatherHkdItems(channelId,categoryId){
    // 에너가드론('egc', 에너가드컴퍼니 스토어) — 몰별 적용 표(HK_CHANNEL_LISTINGS)에 없는 별도 목록이라 js/pricing-eguardron.js가 검사 대상을 만들어 준다.
    if(channelId==='egc'){gatherHkdItems.skipped=0;return typeof window.hkEguardronCheckItems==='function'?window.hkEguardronCheckItems():[];}
    const byId=new Map();
    for(const product of HK_CHANNEL_LISTINGS[channelId]||[]){
      if(categoryId!=='all' && product.categoryId!==categoryId)continue;
      const id=String(product.productId);
      if(!/^\d+$/.test(id))continue;
      const entry=byId.get(id)||{
        productId:id,
        productUrl:_hkChannelProductLink(channelId,product),
        options:[],
        // 부니몰 단열벽지는 색상 옵션이 수십 개지만 상품번호별 가격은 하나다.
        // 단가표에도 대표 코드 하나만 두었으므로 색상별 옵션 검사가 아니라 대표가만 비교한다.
        representativeOnly:channelId==='homepage'&&product.categoryId==='hk_wallpaper'
      };
      // 색상 옵션이 같은 상품코드를 공유하는 상품(11번가 단열벽지 — 유형·길이마다 색상 수십 개, item.keyByOption)은 가격이 같으니 검사에는 상품코드마다 대표 하나만 보낸다
      // (판매 중인 첫 색상, 없으면 첫 색상) — 색상별 판매상태는 옵션 엑셀·단가표에서 관리하고, 스토어 검사는 유형별 대표가만 본다.
      const repOfCode=new Map();
      for(const item of product.items){
        if(!item.keyByOption)continue;
        const best=repOfCode.get(item.productCode);
        if(!best||(best.status&&!item.status))repOfCode.set(item.productCode,item);
      }
      for(const item of product.items){
        if(item.keyByOption&&repOfCode.get(item.productCode)!==item)continue;
        entry.options.push({code:item.productCode,name:_hkChannelItemName(product.categoryId,product,item),expected:_hkChannelTargetPrice(product.categoryId,item.productCode,channelId,product,item),status:item.status||null,...(item.storeName?{storeName:item.storeName}:{})});
      }
      byId.set(id,entry);
    }
    // 전 옵션이 품절·판매중지인 상품(상품 자체가 품절)은 스토어에서 상품 정보를 못 읽어 "수집 실패"로 검사가 멈추므로 검사에서 뺀다(사용자 확인 2026-09-30, 방습초배지 598636390).
    const all=[...byId.values()];
    const live=all.filter(entry=>entry.options.some(option=>!option.status));
    gatherHkdItems.skipped=all.length-live.length;
    return live;
  }
  function gatherEsmItems(marketplace,categoryId){
    const items=[];let missingAuction=0;
    for(const product of HK_CHANNEL_LISTINGS.esm||[]){
      if(categoryId!=='all'&&product.categoryId!==categoryId)continue;
      if(product.planned==='new')continue; // 아직 등록 전인 "신규 등록 예정" 가상 상품(상품번호 없음)은 스토어 검사에서 제외
      const active=product.items.filter(item=>!item.status);
      if(!active.length)continue; // 전 옵션 품절·판매중지 상품은 스토어 검사에서 제외(한국단열 검사와 같은 규칙)
      const markets=marketplace==='both'?['gmarket','auction']:[marketplace];
      for(const market of markets){
        const id=String(market==='auction'?product.auctionProductId||'':product.productId||'');
        if(!id){if(market==='auction')missingAuction++;continue;}
        // 단열벽지는 그룹상품이 아니라 옵션 상품(단열벽지→사이즈→디자인 조합) — 옵션(사이즈)별 등록가를 각각 비교한다.
        // 한 상품번호에 옵션이 둘 이상인 옵션 상품(타이거폼 2K·라이트폼 세트 경질/연질 등)도 같은 옵션 검사로 본다.
        if(product.categoryId==='hk_wallpaper'||active.length>1){
          items.push({
            marketplace:market,productId:id,
            productUrl:market==='auction'?`https://itempage3.auction.co.kr/DetailView.aspx?ItemNo=${id}`:`https://item.gmarket.co.kr/Item?goodscode=${id}`,
            name:product.groupName||`마스터 ${product.masterId}`,optionMode:true,
            options:product.items.map(item=>({code:item.productCode,name:_hkChannelItemName(product.categoryId,product,item),expected:_hkChannelTargetPrice(product.categoryId,item.productCode,'esm',product,item),status:item.status||null,...(item.storeName?{storeName:item.storeName}:{})}))
          });
          continue;
        }
        const option=active[0];
        items.push({
          marketplace:market,productId:id,
          productUrl:market==='auction'?`https://itempage3.auction.co.kr/DetailView.aspx?ItemNo=${id}`:`https://item.gmarket.co.kr/Item?goodscode=${id}`,
          code:active.length===1?option.productCode:null,
          name:active.length===1?_hkChannelItemName(product.categoryId,product,option):`${product.groupName||product.masterId} · 상품코드 ${active.length}개`,
          expected:active.length===1?_hkChannelTargetPrice(product.categoryId,option.productCode,'esm',product,option):null,
          unsupported:active.length!==1,
          label:active.length!==1?`마스터 ${product.masterId}에 판매중 상품코드 ${active.length}개가 연결되어 있습니다.`:null
        });
      }
    }
    gatherEsmItems.missingAuction=missingAuction;return items;
  }
  function gatherCoupangItems(channelId,categoryId){
    const config=HK_CHANNEL_CONFIG.coupang;
    const items=[];
    const listings=(HK_CHANNEL_LISTINGS[channelId]||[]).filter(product=>(categoryId==='all'||product.categoryId===categoryId)&&/^\d+$/.test(String(product.productId||'')));
    // 가격이 같은 옵션이 수십~수백 개인 상품은 옵션을 전부 단가표에 두되 검사는 대표 하나만 한다 —
    //  · 쿠팡 단열벽지 일반 3상품(item.keyByOption): 상품·상품코드(유형)마다
    //  · 쿠팡 창문형단열재(item.windowKey): 업체상품(sectionId, 4개) × 재질·두께(예: xps_100)마다 — 색상은 가격과 무관하고,
    //    642옵션·상품 170개를 다 열면 너무 오래 걸린다(32옵션·10페이지). 같은 재질·두께라도 업체상품이 다르면 따로 본다
    //    (일반 창문형·에어컨 창문형이 각각 확인되도록)
    // 대표는 판매 중인 첫 옵션(없으면 첫 옵션). 대표가 판매중지가 되면 같은 그룹의 다른 판매 중 옵션으로 자동으로 바뀐다.
    // (쿠팡이 상품 페이지에 현재 선택 옵션만 내려주는 경우가 있어, 전부 검사하면 옵션 수만큼 페이지를 열어야 한다.)
    const repKey=(product,item)=>item.keyByOption?`code|${product.productId}|${item.productCode}`:item.windowKey?`win|${item.sectionId||''}|${item.windowKey}`:null;
    const repOf=new Map();
    for(const product of listings){
      for(const item of product.items||[]){
        if(!/^\d+$/.test(String(item.optionId||'')))continue;
        const key=repKey(product,item);
        if(!key)continue;
        const best=repOf.get(key);
        if(!best||(best.status&&!item.status))repOf.set(key,item);
      }
    }
    for(const product of listings){
      const productId=String(product.productId||'');
      const options=[];
      for(const item of product.items||[]){
        const optionId=String(item.optionId||'');
        const optionCategory=item.categoryId||product.categoryId;
        if(!/^\d+$/.test(optionId))continue;
        const key=repKey(product,item);
        if(key&&repOf.get(key)!==item)continue;
        const expected=_hkChannelTargetPrice(optionCategory,item.productCode,channelId,product,item);
        const parts=channelId==='coupang'
          ? _hkCoupangPriceParts(optionCategory,item.productCode,config,item,product)
          : null;
        options.push({
          optionId,
          code:item.productCode,name:_hkChannelItemName(optionCategory,product,item),expected,
          winner:product.pricing==='winner',
          expectedFinal:parts?.finalPrice??expected,
          expectedDiscount:parts?.couponOff??(parts?.couponFlat!=null&&parts.registered?Math.round(parts.couponFlat*100/parts.registered):0),
          status:item.status||null,
        });
      }
      if(!options.length)continue;
      // 전 옵션이 품절·판매중지인 상품은 검사에서 제외한다(한국단열·ESM 검사와 같은 규칙) — 쿠팡은 판매 중이 아닌 상품 페이지에 가격을 보여주지 않아
      // 열어 봐야 "옵션 가격 수집 실패"만 나온다(쿠팡_부자재 타이거폼건 레드·블랙, 유니폼건 2026-10-06).
      if(options.every(option=>option.status))continue;
      const firstOptionId=(options.find(option=>!option.status)||options[0]).optionId;
      items.push({productId,productUrl:`https://www.coupang.com/vp/products/${productId}?vendorItemId=${firstOptionId}`,options});
    }
    return items;
  }
  window.openHkStorePriceCheck=function(channelId) {
    if(window.currentUser?.role!=='admin')return;
    // 채널마다 검사창이 따로다(한국단열 hkd · 한국단열라이프 hkd_life — 같은 스마트스토어 구조, 스토어만 다름).
    const existing=document.getElementById('hkStorePriceCheckDialog-'+channelId);
    if(existing){existing.showModal();return;}
    const channelLabel=channelId==='egc'?'에너가드론':(typeof HK_CHANNELS!=='undefined'&&HK_CHANNELS.find(c=>c.id===channelId)?.label)||channelId;
    const isEguardron=channelId==='egc'; // 에너가드컴퍼니 스토어의 에너가드론 — 옵션 검사만(추가상품 목록은 한국단열 것이라 없음)
    const isHomepage=channelId==='homepage';
    const isEsm=channelId==='esm';
    const isSt11=channelId==='11st';
    const isCoupang=channelId==='coupang'||channelId==='coupang_sub';
    const expectedKind=isCoupang?'coupang':isEsm?'esm':isSt11?'11st':'hkd'; // 확장에 남는 마지막 검사의 종류
    const storeSlug=channelId==='hkd_life'?'hkdylife':channelId==='egc'?'energuardcompany':'hkdy';
    const storeDescription=isCoupang?'쿠팡(www.coupang.com) 상품 상세':isEsm?'G마켓·옥션 상품 상세':isSt11?'11번가(www.11st.co.kr) 상품 상세':isHomepage?'부니몰(boonimall.kr)':`${channelLabel} 네이버스토어(smartstore.naver.com/${storeSlug})`;
    const counts={};
    for(const product of HK_CHANNEL_LISTINGS[channelId]||[])counts[product.categoryId]=(counts[product.categoryId]||0)+1;
    const categoryOptions=HK_CATEGORIES.filter(c=>counts[c.id]).map(c=>`<option value="${c.id}">${c.label} (${counts[c.id]})</option>`).join('');
    const dialog=document.createElement('dialog');dialog.id='hkStorePriceCheckDialog-'+channelId;dialog.className='pv-dialog';
    dialog.innerHTML=`<div class="pricing-input-modal-header">
        <div class="pim-header-left">
          <span class="pim-title"><i class="fa-solid fa-magnifying-glass-dollar"></i> ${channelLabel} 스토어 가격검사</span>
          <span class="pim-sub">읽기 전용 · 가격 변경 없음</span>
        </div>
        <button type="button" class="pim-close-btn" data-close><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="pv-body">
        <div class="pv-hint"><i class="fa-solid fa-circle-info"></i>
          <span>${storeDescription} 상품을 하나씩 열어 몰별 적용 표의 현재 판매가와 비교합니다. ${isCoupang?'상품명으로 추측하지 않고 Product ID와 옵션 ID(vendorItemId)로 정확히 매칭합니다. 같은 Product ID의 옵션은 페이지를 한 번만 열어 등록가와 실제 할인 판매가를 함께 검사합니다.':isSt11?'11번가에는 관리코드가 보이지 않아 옵션 이름에서 재질·두께·규격(열반사는 두께·길이·등급, 단열벽지는 타입·두께·길이)을 읽어 단가표 관리코드와 짝짓습니다. 2단 옵션 상품은 옵션을 눌러 가며 읽습니다. 스토어 옵션의 이름과 가격이 서로 어긋나 있으면 "불일치"로 나옵니다. 재고 0인 옵션은 품절로 봅니다. 추가상품은 [추가상품 검사]로 따로 돌립니다(11번가 가격 = 한국단열가 × 1.08, 100원 올림).':isEsm?'그룹에 묶인 단품 상품번호별로 검사하며, 사이트 쿠폰가는 제외하고 판매자가 등록한 할인 전 가격(기존가/원가)을 비교합니다.':isHomepage?'부니몰은 관리코드가 보이지 않아 옵션 이름을 먼저 보고, 이름이 전혀 맞지 않으면서 옵션 수가 같을 때만 등록 순서로 짝짓습니다.':'옵션은 관리코드(=상품코드)로 먼저, 없으면 옵션 이름으로 짝짓습니다. 스토어 화면의 "상품 가격"(즉시할인만 적용, 알림받기·쿠폰은 뺀 값)으로 비교합니다.'}<br>통합 확장 ${HKD_MIN_EXTENSION} 이상을 설치한 Chrome에서 실행하세요.${isCoupang?'<br><strong>⚠ 쿠팡 접근 확인 화면이 뜨면 브라우저에서 확인한 뒤 "이어서 검사"를 누르세요.</strong>':''}${isSt11?'<br><strong>⚠ 유의: 11번가도 한꺼번에 많이 검사하면 봇 차단 화면이 뜰 수 있습니다. 카테고리를 나눠서 조금씩 검사하세요. 차단 화면이 뜨면 브라우저에서 확인한 뒤 "이어서 검사"를 누르세요.</strong>':''}${isEsm?'<br><strong>⚠ 유의: G마켓·옥션은 한꺼번에 많이 검사하면 봇 차단 화면이 뜰 수 있습니다. 카테고리·판매처(G마켓/옥션)를 나눠서 조금씩 검사하세요. 차단 화면이 뜨면 브라우저에서 확인한 뒤 "이어서 검사"를 누르세요.</strong>':''}</span>
        </div>
        <div class="pctd-controls">
          <label class="pctd-field">
            <span class="pctd-field-label">카테고리</span>
            <select class="pim-input" data-category><option value="all">전체</option>${categoryOptions}</select>
          </label>
          ${isEsm?`<label class="pctd-field"><span class="pctd-field-label">판매처</span><select class="pim-input" data-market><option value="both">G마켓 + 옥션</option><option value="gmarket">G마켓</option><option value="auction">옥션</option></select></label>`:''}
          <label class="pctd-field pctd-field-wide">
            <span class="pctd-field-label">상품번호 지정 (선택)</span>
            <input type="text" class="pim-input" data-product-ids placeholder="비우면 카테고리 전체 · 번호·주소를 띄어쓰기/쉼표로 구분" style="text-align:left">
          </label>
        </div>
        <div class="pctd-actions">
          <button type="button" class="pim-btn-confirm" data-run><i class="fa-solid fa-play"></i> 검사 시작</button>
          ${isHomepage||isEsm||isCoupang||isEguardron?'':`<button type="button" class="pim-btn-confirm" data-run-supp title="각 상품 페이지의 추가상품을 '추가상품' 탭의 목록(단가표 판매가 + 추가비용)과 대조합니다. 옵션 검사와 따로 돌립니다."><i class="fa-solid fa-list-check"></i> 추가상품 검사</button>`}
          <button type="button" class="pim-btn-cancel" data-pause><i class="fa-solid fa-pause"></i> 일시정지</button>
          <button type="button" class="pim-btn-cancel" data-resume><i class="fa-solid fa-forward"></i> 이어서 검사</button>
          <label class="pctd-checkbox"><input type="checkbox" data-only checked> 확인 필요한 항목만</label>
          <button type="button" class="pim-expand-btn" data-export><i class="fa-solid fa-file-csv"></i> CSV 저장</button>
        </div>
        <div class="pctd-status-bar" data-statusbar><span data-status role="status">검사 전</span></div>
        <div class="pv-summary" data-summary></div>
        <div class="pctd-table-wrap" data-result></div>
      </div>`;
    document.body.appendChild(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    let snapshot=null,polling=false;
    const status=dialog.querySelector('[data-status]'),result=dialog.querySelector('[data-result]');
    const statusBar=dialog.querySelector('[data-statusbar]'),summary=dialog.querySelector('[data-summary]');
    const okStatuses=['일치','대표가 일치','품절','추가상품 없음'];
    function render(){
      const state=snapshot;
      if(!state || state.kind!==expectedKind){status.textContent='검사 이력이 없습니다.';statusBar.classList.remove('running','error');summary.replaceChildren();result.replaceChildren();return;}
      // 확장에는 마지막 검사 하나만 남는다 — 다른 채널을 검사한 결과면 이 채널 결과로 보여주지 않는다.
      if(state.channelId && state.channelId!==channelId){
        const other=(typeof HK_CHANNELS!=='undefined'&&HK_CHANNELS.find(c=>c.id===state.channelId)?.label)||state.channelId;
        status.textContent=`마지막 검사는 ${other} 채널입니다 — 이 채널 검사 이력이 없습니다.`;statusBar.classList.remove('running','error');statusBar.classList.toggle('running',!!state.running);summary.replaceChildren();result.replaceChildren();
        dialog.querySelector('[data-run]').disabled=busy||state.running;const suppButton=dialog.querySelector('[data-run-supp]');if(suppButton)suppButton.disabled=busy||state.running;dialog.querySelector('[data-pause]').disabled=true;dialog.querySelector('[data-resume]').disabled=true;
        return;
      }
      const counts={};for(const row of state.rows)counts[row.status]=(counts[row.status]||0)+1;
      status.textContent=`${state.mode==='supplement'?'추가상품 검사 · ':''}${state.done}/${state.total}개 상품 · ${state.running?'진행 중':state.reason||'완료'}`;
      statusBar.classList.toggle('running',!!state.running);
      statusBar.classList.toggle('error',!state.running && /실패|오류/.test(state.reason||''));
      summary.replaceChildren(...Object.entries(counts).map(([k,v])=>{
        const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(k);badge.textContent=k+' '+v+'건';return badge;
      }));
      dialog.querySelector('[data-run]').disabled=busy||state.running;
      const suppButton=dialog.querySelector('[data-run-supp]');if(suppButton)suppButton.disabled=busy||state.running;
      dialog.querySelector('[data-resume]').disabled=state.running||state.done>=state.total;
      dialog.querySelector('[data-pause]').disabled=!state.running;
      const rows=state.rows.filter(row=>!dialog.querySelector('[data-only]').checked||!okStatuses.includes(row.status));
      if(!rows.length){result.innerHTML='<p class="pricing-empty-msg"><i class="fa-solid fa-circle-check"></i> 표시할 항목이 없습니다.</p>';return;}
      const table=document.createElement('table');
      const header=table.insertRow();for(const text of (isCoupang?['상품번호','옵션 ID','쿠팡 옵션 / 사유','상품코드','쿠팡 등록가','단가표 등록가','차액','실제 할인가','예상 할인가','판정','매칭']:['상품번호','스토어 옵션 / 사유','상품코드',isEsm?'ESM 등록가':isSt11?'11번가 판매가':isHomepage?'홈페이지 판매가':'스토어 (즉시할인가)','단가표','차액','판정','매칭'])){const th=document.createElement('th');th.textContent=text;header.appendChild(th);}
      for(const row of rows.slice(-500)){
        const tr=table.insertRow();
        const idTd=tr.insertCell();
        if((/^\d+$/.test(String(row.productId||'')))||/^[A-Z]\d+$/.test(String(row.productId||''))){const a=document.createElement('a');a.href=row.store==='coupang'?`https://www.coupang.com/vp/products/${row.productId}${row.optionId?'?vendorItemId='+row.optionId:''}`:row.store==='auction'?`https://itempage3.auction.co.kr/DetailView.aspx?ItemNo=${row.productId}`:row.store==='gmarket'?`https://item.gmarket.co.kr/Item?goodscode=${row.productId}`:row.store==='boonimall'?`https://boonimall.kr/goods/view?no=${row.productId}`:row.store==='11st'?`https://www.11st.co.kr/products/${row.productId}`:`https://smartstore.naver.com/${/^(hkdy|hkdylife)$/.test(row.store||'')?row.store:storeSlug}/products/${row.productId}`;a.target='_blank';a.rel='noopener noreferrer';a.textContent=row.productId;idTd.appendChild(a);}
        else idTd.textContent=row.productId??'—';
        for(const key of (isCoupang?['optionId','label','code','actual','expected','diff','actualFinal','expectedFinal','status','source']:['label','code','actual','expected','diff','status','source'])){
          const td=tr.insertCell();const value=row[key];
          if(key==='status'){const badge=document.createElement('span');badge.className='pricing-rate-badge '+statusBadgeClass(value);badge.textContent=value;td.appendChild(badge);continue;}
          td.textContent=value==null?'—':typeof value==='number'?value.toLocaleString('ko-KR'):String(value);
          if(typeof value==='number')td.classList.add('pctd-num');
          if(key==='actual'&&row.priceKind){
            const won=v=>Number.isFinite(v)?v.toLocaleString('ko-KR')+'원':null;
            td.title=[`비교 기준: ${row.priceKind}`,won(row.listPrice)&&`할인 전 판매가 ${won(row.listPrice)}`,won(row.actual)&&`${row.priceKind} ${won(row.actual)}`,won(row.maxPrice)&&`최대할인가(쿠폰 등 포함) ${won(row.maxPrice)}`].filter(Boolean).join('\n');
          }
        }
      }
      result.replaceChildren(table);
      if(rows.length>500){const note=document.createElement('p');note.className='pv-note';note.textContent='화면은 최근 500행만 표시합니다. 전체 결과는 CSV로 저장하세요.';result.appendChild(note);}
    }
    async function refresh(){if(polling)return;polling=true;try{const r=await request('status');snapshot=r.state;render();}catch(e){status.textContent=e.message;}finally{polling=false;}}
    dialog.querySelector('[data-only]').onchange=render;
    for(const action of ['pause','resume'])dialog.querySelector('[data-'+action+']').onclick=async()=>{try{await request(action);await refresh();}catch(e){status.textContent=e.message;}};
    dialog.querySelector('[data-export]').onclick=()=>{
      if(!snapshot || snapshot.kind!==expectedKind || (snapshot.channelId && snapshot.channelId!==channelId))return;
      const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
      const lines=isCoupang
        ? [['상품번호','옵션 ID','쿠팡 옵션/사유','상품코드','쿠팡 등록가','단가표 등록가','차액','실제 할인가','예상 할인가','실제 할인율','예상 할인율','판정','매칭'],...snapshot.rows.map(r=>[r.productId,r.optionId,r.label,r.code,r.actual,r.expected,r.diff,r.actualFinal,r.expectedFinal,r.actualDiscount,r.expectedDiscount,r.status,r.source])]
        : [['상품번호','스토어 옵션/사유','상품코드','스토어(비교가)','비교 기준','할인 전 판매가','최대할인가','단가표','차액','판정','매칭','가격 후보(상품 첫 행)'],...snapshot.rows.map(r=>[r.productId,r.label,r.code,r.actual,r.priceKind,r.listPrice,r.maxPrice,r.expected,r.diff,r.status,r.source,r.priceInfo?JSON.stringify(r.priceInfo):''])];
      const url=URL.createObjectURL(new Blob(['﻿'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=channelLabel+'가격검사-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    setInterval(()=>{if(dialog.open)refresh();},3000);refresh();
    // 옵션 검사와 추가상품 검사는 따로 돌린다(사용자 요청 2026-09-29 — 한 번에 하면 결과가 많고 오래 걸린다).
    async function startHkdRun(mode){
      if(busy)return;busy=true;const buttons=[...dialog.querySelectorAll('[data-run],[data-run-supp]')];buttons.forEach(b=>{b.disabled=true;});result.replaceChildren();
      try {
        status.textContent='확장 연결 확인 중…';const extension=await request('ping');if(!extension.version || compareExtensionVersions(extension.version,HKD_MIN_EXTENSION)<0)throw Error(`통합 확장을 ${HKD_MIN_EXTENSION} 이상으로 업데이트·리로드해주세요.`);
        // 상품번호를 적으면 카테고리와 상관없이 그 상품만 검사한다(번호나 상품 주소를 여러 개 붙여 넣어도 숫자만 뽑는다).
        const wantedIds=[...new Set((dialog.querySelector('[data-product-ids]').value.match(/\d{5,}/g)||[]))];
        const categoryValue=wantedIds.length?'all':dialog.querySelector('[data-category]').value;
        let missingIds=[];
        let items=isCoupang?gatherCoupangItems(channelId,categoryValue):isEsm?gatherEsmItems(dialog.querySelector('[data-market]').value,categoryValue):gatherHkdItems(channelId,categoryValue);
        if(wantedIds.length){
          const found=new Set(items.map(item=>String(item.productId)));
          const missing=wantedIds.filter(id=>!found.has(id));
          items=items.filter(item=>wantedIds.includes(String(item.productId)));
          missingIds=missing;
          if(missing.length&&!items.length)throw Error(`이 채널 표에서 찾지 못한 상품번호: ${missing.join(', ')}`+(gatherHkdItems.skipped?` (전 옵션 품절·판매중지 상품은 검사에서 제외)`:''));
        }
        if(!items.length)throw Error('검사할 상품이 없습니다.'+(gatherHkdItems.skipped?` (전 옵션 품절·판매중지 상품 ${gatherHkdItems.skipped}개는 검사에서 제외)`:''));
        if(isCoupang){
          await request('start',{kind:'coupang',channelId,items});
        } else if(isEsm){
          await request('start',{kind:'esm',channelId:'esm',items});
        } else if(isSt11){
          // 11번가 추가상품 가격은 한국단열가가 아니라 지마켓/11번가가(한국단열가 × 1.08, 100원 올림)다.
          if(mode==='supplement'&&typeof window.hkSupplementCatalog!=='function')throw Error('추가상품 목록을 불러오지 못했습니다.');
          await request('start',{kind:'11st',channelId:'11st',mode,items,...(mode==='supplement'?{supplements:window.hkSupplementCatalog('market')}:{})});
        } else if(mode==='supplement'){
          if(typeof window.hkSupplementCatalog!=='function')throw Error('추가상품 목록을 불러오지 못했습니다.');
          await request('start',{kind:'hkd',channelId,mode:'supplement',items,supplements:window.hkSupplementCatalog()});
        } else await request('start',{kind:'hkd',channelId,items});
        await refresh();
        if(isEsm&&gatherEsmItems.missingAuction)status.textContent+=` · 옥션 번호 미등록 ${gatherEsmItems.missingAuction}개 제외`;
        else if(gatherHkdItems.skipped)status.textContent+=` · 전 옵션 품절·판매중지 상품 ${gatherHkdItems.skipped}개는 제외`;
        if(missingIds.length)status.textContent+=` · 이 채널 표에 없어 제외: ${missingIds.join(', ')}`;
      } catch(error){status.textContent=error.message || '검사 실패';}
      finally{busy=false;buttons.forEach(b=>{b.disabled=!!snapshot?.running;});}
    }
    dialog.querySelector('[data-run]').onclick=()=>startHkdRun('options');
    const supplementRunButton=dialog.querySelector('[data-run-supp]');if(supplementRunButton)supplementRunButton.onclick=()=>startHkdRun('supplement');
  };
})();
