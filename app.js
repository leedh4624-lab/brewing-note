/* Brewing Note — 커피 레시피 기록장 (데이터는 브라우저 localStorage에 저장) */

const STORE_KEY = 'brewnote:v1';
const ROASTS = ['라이트', '미디엄 라이트', '미디엄', '미디엄 다크', '다크'];
const TASTES = [
  ['acidity', '산미'],
  ['sweetness', '단맛'],
  ['body', '바디'],
  ['bitterness', '쓴맛'],
  ['aftertaste', '여운'],
];
const NOTE_COLORS = [
  ['#c8414b', '베리'],
  ['#e8873d', '시트러스'],
  ['#f0bf3a', '트로피컬'],
  ['#e9967a', '핵과'],
  ['#d57eb1', '플로럴'],
  ['#7b4b94', '와인·포도'],
  ['#6fa36b', '허브·티'],
  ['#c98a3e', '캐러멜'],
  ['#9c6b45', '견과'],
  ['#5b3a29', '초콜릿'],
  ['#b5562f', '스파이스'],
];
/* 플레이버 휠: [카테고리, 색, 세부 맛] — 색은 NOTE_COLORS와 같은 계열 */
const FLAVOR_WHEEL = [
  ['플로럴', '#d57eb1', ['자스민', '장미', '캐모마일', '라벤더', '오렌지꽃', '홍차']],
  ['베리', '#c8414b', ['딸기', '라즈베리', '블루베리', '블랙베리', '체리', '크랜베리']],
  ['시트러스', '#e8873d', ['레몬', '라임', '자몽', '오렌지', '귤', '베르가못']],
  ['핵과·과일', '#e9967a', ['복숭아', '살구', '자두', '사과', '배', '청포도']],
  ['트로피컬', '#f0bf3a', ['망고', '파인애플', '패션프루트', '리치', '파파야', '바나나']],
  ['와인·발효', '#7b4b94', ['적포도', '와인', '건포도', '럼', '위스키', '발효과일']],
  ['허브·티', '#6fa36b', ['녹차', '우롱차', '허브', '민트', '레몬그라스', '풀내음']],
  ['단맛', '#c98a3e', ['캐러멜', '꿀', '흑설탕', '메이플', '바닐라', '토피']],
  ['견과·곡물', '#9c6b45', ['아몬드', '헤이즐넛', '땅콩', '호두', '곡물', '토스트']],
  ['초콜릿', '#5b3a29', ['다크초콜릿', '밀크초콜릿', '코코아', '카카오닙']],
  ['스파이스', '#b5562f', ['시나몬', '정향', '후추', '넛맥', '생강', '카다멈']],
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/* ---------- 저장소 ---------- */
/* 데이터는 이 브라우저(localStorage)에 먼저 저장하고,
   claude.ai 에서 열었을 때는 내 계정 저장소에도 동기화해서 PC · 아이패드에서 같이 봄 (아래 '클라우드 동기화') */
let seededNow = false;
let db = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { /* 저장소 접근 불가 → 샘플로 시작 */ }
  seededNow = true;
  return seed();
}
function normalize(d) {
  return {
    beans: Array.isArray(d?.beans) ? d.beans : [],
    recipes: Array.isArray(d?.recipes) ? d.recipes : [],
    journals: Array.isArray(d?.journals) ? d.journals : [],
  };
}
function save() {
  saveLocal(true);
  if (cloud.col) schedulePush();
}
function saveLocal(warn) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
  catch (e) { if (warn && !cloud.col) toast('저장에 실패했어요. 브라우저 저장공간을 확인해주세요.'); }
}
function seed() {
  const b = { id: uid(), roastery: '샘플 로스터스', name: '에티오피아 구지 함벨라', origin: '에티오피아 구지', variety: '에어룸', process: '워시드', roast: 1, notes: '자스민, 레몬, 복숭아. 로스팅 후 7일차부터 맛이 열림.', createdAt: Date.now() };
  const r = {
    id: uid(), title: '아침용 V60 3푸어', beanId: b.id, dripper: 'V60 02', dose: 15, water: 240, time: '2:40', temp: 93,
    grinder: '코만단테 C40', clicks: 24,
    steps: [{ t: '0:00', w: 40, note: '뜸들이기, 가볍게 스월' }, { t: '0:40', w: 140, note: '중앙에서 원 그리며' }, { t: '1:20', w: 240, note: '천천히 마무리' }],
    memo: '린싱은 충분히. 드로다운 2:40 전후면 OK.', createdAt: Date.now(),
  };
  const j = {
    id: uid(), date: today(), beanId: b.id, recipeId: r.id, rating: 4,
    taste: { acidity: 4, sweetness: 4, body: 2, bitterness: 1, aftertaste: 3 },
    notes: [{ text: '자스민', color: '#d57eb1' }, { text: '레몬', color: '#e8873d' }, { text: '복숭아', color: '#e9967a' }],
    feature: '식을수록 단맛이 올라오고 복숭아 느낌이 또렷해짐. 깔끔한 티 같은 질감.',
    feedback: '산미가 살짝 날카로움 → 다음엔 1클릭 곱게, 물온도 94도로.', createdAt: Date.now(),
  };
  const d = { beans: [b], recipes: [r], journals: [j] };
  try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) {}
  return d;
}

const findBean = (id) => db.beans.find((b) => b.id === id);
const findRecipe = (id) => db.recipes.find((r) => r.id === id);
const beanLabel = (b) => (b ? [b.roastery, b.name].filter(Boolean).join(' · ') : '');

