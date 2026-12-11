/* مصنع التطبيقات — تطبيق ويب مستقل
   كل البيانات محلية في المتصفح (localStorage) + تصدير/استيراد JSON.
   لا يوجد أي وسيط خارجي أو مزامنة سحابية. */

/* ================= البيانات ================= */
const KEY = 'appfactory/v2';
const OLD_KEY = 'appfactory/v1';
const DRAFT_KEY = 'appfactory/draft';
const PLATFORMS = ['أندرويد', 'ويب', 'الاتنين'];
const LATE_DAYS = 14;
const STAGE_SEED = [
  { id: 'st-ideas', name: 'الأفكار', desc: 'عصف ذهني وتحقق من الفكرة قبل أي كود', color: '#35d6b0' },
  { id: 'st-design', name: 'التصميم', desc: 'واجهات وتجربة المستخدم', color: '#5aa9ff' },
  { id: 'st-code', name: 'البرمجة', desc: 'بناء التطبيق وربط الوظائف', color: '#f5b642' },
  { id: 'st-qa', name: 'الاختبار والجودة', desc: 'تجربة، أخطاء، وأداء', color: '#b07cff' },
  { id: 'st-publish', name: 'النشر والمتاجر', desc: 'متطلبات المتجر ورفع النسخة', color: '#4dd0e1' },
  { id: 'st-support', name: 'التحديث والدعم', desc: 'تحديثات وملاحظات المستخدمين', color: '#f26d6d' },
];

function uid(prefix) {
  return prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}
function dayOffset(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function today() { return dayOffset(0); }

function seedState() {
  return {
    version: 1,
    meta: {
      name: 'مصنع التطبيقات',
      sub: 'من الفكرة للمتجر',
      note: 'مكتب افتراضي لإدارة بناء التطبيقات من الفكرة لحد المتجر.',
    },
    departments: STAGE_SEED.map((d) => ({ ...d })),
    members: [
      { id: 'm-owner', name: 'السيد محمد', title: 'المالك', type: 'owner', deptId: 'st-ideas', status: 'متاح' },
      { id: 'm-assist', name: 'مساعد التخطيط', title: 'مساعد', type: 'assistant', deptId: 'st-ideas', status: 'متاح' },
      { id: 'm-design', name: 'مصمم الواجهات', title: 'عضو فريق', type: 'member', deptId: 'st-design', status: 'مشغول' },
      { id: 'm-dev', name: 'مطور التطبيقات', title: 'عضو فريق', type: 'member', deptId: 'st-code', status: 'مشغول' },
      { id: 'm-qa', name: 'مسؤول الجودة', title: 'عضو فريق', type: 'member', deptId: 'st-qa', status: 'متاح' },
      { id: 'm-pub', name: 'مسؤول النشر', title: 'عضو فريق', type: 'member', deptId: 'st-publish', status: 'متاح' },
    ],
    apps: [
      { id: 'a-1', name: 'مذكرة المصروفات', idea: 'تسجيل المصاريف اليومية بسرعة ومن غير تعقيد', platform: 'أندرويد', stageId: 'st-code', updatedAt: dayOffset(-3), notes: 'شاشة الإضافة خلصت، فاضل التقارير الشهرية.', link: '', ownerId: 'm-dev', demo: true },
      { id: 'a-2', name: 'قارئ الأخبار', idea: 'متابعة الأخبار المحلية في مكان واحد', platform: 'ويب', stageId: 'st-design', updatedAt: dayOffset(-6), notes: 'محتاج قرار في شكل الصفحة الرئيسية.', link: '', ownerId: 'm-design', demo: true },
      { id: 'a-3', name: 'حاسبة القروض', idea: 'حساب القسط الشهري ومقارنة العروض', platform: 'الاتنين', stageId: 'st-qa', updatedAt: dayOffset(-2), notes: 'الاختبار على أندرويد قديم لسه.', link: '', ownerId: 'm-qa', demo: true },
      { id: 'a-4', name: 'منظّم الملفات', idea: 'ترتيب ملفات الجهاز تلقائيًا', platform: 'أندرويد', stageId: 'st-publish', updatedAt: dayOffset(-1), notes: 'محتاج صور المتجر ووصف قصير.', link: '', ownerId: 'm-pub', demo: true },
      { id: 'a-5', name: 'لوحة متابعة العمل', idea: 'متابعة المهام والتسليمات في مكان واحد', platform: 'ويب', stageId: 'st-support', updatedAt: dayOffset(-9), notes: 'بيتحدّث كل أسبوعين.', link: '', ownerId: 'm-owner', demo: true },
      { id: 'a-6', name: 'تطبيق الأذكار', idea: 'أذكار يومية بتنبيه بسيط', platform: 'أندرويد', stageId: 'st-ideas', updatedAt: dayOffset(-18), notes: 'الفكرة متوقفة لحد ما نقرر الشكل.', link: '', ownerId: 'm-assist', demo: true },
    ],
  };
}

/* ================= التخزين ================= */
const store = {
  state: seedState(),
  saveOk: true,
  source: 'seed',        // file | local | seed
  fileUpdatedAt: null,   // تاريخ آخر تحديث في data.json
  baseUpdatedAt: null,   // تاريخ الملف اللي اتبنت عليه النسخة المحلية
  dirty: false,          // فيه تعديلات محلية لسه مش في الملف

  loadLocal() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const box = JSON.parse(raw);
        if (box && box.state && Array.isArray(box.state.apps)) {
          this.state = normalize(box.state);
          this.baseUpdatedAt = box.baseUpdatedAt || null;
          this.fileUpdatedAt = box.fileUpdatedAt || null;
          this.dirty = !!box.dirty;
          this.source = 'local';
          return true;
        }
      }
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        const legacy = JSON.parse(old);
        if (legacy && Array.isArray(legacy.apps)) {
          this.state = normalize(legacy);
          this.dirty = true;
          this.source = 'local';
          return true;
        }
      }
    } catch (e) {
      /* تخزين مش متاح */
    }
    return false;
  },

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 2,
        state: this.state,
        baseUpdatedAt: this.baseUpdatedAt,
        fileUpdatedAt: this.fileUpdatedAt,
        dirty: this.dirty,
      }));
      this.saveOk = true;
      return true;
    } catch (e) {
      this.saveOk = false;
      return false;
    }
  },

  markDirty() {
    this.dirty = true;
    return this.save();
  },

  dept(id) { return this.state.departments.find((d) => d.id === id); },
  member(id) { return this.state.members.find((m) => m.id === id); },
  appsIn(stageId) { return this.state.apps.filter((a) => a.stageId === stageId); },
  visibleApps() {
    if (role === 'owner') return this.state.apps;
    return this.state.apps.filter((a) => a.ownerId === role);
  },
};


