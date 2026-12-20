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

1. أنشئ بوتًا عبر `@BotFather`.
2. أنشئ GitHub Fine-grained token بصلاحية `Contents: Read and write` لهذا المستودع فقط.
3. انسخ `bot/.env.example` إلى `bot/.env` واملأ القيم.
4. شغّل البوت بواحد من الأوامر التالية:

```bash
node bot/server.js
```

أو مع ملف البيئة:

```bash
set -a && . bot/.env && set +a && npm run bot
```

لإضافة صورة، أرسل للصورة تعليقًا بهذا الشكل:

```text
/add Dior Sauvage EDP | Dior | رجالي - لوكس | عطر منعش للاستخدام اليومي
```