/* ---------- 포맷 ---------- */
function ratio(dose, water) {
  if (!dose || !water) return null;
  return `1 : ${+(water / dose).toFixed(1)}`;
}
function toSec(t) {
  if (t == null || t === '') return null;
  const s = String(t).trim();
  if (/^\d+$/.test(s)) return +s;
  const m = s.match(/^(\d{1,2}):(\d{1,2})$/);
  return m ? +m[1] * 60 + +m[2] : null;
}
function fmtSec(s) {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/* 그라인더별 클릭 단위: 다이얼 숫자로 적는 그라인더는 소수 1자리, 나머지는 정수 */
const DECIMAL_GRINDERS = [
  /k-?ultra|k-?max|k-?plus|k-?pro|zp6|q2/i, // 1Zpresso K 시리즈 · ZP6 · Q2
  /ek\s?43|ek\s?omnia/i,
  /킨우|kinu/i,
  /오드|\bode\b/i,
  /라곰|lagom/i,
];
const decimals = (step) => (String(step).split('.')[1] || '').length;
const roundStep = (v, step = 1) => (v == null ? null : +(Math.round(v / step) * step).toFixed(decimals(step)));
function fmtClicks(v, step = 1) {
  if (v == null) return '–';
  return step < 1 ? v.toFixed(decimals(step)) : String(v);
}
function grinderStep(name) {
  const g = (name || '').trim();
  return g && DECIMAL_GRINDERS.some((re) => re.test(g)) ? 0.1 : 1;
}
const stepFor = (r) => grinderStep(r?.grinder);
/* 분쇄도는 범위(clicks ~ clicksMax)로 적을 수 있음. 두 값이 같거나 하나만 있으면 한 값 */
function normRange(a, b, step) {
  a = roundStep(a, step);
  b = roundStep(b, step);
  if (a == null) [a, b] = [b, null];
  if (a != null && b != null && b < a) [a, b] = [b, a];
  if (b === a) b = null;
  return [a, b];
}
function normGrind(a, b, step) {
  const [clicks, clicksMax] = normRange(a, b, step);
  return { clicks, clicksMax };
}
/* 물 온도도 범위(temp ~ tempMax), 1도 단위 */
function normTemp(a, b) {
  const [temp, tempMax] = normRange(a, b, 1);
  return { temp, tempMax };
}
function tempText(r) {
  if (r?.temp == null) return '';
  return r.tempMax != null && r.tempMax !== r.temp ? `${r.temp}~${r.tempMax}°C` : `${r.temp}°C`;
}
function clicksText(r) {
  if (r?.clicks == null) return '–';
  const step = stepFor(r);
  return r.clicksMax != null && r.clicksMax !== r.clicks
    ? `${fmtClicks(r.clicks, step)}~${fmtClicks(r.clicksMax, step)}`
    : fmtClicks(r.clicks, step);
}
function grindText(r) {
  return r.clicks != null ? `${clicksText(r)}클릭` : '';
}
function serveBadge(r) {
  const ice = r?.serve === 'ice';
  return `<span class="serve ${ice ? 'ice' : 'hot'}">${ice ? 'ICE' : 'HOT'}</span>`;
}
function stars(n) {
  n = n || 0;
  return `<span class="stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
}
function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}
function chip(n, removable = false, i = 0) {
  return `<span class="chip" style="background:${hexToRgba(n.color, 0.16)};color:inherit">
    <span class="dot" style="background:${n.color}"></span>${esc(n.text)}
    ${removable ? `<button type="button" data-remove-note="${i}" aria-label="삭제">✕</button>` : ''}</span>`;
}
function fmtDate(s) {
  if (!s) return '';
  const d = new Date(s + 'T00:00:00');
  if (isNaN(d)) return s;
  const w = '일월화수목금토'[d.getDay()];
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()} (${w})`;
}

/* ---------- 탭 & 검색 ---------- */
const query = { journal: '', recipes: '', beans: '' };

function showTab(name) {
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${name}`));
  try { localStorage.setItem('brewnote:tab', name); } catch (e) {}
}
$$('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
$$('[data-search]').forEach((inp) => inp.addEventListener('input', () => {
  query[inp.dataset.search] = inp.value.trim().toLowerCase();
  renderAll();
}));
const matches = (q, ...fields) => !q || fields.join(' ').toLowerCase().includes(q);

/* ---------- 렌더링 ---------- */
function renderAll() {
  renderJournals();
  renderRecipes();
  renderBeans();
  // 원두 상세가 열려 있으면 (수정·기록 추가·동기화 후) 다시 그림
  if ($('#beanDetailDialog').open) openBeanDetail(beanDetailId);
}

function emptyBox(title, desc) {
  return `<div class="empty"><strong>${title}</strong>${desc}</div>`;
}

function renderBeans() {
  const list = db.beans
    .filter((b) => matches(query.beans, b.roastery, b.name, b.origin, b.farm, b.variety, b.process, b.notes))
    .sort((a, b) => b.createdAt - a.createdAt);
  $('#beanList').innerHTML = list.length ? list.map((b) => `
    <article class="card clickable" data-open-bean="${b.id}" tabindex="0">
      <div>
        <div class="eyebrow">${esc(b.roastery)}</div>
        <div class="card-title">${esc(b.name || b.origin || '이름 없는 원두')}</div>
      </div>
      <div class="tags">
        ${[b.origin, b.farm, b.variety, b.process].filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
      </div>
      ${b.roast != null ? `<div class="roast"><div class="roast-bar">${ROASTS.map((_, i) =>
        `<span style="${i <= b.roast ? `background:${roastColor(b.roast)}` : ''}"></span>`).join('')}</div>${ROASTS[b.roast]}</div>` : ''}
      ${b.notes ? `<p class="clamp">${esc(b.notes)}</p>` : ''}
      ${(() => { const n = beanJournals(b.id).length; return n ? `<div class="meta">☕ 기록 ${n}개</div>` : ''; })()}
      <div class="card-actions">
        <button class="btn small ghost" data-edit-bean="${b.id}">수정</button>
        <button class="btn small ghost danger" data-del-bean="${b.id}">삭제</button>
      </div>
    </article>`).join('')
    : emptyBox(query.beans ? '검색 결과가 없어요' : '아직 등록한 원두가 없어요', query.beans ? '' : '오른쪽 위 “+ 새 원두”로 첫 원두를 추가해보세요.');
}
function roastColor(i) {
  return ['#d9a46c', '#bb7d47', '#94582f', '#6e3d20', '#46261a'][i] || '#94582f';
}

function renderRecipes() {
  const list = db.recipes
    .filter((r) => matches(query.recipes, r.title, r.dripper, r.grinder, beanLabel(findBean(r.beanId))))
    .sort((a, b) => b.createdAt - a.createdAt);
  $('#recipeList').innerHTML = list.length ? list.map((r) => {
    const b = findBean(r.beanId);
    return `
    <button class="card" data-open-recipe="${r.id}">
      <div>
        <div class="eyebrow">${serveBadge(r)}${esc(r.dripper || '드리퍼 미지정')}</div>
        <div class="card-title">${esc(r.title)}</div>
        ${b ? `<div class="meta">${esc(beanLabel(b))}</div>` : ''}
      </div>
      <div class="stat-row">
        <div class="stat"><b>${r.dose ?? '–'}g</b><small>원두</small></div>
        <div class="stat"><b>${r.water ?? '–'}g</b><small>물</small></div>
        <div class="stat"><b>${ratio(r.dose, r.water)?.replace('1 : ', '1:') ?? '–'}</b><small>비율</small></div>
      </div>
      <div class="tags">
        ${r.temp != null ? `<span class="tag">${tempText(r)}</span>` : ''}
        ${r.time ? `<span class="tag">${esc(r.time)}</span>` : ''}
        ${r.grinder || grindText(r) ? `<span class="tag">${esc([r.grinder, grindText(r)].filter(Boolean).join(' '))}</span>` : ''}
      </div>
    </button>`;
  }).join('')
    : emptyBox(query.recipes ? '검색 결과가 없어요' : '아직 레시피가 없어요', query.recipes ? '' : '자주 쓰는 브루잉 레시피를 저장해보세요.');
}

function journalView(j) {
  const b = findBean(j.beanId) || j.beanSnap || null;
  const r = findRecipe(j.recipeId) || j.recipeSnap || null;
  return { b, r };
}

function renderJournals() {
  const list = db.journals
    .filter((j) => {
      const { b, r } = journalView(j);
      return matches(query.journal, beanLabel(b), b?.origin, r?.title, j.feature, j.feedback, (j.notes || []).map((n) => n.text).join(' '));
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  $('#journalList').innerHTML = list.length ? list.map((j) => {
    const { b, r } = journalView(j);
    return `
    <article class="card clickable" data-open-journal="${j.id}" tabindex="0">
      <div class="card-top">
        <span class="eyebrow">${fmtDate(j.date)}</span>
        ${stars(j.rating)}
      </div>
      <div>
        <div class="card-title">${esc(b ? b.name || b.origin || b.roastery : '원두 미지정')}</div>
        <div class="meta">${esc([b?.roastery, r?.title].filter(Boolean).join(' · '))}</div>
      </div>
      ${j.notes?.length ? `<div class="chips">${j.notes.map((n) => chip(n)).join('')}</div>` : ''}
      <div class="mini-taste">${TASTES.map(([k, label]) =>
        `<div><div class="bar"><i style="width:${(j.taste?.[k] || 0) * 20}%"></i></div>${label}</div>`).join('')}</div>
      ${j.feature ? `<p class="clamp">${esc(j.feature)}</p>` : ''}
    </article>`;
  }).join('')
    : emptyBox(query.journal ? '검색 결과가 없어요' : '첫 커피 일기를 남겨보세요', query.journal ? '' : '“+ 새 기록”을 눌러 오늘의 커피를 기록할 수 있어요.');
}

/* 상세 & 내보내기에 함께 쓰는 일기 카드 */
function journalCard(j) {
  const { b, r } = journalView(j);
  const recipeBits = r ? [
    r.serve === 'ice' ? 'ICE' : 'HOT', r.dripper, r.dose != null && `${r.dose}g`, r.water != null && `${r.water}g`,
    r.serve === 'ice' && r.ice != null && `얼음 ${r.ice}g`, ratio(r.dose, r.water),
    r.temp != null && tempText(r), r.time, [r.grinder, grindText(r)].filter(Boolean).join(' '),
  ].filter(Boolean) : [];
  return `
  <div class="jcard">
    <div class="jc-head"><span>${fmtDate(j.date)}</span>${stars(j.rating)}</div>
    <div class="jc-bean">
      <small>${esc(b?.roastery || '')}</small>
      <h3>${esc(b ? b.name || b.origin || '이름 없는 원두' : '원두 미지정')}</h3>
      ${b ? `<p>${esc([b.origin, b.farm, b.variety, b.process, b.roast != null && ROASTS[b.roast]].filter(Boolean).join(' · '))}</p>` : ''}
    </div>
    ${r ? `<div class="jc-recipe"><span class="name">${esc(r.title)}</span>${recipeBits.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    ${j.notes?.length ? `<div class="jc-section"><h4>컵노트</h4><div class="chips">${j.notes.map((n) => chip(n)).join('')}</div></div>` : ''}
    <div class="jc-section"><h4>맛</h4><div class="jc-taste">${TASTES.map(([k, label]) => {
      const v = j.taste?.[k] || 0;
      return `<div class="jc-taste-row"><span>${label}</span><div class="segs">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</div><b>${v || '–'}</b></div>`;
    }).join('')}</div></div>
    ${j.feature || j.feedback ? `<div class="jc-cols">
      ${j.feature ? `<div class="jc-section"><h4>특징</h4><p>${esc(j.feature)}</p></div>` : '<div></div>'}
      ${j.feedback ? `<div class="jc-section"><h4>피드백</h4><p>${esc(j.feedback)}</p></div>` : ''}
    </div>` : ''}
    <div class="jc-foot"><span>☕ Brewing Note</span><span>${esc(j.date || '')}</span></div>
  </div>`;
}

/* ---------- 공통: 모달 ---------- */
$$('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    // data-keep-open 이 붙은 창(레시피 작성/수정)은 바깥을 눌러도 닫히지 않음 — 취소/✕ 버튼으로만 닫힘
    const backdrop = e.target === d && !('keepOpen' in d.dataset);
    if (backdrop || e.target.closest('[data-close]')) d.close();
  });
});
function fillSelects(form) {
  $$('[data-bean-select]', form).forEach((s) => {
    s.innerHTML = `<option value="">선택 안 함</option>` +
      db.beans.map((b) => `<option value="${b.id}">${esc(beanLabel(b) || '이름 없는 원두')}</option>`).join('');
  });
  $$('[data-recipe-select]', form).forEach((s) => {
    s.innerHTML = `<option value="">선택 안 함</option>` +
      db.recipes.map((r) => `<option value="${r.id}">${esc(r.title)}</option>`).join('');
  });
}

/* ---------- 원두 폼 ---------- */
const beanDialog = $('#beanDialog');
const beanForm = $('#beanForm');
let beanEditing = null;
let roastVal = null;

$('#roastSeg').innerHTML = ROASTS.map((r, i) => `<button type="button" data-roast="${i}">${r}</button>`).join('');
$('#roastSeg').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-roast]');
  if (!btn) return;
  roastVal = roastVal === +btn.dataset.roast ? null : +btn.dataset.roast;
  paintRoast();
});
function paintRoast() {
  $$('#roastSeg button').forEach((b) => b.classList.toggle('on', +b.dataset.roast === roastVal));
}

