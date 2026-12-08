/* إعدادات سند
 *
 * supabaseUrl + anonKey: من مشروع Supabase بتاع سند (Settings → API).
 * الـ anon key مفتاح عام بطبيعته — الحماية الحقيقية في RLS على الجداول
 * وعلى الـ views. ما تحطش هنا أبداً الـ service_role key.
 *
 * لو الاتنين فاضيين، التطبيق يشتغل في وضع تجريبي ببيانات وهمية.
 */
window.SANAD_CONFIG = {
  supabaseUrl: "https://hiqapzrpjwupbzubscjy.supabase.co",
  anonKey: "sb_publishable_cpcM09msoBgiLHyPmO_4Fg_4PsSWyuJ",
  schema: "sanad",
  brand: "سند"
};
