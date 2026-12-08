import * as api from "./data.js";
import * as charts from "./charts.js";

const root = document.getElementById("app");

const state = {
  session: null,
  route: "boot",
  stores: [],
  devices: [],
  store: null,
  tab: "movements",
  movements: null,
  stock: null,
  movErr: null,
  stockErr: null,
  loginErr: null,
  busy: false,
  lastLoad: null,
  stats: {
    period: "day",
    storeId: "",
    data: null,
    errors: {},
    itemMetric: "qty",
    storeMetric: "sales",
    openAlerts: null,
    alertItems: {}
  }
};

/* ------------------------------ أدوات العرض ------------------------------ */

const esc = (v) =>
  String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const num = (v, digits) => {
  const n = Number(v);
  if (!isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits == null ? 2 : digits, minimumFractionDigits: 0 }).format(n);
};

const money = (v) => (v == null || v === "" ? "—" : num(v, 0) + " ج.م");

const qty = (v) => {
  const n = Number(v);
  if (!isFinite(n)) return "—";
  const s = num(Math.abs(n), 3);
  return (n > 0 ? "+" : n < 0 ? "−" : "") + s;
};

function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  const s = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Cairo" });
  return s.replace(/\s?AM/i, " ص").replace(/\s?PM/i, " م");
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString("ar-EG", { day: "numeric", month: "short", numberingSystem: "latn", timeZone: "Africa/Cairo" });
}

function fmtRel(iso) {
  if (!iso) return "ولا مرة";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  const diff = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diff < 1) return "الآن";
  if (diff < 60) return "قبل " + diff + " د";
  const h = Math.floor(diff / 60);
  if (h < 24) return "قبل " + h + " س";
  const days = Math.floor(h / 24);
  if (days === 1) return "امبارح " + fmtTime(iso);
  if (days < 7) return "قبل " + days + " أيام";
  return fmtDate(iso);
}

function syncTone(iso) {
  if (!iso) return "dead";
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  if (diff <= 15) return "ok";
  if (diff <= 180) return "warn";
  return "dead";
}

const MOVE_KINDS = {
  RECEIPT: { label: "استلام", dir: "in" },
  DELIVERY: { label: "تسليم", dir: "out" },
  CASH_DELIVERY: { label: "تسليم نقدي", dir: "out" },
  CASH_RECEIPT: { label: "استلام نقدي", dir: "in" },
  RETURN_CUST: { label: "مرتجع عميل", dir: "in" },
  RETURN_SUP: { label: "مرتجع مورد", dir: "out" },
  TRANSFER_IN: { label: "تحويل داخل", dir: "in" },
  TRANSFER_OUT: { label: "تحويل خارج", dir: "out" },
  ADJUSTMENT: { label: "تسوية", dir: "adj" },
  OPENING: { label: "رصيد افتتاحي", dir: "in" }
};

function kindInfo(refType) {
  return MOVE_KINDS[refType] || { label: refType || "حركة", dir: "adj" };
}

/* ------------------------------ الهيكل العام ------------------------------ */

