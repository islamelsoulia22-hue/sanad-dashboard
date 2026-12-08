/* بيانات تجريبية — بتظهر بس لما المفاتيح تكون فاضية في config.js.
 * الشكل مطابق لأعمدة الـ views في sanad_server.sql عشان التبديل
 * على البيانات الحقيقية ما يغيّرش حاجة في الشاشات.
 */

const now = Date.now();
const mins = (m) => new Date(now - m * 60000).toISOString();
const hours = (h) => new Date(now - h * 3600000).toISOString();

export const stores = [
  {
    store_id: "11111111-1111-1111-1111-111111111111",
    store_code: "WH-MAIN",
    store_name: "المخزن الرئيسي",
    devices: 2,
    vouchers_today: 14,
    movements_today: 37,
    sales_today: 18450.5,
    stock_qty_total: 1240.75,
    stock_value_cost: 186300,
    stock_value_sale: 214500,
    open_alarms: 2,
    last_seen_at: mins(3)
  },
  {
    store_id: "22222222-2222-2222-2222-222222222222",
    store_code: "WH-TANTA",
    store_name: "مخزن طنطا",
    devices: 1,
    vouchers_today: 8,
    movements_today: 21,
    sales_today: 7320,
    stock_qty_total: 612.5,
    stock_value_cost: 94000,
    stock_value_sale: 108250,
    open_alarms: 0,
    last_seen_at: mins(41)
  },
  {
    store_id: "33333333-3333-3333-3333-333333333333",
    store_code: "WH-MAHALLA",
    store_name: "مخزن المحلة",
    devices: 1,
    vouchers_today: 0,
    movements_today: 0,
    sales_today: 0,
    stock_qty_total: 318.25,
    stock_value_cost: 41200,
    stock_value_sale: 48700,
    open_alarms: 4,
    last_seen_at: hours(9)
  },
  {
    store_id: "44444444-4444-4444-4444-444444444444",
    store_code: "WH-KAFR",
    store_name: "مخزن كفر الزيات",
    devices: 0,
    vouchers_today: 0,
    movements_today: 0,
    sales_today: 0,
    stock_qty_total: 0,
    stock_value_cost: 0,
    stock_value_sale: 0,
    open_alarms: 0,
    last_seen_at: null
  }
];

export const devices = [
  { key_prefix: "a1b2c3", owner_email: "owner@demo", device_id: "d1", serial: "HN-88231", name: "هاند المخزن ١", store_code: "WH-MAIN", store_name: "المخزن الرئيسي", app_version: "1.2.30", last_seen_at: mins(3), last_user: "اسلام", active: true },
  { key_prefix: "9f8e7d", owner_email: "owner@demo", device_id: "d2", serial: "HN-88244", name: "هاند المخزن ٢", store_code: "WH-MAIN", store_name: "المخزن الرئيسي", app_version: "1.2.30", last_seen_at: mins(57), last_user: "محمود", active: true },
  { key_prefix: "c0ffee", owner_email: "owner@demo", device_id: "d3", serial: "ZB-11902", name: "هاند طنطا", store_code: "WH-TANTA", store_name: "مخزن طنطا", app_version: "1.2.28", last_seen_at: mins(41), last_user: "سيد", active: true },
  { key_prefix: "5d4c3b", owner_email: "owner@demo", device_id: "d4", serial: "ZB-11988", name: "هاند المحلة", store_code: "WH-MAHALLA", store_name: "مخزن المحلة", app_version: "1.2.21", last_seen_at: hours(9), last_user: "حسن", active: true }
];