/* 원산지: 국가 → 추천 산지 */
const ORIGINS = [
  ['에티오피아', ['예가체프', '구지', '시다마', '함벨라', '겔레나 아바야', '코체레', '리무', '짐마', '하라']],
  ['케냐', ['니에리', '키리냐가', '엠부', '무랑아', '키암부', '메루']],
  ['콜롬비아', ['우일라', '나리뇨', '카우카', '안티오키아', '톨리마', '킨디오', '산탄데르']],
  ['과테말라', ['안티구아', '우에우에테낭고', '아티틀란', '아카테낭고', '코반', '프라이하네스']],
  ['코스타리카', ['타라주', '웨스트 밸리', '센트럴 밸리', '트레스 리오스', '브룽카', '오로시']],
  ['파나마', ['보케테', '볼칸', '레나시미엔토']],
  ['브라질', ['세하도 미네이루', '술 지 미나스', '모지아나', '샤파다 지아만치나', '에스피리투 산투']],
  ['엘살바도르', ['산타 아나', '아파네카-일라마테펙', '찰라테낭고']],
  ['르완다', ['니야마셰케', '후예', '루치로', '가켄케', '냐마가베']],
  ['인도네시아', ['수마트라 만델링', '아체 가요', '자바', '술라웨시 토라자', '발리 킨타마니', '플로레스']],
  ['온두라스', ['산타 바르바라', '마르칼라', '코판', '오코테페케', '라파스']],
  ['니카라과', ['히노테가', '마타갈파', '누에바 세고비아']],
  ['부룬디', ['카얀자', '응고지', '무잉가', '키롱도']],
  ['탄자니아', ['킬리만자로', '음베야', '아루샤', '음빙가']],
  ['예멘', ['하라즈', '바니 마타르', '하이마', '사나']],
  ['페루', ['카하마르카', '쿠스코', '아마소나스', '푸노', '후닌']],
  ['볼리비아', ['카라나비', '융가스', '사마이파타']],
  ['멕시코', ['치아파스', '오악사카', '베라크루스', '푸에블라']],
  ['에콰도르', ['로하', '피친차', '임바부라']],
  ['우간다', ['엘곤산', '르웬조리']],
  ['중국', ['윈난', '푸얼', '바오산']],
  ['인도', ['치크마갈루르', '쿠르그', '아라쿠']],
  ['자메이카', ['블루마운틴']],
  ['미국 하와이', ['코나', '카우', '마우이']],
];
const POPULAR_COUNTRIES = 10;
const regionsOf = (country) => ORIGINS.find(([c]) => c === (country || '').trim())?.[1] || [];
// 이전 버전의 '에티오피아 구지' 같은 원산지를 국가/산지로 나눔
function splitOrigin(b) {
  if (b?.country != null || b?.region != null) return { country: b.country || '', region: b.region || '' };
  const o = (b?.origin || '').trim();
  const hit = ORIGINS.find(([c]) => o.startsWith(c));
  return hit ? { country: hit[0], region: o.slice(hit[0].length).trim() } : { country: o, region: '' };
}
$('#countryList').innerHTML = ORIGINS.map(([c]) => `<option value="${c}"></option>`).join('');
function paintOrigin() {
  const f = beanForm.elements;
  const country = f.country.value.trim();
  const region = f.region.value.trim();
  $('#countrySuggest').innerHTML = ORIGINS.slice(0, POPULAR_COUNTRIES).map(([c]) =>
    `<button type="button" class="${c === country ? 'on' : ''}" data-country="${c}">${c}</button>`).join('');
  const regions = regionsOf(country);
  $('#regionList').innerHTML = regions.map((r) => `<option value="${r}"></option>`).join('');
  $('#regionSuggest').innerHTML = regions.map((r) =>
    `<button type="button" class="${r === region ? 'on' : ''}" data-region="${r}">${r}</button>`).join('');
  const varieties = splitList(f.variety.value);
  $('#varietySuggest').innerHTML = VARIETIES.map((v) =>
    `<button type="button" class="${varieties.includes(v) ? 'on' : ''}" data-variety="${v}">${v}</button>`).join('');
  const process = f.process.value.trim();
  $('#processSuggest').innerHTML = PROCESSES.map((p) =>
    `<button type="button" class="${p === process ? 'on' : ''}" data-process="${p}">${p}</button>`).join('');
}
const VARIETIES = ['에어룸', '게이샤', '버번', '카투라', '카투아이', 'SL28', 'SL34', '티피카', '파카마라', '74110', '핑크 버번', '시드라'];
const PROCESSES = ['워시드', '내추럴', '허니', '무산소 발효'];
const splitList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
// 품종은 블렌드가 있어 여러 개 선택(쉼표로 구분), 가공방식은 하나만
$('#varietySuggest').addEventListener('click', (e) => {
  const v = e.target.closest('[data-variety]')?.dataset.variety;
  if (!v) return;
  const inp = beanForm.elements.variety;
  const list = splitList(inp.value);
  inp.value = (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(', ');
  paintOrigin();
});
$('#processSuggest').addEventListener('click', (e) => {
  const p = e.target.closest('[data-process]')?.dataset.process;
  if (!p) return;
  const inp = beanForm.elements.process;
  inp.value = inp.value.trim() === p ? '' : p;
  paintOrigin();
});
['variety', 'process'].forEach((k) => beanForm.elements[k].addEventListener('input', paintOrigin));
$('#countrySuggest').addEventListener('click', (e) => {
  const c = e.target.closest('[data-country]')?.dataset.country;
  if (!c) return;
  const f = beanForm.elements;
  if (f.country.value.trim() !== c) f.region.value = '';
  f.country.value = c;
  paintOrigin();
  f.region.focus();
});
$('#regionSuggest').addEventListener('click', (e) => {
  const r = e.target.closest('[data-region]')?.dataset.region;
  if (!r) return;
  beanForm.elements.region.value = r;
  paintOrigin();
});
['country', 'region'].forEach((k) => beanForm.elements[k].addEventListener('input', paintOrigin));

function openBean(id) {
  const b = id ? findBean(id) : null;
  beanEditing = b?.id || null;
  beanForm.reset();
  $('[data-title]', beanForm).textContent = b ? '원두 수정' : '새 원두';
  if (b) ['roastery', 'name', 'farm', 'variety', 'process', 'notes'].forEach((k) => (beanForm.elements[k].value = b[k] ?? ''));
  const { country, region } = splitOrigin(b);
  beanForm.elements.country.value = country;
  beanForm.elements.region.value = region;
  paintOrigin();
  roastVal = b?.roast ?? null;
  paintRoast();
  beanDialog.showModal();
}
beanForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = beanForm.elements;
  const country = f.country.value.trim();
  const region = f.region.value.trim();
  const data = {
    roastery: f.roastery.value.trim(), name: f.name.value.trim(),
    country, region, origin: [country, region].filter(Boolean).join(' '), farm: f.farm.value.trim(),
    variety: f.variety.value.trim(), process: f.process.value.trim(), roast: roastVal, notes: f.notes.value.trim(),
  };
  if (beanEditing) Object.assign(findBean(beanEditing), data);
  else db.beans.push({ id: uid(), createdAt: Date.now(), ...data });
  save(); renderAll(); beanDialog.close();
  toast(beanEditing ? '원두를 수정했어요' : '원두를 추가했어요');
});

/* ---------- 레시피 폼 ---------- */
const recipeDialog = $('#recipeDialog');
const recipeForm = $('#recipeForm');
let recipeEditing = null;

/* 시간 입력: − / + 버튼(꾹 누르면 연속), ↑↓ 키, 숫자만 쳐도 분:초로 정리 (130 → 1:30, 90 → 1:30) */
function normTime(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d{3,4}$/.test(s)) return fmtSec(+s.slice(0, -2) * 60 + +s.slice(-2));
  const sec = toSec(s);
  return sec == null ? s : fmtSec(sec);
}
function timeField(input, stepSec = 5, onChange = () => {}) {
  const wrap = document.createElement('div');
  wrap.className = 'time-field';
  input.replaceWith(wrap);
  const bump = (d) => {
    const cur = toSec(normTime(input.value)) ?? 0;
    // 0:43 같은 값도 다음 눈금(0:45)에 맞춰서 이동
    const next = d > 0 ? Math.floor(cur / stepSec) * stepSec + stepSec : Math.ceil(cur / stepSec) * stepSec - stepSec;
    input.value = fmtSec(Math.max(0, next));
    onChange();
  };
  const btn = (txt, d, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = d < 0 ? 'tf-minus' : 'tf-plus';
    b.textContent = txt;
    b.setAttribute('aria-label', label);
    let hold, rep;
    const stop = () => { clearTimeout(hold); clearInterval(rep); };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      bump(d);
      hold = setTimeout(() => (rep = setInterval(() => bump(d), 90)), 400);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
    b.addEventListener('click', (e) => { if (e.detail === 0) bump(d); }); // 키보드(Enter/Space)로 누른 경우
    return b;
  };
  // input을 먼저 둬야 label을 눌렀을 때 버튼이 아니라 입력칸이 선택됨 (보이는 순서는 CSS order)
  wrap.append(input, btn('−', -1, `${stepSec}초 빼기`), btn('+', 1, `${stepSec}초 더하기`));
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      bump(e.key === 'ArrowUp' ? 1 : -1);
    }
  });
  input.addEventListener('change', () => { input.value = normTime(input.value); onChange(); });
  input.addEventListener('input', onChange);
  return wrap;
}
timeField(recipeForm.elements.time, 5);

/* 스위치(침지식 밸브 드리퍼): 단계마다 밸브를 닫기 / 열기 기록 */
const isSwitch = (dripper) => /스위치|switch/i.test(dripper || '');
const VALVE_TEXT = { close: '닫기', open: '열기' };
function setValve(btn, v) {
  v = VALVE_TEXT[v] ? v : '';
  btn.dataset.valve = v;
  btn.textContent = v ? VALVE_TEXT[v] : '스위치 –';
}
function paintSwitchMode() {
  $('#stepRows').classList.toggle('switch-mode', isSwitch(recipeForm.elements.dripper.value));
}
recipeForm.elements.dripper.addEventListener('input', paintSwitchMode);

/* 푸어 단계: 손잡이(⠿)를 끌어서 순서 변경, 손잡이에 포커스 후 ↑↓ 키로도 이동 */
function stepRow(s = {}) {
  const row = document.createElement('div');
  row.className = 'step-row';
  row.innerHTML = `
    <button type="button" class="drag" aria-label="끌어서 순서 바꾸기 (↑↓ 키)" title="끌어서 순서 바꾸기"><span class="n"></span><span class="grip">⠿</span></button>
    <input data-k="t" placeholder="0:00" value="${esc(s.t ?? '')}" aria-label="시작 시간" />
    <input data-k="w" type="number" step="5" min="0" inputmode="numeric" placeholder="누적 g" value="${esc(s.w ?? '')}" aria-label="누적 물양" />
    <button type="button" class="valve" data-k="valve" aria-label="스위치 동작 (누를 때마다 바뀜)" title="누를 때마다 – → 닫기 → 열기"></button>
    <input data-k="note" placeholder="메모 (뜸들이기 등)" value="${esc(s.note ?? '')}" aria-label="메모" />
    <button type="button" class="x" aria-label="단계 삭제">✕</button>`;
  timeField($('[data-k="t"]', row), 5, paintSteps);
  const vb = $('.valve', row);
  setValve(vb, s.valve);
  vb.addEventListener('click', () => {
    const order = ['', 'close', 'open'];
    setValve(vb, order[(order.indexOf(vb.dataset.valve) + 1) % order.length]);
  });
  $('.x', row).addEventListener('click', () => { row.remove(); paintSteps(); });
  // 물양은 5g 단위 (직접 입력한 값도 가장 가까운 5g으로 맞춤)
  $('[data-k="w"]', row).addEventListener('change', (e) => {
    if (e.target.value !== '') e.target.value = roundStep(num(e.target.value), 5);
  });
  enableDrag(row);
  return row;
}
function enableDrag(row) {
  const h = $('.drag', row);
  h.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const list = row.parentElement;
    h.setPointerCapture(e.pointerId);
    row.classList.add('dragging');
    list.classList.add('sorting');
    const move = (ev) => {
      const others = [...list.children].filter((r) => r !== row);
      const before = others.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
      if (before) { if (row.nextElementSibling !== before) list.insertBefore(row, before); }
      else if (list.lastElementChild !== row) list.appendChild(row);
      // 모달 위/아래 끝에서 끌면 자동 스크롤
      const body = row.closest('.form-body');
      if (body) {
        const b = body.getBoundingClientRect();
        if (ev.clientY < b.top + 40) body.scrollTop -= 12;
        else if (ev.clientY > b.bottom - 40) body.scrollTop += 12;
      }
    };
    const end = () => {
      row.classList.remove('dragging');
      list.classList.remove('sorting');
      h.removeEventListener('pointermove', move);
      h.removeEventListener('pointerup', end);
      h.removeEventListener('pointercancel', end);
      paintSteps();
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });
  h.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && row.previousElementSibling) row.previousElementSibling.before(row);
    else if (e.key === 'ArrowDown' && row.nextElementSibling) row.nextElementSibling.after(row);
    else return;
    e.preventDefault();
    h.focus();
    paintSteps();
  });
}
/* 번호를 다시 매기고, 앞 단계보다 시간이 빠른 칸은 표시 */
function paintSteps() {
  let prev = -1;
  $$('#stepRows .step-row').forEach((row, i) => {
    $('.n', row).textContent = i + 1;
    const t = toSec($('[data-k="t"]', row).value);
    const bad = t != null && t < prev;
    const tf = $('.time-field', row);
    tf.classList.toggle('warn', bad);
    tf.title = bad ? '앞 단계보다 시간이 빨라요' : '';
    if (t != null) prev = t;
  });
}
$('#addStep').addEventListener('click', () => {
  const rows = $('#stepRows');
  // 새 단계는 마지막 단계 + 30초로 미리 채움 (첫 단계는 0:00)
  const times = $$('[data-k="t"]', rows).map((i) => toSec(i.value)).filter((t) => t != null);
  const t = times.length ? fmtSec(Math.max(...times) + 30) : '0:00';
  rows.appendChild(stepRow({ t }));
  paintSteps();
  rows.lastElementChild.querySelector('[data-k="w"]').focus();
});
function updateRatio() {
  const f = recipeForm.elements;
  $('#ratioOut').textContent = ratio(num(f.dose.value), num(f.water.value)) || '–';
}
recipeForm.elements.dose.addEventListener('input', updateRatio);
recipeForm.elements.water.addEventListener('input', updateRatio);