function normalize(s) {
  s.version = 1;
  s.meta = Object.assign({ name: 'مصنع التطبيقات', sub: 'من الفكرة للمتجر', note: '' }, s.meta || {});
  s.departments = (s.departments || []).map((d) => ({
    id: d.id || uid('st'),
    name: String(d.name || 'مرحلة').slice(0, 40),
    desc: String(d.desc || '').slice(0, 120),
    color: /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#5aa9ff',
  }));
  if (!s.departments.length) s.departments = STAGE_SEED.map((d) => ({ ...d }));
  const stageIds = new Set(s.departments.map((d) => d.id));
  s.members = (s.members || []).map((m) => ({
    id: m.id || uid('m'),
    name: String(m.name || 'عضو').slice(0, 40),
    title: String(m.title || 'عضو فريق').slice(0, 40),
    type: m.type === 'owner' || m.type === 'assistant' ? m.type : 'member',
    deptId: stageIds.has(m.deptId) ? m.deptId : s.departments[0].id,
    status: ['متاح', 'مشغول', 'بعيد'].includes(m.status) ? m.status : 'متاح',
  }));
  s.apps = (s.apps || []).map((a) => ({
    id: a.id || uid('a'),
    name: String(a.name || 'تطبيق').slice(0, 60),
    idea: String(a.idea || '').slice(0, 160),
    platform: PLATFORMS.includes(a.platform) ? a.platform : 'أندرويد',
    stageId: stageIds.has(a.stageId) ? a.stageId : s.departments[0].id,
    updatedAt: /^\d{4}-\d{2}-\d{2}$/.test(a.updatedAt || '') ? a.updatedAt : today(),
    notes: String(a.notes || '').slice(0, 600),
    link: /^https?:\/\//i.test(String(a.link || '')) ? String(a.link).slice(0, 300) : '',
    ownerId: a.ownerId && s.members.some((m) => m.id === a.ownerId) ? a.ownerId : '',
    demo: !!a.demo,
  }));
  return s;
}

/* ================= مساعدات ================= */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  try {
    return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
  } catch (e) {
    return iso.slice(5);
  }
}
function daysSince(iso) {
  if (!iso) return 0;
  const d = new Date(iso + 'T12:00:00').getTime();
  return Math.max(0, Math.floor((Date.now() - d) / 86400000));
}
const LAST_STAGE = 'st-support';
function isLate(a) { return a.stageId !== LAST_STAGE && daysSince(a.updatedAt) > LATE_DAYS; }
function isReady(a) { return a.stageId === 'st-publish'; }
function stageColor(id) { const d = store.dept(id); return d ? d.color : '#5aa9ff'; }
function stageName(id) { const d = store.dept(id); return d ? d.name : 'بدون مرحلة'; }
function nextStage(id) {
  const list = store.state.departments;
  const i = list.findIndex((d) => d.id === id);
  return i >= 0 && i < list.length - 1 ? list[i + 1] : null;
}
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2600);
}
function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  try {
    return d.toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function updatedLine() {
  if (store.source === 'seed') return 'لسه مفيش ملف بيانات — دي نسخة البداية';
  if (!store.fileUpdatedAt) {
    if (store.dirty) return 'نسخة محلية على الجهاز · عندك تعديلات لسه مش في الملف';
    return 'نسخة محلية على الجهاز (ملف data.json مش متاح)';
  }
  const base = `آخر تحديث: ${fmtDateTime(store.fileUpdatedAt)}`;
  if (store.dirty) return base + ' · عندك تعديلات محلية لسه مش في الملف';
  return base;
}

function updatedLineHTML() {
  const warn = store.dirty || !store.fileUpdatedAt;
  return `<div class="tiny" id="updatedLine" style="margin-top:2px;color:${warn ? '#ffd58a' : 'var(--muted)'}">${esc(updatedLine())}</div>`;
}

function chipState() {
  const el = document.getElementById('saveChip');
  if (!el) return;
  if (!store.saveOk) {
    el.textContent = 'الحفظ اتقفل — صدّر نسخة';
    el.className = 'chip warn';
  } else {
    el.textContent = 'محفوظ على الجهاز';
    el.className = 'chip ok';
  }
}

/* ================= الحالة العامة ================= */
let role = 'owner';
let office = null;
let officeToken = 0;
let officeFailed = false;
const ROUTES = ['office', 'dashboard', 'apps', 'stages', 'settings'];
const TABS = [
  ['office', 'المكتب 3D'],
  ['dashboard', 'اللوحة'],
  ['apps', 'التطبيقات'],
  ['stages', 'المراحل'],
  ['settings', 'الإعدادات'],
];
function route() {
  const h = (location.hash || '').replace('#', '');
  if (ROUTES.includes(h)) return h;
  return window.innerWidth < 700 ? 'dashboard' : 'office';
}

/* ================= الرسم ================= */
function render() {
  chipState();
  renderTabs();
  renderRole();
  const r = route();
  const view = document.getElementById('view');
  if (r !== 'office') officeToken++;
  if (office && r !== 'office') { office.dispose(); office = null; }
  if (r === 'office') renderOffice(view);
  else if (r === 'dashboard') renderDashboard(view);
  else if (r === 'apps') renderApps(view);
  else if (r === 'stages') renderStages(view);
  else renderSettings(view);
}

function renderTabs() {
  const r = route();
  document.getElementById('tabs').innerHTML = TABS.map(([id, label]) =>
    `<button class="tab" data-act="tab" data-view="${id}" ${id === r ? 'aria-current="page"' : ''}>${label}</button>`
  ).join('');
  document.getElementById('brandName').textContent = store.state.meta.name || 'مصنع التطبيقات';
  document.getElementById('brandSub').textContent = store.state.meta.sub || 'من الفكرة للمتجر';
}

function renderRole() {
  const sel = document.getElementById('roleSelect');
  const opts = [['owner', 'المالك (كل التطبيقات)']].concat(
    store.state.members.filter((m) => m.type !== 'owner').map((m) => [m.id, m.name])
  );
  sel.innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}" ${v === role ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const banner = document.getElementById('roleBanner');
  if (role !== 'owner') {
    const m = store.member(role);
    banner.hidden = false;
    banner.textContent = `بتشوف شغل ${m ? m.name : 'عضو'} بس — التطبيقات اللي مسؤول عنها.`;
  } else {
    banner.hidden = true;
  }
}