const MOVES = [
  { ref_type: "DELIVERY", product_code: "P-1024", product_name: "جبنة رومي", section_code: "GEN", qty: -12.5, by_user: "اسلام", device_name: "هاند المخزن ١", min: 4 },
  { ref_type: "RECEIPT", product_code: "P-2001", product_name: "لبن بودرة", section_code: "GEN", qty: 40, by_user: "محمود", device_name: "هاند المخزن ٢", min: 22 },
  { ref_type: "DELIVERY", product_code: "P-3300", product_name: "زيت ذرة ١ لتر", section_code: "OIL", qty: -6, by_user: "اسلام", device_name: "هاند المخزن ١", min: 35 },
  { ref_type: "RETURN_CUST", product_code: "P-1024", product_name: "جبنة رومي", section_code: "GEN", qty: 1.75, by_user: "اسلام", device_name: "هاند المخزن ١", min: 48 },
  { ref_type: "DELIVERY", product_code: "P-4100", product_name: "سكر معبأ ١ كجم", section_code: "GEN", qty: -24, by_user: "محمود", device_name: "هاند المخزن ٢", min: 66 },
  { ref_type: "TRANSFER_OUT", product_code: "P-5200", product_name: "دقيق فاخر", section_code: "BAK", qty: -50, by_user: "اسلام", device_name: "هاند المخزن ١", min: 90 },
  { ref_type: "ADJUSTMENT", product_code: "P-5200", product_name: "دقيق فاخر", section_code: "BAK", qty: -2.25, by_user: "اسلام", device_name: "هاند المخزن ١", min: 120 },
  { ref_type: "RECEIPT", product_code: "P-6100", product_name: "شاي ناعم", section_code: "DRY", qty: 18, by_user: "محمود", device_name: "هاند المخزن ٢", min: 150 },
  { ref_type: "RETURN_SUP", product_code: "P-6100", product_name: "شاي ناعم", section_code: "DRY", qty: -3, by_user: "اسلام", device_name: "هاند المخزن ١", min: 190 },
  { ref_type: "DELIVERY", product_code: "P-2001", product_name: "لبن بودرة", section_code: "GEN", qty: -8.5, by_user: "اسلام", device_name: "هاند المخزن ١", min: 240 }
];

export function movements(storeId) {
  const store = stores.find((s) => s.store_id === storeId) || stores[0];
  if (store.store_code !== "WH-MAIN") {
    if (store.store_code === "WH-TANTA") {
      return MOVES.slice(0, 4).map((m) => row(m, store));
    }
    return [];
  }
  return MOVES.map((m) => row(m, store));
}

function row(m, store) {
  return {
    store_id: store.store_id,
    store_code: store.store_code,
    store_name: store.store_name,
    movement_uid: "m-" + m.product_code + "-" + m.min,
    product_code: m.product_code,
    product_name: m.product_name,
    section_code: m.section_code,
    qty: m.qty,
    ref_type: m.ref_type,
    ref_id: "DOC-20261208-00" + m.min,
    doc_date: new Date(now).toISOString().slice(0, 10),
    by_user: m.by_user,
    device_serial: "",
    device_name: m.device_name,
    received_at: mins(m.min)
  };
}

export function stock(storeId) {
  const store = stores.find((s) => s.store_id === storeId) || stores[0];
  const base = [
    { product_code: "P-1024", product_name: "جبنة رومي", unit: "KG", section_code: "GEN", qty: 84.25, price: 320, cost: 265 },
    { product_code: "P-2001", product_name: "لبن بودرة", unit: "KG", section_code: "GEN", qty: 120, price: 95, cost: 78 },
    { product_code: "P-3300", product_name: "زيت ذرة ١ لتر", unit: "LB", section_code: "OIL", qty: 46, price: 88, cost: 74 },
    { product_code: "P-4100", product_name: "سكر معبأ ١ كجم", unit: "KG", section_code: "GEN", qty: -6, price: 42, cost: 36 },
    { product_code: "P-5200", product_name: "دقيق فاخر", unit: "KG", section_code: "BAK", qty: 210.5, price: 28, cost: 22 },
    { product_code: "P-6100", product_name: "شاي ناعم", unit: "KG", section_code: "DRY", qty: 15, price: 240, cost: 198 },
    { product_code: "P-7200", product_name: "مكرونة إسباجتي", unit: "KG", section_code: "DRY", qty: -12.75, price: 34, cost: 27 },
    { product_code: "P-8100", product_name: "عصير مانجو", unit: "LB", section_code: "DRINKS", qty: 72, price: 25, cost: 19 },
    { product_code: "P-9100", product_name: "زبدة طبيعي", unit: "KG", section_code: "DRY", qty: 0, price: 210, cost: 175 }
  ];
  if (store.store_code === "WH-MAIN") return base.map((p) => ({ ...p, store_id: store.store_id, store_code: store.store_code }));
  return base.slice(0, 4).map((p) => ({ ...p, qty: Math.max(0, p.qty / 3), store_id: store.store_id, store_code: store.store_code }));
}

