# Arabic style guide (all Arabic UI and site copy)

Model: Google's own Arabic for Google Business Profile (support.google.com/business, hl=ar).
Write formal, clear Modern Standard Arabic exactly in that register. Rewrite from the
English meaning; never translate word for word, never add claims the English does not make.

## Register
- Formal MSA only. No colloquial words (no منيو، ويكند، شو، هلق، خلّي، مو).
- Short, direct sentences. One idea per sentence. No hype, no exclamation marks,
  no filler ("في عالم اليوم"، "حلول مبتكرة"، "بكل سهولة ويسر").
- Address the reader as "أنت" (masculine singular, as Google does): يمكنك، مؤسستك، ملفك.
- Prefer "يمكنك + verb" for capabilities; imperative for actions and buttons.

## Terms (use exactly these)
| English | Arabic |
|---|---|
| Google Business Profile | "الملف التجاري على Google" (your profile: ملفك التجاري) |
| business / venue / location (the business) | مؤسستك / المؤسسة |
| location (place, address) | الموقع الجغرافي |
| locations (several businesses) | المؤسسات |
| Google Search / Google Maps | "بحث Google" / "خرائط Google" |
| review(s) | المراجعة / المراجعات |
| reply / respond | الردّ / رُدّ |
| rating / star rating | التقييم / التقييم بالنجوم |
| post(s) | المشاركة / المشاركات |
| update (post type) | آخر الأخبار |
| offer / event (post types) | العرض / الحدث |
| coupon code | رمز القسيمة |
| terms and conditions | الأحكام والشروط |
| call-to-action button | زر الإجراء |
| attributes | السمات |
| opening hours / special hours / more hours | ساعات العمل / ساعات العمل الخاصّة / ساعات العمل الإضافية |
| closed / open | مُغلق / مفتوح |
| photos and videos | الصور والفيديوهات |
| performance / insights | الأداء |
| verification / verify | إثبات الملكية / إثبات ملكية |
| website / phone number | الموقع الإلكتروني / رقم الهاتف |
| customers / users | العملاء / المستخدِمون |
| dashboard | لوحة التحكم |
| settings | الإعدادات |
| sign in / sign out / sign up | تسجيل الدخول / تسجيل الخروج / الاشتراك |
| upload | تحميل |
| save / edit / delete / cancel | حفظ / تعديل / حذف / إلغاء |
| sync | مزامنة |
| AI | الذكاء الاصطناعي |
| draft | مسودة |
| approve | اعتماد / اعتمِد |
| QR code | رمز الاستجابة السريعة |
| notification | إشعار |
| plan / subscription / billing | الباقة / الاشتراك / الفوترة |
| free / per month | مجانًا / شهريًا |

Keep these in Latin letters: Google, NNH AI Studio, Pro, Free (as plan name only when the
English uses it as a name), Stripe, Wi-Fi, PDF, CSV.

## Spelling and punctuation
- Put "Google" in Latin letters; quote product and feature names: "خرائط Google".
- Diacritics that remove ambiguity, as Google does: انقر، اختَر، أدخِل، أضِف، انتقِل، عدِّل،
  حسِّن، شارِك، اعتمِد، رُدّ، الردّ، تمّ، يتمّ، أنّ، إنّ.
- Tanween on alif: مجانًا، شهريًا، تلقائيًا (not مجاناً).
- Arabic comma "،" and question mark "؟". Colon after a short label: "ملاحظة: ...".
- Western digits (10، 4.5، 19 دولارًا). Currency in words when in a sentence: 19 دولارًا شهريًا.
- Keep every placeholder and ICU expression exactly as in the English: {count}، {name},
  {count, plural, ...}، <b>...</b>. Only translate the human text inside plural branches.

## Buttons and labels
- Buttons: short imperative or noun: حفظ، تعديل، اعتمِد الردّ، إضافة مشاركة، ابدأ مجانًا.
- Status labels: noun phrases: تمّ النشر، قيد المراجعة، مسودة، مُغلق.
- Errors: state what happened, then what to do: "تعذّر حفظ التغييرات. يُرجى المحاولة مرة أخرى."