/* 아이스 / 핫 */
let serveVal = 'hot';
function paintServe() {
  $$('#serveSeg button').forEach((b) => b.classList.toggle('on', b.dataset.serve === serveVal));
  $('#iceField').hidden = serveVal !== 'ice';
}
$('#serveSeg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-serve]');
  if (!b) return;
  serveVal = b.dataset.serve;
  paintServe();
  if (serveVal === 'ice') recipeForm.elements.ice.focus();
});

// 얼음양은 10g 단위 (직접 입력한 값도 가장 가까운 10g으로 맞춤)
recipeForm.elements.ice.addEventListener('change', (e) => {
  if (e.target.value !== '') e.target.value = roundStep(num(e.target.value), 10);
});

/* 분쇄도: 그라인더에 따라 클릭 단위(정수 / 소수 1자리) 자동 */
function updateGrind() {
  const f = recipeForm.elements;
  const step = grinderStep(f.grinder.value);
  f.clicks.step = f.clicksMax.step = step;
  f.clicks.placeholder = step < 1 ? '6.3' : '24';
  f.clicksMax.placeholder = step < 1 ? '6.5' : '26';
  $('#clickUnit').textContent = step < 1 ? '(0.1 단위)' : '';
}
function roundClicks() {
  const f = recipeForm.elements;
  const step = grinderStep(f.grinder.value);
  [f.clicks, f.clicksMax].forEach((inp) => {
    if (inp.value !== '') inp.value = fmtClicks(roundStep(num(inp.value), step), step);
  });
}
recipeForm.elements.grinder.addEventListener('input', updateGrind);
recipeForm.elements.grinder.addEventListener('change', roundClicks);
recipeForm.elements.clicks.addEventListener('change', roundClicks);
recipeForm.elements.clicksMax.addEventListener('change', roundClicks);
// 물 온도는 1도 단위: 소수를 입력하면 바로 반올림
['temp', 'tempMax'].forEach((k) => recipeForm.elements[k].addEventListener('change', (e) => {
  const v = num(e.target.value);
  if (v != null) e.target.value = Math.round(v);
}));

function openRecipe(id) {
  const r = id ? findRecipe(id) : null;
  recipeEditing = r?.id || null;
  recipeForm.reset();
  fillSelects(recipeForm);
  $('[data-title]', recipeForm).textContent = r ? '레시피 수정' : '새 레시피';
  const f = recipeForm.elements;
  if (r) ['title', 'beanId', 'dripper', 'dose', 'water', 'ice', 'time', 'temp', 'grinder', 'clicks', 'memo'].forEach((k) => (f[k].value = r[k] ?? ''));
  serveVal = r?.serve || 'hot';
  paintServe();
  $('#stepRows').replaceChildren(...(r?.steps || []).map((s) => stepRow(s)));
  paintSteps();
  paintSwitchMode();
  if (r?.clicks != null) f.clicks.value = fmtClicks(r.clicks, stepFor(r));
  f.clicksMax.value = r?.clicksMax != null && r.clicksMax !== r.clicks ? fmtClicks(r.clicksMax, stepFor(r)) : '';
  f.temp.value = r?.temp != null ? Math.round(r.temp) : '';
  f.tempMax.value = r?.tempMax != null && r.tempMax !== r.temp ? Math.round(r.tempMax) : '';
  updateRatio();
  updateGrind();
  recipeDialog.showModal();
}
recipeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = recipeForm.elements;
  const sw = isSwitch(f.dripper.value);
  const steps = $$('#stepRows .step-row').map((row) => {
    const s = {
      t: normTime($('[data-k="t"]', row).value),
      w: roundStep(num($('[data-k="w"]', row).value), 5),
      note: $('[data-k="note"]', row).value.trim(),
    };
    const v = $('[data-k="valve"]', row).dataset.valve;
    if (sw && v) s.valve = v; // 스위치가 아닌 드리퍼면 밸브 기록은 저장하지 않음
    return s;
  }).filter((s) => s.w != null || s.note || s.valve); // 시간만 자동으로 채워진 빈 단계는 버림 · 순서는 사용자가 정한 그대로 저장
  const data = {
    title: f.title.value.trim(), serve: serveVal, ice: serveVal === 'ice' ? roundStep(num(f.ice.value), 10) : null,
    beanId: f.beanId.value || null, dripper: f.dripper.value.trim(),
    dose: num(f.dose.value), water: num(f.water.value), time: normTime(f.time.value), ...normTemp(num(f.temp.value), num(f.tempMax.value)),
    grinder: f.grinder.value.trim(), ...normGrind(num(f.clicks.value), num(f.clicksMax.value), grinderStep(f.grinder.value)),
    steps, memo: f.memo.value.trim(),
  };
  // 이전 버전의 μm·클릭 단위 값 정리
  if (recipeEditing) ['micro', 'clickStep', 'umPerClick', 'umMin', 'umMax'].forEach((k) => delete findRecipe(recipeEditing)[k]);
  if (recipeEditing) Object.assign(findRecipe(recipeEditing), data);
  else db.recipes.push({ id: uid(), createdAt: Date.now(), ...data });
  save(); renderAll(); recipeDialog.close();
  if (recipeEditing && currentRecipe === recipeEditing) renderRecipeView();
  toast(recipeEditing ? '레시피를 수정했어요' : '레시피를 추가했어요');
});

/* ---------- 일기 폼 ---------- */
const journalDialog = $('#journalDialog');
const journalForm = $('#journalForm');
let journalEditing = null;
let jState = { rating: 0, taste: {}, notes: [], color: NOTE_COLORS[0][0] };

$('#ratingInput').innerHTML = [1, 2, 3, 4, 5].map((i) => `<button type="button" data-star="${i}" aria-label="${i}점">★</button>`).join('');
$('#ratingInput').addEventListener('click', (e) => {
  const b = e.target.closest('[data-star]');
  if (!b) return;
  jState.rating = jState.rating === +b.dataset.star ? 0 : +b.dataset.star;
  paintJournalInputs();
});
$('#tasteInputs').innerHTML = TASTES.map(([k, label]) => `
  <div class="taste-row"><span>${label}</span>
    <div class="dots" data-taste="${k}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-v="${i}">${i}</button>`).join('')}</div>
  </div>`).join('');
$('#tasteInputs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  const k = b.parentElement.dataset.taste;
  jState.taste[k] = jState.taste[k] === +b.dataset.v ? 0 : +b.dataset.v;
  paintJournalInputs();
});
$('#tasteInputs').classList.add('meter');
$('#swatches').innerHTML = NOTE_COLORS.map(([c, label]) =>
  `<button type="button" class="swatch" data-color="${c}" style="background:${c}" title="${label}" aria-label="${label}"></button>`).join('') +
  '<span class="swatch-label" id="swatchLabel"></span>';
$('#swatches').addEventListener('click', (e) => {
  const b = e.target.closest('[data-color]');
  if (!b) return;
  jState.color = b.dataset.color;
  paintJournalInputs();
  $('#noteText').focus();
});
function addNote() {
  const inp = $('#noteText');
  const text = inp.value.trim();
  if (!text) return;
  text.split(/[,，]/).map((t) => t.trim()).filter(Boolean)
    .forEach((t) => jState.notes.push({ text: t, color: jState.color }));
  inp.value = '';
  paintJournalInputs();
}
$('#addNote').addEventListener('click', addNote);
$('#noteText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addNote(); }
});
$('#noteChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-remove-note]');
  if (!b) return;
  jState.notes.splice(+b.dataset.removeNote, 1);
  paintJournalInputs();
});
journalForm.elements.recipeId.addEventListener('change', (e) => {
  const r = findRecipe(e.target.value);
  if (r?.beanId && findBean(r.beanId)) journalForm.elements.beanId.value = r.beanId;
});

function paintJournalInputs() {
  $$('#ratingInput button').forEach((b) => b.classList.toggle('on', +b.dataset.star <= jState.rating));
  $$('#tasteInputs .dots').forEach((row) => {
    const v = jState.taste[row.dataset.taste] || 0;
    $$('button', row).forEach((b) => {
      b.classList.toggle('on', +b.dataset.v === v);
      b.classList.toggle('fill', +b.dataset.v < v); // 막대처럼 아래쪽을 채움
    });
  });
  $$('#swatches .swatch').forEach((s) => s.classList.toggle('on', s.dataset.color === jState.color));
  $('#swatchLabel').textContent = NOTE_COLORS.find(([c]) => c === jState.color)?.[1] || '';
  $('#noteChips').innerHTML = jState.notes.map((n, i) => chip(n, true, i)).join('');
  $('#flavorWheel').innerHTML = wheelSvg(new Set(jState.notes.map((n) => n.text)));
}

/* ---------- 플레이버 휠 (SVG) ---------- */
function mixWhite(hex, t) {
  const v = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.round(((v >> s) & 255) + (255 - ((v >> s) & 255)) * t).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}
function isLight(hex) {
  const v = parseInt(hex.slice(1), 16);
  return 0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) > 170;
}
function wheelSvg(selected) {
  const C = 200, R0 = 46, R1 = 112, R2 = 196;
  const total = FLAVOR_WHEEL.reduce((n, [, , fl]) => n + fl.length, 0);
  const step = 360 / total;
  const pt = (r, a) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return `${(C + r * Math.cos(rad)).toFixed(2)},${(C + r * Math.sin(rad)).toFixed(2)}`;
  };
  const arc = (ri, ro, a0, a1) => {
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${pt(ri, a0)} L${pt(ro, a0)} A${ro},${ro} 0 ${large} 1 ${pt(ro, a1)} L${pt(ri, a1)} A${ri},${ri} 0 ${large} 0 ${pt(ri, a0)}Z`;
  };
  // 반지름 방향 글자: 왼쪽 절반은 뒤집어서 항상 바로 읽히게
  const label = (text, r, a, size, color, weight) => {
    const flip = a % 360 > 180;
    const [x, y] = pt(r, a).split(',');
    const rot = flip ? a + 90 : a - 90;
    return `<text x="${x}" y="${y}" transform="rotate(${rot.toFixed(2)} ${x} ${y})" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(text)}</text>`;
  };
  let a = 0;
  let inner = '', outer = '';
  FLAVOR_WHEEL.forEach(([cat, color, flavors]) => {
    const start = a;
    flavors.forEach((fl) => {
      const on = selected.has(fl);
      const fill = on ? color : mixWhite(color, 0.62);
      const ink = on ? (isLight(color) ? '#2b211b' : '#fff') : '#3b2a1f';
      outer += `<g class="wseg${on ? ' on' : ''}" data-flavor="${esc(fl)}" data-color="${color}" role="button" aria-pressed="${on}" aria-label="${esc(fl)}">
        <path d="${arc(R1, R2, a, a + step)}" fill="${fill}" />
        ${label(fl, (R1 + R2) / 2 + 4, a + step / 2, 11.5, ink, on ? 700 : 600)}</g>`;
      a += step;
    });
    const on = selected.has(cat);
    inner += `<g class="wseg${on ? ' on' : ''}" data-flavor="${esc(cat)}" data-color="${color}" role="button" aria-pressed="${on}" aria-label="${esc(cat)}">
      <path d="${arc(R0, R1, start, a)}" fill="${color}" opacity="${on ? 1 : 0.88}" />
      ${label(cat, (R0 + R1) / 2 + 2, (start + a) / 2, 11, isLight(color) ? '#2b211b' : '#fff', 700)}</g>`;
  });
  return `<svg class="wheel" viewBox="0 0 400 400" role="group" aria-label="플레이버 휠">
    ${outer}${inner}
    <circle cx="${C}" cy="${C}" r="${R0 - 1}" fill="#fffdf9" />
    <text x="${C}" y="${C - 7}" text-anchor="middle" font-size="12" font-weight="800" fill="#8a4b2a">FLAVOR</text>
    <text x="${C}" y="${C + 9}" text-anchor="middle" font-size="12" font-weight="800" fill="#8a4b2a">WHEEL</text>
  </svg>`;
}
$('#flavorWheel').addEventListener('click', (e) => {
  const seg = e.target.closest('[data-flavor]');
  if (!seg) return;
  const text = seg.dataset.flavor;
  const i = jState.notes.findIndex((n) => n.text === text);
  if (i >= 0) jState.notes.splice(i, 1);
  else jState.notes.push({ text, color: seg.dataset.color });
  paintJournalInputs();
});

