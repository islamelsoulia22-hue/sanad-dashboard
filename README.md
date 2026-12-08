# سند — داشبورد الموبايل

داشبورد عربي RTL للموبايل بيقرأ من مشروع Supabase بتاع سند (`sanad` schema).
شاشتين في النسخة دي:

1. **كل المخازن** — كارت لكل مخزن: قيمة المخزون، مبيعات اليوم، عدد حركات
   اليوم، الأصناف اللي في السالب، وآخر مزامنة لكل جهاز جوه المخزن.
2. **جوه المخزن** — ثلاث تابات: الحركات (نوع، صنف، كمية، موظف، جهاز، وقت)،
   الأصناف والأرصدة، والأجهزة مع آخر مزامنة.

الدخول بـ Supabase Auth. المالك بيشوف كل المخازن، ومستخدم المخزن بيشوف
مخزنه بس — والقصر ده متعمول في قاعدة البيانات (RLS) مش في الشاشة بس.

## التشغيل

الموقع ستاتيك بالكامل (HTML + CSS + JS، بدون build step).

```
config.js   ← حط supabaseUrl و anonKey هنا
index.html
app.js      ← الشاشات
data.js     ← كل الاستعلامات (أسماء الجداول/الـ views هنا بس)
demo.js     ← بيانات وهمية تظهر لما المفاتيح فاضية
```

المفاتيح: Supabase Dashboard → Project Settings → API. حط **anon public key**
فقط. الـ `service_role` ممنوع يتحط في أي حاجة بتتشحن للمتصفح.

طالما `supabaseUrl` و `anonKey` فاضيين، التطبيق يفتح في **وضع تجريبي** ببيانات
وهمية (زرارين: دخول كمالك / دخول كمستخدم مخزن) عشان الشاشات تتجرب من الموبايل
قبل ما المفاتيح توصل. أول ما المفاتيح تتحط، الوضع التجريبي يختفي والدخول الحقيقي
يشتغل.

## الـ views المستخدمة (من `server/schema/sanad_server.sql`)

| View | الشاشة |
|---|---|
| `v_store_summary` | كروت كل المخازن + هيدر المخزن |
| `v_device_status` | الأجهزة وآخر مزامنة (في الكارت و في تاب الأجهزة) |
| `v_movements` | تاب الحركات — **مش موجود في العقد لحد الآن** (الشاشة بتقول كده بوضوح) |
| `v_stock_detail` / `v_stock` | تاب الأصناف — `v_stock_detail` مقترح، والتطبيق بيرجع لـ `v_stock` لو مش موجود |

مفيش أي كتابة على السيرفر من الداشبورد: قراءة بس.

### حقول ناقصة في العقد (التطبيق بيتعامل معاها بديل)

- `movements_today`: مش موجود في `v_store_summary` → التطبيق بيعرض
  `vouchers_today` لو الحقل مش موجود.
- `stock_value_cost` / `stock_value_sale`: مش موجودين → التطبيق بيعرض كمية
  المخزون (`stock_qty_total`) بدل القيمة.
- اسم الصنف في `v_stock`: مش موجود (الأرصدة بكود الصنف بس) → التطبيق بيعرض
  الكود لو الاسم مش موجود.

## الأمان (RLS)

القراءة كلها من الـ views، والقصر على مخزن المستخدم متعمول في قاعدة البيانات:
جدول `sanad.user_stores` يربط مستخدم Supabase Auth بمخزن، ودالة
`sanad.can_see_store(store_id)` بتستخدمه في سياسات RLS على الجداول الأساسية،
والـ views بتتحول `security_invoker = true` وتتفتح لـ `authenticated` بس.

من غير الجزء ده، أي مستخدم مسجل يقدر يقرا مخازن تانية من نفس الـ views.

#

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
#

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
 

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
ا

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
ل

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
ن

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
ش

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
ر

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
 

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
(

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
G

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
i

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
t

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
H

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
u

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
b

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
 

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
P

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
a

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
g

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
e

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
s

الريبو عام (`sanad-dashboard`) و GitHub Pages بيبني من فرع `main` في الجذر:

```
https://<owner>.github.io/sanad-dashboard/
```

الـ anon key عام بطبيعته — اللي بيحمي البيانات هو RLS. الـ `service_role` عمره
ما يتحط هنا.

## تشغيل محلي

```
python3 -m http.server 8000
# افتح http://localhost:8000
```
)