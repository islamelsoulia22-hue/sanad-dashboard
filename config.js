/* إعدادات سند
 *
 * supabaseUrl + anonKey: من مشروع Supabase بتاع سند (Settings → API).
 * الـ anon key مفتاح عام بطبيعته — الحماية الحقيقية في RLS على الجداول
 * وعلى الـ views. ما تحطش هنا أبداً الـ service_role key.
 *
 * لو الاتنين فاضيين، التطبيق يشتغل في وضع تجريبي ببيانات وهمية عشان
 * تقدر تجرب الشاشات من الموبايل قبل ما المفاتيح توصل.
 */
window.SANAD_CONFIG = {
  supabaseUrl: "",
  anonKey: "",
  schema: "sanad",
  brand: "سند"
};