function openJournal(id, preset = {}) {
  // 레시피 화면에 들어가 있던 폼이면 창으로 되돌려 놓고 엶
  if (journalForm.parentElement !== journalDialog) journalDialog.append(journalForm);
  fillJournalForm(id, preset);
  journalDialog.showModal();
}
// 레시피 화면의 기록 칸이 비어 있으면 true
function journalDraftEmpty() {
  const f = journalForm.elements;
  return !jState.rating && !Object.values(jState.taste).some(Boolean) && !jState.notes.length
    && !f.feature.value.trim() && !f.feedback.value.trim() && !$('#noteText').value.trim();
}
function fillJournalForm(id, preset = {}) {
  const j = id ? db.journals.find((x) => x.id === id) : null;
  journalEditing = j?.id || null;
  journalForm.reset();
  fillSelects(journalForm);
  $('[data-title]', journalForm).textContent = j ? '기록 수정' : '새 기록';
  const f = journalForm.elements;
  f.date.value = j?.date || today();
  f.recipeId.value = j?.recipeId && findRecipe(j.recipeId) ? j.recipeId : preset.recipeId || '';
  f.beanId.value = j?.beanId && findBean(j.beanId) ? j.beanId : preset.beanId || '';
  f.feature.value = j?.feature || '';
  f.feedback.value = j?.feedback || '';
  jState = {
    rating: j?.rating || 0,
    taste: { ...(j?.taste || {}) },
    notes: (j?.notes || []).map((n) => ({ ...n })),
    color: jState.color,
  };
  paintJournalInputs();
}
journalForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('#noteText').value.trim()) addNote();
  const f = journalForm.elements;
  const b = findBean(f.beanId.value);
  const r = findRecipe(f.recipeId.value);
  const prev = journalEditing ? db.journals.find((x) => x.id === journalEditing) : null;
  // 원본 원두/레시피가 이미 삭제된 기록이면 보관된 사본을 유지
  const keepBean = !b && prev?.beanSnap && !findBean(prev.beanId);
  const keepRecipe = !r && prev?.recipeSnap && !findRecipe(prev.recipeId);
  const data = {
    date: f.date.value, beanId: b?.id || null, recipeId: r?.id || null,
    rating: jState.rating, taste: { ...jState.taste }, notes: jState.notes,
    feature: f.feature.value.trim(), feedback: f.feedback.value.trim(),
    // 원두·레시피가 나중에 삭제돼도 기록이 남도록 사본 보관
    beanSnap: b ? { ...b } : keepBean ? prev.beanSnap : null,
    recipeSnap: r ? { ...r } : keepRecipe ? prev.recipeSnap : null,
  };
  if (journalEditing) Object.assign(db.journals.find((x) => x.id === journalEditing), data);
  else db.journals.push({ id: uid(), createdAt: Date.now(), ...data });
  save(); renderAll(); journalDialog.close();
  if (journalEditing && detailDialog.open) openDetail(journalEditing);
  toast(journalEditing ? '기록을 수정했어요' : '오늘의 커피를 기록했어요');
  // 레시피 화면에서 저장했으면 다음 기록을 위해 칸을 비움
  if (journalForm.closest('#recipeView')) resetInlineLog();
});
// 창에서 쓰던 폼을 닫으면, 레시피 화면이 열려 있을 때 다시 그 화면으로 가져옴
journalDialog.addEventListener('close', () => {
  if (!recipeView.hidden && $('#rvLogHost')) mountInlineLog(true);
});

/* ---------- 원두 상세 ---------- */
const beanDetailDialog = $('#beanDetailDialog');
let beanDetailId = null;
const beanJournals = (id) => db.journals
  .filter((j) => j.beanId === id || (!j.beanId && j.beanSnap?.id === id))
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);

