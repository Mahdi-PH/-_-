<div align="center">

<img src="assets/share.jpg" alt="قلاع المعرفة" width="640">

# قلاع المعرفة · Knowledge Castles

**جاوِب صح، واكسب الأرض، واجعل الجزيرة كلّها لك.**
Answer right, take the land, make the whole island yours.

[**▶ العب الآن · Play now**](https://mahdi-ph.github.io/-_-/)  &nbsp;|&nbsp;  [**⬇ أندرويد · Android (APK)**](https://github.com/Mahdi-PH/-_-/releases/latest/download/knowledge-castles.apk)

</div>

لعبة أسئلة واستيلاء على أراضٍ على خريطة سداسية. تعمل بالمتصفح وعلى أندرويد، بالعرض فقط.
A quiz and territory-conquest game on a hex map. Runs in the browser and on Android, landscape only.

| ضد الذكاء الاصطناعي · vs AI | مع الأصدقاء · Friends | مصنف · Ranked |
|:--:|:--:|:--:|
| العب فورًا | غرفة خاصة حتى 4 لاعبين | ست رتب وترتيب عالمي |
| Instant match | Private room, up to 4 | Six ranks, world ladder |

<p align="center">
<img src="docs/shot-question.jpg" width="32%"> <img src="docs/shot-battle.jpg" width="32%"> <img src="docs/shot-conquest.jpg" width="32%">
</p>

**تثبيت أندرويد · Android install:** نزّل `knowledge-castles.apk` من الزر أعلاه وثبّته (اسمح بالتثبيت من مصدر غير معروف). إن كانت عندك نسخة قديمة فاحذفها أولًا.
Download `knowledge-castles.apk` with the button above and install it (allow installs from unknown sources). If an older copy is installed, remove it first.

أحدث إصدار وملاحظاته · Latest release: [Releases](https://github.com/Mahdi-PH/-_-/releases/tag/latest-apk)

---

## للمطوّرين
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
عند كل تعديل على `main` يُنشر الناتج في صفحة **Releases** برابط ثابت للتحميل:
`https://github.com/Mahdi-PH/-_-/releases/latest/download/knowledge-castles.apk`
للبناء يدويًا: تبويب **Actions** ← **Build Android APK** ← **Run workflow**.

## القبائل والأونلاين (Supabase)
1. أنشئ مشروعًا مجانيًا على supabase.com.
2. Authentication → Providers: فعّل **Anonymous sign-ins**.
3. SQL Editor: شغّل محتوى `supabase/schema.sql`.
4. الصق Project URL و anon public key في `src/js/079-config.js` ثم أعد البناء (`python3 build.py`).
`schema.sql` آمن لإعادة التشغيل (migration-safe) ويشمل: الخبرة والمستويات، الطور المصنف (Elo)، لوحات الترتيب، والمواسم (8 أسابيع، إعادة ضبط ناعمة 1000+(r−1000)×0.5).
اختبارات SQL على PostgreSQL المحلي في `tests/sql/` (انظر README هناك).

بدون هذه الإعدادات تعمل القبائل في وضع تجريبي محلي (بين نافذتين على نفس الجهاز).


## نظام الترتيب والخبرة
- مستوى 1–100 (نقاط الخبرة من المباريات)، ألقاب كل مرحلة، 20 مكافأة شكلية كل 5 مستويات.
- طور «مصنف»: 6 رتب (برونزي، فضي، ذهبي، بلاتيني، ماسي، أسطوري) بشعار لكل رتبة، 10 مباريات معايرة.
- شاشة «الترتيب» (أيقونة الكأس): عالمي، الدولة، القبائل، الأصدقاء، الأسبوعي.
- مواسم من 8 أسابيع، وسجل المواسم السابقة في شاشة المصنف.
- نتائج المصنف يُبلِّغ عنها العميل ويوفّقها الخادم بالأغلبية؛ لا حماية كاملة من عميل معدَّل.