/* ---------- المكتب 3D ---------- */
async function initOffice(canvas, token) {
  let mod = null;
  try {
    mod = await import('./office3d.js');
  } catch (e) {
    mod = null;
  }
  if (!mod || typeof mod.createOffice !== 'function') { failOffice(token); return; }
  let inst = null;
  try {
    inst = await mod.createOffice(canvas, {
      onSelect: (sel) => {
        if (sel.kind === 'app') openAppPanel(sel.id);
        else if (sel.kind === 'member') openMemberPanel(sel.id);
        else if (sel.kind === 'dept') openStagePanel(sel.id);
        else if (sel.kind === 'view') { location.hash = '#' + sel.id; }
      },
    });
  } catch (e) {
    inst = null;
  }
  if (token !== officeToken || route() !== 'office') {
    if (inst && inst.dispose) inst.dispose();
    return;
  }
  if (!inst) { failOffice(token); return; }
  office = inst;
  office.update(store.state, boardHelpers);
  office.start();
}

function failOffice(token) {
  if (token !== officeToken) return;
  officeFailed = true;
  const stage = document.getElementById('officeStage');
  if (!stage) return;
  stage.innerHTML = `<div class="office-fallback">
        <div class="card" style="max-width:420px">
          <h3 style="margin-bottom:8px">المتصفح ده مش قادر يشغّل العرض ثلاثي الأبعاد</h3>
          <p class="small muted" style="margin:0 0 12px">استخدم اللوحة السريعة (2D) — فيها نفس الوظائف.</p>
          <button class="btn primary" data-act="to-2d">افتح اللوحة السريعة</button>
        </div>
      </div>`;
}

function renderOffice(view) {
  if (!office) {
    view.innerHTML = `
      <div id="officeStage">
        <canvas id="officeCanvas"></canvas>
        <div class="office-overlay">
          <div class="office-help">اسحب للدوران · عجلة الماوس أو إصبعان للتقريب · اضغط على تطبيق أو قسم أو لوحة لفتحها</div>
          <div class="office-legend" id="officeLegend"></div>
          <div class="office-tools">
            <button class="pill" data-act="reset-camera">إعادة ضبط الكاميرا</button>
            <button class="pill" data-act="to-2d">اللوحة السريعة (2D)</button>
          </div>
        </div>
      </div>`;
    const canvas = document.getElementById('officeCanvas');
    officeFailed = false;
    const token = ++officeToken;
    initOffice(canvas, token);
  } else {
    office.update(store.state, boardHelpers);
    office.resize();
  }
  const legend = document.getElementById('officeLegend');
  if (legend) {
    const items = store.state.departments.map((d) =>
      `<button class="pill" data-act="focus" data-kind="dept" data-id="${esc(d.id)}">${esc(d.name)}</button>`
    );
    items.push(`<button class="pill" data-act="focus" data-kind="reception" data-id="">الاستقبال</button>`);
    items.push(`<button class="pill" data-act="focus" data-kind="meeting" data-id="">غرفة الاجتماعات</button>`);
    items.push(`<button class="pill" data-act="tab" data-view="stages">لوحة المراحل</button>`);
    legend.innerHTML = items.join('');
  }
}

const boardHelpers = {
  statusGroups(state) {
    const late = state.apps.filter(isLate);
    const ready = state.apps.filter(isReady);
    const live = state.apps.filter((a) => a.stageId === LAST_STAGE);
    const wip = state.apps.filter((a) => a.stageId !== LAST_STAGE && !isReady(a));
    return [
      { name: 'قيد الشغل', count: wip.length, color: '#f5b642', items: wip.slice(0, 3).map((a) => a.name) },
      { name: 'جاهز للنشر', count: ready.length, color: '#35d6b0', items: ready.slice(0, 3).map((a) => a.name) },
      { name: 'متأخر', count: late.length, color: '#f26d6d', items: late.slice(0, 3).map((a) => a.name) },
      { name: 'بيتحدّث', count: live.length, color: '#5aa9ff', items: live.slice(0, 3).map((a) => a.name) },
    ];
  },
  readyLine(state) {
    return `${state.apps.length} تطبيق · ${state.apps.filter(isReady).length} جاهز للنشر`;
  },
};

