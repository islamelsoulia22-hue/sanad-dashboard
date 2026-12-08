import * as api from "./data.js";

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
  lastLoad: null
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

/* ------------------------------ كل المخازن ------------------------------ */

async function loadFleet() {
  const [stores, devices] = await Promise.all([api.fetchStores(), api.fetchAllDevices()]);
  state.stores = stores || [];
  state.devices = devices || [];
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
          <div class="sc-code">${esc(s.store_code || "")}</div>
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

function renderStores() {
  state.route = "stores";
  const t = totals();
  const cards = state.stores.length
    ? state.stores.map(storeCard).join("")
    : `<div class="card empty">مفيش مخازن ظاهرة لحسابك.<br><span class="muted">لو المفروض تشوف مخزن، اطلب من المالك يربط حسابك بالمخزن.</span></div>`;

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
      <div class="sec-head">
        <h2>المخازن</h2>
        <span class="muted small">${num(state.stores.length, 0)} مخزن · تحديث ${esc(fmtTime(state.lastLoad))}</span>
      </div>
      <div class="store-list">${cards}</div>
    </main>`,
    { title: "سند", subtitle: api.currentUserLabel(state.session), logout: true, refresh: true }
  );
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
            <div class="sh-code">${esc(s.store_code || "")}</div>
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

  if (act === "open-store") {
    return openStore(el.getAttribute("data-id"));
  }

  if (act === "back") {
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
