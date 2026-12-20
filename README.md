# نفحات

منصة عربية لاكتشاف العطور ومقارنتها واختيار العطر المناسب للشخصية والمناسبات والميزانية.

## مصدر البيانات المفتوح

يستخدم المشروع مجموعة بيانات العطور المفتوحة من Scento:

- [قاعدة بيانات العطور](https://www.scento.com/perfume-database)
- الترخيص: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)
- النسبة المطلوبة: **Scento — https://www.scento.com/perfume-database**

يتم حفظ نسخة مختارة من المجموعة في `data/scento-perfumes.json`. الصور لا تُنسخ من العلامات التجارية؛ ويمكن للمستخدم رفع صورته الخاصة من صفحة تفاصيل العطر.

## بوت تيليجرام لإضافة الصور

يمكن للمالك المصرح له إرسال صورة عطر لتُرفع تلقائيًا إلى مستودع GitHub وتُضاف إلى `data/curated-perfumes.json`.

لتشغيله مجانًا عبر GitHub Actions، أضف أسرار المستودع من **Settings → Secrets and variables → Actions → New repository secret**:

- `TELEGRAM_BOT_TOKEN`: توكن البوت من `@BotFather`.
- `TELEGRAM_ALLOWED_USER_IDS`: رقم حساب تيليجرام المسموح له، من `@userinfobot`.

لا حاجة لإنشاء GitHub token؛ سير العمل يستخدم رمز GitHub مؤقتًا ومحدود الصلاحيات. بعد إضافة الأسرار، افتح **Actions → Telegram perfume image bot → Run workflow** لتشغيله فورًا. كما يحاول GitHub تشغيله تلقائيًا كل ست ساعات. قد يتوقف لعدة دقائق بين الجلسات لأن GitHub Actions ليس استضافة دائمة.

لإضافة صورة، أرسل للصورة تعليقًا بهذا الشكل:

```text
/add Dior Sauvage EDP | Dior | رجالي - لوكس | عطر منعش للاستخدام اليومي
```