function shell(inner, opts) {
  const o = opts || {};
  return `
    <div class="shell">
      <header class="topbar">
        <div class="tb-start">
          ${
            o.back
              ? `<button class="icon-btn" data-act="back" aria-label="رجوع"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
              : `<span class="mark">س</span>`
          }
          <div class="tb-title">
            <strong>${esc(o.title || "سند")}</strong>
            <small>${esc(o.subtitle || "متابعة المخازن")}</small>
          </div>
        </div>
        <div class="tb-end">
          ${o.refresh ? `<button class="icon-btn" data-act="refresh" aria-label="تحديث">↻</button>` : ""}
          ${o.logout ? `<button class="text-btn" data-act="logout">خروج</button>` : ""}
        </div>
      </header>
      ${inner}
    </div>`;
}

function demoBanner() {
  if (!api.demoMode) return "";
  return `<div class="banner warn">نسخة تجريبية: البيانات وهمية. لما مفاتيح Supabase تتحط في <code>config.js</code> الشاشات تقرأ من المخازن الحقيقية.</div>`;
}

/* ------------------------------ شاشة الدخول ------------------------------ */

function renderLogin() {
  state.route = "login";
  root.innerHTML = `
    <div class="login-wrap">
      <div class="login-brand">
        <div class="logo">س</div>
        <h1>سند</h1>
        <p>متابعة المخازن من موبايلك</p>
      </div>
      ${demoBanner()}
      <form class="card login-form" id="login-form" novalidate>
        <label>الإيميل
          <input type="email" name="email" inputmode="email" autocomplete="username" placeholder="name@example.com" ${api.demoMode ? "disabled" : ""} required>
        </label>
        <label>الباسورد
          <input type="password" name="password" autocomplete="current-password" placeholder="••••••••" ${api.demoMode ? "disabled" : ""} required>
        </label>
        <button class="btn primary" type="submit" ${api.demoMode ? "disabled" : ""}>دخول</button>
        <div class="form-err" id="login-err">${esc(state.loginErr || "")}</div>
        ${api.demoMode ? "" : `<button class="btn ghost" type="button" data-act="signup">حساب جديد</button>`}
      </form>
      ${
        api.demoMode
          ? `<div class="card demo-card">
               <div class="card-title">جرّب الشاشات</div>
               <p class="muted">الدخول الحقيقي شغال لما المفاتيح تتحط. دوس على واحد من دول:</p>
               <button class="btn" data-act="demo-login" data-role="owner">دخول كمالك (كل المخازن)</button>
               <button class="btn" data-act="demo-login" data-role="store">دخول كمستخدم مخزن</button>
             </div>`
          : ""
      }
      <p class="foot">سند · متابعة المخازن والحركات</p>
    </div>`;

  const form = document.getElementById("login-form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (api.demoMode) return;
      const fd = new FormData(form);
      const email = String(fd.get("email") || "").trim();
      const password = String(fd.get("password") || "");
      if (!email || !password) {
        state.loginErr = "اكتب الإيميل والباسورد";
        return renderLogin();
      }
      setBusy(true);
      try {
        state.session = await api.signIn(email, password);
        state.loginErr = null;
        await loadFleet();
        renderStores();
      } catch (err) {
        state.loginErr = err.message || "الدخول فشل";
        renderLogin();
      } finally {
        setBusy(false);
      }
    });
  }
}

/* ------------------------------ حساب جديد ------------------------------ */

function renderSignup() {
  state.route = "signup";
  root.innerHTML = `
    <div class="login-wrap">
      <div class="login-brand">
        <div class="logo">س</div>
        <h1>حساب جديد</h1>
        <p>اعمل حسابك وابدأ من موبايلك</p>
      </div>
      <form class="card login-form" id="signup-form" novalidate>
        <label>الإيميل
          <input type="email" name="email" inputmode="email" autocomplete="username" placeholder="name@example.com" required>
        </label>
        <label>الباسورد
          <input type="password" name="password" autocomplete="new-password" placeholder="٦ حروف على الأقل" required>
        </label>
        <label>تأكيد الباسورد
          <input type="password" name="password2" autocomplete="new-password" placeholder="اكتبه تاني" required>
        </label>
        <button class="btn primary" type="submit">إنشاء الحساب</button>
        <div class="form-err" id="signup-err">${esc(state.signupErr || "")}</div>
        <button class="btn ghost" type="button" data-act="login">عندي حساب بالفعل</button>
      </form>
      <p class="foot">سند · متابعة المخازن والحركات</p>
    </div>`;

  const form = document.getElementById("signup-form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get("email") || "").trim();
      const password = String(fd.get("password") || "");
      const password2 = String(fd.get("password2") || "");
      const fail = (m) => {
        state.signupErr = m;
        renderSignup();
      };
      if (!email || !email.includes("@")) return fail("اكتب إيميل صح");
      if (password.length < 6) return fail("الباسورد لازم ٦ حروف على الأقل");
      if (password !== password2) return fail("الباسورد مش متطابق");
      setBusy(true);
      try {
        const res = await api.signUp(email, password);
        state.signupErr = null;
        if (!res.session) {
          state.pendingEmail = email;
          return renderSignupSent();
        }
        state.session = res.session;
        await loadFleet();
        state.firstRun = true;
        renderStores();
      } catch (err) {
        state.signupErr = err.message || "إنشاء الحساب فشل";
        renderSignup();
      } finally {
        setBusy(false);
      }
    });
  }
}

function renderSignupSent() {
  state.route = "signup-sent";
  root.innerHTML = `
    <div class="login-wrap">
      <div class="login-brand">
        <div class="logo">س</div>
        <h1>اتعمل الحساب</h1>
        <p>فاضل خطوة واحدة</p>
      </div>
      <div class="card">
        <div class="card-title">أكّد الإيميل</div>
        <p class="muted small form-hint">بعتنا رسالة تأكيد على <b class="num">${esc(state.pendingEmail || "")}</b>. افتح الرسالة واضغط اللينك اللي فيها، وبعد كده ادخل بحسابك.</p>
        <button class="btn primary form-submit" data-act="login">رجعت، ادخل</button>
      </div>
      <p class="foot">سند · متابعة المخازن والحركات</p>
    </div>`;
}

/* ------------------------------ كل المخازن ------------------------------ */

function accountEmail() {
  const s = state.session;
  if (!s) return null;
  if (s.demo) return "owner@demo";
  const raw = (s.user && s.user.email) || null;
  return raw ? String(raw).trim().toLowerCase() : null;
}

async function loadFleet() {
  const email = accountEmail();
  const [mine, summary, devices] = await Promise.all([
    api.fetchMyStores(email).catch(() => []),
    api.fetchStores().catch(() => []),
    api.fetchAllDevices().catch(() => [])
  ]);
  const byId = new Map((summary || []).map((r) => [r.store_id, r]));
  state.stores = (mine || []).map((st) => {
    const sum = byId.get(st.id) || {};
    const id = st.id || st.store_id;
    const code = st.code || st.store_code;
    const name = st.name || st.store_name;
    return { ...sum, store_id: id, store_code: code, store_name: name, owner_email: st.owner_email };
  });
  const myEmail = (email || "").trim().toLowerCase();
  state.devices = (devices || [])
    .filter((d) => {
      const o = (d.owner_email || "").trim().toLowerCase();
      return !o || o === myEmail;
    })
    .map((d) => {
    const st =
      state.stores.find((x) => x.store_id && x.store_id === d.store_id) ||
      state.stores.find((x) => x.store_code && x.store_code === d.store_code);
    return {
      ...d,
      device_id: d.id || d.device_id,
      store_code: st ? st.store_code : null,
      store_name: st ? st.store_name : null
    };
    });


  state.lastLoad = new Date().toISOString();
}

function totals() {
  const t = { value: 0, sales: 0, alarms: 0, movements: 0, hasValue: false };
  state.stores.forEach((s) => {
    if (s.stock_value_cost != null) {
      t.value += Number(s.stock_value_cost) || 0;
      t.hasValue = true;
    }
    t.sales += Number(s.sales_today) || 0;
    t.alarms += Number(s.open_alarms) || 0;
    t.movements += Number(s.movements_today) || 0;
  });
  return t;
}

function storeDevices(store) {
  return state.devices.filter((d) => d.store_code === store.store_code);
}

function storeCard(s) {
  const devs = storeDevices(s);
  const devLines = devs.length
    ? devs
        .map(
          (d) => `<div class="dev-row">
            <i class="dot ${syncTone(d.last_seen_at)}"></i>
            <span class="dev-name">${esc(d.name || d.serial)}</span>
            <span class="dev-time">${esc(fmtRel(d.last_seen_at))}</span>
          </div>`
        )
        .join("")
    : `<div class="dev-row"><i class="dot dead"></i><span class="dev-name">مفيش أجهزة مربوطة</span><span class="dev-time">—</span></div>`;

  const alarms = Number(s.open_alarms) || 0;
  const hasValue = s.stock_value_cost != null;

  return `
    <button class="store-card" data-act="open-store" data-id="${esc(s.store_id)}">
      <div class="sc-head">
        <div>
          <div class="sc-name">${esc(s.store_name || s.store_code)}</div>
          <div class="sc-code-row">
            <span class="sc-code">${esc(s.store_code || "")}</span>
            ${s.store_code ? `<span class="code-copy" data-act="copy-code" data-code="${esc(s.store_code)}">نسخ</span>` : ""}
          </div>
        </div>
        ${alarms > 0 ? `<span class="pill bad">${num(alarms, 0)} بالسالب</span>` : `<span class="pill ok">سليم</span>`}
      </div>
      <div class="sc-grid">
        <div class="cell">
          <span class="lbl">${hasValue ? "قيمة المخزون" : "كمية المخزون"}</span>
          <b>${hasValue ? money(s.stock_value_cost) : num(s.stock_qty_total) + " وحدة"}</b>
        </div>
        <div class="cell">
          <span class="lbl">مبيعات اليوم</span>
          <b class="${Number(s.sales_today) > 0 ? "good" : ""}">${money(s.sales_today)}</b>
        </div>
        <div class="cell">
          <span class="lbl">حركات اليوم</span>
          <b>${s.movements_today != null ? num(s.movements_today, 0) : num(s.vouchers_today, 0)}</b>
        </div>
        <div class="cell">
          <span class="lbl">أصناف بالسالب</span>
          <b class="${alarms > 0 ? "bad" : ""}">${num(alarms, 0)}</b>
        </div>
      </div>
      <div class="sc-devices">${devLines}</div>
      <div class="sc-foot">
        <span>آخر مزامنة: ${esc(fmtRel(s.last_seen_at))}</span>
        <span class="go">افتح المخزن ‹</span>
      </div>
    </button>`;
}

function accountCard() {
  const email = accountEmail();
  if (!email || state.session && state.session.demo) return "";
  return `
    <section class="card acct-card">
      <div class="acct-head">
        <div>
          <div class="acct-lbl">حسابك</div>
          <div class="acct-code" id="acct-code" style="font-size:16px;letter-spacing:0">${esc(email)}</div>
        </div>
        <button class="text-btn" data-act="copy-code" data-code="${esc(email)}" data-target="acct-code">نسخ</button>
      </div>
      <p class="muted small acct-note">الإيميل ده بتكتبه مرة واحدة في كل جهاز وقت الإعداد، وبكده الجهاز والمخازن بتوعك لوحدك.</p>
    </section>`;
}

function renderStores() {
  state.route = "stores";
  const t = totals();
  const cards = state.stores.length
    ? state.stores.map(storeCard).join("")
    : `<div class="card empty">مفيش مخازن على حسابك لسه.<br><span class="muted">سجّل جهازك الأول من برنامج السيرفر، وهو هيعمل مخزنه ويظهر هنا.</span></div>`;

  root.innerHTML = shell(
    `<main class="content">
      ${demoBanner()}
      <section class="kpis">
        <div class="kpi">
          <span>${t.hasValue ? "قيمة المخزون" : "كمية المخزون"}</span>
          <b>${t.hasValue ? money(t.value) : num(state.stores.reduce((a, s) => a + (Number(s.stock_qty_total) || 0), 0)) + " وحدة"}</b>
        </div>
        <div class="kpi">
          <span>مبيعات اليوم</span>
          <b class="good">${money(t.sales)}</b>
        </div>
        <div class="kpi">
          <span>أصناف بالسالب</span>
          <b class="${t.alarms > 0 ? "bad" : ""}">${num(t.alarms, 0)}</b>
        </div>
      </section>
      <button class="entry-card" data-act="stats">
        <div class="ec-text">
          <b>إحصائيات الفترة</b>
          <small>الأكثر بيعًا · حركة المخازن · الأصناف الناقصة</small>
        </div>
        <span class="ec-go">‹</span>
      </button>
      ${accountCard()}
      <button class="entry-card" data-act="devices">
        <div class="ec-text">
          <b>الأجهزة</b>
          <small>تسجيل جهاز جديد · مفتاح الجهاز · آخر مزامنة</small>
        </div>
        <span class="ec-go">‹</span>
      </button>
      <div class="sec-head">
        <h2>المخازن</h2>
        <span class="muted small">${num(state.stores.length, 0)} مخزن · تحديث ${esc(fmtTime(state.lastLoad))}</span>
      </div>
      <button class="btn" data-act="store-new">إضافة مخزن</button>
      ${state.stores.length ? `<p class="muted small code-note">كود المخزن هو اللي بتكتبه في الجهاز التاني وقت الإعداد عشان ينضم لنفس المخزن.</p>` : ""}
      <div class="store-list">${cards}</div>
    </main>`,
    { title: "سند", subtitle: api.currentUserLabel(state.session), logout: true, refresh: true }
  );
}

/* ------------------------------ مخزن جديد ------------------------------ */

function renderNewStore() {
  state.route = "store-new";
  const f = state.storeForm || (state.storeForm = {});
  root.innerHTML = shell(
    `<main class="content">
      <div class="card">
        <div class="card-title">مخزن جديد</div>
        <p class="muted small form-hint">اكتب اسم المخزن زي ما هو في المحل. الكود بيتعمل لوحده، وهو اللي الجهاز بيكتبه عشان ينضم للمخزن ده.</p>
        <div class="login-form">
          <label>اسم المخزن<input id="store-name" autocomplete="off" placeholder="مثال: مخزن المحل" value="${esc(f.name || "")}" /></label>
        </div>
        ${f.err ? `<div class="banner warn">${esc(f.err)}</div>` : ""}
        <button class="btn primary form-submit" data-act="store-create">إنشاء المخزن</button>
      </div>
    </main>`,
    { title: "مخزن جديد", subtitle: "الكود بيتعمل تلقائي", back: true, logout: true }
  );
}

async function submitStore() {
  const name = ((document.getElementById("store-name") || {}).value || "").trim();
  const f = state.storeForm || (state.storeForm = {});
  f.name = name;
  f.err = null;
  if (!name) {
    f.err = "اكتب اسم المخزن";
    return renderNewStore();
  }
  setBusy(true);
  try {
    const row = await api.createStore(name, accountEmail());
    setBusy(false);
    state.createdStore = row;
    await loadFleet();
    return renderStoreCreated();
  } catch (e) {
    setBusy(false);
    const k = e && e.kind;
    f.err =
      k === "code_taken"
        ? "الاسم ده متسجل قبل كده على حسابك، اختار اسم تاني."
        : k === "account_missing"
        ? "الحساب ده لسه مش متسجل على السيرفر. سجّل جهازك الأول، وبعد كده تقدر تعمل مخزن من هنا."
        : k === "no_permission"
        ? "مش مسموح للحساب ده يعمل مخزن من الداشبورد لسه."
        : "إنشاء المخزن فشل: " + ((e && e.message) || "خطأ غير معروف");
    return renderNewStore();
  }
}

function renderStoreCreated() {
  state.route = "store-created";
  const st = state.createdStore || {};
  root.innerHTML = shell(
    `<main class="content">
      <div class="card">
        <div class="card-title">اتعمل المخزن</div>
        <div class="dev-card-grid" style="margin-top:4px">
          <div><span class="lbl">المخزن</span><b>${esc(st.name || "—")}</b></div>
          <div><span class="lbl">الكود</span><b class="num" id="new-store-code">${esc(st.code || "—")}</b></div>
        </div>
        <p class="muted small form-hint" style="margin-top:12px">اكتب الكود ده في الجهاز وقت الإعداد عشان ينضم للمخزن. هتلاقيه تحت اسم المخزن في القائمة برضه.</p>
        <div class="key-actions">
          <button class="btn" data-act="copy-code" data-code="${esc(st.code || "")}" data-target="new-store-code">نسخ الكود</button>
          <button class="btn primary" data-act="stores">تم</button>
        </div>
      </div>
    </main>`,
    { title: "مخزن جديد", subtitle: "خلاص", logout: true }
  );
}

/* ------------------------------ شاشة الأجهزة ------------------------------ */

async function loadDevices() {
  try {
    state.devices = await api.fetchAllDevices();
    state.devErr = null;
  } catch (e) {
    state.devices = [];
    state.devErr = e;
  }
}

async function openDevices() {
  state.route = "devices";
  state.devErr = null;
  state.newKey = null;
  renderDevices();
  await loadDevices();
  renderDevices();
}

function deviceGroups() {
  const groups = new Map();
  const order = [];
  for (const s of state.stores || []) {
    const code = s.store_code || s.store_id;
    groups.set(code, { code, name: s.store_name || s.store_code, rows: [] });
    order.push(code);
  }
  for (const d of state.devices || []) {
    const code = d.store_code || "—";
    if (!groups.has(code)) {
      groups.set(code, { code, name: d.store_name || code, rows: [] });
      order.push(code);
    }
    groups.get(code).rows.push(d);
  }
  return order.map((c) => groups.get(c)).filter((g) => g.rows.length);
}

function deviceCard(d) {
  const label = d.name || d.serial || "جهاز";
  return `
    <div class="dev-card">
      <div class="dev-card-head">
        <div class="dev-card-id">
          <span class="dot ${syncTone(d.last_seen_at)}"></span>
          <div>
            <div class="dev-card-name">${esc(label)}</div>
            <div class="dev-card-serial">${esc(d.serial || "")}</div>
          </div>
        </div>
        <button class="text-btn" data-act="rekey" data-id="${esc(d.device_id || "")}" data-label="${esc(label)}">مفتاح جديد</button>
      </div>
      <div class="dev-card-grid">
        <div><span class="lbl">المخزن</span><b class="${d.store_id ? "" : "muted"}">${d.store_id ? esc(d.store_name || d.store_code || "—") : "لسه مش مختار مخزن"}</b></div>
        <div><span class="lbl">آخر مزامنة</span><b>${esc(fmtRel(d.last_seen_at))}</b></div>
        <div><span class="lbl">الحساب</span><b class="num">${esc(d.owner_email || "—")}</b></div>
        <div><span class="lbl">المفتاح</span><b class="num">${d.key_prefix ? esc(d.key_prefix) + "…" : "—"}</b></div>
      </div>
    </div>`;
}

function renderDevices() {
  state.route = "devices";
  const rows = state.devices || [];
  const nowMs = Date.now();
  const stale = rows.filter((d) => !d.last_seen_at || nowMs - new Date(d.last_seen_at).getTime() > 6 * 3600000).length;
  const groups = deviceGroups();
  const body = groups.length
    ? groups
        .map(
          (g) => `
      <div class="sec-head">
        <h2>${esc(g.name)}</h2>
        <span class="muted small">${num(g.rows.length, 0)} جهاز</span>
      </div>
      <div class="dev-list">${g.rows.map(deviceCard).join("")}</div>`
        )
        .join("")
    : `<div class="card empty">${
        state.devErr
          ? "مش قادر أقرأ الأجهزة: " + esc(state.devErr.message || "")
          : "مفيش أجهزة متسجلة لسه.<br><span class=\"muted\">سجّل جهاز من الزرار فوق، وحط المفتاح في برنامج السيرفر.</span>"
      }</div>`;

  root.innerHTML = shell(
    `<main class="content">
      ${demoBanner()}
      <section class="kpis">
        <div class="kpi"><span>أجهزة مسجلة</span><b>${num(rows.length, 0)}</b></div>
        <div class="kpi"><span>متأخرة +٦ ساعات</span><b class="${stale ? "bad" : "good"}">${num(stale, 0)}</b></div>
      </section>
      <button class="btn primary" data-act="device-new">تسجيل جهاز جديد</button>
      ${body}
    </main>`,
    { title: "الأجهزة", subtitle: "تسجيل الأجهزة ومفاتيحها", back: true, refresh: true, logout: true }
  );
}

function renderNewDevice() {
  state.route = "device-new";
  const stores = state.stores || [];
  const f = state.devForm || (state.devForm = {});
  const picked = f.storeId || (stores[0] && stores[0].store_id) || "";
  const options = stores
    .map(
      (s) =>
        `<option value="${esc(s.store_id)}"${s.store_id === picked ? " selected" : ""}>${esc(s.store_name || s.store_code)}</option>`
    )
    .join("");
  const err = f.err ? `<div class="banner warn">${esc(f.err)}</div>` : "";

  root.innerHTML = shell(
    `<main class="content">
      ${demoBanner()}
      <div class="card">
        <div class="card-title">جهاز جديد</div>
        <p class="muted small form-hint">اكتب سيريال الجهاز، والمفتاح هيطلع لك مرة واحدة تحطه في برنامج السيرفر جنب السيريال.</p>
        <div class="login-form">
          <label>المخزن<select id="dev-store">${options || `<option value="">مفيش مخازن متاحة</option>`}</select></label>
          <label>سيريال الجهاز<input id="dev-serial" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" dir="ltr" placeholder="WH1-PC-014" value="${esc(f.serial || "")}" /></label>
          <label>اسم الجهاز (اختياري)<input id="dev-name" autocomplete="off" placeholder="مثال: كاشير المخزن الرئيسي" value="${esc(f.name || "")}" /></label>
        </div>
        ${err}
        <button class="btn primary form-submit" data-act="device-submit"${stores.length ? "" : " disabled"}>تسجيل وإظهار المفتاح</button>
        ${stores.length ? "" : `<p class="muted small form-hint" style="margin:10px 0 0">مفيش مخازن على حسابك لسه. أول جهاز يتسجل من برنامج السيرفر، مخزنه هيظهر هنا وتقدر تسجل أجهزة عليه.</p>`}
      </div>
    </main>`,
    { title: "تسجيل جهاز", subtitle: "المفتاح يظهر مرة واحدة", back: true, logout: true }
  );
}

function renderKeyReveal() {
  state.route = "device-key";
  const k = state.newKey;
  if (!k || !k.key) return renderDevices();
  const store = (state.stores || []).find((s) => s.store_id === k.store_id);
  root.innerHTML = shell(
    `<main class="content">
      <div class="card">
        <div class="card-title">مفتاح الجهاز</div>
        <p class="muted small form-hint">انسخ المفتاح ده دلوقتي وحطه في برنامج السيرفر. مش هيظهر تاني، ولو ضاع اعمل \"مفتاح جديد\" من قائمة الأجهزة.</p>
        <div class="key-box" id="key-box">${esc(k.key)}</div>
        <div class="dev-card-grid">
          <div><span class="lbl">السيريال</span><b class="num">${esc(k.serial || "—")}</b></div>
          <div><span class="lbl">المخزن</span><b>${esc(store ? store.store_name || store.store_code : k.store_id || "—")}</b></div>
        </div>
        <div class="key-actions">
          <button class="btn" data-act="copy-key">نسخ المفتاح</button>
          <button class="btn primary" data-act="key-done">تم</button>
        </div>
      </div>
    </main>`,
    { title: "مفتاح الجهاز", subtitle: "يظهر مرة واحدة", back: true, logout: true }
  );
}

function deviceErrorText(e) {
  const k = e && e.kind;
  const rekey = e && e.action === "rekey";
  if (k === "missing") return "دالة التسجيل لسه مش متاحة على السيرفر. جرب تاني بعد شوية.";
  if (k === "serial_taken") return "السيريال ده متسجل على جهاز تاني. لو هو نفس الجهاز، اعمل له مفتاح جديد من قائمة الأجهزة.";
  if (k === "no_store") return "المخزن ده مش موجود على السيرفر. حدّث الصفحة وجرب تاني.";
  if (k === "not_authorized") return "مش مسموح لك تسجل جهاز على المخزن ده.";
  if (k === "invalid_serial" && rekey) return "الجهاز ده مش موجود أو اتشال. حدّث القائمة وجرب تاني.";
  if (k === "invalid_serial") return "سيريال الجهاز مش صالح. اكتبه من غير مسافات.";
  return (rekey ? "تغيير المفتاح فشل: " : "التسجيل فشل: ") + ((e && e.message) || "خطأ غير معروف");
}

async function submitDevice() {
  const storeId = (document.getElementById("dev-store") || {}).value || "";
  const serial = ((document.getElementById("dev-serial") || {}).value || "").trim();
  const name = ((document.getElementById("dev-name") || {}).value || "").trim();
  const f = state.devForm || (state.devForm = {});
  f.storeId = storeId;
  f.serial = serial;
  f.name = name;
  f.err = null;
  if (!storeId) {
    f.err = "اختار المخزن الأول.";
    return renderNewDevice();
  }
  if (!serial) {
    f.err = "اكتب سيريال الجهاز.";
    return renderNewDevice();
  }
  setBusy(true);
  try {
    const res = await api.registerDevice({ storeId, serial, name });
    if (!res || !res.key) throw new Error("رد السيرفر مفيهوش مفتاح");
    state.newKey = { ...res, serial: res.serial || serial, store_id: res.store_id || storeId };
    setBusy(false);
    await loadDevices();
    return renderKeyReveal();
  } catch (e) {
    setBusy(false);
    f.err = deviceErrorText(e);
    return renderNewDevice();
  }
}

async function doRekey(el) {
  const id = el.getAttribute("data-id");
  const label = el.getAttribute("data-label") || "الجهاز";
  if (!id) return;
  const ok = window.confirm("مفتاح جديد لـ " + label + "؟ المفتاح القديم هيبطل يشتغل فورًا.");
  if (!ok) return;
  setBusy(true);
  try {
    const res = await api.rekeyDevice(id);
    if (!res || !res.key) throw new Error("رد السيرفر مفيهوش مفتاح");
    const dev = (state.devices || []).find((d) => d.device_id === id) || {};
    state.newKey = {
      ...res,
      serial: res.serial || dev.serial || "",
      store_id: res.store_id || dev.store_id || null
    };
    setBusy(false);
    await loadDevices();
    return renderKeyReveal();
  } catch (e) {
    setBusy(false);
    state.devErr = e;
    renderDevices();
    window.alert(deviceErrorText(e));
  }
}

async function copyKey(btn) {
  const box = document.getElementById("key-box");
  const text = box ? box.textContent.trim() : "";
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch (e) {
    ok = false;
  }
  if (!ok && box) {
    try {
      const r = document.createRange();
      r.selectNodeContents(box);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      ok = document.execCommand && document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
  }
  btn.textContent = ok ? "تم النسخ ✓" : "حدد المفتاح بصباعك وانسخه";
}

/* ------------------------------ جوه المخزن ------------------------------ */

async function openStore(storeId) {
  const store = state.stores.find((s) => s.store_id === storeId);
  if (!store) return;
  state.store = store;
  state.tab = "movements";
  state.movements = null;
  state.stock = null;
  state.movErr = null;
  state.stockErr = null;
  renderStore();
  const [mov, st] = await Promise.all([
    api.fetchMovements(storeId).catch((e) => {
      state.movErr = e;
      return [];
    }),
    api.fetchStock(storeId).catch((e) => {
      state.stockErr = e;
      return [];
    })
  ]);
  state.movements = mov;
  state.stock = st;
  renderStore();
}

function movementRow(m) {
  const k = kindInfo(m.ref_type);
  const sign = k.dir === "in" ? "in" : k.dir === "out" ? "out" : Number(m.qty) < 0 ? "out" : "in";
  return `
    <div class="mv">
      <div class="mv-top">
        <span class="badge ${k.dir}">${esc(k.label)}</span>
        <span class="mv-qty ${sign}"><span class="num">${qty(m.qty)}</span></span>
      </div>
      <div class="mv-item">${esc(m.product_name || m.product_code)}<small>${esc(m.product_code || "")}${m.section_code ? " · " + esc(m.section_code) : ""}</small></div>
      <div class="mv-meta">
        <span>${esc(m.by_user || "—")}</span>
        <span>${esc(m.device_name || m.device_serial || "—")}</span>
        <span>${esc(fmtTime(m.received_at || m.doc_date))}</span>
        ${m.line_total != null ? `<span>${money(Math.abs(m.line_total))}</span>` : ""}
      </div>
    </div>`;
}

function movementsPanel() {
  if (state.movErr) {
    return `<div class="card empty">الحركات مش ظاهرة.<br><span class="muted">الـ view <code>v_movements</code> لسه ما اتعملش على السيرفر.<br><span class="tiny">${esc(state.movErr.message || "")}</span></span></div>`;
  }
  if (!state.movements) return skeleton(3);
  if (!state.movements.length) return `<div class="card empty">مفيش حركات مسجلة على المخزن ده لحد الآن.</div>`;
  return `<div class="mv-list">${state.movements.map(movementRow).join("")}</div>`;
}

function stockPanel() {
  if (state.stockErr) {
    return `<div class="card empty">الأصناف مش ظاهرة.<br><span class="muted tiny">${esc(state.stockErr.message || "")}</span></div>`;
  }
  if (!state.stock) return skeleton(3);
  if (!state.stock.length) return `<div class="card empty">مفيش أرصدة مسجلة للمخزن ده.</div>`;
  const rows = state.stock
    .map((p) => {
      const q = Number(p.qty) || 0;
      return `
      <div class="stock-row">
        <div class="st-main">
          <div class="st-name">${esc(p.product_name || p.product_code)}</div>
          <div class="st-sub">${esc(p.product_code || "")}${p.section_code ? " · " + esc(p.section_code) : ""}${p.unit ? " · " + esc(p.unit) : ""}</div>
        </div>
        <div class="st-qty ${q < 0 ? "bad" : ""}"><span class="num">${num(q, 3)}</span></div>
      </div>`;
    })
    .join("");
  return `<div class="stock-list">${rows}</div>`;
}

function devicesPanel(store) {
  const devs = storeDevices(store);
  if (!devs.length) return `<div class="card empty">مفيش أجهزة مربوطة بالمخزن ده.</div>`;
  return `<div class="dev-list">${devs
    .map(
      (d) => `
    <div class="dev-card">
      <div class="dev-card-head">
        <div class="dev-card-id">
          <span class="dot ${syncTone(d.last_seen_at)}"></span>
          <div>
            <div class="dev-card-name">${esc(d.name || d.serial)}</div>
            <div class="dev-card-serial">${esc(d.serial || "")}</div>
          </div>
        </div>
      </div>
      <div class="dev-card-grid">
        <div><span class="lbl">آخر مزامنة</span><b>${esc(fmtRel(d.last_seen_at))}</b></div>
        <div><span class="lbl">آخر مستخدم</span><b>${esc(d.last_user || "—")}</b></div>
        <div><span class="lbl">الإصدار</span><b>${esc(d.app_version || "—")}</b></div>
        <div><span class="lbl">الحالة</span><b>${d.active === false ? "موقوف" : "شغال"}</b></div>
      </div>
    </div>`
    )
    .join("")}</div>`;
}

function skeleton(n) {
  return `<div class="sk-list">${Array.from({ length: n })
    .map(() => `<div class="sk"></div>`)
    .join("")}</div>`;
}

function renderStore() {
  state.route = "store";
  const s = state.store;
  if (!s) return renderStores();
  const tabs = [
    { id: "movements", label: "الحركات", count: state.movements ? state.movements.length : null },
    { id: "stock", label: "الأصناف", count: state.stock ? state.stock.length : null },
    { id: "devices", label: "الأجهزة", count: storeDevices(s).length }
  ];
  const panel = state.tab === "movements" ? movementsPanel() : state.tab === "stock" ? stockPanel() : devicesPanel(s);

  root.innerHTML = shell(
    `<main class="content">
      <section class="store-hero">
        <div class="sh-head">
          <div>
            <div class="sh-name">${esc(s.store_name || s.store_code)}</div>
            <div class="sh-code-row">
              <span class="sh-code">${esc(s.store_code || "")}</span>
              ${s.store_code ? `<span class="code-copy" data-act="copy-code" data-code="${esc(s.store_code)}">نسخ</span>` : ""}
            </div>
          </div>
          ${Number(s.open_alarms) > 0 ? `<span class="pill bad">${num(s.open_alarms, 0)} بالسالب</span>` : `<span class="pill ok">سليم</span>`}
        </div>
        <div class="sh-grid">
          <div><span class="lbl">مبيعات اليوم</span><b class="good">${money(s.sales_today)}</b></div>
          <div><span class="lbl">${s.stock_value_cost != null ? "قيمة المخزون" : "كمية المخزون"}</span><b>${s.stock_value_cost != null ? money(s.stock_value_cost) : num(s.stock_qty_total) + " وحدة"}</b></div>
          <div><span class="lbl">حركات اليوم</span><b>${s.movements_today != null ? num(s.movements_today, 0) : num(s.vouchers_today, 0)}</b></div>
          <div><span class="lbl">آخر مزامنة</span><b>${esc(fmtRel(s.last_seen_at))}</b></div>
        </div>
      </section>
      <nav class="tabs">
        ${tabs
          .map(
            (t) =>
              `<button class="tab ${state.tab === t.id ? "active" : ""}" data-act="tab" data-tab="${t.id}">${esc(t.label)}${
                t.count != null ? ` <span class="tab-count">${num(t.count, 0)}</span>` : ""
              }</button>`
          )
          .join("")}
      </nav>
      <div class="panel">${panel}</div>
    </main>`,
    { title: s.store_name || s.store_code, subtitle: "جوه المخزن", back: true, refresh: true }
  );
}


/* ------------------------------ إحصائيات ------------------------------ */

function arabicDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  if (isNaN(d)) return "";
  return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric", numberingSystem: "latn", timeZone: "UTC" });
}

function rangeText(range) {
  if (!range) return "";
  return range.from === range.to ? arabicDate(range.from) : "من " + arabicDate(range.from) + " إلى " + arabicDate(range.to);
}

function unitLabel(u) {
  if (u === "KG") return "كجم";
  if (u === "LB") return "رطل";
  return u || "";
}

function bar(pct) {
  return `<div class="bar"><i style="width:${Math.max(4, Math.min(100, Number(pct) || 0))}%"></i></div>`;
}

function note(err, msg) {
  if (err) return `<div class="card empty">القراءة دي مش متاحة على السيرفر.<br><span class="tiny">${esc(err)}</span></div>`;
  return `<div class="card empty">${esc(msg)}</div>`;
}

async function openStats() {
  state.route = "stats";
  renderStats();
  if (!state.stats.data) await loadStats();
}

async function loadStats() {
  const s = state.stats;
  try {
    const data = await api.fetchStats(s.period, s.storeId || null, state.stores.map((x) => x.store_id));
    state.stats.data = data;
    state.stats.errors = data.errors || {};
  } catch (e) {
    state.stats.errors = { all: e.message || "فشل التحميل" };
  }
  if (state.route === "stats") renderStats();
}

async function toggleAlerts(storeId) {
  state.stats.openAlerts = state.stats.openAlerts === storeId ? null : storeId;
  renderStats();
  if (state.stats.openAlerts && !state.stats.alertItems[storeId]) {
    try {
      state.stats.alertItems[storeId] = await api.fetchStock(storeId);
    } catch (e) {
      state.stats.alertItems[storeId] = [];
    }
    if (state.route === "stats") renderStats();
  }
}

function invoiceTotals(d) {
  const rows = (d.invoices || []).filter((r) => r.kind === "delivery");
  const count = rows.length;
  const sales = rows.reduce((a, r) => a + (Number(r.total) || 0), 0);
  return { count, sales, avg: count ? sales / count : 0 };
}

function storeRows(d) {
  const byStore = new Map();
  (state.stores || []).forEach((s) => {
    if (state.stats.storeId && s.store_id !== state.stats.storeId) return;
    byStore.set(s.store_id, {
      store_id: s.store_id,
      store_code: s.store_code,
      store_name: s.store_name,
      movements: d.movementCounts && d.movementCounts[s.store_id] != null ? d.movementCounts[s.store_id] : null,
      sales: 0,
      invoices: 0,
      stock_value: Number(s.stock_value_cost) || 0,
      stock_qty: Number(s.stock_qty_total) || 0
    });
  });
  (d.invoices || [])
    .filter((r) => r.kind === "delivery")
    .forEach((r) => {
      const row = byStore.get(r.store_id);
      if (!row) return;
      row.sales += Number(r.total) || 0;
      row.invoices += 1;
    });
  return Array.from(byStore.values());
}

function staleDevices() {
  const store = state.stats.storeId ? state.stores.find((s) => s.store_id === state.stats.storeId) : null;
  const code = store ? store.store_code : null;
  const nowMs = Date.now();
  return (state.devices || [])
    .filter((d) => !code || d.store_code === code)
    .filter((d) => !d.last_seen_at || nowMs - new Date(d.last_seen_at).getTime() > 6 * 3600000)
    .sort((a, b) => ((a.last_seen_at || "") < (b.last_seen_at || "") ? -1 : 1));
}

function rankRow(o) {
  const tag = o.storeId ? "button" : "div";
  const attrs = o.storeId ? ` data-act="open-store" data-id="${esc(o.storeId)}"` : "";
  return `<${tag} class="rank-row"${attrs}>
      <span class="rank ${o.i < 3 ? "top" : ""}">${o.i + 1}</span>
      <div class="rank-main">
        <div class="rank-name">${esc(o.name)}</div>
        <div class="rank-sub">${esc(o.sub || "")}</div>
        ${bar(o.pct)}
      </div>
      <div class="rank-val"><b>${o.main}</b><small>${o.alt}</small></div>
    </${tag}>`;
}

function itemsBlock(d, errs) {
  const items = d.items || [];
  const metric = state.stats.itemMetric;
  /* العقد بيحدد qty_sold / value_sold: حركات DELIVERY و CASH_DELIVERY بس */
  const key = metric === "value" ? "value_sold" : "qty_sold";
  const altKey = metric === "value" ? "qty_sold" : "value_sold";
  const rows = items
    .slice()
    .sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0))
    .slice(0, 8);
  const head = `<div class="block-head">
      <h2>الأكثر بيعًا</h2>
      <div class="mini-seg">
        <button data-act="item-metric" data-metric="qty" class="${metric === "qty" ? "active" : ""}">بالكمية</button>
        <button data-act="item-metric" data-metric="value" class="${metric === "value" ? "active" : ""}">بالقيمة</button>
      </div>
    </div>`;
  if (!rows.length) return `<section class="block">${head}${note(errs.items, "مفيش حركة على الأصناف في الفترة دي.")}</section>`;
  const bars = charts.hBarRows(
    rows.map((it) => ({
      name: it.product_name || it.product_code,
      subHtml:
        (it.product_code ? `<span class="num">${esc(it.product_code)}</span> · ` : "") +
        (metric === "value" ? num(it[altKey], 2) + " " + unitLabel(it.unit) : money(it[altKey])),
      value: Number(it[key]) || 0,
      valueText: metric === "value" ? money(it[key]) : num(it[key], 2) + " " + unitLabel(it.unit)
    }))
  );
  return `<section class="block">${head}${bars}</section>`;
}

function storesBlock(d, errs) {
  const metric = state.stats.storeMetric || "sales";
  const key = metric === "sales" ? "sales" : metric === "stock" ? "stock_value" : "movements";
  const rows = storeRows(d)
    .slice()
    .sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0));
  const head = `<div class="block-head">
      <h2>المخازن</h2>
      <div class="mini-seg three">
        <button data-act="store-metric" data-metric="sales" class="${metric === "sales" ? "active" : ""}">مبيعات</button>
        <button data-act="store-metric" data-metric="stock" class="${metric === "stock" ? "active" : ""}">قيمة المخزون</button>
        <button data-act="store-metric" data-metric="movements" class="${metric === "movements" ? "active" : ""}">حركات</button>
      </div>
    </div>`;
  if (!rows.length) return `<section class="block">${head}${note(errs.stores || errs.movements, "مفيش بيانات مخازن.")}</section>`;
  const valText = (r) =>
    metric === "sales"
      ? money(r.sales)
      : metric === "stock"
      ? money(r.stock_value)
      : r.movements == null
      ? "—"
      : num(r.movements, 0) + " حركة";
  const subText = (r) =>
    metric === "sales"
      ? (r.movements == null ? "—" : num(r.movements, 0) + " حركة") + " · " + num(r.invoices, 0) + " فاتورة"
      : metric === "stock"
      ? num(r.stock_qty, 0) + " وحدة في المخزن"
      : money(r.sales) + " مبيعات";
  const bars = charts.hBarRows(
    rows.map((r) => ({
      name: r.store_name || r.store_code,
      subHtml: (r.store_code ? `<span class="num">${esc(r.store_code)}</span> · ` : "") + subText(r),
      value: Number(r[key]) || 0,
      valueText: valText(r),
      storeId: r.store_id
    }))
  );
  return `<section class="block">${head}${bars}</section>`;
}

function alertsBlock(d, errs) {
  const rows = (d.alerts || []).filter((a) => Number(a.items_out) + Number(a.items_negative) > 0);
  const head = `<h2>أصناف خلص رصيدها</h2>`;
  if (!rows.length) return `<section class="block">${head}${note(errs.alerts, "مفيش أصناف بالسالب أو بصفر.")}</section>`;
  const bars = charts.stackRows(
    rows.map((a) => ({
      name: a.store_name || a.store_code,
      storeId: a.store_id,
      parts: [
        { value: a.items_negative, cls: "neg" },
        { value: a.items_out, cls: "out" }
      ],
      valueText: num(Number(a.items_negative) + Number(a.items_out), 0) + " صنف"
    }))
  );
  const legend = `<div class="stack-legend">
      <span><i class="sw neg"></i>بالسالب</span>
      <span><i class="sw out"></i>صفر</span>
    </div>`;
  const open = rows.find((a) => state.stats.openAlerts === a.store_id);
  const detail = open ? `<div class="stack-detail">${alertDetail(open, state.stats.alertItems[open.store_id])}</div>` : "";
  return `<section class="block">${head}${legend}${bars}${detail}</section>`;
}

function alertDetail(a, items) {
  const rows = (items || [])
    .filter((r) => Number(r.qty) <= 0)
    .sort((x, y) => Number(x.qty) - Number(y.qty))
    .slice(0, 25);
  if (!rows.length) {
    return `<div class="alert-items"><div class="muted small">مفيش أصناف بالسالب أو بصفر في المخزن ده دلوقتي.</div></div>`;
  }
  return `<div class="alert-items">${rows
    .map(
      (r) => `<div class="alert-line">
          <span class="al-main">
            <b>${esc(r.product_name || r.product_code)}</b>
            <small class="num">${esc(r.product_code || "")}</small>
          </span>
          <span class="pill ${Number(r.qty) < 0 ? "bad" : ""}">${num(r.qty, 2)} ${esc(r.unit || "")}</span>
        </div>`
    )
    .join("")}</div>`;
}

function devicesBlock() {
  const rows = staleDevices();
  const head = `<h2>أجهزة ما زامنتش من أكتر من ٦ ساعات</h2>`;
  if (!rows.length) return `<section class="block">${head}<div class="card empty">كل الأجهزة زامنت خلال آخر ٦ ساعات.</div></section>`;
  const body = rows
    .map(
      (dv) => `<div class="dev-stale">
        <i class="dot dead"></i>
        <div><b>${esc(dv.name || dv.serial)}</b><small>${esc(dv.store_name || dv.store_code)} · ${esc(dv.serial || "")}</small></div>
        <span class="since">${esc(fmtRel(dv.last_seen_at))}</span>
      </div>`
    )
    .join("");
  return `<section class="block">${head}${body}</section>`;
}


/* ------------------------------ الرسوم (SVG مضمّن) ------------------------------ */

const SERIES_COLORS = ["#e8a33d", "#35c48a", "#6f9dff", "#c98bd6", "#f0d264", "#5ec8c8"];

function hourLabel(h) {
  if (h === 0) return "12ص";
  if (h === 12) return "12م";
  return h < 12 ? h + "ص" : h - 12 + "م";
}

function monthCaption(range) {
  if (!range) return "";
  const d = new Date(range.from + "T00:00:00Z");
  const t = new Date(range.to + "T00:00:00Z");
  const m1 = d.toLocaleDateString("ar-EG", { month: "long", numberingSystem: "latn", timeZone: "UTC" });
  const m2 = t.toLocaleDateString("ar-EG", { month: "long", numberingSystem: "latn", timeZone: "UTC" });
  const y = t.getUTCFullYear();
  return m1 === m2 ? m1 + " " + y : m1 + " – " + m2 + " " + y;
}

/* سلسلة المبيعات: بالساعة لو الفترة يوم، وباليوم لو أسبوع أو شهر */
function salesSeries(d, period) {
  const rows = (d.invoices || []).filter((r) => r.kind === "delivery");
  const range = d.range || {};
  if (period === "day") {
    const hours = new Array(24).fill(0);
    const hf = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Africa/Cairo" });
    rows.forEach((r) => {
      const t = new Date(r.created_at);
      if (isNaN(t)) return;
      const h = Number(hf.format(t));
      if (h >= 0 && h < 24) hours[h] += Number(r.total) || 0;
    });
    let start = 6;
    for (let h = 0; h < 6; h++) if (hours[h] > 0) start = h;
    const points = [];
    for (let h = start; h <= 23; h++) points.push({ label: hourLabel(h), value: hours[h] });
    return { points, caption: "ساعات اليوم" };
  }
  const byDay = new Map();
  rows.forEach((r) => {
    const key = r.doc_date || (r.created_at ? String(r.created_at).slice(0, 10) : null);
    if (!key) return;
    byDay.set(key, (byDay.get(key) || 0) + (Number(r.total) || 0));
  });
  const points = [];
  const from = new Date((range.from || "") + "T00:00:00Z");
  const to = new Date((range.to || "") + "T00:00:00Z");
  if (isNaN(from) || isNaN(to)) return { points, caption: "" };
  for (const d0 = new Date(from); d0 <= to; d0.setUTCDate(d0.getUTCDate() + 1)) {
    const key = d0.toISOString().slice(0, 10);
    points.push({ label: String(d0.getUTCDate()), value: byDay.get(key) || 0 });
  }
  return { points, caption: monthCaption(range) };
}

function lineChartSvg(series) {
  const pts = series.points || [];
  const n = pts.length;
  if (!n) return "";
  const W = 320, H = 128, L = 16, R = 16, T = 16, B = 22;
  const max = Math.max(...pts.map((p) => Number(p.value) || 0), 1);
  const x = (i) => L + ((n - 1 - i) * (W - L - R)) / Math.max(1, n - 1);
  const y = (v) => T + (1 - (Number(v) || 0) / max) * (H - T - B);
  const line = pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p.value).toFixed(1)).join(" ");
  const area = line + " L" + x(n - 1).toFixed(1) + "," + (H - B) + " L" + x(0).toFixed(1) + "," + (H - B) + " Z";
  const grid = [0.33, 0.66]
    .map((f) => {
      const yy = (T + f * (H - T - B)).toFixed(1);
      return `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="ch-grid"/>`;
    })
    .join("");
  const idx = [];
  const step = Math.max(1, Math.ceil(n / 4));
  for (let i = 0; i < n; i += step) idx.push(i);
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  const labels = idx
    .map((i) => `<text x="${x(i).toFixed(1)}" y="${H - 6}" class="ch-x">${esc(pts[i].label)}</text>`)
    .join("");
  const dots =
    n <= 12
      ? pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="2.4" class="ch-dot"/>`).join("")
      : "";
  return `<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="مبيعات الفترة">
      <defs>
        <linearGradient id="chfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e8a33d" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#e8a33d" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#chfill)"/>
      <path d="${line}" class="ch-line"/>
      ${dots}
      <text x="${L}" y="${T - 4}" class="ch-max">${num(max, 0)}</text>
      ${labels}
    </svg>`;
}

