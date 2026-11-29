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
