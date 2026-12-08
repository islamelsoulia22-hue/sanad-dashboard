/* طبقة البيانات: كل الاستعلامات على Supabase هنا، ومفيش أي اسم جدول
 * أو عمود مكتوب بره الملف ده. المصدر: server/schema/sanad_server.sql
 * (branch feature/multi-store) — الداشبورد يقرأ من الـ views بس.
 */

import * as demo from "./demo.js";

const CFG = window.SANAD_CONFIG || {};
const SCHEMA = CFG.schema || "sanad";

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

export async function fetchStores() {
  if (demoMode) {
    const rows = demo.stores.slice();
    if (demoSession && demoSession.role === "store") return rows.slice(0, 1);
    return rows;
  }
  return view("v_store_summary", (q) => q.order("store_name", { ascending: true }));
}

export async function fetchAllDevices() {
  if (demoMode) return demo.devices.slice();
  try {
    return await view("v_device_status", (q) => q.order("last_seen_at", { ascending: false, nullsFirst: false }));
  } catch (e) {
    return [];
  }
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
    /* لو v_stock_detail لسه ما اتعملش، نرجع للـ view الأساسي في العقد */
    return view("v_stock", (q) => q.eq("store_id", storeId).order("product_code", { ascending: true }));
  }
}

/* ---------------- أدوات ---------------- */

function translateAuthError(msg) {
  const m = (msg || "").toLowerCase();
  if (m.includes("invalid login credentials")) return "الإيميل أو الباسورد غلط";
  if (m.includes("email not confirmed")) return "الإيميل مش متفعل — أكّد الإيميل الأول";
  if (m.includes("failed to fetch")) return "مش قادر أوصل للسيرفر — اتأكد من النت";
  return msg || "حصل خطأ في الدخول";
}