function donutSvg(rows) {
  const total = rows.reduce((a, r) => a + (Number(r.sales) || 0), 0);
  if (!total) return "";
  const R = 42, C = 2 * Math.PI * R, cx = 60, cy = 60;
  let acc = 0;
  const segs = rows
    .map((r, i) => {
      const frac = (Number(r.sales) || 0) / total;
      const len = frac * C;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${SERIES_COLORS[i % SERIES_COLORS.length]}"
        stroke-width="15" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}"
        stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      acc += len;
      return seg;
    })
    .join("");
  return `<svg viewBox="0 0 120 120" class="ch ch-donut" role="img" aria-label="توزيع المبيعات على المخازن">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="15"/>
      ${segs}
      <text x="${cx}" y="${cy - 1}" class="ch-donut-v${String(Math.round(total)).length > 6 ? " small" : ""}">${num(total, 0)}</text>
      <text x="${cx}" y="${cy + 13}" class="ch-donut-l">ج.م</text>
    </svg>`;
}

function trendBlock(d) {
  const series = salesSeries(d, state.stats.period);
  const total = series.points.reduce((a, p) => a + (Number(p.value) || 0), 0);
  const title = state.stats.period === "day" ? "المبيعات بالساعة" : "المبيعات باليوم";
  return `<section class="chart-card">
      <div class="block-head">
        <h2>${title}</h2>
        <span class="muted small">${esc(series.caption)}</span>
      </div>
      ${charts.barChartSvg(series.points, { aria: title, emptyText: "مفيش مبيعات في الفترة دي" })}
      <div class="chart-foot"><span>إجمالي الفترة</span><b>${money(total)}</b></div>
    </section>`;
}