function openBeanDetail(id) {
  const b = findBean(id);
  if (!b) { if (beanDetailDialog.open) beanDetailDialog.close(); return; }
  beanDetailId = id;
  const js = beanJournals(id);
  const recipes = db.recipes.filter((r) => r.beanId === id);
  const rated = js.filter((j) => j.rating);
  const avg = rated.length ? (rated.reduce((s, j) => s + j.rating, 0) / rated.length).toFixed(1) : null;
  const facts = [['국가', b.country], ['산지', b.region], ['농장', b.farm], ['품종', b.variety], ['가공방식', b.process],
    ['로스팅', b.roast != null ? ROASTS[b.roast] : '']].filter(([, v]) => v);
  if (!b.country && !b.region && b.origin) facts.unshift(['원산지', b.origin]);
  $('#beanDetailBody').innerHTML = `
    <div class="bd-head">
      <small>${esc(b.roastery || '')}</small>
      <h3>${esc(b.name || b.origin || '이름 없는 원두')}</h3>
    </div>
    ${facts.length ? `<dl class="bd-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${b.notes ? `<p class="bd-notes">${esc(b.notes)}</p>` : ''}
    ${recipes.length ? `<section class="bd-sec"><h4>이 원두 레시피 ${recipes.length}</h4>
      <div class="bd-recipes">${recipes.map((r) => `<button type="button" class="bd-recipe" data-bd-recipe="${r.id}">${serveBadge(r)}${esc(r.title)}</button>`).join('')}</div></section>` : ''}
    <section class="bd-sec">
      <h4>이전 기록 ${js.length}${avg ? ` <span class="bd-avg">평균 ★ ${avg}</span>` : ''}</h4>
      ${js.length ? `<div class="bd-logs">${js.map((j) => {
        const r = findRecipe(j.recipeId) || j.recipeSnap;
        return `<button type="button" class="bd-log" data-bd-journal="${j.id}">
          <div class="bd-log-top"><span>${fmtDate(j.date)}</span>${stars(j.rating)}</div>
          ${r ? `<div class="meta">${esc([r.title, r.dripper, tempText(r), grindText(r)].filter(Boolean).join(' · '))}</div>` : ''}
          ${j.notes?.length ? `<div class="chips">${j.notes.map((n) => chip(n)).join('')}</div>` : ''}
          ${j.feature ? `<p class="clamp">${esc(j.feature)}</p>` : ''}
        </button>`;
      }).join('')}</div>` : `<p class="meta">아직 이 원두로 남긴 기록이 없어요.</p>`}
    </section>`;
  if (!beanDetailDialog.open) beanDetailDialog.showModal();
}
$('#beanDetailBody').addEventListener('click', (e) => {
  const jid = e.target.closest('[data-bd-journal]')?.dataset.bdJournal;
  if (jid) return openDetail(jid);
  const rid = e.target.closest('[data-bd-recipe]')?.dataset.bdRecipe;
  if (rid) { beanDetailDialog.close(); openRecipeView(rid); }
});
$('#bdEdit').addEventListener('click', () => openBean(beanDetailId));
$('#bdJournal').addEventListener('click', () => openJournal(null, { beanId: beanDetailId }));
$('#bdDelete').addEventListener('click', () => deleteBean(beanDetailId));

function deleteBean(id) {
  const used = db.recipes.filter((r) => r.beanId === id).length;
  return ask(`이 원두를 삭제할까요?${used ? `\n이 원두를 쓰는 레시피 ${used}개는 '원두 미지정'이 돼요.` : ''}`, '삭제').then((ok) => {
    if (!ok) return;
    db.beans = db.beans.filter((b) => b.id !== id);
    db.recipes.forEach((r) => { if (r.beanId === id) r.beanId = null; });
    save(); renderAll(); toast('원두를 삭제했어요');
    if (beanDetailDialog.open) beanDetailDialog.close();
  });
}

/* ---------- 일기 상세 ---------- */
const detailDialog = $('#detailDialog');
let detailId = null;

function openDetail(id) {
  const j = db.journals.find((x) => x.id === id);
  if (!j) return;
  detailId = id;
  $('#detailBody').innerHTML = journalCard(j);
  if (!detailDialog.open) detailDialog.showModal();
}
$('#detailEdit').addEventListener('click', () => openJournal(detailId));
$('#detailDelete').addEventListener('click', async () => {
  if (!(await ask('이 기록을 삭제할까요?', '삭제'))) return;
  db.journals = db.journals.filter((j) => j.id !== detailId);
  save(); renderAll(); detailDialog.close(); toast('기록을 삭제했어요');
});
$('#detailPng').addEventListener('click', (e) => withBusy(e.currentTarget, () => exportPng(detailId)));
$('#detailPdf').addEventListener('click', (e) => withBusy(e.currentTarget, () => exportPdf([detailId])));
$('#exportAllPdf').addEventListener('click', (e) => {
  const ids = [...db.journals].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((j) => j.id);
  if (!ids.length) return toast('내보낼 기록이 없어요');
  withBusy(e.currentTarget, () => exportPdf(ids, `커피일기_전체_${today()}.pdf`));
});

/* ---------- 내보내기 (사진 / PDF) ---------- */
async function withBusy(btn, fn) {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = '만드는 중…';
  try { await fn(); }
  catch (err) { console.error(err); toast('내보내기에 실패했어요. 인터넷 연결을 확인해주세요.'); }
  finally { btn.disabled = false; btn.textContent = label; }
}
async function capture(j) {
  if (!window.html2canvas) throw new Error('html2canvas 로드 실패');
  const stage = $('#exportStage');
  stage.innerHTML = journalCard(j);
  if (document.fonts?.ready) await document.fonts.ready;
  try {
    return await html2canvas(stage.firstElementChild, { scale: 2, backgroundColor: '#fbf7f2', logging: false });
  } finally {
    stage.innerHTML = '';
  }
}
function fileBase(j) {
  const { b } = journalView(j);
  const name = (b?.name || b?.origin || '커피').replace(/[\\/:*?"<>|]/g, '').slice(0, 30);
  return `커피일기_${j.date || today()}_${name}`;
}
async function exportPng(id) {
  const j = db.journals.find((x) => x.id === id);
  const canvas = await capture(j);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (await download(blob, `${fileBase(j)}.png`)) toast('사진으로 저장했어요');
}
async function exportPdf(ids, filename) {
  if (!window.jspdf) throw new Error('jsPDF 로드 실패');
  const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  const pw = 210, ph = 297, m = 12;
  for (let i = 0; i < ids.length; i++) {
    const j = db.journals.find((x) => x.id === ids[i]);
    const canvas = await capture(j);
    let w = pw - m * 2;
    let h = (canvas.height / canvas.width) * w;
    if (h > ph - m * 2) { h = ph - m * 2; w = (canvas.width / canvas.height) * h; }
    if (i > 0) pdf.addPage();
    pdf.setFillColor(251, 247, 242);
    pdf.rect(0, 0, pw, ph, 'F');
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - w) / 2, m, w, h);
  }
  const first = db.journals.find((x) => x.id === ids[0]);
  if (await download(pdf.output('blob'), filename || `${fileBase(first)}.pdf`)) toast('PDF로 저장했어요');
}
/* 파일 저장: claude.ai 에서는 downloads 기능으로(저장 확인창이 뜸), 내 컴퓨터에서 열면 일반 다운로드 */
async function download(blob, name) {
  const dl = await cap('downloads');
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); return true; }
    catch (e) {
      if (e?.code !== 'declined') toast('파일을 저장하지 못했어요');
      return false;
    }
  }
  if (window.claude?.use) { toast('이 화면에서는 파일을 저장할 수 없어요'); return false; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- 레시피 전체화면 ---------- */
const recipeView = $('#recipeView');
let currentRecipe = null;
let timer = { start: 0, elapsed: 0, running: false, tick: null };

function openRecipeView(id) {
  currentRecipe = id;
  logFor = null;
  resetTimer();
  renderRecipeView();
  recipeView.hidden = false;
  document.body.style.overflow = 'hidden';
  recipeView.scrollTop = 0;
}
function closeRecipeView() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  resetTimer();
  recipeView.hidden = true;
  document.body.style.overflow = '';
  currentRecipe = null;
  logFor = null;
  journalDialog.append(journalForm); // 기록 폼은 원래 창으로 돌려놓음
}
// 작성 중인 기록이 있으면 한 번 물어보고 닫음
async function tryCloseRecipeView() {
  if (journalForm.closest('#recipeView') && !journalDraftEmpty()
    && !(await ask('작성 중인 기록이 있어요.\n저장하지 않고 닫을까요?', '닫기'))) return;
  closeRecipeView();
}

/* 왼쪽 아래 기록 칸: 일기 폼을 그대로 옮겨 와서 씀 */
let logFor = null;
function resetInlineLog() {
  const r = findRecipe(currentRecipe);
  fillJournalForm(null, { recipeId: r?.id, beanId: r?.beanId && findBean(r.beanId) ? r.beanId : '' });
  logFor = currentRecipe;
}
function mountInlineLog(reset = false) {
  const host = $('#rvLogHost');
  if (!host) return;
  host.append(journalForm);
  if (reset || logFor !== currentRecipe) resetInlineLog(); // 같은 레시피를 다시 그릴 때는 쓰던 내용 유지
}

function renderRecipeView() {
  const r = findRecipe(currentRecipe);
  if (!r) return closeRecipeView();
  grindDraft = null;
  const b = findBean(r.beanId);
  const total = toSec(r.time);
  $('#rvContent').innerHTML = `
    <div class="rv-head">
      <div class="rv-eyebrow">${serveBadge(r)}${esc(r.dripper || 'BREW RECIPE')}</div>
      <div class="rv-title">${esc(r.title)}</div>
      ${b ? `<div class="rv-bean">${esc(beanLabel(b))}${[b.origin, b.process].filter(Boolean).length ? ' — ' + esc([b.origin, b.process, b.roast != null && ROASTS[b.roast]].filter(Boolean).join(' · ')) : ''}</div>` : ''}
    </div>
    <div class="rv-grid">
      <div class="rv-col rv-left">
        <section class="rv-panel rv-stats-panel">
          <div class="rv-stats">
            <div class="rv-stat"><small>원두</small><b>${r.dose ?? '–'}<span>g</span></b></div>
            <div class="rv-stat"><small>물</small><b>${r.water ?? '–'}<span>g</span></b>
              ${r.serve === 'ice' && r.ice != null ? `<div class="sub2">+ 얼음 ${r.ice}g</div>` : ''}</div>
            <div class="rv-stat hl"><small>비율</small><b>${ratio(r.dose, r.water) ?? '–'}</b></div>
            <div class="rv-stat"><small>물 온도</small><b>${r.temp == null ? '–' : r.tempMax != null && r.tempMax !== r.temp ? `${r.temp}~${r.tempMax}` : r.temp}<span>°C</span></b></div>
            <div class="rv-stat"><small>추출 시간</small><b>${esc(r.time || '–')}</b></div>
            <div class="rv-stat grind" id="grindStat" role="button" tabindex="0" title="눌러서 클릭 수정">${grindStatView(r)}</div>
          </div>
        </section>
        <section class="rv-panel rv-log">
          <h3>Log 남기기</h3>
          <div id="rvLogHost"></div>
        </section>
      </div>
      <div class="rv-col rv-mid">
        <section class="rv-panel rv-steps">
          <div class="rv-timer">
            <div class="rv-clock" id="rvClock">0:00</div>
            <div class="rv-timer-info">
              <div class="rv-next" id="rvNext">${r.steps?.length ? '시작을 누르면 단계를 안내해요' : '브루잉 타이머'}</div>
              ${total ? `<div class="rv-progress"><i id="rvProg"></i></div>` : ''}
            </div>
            <div class="rv-timer-btns">
              <button class="go" id="rvStart">시작</button>
              <button id="rvReset">리셋</button>
            </div>
          </div>
          <h3>푸어 단계 <small>누르면 누적 물양 · 스페이스바로 시작/정지</small></h3>
          <div class="rv-step-list">
          ${r.steps?.length ? stepInfo(r).map((x, i) => `
          <div class="rv-step" data-step="${i}" role="button" tabindex="0" aria-expanded="false">
            <span class="t">${esc(x.s.t || '')}</span>
            <span class="w">${x.pour != null ? `${x.pour}g` : ''}</span>
            <span class="n">${x.s.valve ? `<b class="valve-tag ${x.s.valve}">스위치 ${VALVE_TEXT[x.s.valve]}</b>` : ''}${esc(x.s.note || '')}</span>
            <div class="rv-more">${x.cum != null ? `누적 물양 <b>${x.cum}g</b>` : ''}<span class="rv-count"></span></div>
          </div>`).join('') : '<p class="rv-empty">등록된 단계가 없어요. ‘수정’에서 추가할 수 있어요.</p>'}
          </div>
        </section>
        <section class="rv-panel rv-memo">
          <h3>메모</h3>
          ${r.memo ? `<p>${esc(r.memo)}</p>` : '<p class="rv-empty">메모가 없어요.</p>'}
        </section>
      </div>
    </div>`;
  $('#rvStart').addEventListener('click', toggleTimer);
  $('#rvReset').addEventListener('click', () => { resetTimer(); paintTimer(); });
  if (!journalDialog.open) mountInlineLog();
  timer.cur = undefined; // 새로 그린 단계에 다시 자동 펼침 적용
  paintTimer();
}
/* 단계별 정보: 저장된 w 는 누적 물양 → 이번 단계에 붓는 양(pour)은 이전 누적과의 차이 */
function stepInfo(r) {
  let prev = 0;
  return (r.steps || []).map((s) => {
    const cum = s.w ?? null;
    const pour = cum != null ? (cum >= prev ? Math.round((cum - prev) * 10) / 10 : cum) : null;
    if (cum != null) prev = cum;
    return { s, cum, pour };
  });
}
function toggleStepMore(el, open) {
  open = el.classList.toggle('open', open);
  el.classList.remove('auto'); // 직접 연 단계는 단계가 넘어가도 열린 채로
  el.setAttribute('aria-expanded', open);
}
$('#rvContent').addEventListener('click', (e) => {
  const el = e.target.closest('.rv-step');
  if (el) toggleStepMore(el);
});
$('#rvContent').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches?.('.rv-step')) { e.preventDefault(); toggleStepMore(e.target); }
});

/* 전체화면 분쇄도 카드: 누르면 클릭 수정 */
function grindStatView(r) {
  return `<small>분쇄도 <em>눌러서 수정</em></small><b>${clicksText(r)}<span>클릭</span></b>
    <div class="sub2">${esc(r.grinder || '그라인더 미지정')}</div>`;
}
let grindDraft = null;
function openGrindEdit() {
  const r = findRecipe(currentRecipe);
  if (!r || grindDraft) return;
  grindDraft = { step: stepFor(r) };
  const el = $('#grindStat');
  el.classList.add('editing');
  // 두 칸(부터 · 까지). 같은 값이면 저장할 때 한 값으로 합쳐짐
  const row = (id, label) => `
    <div class="ge-row">
      <span class="ge-label">${label}</span>
      <button type="button" data-ge="-1" data-for="${id}" aria-label="${label} 한 단계 곱게">−</button>
      <input type="number" min="0" step="${grindDraft.step}" id="${id}" aria-label="${label} 클릭" />
      <button type="button" data-ge="1" data-for="${id}" aria-label="${label} 한 단계 굵게">+</button>
      <span class="ge-unit">클릭</span>
    </div>`;
  el.innerHTML = `
    <small>분쇄도 · ${esc(r.grinder || '그라인더 미지정')}</small>
    ${row('geClicks', '부터')}
    ${row('geClicksMax', '까지')}
    <div class="ge-hint">두 값이 같으면 한 값으로 저장돼요</div>
    <div class="ge-btns">
      <button type="button" data-ge="cancel">취소</button>
      <button type="button" data-ge="save" class="go">저장</button>
    </div>`;
  $('#geClicks').value = fmtClicks(r.clicks ?? 0, grindDraft.step);
  $('#geClicksMax').value = fmtClicks(r.clicksMax ?? r.clicks ?? 0, grindDraft.step);
  $('#geClicks').focus();
}
function closeGrindEdit() {
  grindDraft = null;
  const el = $('#grindStat');
  if (!el) return;
  el.classList.remove('editing');
  el.innerHTML = grindStatView(findRecipe(currentRecipe));
}
$('#rvContent').addEventListener('click', (e) => {
  const act = e.target.closest('[data-ge]')?.dataset.ge;
  if (!act) {
    if (e.target.closest('#grindStat') && !grindDraft) openGrindEdit();
    return;
  }
  const d = grindDraft;
  if (act === 'cancel') return closeGrindEdit();
  if (act === 'save') {
    const r = findRecipe(currentRecipe);
    Object.assign(r, normGrind(num($('#geClicks').value), num($('#geClicksMax').value), d.step));
    save(); renderAll(); closeGrindEdit(); toast('분쇄도를 수정했어요');
    return;
  }
  const inp = $('#' + e.target.closest('[data-ge]').dataset.for);
  inp.value = fmtClicks(Math.max(0, roundStep((num(inp.value) ?? 0) + +act * d.step, d.step)), d.step);
});
$('#rvContent').addEventListener('keydown', (e) => {
  if (e.target.id === 'grindStat' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openGrindEdit(); }
});

function toggleTimer() {
  if (timer.running) {
    timer.elapsed += (Date.now() - timer.start) / 1000;
    timer.running = false;
    clearInterval(timer.tick);
  } else {
    timer.start = Date.now();
    timer.running = true;
    timer.tick = setInterval(paintTimer, 200);
  }
  paintTimer();
}
function resetTimer() {
  clearInterval(timer.tick);
  timer = { start: 0, elapsed: 0, running: false, tick: null };
}
function paintTimer() {
  const r = findRecipe(currentRecipe);
  if (!r || !$('#rvClock')) return;
  const sec = timer.elapsed + (timer.running ? (Date.now() - timer.start) / 1000 : 0);
  $('#rvClock').textContent = fmtSec(sec);
  const btn = $('#rvStart');
  btn.textContent = timer.running ? '일시정지' : sec > 0 ? '계속' : '시작';
  btn.classList.toggle('go', !timer.running);
  const total = toSec(r.time);
  if ($('#rvProg') && total) $('#rvProg').style.width = `${Math.min(100, (sec / total) * 100)}%`;

  const steps = r.steps || [];
  if (!steps.length || (sec === 0 && !timer.running)) {
    $$('.rv-step').forEach((el) => el.classList.remove('now', 'done'));
    $$('.rv-step.auto').forEach((el) => { el.classList.remove('open', 'auto'); el.setAttribute('aria-expanded', false); });
    timer.cur = undefined;
    return;
  }
  let cur = -1;
  steps.forEach((s, i) => { const t = toSec(s.t); if (t != null && t <= sec) cur = i; });
  $$('.rv-step').forEach((el, i) => {
    el.classList.toggle('now', i === cur);
    el.classList.toggle('done', i < cur);
  });
  // 단계가 넘어가면 다른 단계의 추가 정보는 모두 접고, 현재 단계의 추가 정보(누적 물양)만 펼침
  if (cur !== timer.cur) {
    timer.cur = cur;
    $$('.rv-step').forEach((el, i) => {
      el.classList.toggle('open', i === cur);
      el.classList.toggle('auto', i === cur);
      el.setAttribute('aria-expanded', i === cur);
    });
    // 넓은 화면에서 단계 목록이 길면 현재 단계가 보이도록 목록만 스크롤
    const list = $('.rv-step-list'), curEl = $$('.rv-step')[cur];
    if (list && curEl && list.scrollHeight > list.clientHeight) {
      list.scrollTo({ top: curEl.offsetTop - list.offsetTop - 40, behavior: 'smooth' });
    }
  }
  const info = stepInfo(r);
  const ni = info.findIndex((x, i) => i > cur && toSec(x.s.t) != null);
  const next = ni >= 0 ? info[ni] : null;
  const nextEl = $('#rvNext');
  if (next) nextEl.textContent = `다음 ${fmtSec(toSec(next.s.t) - sec)} 후 → ${[next.s.valve && `스위치 ${VALVE_TEXT[next.s.valve]}`, next.pour != null && `${next.pour}g 붓기 (누적 ${next.cum}g)`, next.s.note].filter(Boolean).join(' · ')}`;
  else if (total && sec >= total) nextEl.textContent = '추출 완료! ☕';
  else nextEl.textContent = total ? `완료까지 ${fmtSec(total - sec)}` : '마지막 단계';

  // 현재 단계 안에서 초가 흘러감: 남은 시간 + 띠 안쪽이 차오름
  const t0 = cur >= 0 ? toSec(steps[cur].t) : null;
  const t1 = next ? toSec(next.s.t) : total && total > (t0 ?? 0) ? total : null;
  $$('.rv-step').forEach((el, i) => {
    const count = $('.rv-count', el);
    if (i !== cur || t0 == null) { if (count) count.textContent = ''; el.style.removeProperty('--p'); return; }
    if (t1 != null) {
      const left = Math.max(0, t1 - sec);
      count.textContent = `${next ? '다음 단계까지' : '완료까지'} ${fmtSec(left)}`;
      el.style.setProperty('--p', `${Math.min(100, ((sec - t0) / (t1 - t0)) * 100)}%`);
    } else {
      count.textContent = `${fmtSec(sec - t0)} 경과`;
      el.style.removeProperty('--p');
    }
  });
}
$('#rvClose').addEventListener('click', tryCloseRecipeView);
$('#rvEdit').addEventListener('click', () => openRecipe(currentRecipe));
$('#rvDelete').addEventListener('click', async () => {
  if (!(await ask('이 레시피를 삭제할까요?\n이미 남긴 일기에는 레시피 내용이 그대로 남아요.', '삭제'))) return;
  db.recipes = db.recipes.filter((r) => r.id !== currentRecipe);
  save(); closeRecipeView(); renderAll(); toast('레시피를 삭제했어요');
});
$('#rvFull').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else recipeView.requestFullscreen?.().catch(() => toast('이 브라우저는 전체화면을 지원하지 않아요'));
});
document.addEventListener('fullscreenchange', () => {
  $('#rvFull').textContent = document.fullscreenElement ? '⛶ 전체화면 해제' : '⛶ 전체화면';
});
document.addEventListener('keydown', (e) => {
  if (recipeView.hidden || $$('dialog').some((d) => d.open)) return;
  if (e.key === 'Escape' && !document.fullscreenElement && !e.target.closest?.('input, textarea, select')) tryCloseRecipeView();
  // 스페이스바: 시작 / 일시정지 (글자 입력 중이거나 분쇄도 카드를 누른 경우는 제외)
  if (e.key === ' ' && !e.defaultPrevented && !e.target.closest?.('input, textarea, select, [contenteditable], #grindStat')) {
    e.preventDefault(); // 포커스된 버튼이 함께 눌리지 않도록
    if (!e.repeat) toggleTimer();
  }
});
// 일부 브라우저는 스페이스를 뗄 때 포커스된 버튼을 누르므로 그것도 막음
document.addEventListener('keyup', (e) => {
  if (recipeView.hidden || e.key !== ' ' || $$('dialog').some((d) => d.open)) return;
  if (e.target.closest?.('button') && !e.target.closest('#grindStat')) e.preventDefault();
});

/* ---------- 목록 클릭 위임 ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-new],[data-edit-bean],[data-del-bean],[data-open-bean],[data-open-recipe],[data-open-journal]');
  if (!t) return;
  const d = t.dataset;
  if (d.new === 'bean') openBean();
  else if (d.new === 'recipe') openRecipe();
  else if (d.new === 'journal') openJournal();
  else if (d.editBean) openBean(d.editBean);
  else if (d.delBean) deleteBean(d.delBean);
  else if (d.openBean) openBeanDetail(d.openBean);
  else if (d.openRecipe) openRecipeView(d.openRecipe);
  else if (d.openJournal) openDetail(d.openJournal);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches?.('[data-open-journal]')) openDetail(e.target.dataset.openJournal);
  if (e.key === 'Enter' && e.target.matches?.('[data-open-bean]')) openBeanDetail(e.target.dataset.openBean);
});

/* ---------- 백업 / 불러오기 ---------- */
$('#backupBtn').addEventListener('click', async () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  if (await download(blob, `brewingnote_backup_${today()}.json`)) toast('백업 파일을 저장했어요');
});
$('#importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = normalize(JSON.parse(await file.text()));
    const count = data.beans.length + data.recipes.length + data.journals.length;
    if (!count) return toast('불러올 데이터가 없는 파일이에요');
    if (!(await ask(`원두 ${data.beans.length} · 레시피 ${data.recipes.length} · 기록 ${data.journals.length}개를 불러옵니다.\n현재 데이터는 백업 내용으로 바뀌어요. 계속할까요?`, '불러오기'))) return;
    db = data;
    save(); renderAll(); toast('백업을 불러왔어요');
  } catch (err) {
    toast('올바른 백업 파일이 아니에요');
  }
});

/* ---------- 토스트 ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- 확인 창 (claude.ai 에서는 브라우저 confirm 창이 막혀 있어서 직접 만든 창 사용) ---------- */
let askResolve = null;
function ask(msg, okLabel = '확인') {
  const d = $('#askDialog');
  if (askResolve) finishAsk(false);
  $('#askMsg').textContent = msg;
  $('#askOk').textContent = okLabel;
  d.showModal();
  $('#askCancel').focus();
  return new Promise((res) => { askResolve = res; });
}
function finishAsk(ok) {
  const res = askResolve;
  askResolve = null;
  const d = $('#askDialog');
  if (d.open) d.close();
  res?.(ok);
}
$('#askOk').addEventListener('click', (e) => { e.preventDefault(); finishAsk(true); });
$('#askCancel').addEventListener('click', (e) => { e.preventDefault(); finishAsk(false); });
$('#askDialog').addEventListener('close', () => { if (askResolve) finishAsk(false); }); // Esc · 바깥 클릭 = 취소

/* ---------- 클라우드 동기화 (claude.ai 에서 열었을 때만) ----------
   항목 하나 = 문서 하나 (data/users/<내 id>/<b|r|j>_<항목 id>) — 내 계정에서만 읽고 쓸 수 있는 개인 저장소.
   base = 마지막으로 서버와 맞춰진 상태. 내 기기에서 바뀐 것(local ≠ base)은 올리고,
   다른 기기에서 바뀐 것(remote ≠ base)은 받아옴. 둘 다 바뀌었으면 내 기기 쪽을 우선. */
function cap(name) {
  if (!window.claude?.use) return Promise.resolve(null);
  return window.claude.use(name).catch(() => null);
}
const KINDS = ['beans', 'recipes', 'journals'];
const cloud = { col: null, uid: null, base: new Map(), ready: false, pushing: false, again: false, timer: null, retry: null };
const docKey = (kind, id) => `${kind[0]}_${String(id).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_')}`.slice(0, 190);
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map((kk) => [kk, x[kk]])) : x));
function localMap() {
  const m = new Map();
  KINDS.forEach((kind) => db[kind].forEach((item) => m.set(docKey(kind, item.id), { kind, s: stable(item) })));
  return m;
}
const baseKey = () => `brewnote:base:${cloud.uid}`;
function saveBase() {
  try { localStorage.setItem(baseKey(), JSON.stringify(Object.fromEntries(cloud.base))); } catch (e) {}
}
function loadBase() {
  try {
    const raw = localStorage.getItem(baseKey());
    if (raw) return new Map(Object.entries(JSON.parse(raw)));
  } catch (e) {}
  return null;
}
function hasLocalChanges() {
  const local = localMap();
  if ([...cloud.base.keys()].some((k) => !local.has(k))) return true;
  return [...local].some(([k, v]) => cloud.base.get(k) !== v.s);
}

