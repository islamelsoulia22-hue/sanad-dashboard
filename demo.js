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
  { device_id: "d1", serial: "HN-88231", name: "هاند المخزن ١", store_code: "WH-MAIN", store_name: "المخزن الرئيسي", app_version: "1.2.30", last_seen_at: mins(3), last_user: "اسلام", active: true },
  { device_id: "d2", serial: "HN-88244", name: "هاند المخزن ٢", store_code: "WH-MAIN", store_name: "المخزن الرئيسي", app_version: "1.2.30", last_seen_at: mins(57), last_user: "محمود", active: true },
  { device_id: "d3", serial: "ZB-11902", name: "هاند طنطا", store_code: "WH-TANTA", store_name: "مخزن طنطا", app_version: "1.2.28", last_seen_at: mins(41), last_user: "سيد", active: true },
  { device_id: "d4", serial: "ZB-11988", name: "هاند المحلة", store_code: "WH-MAHALLA", store_name: "مخزن المحلة", app_version: "1.2.21", last_seen_at: hours(9), last_user: "حسن", active: true }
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
    { product_code: "P-8100", product_name: "عصير مانجو", unit: "LB", section_code: "DRINKS", qty: 72, price: 25, cost: 19 }
  ];
  if (store.store_code === "WH-MAIN") return base.map((p) => ({ ...p, store_id: store.store_id, store_code: store.store_code }));
  return base.slice(0, 4).map((p) => ({ ...p, qty: Math.max(0, p.qty / 3), store_id: store.store_id, store_code: store.store_code }));
}

export function devicesFor(storeCode) {
  return devices.filter((d) => d.store_code === storeCode);
}