function shareBlock(d) {
  const rows = storeRows(d)
    .filter((r) => r.sales > 0)
    .sort((a, b) => b.sales - a.sales);
  const total = rows.reduce((a, r) => a + r.sales, 0);
  if (!total) return "";
  const bars = charts.hBarRows(
    rows.map((r) => ({
      name: r.store_name || r.store_code,
      subHtml: r.store_code ? `<span class="num">${esc(r.store_code)}</span>` : "",
      value: r.sales,
      valueText: money(r.sales) + " · " + num(Math.round((r.sales / total) * 100), 0) + "%",
      storeId: r.store_id
    }))
  );
  return `<section class="block">
      <div class="block-head"><h2>نصيب كل مخزن من المبيعات</h2></div>
      ${bars}
    </section>`;
}

function renderStats() {
  state.route = "stats";
  const st = state.stats;
  const d = st.data;
  const errs = st.errors || {};
  const scopeStore = st.storeId ? state.stores.find((s) => s.store_id === st.storeId) : null;

  const filters = `<div class="filters">
      <div class="seg">
        ${[
          ["day", "اليوم"],
          ["week", "الأسبوع"],
          ["month", "الشهر"]
        ]
          .map(
            ([p, label]) =>
              `<button class="seg-btn ${st.period === p ? "active" : ""}" data-act="period" data-period="${p}">${label}</button>`
          )
          .join("")}
      </div>
      <div class="filter-row">
        <select class="store-select" data-role="store-filter" aria-label="المخزن">
          <option value="">كل المخازن</option>
          ${state.stores
            .map(
              (s) =>
                `<option value="${esc(s.store_id)}" ${st.storeId === s.store_id ? "selected" : ""}>${esc(
                  s.store_name || s.store_code
                )}</option>`
            )
            .join("")}
        </select>
        <span class="range">${esc(rangeText(d && d.range))}</span>
      </div>
    </div>`;

  let body;
  if (!d) {
    body = errs.all
      ? `<div class="card empty">تعذر تحميل الإحصائيات.<br><span class="tiny">${esc(errs.all)}</span></div>`
      : skeleton(4);
  } else {
    const inv = invoiceTotals(d);
    body = `
      <section class="kpis">
        <div class="kpi"><span>فواتير البيع</span><b>${num(inv.count, 0)}</b></div>
        <div class="kpi"><span>متوسط الفاتورة</span><b>${money(inv.avg)}</b></div>
        <div class="kpi"><span>إجمالي المبيعات</span><b class="good">${money(inv.sales)}</b></div>
      </section>
      ${trendBlock(d)}
      ${shareBlock(d)}
      ${itemsBlock(d, errs)}
      ${storesBlock(d, errs)}
      ${alertsBlock(d, errs)}
      ${devicesBlock()}`;
  }

  root.innerHTML = shell(`<main class="content">${filters}${body}</main>`, {
    title: "إحصائيات",
    subtitle: scopeStore ? scopeStore.store_name : "كل المخازن",
    back: true,
    refresh: true
  });
}

