// 2026-12-22 파일을 나눔(로드 순서 유지): pricing.js → pricing-save.js → pricing-tabs.js → pricing-moeum-excel.js → pricing-app.js
//   pricing.js — 상품 데이터, 공통 계산, 아이소핑크·비드법·우레탄·PF 계산 엔진, 탭 전환
//   pricing-save.js — 저장·앱 가격 동기화·불러오기·이력·원가 입력창
//   pricing-tabs.js — 탭 화면 생성·회사 선택·전체 엑셀 저장
//   pricing-moeum-excel.js — 엑셀 서식과 모음전 옵션 엑셀
//   pricing-app.js — 앱 가격 탭·앱 공지
/* ===============================================================
   js/pricing.js  —  에너가드컴퍼니 단가표
   모든 상품 통합 저장/이력 관리 (product_type = 'all')
   =============================================================== */

/* ═══════════════════════════════════════
   상품 데이터 정의
═══════════════════════════════════════ */

// 2026-10-12: 230T~300T는 더 이상 팔지 않아 목록에서 뺐다(사용자 결정 — PF보드 30·40T와 같은 방식). 이 목록 하나가 1호·특호 표, 마진·고정가 필드,
// 앱 가격 동기화, 모음전 옵션 엑셀, 경쟁사 열의 기준이다. 다시 팔면 230~300을 여기 다시 적으면 된다(옛 이력의 마진 값은 DB에 그대로 있다).
const ISOPINK_ROWS = [
  10,20,30,40,50,60,70,80,90,100,
  110,120,130,140,150,160,170,180,
  190,200,210,220
];
// const는 window에 자동으로 안 걸려서, pricing-competitor.js가 window.ISOPINK_ROWS로
// 두께 목록을 가져가려던 게 계속 빈 배열이었다(2026-09-02 발견 — 경쟁사 링크 그룹 색상이
// 아이소핑크에서만 안 나오던 원인).
window.ISOPINK_ROWS = ISOPINK_ROWS;

/* 아이소핑크 마진 기본값 (원/mm) */
const ISO_MARGIN_DEFS = {
  10:35, 20:70, 30:60, 40:60, 50:60, 60:60, 70:60, 80:60, 90:60, 100:60,
  110:60,120:60,130:60,140:60,150:60,160:60,170:60,180:60,
  190:55,200:55,210:55,220:55
};