/* ---------- اللوحة ---------- */
function renderDashboard(view) {
  const apps = store.visibleApps();
  const late = apps.filter(isLate);
  const ready = apps.filter(isReady);
  const live = apps.filter((a) => a.stageId === LAST_STAGE);
  const wip = apps.filter((a) => a.stageId !== LAST_STAGE && !isReady(a));
  const max = Math.max(1, ...store.state.departments.map((d) => apps.filter((a) => a.stageId === d.id).length));

  const recent = apps.slice().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 5);

  view.innerHTML = `<div class="wrap">
    <div class="section">
      <div class="section-head">
        <div>
          <h2>مصنع التطبيقات</h2>
          ${updatedLineHTML()}
        </div>
        <div class="row">
          <span class="hint">${esc(store.state.meta.note || '')}</span>
          <button class="btn primary" data-act="new-app">+ تطبيق جديد</button>
        </div>
      </div>
      <div class="grid g4">
        <div class="kpi"><b>${apps.length}</b><span>إجمالي التطبيقات</span></div>
        <div class="kpi"><b>${wip.length}</b><span>قيد الشغل</span></div>
        <div class="kpi"><b style="color:#8ff0d6">${ready.length}</b><span>جاهز للنشر</span></div>
        <div class="kpi"><b style="color:#ffb0b0">${late.length}</b><span>متأخر</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>التطبيقات في كل مرحلة</h2><span class="hint">${live.length} بيتحدّث</span></div>
      <div class="card stack">
        ${store.state.departments.map((d) => {
          const n = apps.filter((a) => a.stageId === d.id).length;
          return `<button class="stage-bar" data-act="focus-stage" data-id="${esc(d.id)}" style="background:none;border:0;padding:4px 0;text-align:start;width:100%">
            <span class="nm"><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${d.color};margin-inline-end:6px"></span>${esc(d.name)}</span>
            <span class="track"><i style="width:${Math.round((n / max) * 100)}%;background:${d.color}"></i></span>
            <span class="ct">${n}</span>
          </button>`;
        }).join('')}
      </div>
    </div>

    <div class="grid g2 section">
      <div>
        <div class="section-head"><h2>محتاج حركة</h2><span class="hint">من غير تحديث ${LATE_DAYS} يوم</span></div>
        <div class="list">
          ${late.length ? late.map((a) => `<button class="item" data-act="open-app" data-id="${esc(a.id)}">
            <span class="main"><b>${esc(a.name)}</b><span>${esc(stageName(a.stageId))} · آخر تحديث ${fmtDate(a.updatedAt)}</span></span>
            <span class="badge late">متأخر ${daysSince(a.updatedAt)} يوم</span>
          </button>`).join('') : '<div class="empty">مفيش حاجة متأخرة 👌</div>'}
        </div>
      </div>
      <div>
        <div class="section-head"><h2>آخر التحديثات</h2><span class="hint">أحدث ${recent.length}</span></div>
        <div class="list">
          ${recent.length ? recent.map((a) => `<button class="item" data-act="open-app" data-id="${esc(a.id)}">
            <span class="main"><b>${esc(a.name)}</b><span>${esc(a.idea || '—')}</span></span>
            <span class="badge" style="color:${stageColor(a.stageId)};border-color:${stageColor(a.stageId)}40">${esc(stageName(a.stageId))}</span>
          </button>`).join('') : '<div class="empty">لسه مفيش تطبيقات. ابدأ بـ + تطبيق جديد.</div>'}
        </div>
      </div>
    </div>
  </div>`;
}