/* ------------------------------ الأحداث ------------------------------ */

function setBusy(on) {
  document.body.classList.toggle("busy", !!on);
}

document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.getAttribute("data-act");

  if (act === "logout") {
    await api.signOut();
    state.session = null;
    state.stores = [];
    state.devices = [];
    state.store = null;
    renderLogin();
    return;
  }

  if (act === "demo-login") {
    state.session = api.demoLogin(el.getAttribute("data-role"));
    await loadFleet();
    renderStores();
    return;
  }

  if (act === "signup") {
    state.signupErr = null;
    return renderSignup();
  }

  if (act === "login") {
    state.signupErr = null;
    state.loginErr = null;
    return renderLogin();
  }

  if (act === "copy-code") {
    return copyCode(el.getAttribute("data-code") || "", el.getAttribute("data-target") || "");
  }

  if (act === "store-new") {
    state.storeForm = { name: "", err: null };
    return renderNewStore();
  }

  if (act === "store-create") {
    return submitStore();
  }

  if (act === "stores") {
    state.createdStore = null;
    return renderStores();
  }

  if (act === "devices") {
    return openDevices();
  }

  if (act === "device-new") {
    state.devForm = { storeId: null, serial: "", name: "", err: null };
    return renderNewDevice();
  }

  if (act === "device-submit") {
    return submitDevice();
  }

  if (act === "rekey") {
    return doRekey(el);
  }

  if (act === "copy-key") {
    return copyKey(el);
  }

  if (act === "key-done") {
    state.newKey = null;
    return openDevices();
  }

  if (act === "open-store") {
    return openStore(el.getAttribute("data-id"));
  }

  if (act === "stats") {
    return openStats();
  }

  if (act === "period") {
    state.stats.period = el.getAttribute("data-period");
    state.stats.data = null;
    renderStats();
    return loadStats();
  }

  if (act === "item-metric") {
    state.stats.itemMetric = el.getAttribute("data-metric");
    return renderStats();
  }

  if (act === "store-metric") {
    state.stats.storeMetric = el.getAttribute("data-metric");
    return renderStats();
  }

  if (act === "alerts-toggle") {
    return toggleAlerts(el.getAttribute("data-id"));
  }

  if (act === "back") {
    if (state.route === "device-key") {
      state.newKey = null;
      return openDevices();
    }
    if (state.route === "device-new") {
      state.devForm = { storeId: null, serial: "", name: "", err: null };
      return renderDevices();
    }
    if (state.route === "store-created") {
      state.createdStore = null;
      return renderStores();
    }
    if (state.route === "store-new") return renderStores();
    if (state.route === "devices") return renderStores();
    state.store = null;
    state.movements = null;
    state.stock = null;
    return renderStores();
  }

  if (act === "tab") {
    state.tab = el.getAttribute("data-tab");
    return renderStore();
  }

  if (act === "refresh") {
    if (state.route === "stats") {
      state.stats.data = null;
      renderStats();
      return loadStats();
    }
    if (state.route === "devices") return openDevices();
    if (state.route === "store" && state.store) return openStore(state.store.store_id);
    try {
      await loadFleet();
      renderStores();
    } catch (err) {
      root.innerHTML = shell(`<main class="content"><div class="card empty">التحديث فشل: ${esc(err.message || "")}</div></main>`, {
        title: "سند",
        logout: true,
        refresh: true
      });
    }
  }
});