const PU_GRADES = [
  { id:'ic',     label:'I-C',   sub1:'경질우레탄', sub2:'1종 3호',           area:2.0, colorClass:'pu-ic',
    rows:[40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220,230,240,250,260,270,280,290,300],
    fallback:{40:100,50:90,60:70,70:55,80:50,90:45,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35,230:35,240:35,250:35,260:35,270:35,280:35,290:35,300:35},
    costBands:[
      { min:40, max:45,  costId:'pu_cost_ic_b1', label:'40T ~ 45T'  },
      { min:50, max:65,  costId:'pu_cost_ic_b2', label:'50T ~ 65T'  },
      { min:70, max:300, costId:'pu_cost_ic_b3', label:'70T ~ 230T' },
    ]
  },
  { id:'iiia',   label:'III-A', sub1:'경질우레탄', sub2:'2종 1호',           area:2.0, colorClass:'pu-iiia',
    rows:[30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220,230],
    fallback:{30:45,40:95,50:85,60:65,70:50,80:45,90:40,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30,230:30},
    costBands:[
      { min:30, max:35,  costId:'pu_cost_iiia_b1', label:'30T ~ 35T'  },
      { min:40, max:45,  costId:'pu_cost_iiia_b2', label:'40T ~ 45T'  },
      { min:50, max:65,  costId:'pu_cost_iiia_b3', label:'50T ~ 65T'  },
      { min:70, max:230, costId:'pu_cost_iiia_b4', label:'70T ~ 230T' },
    ]
  },
  { id:'iia',    label:'II-A',  sub1:'경질우레탄', sub2:'2종 2호',           area:2.0, colorClass:'pu-iia',
    rows:[30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220,230,240,250,260],
    fallback:{30:40,40:42,50:35,60:35,70:30,80:30,90:30,100:22,110:22,120:22,130:22,140:22,150:22,160:25,170:25,180:25,190:25,200:25,210:25,220:22,230:25,240:40,250:40,260:40},
    costBands:[
      { min:30, max:35,  costId:'pu_cost_iia_b1', label:'30T ~ 35T'   },
      { min:40, max:45,  costId:'pu_cost_iia_b2', label:'40T ~ 45T'   },
      { min:50, max:65,  costId:'pu_cost_iia_b3', label:'50T ~ 65T'   },
      { min:70, max:230, costId:'pu_cost_iia_b4', label:'70T ~ 230T'  },
      { min:235,max:260, costId:'pu_cost_iia_b5', label:'235T ~ 260T' },
    ]
  },
  { id:'id_in',  label:'I-D',   sub1:'경질우레탄', sub2:'준불연',   area:2.0, colorClass:'pu-id',
    rows:[30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220],
    fallback:{30:100,40:100,50:45,60:40,70:40,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
    costBands:[
      { min:30, max:30,  costId:'pu_cost_id_in_b1', label:'30T'        },
      { min:40, max:40,  costId:'pu_cost_id_in_b2', label:'40T'        },
      { min:50, max:70,  costId:'pu_cost_id_in_b3', label:'50T ~ 70T'  },
      { min:80, max:225, costId:'pu_cost_id_in_b4', label:'80T ~ 225T' },
    ]
  },
  { id:'id_out', label:'I-D',   sub1:'경질우레탄', sub2:'심재 준불연', area:2.0, colorClass:'pu-id-out',
    rows:[50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220],
    fallback:{50:85,60:80,70:75,80:75,90:70,100:70,110:70,120:70,130:70,140:70,150:70,160:70,170:70,180:70,190:70,200:70,210:70,220:70},
    costBands:[
      { min:50, max:60,  costId:'pu_cost_id_out_b1', label:'50T ~ 60T'  },
      { min:70, max:220, costId:'pu_cost_id_out_b2', label:'70T ~ 220T' },
    ]
  },
];

const BEAD_ROWS = [
  10,20,30,40,50,60,70,80,90,100,
  110,120,130,140,150,160,170,180,
  190,200,210,220,230,240,250,260,270,280,290,300
];

// 2026-12-04: 준불연 비드법(I-B 0.9×1.8·0.6×1.2)은 10T~40T를 더 이상 팔지 않아 50T부터만 쓴다(사용자 결정).
// 1종·2종은 그대로 BEAD_ROWS(10~300T). 이 등급의 두께 목록은 grade.rows(_rowsOf)로 읽는다 — 다시 팔면 50 앞에 10~40을 적으면 된다
// (옛 이력의 마진·고정가 값은 DB에 그대로 있다).
const BEAD_JUN_ROWS = BEAD_ROWS.filter(t => t >= 50);

const BEAD_GRADES = [
  { id:'ia1',   label:'I-A-1',   sub:'2종 3호', area:1.62, colorClass:'bead-2jong', marginKey:'bead_m2_3' },
  { id:'iia1',  label:'II-A-1',  sub:'2종 2호', area:1.62, colorClass:'bead-2jong', marginKey:'bead_m2_2' },
  { id:'iiia2', label:'III-A-2', sub:'2종 1호', area:1.62, colorClass:'bead-2jong', marginKey:'bead_m2_1' },
  { id:'ia2',   label:'I-A-2',   sub:'1종 3호', area:1.62, colorClass:'bead-1jong', marginKey:'bead_m1_3' },
  { id:'iia2',  label:'II-A-2',  sub:'1종 2호', area:1.62, colorClass:'bead-1jong', marginKey:'bead_m1_2' },
  { id:'iiib',  label:'III-B',   sub:'1종 1호', area:1.62, colorClass:'bead-1jong', marginKey:'bead_m1_1' },
  { id:'ib_09', label:'I-B',     sub:'심재 준불연 0.9×1.8', area:1.62, colorClass:'bead-junbul', marginKey:'bead_mj', rows:BEAD_JUN_ROWS },
  { id:'ib_06', label:'I-B',     sub:'심재 준불연 0.6×1.2', area:0.72, colorClass:'bead-junbul', marginKey:'bead_mj', rows:BEAD_JUN_ROWS },
];

/* 비드법 마진 기본값 */
const BEAD_MARGIN_FALLBACK = (() => {
  const fb = {};
  const T = BEAD_ROWS;
  const m2 = [85,75,65,55,45,40,35,35,35,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  const m1 = [75,65,55,45,35,30,25,25,25,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20];
  const mj = [80,70,60,50,35,35,35,35,35,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  T.forEach((t,i) => {
    /* 2종: 3호/2호/1호 개별 + 기존 호환용 bead_m2 */
    fb[`bead_m2_3_t${t}`] = m2[i];
    fb[`bead_m2_2_t${t}`] = m2[i];
    fb[`bead_m2_1_t${t}`] = m2[i];
    /* 1종: 3호/2호/1호 개별 + 기존 호환용 bead_m1 */
    fb[`bead_m1_3_t${t}`] = m1[i];
    fb[`bead_m1_2_t${t}`] = m1[i];
    fb[`bead_m1_1_t${t}`] = m1[i];
    /* 준불연 — 2026-09-08: 0.9×1.8(ib_09)/0.6×1.2(ib_06) 마진 필드 분리, 둘 다 같은
       기본값에서 시작 */
    fb[`bead_mj_ib_09_t${t}`] = mj[i];
    fb[`bead_mj_ib_06_t${t}`] = mj[i];
  });
  return fb;
})();

const PF_ROWS = [50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220];

const PF_FB = {
  lxo: {50:35,60:35,70:35,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
  lxi: {50:45,60:45,70:45,80:45,90:45,100:45,110:45,120:45,130:45,140:45,150:45,160:45,170:45,180:45,190:45,200:45,210:45,220:45},
  kdo: {50:30,60:30,70:30,80:30,90:30,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30},
  kdi: {50:40,60:30,70:30,80:30,90:30,100:30,110:30,120:30,130:30,140:30,150:30,160:30,170:30,180:30,190:30,200:30,210:30,220:30},
  imo: {50:35,60:35,70:35,80:35,90:35,100:35,110:35,120:35,130:35,140:35,150:35,160:35,170:35,180:35,190:35,200:35,210:35,220:35},
  imi: {50:50,60:50,70:40,80:40,90:40,100:40,110:40,120:40,130:40,140:40,150:40,160:40,170:40,180:40,190:40,200:40,210:40,220:40},
};

const PF_GRADES = [
  { id:'lxo_s', mk:'lxo', label:'I-C', pfCat:'LX PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_lx_out', colorClass:'pf-lx', area:0.72, areaLabel:'0.6×1.2' },
  { id:'lxo_l', mk:'lxo', label:'I-C', pfCat:'LX PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_lx_out', colorClass:'pf-lx', area:2.4,  areaLabel:'1.2×2'   },
  { id:'lxi_s', mk:'lxi', label:'I-C', pfCat:'LX PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_lx_in',  colorClass:'pf-lx', area:0.72, areaLabel:'0.6×1.2' },
  { id:'lxi_l', mk:'lxi', label:'I-C', pfCat:'LX PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_lx_in',  colorClass:'pf-lx', area:2.4,  areaLabel:'1.2×2'   },
  { id:'kdo_s', mk:'kdo', label:'I-C', pfCat:'국내산 PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_kd_out', colorClass:'pf-kd', area:0.72, areaLabel:'0.6×1.2' },
  { id:'kdo_l', mk:'kdo', label:'I-C', pfCat:'국내산 PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_kd_out', colorClass:'pf-kd', area:2.4,  areaLabel:'1.2×2'   },
  { id:'kdi_s', mk:'kdi', label:'I-C', pfCat:'국내산 PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_kd_in',  colorClass:'pf-kd', area:0.72, areaLabel:'0.6×1.2' },
  { id:'kdi_l', mk:'kdi', label:'I-C', pfCat:'국내산 PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_kd_in',  colorClass:'pf-kd', area:2.4,  areaLabel:'1.2×2'   },
  { id:'imo_s', mk:'imo', label:'I-C', pfCat:'수입산 PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_im_out', colorClass:'pf-im', area:0.72, areaLabel:'0.6×1.2' },
  { id:'imo_l', mk:'imo', label:'I-C', pfCat:'수입산 PF보드', pfGrade:'심재 준불연', subLabel:'심재 준불연<br>외단열', costId:'pf_cost_im_out', colorClass:'pf-im', area:1.2,  areaLabel:'1×1.2'   },
  { id:'imi_s', mk:'imi', label:'I-C', pfCat:'수입산 PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_im_in',  colorClass:'pf-im', area:0.72, areaLabel:'0.6×1.2' },
  { id:'imi_l', mk:'imi', label:'I-C', pfCat:'수입산 PF보드', pfGrade:'준불연', subLabel:'준불연<br>내단열',   costId:'pf_cost_im_in',  colorClass:'pf-im', area:1.2,  areaLabel:'1×1.2'   },
];

/* 불연단열재 */
const FR_ROWS = { bul: [40,50,60,70], jun: [40,50] };  // bul=불연, jun=준불연

const FR_GRADES = [
  { id:'fr_bul', label:'불연',   sub1:'불연 열반사단열재',   sub2:'불연',   colorClass:'fr-bul',
    costId:'fr_cost_bul', area:1.2, tFactor:1,
    rows: FR_ROWS.bul,
    fallback: { 40:3000, 50:4000, 60:4000, 70:5000 },
  },
  { id:'fr_jun', label:'준불연', sub1:'준불연 열반사단열재', sub2:'준불연', colorClass:'fr-jun',
    costId:'fr_cost_jun', area:1.2, tFactor:1,
    rows: FR_ROWS.jun,
    fallback: { 40:3000, 50:4000 },
  },
];

const FR_COST_DEFAULTS = {
  fr_cost_bul: { 40:7000, 50:9000, 60:13000, 70:13000 },
  fr_cost_jun: { 40:12600, 50:15000 },
};

/* 원가 필드 목록 (DB 컬럼으로 직접 저장) */
const ALL_COST_FIELDS = [
  'cost_900_1800_thin1','cost_900_1800_thin2','cost_900_1800_mid','cost_900_1800_thick',
  // 2026-09-08: 아이소핑크 1호 신설 — 특호(30T~180T/185T+)와 겹치는 구간은 독립 필드로 분리
  'cost_900_1800_1ho_mid','cost_900_1800_1ho_thick',
  'bead_cost_ia1','bead_cost_iia1','bead_cost_iiia2','bead_cost_ia2','bead_cost_iia2','bead_cost_iiib','bead_cost_ib',
  ...PU_GRADES.flatMap(g => g.costBands.map(b => b.costId)),
  'pf_cost_lx_out','pf_cost_lx_in','pf_cost_kd_out','pf_cost_kd_in','pf_cost_im_out','pf_cost_im_in',
  ...FR_GRADES.flatMap(g => g.rows.map(t => `fr_cost_${g.id}_t${t}`)),
];

/* 2026-10-12(사용자 지시): 아이소핑크 원가 구간을 세분화했다 — 1호·특호 모두 30T~180T를 30T~40T / 50T~180T로 나눈다.
   기존 필드는 그대로 두고(cost_900_1800_mid·1ho_mid가 이제 50T~180T 구간의 값) 30T~40T만 새 필드로 추가했다.
   DB 컬럼을 늘리지 않으려고 새 필드는 margins JSON에 같이 저장한다(ISO_EXTRA_COST_FIELDS → ALL_MARGIN_FIELDS).
   새 필드를 비워 두면 기존 30T~180T 값(mid·1ho_mid)을 그대로 쓴다 — 그래서 옛 이력과 지금 가격은 하나도 안 바뀌고, 30T~40T만 따로 정하고 싶을 때 채우면 된다.
   fieldVal(화면·캐시)·cval(앱 가격 동기화)·_compareCostOf(이전대비)·_isoGetCost_fromData(견적서)가 모두 이 대체 규칙(ISO_COST_FALLBACK)을 따른다. */
const ISO_EXTRA_COST_FIELDS = ['cost_900_1800_s30', 'cost_900_1800_1ho_s30'];
const ISO_COST_FALLBACK = { cost_900_1800_s30: 'cost_900_1800_mid', cost_900_1800_1ho_s30: 'cost_900_1800_1ho_mid' };

/* 경쟁사 "동일가로만 맞춤"에서 정수 마진 특성상 정확히 그 가격을 못 만드는 경우
   (두께가 클수록 마진 1단위 변화폭이 커져서 100원 단위를 건너뛰기도 함, 2026-09-04
   사용자 발견) — 마진 계산을 무시하고 가격 자체를 그 경쟁사가로 강제 고정하는 필드.
   margins JSON 컬럼에 같이 저장되게 ALL_MARGIN_FIELDS에 합쳐둔다. 처음엔 아이소핑크만
   지원했다가(iso_price_override_t{T}), 2026-09-04(2차)에 비드법/PU/PF/불연까지 확장
   — 필드 id 규칙은 _getOverrideId(tabId, grade, t)와 반드시 맞춰야 함. */
const ALL_PRICE_OVERRIDE_FIELDS = [
  ...ISOPINK_ROWS.map(t => `iso_price_override_t${t}`),
  // 2026-09-08: 아이소핑크 1호 신설 — 특호와 겹치는 30T~300T 구간은 독립 오버라이드 필드
  ...ISOPINK_ROWS.filter(t => t >= 30).map(t => `iso_price_override_1ho_t${t}`),
  ...BEAD_GRADES.flatMap(g => BEAD_ROWS.map(t => `bead_price_override_${g.id}_t${t}`)),
  ...PU_GRADES.flatMap(g => g.rows.map(t => `pu_price_override_${g.id}_t${t}`)),
  ...PF_GRADES.flatMap(g => PF_ROWS.map(t => `pf_price_override_${g.id}_t${t}`)),
  ...FR_GRADES.flatMap(g => g.rows.map(t => `fr_price_override_${g.id}_t${t}`)),
];

/* 마진 필드 목록 (margins JSON 컬럼에 저장) */
const ALL_MARGIN_FIELDS = [
  ...[...new Set(PF_GRADES.map(g => g.mk))].flatMap(mk => PF_ROWS.map(t => `pf_base_${mk}_t${t}`)),
  ...ISOPINK_ROWS.map(t => `margin_iso_t${t}`),
  ...ISO_EXTRA_COST_FIELDS, // 새 원가 구간(30T~40T) — 원가지만 DB 컬럼 대신 margins JSON에 저장
  // 2026-09-08: 아이소핑크 1호 신설 — 특호와 겹치는 30T~300T 구간은 독립 마진 필드
  ...ISOPINK_ROWS.filter(t => t >= 30).map(t => `margin_iso_1ho_t${t}`),
  ...ALL_PRICE_OVERRIDE_FIELDS,
  // 2026-09-08: 준불연 마진 필드 분리(bead_mj_t{T} → bead_mj_ib_09_t{T}/bead_mj_ib_06_t{T})
  ...BEAD_ROWS.flatMap(t => [`bead_m2_3_t${t}`,`bead_m2_2_t${t}`,`bead_m2_1_t${t}`,`bead_m1_3_t${t}`,`bead_m1_2_t${t}`,`bead_m1_1_t${t}`,`bead_mj_ib_09_t${t}`,`bead_mj_ib_06_t${t}`]),
  ...PU_GRADES.flatMap(g => g.rows.map(t => `pu_m_${g.id}_t${t}`)),
  // 2026-09-08: PF 소형/대형 마진 필드 분리(pf_m_{mk}_t{T} → grade.id 기준 각각)
  ...PF_GRADES.flatMap(g => PF_ROWS.map(t => `pf_m_${g.id}_t${t}`)),
  ...FR_GRADES.flatMap(g => g.rows.map(t => `fr_m_${g.id}_t${t}`)),
];

/* 하위 호환용 통합 목록 */
const ALL_NUM_FIELDS = [...ALL_COST_FIELDS, ...ALL_MARGIN_FIELDS];

/* ═══════════════════════════════════════
   공통 계산 유틸
═══════════════════════════════════════ */
function fmt(n) { return (n==null||isNaN(n)) ? '-' : Number(n).toLocaleString('ko-KR'); }
function rateClass(r) { return r>=20 ? 'good' : r>=13 ? 'mid' : 'low'; }
function fieldVal(id) {
  const el = document.getElementById(id);
  if (el && el.value.trim() !== '') return parseFloat(el.value) || 0;
  // DOM에 없을 때 (견적서 패널 등) → 메모리 캐시 폴백
  const cached = window._cachedCosts;
  if (cached) {
    if (cached.costs && cached.costs[id] != null) return parseFloat(cached.costs[id]) || 0;
    if (cached.margins && cached.margins[id] != null) return parseFloat(cached.margins[id]) || 0;
  }
  // 새 원가 구간(30T~40T)이 비어 있으면 기존 30T~180T 원가를 쓴다(ISO_COST_FALLBACK)
  if (ISO_COST_FALLBACK[id]) return fieldVal(ISO_COST_FALLBACK[id]);
  return 0;
}

/* 이전대비 비교 이력에서 원가 한 칸을 읽는다 — 새 원가 구간(30T~40T)은 margins JSON에 있고, 비어 있으면 기존 구간 값으로 대체한다. */
function _compareCostOf(costId) {
  if (!_compareData || !costId) return null;
  let v = _compareData[costId];
  if (v == null || v === '') v = _compareData.margins?.[costId];
  if ((v == null || v === '' || Number(v) === 0) && ISO_COST_FALLBACK[costId]) return _compareCostOf(ISO_COST_FALLBACK[costId]);
  return v || 0;
}

function diffBadge(curr, prev) {
  if (prev==null||curr==null) return '<span style="color:#d1d5db;font-size:12px;">—</span>';
  const diff = curr - prev;
  if (diff===0) return '<span style="color:#94a3b8;font-size:12px;">±0</span>';
  const sign = diff>0 ? '+' : '';
  return `<span class="pricing-diff-badge ${diff>0?'up':'down'}">${sign}${Number(diff).toLocaleString('ko-KR')}</span>`;
}

/* 마진율 변동 배지 — 최종판매가 이전대비(diffBadge)와 같은 비교 기준(실제 적용가 또는 이전달)으로 마진율이 몇 %p 바뀌었는지 보여 준다(2026-10-08 사용자 요청).
   결과 표의 "마진율 이전대비" 열(순수마진율 오른쪽)에 둔다 — 한 칸에 겹쳐 두면 뭉쳐 보여서 열로 분리(2026-10-08).
   마진율 칸(r.marginRate)은 반올림한 정수라 작은 변화가 안 보여서, 변동은 순수마진÷판매가를 반올림 전 값으로 계산해 소수 첫째 자리까지 쓴다. */
function _rawMarginRate(r) { return r && r.realPrice > 0 ? (r.netMargin / r.realPrice) * 100 : null; }
function rateDiffBadge(curr, prev) {
  if (curr == null || prev == null) return '<span style="color:#d1d5db;font-size:12px;">—</span>';
  const diff = Math.round((curr - prev) * 10) / 10;
  if (diff === 0) return '<span style="color:#94a3b8;font-size:12px;">±0</span>';
  return `<span class="pricing-diff-badge ${diff > 0 ? 'up' : 'down'}" title="마진율 변동(%p) — 순수마진÷최종판매가, 반올림 전 값 기준 · 최종판매가 이전대비와 같은 비교 대상">${diff > 0 ? '+' : ''}${diff.toFixed(1)}%</span>`;
}

/* 핵심 공통 계산 — 모든 상품에서 사용 */
function calcSheetRow(costPerM2, marginPerM2, t, area) {
  const sellPerM2    = costPerM2 + marginPerM2;
  const costPerSheet = Math.round(costPerM2 * t * area * 1.1);
  const sellPerSheet = Math.round(sellPerM2  * t * area * 1.1);
  const realPrice    = Math.ceil(sellPerSheet / 100) * 100;
  const marginAmt    = realPrice - costPerSheet;
  const vat          = Math.round(marginAmt / 11);
  const commission   = Math.round(realPrice * 0.06);
  const netMargin    = marginAmt - vat - commission;
  const marginRate   = realPrice > 0 ? Math.round((netMargin / realPrice) * 100) : 0;
  return { costPerM2, marginPerM2, sellPerM2, costPerSheet, sellPerSheet, realPrice, marginAmt, vat, commission, netMargin, marginRate };
}

/* 직전 이력 기준 실제 판매가 계산 (비교용) */
function compareRealPrice(costPerM2, marginPerM2, t, area) {
  if (!costPerM2) return null;
  return Math.ceil(Math.round((costPerM2 + marginPerM2) * t * area * 1.1) / 100) * 100;
}

/* 불연단열재 전용 계산
   장당원가       = costPerM2 × area                  (VAT 미포함)
   장당판매가     = 장당원가 + marginPerSheet           (VAT 미포함)
   VAT포함판매가  = 장당판매가 × 1.1
   최종판매가     = round(VAT포함판매가 / 500) × 500
   마진분석은 최종판매가 기준 */
function calcFrSheetRow(costPerM2, marginPerSheet, area) {
  if (!costPerM2) return null;
  const costPerSheet  = Math.round(costPerM2 * area);          // 8,400
  const sellPerSheet  = costPerSheet + marginPerSheet;          // 11,400
  const vatSell       = Math.round(sellPerSheet * 1.1);        // 12,540
  const realPrice     = Math.ceil(vatSell / 100) * 100;        // 100원 단위 올림
  const vatCost       = Math.round(costPerSheet * 1.1);        // 9,240 (비교용)
  const marginAmt     = realPrice - vatCost;                   // 3,260
  const vat           = Math.round(marginAmt / 11);            // 296
  const commission    = Math.round(realPrice * 0.06);          // 750
  const netMargin     = marginAmt - vat - commission;          // 2,214
  const marginRate    = realPrice > 0 ? Math.round((netMargin / realPrice) * 100) : 0;
  return { costPerM2, marginPerSheet, costPerSheet, vatCost, sellPerSheet, vatSell, realPrice, marginAmt, vat, commission, netMargin, marginRate };
}
function compareFrSheetRealPrice(costPerM2, marginPerSheet, area) {
  if (!costPerM2) return null;
  return Math.ceil(Math.round((Math.round(costPerM2 * area) + marginPerSheet) * 1.1) / 100) * 100;
}



/* 불연단열재 결과 행 HTML
   컬럼: 품명 | 두께 | m²당원가 | 장당마진 | 장당원가 | 장당판매가 | VAT포함판매가 | 최종판매가 | 이전대비 | 마진금액 | 부가세 | 수수료6% | 순수마진 | 마진율 */
function _frResultRow(t, r, badge, extraCells, rateBadge = '') {
  if (!r) return `<tr data-t="${t}">${extraCells}<td class="td-thick">${t}</td><td colspan="13" style="text-align:center;color:#d1d5db;font-size:12px;">원가 미입력</td></tr>`;
  const overrideCls = r.overridden ? ' pricing-price-override' : '';
  const overrideTitle = r.overridden ? ' title="경쟁가 또는 지정 차액을 정확히 맞추기 위해 마진 계산 대신 판매가를 직접 고정함"' : '';
  return `<tr data-t="${t}">${extraCells}
    <td class="td-thick">${t}</td>
    <td class="td-num">${fmt(r.costPerM2)}</td>
    <td class="td-num">${fmt(r.marginPerSheet)}</td>
    <td class="td-num">${fmt(r.costPerSheet)}</td>
    <td class="td-num">${fmt(r.sellPerSheet)}</td>
    <td class="td-num">${fmt(r.vatSell)}</td>
    <td class="td-highlight${overrideCls}"${overrideTitle}>${fmt(r.realPrice)}</td>
    <td class="td-diff">${badge}</td>
    <td class="td-num">${fmt(r.marginAmt)}</td>
    <td class="td-num">${fmt(r.vat)}</td>
    <td class="td-num">${fmt(r.commission)}</td>
    <td class="td-num">${fmt(r.netMargin)}</td>
    <td class="td-diff"><span class="pricing-rate-badge ${rateClass(r.marginRate)}">${r.marginRate}%</span></td>
    <td class="td-diff">${rateBadge || '<span style="color:#d1d5db;font-size:12px;">—</span>'}</td>
  </tr>`;
}

/* 결과 테이블 행 HTML (비드법·PU·PF·아이소핑크 공통) */
function _resultRow(t, r, badge, extraCells, rateBadge = '') {
  if (!r) return `<tr data-t="${t}">${extraCells}<td class="td-thick">${t}</td><td colspan="13" style="text-align:center;color:#d1d5db;font-size:12px;">원가 미입력</td></tr>`;
  const overrideCls = r.overridden ? ' pricing-price-override' : '';
  const overrideTitle = r.overridden ? ' title="경쟁가 또는 지정 차액을 정확히 맞추기 위해 마진 계산 대신 판매가를 직접 고정함"' : '';
  // 2026-09-10: 아이소핑크 특호 탭에서, 같은 두께의 1호보다 얼마나 더 비싼지 실제
  // 장당판매가 셀 아래에 작게 표시(r.diffFrom1ho, _recalcTab에서만 채워짐) — 단품
  // 상품마다 "1호/특호 옵션 +가격"을 직접 입력해야 해서 이 차액을 보면서 바로 옮겨
  // 적으려는 용도.
  const diffFrom1hoNote = r.diffFrom1ho != null
    ? `<span class="pricing-1ho-diff">1호대비 ${r.diffFrom1ho >= 0 ? '+' : ''}${fmt(r.diffFrom1ho)}</span>` : '';
  return `<tr data-t="${t}">${extraCells}
    <td class="td-thick">${t}</td>
    <td class="td-num">${fmt(r.costPerM2)}</td><td class="td-num">${fmt(r.marginPerM2)}</td><td class="td-num">${fmt(r.sellPerM2)}</td>
    <td class="td-num">${fmt(r.costPerSheet)}</td><td class="td-num">${fmt(r.sellPerSheet)}</td>
    <td class="td-highlight${overrideCls}"${overrideTitle}>${fmt(r.realPrice)}${diffFrom1hoNote}</td>
    <td class="td-diff">${badge}</td>
    <td class="td-num">${fmt(r.marginAmt)}</td><td class="td-num">${fmt(r.vat)}</td><td class="td-num">${fmt(r.commission)}</td>
    <td class="td-num">${fmt(r.netMargin)}</td>
    <td class="td-diff"><span class="pricing-rate-badge ${rateClass(r.marginRate)}">${r.marginRate}%</span></td>
    <td class="td-diff">${rateBadge || '<span style="color:#d1d5db;font-size:12px;">—</span>'}</td>
  </tr>`;
}

/* "동일가로만 맞춤" 가격 오버라이드 공통 처리(2026-09-04, 아이소핑크 전용이던 걸 비드법/
   PU/PF/불연까지 확장) — 정수 마진 특성상 목표가를 정확히 못 만들 때, 마진 계산 결과
   대신 오버라이드 필드값을 실제 판매가로 쓰고 마진분석도 그 가격 기준으로 재계산한다.
   costBasis: calcSheetRow류는 costPerSheet, calcFrSheetRow는 vatCost(둘 다 "VAT 포함
   원가"로 마진액 계산의 기준이 되는 값 — 함수마다 필드명이 달라 인자로 받는다). */
function _applyPriceOverride(r, overridePrice, costBasis) {
  if (overridePrice == null || r.realPrice === overridePrice) return r;
  const marginAmt  = overridePrice - costBasis;
  const vat        = Math.round(marginAmt / 11);
  const commission = Math.round(overridePrice * 0.06);
  const netMargin  = marginAmt - vat - commission;
  const marginRate = overridePrice > 0 ? Math.round((netMargin / overridePrice) * 100) : 0;
  return { ...r, realPrice: overridePrice, marginAmt, vat, commission, netMargin, marginRate, overridden: true };
}

/* 오버라이드 필드 id — 마진 필드(_getMarginId)와 달리 PF 소형/대형처럼 마진을 공유하는
   경우에도 항상 grade(등급) 단위로 독립적으로 둔다(가격 자체를 강제하는 거라 규격별로
   달라야 함, 2026-09-04).
   2026-09-08: 아이소핑크는 특호(grade.id==='isopink')가 예전부터 써오던 iso_price_override_t{T}
   필드를 그대로 유지해야 기존 경쟁사 매칭 데이터가 안 깨진다 — 1호는 특호와 안 겹치는
   t<30 구간만 같은 필드를 같이 쓰고, 겹치는 t>=30 구간은 독립 필드(iso_price_override_1ho_t{T}). */
function _getOverrideId(tabId, grade, t) {
  if (tabId === 'isopink') {
    if (grade.id === 'isopink') return `iso_price_override_t${t}`;
    if (grade.id === '1ho') return t < 30 ? `iso_price_override_t${t}` : `iso_price_override_1ho_t${t}`;
  }
  return `${tabId}_price_override_${grade.id}_t${t}`;
}

/* ═══════════════════════════════════════
   현재 비교 이력
   "이전대비" 배지가 뭘 기준으로 비교하는지 — 기본은 지난달(이전 저장) 대비지만,
   2026-09-02 사용자 요청으로 "지금 실제로 스마트스토어/견적서에 반영중인 값(is_live)"
   대비로도 비교할 수 있게 토글을 추가함. 실제 적용가 대비 모드에서는 어떤 달을 보고
   있든(최초 로드/방금 저장/이력에서 과거 월 클릭) 항상 실제 적용가 하나만 기준으로 삼는다.
═══════════════════════════════════════ */
let _compareData = null;
let _compareMode = 'live'; // 'prev' = 이전달 저장분 대비, 'live' = 실제 적용가 대비 (2026-09-02 기본값을 live로 변경)

/* _cachedLiveCosts({label, costs:{...}, margins:{...}})를 원가 필드는 최상위로 펼치고
   마진은 .margins에 그대로 두는, 이력 row와 똑같은 모양으로 바꿔준다 — 이렇게 해야
   _isoGetCost_fromData/_getMargin 등 기존 비교 로직을 그대로 재사용할 수 있다. */
function _liveCompareRow() {
  const live = window._cachedLiveCosts;
  if (!live) return null;
  return { ...live.costs, margins: { ...live.margins }, label: live.label };
}

window.setPricingCompareMode = function(mode) {
  if (mode !== 'prev' && mode !== 'live') return;
  _compareMode = mode;
  if (mode === 'live' && !window._cachedLiveCosts && typeof showToast === 'function') {
    showToast('현재 실제 적용된 단가가 없어서 비교할 대상이 없습니다.', 'warning');
  }
  if (mode === 'live') {
    _compareData = _liveCompareRow();
  } else {
    const currentLabel = document.getElementById('cost_base_month')?.value || '';
    const prevEntry = (window._historyCache || []).find(h => h.label !== currentLabel);
    _compareData = prevEntry || null;
  }
  Object.keys(_subtabState).forEach(tabId => _recalcTab(tabId));
  renderAllInputDiff();
  _updateCompareModeUI();
};

function _updateCompareModeUI() {
  document.querySelectorAll('.pricing-compare-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === _compareMode);
  });
}

/* ═══════════════════════════════════════
   아이소핑크
═══════════════════════════════════════ */
function _isoGetCost(t) {
  const thin1 = fieldVal('cost_900_1800_thin1'), thin2 = fieldVal('cost_900_1800_thin2');
  const mid   = fieldVal('cost_900_1800_mid'),   thick = fieldVal('cost_900_1800_thick');
  if (t<=15) return thin1; if (t<=25) return thin2;
  if (t<=40) return fieldVal('cost_900_1800_s30'); // 30T~40T(새 구간, 비어 있으면 mid)
  if (t<=180) return mid; return thick;
}
function _isoGetMargin(t, src) {
  const k = `margin_iso_t${t}`;
  if (src) return src[k] != null ? parseFloat(src[k]) : (ISO_MARGIN_DEFS[t] ?? 55);
  const el = document.getElementById(k);
  if (el && el.value.trim() !== '') return parseFloat(el.value);
  // 캐시 폴백
  const cached = window._cachedCosts?.margins;
  if (cached && cached[k] != null) return parseFloat(cached[k]);
  return ISO_MARGIN_DEFS[t] ?? 55;
}
function _isoGetPriceOverride(t) {
  const el = document.getElementById(`iso_price_override_t${t}`);
  if (!el || el.value.trim() === '') return null;
  const v = parseFloat(el.value);
  return v > 0 ? v : null;
}

function _isoCalcRow(t) {
  // 아이소핑크는 원가가 원/mm 단위 — area=1로 처리 (기존 로직 유지)
  const cost = _isoGetCost(t);
  if (!cost) return null;
  const margin = _isoGetMargin(t);
  const mmSellPrice  = cost + margin;
  const costPerSheet = Math.round(t * cost * 1.1);
  const sellPerSheet = Math.round(t * mmSellPrice * 1.1);
  // "동일가로만 맞춤" 오버라이드(2026-09-04) — 정수 마진 특성상 경쟁사 가격을 정확히
  // 못 맞추면(autoMatchCompetitorPriceIsopink가 판단) 마진 계산과 무관하게 이 값이
  // 실제 판매가가 된다. 마진분석(마진액/부가세/수수료/순마진/마진율)도 이 가격 기준으로
  // 다시 계산 — 마진 필드(margin)는 화면에 참고용으로만 남고 실제 반영은 안 됨.
  const override = _isoGetPriceOverride(t);
  const realPrice = override ?? (Math.ceil(sellPerSheet / 100) * 100);
  const marginAmt    = realPrice - costPerSheet;
  const vat          = Math.round(marginAmt / 11);
  const commission   = Math.round(realPrice * 0.06);
  const netMargin    = marginAmt - vat - commission;
  const marginRate   = realPrice > 0 ? Math.round((netMargin / realPrice) * 100) : 0;
  // recalcPricing이 r.cost / r.margin / r.mmSellPrice 를 참조하므로 이름 맞춤
  return { t, costPerM2:cost, marginPerM2:margin, cost, margin, mmSellPrice, costPerSheet, sellPerSheet, realPrice, marginAmt, vat, commission, netMargin, marginRate, overridden: override != null };
}

/* 2026-09-08: 예전엔 여기 아이소핑크 전용 window.recalcPricing(#pricingTableBody 직접
   렌더)과 window.autoMatchCompetitorPriceIsopink가 있었다 — 아이소핑크에 1호를 추가하며
   비드법/PU/PF/불연과 똑같은 공통 엔진(_recalcTab/autoMatchCompetitorPriceGeneric)으로
   합류시키면서 삭제. window.recalcIsopink = () => _recalcTab('isopink')로 대체(아래
   _subtabState 등록 부분 참고). _isoGetCost/_isoGetMargin/_isoCalcRow 등은 특호(grade.id
   ==='isopink')의 필드 id가 그대로라 estimate.js 등 외부 소비자를 위해 안 건드리고 유지. */

function _isoGetCost_fromData(s, t) {
  const t1=s.cost_900_1800_thin1||0, t2=s.cost_900_1800_thin2||0;
  const m=s.cost_900_1800_mid||0, th=s.cost_900_1800_thick||0;
  if(t<=15) return t1; if(t<=25) return t2;
  if(t<=40) return s.cost_900_1800_s30 || m; // 30T~40T(새 구간 — margins JSON에 있고, 비어 있으면 mid)
  if(t<=180) return m; return th;
}

/* ── 경쟁사 최저가 자동 맞춤(아이소핑크) ──────────────────────────────
   두께별로 입력돼있는 경쟁사 가격(comp1~3, pricing-competitor.js가 관리) 중 최저가를
   찾아서, 사용자가 지정한 금액만큼 더 낮은 가격이 되도록 마진을 역산해 채워넣는다.
   2026-09-02, 사용자 명시 결정: 수익 방어선(최소 마진율 등)은 일부러 안 둠 — 마진이
   음수가 나와도 그대로 적용한다. 자동저장은 안 하고 표만 다시 그려서 검토 후 기존
   [저장] 버튼(savePricingCosts)을 직접 눌러야 실제 반영됨(draft/is_live 분리 유지). */
/* 경쟁사 최저가보다 "무조건 한 단계(100원) 아래, 100원 단위로 딱 떨어지게" 목표가를 정한다.
   2026-09-02(2차): 처음엔 "얼마나 낮게 맞출지" 원 단위 버퍼를 입력받았는데, 100원 단위로
   내림 처리하다 보니 10원처럼 작은 값을 넣어도 실제 차이가 20~119원 사이로 들쭉날쭉해서
   헷갈린다는 지적 — "8,420원이든 8,500원이든 무조건 8,400원으로 맞추면 되지 않냐"는 요청으로
   버퍼 입력 자체를 없애고 이 규칙 하나로 고정함. 100원 배수와 정확히 같으면 한 단계 더 내림
   (그래야 항상 진짜로 더 싸짐 — 같은 가격은 "더 싸다"가 아니므로). */
function _competitorTarget(compPrice) {
  let target = Math.floor(compPrice / 100) * 100;
  if (target >= compPrice) target -= 100;
  return target;
}

/* 2026-09-04, 사용자 요청: 크린슐라처럼 도매업체가 아니라 제조업체로 보이는 곳은
   가격 구조상 도저히 더 낮출 수 없다(계속 따라가면 밑도 끝도 없이 내려감) — 그런
   업체는 "동일가"(그 업체 가격을 100원 단위로 내림한 값, 절대 더 낮추지 않음)까지만
   맞추고, 산일처럼 정상적으로 맞출 수 있는 업체는 기존처럼 한 단계 더 낮게(
   _competitorTarget). pricing-competitor.js의 comp{n}_match_only 플래그를 따른다. */
function _competitorTargetForSlot(compPrice, matchOnly) {
  return matchOnly ? Math.floor(compPrice / 100) * 100 : _competitorTarget(compPrice);
}

/* ── 경쟁사 최저가 자동 맞춤(아이소핑크 포함 전체 탭 공통) ──────────────────────
   2026-09-02: 아이소핑크에서만 테스트해봤던 걸 전체 탭으로 확장. 로직은 동일(수익
   방어선 없음, 자동저장 안 함) — 계산식만 탭마다 다른 실제 판매가 공식(calcSheetRow/
   calcFrSheetRow)에 맞게 역산한다. 지금 선택된 서브탭(등급)의 두께 전체를 훑는다.
   2026-09-02~09-08: PF 소형/대형, 비드법 준불연 0.9×1.8/0.6×1.2가 원가·마진 필드를
   공유하던 시절엔 여기서 "짝(sibling) 규격"까지 같이 풀어서 서로 안 깨지게 하는
   로직이 있었다. 근데 사용자가 실제로 겪어보니(크린슐라가 0.6×1.2에만 동일가로
   걸려있는데 0.9×1.8까지 같이 깎이는 문제) — 두 규격이 같은 마진을 쓰는 한 이건
   피할 수 없는 결과였다("마진 공유"의 근본적 한계). 그래서 2026-09-08에 마진
   필드 자체를 규격별로 완전히 독립시켰다(_getMarginId 참고) — 이제 sibling을
   고려할 필요가 아예 없어져서, 다시 단순한 "내 등급만" 로직으로 되돌린다. */
window.autoMatchCompetitorPriceGeneric = async function(tabId) {
  if (window.currentUser?.role !== 'admin') return;
  const gradeId = _subtabState[tabId];
  const grade   = _gradesOf(tabId).find(g => g.id === gradeId);
  if (!grade) return;
  const rows = _rowsOf(tabId, grade);

  await loadCompPrices(tabId, gradeId);
  const excluded = (typeof _compExcluded === 'function') ? await _compExcluded(tabId, gradeId) : [false, false, false];
  // 제조업체 등 "동일가로만" 맞출 업체 플래그(2026-09-04, comp{n}_match_only 참고)
  const matchOnly = (typeof _compMatchOnly === 'function') ? await _compMatchOnly(tabId, gradeId) : [false, false, false];

  const isFr = tabId === 'fr';
  const priceForGrade = (g, cost, m, t) => isFr
    ? (calcFrSheetRow(cost, m, g.area)?.realPrice ?? 0)
    : Math.ceil(Math.round((cost + m) * (g.tFactor ?? t) * g.area * 1.1) / 100) * 100;
  const priceFor = (cost, m, t) => priceForGrade(grade, cost, m, t);

  // 목표가에 맞는 마진을 정수로 하나씩 찾는다(=최대한 손해를 덜 보는 선에서 목표가 달성)
  function solveMargin(g, cost, t, cappedPrice) {
    let m = isFr
      ? Math.round(cappedPrice / 1.1 - Math.round(cost * g.area))
      : Math.round(cappedPrice / ((g.tFactor ?? t) * g.area * 1.1) - cost);
    let guard = 0;
    while (priceForGrade(g, cost, m, t) > cappedPrice && guard < 200) { m--; guard++; }
    guard = 0;
    while (priceForGrade(g, cost, m + 1, t) <= cappedPrice && guard < 200) { m++; guard++; }
    return m;
  }
  // 특정 (탭,등급,두께)의 경쟁가 기준 목표가 계산 — 없으면 null. match는 comp{n}별
  // "동일가로만" 플래그(2026-09-04) — 업체별로 목표가를 따로 구해서 그중 가장 낮은 걸 쓰고,
  // 그 winner(raw가·matchOnly 여부)도 같이 돌려준다 — 나중에 오버라이드 판단에 필요.
  function targetFor(gId, t, excl, match) {
    const comp = window._compEffectiveRow?.(tabId, gId, t) ?? window._compCache?.[tabId]?.[gId]?.[t] ?? {};
    const raw = [comp.comp1_price, comp.comp2_price, comp.comp3_price];
    const activeIdx = [0, 1, 2].filter(i => !excl[i] && raw[i] != null && raw[i] > 0);
    if (!activeIdx.length) return { cappedPrice: null, winner: null };
    const candidates = activeIdx.map(i => ({
      raw: raw[i], matchOnly: match[i], target: _competitorTargetForSlot(raw[i], match[i]),
    }));
    candidates.sort((a, b) => a.target - b.target);
    const winner = candidates[0];
    return { cappedPrice: winner.target, winner };
  }

  let applied = 0, skippedNoCost = 0, skippedNoComp = 0, skippedBadTarget = 0, overridden = 0;

  rows.forEach(t => {
    const costId = _getCostId(tabId, grade, t);
    const cost   = costId ? fieldVal(costId) : 0;
    const overrideField = document.getElementById(_getOverrideId(tabId, grade, t));
    if (!cost) { skippedNoCost++; return; }

    const own = targetFor(gradeId, t, excluded, matchOnly);

    if (own.cappedPrice == null) {
      if (tabId === 'pf') _restorePfBaseRow(grade, t);
      // 다른 제품은 비교할 경쟁가가 없으면 기존 값을 유지한다.
      skippedNoComp++;
      return;
    }
    if (own.cappedPrice <= 0) { skippedBadTarget++; if (overrideField) overrideField.value = ''; return; }

    const margin = solveMargin(grade, cost, t, own.cappedPrice);

    const marginId = _getMarginId(tabId, grade, t);
    const field = marginId ? document.getElementById(marginId) : null;
    if (field) { field.value = margin; applied++; }

    // 정수 마진 특성상 목표가를 정확히 못 맞추는 경우(2026-09-04 발견) — 마진 대신
    // 가격 자체를 강제 고정(아이소핑크와 동일한 로직).
    if (overrideField) {
      if (own.winner?.matchOnly) {
        const achieved = priceForGrade(grade, cost, margin, t);
        if (achieved !== own.winner.raw) { overrideField.value = own.winner.raw; overridden++; }
        else { overrideField.value = ''; }
      } else {
        overrideField.value = '';
      }
    }
  });

  // 두께 역전 보정 — 두께가 클수록 가격이 같거나 비싸야 정상인데, 특정 두께만 경쟁사에
  // 맞춰 낮추다 보면 그보다 얇은 두께가 오히려 더 비싸지는 역전이 생길 수 있다(2026-09-02,
  // 사용자 지적). 두꺼운 쪽부터 내려오면서 얇은 쪽이 더 비싸면 얇은 쪽 마진만 낮춰서 맞춘다
  // (방금 경쟁사에 맞춘 두꺼운 쪽 가격은 건드리지 않음). 지금 보고 있는 탭·등급 기준만.
  // 2026-09-02(2차): "얇은 쪽 <= 두꺼운 쪽"까지만 허용했더니 100원 단위 반올림 때문에
  // 두 두께가 정확히 같은 가격으로 붙는 경우가 자주 생겨서(모음전 옵션 엑셀에 옵션가 0으로
  // 중복 표시됨, 사용자 발견) — 얇은 쪽이 최소 100원(이 시스템 최소 가격 단위)은 더 싸도록
  // 엄격하게 바꿈.
  const MIN_STEP = 100;
  let cascadeFixed = 0;
  let ceiling = null;
  [...rows].sort((a, b) => b - a).forEach(t => {
    const costId = _getCostId(tabId, grade, t);
    const cost   = costId ? fieldVal(costId) : 0;
    if (!cost) return; // 원가 없는 두께는 체인에서 그냥 건너뜀(끊지 않음)
    // 가격이 오버라이드된 행(2026-09-04)은 마진을 건드려도 실제 표시가는 그대로라
    // 마진 조정은 건너뛰고, 이 행의 실제가(오버라이드값)를 다음 두께 비교 기준으로만 쓴다.
    const overrideField = document.getElementById(_getOverrideId(tabId, grade, t));
    const overrideVal = overrideField && overrideField.value.trim() !== '' ? parseFloat(overrideField.value) : null;
    const marginId = _getMarginId(tabId, grade, t);
    const field = marginId ? document.getElementById(marginId) : null;
    let margin = (field && field.value.trim() !== '') ? parseFloat(field.value) : _getMarginFallback(tabId, grade, t);
    let price  = overrideVal ?? priceFor(cost, margin, t);
    // PF의 경쟁 없는 두께는 기본 마진을 유지한다(역전 보정으로 깎지 않음, 2026-09-10) —
    // 다만 이 행의 가격은 여전히 다음(더 얇은) 두께 비교의 기준(ceiling)으로는 계속
    // 써야 한다. 예전엔 여기서 ceiling을 null로 끊어버려서, 경쟁가 없는 두꺼운 구간이
    // 통째로 체인에서 빠지는 바람에 그 밑(더 얇은, 경쟁사 매칭된) 두께가 오히려 더
    // 비싸지는 역전을 못 잡는 문제가 있었다(130T가 54,800원인데 경쟁가 없는 140T가
    // 옛 마진 그대로 53,600원이 되는 식, 사용자 발견).
    const isPfNoComp = tabId === 'pf' && targetFor(gradeId, t, excluded, matchOnly).cappedPrice == null;
    if (!overrideVal && !isPfNoComp && ceiling != null && price > ceiling - MIN_STEP) {
      const target = ceiling - MIN_STEP;
      let m = margin, guard = 0;
      while (priceFor(cost, m, t) > target && guard < 200) { m--; guard++; }
      guard = 0;
      while (priceFor(cost, m + 1, t) <= target && guard < 200) { m++; guard++; }
      if (field) { field.value = m; cascadeFixed++; }
      margin = m;
      price  = priceFor(cost, margin, t);
    }
    ceiling = price;
  });

  const recalcFn = { isopink: window.recalcIsopink, bead: recalcBead, pu: recalcPu, pf: recalcPf, fr: recalcFr }[tabId];
  recalcFn?.();

  const parts = [`${applied}개 두께 마진 자동 조정`];
  if (overridden)        parts.push(`동일가 맞춤 중 가격 직접 고정 ${overridden}건(표에 파란색으로 표시)`);
  if (cascadeFixed)      parts.push(`두께 역전 ${cascadeFixed}건 추가 보정`);
  if (skippedNoComp)     parts.push(`경쟁가 미입력 ${skippedNoComp}건 제외`);
  if (skippedNoCost)     parts.push(`원가 미입력 ${skippedNoCost}건 제외`);
  if (skippedBadTarget)  parts.push(`목표가 비정상 ${skippedBadTarget}건 제외`);
  if (typeof showToast === 'function') {
    showToast(parts.join(' · ') + ' — 표 확인 후 [저장]을 눌러야 반영됩니다.', applied ? 'success' : 'warning');
  }
};

// PF 공통 기본 마진은 경쟁가로 역산된 규격별 마진과 별도로 저장한다.
// 2026-09-10: 이 기능을 막 도입했을 때 pf_base_* 필드가 DB에 하나도 없는 상태라
// (마이그레이션 대상이던 옛 공유 필드 pf_m_{mk}_t{T}도 9/8 분리 이후 저장 때마다
// 같이 빠져서 이미 사라진 뒤였음) "경쟁사 최저가 맞춤"이 PF에서 전부 막혀버렸다 —
// 마진 편집에서 값을 명시적으로 저장한 적 없으면 기존 PF 기본표(PF_FB, 모달
// placeholder와 동일한 값)로 조용히 대체해서 막히지 않게 한다. 관리자가 마진
// 편집에서 직접 값을 입력해두면 그 값이 우선한다.
function _pfBaseMargin(grade, t) {
  const el = document.getElementById(`pf_base_${grade.mk}_t${t}`);
  if (el && el.value.trim() !== '' && Number.isFinite(Number(el.value))) return Number(el.value);
  return PF_FB[grade.mk]?.[t] ?? 35;
}
function _restorePfBaseRow(grade, t) {
  const base = _pfBaseMargin(grade, t);
  if (base == null) return;
  const margin = document.getElementById(_getMarginId('pf', grade, t));
  const override = document.getElementById(_getOverrideId('pf', grade, t));
  if (margin) margin.value = base;
  if (override) override.value = '';
}
window.restorePfBaseMargins = async function(gradeId) {
  for (const grade of PF_GRADES.filter(g => !gradeId || g.id === gradeId)) {
    await loadCompPrices('pf', grade.id);
    if (!window._compCache?.pf?.[grade.id]) continue;
    const excluded = await _compExcluded('pf', grade.id);
    for (const t of PF_ROWS) {
      const comp = window._compEffectiveRow?.('pf', grade.id, t) ?? window._compCache.pf[grade.id][t] ?? {};
      if (![0,1,2].some(i => !excluded[i] && comp[`comp${i+1}_price`] > 0)) _restorePfBaseRow(grade, t);
    }
  }
  recalcPf();
};

/* 버튼 onclick 하나로 전체 탭 처리 */
window.autoMatchCompetitorPrice = function() {
  const tabId = window._activePricingTab || 'isopink';
  window.autoMatchCompetitorPriceGeneric(tabId);
};

/* ── 아이소핑크 1호/특호 가격역전 확인·보정 ──────────────────────────────
   2026-09-08: 특호(Ⅱ-B-2)는 1호(Ⅱ-A)보다 높은 등급이라 같은 두께에서 항상 더
   비싸야 정상인데, 겹치는 30T~300T 구간에서 원가/마진을 따로 조정하다 보면
   역전(1호가 특호보다 비싸짐)될 수 있다. 비드법/PU/PF 가격역전 보정과 동일한
   방식으로 1호 마진을 낮춰서 맞춘다(특호는 안 건드림). */
function _isopinkRealPrice(grade, t) {
  // "동일가로만 맞춤" 오버라이드가 걸려있으면 그게 진짜 표시가 — 다른 가격역전
  // 보정 헬퍼(_beadRealPrice 등)와 동일한 이유.
  const overrideEl = document.getElementById(_getOverrideId('isopink', grade, t));
  const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
  if (overrideVal) return overrideVal;
  const costId = _getCostId('isopink', grade, t);
  const cost   = costId ? fieldVal(costId) : 0;
  const margin = _getMargin('isopink', grade, t);
  if (!cost) return null;
  return calcSheetRow(cost, margin, t, grade.area).realPrice;
}
// 빈 두께의 1호 판매가를 특호 × (1 - 할인율)로 맞춘다. 실제 경쟁가가 있는 1호는 보존.
// 정수 마진/100원 올림으로 정확한 차액을 못 만드는 경우 기존 판매가 고정 필드를 사용.
window.alignIsopinkGradeGap = async function() {
  if (window.currentUser?.role !== 'admin') return;
  const rate = Number(document.getElementById('isopinkGradeGapRate')?.value);
  const toast = (message, type = 'warning') => window.showToast?.(message, type);
  if (!Number.isInteger(rate) || rate < 1 || rate > 5) return toast('할인율을 1~5% 중에서 선택해주세요.');
  await loadCompPrices('isopink', '1ho');
  const compRows = window._compCache?.isopink?.['1ho'];
  if (!compRows) return toast('1호 경쟁가를 불러오지 못했습니다. 다시 시도해주세요.');
  const one = ISOPINK_GRADES.find(g => g.id === '1ho');
  const special = ISOPINK_GRADES.find(g => g.id === 'isopink');
  const changes = new Map();
  let protectedCount = 0, skipped = 0;
  for (const t of special.rows) {
    const comp = compRows[t] || {};
    if ([comp.comp1_price, comp.comp2_price, comp.comp3_price].some(p => p > 0)) {
      protectedCount++;
      continue;
    }
    const cost = fieldVal(_getCostId('isopink', one, t));
    const base = _isopinkRealPrice(special, t);
    const marginEl = document.getElementById(_getMarginId('isopink', one, t));
    const overrideEl = document.getElementById(_getOverrideId('isopink', one, t));
    const target = Math.round(base * (1 - rate / 100) / 100) * 100;
    if (!(cost > 0) || !Number.isFinite(base) || target <= 0 || target >= base || !marginEl || !overrideEl) {
      skipped++;
      continue;
    }
    if (_isopinkRealPrice(one, t) === target) continue;
    const margin = Math.round(target / (t * one.area * 1.1) - cost);
    const override = calcSheetRow(cost, margin, t, one.area).realPrice === target ? '' : target;
    changes.set(t, { target, margin, override, marginEl, overrideEl });
  }
  // 입력을 바꾸기 전에 전체 두께 순서를 검사한다. 기존 문제를 악화시키는 변경도 중단.
  let previous = null;
  for (const t of [...one.rows].sort((a, b) => a - b)) {
    const old = _isopinkRealPrice(one, t);
    const next = changes.get(t)?.target ?? old;
    if (!Number.isFinite(next)) continue;
    if (previous && (changes.has(t) || changes.has(previous.t))) {
      const oldStep = old - previous.old;
      const newStep = next - previous.next;
      if (newStep < 100 && (!Number.isFinite(oldStep) || newStep < oldStep)) {
        return toast(`${previous.t}T·${t}T에서 두께별 가격 간격이 좁아지거나 역전됩니다. 할인율 또는 기준 가격을 조정해주세요. 변경하지 않았습니다.`);
      }
    }
    previous = { t, old, next };
  }
  changes.forEach(({ marginEl, overrideEl, margin, override }) => {
    marginEl.value = margin;
    overrideEl.value = override;
  });
  window.recalcIsopink?.();
  toast(`특호 대비 1호 ${rate}% 할인: ${changes.size}개 조정 · 1호 경쟁가 유지 ${protectedCount}개 · 계산 불가 ${skipped}개 — 표 확인 후 저장해주세요.`, changes.size ? 'success' : 'warning');
};

// 2026-09-10: fixIsopinkGradePriceOrder("1호·특호 가격역전 보정")와
// smoothMarginByCompAnchors("마진 보간")는 alignIsopinkGradeGap("1호·특호 비율
// 맞춤")으로 대체되어 더 이상 어떤 버튼에서도 호출되지 않는다 — 삭제(죽은 코드
// 정리). 특히 smoothMarginByCompAnchors는 앵커 바깥쪽 구간을 잘못 평평하게
// 밀어버리는 사고를 낸 적이 있어(220T 앵커로 230T~300T 전체를 잘못된 값으로
// 덮어씀), 대체된 지금 시점에 정리해두는 게 맞다.

/* 비드법 검증 전용: 종끼리는 비교하지 않고 각 종 안에서 1호 > 2호 > 3호 확인. */
function _checkBeadHoPrices() {
  const groups = [{ name:'1종', ids:['iiib','iia2','ia2'] }, { name:'2종', ids:['iiia2','iia1','ia1'] }];
  const issues = [];
  let passed = 0, incomplete = 0;
  for (const group of groups) {
    const grades = group.ids.map(id => BEAD_GRADES.find(g => g.id === id));
    for (const t of BEAD_ROWS) {
      const prices = grades.map(g => _beadRealPrice(g, t));
      const valid = prices.map(p => Number.isFinite(p) && p > 0);
      const problems = [];
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        if (valid[i] && valid[j] && prices[i] <= prices[j]) {
          problems.push(`${i+1}호·${j+1}호 ${prices[i] === prices[j] ? '동일가' : '역전'}`);
        }
      }
      if (!valid.every(Boolean)) {
        incomplete++;
        problems.push('가격 확인 불가: ' + valid.map((v,i) => v ? null : (i+1)+'호').filter(Boolean).join(', '));
      }
      if (problems.length) issues.push({ group:group.name, t, prices, problems });
      else passed++;
    }
  }
  return { issues, passed, incomplete };
}
/* ── 검증 결과 팝업 공통 셸 ──────────────────────────────────────────
   두께 역전/호수별/브랜드 가격 검증이 전부 이 구조를 쓴다 — 스토어 가격검사
   팝업(pricing-check-test.js)과 같은 pim-/pv- 톤으로 맞췄다(2026-09-15).
   값은 절대 안 건드리고 결과만 보여주는 읽기 전용 팝업의 공통 뼈대.
   badges: [{text, variant:'good'|'low'|'mid'|'neutral'}, ...] — 정상/문제 건수 등
   각 검증 함수가 자기 의미(부분집합 vs 별개 집계)에 맞게 직접 구성한다. */
function _openVerifyDialog({ id, title, hint, badges, headers, rows, emptyMessage }) {
  document.getElementById(id)?.remove();
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.className = 'pv-dialog';
  const badgeHtml = badges.map(b => `<span class="pricing-rate-badge ${b.variant}">${b.text}</span>`).join('');
  const headHtml = headers.map(h => `<th${h.left ? ' class="pv-td-left"' : ''}>${h.label}</th>`).join('');
  dialog.innerHTML = `<div class="pricing-input-modal-header">
      <div class="pim-header-left">
        <span class="pim-title"><i class="fa-solid fa-scale-balanced"></i> ${title}</span>
        <span class="pim-sub">읽기 전용 · 가격 변경 없음</span>
      </div>
      <button type="button" class="pim-close-btn" data-close><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="pv-body">
      <div class="pv-hint"><i class="fa-solid fa-circle-info"></i><span>${hint}</span></div>
      <div class="pv-summary">${badgeHtml}</div>
      ${rows ? `<div class="pv-table"><table><thead><tr>${headHtml}</tr></thead><tbody>${rows}</tbody></table></div>`
             : `<p class="pricing-empty-msg"><i class="fa-solid fa-circle-check"></i> ${emptyMessage}</p>`}
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove(), { once:true });
  dialog.showModal();
}
window.checkBeadHoPriceOrder = function() {
  const { issues, passed, incomplete } = _checkBeadHoPrices();
  const priceText = p => Number.isFinite(p) && p > 0 ? p.toLocaleString('ko-KR')+'원' : '—';
  const rows = issues.map(row => `<tr><td class="pv-td-left">${row.group}</td><td>${row.t}T</td>${row.prices.map(p => `<td>${priceText(p)}</td>`).join('')}<td class="pv-td-left pv-issue-text">${row.problems.join('<br>')}</td></tr>`).join('');
  _openVerifyDialog({
    id: 'beadHoPriceCheck', title: '비드법 호수별 가격 검증',
    hint: '같은 종·같은 두께 기준: <b>1호 &gt; 2호 &gt; 3호</b>가 정상입니다.',
    badges: [
      { text: `정상 ${passed}개`, variant: 'good' },
      { text: `확인 필요 ${issues.length}개${incomplete ? ` (불가 ${incomplete}개 포함)` : ''}`, variant: issues.length ? 'low' : 'neutral' },
    ],
    headers: [{ label:'종', left:true }, { label:'두께' }, { label:'1호' }, { label:'2호' }, { label:'3호' }, { label:'확인 사항', left:true }],
    rows: issues.length ? rows : null,
    emptyMessage: '모든 두께에서 1호 > 2호 > 3호 순서가 정상입니다.',
  });
};

/* 경질우레탄 검증 전용: 두 등급의 공통 두께에서 2종1호 > 2종2호 확인. */
function _checkPuHoPrices() {
  const g1 = PU_GRADES.find(g => g.id === 'iiia');
  const g2 = PU_GRADES.find(g => g.id === 'iia');
  const issues = [];
  let passed = 0, incomplete = 0;
  const thicknesses = g1.rows.filter(t => g2.rows.includes(t));
  for (const t of thicknesses) {
    const prices = [_puRealPrice(g1, t), _puRealPrice(g2, t)];
    const valid = prices.map(p => Number.isFinite(p) && p > 0);
    if (!valid.every(Boolean)) {
      incomplete++;
      issues.push({ t, prices, reason:'가격 확인 불가: ' + valid.map((v,i) => v ? null : '2종'+(i+1)+'호').filter(Boolean).join(', ') });
    } else if (prices[0] <= prices[1]) {
      issues.push({ t, prices, reason:prices[0] === prices[1] ? '동일가' : '가격역전' });
    } else passed++;
  }
  return { issues, passed, incomplete };
}
window.checkPuHoPriceOrder = function() {
  const { issues, passed, incomplete } = _checkPuHoPrices();
  const priceText = p => Number.isFinite(p) && p > 0 ? p.toLocaleString('ko-KR')+'원' : '—';
  const rows = issues.map(row => `<tr><td class="pv-td-left">${row.t}T</td>${row.prices.map(p => `<td>${priceText(p)}</td>`).join('')}<td class="pv-td-left pv-issue-text">${row.reason}</td></tr>`).join('');
  _openVerifyDialog({
    id: 'puHoPriceCheck', title: '경질우레탄 호수별 가격 검증',
    hint: '공통 두께 기준: <b>2종1호 &gt; 2종2호</b>가 정상입니다.',
    badges: [
      { text: `정상 ${passed}개`, variant: 'good' },
      { text: `확인 필요 ${issues.length}개${incomplete ? ` (불가 ${incomplete}개 포함)` : ''}`, variant: issues.length ? 'low' : 'neutral' },
    ],
    headers: [{ label:'두께', left:true }, { label:'2종1호' }, { label:'2종2호' }, { label:'확인 사항', left:true }],
    rows: issues.length ? rows : null,
    emptyMessage: '모든 공통 두께에서 2종1호 > 2종2호 순서가 정상입니다.',
  });
};

/* PF 검증 전용. 대형 판 면적이 브랜드마다 달라 판매가/면적으로 비교한다. */
// 2026-09-10: 처음엔 ㎡당 단가(가격÷면적)로 비교했는데, 수입산 "대형"(1×1.2m,
// 1.2㎡)이 LX/국내산 "대형"(1.2×2.0m, 2.4㎡)보다 물리적으로 절반 크기라 ㎡로
// 나누면 실제로는 정상 순서(LX 51,500 > 국내산 39,000 > 수입산 19,900원, 시트
// 가격 그대로 비교하면 역전 아님)인데도 역전으로 잘못 떴다(사용자 발견 — "이런
// 가격은 없다"). 예전 자동보정 버튼도 항상 시트 가격 그대로 비교했으니, 그
// 기준으로 되돌린다 — ㎡ 환산 없이 규격(소·대)별로 실제 판매가만 직접 비교.
function _checkPfBrandPrices() {
  const groups = [{ name:'심재 준불연', ids:['lxo','kdo','imo'] }, { name:'준불연', ids:['lxi','kdi','imi'] }];
  const brands = ['LX','국내산','수입산'];
  const issues = [];
  let passed = 0, incomplete = 0;
  for (const group of groups) for (const size of ['s','l']) {
    const grades = group.ids.map(id => PF_GRADES.find(g => g.id === id+'_'+size));
    for (const t of PF_ROWS) {
      const prices = grades.map(g => {
        if (!g) return null;
        const price = _pfRealPrice(g, t);
        return Number.isFinite(price) && price > 0 ? price : null;
      });
      const valid = prices.map(p => Number.isFinite(p) && p > 0);
      const problems = [];
      for (let i = 0; i < 3; i++) for (let j = i+1; j < 3; j++) {
        if (valid[i] && valid[j] && prices[i] <= prices[j] + 1e-8) {
          problems.push(brands[i]+'·'+brands[j]+' '+(Math.abs(prices[i]-prices[j]) < 1e-8 ? '동일가' : '가격역전'));
        }
      }
      if (!valid.every(Boolean)) {
        incomplete++;
        problems.push('가격 확인 불가: '+brands.filter((_,i) => !valid[i]).join(', '));
      }
      if (problems.length) issues.push({ group:group.name+' '+(size === 's' ? '소형' : '대형'), t, prices, problems });
      else passed++;
    }
  }
  return { issues, passed, incomplete };
}
window.checkPfBrandPriceOrder = function() {
  const { issues, passed, incomplete } = _checkPfBrandPrices();
  const priceText = p => Number.isFinite(p) && p > 0 ? Math.round(p).toLocaleString('ko-KR') : '—';
  const rows = issues.map(row => `<tr><td class="pv-td-left">${row.group}</td><td>${row.t}T</td>${row.prices.map(p => `<td>${priceText(p)}</td>`).join('')}<td class="pv-td-left pv-issue-text">${row.problems.join('<br>')}</td></tr>`).join('');
  _openVerifyDialog({
    id: 'pfBrandPriceCheck', title: 'PF보드 브랜드 가격 검증',
    hint: '같은 종류·규격(소·대)·두께별 실제 판매가(시트 가격) 기준: <b>LX &gt; 국내산 &gt; 수입산</b>이 정상입니다. 규격별 물리적 크기가 달라도 표시된 시트 가격 그대로 비교합니다.',
    badges: [
      { text: `정상 ${passed}개`, variant: 'good' },
      { text: `확인 필요 ${issues.length}개${incomplete ? ` (불가 ${incomplete}개 포함)` : ''}`, variant: issues.length ? 'low' : 'neutral' },
    ],
    headers: [{ label:'종류·규격', left:true }, { label:'두께' }, { label:'LX (원)' }, { label:'국내산 (원)' }, { label:'수입산 (원)' }, { label:'확인 사항', left:true }],
    rows: issues.length ? rows : null,
    emptyMessage: '모든 비교 구간에서 LX > 국내산 > 수입산 순서가 정상입니다.',
  });
};

/* ── 두께 역전 검증(전 제품 공통) ──────────────────────────────────────────
   2026-09-10: 각 등급 안에서 "두께가 두꺼울수록 가격이 비싸야 정상"인데, 경쟁사
   매칭이 일부 두께만 걸려서 그 위 두께가 오히려 더 싸지는 역전이 생길 수 있다
   (수동으로 마진을 맞춘 뒤 빠진 곳이 없는지 확인하려는 용도, 사용자 요청). 값은
   절대 안 건드리고 위반 구간만 다이얼로그로 보여준다. */
function _gradeRealPriceForCheck(tabId, grade, t) {
  if (tabId === 'isopink') return _isopinkRealPrice(grade, t);
  if (tabId === 'bead')    return _beadRealPrice(grade, t);
  if (tabId === 'pu')      return _puRealPrice(grade, t);
  if (tabId === 'pf')      return _pfRealPrice(grade, t);
  if (tabId === 'fr') {
    const ov = document.getElementById(_getOverrideId('fr', grade, t));
    const ovVal = ov && ov.value.trim() !== '' ? parseFloat(ov.value) : null;
    return ovVal || _frRealPriceById(grade, t);
  }
  return null;
}
function _gradeLabelForCheck(tabId, grade) {
  if (tabId === 'isopink') return grade.sub;
  if (tabId === 'bead')    return `${grade.label} ${grade.sub}`;
  if (tabId === 'pu')      return `${grade.label} ${grade.sub2 || grade.sub1}`;
  if (tabId === 'pf')      return `${grade.pfCat} ${grade.pfGrade} ${grade.areaLabel}`;
  if (tabId === 'fr')      return `${grade.sub1} ${grade.sub2}`;
  return grade.id;
}
function _checkThicknessOrder(tabId) {
  const issues = [];
  let passed = 0, incomplete = 0;
  for (const grade of _gradesOf(tabId)) {
    const rows = (_rowsOf(tabId, grade) || []).slice().sort((a, b) => a - b);
    let prev = null; // { t, price }
    for (const t of rows) {
      const price = _gradeRealPriceForCheck(tabId, grade, t);
      if (!(Number.isFinite(price) && price > 0)) { incomplete++; continue; } // 가격 없는 두께는 건너뜀(체인은 유지)
      if (prev) {
        if (price <= prev.price) {
          issues.push({
            grade: _gradeLabelForCheck(tabId, grade),
            from: prev.t, to: t, fromPrice: prev.price, toPrice: price,
            kind: price === prev.price ? '동일가' : '역전',
          });
        } else passed++;
      }
      prev = { t, price };
    }
  }
  return { issues, passed, incomplete };
}
window.checkThicknessPriceOrder = function(tabId) {
  const names = { isopink:'아이소핑크', bead:'비드법', pu:'경질우레탄', pf:'PF보드', fr:'불연단열재' };
  const { issues, passed, incomplete } = _checkThicknessOrder(tabId);
  const priceText = p => Number.isFinite(p) && p > 0 ? p.toLocaleString('ko-KR') + '원' : '—';
  const rows = issues.map(r => `<tr><td class="pv-td-left">${r.grade}</td><td>${r.from}T→${r.to}T</td><td>${priceText(r.fromPrice)}</td><td>${priceText(r.toPrice)}</td><td class="pv-td-left pv-issue-text">${r.to}T가 ${r.from}T보다 ${r.kind === '동일가' ? '가격이 같음' : '더 쌈'}</td></tr>`).join('');
  const badges = [
    { text: `정상 ${passed}구간`, variant: 'good' },
    { text: `확인 필요 ${issues.length}구간`, variant: issues.length ? 'low' : 'neutral' },
  ];
  if (incomplete) badges.push({ text: `가격 확인 불가 ${incomplete}건`, variant: 'mid' });
  _openVerifyDialog({
    id: 'thicknessPriceCheck', title: `${names[tabId] || tabId} 두께별 가격 역전 검증`,
    hint: '같은 등급 안에서 <b>두께가 두꺼울수록 가격이 비싸야</b> 정상입니다.',
    badges,
    headers: [{ label:'등급', left:true }, { label:'구간' }, { label:'얇은쪽' }, { label:'두꺼운쪽' }, { label:'확인 사항', left:true }],
    rows: issues.length ? rows : null,
    emptyMessage: '모든 등급에서 두께가 두꺼워질수록 가격이 정상적으로 올라갑니다.',
  });
};

/* ═══════════════════════════════════════
   공통 엔진 — 아이소핑크 / 비드법 / 경질우레탄 / PF보드
═══════════════════════════════════════ */

/* ── 아이소핑크 등급(1호/특호) 정의 ─────────────────
   2026-09-08: 1호(전 두께 10~300T) 신설 — 특호(30~300T)와 다른 grade.id를 쓰되, 특호는
   grade.id='isopink'를 그대로 재사용한다(경쟁사가/하이라이트 DB에 이미 이 값으로 저장된
   데이터가 있어서 마이그레이션 없이 그대로 이어받기 위함). area:1인 이유는 아이소핑크
   원가가 원/m²가 아니라 원/mm 단위라, calcSheetRow(cost,margin,t,area)에서 area=1로 두면
   기존 _isoCalcRow의 t*cost*1.1 공식과 결과가 정확히 같아지기 때문(수식 검증 완료). */
const ISOPINK_GRADES = [
  { id:'1ho',    label:'Ⅱ-A',   sub:'1호', colorClass:'grade1',  rows: ISOPINK_ROWS, area:1 },
  { id:'isopink',label:'Ⅱ-B-2', sub:'특호', colorClass:'special', rows: ISOPINK_ROWS.filter(t => t >= 30), area:1 },
];
window.ISOPINK_GRADES = ISOPINK_GRADES;

/* ── 탭별 설정 레지스트리 ─────────────────
   각 상품 탭의 현재 선택 등급 ID를 보관.
   새 상품 추가 시 여기에만 항목 추가하면 됨. */
const _subtabState = { isopink: '1ho', bead: 'ia1', pu: 'ic', pf: 'lxo_s', fr: 'fr_bul' };
window._subtabState = _subtabState; // pricing-competitor.js 연동용

/* ── 상품별 grade 목록 조회 ── */
function _gradesOf(tabId) {
  if (tabId === 'isopink') return ISOPINK_GRADES;
  if (tabId === 'bead') return BEAD_GRADES;
  if (tabId === 'pu')   return PU_GRADES;
  if (tabId === 'pf')   return PF_GRADES;
  if (tabId === 'fr')   return FR_GRADES;
  return [];
}

/* ── 상품별 두께 목록 조회 ── */
function _rowsOf(tabId, grade) {
  if (tabId === 'isopink') return grade.rows;
  if (tabId === 'bead') return grade?.rows || BEAD_ROWS; // 준불연(ib_*)은 50T부터(BEAD_JUN_ROWS)
  if (tabId === 'pu')   return grade.rows;
  if (tabId === 'pf')   return PF_ROWS;
  if (tabId === 'fr')   return grade.rows;
  return [];
}

/* ── 원가 field ID 조회 ──
   2026-09-08: 특호(grade.id==='isopink')는 두께 구간·필드 id가 예전 그대로(cost_900_1800_
   mid/thick) — 1호는 10~25T는 특호가 안 쓰던 thin1/thin2를 같이 쓰고, 특호와 겹치는
   30T~180T/185T+ 구간만 독립 필드(cost_900_1800_1ho_mid/thick)를 쓴다. */
function _getCostId(tabId, grade, t) {
  if (tabId === 'isopink') {
    if (grade.id === '1ho') {
      if (t <= 15) return 'cost_900_1800_thin1';
      if (t <= 25) return 'cost_900_1800_thin2';
      if (t <= 40) return 'cost_900_1800_1ho_s30'; // 30T~40T (2026-10-12 새 구간)
      return t <= 180 ? 'cost_900_1800_1ho_mid' : 'cost_900_1800_1ho_thick'; // 50T~180T / 185T+
    }
    if (t <= 40) return 'cost_900_1800_s30'; // 특호 30T~40T (2026-10-12 새 구간)
    return t <= 180 ? 'cost_900_1800_mid' : 'cost_900_1800_thick'; // 50T~180T / 185T+
  }
  if (tabId === 'bead') {
    return (grade.id === 'ib_09' || grade.id === 'ib_06') ? 'bead_cost_ib' : `bead_cost_${grade.id}`;
  }
  if (tabId === 'pu') {
    const band = grade.costBands?.find(b => t >= b.min && t <= b.max);
    return band ? band.costId : null;
  }
  if (tabId === 'pf') return grade.costId;
  if (tabId === 'fr') return `fr_cost_${grade.id}_t${t}`;
  return null;
}

/* ── 마진 field ID 조회 ──
   2026-09-08: 비드법 준불연(ib_09/ib_06)과 PF 소형/대형(mk 단위)이 예전엔 마진을
   공유해서 한쪽을 경쟁사에 맞추면 반대쪽까지 끌려가는 문제가 있었다(크린슐라가
   0.6×1.2에만 동일가로 걸려있는데 0.9×1.8까지 깎이는 걸 사용자가 발견 — "마진을
   공유하는 한 피할 수 없는 결과"임을 확인하고 분리 결정). 이제 둘 다 grade.id
   기준으로 완전히 독립된 필드를 쓴다 — 대신 "마진 편집" 모달에서는 여전히 하나로
   보여주고 입력하면 양쪽에 같은 값을 채워넣는다(_modalFieldTargets 참고, 대부분
   같은 마진을 쓸 거라는 사용자 판단). */
function _getMarginId(tabId, grade, t) {
  if (tabId === 'isopink') {
    if (grade.id === '1ho') return t < 30 ? `margin_iso_t${t}` : `margin_iso_1ho_t${t}`;
    return `margin_iso_t${t}`; // 특호, 항상 t>=30
  }
  if (tabId === 'bead') {
    const tKey = Math.min(300, Math.max(10, Math.round(t / 10) * 10));
    if (grade.id === 'ib_09' || grade.id === 'ib_06') return `bead_mj_${grade.id}_t${tKey}`;
    return `${grade.marginKey}_t${tKey}`;
  }
  if (tabId === 'pu')  return `pu_m_${grade.id}_t${t}`;
  if (tabId === 'pf')  return `pf_m_${grade.id}_t${t}`;
  if (tabId === 'fr')  return `fr_m_${grade.id}_t${t}`;
  return null;
}

/* ── 마진 기본값 조회 ── */
function _getMarginFallback(tabId, grade, t) {
  if (tabId === 'isopink') return ISO_MARGIN_DEFS[t] ?? 55;
  if (tabId === 'bead') return BEAD_MARGIN_FALLBACK[_getMarginId('bead', grade, t)] ?? 0;
  if (tabId === 'pu')   return grade.fallback?.[t] ?? 0;
  if (tabId === 'pf')   return PF_FB[grade.mk]?.[t] ?? 35;
  if (tabId === 'fr')   return grade.fallback?.[t] ?? 0;
  return 0;
}

/* ── 마진 값 읽기 (DOM or 이력 데이터) ── */
function _getMargin(tabId, grade, t, src) {
  const id = _getMarginId(tabId, grade, t);
  const fb = _getMarginFallback(tabId, grade, t);
  if (src) return src[id] != null ? parseFloat(src[id]) : fb;
  const el = document.getElementById(id);
  return (el && el.value.trim() !== '') ? parseFloat(el.value) : fb;
}

/* ── 등급별 모음전 상품코드 ──────────────────────────────────────────────
   2026-09-08: 처음엔 "링크를 열어준다"로 만들었는데, 실제 의도는 네이버 상품관리에서
   상품번호로 검색해 들어가는 거라 "클릭하면 저장해둔 상품코드가 클립보드로 바로
   복사된다"가 맞는 동작이었다(사용자 지적). 또한 단품은 두께마다 상품이 따로
   등록되어 있어서(28개 등) 등급 하나에 코드 하나로는 안 맞고, 두께 행마다 따로
   저장해야 한다는 것도 확인함 — 그건 _dpCache(아래, 결과행 "단품" 버튼)가 담당하고,
   여기 등급(품명 셀)에는 "모음전" 코드를 남긴다. 같은 등급에 모음전이 여러 개면
   줄바꿈으로 함께 저장하고 버튼 한 번에 전부 복사한다.
   클릭 = 복사(없으면 admin은 등록 프롬프트), 우클릭 = 이미 있는 코드도 변경. */
let _gradeLinksCache = {};
function _glKey(tabId, gradeId) { return `${tabId}|${gradeId}`; }

/* 모음전 상품이 둘 이상인 품목도 버튼 하나로 한꺼번에 복사할 수 있도록, DB의 text
   한 칸에는 상품코드를 줄바꿈으로 보관한다. 관리자 입력은 줄바꿈/쉼표/공백을 모두
   허용하고 중복 코드는 제거한다. */
function _normalizeProductCodeList(value) {
  return [...new Set(String(value || '').split(/[\s,]+/).map(v => v.trim()).filter(Boolean))].join('\n');
}

async function _loadGradeLinks() {
  if (typeof supabaseClient === 'undefined') return;
  try {
    const { data, error } = await supabaseClient.from('pricing_grade_links').select('tab_id,grade_id,moeum_code');
    if (error) throw error;
    _gradeLinksCache = {};
    (data || []).forEach(r => {
      _gradeLinksCache[_glKey(r.tab_id, r.grade_id)] = _normalizeProductCodeList(r.moeum_code);
    });
  } catch (e) { console.warn('[모음전 코드] 로드 실패', e); }
}

async function _saveGradeLink(tabId, gradeId, code) {
  if (typeof supabaseClient === 'undefined') return;
  const key = _glKey(tabId, gradeId);
  const normalizedCode = _normalizeProductCodeList(code);
  try {
    const { error } = await supabaseClient.from('pricing_grade_links').upsert(
      { tab_id: tabId, grade_id: gradeId, moeum_code: normalizedCode || null },
      { onConflict: 'tab_id,grade_id' }
    );
    if (error) throw error;
    _gradeLinksCache[key] = normalizedCode;
    _rerenderPricingTab(tabId);
    if (typeof showToast === 'function') showToast('저장되었습니다', 'success');
  } catch (e) {
    console.warn('[모음전 코드] 저장 실패', e);
    if (typeof showToast === 'function') showToast('저장 실패 — pricing_grade_links 테이블을 확인해주세요', 'error');
  }
}

/* _recalcTab을 직접 부르지 않고 window.recalcXxx(경쟁사가/하이라이트가 후킹해둔 버전)를
   통해서 다시 그려야 그 컬럼들이 같이 다시 붙는다(직접 부르면 tbody가 갈아끼워지면서
   경쟁사가/하이라이트 컬럼이 사라진 채로 남는다). 모음전 코드·단품 코드 저장 후 공통으로 씀. */
function _rerenderPricingTab(tabId) {
  const recalcKey = { isopink: 'recalcIsopink', bead: 'recalcBead', pu: 'recalcPu', pf: 'recalcPf', fr: 'recalcFr' }[tabId];
  window[recalcKey]?.();
}

async function _copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    const count = String(text).split(/\r?\n/).filter(Boolean).length;
    if (typeof showToast === 'function') {
      showToast(count > 1 ? `상품코드 ${count}개가 복사되었습니다.` : `복사되었습니다 (${text})`, 'success');
    }
    return true;
  } catch (e) {
    console.warn('[클립보드] 복사 실패', e);
    if (typeof showToast === 'function') showToast('클립보드 복사 실패', 'error');
    return false;
  }
}

window.copyGradeCode = function(tabId, gradeId) {
  const code = _gradeLinksCache[_glKey(tabId, gradeId)];
  if (code) { _copyToClipboard(code); return; }
  if (window.currentUser?.role !== 'admin') {
    if (typeof showToast === 'function') showToast('등록된 모음전 코드가 없습니다.', 'warning');
    return;
  }
  window.editGradeLink(tabId, gradeId);
};
window.editGradeLink = function(tabId, gradeId) {
  if (window.currentUser?.role !== 'admin') return;
  const cur  = _gradeLinksCache[_glKey(tabId, gradeId)] || '';
  const code = prompt('모음전 상품코드를 입력하세요. 여러 개는 쉼표 또는 공백으로 구분합니다 (비우면 삭제):', cur.split('\n').join(', '));
  if (code === null) return;
  _saveGradeLink(tabId, gradeId, code.trim());
};

function _gradeLinkButtons(tabId, gradeId) {
  const moeumCount = (_gradeLinksCache[_glKey(tabId, gradeId)] || '').split('\n').filter(Boolean).length;
  const hasMoeum = moeumCount > 0;
  // 2026-09-08: 단품은 두께마다 코드가 따로 있지만, "한 번에 전부 복사"할 거라
  // 모음전과 똑같이 품명 셀 아래 버튼 하나로 둔다(개별 두께 행마다 버튼 X) —
  // 클릭하면 그 등급의 저장된 단품 코드를 전부(두께 큰 순서) 클립보드에 복사,
  // 우클릭하면 일괄 입력 모달(pricing-danpum-code.js)이 뜬다.
  const hasDanpum = typeof window._dpHasAny === 'function' && window._dpHasAny(tabId, gradeId);
  return `<div class="pgl-btns">
    <button type="button" class="pgl-btn${hasDanpum ? '' : ' pgl-empty'}"
      title="${hasDanpum ? '클릭: 단품 코드 전체 복사 / 우클릭: 코드 입력·수정' : '클릭 또는 우클릭: 단품 코드 입력'}"
      onclick="event.stopPropagation();copyAllDanpumCodes('${tabId}','${gradeId}')"
      oncontextmenu="event.preventDefault();event.stopPropagation();openDpBulkModal('${tabId}','${gradeId}')">단품</button>
    <button type="button" class="pgl-btn${hasMoeum ? '' : ' pgl-empty'}"
      title="${hasMoeum ? `클릭: 모음전 코드 ${moeumCount}개 전체 복사 / 우클릭: 코드 변경` : '클릭: 코드 등록'}"
      onclick="event.stopPropagation();copyGradeCode('${tabId}','${gradeId}')"
      oncontextmenu="event.preventDefault();event.stopPropagation();editGradeLink('${tabId}','${gradeId}')">모음전</button>
  </div>`;
}

/* ── name 셀 HTML ── */
function _nameCell(tabId, grade, rowCount) {
  const cls   = grade.colorClass;
  const links = _gradeLinkButtons(tabId, grade.id);
  if (tabId === 'isopink') return `<td rowspan="${rowCount}" class="pricing-name-cell pricing-name-${cls}"><span class="pnc-code">${grade.label}</span><span class="pnc-cat">압출법단열재</span><span class="pnc-grade">${grade.sub}</span>${links}</td>`;
  if (tabId === 'bead') return `<td rowspan="${rowCount}" class="pricing-name-cell bead-name-cell ${cls}"><span class="pnc-code">${grade.label}</span><span class="pnc-cat">비드법단열재</span><span class="pnc-grade">${grade.sub}</span>${links}</td>`;
  if (tabId === 'pu')   return `<td rowspan="${rowCount}" class="pricing-name-cell bead-name-cell ${cls}"><span class="pnc-code">${grade.label}</span><span class="pnc-cat">경질우레탄</span><span class="pnc-grade">${grade.sub2 || grade.sub1}</span>${links}</td>`;
  if (tabId === 'pf')   return `<td rowspan="${rowCount}" class="pricing-name-cell bead-name-cell ${cls}"><span class="pnc-code">${grade.label}</span><span class="pnc-cat">${grade.pfCat}</span><span class="pnc-grade">${grade.pfGrade}</span>${links}</td>`;
  if (tabId === 'fr')   return `<td rowspan="${rowCount}" class="pricing-name-cell bead-name-cell ${cls}"><span class="pnc-code">${grade.label}</span><span class="pnc-cat">${grade.sub1}</span><span class="pnc-grade">${grade.sub2}</span>${links}</td>`;
  return '';
}

/* ── 공통 재계산 엔진 ── */
function _recalcTab(tabId) {
  const tbody = document.getElementById(`${tabId}TableBody`);
  if (!tbody) return;
  const gradeId = _subtabState[tabId];
  const grade   = _gradesOf(tabId).find(g => g.id === gradeId);
  if (!grade) return;
  const rows = _rowsOf(tabId, grade);

  // 불연단열재: 마진은 장당(원/장), 두께 곱셈 없음
  if (tabId === 'fr') {
    tbody.innerHTML = rows.map((t, i) => {
      const costId      = _getCostId(tabId, grade, t);
      const costPerM2   = costId ? fieldVal(costId) : 0;
      const marginSheet = _getMargin(tabId, grade, t);
      let r             = calcFrSheetRow(costPerM2, marginSheet, grade.area);
      const overrideEl  = document.getElementById(_getOverrideId(tabId, grade, t));
      const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
      if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.vatCost);
      const prevCost    = _compareCostOf(costId);
      const prevMargin  = _compareData ? _getMargin(tabId, grade, t, _compareData.margins ?? _compareData) : null;
      const badge       = diffBadge(r?.realPrice, prevCost ? compareFrSheetRealPrice(prevCost, prevMargin, grade.area) : null);
      const prevRate    = prevCost ? _rawMarginRate(calcFrSheetRow(prevCost, prevMargin, grade.area)) : null;
      const rateBadge   = rateDiffBadge(_rawMarginRate(r), prevRate);
      const nameTd      = i === 0 ? _nameCell(tabId, grade, rows.length) : '';
      return _frResultRow(t, r, badge, nameTd, rateBadge);
    }).join('');
    renderAllInputDiff();
    return;
  }

  tbody.innerHTML = rows.map((t, i) => {
    const costId      = _getCostId(tabId, grade, t);
    const costPerM2   = costId ? fieldVal(costId) : 0;
    const marginPerM2 = _getMargin(tabId, grade, t);
    const tEff        = grade.tFactor ?? t;
    let r             = costPerM2 ? { t, ...calcSheetRow(costPerM2, marginPerM2, tEff, grade.area) } : null;
    const overrideEl  = document.getElementById(_getOverrideId(tabId, grade, t));
    const overrideVal = overrideEl && overrideEl.value.trim() !== '' ? parseFloat(overrideEl.value) : null;
    if (r && overrideVal) r = _applyPriceOverride(r, overrideVal, r.costPerSheet);
    // 2026-09-10: 특호 탭에서 같은 두께의 1호 대비 얼마나 더 비싼지 참고용으로 같이
    // 보여준다(단품 상품마다 "1호/특호 옵션 +가격"을 손으로 맞춰야 해서 요청됨) —
    // 특호(grade.id==='isopink')를 볼 때만 계산, 1호 탭 자체엔 표시 안 함.
    if (r && tabId === 'isopink' && grade.id === 'isopink') {
      const g1ho = ISOPINK_GRADES.find(g => g.id === '1ho');
      const price1ho = _isoGradeRealPrice(g1ho, t);
      if (price1ho != null) r.diffFrom1ho = r.realPrice - price1ho;
    }
    const prevCost    = _compareCostOf(costId);
    const prevMargin  = _compareData ? _getMargin(tabId, grade, t, _compareData.margins ?? _compareData) : null;
    const badge       = diffBadge(r?.realPrice, prevCost ? compareRealPrice(prevCost, prevMargin, tEff, grade.area) : null);
    const prevRate    = prevCost ? _rawMarginRate(calcSheetRow(prevCost, prevMargin, tEff, grade.area)) : null;
    const rateBadge   = rateDiffBadge(_rawMarginRate(r), prevRate);
    const nameTd      = i === 0 ? _nameCell(tabId, grade, rows.length) : '';
    return _resultRow(t, r, badge, nameTd, rateBadge);
  }).join('');

  renderAllInputDiff();
}

/* ── 서브탭 전환 (공통) ── */
function _setSubtab(tabId, gradeId, btnEl) {
  _subtabState[tabId] = gradeId;
  const cls = tabId === 'pf' ? '.pf-subtab' : `.${tabId}-subtab`;
  document.querySelectorAll(cls).forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  _recalcTab(tabId);
}

/* ── window 노출 (기존 호출부 호환 유지) ── */
window.setIsopinkSubtab = (id, el) => _setSubtab('isopink', id, el);
window.setBeadSubtab = (id, el) => _setSubtab('bead', id, el);
window.setPuSubtab   = (id, el) => _setSubtab('pu',   id, el);
window.setPfSubtab   = (id, el) => _setSubtab('pf',   id, el);
window.setFrSubtab   = (id, el) => _setSubtab('fr',   id, el);
window.recalcIsopink = () => _recalcTab('isopink');
window.recalcBead    = () => _recalcTab('bead');
window.recalcPu      = () => _recalcTab('pu');
window.recalcPf      = () => _recalcTab('pf');
window.recalcFr      = () => _recalcTab('fr');

/* ── PU 두께 펼치기/접기 (PU 전용 UI) ── */
window.togglePuExtraRows = function(btn) {
  const rows  = document.querySelectorAll('.pu-extra-row');
  const label = btn.querySelector('.pu-toggle-label');
  const icon  = btn.querySelector('.pu-toggle-icon');
  const isOpen = rows[0]?.style.display !== 'none';
  rows.forEach(r => r.style.display = isOpen ? 'none' : '');
  label.textContent = isOpen ? 'II-A 110T ~ 260T 펼치기' : 'II-A 110T ~ 260T 접기';
  icon.textContent  = isOpen ? '▼' : '▲';
  btn.closest('tr').classList.toggle('open', !isOpen);
};

/* ═══════════════════════════════════════
   입력표 변동 배지
═══════════════════════════════════════ */
function renderAllInputDiff() {
  const compareMargins = _compareData?.margins || {};
  ALL_NUM_FIELDS.forEach(id => {
    const cell = document.getElementById('diff_' + id);
    if (!cell) return;
    if (!_compareData) { cell.innerHTML = '<span class="pcut-diff-empty">—</span>'; return; }
    const curr = parseFloat(document.getElementById(id)?.value) || 0;
    const isMargin = ALL_MARGIN_FIELDS.includes(id);
    const prev = isMargin
      ? (compareMargins[id] != null ? compareMargins[id] : null)
      : (_compareData[id] != null ? _compareData[id] : null);
    if (prev===null||(curr===0&&prev===0)) { cell.innerHTML = '<span class="pcut-diff-empty">—</span>'; return; }
    const diff = curr - prev;
    if (diff===0) { cell.innerHTML = '<span class="pcut-diff-same">±0</span>'; return; }
    const sign = diff>0 ? '+' : '';
    cell.innerHTML = `<span class="pricing-diff-badge ${diff>0?'up':'down'}">${sign}${Number(diff).toLocaleString('ko-KR')}</span>`;
  });
}

/* ═══════════════════════════════════════
   탭 전환
═══════════════════════════════════════ */
let _activePricingTab = 'isopink';
window._activePricingTab = _activePricingTab; // pricing-competitor.js 연동용
window.setPricingTab = function(tabId, el) {
  _activePricingTab = tabId;
  window._activePricingTab = tabId; // 동기화
  document.querySelectorAll('.pricing-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.pricing-tab-pane').forEach(p => p.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('pricing-tab-' + tabId)?.classList.add('active');
  // 2026-09-08: 아이소핑크도 _subtabState에 들어있어서 여기서 자동으로 같이 처리됨
  if (tabId in _subtabState) _recalcTab(tabId);
  // 앱 가격 탭
  if (tabId === 'app') initAppPriceTab();
};

/* 현재 탭에 맞는 모음전 엑셀 export */
window.exportCurrentTabOption = function() {
  if (_activePricingTab === 'isopink') {
    exportSmartStoreOptionExcel();
  } else if (_activePricingTab === 'bead') {
    const sub = _subtabState.bead;
    const jong1 = ['ia2','iia2','iiib'];
    const jong2 = ['ia1','iia1','iiia2'];
    const junbul = ['ib_09','ib_06'];
    if (jong1.includes(sub))        exportBeadOptionExcel1jong();
    else if (jong2.includes(sub))   exportBeadOptionExcel2jong();
    else if (junbul.includes(sub))  exportBeadOptionExcelJunbul();
    else showToast('현재 탭에서는 모음전 옵션 엑셀을 지원하지 않습니다.', 'error');
  } else if (_activePricingTab === 'pu') {
    exportPuOptionExcel(_subtabState.pu);
  } else if (_activePricingTab === 'fr') {
    exportFrOptionExcel(_subtabState.fr);
  } else if (_activePricingTab === 'pf') {
    exportPfOptionExcel(_subtabState.pf);
  } else if (_activePricingTab === 'drainboard' && typeof window.exportDrainOptionExcel === 'function') {
    window.exportDrainOptionExcel();
  } else {
    showToast('현재 탭에서는 모음전 옵션 엑셀을 지원하지 않습니다.', 'error');
  }
};

/* ═══════════════════════════════════════
   단가 기준 년월 동기화
═══════════════════════════════════════ */
const BASE_MONTH_IDS = ['cost_base_month','bead_base_month','pu_base_month','pf_base_month','fr_base_month'];
window.syncBaseMonth = function(value) {
  BASE_MONTH_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value !== value) el.value = value;
  });
};

