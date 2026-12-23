/* js/worklog-superpoint.js — 월간 업무일지의 네이버 슈퍼적립 신청 알림 (2026-12-23)
   - 슈퍼적립은 M월에 M+1월분을 신청한다. 신청 기간은 달마다 달라서(3~9일, 5~13일 등) 실제 날짜를 입력하기 전에는 1~13일을 '예상'으로 보여 준다.
   - 주차 카드 위에 띠, 요일 머리글에 배지를 붙인다. 업무일지 줄(monthly_tasks)과 저장 로직은 건드리지 않는다.
   - 저장: hk_settings key 'superpoint_apply' = { months: { '2027-01': { start, end, status: 'done'|'skip' } } } — 버튼을 누르면 바로 저장.
   - initMonthlyLog()(js/tasks.js)가 달력을 새로 그릴 때마다 renderSuperPointNotice()를 부른다. */
(() => {
  const SETTING_KEY = 'superpoint_apply';
  const FIRST_MONTH = '2027-01'; // 이 달 신청(2월분)부터 표시
  const EST_START_DAY = 1;
  const EST_END_DAY = 13;
  const URGENT_DAYS = 3;
  const PATH_HINT = '판매자센터 > 프로모션 관리 > 참여형 프로모션 신청';

  const pad = n => String(n).padStart(2, '0');
  const toDate = text => new Date(text + 'T00:00:00');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (text, n) => { const d = toDate(text); d.setDate(d.getDate() + n); return ymd(d); };
  const dayDiff = (from, to) => Math.round((toDate(to) - toDate(from)) / 86400000);
  const short = text => `${Number(text.slice(5, 7))}/${Number(text.slice(8))}(${'일월화수목금토'[toDate(text).getDay()]})`;
  const isDate = text => /^\d{4}-\d{2}-\d{2}$/.test(text || '');

  async function readMonths() {
    const { data, error } = await supabaseClient.from('hk_settings').select('value').eq('key', SETTING_KEY).limit(1);
    if (error) throw error;
    return (data && data[0] && data[0].value && data[0].value.months) || {};
  }

  /* 한 달 기록을 고쳐 저장한다. 다른 달 기록을 덮지 않게 저장 직전에 다시 읽는다. */
  async function saveMonth(monthKey, change) {
    try {
      const months = await readMonths();
      months[monthKey] = change({ ...(months[monthKey] || {}) });
      const { data, error } = await supabaseClient.from('hk_settings')
        .upsert({ key: SETTING_KEY, value: { months }, updated_at: new Date().toISOString() }, { onConflict: 'key' })
        .select('key');
      if (error) throw error;
      if (!data || !data.length) throw new Error('저장 권한이 없습니다');
    } catch (error) {
      console.error('슈퍼적립 알림 저장 오류:', error);
      showToast('슈퍼적립 알림을 저장하지 못했습니다: ' + (error.message || ''), 'error');
    }
    await render();
  }

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const button = (label, onClick, className = '') => {
    const node = el('button', 'sp-btn' + (className ? ' ' + className : ''), label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  };

  function periodForm(plan) {
    const form = el('div', 'sp-form');
    form.hidden = true;
    const input = (label, value) => {
      const wrap = el('label', '', label);
      const field = el('input');
      field.type = 'date';
      field.min = `${plan.monthKey}-01`;
      field.max = plan.monthEnd;
      field.value = value || '';
      wrap.appendChild(field);
      form.appendChild(wrap);
      return field;
    };
    const start = input('시작', plan.actual ? plan.start : '');
    const end = input('마감', plan.actual ? plan.end : '');
    form.appendChild(button('저장', () => {
      const valid = [start.value, end.value].every(v => isDate(v) && v.startsWith(plan.monthKey)) && start.value <= end.value;
      if (!valid) { showToast(`${plan.month}월 안의 시작일과 마감일을 차례대로 입력해 주세요.`, 'warning'); return; }
      saveMonth(plan.monthKey, record => ({ ...record, start: start.value, end: end.value }));
    }, 'primary'));
    if (plan.actual) form.appendChild(button('예상으로 되돌리기', () => saveMonth(plan.monthKey, ({ start: _s, end: _e, ...rest }) => rest)));
    return form;
  }

  function periodButton(label, form) {
    return button(label, () => { form.hidden = !form.hidden; });
  }

  function banner(plan) {
    const box = el('div', 'sp-banner');
    const form = periodForm(plan);
    const title = el('strong', 'sp-title', `네이버 슈퍼적립 ${plan.targetName} 신청`);
    const tag = el('span', 'sp-tag');
    const period = el('span', 'sp-period');
    if (plan.actual) {
      period.textContent = `${short(plan.start)} ~ ${short(plan.end)}`;
      const left = dayDiff(plan.today, plan.end);
      if (plan.today < plan.start) tag.textContent = `시작 ${dayDiff(plan.today, plan.start)}일 전`;
      else tag.textContent = left === 0 ? '오늘 마감' : `마감 D-${left}`;
      if (plan.today >= plan.start && left <= URGENT_DAYS) box.classList.add('urgent');
    } else {
      box.classList.add('estimate');
      tag.textContent = '예상';
      period.textContent = `${short(plan.start)} ~ ${short(plan.end)} · 모집 공지를 확인해 기간을 입력해 주세요`;
    }
    const actions = el('span', 'sp-actions');
    actions.append(
      periodButton(plan.actual ? '기간 수정' : '기간 입력', form),
      button('신청 완료', () => saveMonth(plan.monthKey, record => ({ ...record, status: 'done' })), 'primary'),
      button('이번 달 안 함', () => saveMonth(plan.monthKey, record => ({ ...record, status: 'skip' })))
    );
    box.append(title, tag, period, el('span', 'sp-path', PATH_HINT), actions, form);
    return box;
  }

  /* 완료·안 함·기간 지남 — 눈에 띄는 표시는 없애고, 잘못 눌렀을 때 고칠 수 있는 작은 줄만 남긴다. */
  function quietLine(plan) {
    const box = el('div', 'sp-quiet');
    if (plan.status) {
      box.append(
        el('span', '', `슈퍼적립 ${plan.targetName} ${plan.status === 'done' ? '신청 완료' : '이번 달 안 함'}`),
        button('되돌리기', () => saveMonth(plan.monthKey, ({ status: _status, ...rest }) => rest), 'link')
      );
    } else {
      const form = periodForm(plan);
      box.append(
        el('span', '', `슈퍼적립 ${plan.targetName} 신청 기간이 지났습니다${plan.actual ? '' : '(예상 기간 기준)'}`),
        button('신청했음', () => saveMonth(plan.monthKey, record => ({ ...record, status: 'done' })), 'link'),
        periodButton('기간 수정', form),
        form
      );
    }
    return box;
  }

  function clear(container) {
    container.querySelectorAll('.sp-banner, .sp-quiet, .sp-chip').forEach(node => node.remove());
    container.querySelectorAll('.sp-week, .sp-day, .sp-urgent').forEach(node => node.classList.remove('sp-week', 'sp-day', 'sp-urgent'));
  }

  function paint(container, plan) {
    const weeks = [...container.querySelectorAll('.week-row')].filter(week => {
      const dates = [...week.querySelectorAll('.day-column')].map(day => day.dataset.date).filter(isDate);
      // 마감이 주말인 달이 있어 금요일 뒤 이틀까지 그 주로 본다
      return dates.length && dates[0] <= plan.end && addDays(dates[dates.length - 1], 2) >= plan.start;
    });
    if (!weeks.length) return;
    if (plan.status || plan.today > plan.end) {
      container.insertBefore(quietLine(plan), weeks[0]);
      return;
    }
    weeks.forEach(week => {
      container.insertBefore(banner(plan), week);
      week.classList.add('sp-week');
      week.querySelectorAll('.day-column').forEach(day => {
        const date = day.dataset.date;
        if (!isDate(date) || date < plan.start || date > plan.end) return;
        const left = dayDiff(date, plan.end);
        const urgent = plan.actual && left <= URGENT_DAYS;
        const chip = el('span', 'sp-chip' + (urgent ? ' urgent' : plan.actual ? '' : ' estimate'),
          !plan.actual ? '적립 예상' : urgent ? (left === 0 ? '적립 마감' : `적립 D-${left}`) : '슈퍼적립');
        chip.title = `${plan.targetName} 슈퍼적립 신청 — ${PATH_HINT}`;
        const header = day.querySelector('.day-header');
        header.insertBefore(chip, header.querySelector('.day-num'));
        day.classList.add('sp-day');
        if (urgent) day.classList.add('sp-urgent');
      });
    });
  }

  async function render() {
    const container = document.getElementById('monthlyContainer');
    if (!container) return;
    const year = currentWorkYear, month = currentWorkMonth;
    const monthKey = `${year}-${pad(month)}`;
    if (monthKey < FIRST_MONTH || !supabaseClient) { clear(container); return; }
    let record = {};
    try {
      record = (await readMonths())[monthKey] || {};
    } catch (error) {
      console.warn('슈퍼적립 알림 기록을 읽지 못해 예상 기간으로 표시합니다:', error);
    }
    if (year !== currentWorkYear || month !== currentWorkMonth) return; // 그사이 다른 달로 옮겼으면 그 달의 호출이 그린다
    const actual = isDate(record.start) && isDate(record.end);
    clear(container);
    paint(container, {
      monthKey,
      month,
      monthEnd: ymd(new Date(year, month, 0)),
      targetName: `${month % 12 + 1}월분`,
      actual,
      start: actual ? record.start : `${monthKey}-${pad(EST_START_DAY)}`,
      end: actual ? record.end : `${monthKey}-${pad(EST_END_DAY)}`,
      status: record.status || '',
      today: ymd(new Date()),
    });
  }

  window.renderSuperPointNotice = render;
})();