document.addEventListener("change", (e) => {
  const sel = e.target.closest("[data-role='store-filter']");
  if (!sel) return;
  state.stats.storeId = sel.value;
  state.stats.data = null;
  state.stats.openAlerts = null;
  renderStats();
  loadStats();
});

/* الهوامش بتاعة الشاشة: التطبيق اللي بيلف الصفحة (Flutter WebView) بينادي الدالة
 * دي بارتفاع شريط الحالة من فوق والمساحة تحت، فيتفصل الـ header عنها في وضع
 * ملء الشاشة. في المتصفح العادي مش بتنادي، والقيم تفضل صفر. */
window.sanadSetInsets = function sanadSetInsets(top, bottom) {
  const r = document.documentElement.style;
  r.setProperty("--inset-top", (Number(top) || 0) + "px");
  r.setProperty("--inset-bottom", (Number(bottom) || 0) + "px");
  return true;
};

/* خطّاف للرجوع: التطبيق (WebView أو TWA) بينادي الدالة دي لما المستخدم يدوس
 * زر الرجوع. ترجع true لو الشاشة اتعاملت مع الرجوع، وfalse يعني سيب التطبيق
 * يتصرف (يقفل). الشاشات كلها حالة داخلية، مفيش URL routing. */
window.sanadBack = function sanadBack() {
  try {
    if (state.route === "device-key") {
      state.newKey = null;
      openDevices();
      return true;
    }
    if (state.route === "device-new") {
      renderDevices();
      return true;
    }
    if (state.route === "devices") {
      renderStores();
      return true;
    }
    if (state.route === "store") {
      state.store = null;
      state.movements = null;
      state.stock = null;
      renderStores();
      return true;
    }
    if (state.route === "stats") {
      renderStores();
      return true;
    }
  } catch (e) {
    return false;
  }
  return false;
};