const SYNC_TEXT = {
  local: ['이 기기에만 저장', '배포된 사이트 주소로 열면 다른 기기와 동기화돼요'],
  login: ['비밀번호 필요', '눌러서 동기화 비밀번호를 입력해 주세요. 그동안 바꾼 내용은 이 기기에 저장돼 있어요.'],
  loading: ['불러오는 중…', ''],
  saving: ['저장 중…', ''],
  ok: ['동기화됨', 'PC · 아이패드에서 같은 데이터를 볼 수 있어요'],
  slow: ['연결 확인 중', '서버에 아직 연결되지 않았어요. 이 기기에는 저장되고, 연결되면 올라가요.'],
  error: ['동기화 안 됨', '서버에 저장하지 못했어요. 이 기기에는 저장돼 있고, 눌러서 다시 시도할 수 있어요.'],
  nocloud: ['이 기기에만 저장', '로그인한 상태에서 열어야 다른 기기와 동기화돼요'],
};
function setSync(state) {
  const el = $('#syncState');
  el.hidden = false;
  el.dataset.state = state;
  el.textContent = SYNC_TEXT[state][0];
  el.title = SYNC_TEXT[state][1];
}
$('#syncState').addEventListener('click', async () => {
  if ($('#syncState').dataset.state === 'login') {
    if (!(await unlockServer(false))) return;
    if (cloud.col) { schedulePush(0); window.dispatchEvent(new Event('focus')); }
    else initServer();
  } else if (cloud.col && cloud.ready) schedulePush(0);
});