export function devicesFor(storeCode) {
  return devices.filter((d) => d.store_code === storeCode);
}

/* ---------------- إحصائيات الفترة (بيانات تجريبية) ---------------- */

const ITEM_BASE = [
  ["P-1024", "جبنة رومي", "KG", 38.5, 320, 0.62],
  ["P-2001", "لبن بودرة", "KG", 96, 95, 0.45],
  ["P-3300", "زيت ذرة ١ لتر", "LB", 210, 88, 0.71],
  ["P-4100", "سكر معبأ ١ كجم", "KG", 180, 42, 0.58],
  ["P-5200", "دقيق فاخر", "KG", 145, 28, 0.66],
  ["P-6100", "شاي ناعم", "KG", 22, 240, 0.5],
  ["P-7200", "مكرونة إسباجتي", "KG", 96, 34, 0.55],
  ["P-8100", "عصير مانجو", "LB", 60, 25, 0.6]
];

export function stats(period, storeId, range) {
  const mult = period === "week" ? 6.2 : period === "month" ? 25.5 : 1;
  const scoped = storeId ? stores.filter((s) => s.store_id === storeId) : stores;
  const share = storeId ? 0.27 : 1;

  // نفس شكل sanad_top_items: qty / value للحركة الكلية، و qty_sold / value_sold للبيع
  // نفس أعمدة sanad_top_items بالحرف: qty_sold / value_sold / qty_in
  const items = ITEM_BASE.map(([code, name, unit, qty, price, soldShare], i) => {
    const q = +(qty * mult * share * (0.92 + (i % 3) * 0.06)).toFixed(2);
    const sold = +(q * soldShare).toFixed(2);
    return {
      product_code: code,
      product_name: name,
      unit,
      qty_sold: sold,
      value_sold: Math.round(sold * price),
      qty_in: +(q - sold).toFixed(2)
    };
  });

  // v_invoices: صف لكل سند، بإيقاع أسبوعي عشان خط المبيعات يبان فيه شكل
  const WEEK = [1.18, 0.86, 1.0, 0.92, 1.22, 1.42, 0.62]; // الأحد .. السبت
  const invoices = [];
  const dayCount = range ? range.days : 1;
  scoped.forEach((s) => {
    for (let i = 0; i < dayCount; i++) {
      const day = new Date((range ? range.from : new Date().toISOString().slice(0, 10)) + "T00:00:00Z");
      day.setUTCDate(day.getUTCDate() + i);
      const key = day.toISOString().slice(0, 10);
      const f = WEEK[day.getUTCDay()];
      const daySales = Math.round((s.sales_today || 0) * f);
      const n = Math.min(18, Math.max(0, Math.round((s.vouchers_today || 0) * f)));
      if (!n || !daySales) continue;
      const base = Math.floor(daySales / n);
      for (let k = 0; k < n; k++) {
        const amount = k === 0 ? daySales - base * (n - 1) : base + ((k % 3) - 1) * Math.round(base * 0.1);
        invoices.push({
          store_id: s.store_id,
          store_code: s.store_code,
          voucher_id: "inv-" + s.store_code + "-" + key + "-" + k,
          kind: "delivery",
          doc_date: key,
          total: Math.max(0, amount),
          created_at: new Date(day.getTime() + (8 + Math.floor((k * 11) / n)) * 3600000).toISOString(),
          by_user: k % 2 ? "محمود" : "اسلام"
        });
      }
    }
  });

  // v_store_alerts: عدّادات كاملة + قوايم الأكواد
  const alerts = scoped.map((s) => {
    const rows = stock(s.store_id);
    const out = rows.filter((p) => Number(p.qty) === 0).map((p) => p.product_code);
    const neg = rows.filter((p) => Number(p.qty) < 0).map((p) => p.product_code);
    return {
      store_id: s.store_id,
      store_code: s.store_code,
      store_name: s.store_name,
      items_out: out.length,
      items_negative: neg.length,
      out_products: out,
      negative_products: neg
    };
  });

  const movementCounts = {};
  scoped.forEach((s, i) => {
    movementCounts[s.store_id] = Math.round((s.movements_today || 0) * mult * (1 + i * 0.04));
  });

  return { items, alerts, invoices, movementCounts };
}