/* ---------- التطبيقات ---------- */
function renderApps(view) {
  const apps = store.visibleApps();
  view.innerHTML = `<div class="wrap">
    <div class="section-head">
      <h2>التطبيقات</h2>
      <div class="row">
        <span class="hint">${apps.length} تطبيق · اضغط على كارت للتفاصيل</span>
        <button class="btn primary" data-act="new-app">+ تطبيق جديد</button>
      </div>
    </div>
    <div class="kanban">
      ${store.state.departments.map((d) => {
        const list = apps.filter((a) => a.stageId === d.id);
        return `<div class="col">
          <header>
            <h4><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${d.color};margin-inline-end:6px"></span>${esc(d.name)}</h4>
            <span class="n">${list.length}</span>
          </header>
          ${list.map((a) => `<button class="task-card" data-act="open-app" data-id="${esc(a.id)}">
            <div class="t-title">${esc(a.name)}</div>
            <div class="t-meta">
              <span class="badge">${esc(a.platform)}</span>
              ${isLate(a) ? `<span class="badge late">متأخر</span>` : ''}
              ${isReady(a) ? `<span class="badge ready">جاهز للنشر</span>` : ''}
              <span>${fmtDate(a.updatedAt)}</span>
              ${a.link ? '<span>🔗</span>' : ''}
            </div>
            ${a.idea ? `<div class="tiny muted" style="margin-top:4px">${esc(a.idea)}</div>` : ''}
          </button>`).join('') || '<div class="empty" style="padding:10px">فاضي</div>'}
          <button class="btn sm ghost" style="width:100%" data-act="new-app" data-stage="${esc(d.id)}">+ هنا</button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

/* ---------- المراحل ---------- */
function renderStages(view) {
  const apps = store.visibleApps();
  view.innerHTML = `<div class="wrap">
    <div class="section-head">
      <h2>مراحل المصنع</h2>
      <div class="row">
        <span class="hint">كل مرحلة = قسم في المكتب</span>
        <button class="btn" data-act="new-stage">+ مرحلة</button>
      </div>
    </div>
    <div class="grid g3">
      ${store.state.departments.map((d) => {
        const list = apps.filter((a) => a.stageId === d.id);
        return `<div class="tile">
          <div class="spread">
            <h3><span class="dot" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${d.color};margin-inline-end:6px"></span>${esc(d.name)}</h3>
            <span class="badge">${list.length} تطبيق</span>
          </div>
          <div class="tiny muted">${esc(d.desc || '')}</div>
          <div class="stack" style="gap:6px">
            ${list.slice(0, 3).map((a) => `<button class="btn sm ghost" style="text-align:start" data-act="open-app" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join('') || '<span class="tiny muted">مفيش تطبيقات هنا</span>'}
          </div>
          <div class="row">
            <button class="btn sm" data-act="edit-stage" data-id="${esc(d.id)}">تعديل</button>
            <button class="btn sm" data-act="new-app" data-stage="${esc(d.id)}">+ تطبيق</button>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

/* ---------- الإعدادات ---------- */
function renderSettings(view) {
  const s = store.state;
  view.innerHTML = `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>بيانات المصنع</h2><span class="hint">تظهر في الشريط العلوي</span></div>
      <form class="card stack" id="metaForm">
        <div class="grid g2">
          <label class="field"><span class="k">اسم المصنع</span><input name="name" value="${esc(s.meta.name)}" maxlength="40"></label>
          <label class="field"><span class="k">الوصف القصير</span><input name="sub" value="${esc(s.meta.sub)}" maxlength="40"></label>
        </div>
        <label class="field"><span class="k">جملة تعريفية (اختياري)</span><input name="note" value="${esc(s.meta.note)}" maxlength="120"></label>
        <div class="row"><button class="btn primary" type="submit">حفظ بيانات المصنع</button></div>
      </form>
    </div>

    <div class="section">
      <div class="section-head"><h2>المراحل</h2><button class="btn sm" data-act="new-stage">+ مرحلة</button></div>
      <div class="list">
        ${s.departments.map((d) => `<div class="item">
          <span class="main"><b><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${d.color};margin-inline-end:6px"></span>${esc(d.name)}</b><span>${esc(d.desc || '')}</span></span>
          <span class="row">
            <button class="btn sm" data-act="edit-stage" data-id="${esc(d.id)}">تعديل</button>
            <button class="btn sm danger" data-act="del-stage" data-id="${esc(d.id)}">حذف</button>
          </span>
        </div>`).join('')}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>الفريق</h2><button class="btn sm" data-act="new-member">+ عضو</button></div>
      <div class="list">
        ${s.members.map((m) => `<div class="item">
          <span class="main"><b>${esc(m.name)} <span class="badge ${m.type === 'owner' ? 'owner' : ''}">${esc(m.type === 'owner' ? 'المالك' : m.type === 'assistant' ? 'مساعد' : 'عضو فريق')}</span></b><span>${esc(m.title)} · ${esc(stageName(m.deptId))} · ${esc(m.status)}</span></span>
          <span class="row">
            <button class="btn sm" data-act="edit-member" data-id="${esc(m.id)}">تعديل</button>
            <button class="btn sm danger" data-act="del-member" data-id="${esc(m.id)}">حذف</button>
          </span>
        </div>`).join('')}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>البيانات</h2><span class="hint">كل حاجة محفوظة في المتصفح بس</span></div>
      <div class="card stack">
        <div class="small">${updatedLineHTML()}</div>
        <p class="small muted" style="margin:0">مصدر البيانات الأساسي هو ملف <b>data.json</b> في المستودع، والتطبيق بيقراه كل مرة يفتح. أي تعديل بتعمله هنا بيتحفظ على الجهاز بس ومش بيرفع الملف — عشان تثبّته لكل الأجهزة صدّر JSON وحدّث بيه data.json في المستودع.</p>
        <div class="row">
          <button class="btn" data-act="export">تصدير JSON</button>
          <button class="btn" data-act="import">استيراد JSON</button>
          <button class="btn danger" data-act="reset">مسح وإرجاع النموذج</button>
          <input type="file" id="importFile" accept="application/json,.json" hidden>
        </div>
        <div class="tiny muted">آخر حفظ: ${fmtDate(today())} · ${s.apps.length} تطبيق · ${s.departments.length} مرحلة · ${s.members.length} عضو</div>
      </div>
    </div>
  </div>`;

  const form = document.getElementById('metaForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    store.state.meta.name = String(fd.get('name') || '').trim() || 'مصنع التطبيقات';
    store.state.meta.sub = String(fd.get('sub') || '').trim();
    store.state.meta.note = String(fd.get('note') || '').trim();
    store.markDirty();
    render();
    toast('تم حفظ بيانات المصنع');
  });

  const file = document.getElementById('importFile');
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    try {
      const text = await f.text();
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.apps) || !Array.isArray(data.departments)) throw new Error('bad');
      store.state = normalize(data);
      store.markDirty();
      render();
      toast('تم استيراد البيانات');
    } catch (e) {
      toast('الملف مش صالح — لازم يكون JSON مُصدَّر من التطبيق');
    }
    file.value = '';
  });
}

/* ================= اللوحة الجانبية ================= */
function closePanel() {
  const p = document.getElementById('panel');
  p.hidden = true;
  p.innerHTML = '';
  document.getElementById('scrim').hidden = true;
}
function openPanel(html) {
  const p = document.getElementById('panel');
  p.innerHTML = html;
  p.hidden = false;
  document.getElementById('scrim').hidden = false;
}

function openAppPanel(id) {
  const a = store.state.apps.find((x) => x.id === id);
  if (!a) return;
  if (office) office.focus('app', id, store.state);
  const nx = nextStage(a.stageId);
  const owner = a.ownerId ? store.member(a.ownerId) : null;
  openPanel(`
    <div class="panel-head">
      <div>
        <h3>${esc(a.name)}</h3>
        <div class="row" style="margin-top:6px">
          <span class="badge" style="color:${stageColor(a.stageId)};border-color:${stageColor(a.stageId)}55">${esc(stageName(a.stageId))}</span>
          <span class="badge">${esc(a.platform)}</span>
          ${isLate(a) ? `<span class="badge late">متأخر ${daysSince(a.updatedAt)} يوم</span>` : ''}
          ${a.demo ? '<span class="badge demo">نموذج تجريبي</span>' : ''}
        </div>
      </div>
      <button class="icon-btn" data-act="close-panel" aria-label="إغلاق">✕</button>
    </div>
    <div class="panel-body">
      <div class="field"><span class="k">الفكرة</span><div class="v">${esc(a.idea || '—')}</div></div>
      <div class="field"><span class="k">المرحلة</span><div class="v">${esc(stageName(a.stageId))}</div></div>
      <div class="field"><span class="k">المسؤول</span><div class="v">${esc(owner ? owner.name : 'غير محدد')}</div></div>
      <div class="field"><span class="k">آخر تحديث</span><div class="v">${fmtDate(a.updatedAt)} <span class="tiny muted">(${daysSince(a.updatedAt)} يوم)</span></div></div>
      <div class="field"><span class="k">ملاحظات</span><div class="v">${a.notes ? esc(a.notes) : '<span class="muted">مفيش</span>'}</div></div>
      <div class="field"><span class="k">اللينك</span><div class="v">${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.link)}</a>` : '<span class="muted">مفيش</span>'}</div></div>
      <div class="row">
        <button class="btn primary" data-act="edit-app" data-id="${esc(a.id)}">تعديل</button>
        ${nx ? `<button class="btn" data-act="next-stage" data-id="${esc(a.id)}">انقل لـ ${esc(nx.name)}</button>` : ''}
        <button class="btn danger" data-act="del-app" data-id="${esc(a.id)}">حذف</button>
      </div>
    </div>`);
}

function openStagePanel(id) {
  const d = store.dept(id);
  if (!d) return;
  const list = store.visibleApps().filter((a) => a.stageId === id);
  openPanel(`
    <div class="panel-head">
      <div>
        <h3><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${d.color};margin-inline-end:6px"></span>${esc(d.name)}</h3>
        <div class="tiny muted" style="margin-top:4px">${esc(d.desc || '')}</div>
      </div>
      <button class="icon-btn" data-act="close-panel" aria-label="إغلاق">✕</button>
    </div>
    <div class="panel-body">
      <div class="field"><span class="k">التطبيقات في المرحلة</span><div class="v">${list.length}</div></div>
      <div class="list">
        ${list.map((a) => `<button class="item" data-act="open-app" data-id="${esc(a.id)}">
          <span class="main"><b>${esc(a.name)}</b><span>${esc(a.platform)} · ${fmtDate(a.updatedAt)}</span></span>
          ${isLate(a) ? '<span class="badge late">متأخر</span>' : ''}
        </button>`).join('') || '<div class="empty">مفيش تطبيقات في المرحلة دي</div>'}
      </div>
      <div class="row">
        <button class="btn" data-act="edit-stage" data-id="${esc(d.id)}">تعديل المرحلة</button>
        <button class="btn primary" data-act="new-app" data-stage="${esc(d.id)}">+ تطبيق هنا</button>
      </div>
    </div>`);
}

function openMemberPanel(id) {
  const m = store.member(id);
  if (!m) return;
  if (office) office.focus('member', id, store.state);
  const apps = store.state.apps.filter((a) => a.ownerId === m.id);
  openPanel(`
    <div class="panel-head">
      <div>
        <h3>${esc(m.name)}</h3>
        <div class="row" style="margin-top:6px">
          <span class="badge ${m.type === 'owner' ? 'owner' : ''}">${esc(m.title)}</span>
          <span class="badge">${esc(m.status)}</span>
        </div>
      </div>
      <button class="icon-btn" data-act="close-panel" aria-label="إغلاق">✕</button>
    </div>
    <div class="panel-body">
      <div class="field"><span class="k">القسم / المرحلة</span><div class="v">${esc(stageName(m.deptId))}</div></div>
      <div class="field"><span class="k">تطبيقاته</span><div class="v">${apps.length}</div></div>
      <div class="list">
        ${apps.map((a) => `<button class="item" data-act="open-app" data-id="${esc(a.id)}">
          <span class="main"><b>${esc(a.name)}</b><span>${esc(stageName(a.stageId))}</span></span>
        </button>`).join('') || '<div class="empty">مفيش تطبيقات مسندة له</div>'}
      </div>
      <div class="row">
        <button class="btn" data-act="edit-member" data-id="${esc(m.id)}">تعديل</button>
        <button class="btn danger" data-act="del-member" data-id="${esc(m.id)}">حذف</button>
      </div>
    </div>`);
}

/* ================= النوافذ (Modal) ================= */
function closeModal() {
  document.getElementById('modalRoot').innerHTML = '';
}
function openModal(title, bodyHTML, onSubmit, submitLabel = 'حفظ') {
  const root = document.getElementById('modalRoot');
  root.innerHTML = `<div class="modal" data-modal>
    <div class="modal-card">
      <form>
        <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-act="close-modal" aria-label="إغلاق">✕</button></div>
        <div class="modal-body">${bodyHTML}</div>
        <div class="modal-foot">
          <button class="btn primary" type="submit">${esc(submitLabel)}</button>
          <button class="btn ghost" type="button" data-act="close-modal">إلغاء</button>
        </div>
      </form>
    </div>
  </div>`;
  const form = root.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const out = onSubmit(fd);
    if (out !== false) closeModal();
  });
  root.querySelector('.modal').addEventListener('click', (e) => {
    if (e.target.dataset && e.target.dataset.modal !== undefined) closeModal();
  });
  const first = form.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 30);
}

