# قلاع المعرفة — Knowledge Castles

لعبة أسئلة واستيلاء على أراضٍ (خريطة سداسية) تعمل في المتصفح، ملف HTML واحد.

## التشغيل
افتح `dist/index.html` في المتصفح مباشرة.

## البناء من المصدر
```
python3 build.py
```
يجمع `src/template.html` و`src/js/*.js` والأصول من `assets/` إلى `dist/index.html`.

## الاختبارات
```
python3 tests/strat_test.py   # يحتاج Playwright
```

## الهيكل
- `src/` المصدر (قالب HTML + وحدات JS مرتبة بالاسم)
- `assets/` الصور
- `dist/` الناتج

## تطبيق أندرويد (APK)
يُبنى تلقائيًا بـ GitHub Actions (Capacitor): الاتجاه أفقي فقط، ملء الشاشة، الشاشة تبقى مضاءة.
1. تبويب **Actions** ← **Build Android APK** ← **Run workflow**.
2. بعد اكتمال البناء (نحو 5–8 دقائق) افتح التشغيلة ونزّل **knowledge-castles-apk** من قسم Artifacts.
3. فك الضغط وثبّت `knowledge-castles.apk` على الهاتف (اسمح بالتثبيت من مصدر غير معروف).

## القبائل والأونلاين (Supabase)
1. أنشئ مشروعًا مجانيًا على supabase.com.
2. Authentication → Providers: فعّل **Anonymous sign-ins**.
3. SQL Editor: شغّل محتوى `supabase/schema.sql`.
4. الصق Project URL و anon public key في `src/js/079-config.js` ثم أعد البناء (`python3 build.py`).
بدون هذه الإعدادات تعمل القبائل في وضع تجريبي محلي (بين نافذتين على نفس الجهاز).
