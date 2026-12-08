/* طبقة البيانات: كل الاستعلامات على Supabase هنا، ومفيش أي اسم جدول
 * أو عمود مكتوب بره الملف ده. المصدر: server/schema/sanad_server.sql
 * (branch feature/multi-store) — الداشبورد يقرأ من الـ views والدوال بس.
 */

import * as demo from "./demo.js";

const CFG = window.SANAD_CONFIG || {};
const SCHEMA = CFG.schema || "sanad";
const CAIRO_OFFSET = "+02:00";

export const demoMode = !CFG.supabaseUrl || !CFG.anonKey;

let client = null;
let demoSession = null;

async function loadCreateClient() {
  const mod = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  return mod.createClient;
}

export async function getClient() {
  if (demoMode) return null;
  if (client) return client;
  const createClient = await loadCreateClient();
  client = createClient(CFG.supabaseUrl, CFG.anonKey, {
    db: { schema: SCHEMA },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  return client;
}

/* ---------------- الدخول ---------------- */

export async function getSession() {
  if (demoMode) return demoSession;
  const sb = await getClient();
  const { data } = await sb.auth.getSession();
  return data.session || null;
}

export async function signIn(email, password) {
  if (demoMode) throw new Error("وضع تجريبي: استخدم أزرار الدخول التجريبي");
  const sb = await getClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(translateAuthError(error.message));
  return data.session;
}

/* إنشاء حساب جديد. بيرجع { session, needsConfirm }:
 * session موجودة لو التأكيد بالإيميل مقفول، و needsConfirm لو السيرفر بيطلب
 * تأكيد الإيميل الأول. */
export async function signUp(email, password) {
  if (demoMode) {
    demoSession = { demo: true, role: "new", email };
    return { session: demoSession, needsConfirm: false };
  }
  const sb = await getClient();
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw new Error(translateAuthError(error.message));
  return { session: data.session || null, needsConfirm: !data.session, user: data.user || null };
}

/* كود الحساب: بيتقري من الدالة اللي في قاعدة البيانات. اسم الدالة في
 * config.js (accountCodeRpc) لحد ما يتأكد من اللي بيبني السكيما، ومش
 * بنخترع اسم هنا. لو الاسم فاضي أو الدالة مش موجودة، بترجع null والشاشة
 * بتخفي الكارت بدل ما تعرض كود وهمي. */
export async function fetchAccountCode() {
  if (demoMode) return demoSession && demoSession.role !== "new" ? "DEMO1234" : null;
  const fn = CFG.accountCodeRpc;
  if (!fn) return null;
  const sb = await getClient();
  const { data, error } = await sb.rpc(fn);
  if (error) {
    if (error.code === "PGRST202" || /could not find the function/i.test(error.message || "")) return null;
    throw rpcError(error, "account_code");
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  if (typeof row === "string") return row;
  return row.account_code || row.code || null;
}

export async function signOut() {
  if (demoMode) {
    demoSession = null;
    return;
  }
  const sb = await getClient();
  await sb.auth.signOut();
}

export function demoLogin(role) {
  demoSession = { demo: true, role: role || "owner", email: role === "store" ? "store@demo" : "owner@demo" };
  return demoSession;
}

export function currentUserLabel(session) {
  if (!session) return "";
  if (session.demo) return session.role === "store" ? "مستخدم مخزن (تجريبي)" : "المالك (تجريبي)";
  return session.user && session.user.email ? session.user.email : "مستخدم";
}

/* ---------------- الاستعلامات ---------------- */

async function view(name, build) {
  const sb = await getClient();
  let q = sb.schema(SCHEMA).from(name).select("*");
  if (build) q = build(q);
  const { data, error } = await q;
  if (error) {
    const e = new Error(error.message);
    e.view = name;
    throw e;
  }
  return data || [];
}

async function table(name, cols, build) {
  const sb = await getClient();
  let q = sb.schema(SCHEMA).from(name).select(cols || "*");
  if (build) q = build(q);
  const { data, error } = await q;
  if (error) {
    const e = new Error(error.message);
    e.table = name;
    e.code = error.code;
    throw e;
  }
  return data || [];
}

/* كود المخزن بنفس قاعدة التطبيق: 'ST-' + أول 8 حروف من sha256(email|name).
 * الإيميل بيتطبع lowercase وبمسافات متشالة، فلو التطبيق بيعمل نفس الحاجة
 * الكود هيطلع زي بعضه. */
export async function storeCode(email, name) {
  const norm = String(email || "").trim().toLowerCase();
  const raw = norm + "|" + String(name || "").trim();
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return "ST-" + hex.slice(0, 8).toUpperCase();
}

/* مخازن الحساب: stores المفلترة بـ owner_email بتاع المستخدم اللي داخل. */
export async function fetchMyStores(email) {
  if (demoMode) {
    const rows = demo.stores.slice();
    if (demoSession && demoSession.role === "store") return rows.slice(0, 1);
    return rows;
  }
  const em = String(email || "").trim().toLowerCase();
  if (!em) return [];
  return table("stores", "id, code, name, owner_email, active, created_at", (q) =>
    q.eq("owner_email", em).order("created_at", { ascending: true })
  );
}

/* إضافة مخزن من الداشبورد: بيكتب owner_email والكود بنفس قاعدة التطبيق. */
export async function createStore(name, email) {
  const clean = String(name || "").trim();
  if (!clean) throw new Error("اكتب اسم المخزن");
  const em = String(email || "").trim().toLowerCase();
  const code = await storeCode(em, clean);
  if (demoMode) {
    return { id: "demo-" + code.slice(3), code, name: clean, owner_email: em };
  }
  const sb = await getClient();
  const { data, error } = await sb
    .schema(SCHEMA)
    .from("stores")
    .insert({ code, name: clean, owner_email: em })
    .select("id, code, name, owner_email")
    .single();
  if (error) {
    const e = new Error(error.message);
    e.code = error.code;
    if (error.code === "23505") e.kind = "code_taken";
    else if (error.code === "23503") e.kind = "account_missing";
    else if (error.code === "42501") e.kind = "no_permission";
    else e.kind = "other";
    throw e;
  }
  return data;
}

export async function fetchStores() {
  if (demoMode) {
    const rows = demo.stores.slice();
    if (demoSession && demoSession.role === "store") return rows.slice(0, 1);
    return rows;
  }
  return view("v_store_summary", (q) => q.order("store_name", { ascending: true }));
}

export async function fetchAllDevices() {
  if (!demoMode) {
    return table(
      "devices",
      "id, serial, name, store_id, owner_email, app_version, last_seen_at, last_user, active, created_at",
      (q) => q.order("created_at", { ascending: true })
    ).catch(() => []);
  }
  if (demoMode) {
    /* في الوضع التجريبي نحاكي نفس تقييد RLS: مستخدم المخزن يشوف أجهزة مخزنه بس */
    if (demoSession && demoSession.role === "store") {
      const mine = demo.stores[0];
      return demo.devices.filter((d) => d.store_code === mine.store_code);
    }
    return demo.devices.slice();
  }
  try {
    return await view("v_device_status", (q) => q.order("last_seen_at", { ascending: false, nullsFirst: false }));
  } catch (e) {
    return [];
  }
}

/* تسجيل جهاز جديد وتبديل مفتاحه: الدوال في قاعدة البيانات هي اللي بتتحقق
 * من الصلاحية وبتولّد المفتاح، والداشبورد بيقرأ الرد بس. مفيش مفتاح بيتولّد
 * هنا ومفيش اسم جدول أو دالة مخترعة. */

function rpcError(error, action) {
  const msg = String((error && (error.message || error.error_description)) || "rpc failed");
  const e = new Error(msg);
  e.action = action;
  e.pgCode = error && error.code;
  const low = msg.toLowerCase();
  if (low.includes("could not find the function") || (error && error.code === "PGRST202")) e.kind = "missing";
  else if (error && error.code === "23503") e.kind = "no_store";
  else if (low.includes("serial_taken")) e.kind = "serial_taken";
  else if (low.includes("not_authorized_store")) e.kind = "not_authorized";
  else if (low.includes("invalid_serial")) e.kind = "invalid_serial";
  else if (error && error.code === "42501") e.kind = "not_authorized";
  else e.kind = "other";
  return e;
}

function keyResult(data) {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  return {
    device_id: row.device_id || null,
    store_id: row.store_id || null,
    serial: row.serial || "",
    key: row.key || ""
  };
}

function demoKey() {
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 64; i++) out += hex[Math.floor(Math.random() * 16)];
  return out;
}

/* p_store_id + p_serial + p_name → { device_id, store_id, serial, key } */
export async function registerDevice({ storeId, serial, name }) {
  if (demoMode) {
    return { device_id: "demo-" + demoKey().slice(0, 8), store_id: storeId, serial, key: demoKey() };
  }
  const sb = await getClient();
  const { data, error } = await sb.rpc("sanad_register_device", {
    p_store_id: storeId,
    p_serial: serial,
    p_name: name || null
  });
  if (error) throw rpcError(error, "register");
  return keyResult(data);
}

/* p_device_id → نفس شكل رد التسجيل، بمفتاح جديد */
export async function rekeyDevice(deviceId) {
  if (demoMode) return { device_id: deviceId, store_id: null, serial: "", key: demoKey() };
  const sb = await getClient();
  const { data, error } = await sb.rpc("sanad_rekey_device", { p_device_id: deviceId });
  if (error) throw rpcError(error, "rekey");
  return keyResult(data);
}

export async function fetchMovements(storeId) {
  if (demoMode) return demo.movements(storeId);
  return view("v_movements", (q) =>
    q.eq("store_id", storeId).order("received_at", { ascending: false }).limit(300)
  );
}

export async function fetchStock(storeId) {
  if (demoMode) return demo.stock(storeId);
  try {
    return await view("v_stock_detail", (q) => q.eq("store_id", storeId).order("product_code", { ascending: true }));
  } catch (e) {
    /* لو v_stock_detail مش موجود، نرجع للـ view الأساسي في العقد */
    return view("v_stock", (q) => q.eq("store_id", storeId).order("product_code", { ascending: true }));
  }
}

/* ---------------- إحصائيات الفترة ---------------- */

/* الفترة بالتواريخ (يوم/أسبوع/شهر) بتوقيت القاهرة. toExclusive = أول يوم بعد الفترة. */
export function periodRange(period) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
  const days = period === "week" ? 7 : period === "month" ? 30 : 1;
  const start = new Date(today + "T00:00:00Z");
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const next = new Date(today + "T00:00:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  return {
    from: start.toISOString().slice(0, 10),
    to: today,
    toExclusive: next.toISOString().slice(0, 10),
    days,
    period
  };
}

export async function fetchStats(period, storeId, storeIds) {
  const range = periodRange(period);
  if (demoMode) {
    return { ...demo.stats(period, storeId, range), range, errors: {} };
  }
  const sb = await getClient();
  const errors = {};
  const fromIso = range.from + "T00:00:00" + CAIRO_OFFSET;
  const toIso = range.toExclusive + "T00:00:00" + CAIRO_OFFSET;

  const guard = async (key, run, fallback) => {
    try {
      return await run();
    } catch (e) {
      errors[key] = e.message;
      return fallback;
    }
  };

  const items = await guard(
    "items",
    async () => {
      const { data, error } = await sb.schema(SCHEMA).rpc("sanad_top_items", {
        p_store: storeId || null,
        p_from: fromIso,
        p_to: toIso,
        p_limit: 25
      });
      if (error) throw new Error(error.message);
      return data || [];
    },
    []
  );

  const alerts = await guard(
    "alerts",
    async () => {
      const { data, error } = await sb.schema(SCHEMA).from("v_store_alerts").select("*");
      if (error) throw new Error(error.message);
      return (data || []).filter((r) => !storeId || r.store_id === storeId);
    },
    []
  );

  const invoices = await guard("invoices", () => fetchInvoices(sb, range, storeId), []);

  const ids = storeId ? [storeId] : storeIds || [];
  const movementCounts = await guard("movements", () => fetchMovementCounts(sb, ids, range), {});

  return { range, items, alerts, invoices, movementCounts, errors };
}

async function fetchInvoices(sb, range, storeId) {
  const out = [];
  const page = 1000;
  const fromIso = range.from + "T00:00:00" + CAIRO_OFFSET;
  const toIso = range.toExclusive + "T00:00:00" + CAIRO_OFFSET;
  for (let p = 0; p < 8; p++) {
    let q = sb
      .schema(SCHEMA)
      .from("v_invoices")
      .select("store_id,store_code,voucher_id,kind,doc_date,total,created_at,by_user")
      .gte("created_at", fromIso)
      .lt("created_at", toIso)
      .order("created_at", { ascending: true })
      .range(p * page, p * page + page - 1);
    if (storeId) q = q.eq("store_id", storeId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    out.push(...(data || []));
    if (!data || data.length < page) break;
  }
  return out;
}

async function fetchMovementCounts(sb, ids, range) {
  const fromIso = range.from + "T00:00:00" + CAIRO_OFFSET;
  const toIso = range.toExclusive + "T00:00:00" + CAIRO_OFFSET;
  const pairs = await Promise.all(
    ids.map(async (id) => {
      const { count, error } = await sb
        .schema(SCHEMA)
        .from("v_movements")
        .select("movement_id", { count: "exact", head: true })
        .eq("store_id", id)
        .gte("received_at", fromIso)
        .lt("received_at", toIso);
      return [id, error ? null : count];
    })
  );
  const out = {};
  pairs.forEach(([id, c]) => {
    if (c != null) out[id] = c;
  });
  return out;
}

/* ---------------- أدوات ---------------- */

function translateAuthError(msg) {
  const m = (msg || "").toLowerCase();
  if (m.includes("invalid login credentials")) return "الإيميل أو الباسورد غلط";
  if (m.includes("email not confirmed")) return "الإيميل مش متفعل — أكّد الإيميل الأول";
  if (m.includes("failed to fetch")) return "مش قادر أوصل للسيرفر — اتأكد من النت";
  if (m.includes("already registered") || m.includes("already been registered")) return "الإيميل ده متسجل قبل كده. ادخل بيه بدل ما تعمل حساب جديد";
  if (m.includes("password should be at least") || m.includes("password is too short") || m.includes("weak password"))
    return "الباسورد ضعيف — لازم 6 حروف على الأقل";
  if (m.includes("invalid email") || m.includes("unable to validate email") || m.includes("email address is invalid"))
    return "الإيميل مش صح";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "فتح الحسابات الجديدة مقفول دلوقتي";
  return msg || "حصل خطأ في الدخول";
}