/* نسخ كود (كود الحساب أو كود المخزن). لو الحافظة مقفولة، بنحدد النص
 * نفسه عشان المستخدم ينسخه بصباعه. */
async function copyCode(code, targetId) {
  if (!code) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch (e) {
    ok = false;
  }
  if (!ok) {
    try {
      const el = targetId ? document.getElementById(targetId) : null;
      const r = document.createRange();
      if (el) r.selectNodeContents(el);
      else return;
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      ok = document.execCommand && document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
  }
  if (ok) {
    const btn = document.querySelector('[data-act="copy-code"][data-code="' + code.replace(/"/g, '') + '"]');
    if (btn) {
      const old = btn.textContent;
      btn.textContent = "اتنسخ ✓";
      setTimeout(() => {
        btn.textContent = old;
      }, 1600);
    }
  }
}

/* ------------------------------ التشغيل ------------------------------ */

async function boot() {
  try {
    state.session = await api.getSession();
    if (!state.session) return renderLogin();
    await loadFleet();
    renderStores();
  } catch (err) {
    root.innerHTML = `<div class="login-wrap"><div class="card empty">مش قادر أحمّل البيانات.<br><span class="muted">${esc(
      err.message || ""
    )}</span></div><button class="btn" data-act="logout">رجوع للدخول</button></div>`;
  }
}

boot();