function appForm(app, presetStage) {
  const isNew = !app;
  const a = app || { name: '', idea: '', platform: 'أندرويد', stageId: presetStage || store.state.departments[0].id, updatedAt: today(), notes: '', link: '', ownerId: '' };
  openModal(isNew ? 'تطبيق جديد' : 'تعديل التطبيق', `
    <label class="field"><span class="k">اسم التطبيق</span><input name="name" value="${esc(a.name)}" maxlength="60" required></label>
    <label class="field"><span class="k">الفكرة في سطر</span><input name="idea" value="${esc(a.idea)}" maxlength="160" placeholder="بيعمل إيه ولمين؟"></label>
    <div class="grid g2">
      <label class="field"><span class="k">المنصة</span>
        <select name="platform">${PLATFORMS.map((p) => `<option ${p === a.platform ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
      </label>
      <label class="field"><span class="k">المرحلة</span>
        <select name="stageId">${store.state.departments.map((d) => `<option value="${esc(d.id)}" ${d.id === a.stageId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
      </label>
    </div>
    <div class="grid g2">
      <label class="field"><span class="k">آخر تحديث</span><input type="date" name="updatedAt" value="${esc(a.updatedAt)}"></label>
      <label class="field"><span class="k">المسؤول</span>
        <select name="ownerId"><option value="">غير محدد</option>${store.state.members.map((m) => `<option value="${esc(m.id)}" ${m.id === a.ownerId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      </label>
    </div>
    <label class="field"><span class="k">ملاحظات</span><textarea name="notes" maxlength="600">${esc(a.notes)}</textarea></label>
    <label class="field"><span class="k">لينك (APK أو مستودع) — اختياري</span><input name="link" value="${esc(a.link)}" placeholder="https://..." maxlength="300"></label>
  `, (fd) => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('اكتب اسم التطبيق'); return false; }
    let link = String(fd.get('link') || '').trim();
    if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    const payload = {
      name,
      idea: String(fd.get('idea') || '').trim(),
      platform: String(fd.get('platform') || 'أندرويد'),
      stageId: String(fd.get('stageId') || store.state.departments[0].id),
      updatedAt: String(fd.get('updatedAt') || today()),
      notes: String(fd.get('notes') || '').trim(),
      link,
      ownerId: String(fd.get('ownerId') || ''),
    };
    if (isNew) {
      store.state.apps.unshift({ id: uid('a'), demo: false, ...payload });
      toast('تمت إضافة التطبيق');
    } else {
      Object.assign(app, payload, { demo: false });
      toast('تم تحديث التطبيق');
    }
    store.markDirty();
    render();
    closePanel();
  }, isNew ? 'إضافة' : 'حفظ');
}

function memberForm(m) {
  const isNew = !m;
  const x = m || { name: '', title: 'عضو فريق', type: 'member', deptId: store.state.departments[0].id, status: 'متاح' };
  openModal(isNew ? 'عضو جديد' : 'تعديل العضو', `
    <label class="field"><span class="k">الاسم</span><input name="name" value="${esc(x.name)}" maxlength="40" required></label>
    <div class="grid g2">
      <label class="field"><span class="k">المسمى</span><input name="title" value="${esc(x.title)}" maxlength="40"></label>
      <label class="field"><span class="k">النوع</span>
        <select name="type">
          <option value="member" ${x.type === 'member' ? 'selected' : ''}>عضو فريق</option>
          <option value="assistant" ${x.type === 'assistant' ? 'selected' : ''}>مساعد</option>
          <option value="owner" ${x.type === 'owner' ? 'selected' : ''}>المالك</option>
        </select>
      </label>
    </div>
    <div class="grid g2">
      <label class="field"><span class="k">القسم / المرحلة</span>
        <select name="deptId">${store.state.departments.map((d) => `<option value="${esc(d.id)}" ${d.id === x.deptId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
      </label>
      <label class="field"><span class="k">الحالة</span>
        <select name="status">${['متاح', 'مشغول', 'بعيد'].map((s) => `<option ${s === x.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      </label>
    </div>
  `, (fd) => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('اكتب اسم العضو'); return false; }
    const payload = {
      name,
      title: String(fd.get('title') || 'عضو فريق').trim(),
      type: String(fd.get('type') || 'member'),
      deptId: String(fd.get('deptId') || store.state.departments[0].id),
      status: String(fd.get('status') || 'متاح'),
    };
    if (isNew) store.state.members.push({ id: uid('m'), ...payload });
    else Object.assign(m, payload);
    store.markDirty();
    render();
    closePanel();
    toast(isNew ? 'تمت إضافة العضو' : 'تم تحديث العضو');
  }, isNew ? 'إضافة' : 'حفظ');
}

function stageForm(d) {
  const isNew = !d;
  const x = d || { name: '', desc: '', color: '#5aa9ff' };
  openModal(isNew ? 'مرحلة جديدة' : 'تعديل المرحلة', `
    <label class="field"><span class="k">اسم المرحلة</span><input name="name" value="${esc(x.name)}" maxlength="40" required></label>
    <label class="field"><span class="k">وصف قصير</span><input name="desc" value="${esc(x.desc)}" maxlength="120"></label>
    <label class="field"><span class="k">اللون</span><input type="color" name="color" value="${esc(x.color)}" style="height:40px;padding:4px"></label>
  `, (fd) => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('اكتب اسم المرحلة'); return false; }
    const payload = { name, desc: String(fd.get('desc') || '').trim(), color: String(fd.get('color') || '#5aa9ff') };
    if (isNew) {
      store.state.departments.push({ id: uid('st'), ...payload });
    } else {
      Object.assign(d, payload);
    }
    store.markDirty();
    render();
    closePanel();
    toast(isNew ? 'تمت إضافة المرحلة' : 'تم تحديث المرحلة');
  }, isNew ? 'إضافة' : 'حفظ');
}

/* ================= الأحداث ================= */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;
  if (act === 'tab') {
    location.hash = '#' + el.dataset.view;
    closePanel();
  } else if (act === 'close-panel') closePanel();
  else if (act === 'close-modal') closeModal();
  else if (act === 'new-app') { closePanel(); appForm(null, el.dataset.stage); }
  else if (act === 'edit-app') { const a = store.state.apps.find((x) => x.id === id); if (a) appForm(a); }
  else if (act === 'open-app') openAppPanel(id);
  else if (act === 'del-app') {
    const a = store.state.apps.find((x) => x.id === id);
    if (!a) return;
    if (!confirm(`تحذف "${a.name}" نهائيًا؟`)) return;
    store.state.apps = store.state.apps.filter((x) => x.id !== id);
    store.markDirty(); closePanel(); render(); toast('تم حذف التطبيق');
  } else if (act === 'next-stage') {
    const a = store.state.apps.find((x) => x.id === id);
    if (!a) return;
    const nx = nextStage(a.stageId);
    if (!nx) return;
    a.stageId = nx.id;
    a.updatedAt = today();
    store.markDirty(); render(); openAppPanel(id); toast(`اتنقل لـ ${nx.name}`);
  } else if (act === 'focus-stage') { location.hash = '#apps'; }
  else if (act === 'focus') {
    const kind = el.dataset.kind;
    if (office) office.focus(kind, id, store.state);
  } else if (act === 'reset-camera') { if (office) office.focus('reset'); }
  else if (act === 'to-2d') { location.hash = '#dashboard'; }
  else if (act === 'new-member') memberForm(null);
  else if (act === 'edit-member') { const m = store.member(id); if (m) memberForm(m); }
  else if (act === 'del-member') {
    const m = store.member(id);
    if (!m) return;
    if (!confirm(`تحذف ${m.name} من الفريق؟`)) return;
    store.state.members = store.state.members.filter((x) => x.id !== id);
    store.state.apps.forEach((a) => { if (a.ownerId === id) a.ownerId = ''; });
    if (role === id) role = 'owner';
    store.markDirty(); closePanel(); render(); toast('تم حذف العضو');
  } else if (act === 'new-stage') stageForm(null);
  else if (act === 'edit-stage') { const d = store.dept(id); if (d) stageForm(d); }
  else if (act === 'del-stage') {
    const d = store.dept(id);
    if (!d) return;
    if (store.state.departments.length <= 1) { toast('لازم تفضل مرحلة واحدة على الأقل'); return; }
    if (!confirm(`تحذف مرحلة "${d.name}"؟ التطبيقات اللي فيها هتتنقل لأول مرحلة.`)) return;
    const fallback = store.state.departments.find((x) => x.id !== id).id;
    store.state.apps.forEach((a) => { if (a.stageId === id) a.stageId = fallback; });
    store.state.members.forEach((m) => { if (m.deptId === id) m.deptId = fallback; });
    store.state.departments = store.state.departments.filter((x) => x.id !== id);
    store.markDirty(); closePanel(); render(); toast('تم حذف المرحلة');
  } else if (act === 'export') {
    const data = JSON.stringify(Object.assign({}, store.state, { updatedAt: new Date().toISOString() }), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `app-factory-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('تم تصدير نسخة JSON');
  } else if (act === 'import') {
    const f = document.getElementById('importFile');
    if (f) f.click();
  } else if (act === 'reset') {
    if (!confirm('هتمسح كل التطبيقات والمراحل والأعضاء وترجع النموذج الأولي. متأكد؟')) return;
    store.state = seedState();
    store.markDirty(); role = 'owner'; render(); toast('تمت إعادة النموذج الأولي');
  }
});

document.getElementById('roleSelect').addEventListener('change', (e) => {
  role = e.target.value;
  closePanel();
  render();
});

document.getElementById('btnSettings').addEventListener('click', () => { location.hash = '#settings'; });
document.getElementById('scrim').addEventListener('click', closePanel);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); closePanel(); }
});
window.addEventListener('hashchange', render);

/* ================= التشغيل ================= */
async function loadFromFile() {
  try {
    const res = await fetch('./data.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('http ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.apps) || !Array.isArray(data.departments)) throw new Error('bad-shape');
    return { data, updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null };
  } catch (e) {
    return null;
  }
}

async function boot() {
  let hadLocal = false;
  try {
    hadLocal = store.loadLocal();
  } catch (e) {
    store.saveOk = false;
  }
  // أول زيارة: منعرضش بيانات البداية قبل ما نجرّب الملف، عشان مايظهرش محتوى غلط لحظة.
  if (hadLocal) render();

  const remote = await loadFromFile();
  if (!remote) {
    if (store.source !== 'local') store.source = 'seed';
    render();
    return;
  }

  const fileTime = remote.updatedAt;
  const keepLocal = store.dirty && !!store.baseUpdatedAt && store.baseUpdatedAt === fileTime;

  if (keepLocal) {
    store.fileUpdatedAt = fileTime;
    store.source = 'file';
    store.save();
    render();
    return;
  }

  if (store.dirty && store.baseUpdatedAt && store.baseUpdatedAt !== fileTime) {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(store.state)); } catch (e) { /* ignore */ }
    toast('اتحدّث ملف البيانات — نسختك المحلية اتحفظت كمسودة');
  }

  store.state = normalize(remote.data);
  store.baseUpdatedAt = fileTime;
  store.fileUpdatedAt = fileTime;
  store.dirty = false;
  store.source = 'file';
  store.save();
  render();
}

boot();