function schedulePush(delay = 500) {
  if (!cloud.ready) return;
  clearTimeout(cloud.timer);
  clearTimeout(cloud.retry);
  setSync('saving');
  cloud.timer = setTimeout(push, delay);
}
async function push() {
  if (cloud.pushing) { cloud.again = true; return; }
  cloud.pushing = true;
  try {
    do {
      cloud.again = false;
      const local = localMap();
      for (const [key, v] of local) {
        if (cloud.base.get(key) === v.s) continue;
        await cloud.col.doc(key).set({ kind: v.kind, item: JSON.parse(v.s) });
        cloud.base.set(key, v.s);
      }
      for (const key of [...cloud.base.keys()]) {
        if (local.has(key)) continue;
        await cloud.col.doc(key).delete();
        cloud.base.delete(key);
      }
      saveBase();
    } while (cloud.again);
    setSync('ok');
  } catch (e) {
    console.error('sync', e);
    saveBase();
    if (e?.code === 'quota_exceeded') toast('저장 공간이 가득 찼어요. 오래된 기록을 지운 뒤 다시 저장해주세요.');
    setSync(e?.code === 'login' ? 'login' : 'error');
    // 일시적인 문제면 잠시 후 한 번 더
    if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') {
      cloud.retry = setTimeout(() => schedulePush(0), 4000 + Math.random() * 3000);
    }
  } finally {
    cloud.pushing = false;
  }
}
function applyRemote(snap) {
  const remote = new Map();
  snap.docs.forEach((d) => {
    const body = d.data();
    if (body && KINDS.includes(body.kind) && body.item && body.item.id != null) remote.set(d.id, { kind: body.kind, s: stable(body.item) });
  });
  const local = localMap();
  let changed = false;
  for (const key of new Set([...remote.keys(), ...cloud.base.keys()])) {
    const r = remote.get(key), b = cloud.base.get(key), l = local.get(key);
    const rs = r?.s, ls = l?.s;
    if (rs === b) continue;            // 서버 쪽 변화 없음
    if (ls === rs) {                   // 이미 같은 내용 (내가 방금 올린 것 등)
      if (rs === undefined) cloud.base.delete(key); else cloud.base.set(key, rs);
      continue;
    }
    if (ls !== b) continue;            // 양쪽 다 바뀜 → 내 기기 쪽 유지 (곧 올라감)
    // 다른 기기에서 바뀐 것 → 반영
    const kind = (r || l).kind;
    const list = db[kind];
    const id = JSON.parse(rs ?? ls).id;
    const i = list.findIndex((x) => x.id === id);
    if (rs === undefined) { if (i >= 0) list.splice(i, 1); cloud.base.delete(key); }
    else {
      const item = JSON.parse(rs);
      if (i >= 0) list[i] = item; else list.push(item);
      cloud.base.set(key, rs);
    }
    changed = true;
  }
  saveBase();
  if (changed) { saveLocal(); renderAll(); }
  if (!snap.metadata.fromCache && !cloud.ready) {
    cloud.ready = true;
    clearTimeout(cloud.slowTimer);
  }
  if (cloud.ready) {
    if (hasLocalChanges()) schedulePush(0);
    else if (!cloud.pushing && $('#syncState').dataset.state !== 'saving') setSync('ok');
  }
}
/* 저장소 선택: claude.ai → claude.ai 저장소 / Cloudflare 사이트 → /api/items (D1) / 파일로 열면 → 이 기기에만 */
async function initCloud() {
  if (window.claude?.use) return initClaude();
  if (/^https?:$/.test(location.protocol) && (await initServer())) return;
  setSync('local');
}
function startSync(uid, col) {
  cloud.uid = uid;
  cloud.col = col;
  // 처음 연 기기: 샘플 데이터는 서버에 올리지 않음(서버에 없으면 지워짐). 원래 쓰던 데이터가 있으면 올림.
  const saved = loadBase();
  if (saved) cloud.base = saved;
  else if (seededNow) cloud.base = new Map([...localMap()].map(([k, v]) => [k, v.s]));
  cloud.slowTimer = setTimeout(() => { if (!cloud.ready) setSync('slow'); }, 10000);
  cloud.col.onSnapshot(applyRemote, (e) => { console.error('sync', e); setSync(e?.code === 'login' ? 'login' : 'error'); });
}
async function initClaude() {
  setSync('loading');
  const [store, user] = await Promise.all([cap('db'), cap('user')]);
  const id = await user?.id?.().catch(() => null);
  if (!store || !id) { setSync('nocloud'); return; }
  startSync(id, store.collection(`data/users/${id}`));
}

/* Cloudflare Pages: functions/api/items.js 가 D1 에 저장. 비밀번호(x-brew-key)가 맞아야 읽고 씀.
   비밀번호는 기기마다 한 번 입력하면 이 브라우저에 기억됨 */
const KEY_STORE = 'brewnote:key';
const getKey = () => { try { return localStorage.getItem(KEY_STORE) || ''; } catch (e) { return ''; } };
async function serverApi(method, body, key = getKey()) {
  let res;
  try {
    res = await fetch('/api/items', {
      method,
      credentials: 'same-origin',
      redirect: 'manual',
      cache: 'no-store',
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { 'x-brew-key': key } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) { throw { code: 'unavailable', message: String(e) }; }
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) throw { code: 'login', message: `HTTP ${res.status}` };
  if (res.status === 404) throw { code: 'no_api', message: 'HTTP 404' };
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw { code: res.status >= 500 || !data ? 'unavailable' : 'invalid_argument', message: data?.error || `HTTP ${res.status}` };
  return data;
}
/* 비밀번호 입력 창. 서버에 맞는지 확인하고 맞으면 저장 → true, '나중에' → false */
let keyResolve = null;
function unlockServer(wrong) {
  const d = $('#keyDialog');
  $('#keyErr').hidden = !wrong;
  $('#keyInput').value = '';
  if (!d.open) d.showModal();
  $('#keyInput').focus();
  return new Promise((res) => { keyResolve = res; });
}
function finishKey(ok) {
  const res = keyResolve;
  keyResolve = null;
  if ($('#keyDialog').open) $('#keyDialog').close();
  res?.(ok);
}
$('#keyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('#keyInput').value;
  if (!key) return;
  const btn = $('#keyOk');
  btn.disabled = true;
  try {
    await serverApi('GET', null, key);
    try { localStorage.setItem(KEY_STORE, key); } catch (err) {}
    finishKey(true);
  } catch (err) {
    if (err.code === 'login') { $('#keyErr').hidden = false; $('#keyInput').select(); }
    else toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해주세요.');
  } finally { btn.disabled = false; }
});
$('#keyCancel').addEventListener('click', () => finishKey(false));
$('#keyDialog').addEventListener('close', () => { if (keyResolve) finishKey(false); });

async function initServer() {
  setSync('loading');
  let first;
  try { first = await serverApi('GET'); }
  catch (e) {
    if (e.code === 'login') {
      // 처음 연 기기거나 비밀번호가 바뀜 → 입력 받기
      setSync('login');
      if (!(await unlockServer(!!getKey()))) return true;
      setSync('loading');
      try { first = await serverApi('GET'); } catch (e2) { setSync(e2.code === 'login' ? 'login' : 'error'); return true; }
    } else {
      if (e.code !== 'no_api') console.error('sync', e);
      return false; // API 가 없는 곳(일반 웹서버 등) → 이 기기에만 저장
    }
  }
  if (!Array.isArray(first.items)) return false;
  let next = null, onError = null, inflight = 0, seq = 0, soon = null;
  const deliver = (items) => next?.({
    docs: items.map((it) => ({ id: it.key, data: () => ({ kind: it.kind, item: it.item }) })),
    metadata: { fromCache: false, hasPendingWrites: false },
  });
  const poll = async () => {
    if (document.hidden || !next) return;
    const started = seq;
    try {
      const { items } = await serverApi('GET');
      // 읽는 동안 내가 뭔가 올렸으면 이 결과는 낡았을 수 있음 → 버리고 조금 뒤 다시 읽기
      if (inflight || seq !== started) { refreshSoon(); return; }
      deliver(items);
    } catch (e) {
      if (e.code === 'login') onError?.(e);
    }
  };
  const refreshSoon = () => { clearTimeout(soon); soon = setTimeout(poll, 400); };
  const write = async (body) => {
    inflight++; seq++;
    try { await serverApi('POST', body); }
    finally { inflight--; refreshSoon(); }
  };
  startSync('cf', {
    doc: (key) => ({
      set: (data) => write({ set: [{ key, kind: data.kind, item: data.item }] }),
      delete: () => write({ del: [key] }),
    }),
    onSnapshot(fn, err) {
      next = fn; onError = err;
      deliver(first.items);
      // 다른 기기에서 바꾼 것 받아오기: 화면을 보고 있을 때 15초마다 + 앱으로 돌아왔을 때 바로
      setInterval(poll, 15000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
      window.addEventListener('focus', poll);
      return () => {};
    },
  });
  return true;
}

/* ---------- 시작 ---------- */
renderAll();
initCloud();
try {
  const saved = localStorage.getItem('brewnote:tab');
  if (saved && $(`[data-tab="${saved}"]`)) showTab(saved);
} catch (e) {}
