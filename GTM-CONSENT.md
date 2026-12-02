# إعداد GTM لموافقة الكوكيز في SAIL

طبّق الإعدادات في مساحة عمل للحاوية GTM-N4BCQL7B. اختبر نسخة الموقع التي تتضمن واجهة الموافقة مع المساحة نفسها، ونسّق تفعيل نسختي الموقع والحاوية. الحاوية الحالية قد تحتوي على Triggers عامة تعمل عند قبول فئة واحدة.

## المتغيرات والمشغلات

أنشئ Data Layer Variables بالإصدار 2 بالأسماء التالية:
- analytics_consent وmarketing_consent.
- lead_analytics_consent وlead_marketing_consent.
- page_location وpage_path وpage_title.

أنشئ مشغلات Custom Event بالمطابقة التامة:
- sail_analytics_page_view.
- sail_marketing_page_view.
- sail_lead_submit مع شرط lead_analytics_consent يساوي granted.
- sail_lead_submit مع شرط lead_marketing_consent يساوي granted.

sail_consent_update مخصص لفحص الحالة في Preview. لا تستخدمه لإرسال PageView أو Lead. يعالج الموقع أول مشاهدة لكل فئة والمسارات الجديدة، ويتجنب إعادة إرسال المشاهدة عند إضافة الفئة الأخرى.

## Google

| Tag | المشغّل | Additional Consent Checks |
| --- | --- | --- |
| GA4 - Google Tag - All Pages | أزل All Pages. شغّله بوصفه Setup Tag قبل GA4 page_view وGenerate Lead، مع Once per page | analytics_storage |
| GA4 - Page View (جديد إذا لزم) | sail_analytics_page_view | analytics_storage |
| GA4 - Generate Lead | sail_lead_submit بشرط لقطة التحليلات | analytics_storage |
| Google tag الخاص بـ Ads | sail_marketing_page_view مع Once per page، أو Setup Tag لقياس Ads | ad_storage وad_user_data وad_personalization |
| Conversion Linker | sail_marketing_page_view مع Once per page | ad_storage وad_user_data وad_personalization |
| Google Ads Conversion Tracking إن كان موجودًا | sail_lead_submit بشرط لقطة التسويق | ad_storage وad_user_data وad_personalization |

اضبط send_page_view على false في إعدادات Google Tag وأوقف Page changes based on browser history events من GA4 Enhanced Measurement للـ Stream المعني. أزل مشغلات History Change وAll Pages القديمة من وسوم المشاهدة. في وسم GA4 Page View أرسل page_view مع page_location وpage_title من المتغيرات أعلاه. احتفظ باسم generate_lead في GA4. راجع Google tag المشترك والوجهات المتصلة حتى لا يطلق وسم التحليلات وجهة Ads قبل موافقة التسويق. اختر مصدر تحويل واحد لكل هدف Ads حتى لا تجمع عملية إرسال واحدة بين التحويل المستورد والوسم المباشر كهدفين أساسيين.

## Meta Custom HTML

أنشئ وسم Setup باسم Meta Pixel - Init. اختر Once per page وأضف فحوص ad_storage وad_user_data وad_personalization. استخدمه قبل كل من PageView وLead، واختر عدم تشغيل الوسم الرئيسي إذا فشل Setup. أزل أي مشغلات مباشرة من Init. الكود الكامل:

```html
<script>
  (function (w, d) {
    if (!w.sailTrackingConsent || !w.sailTrackingConsent.marketing) return;

    if (!w.fbq) {
      var queue = w.fbq = function () {
        if (queue.callMethod) queue.callMethod.apply(queue, arguments);
        else queue.queue.push(arguments);
      };
      w._fbq = queue;
      queue.push = queue;
      queue.loaded = true;
      queue.version = "2.0";
      queue.queue = [];

      var script = d.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      d.head.appendChild(script);
    }

    if (w.sailMetaInitialized) return;
    w.sailMetaInitialized = true;
    w.fbq("consent", "grant");
    w.fbq("set", "autoConfig", false, "29268839666110760");
    w.fbq("init", "29268839666110760");
  })(window, document);
</script>
```

أبق PageView وLead على Once per event، واشترط فحوص الموافقة الثلاثة نفسها. أوقف Automatic Advanced Matching وأي قواعد آلية أو وسوم أخرى ترسل Meta PageView أو Lead، وافحص URLs للتأكد من خلوها من البيانات الشخصية. لا تستخدم noscript pixel. وسم Meta Pixel - PageView على sail_marketing_page_view:

```html
<script>
  if (window.sailTrackingConsent && window.sailTrackingConsent.marketing && window.fbq) {
    window.fbq("trackSingle", "29268839666110760", "PageView");
  }
</script>
```

وسم Meta Pixel - Lead على sail_lead_submit بشرط lead_marketing_consent يساوي granted:

```html
<script>
  if (window.sailTrackingConsent && window.sailTrackingConsent.marketing && window.fbq) {
    window.fbq("trackSingle", "29268839666110760", "Lead");
  }
</script>
```

عند السحب، يحفظ الموقع الاختيار الجديد، يحدّث Google Consent Mode، يستدعي revoke لـ Meta إن كان محملًا، ثم يعيد تحميل الصفحة لإيقاف السكربتات المفعلة مسبقًا. تبقى معالجة كوكيز الأطراف الأخرى مرتبطة بنطاقها وإعدادات المزود.

## التحقق قبل التفعيل

1. افتح GTM Preview من مساحة العمل على نسخة الاختبار. في نافذة نظيفة، تحقق من عدم طلب GTM أو Meta قبل الموافقة ومن بقاء ذلك بعد رفض الخيارات. قد لا يتصل Preview قبل تحميل GTM.
2. جرّب التحليلات فقط والتسويق فقط والكل. راجع ترتيب default ثم update وحالة Consent لكل Tag. غيّر الخيارات من الفوتر، وتحقق من السحب وإعادة التحميل. استخدم Network للتأكد من غياب طلبات الفئة المرفوضة.
3. افحص GA4 DebugView باستخدام إعداد debug_mode المؤقت في بيئة اختبار. تحقق من page_view مرة واحدة لكل مسار بعد السماح، ثم generate_lead مرة واحدة بعد نجاح محاكى في بيئة اختبار. راجع وجهات الوسوم والبيانات المرسلة.
4. في Meta Test Events استخدم موقع اختبار يدعم الإذن التسويقي. افحص PageView أول مرة وعند التنقل، وLead عند نجاح اختبار معزول، واختفاء الأحداث عند السحب. افحص Network للتأكد من عدم إرسال حقول النموذج أو معرّفات مطابقة إضافية.
5. استخدم خاصية واختبارًا معزولين للوسوم التي ترسل تحويلات. افحص مساري النجاح والفشل في نموذج التواصل برد محاكى حتى لا تُنشأ طلبات عملاء وهمية.

المراجع:
- https://developers.google.com/tag-platform/security/guides/consent
- https://support.google.com/tagmanager/answer/10718549

## معاينة النسخة المحلية

1. شغّل npm run dev وافتح مسارًا يعمل محليًا، مثل http://localhost:3000/ar/contact. استخدم الرابط نفسه في Workspace > Preview > Connect.
2. ابدأ بملف تعريف متصفح نظيف. افتح Network مع Preserve log. اختبر الرفض هناك، فقد ينتظر Tag Assistant اتصال الحاوية حتى تمنح إحدى الفئتين.
3. بعد الموافقة، تحقق من أن Tag Assistant يعرض مسودة مساحة العمل، ثم افتح تبويبي Consent وTags لكل حدث. إذا تعذّر الاتصال جرّب Tag Assistant Companion أو ألغِ Include debug signal in the URL وأعد الاتصال.
4. اجعل التحويلات في المسودة تذهب إلى وجهات اختبار. استخدم ردًا محاكى لنموذج التواصل، واختبر التحليلات وحدها والتسويق وحده والكل والسحب وتبديل اللغة. افحص Network بعد السحب، مع تمييز الطلبات التي بدأت قبله. افحص Application > Cookies لتوثيق الكوكيز المتبقية.

## ترتيب النشر المتزامن

1. احفظ رقم إصدار الحاوية الحالي ومرجع نسخة الموقع الحالية للرجوع إليهما. افحص الوجهات المرتبطة بـ Google tag، والفوترة التحويلية في Ads، وEnhanced Measurement في GA4، وسجّل ما سيُغيّر.
2. في مساحة العمل، حضّر إصدارًا انتقاليًا. أنشئ Custom JavaScript Variable يميّز نسخة الموافقة:

```javascript
function () {
  var consent = window.sailTrackingConsent;
  return !!consent &&
    typeof consent.analytics === "boolean" &&
    typeof consent.marketing === "boolean";
}
```

3. اربط المشغلات القديمة بشرط أن تكون قيمة المتغير false، عبر نسخ مشغلاتها وإضافة الشرط. عطّل أي مشغلات تلقائية على نسخة الموافقة. اجعل مسار المشاهدة الجديد صريحًا كما في الجدول. افحص أن إعدادات GA4 العامة اللازمة لمنع التكرار لا توقف مشاهدة المسارات القديمة خلال فترة الانتقال، أو اختصر تلك الفترة واعتبر فجوة القياس احتمالًا يجب مراقبته.
4. اختبر الإصدار الانتقالي على نسخة الموقع القديمة ثم الجديدة في Preview. بعد الاعتماد، انشر الحاوية الانتقالية أولًا، ثم نسخة الموقع الجديدة. اختبر من متصفح نظيف أن المشغلات القديمة لا تعمل في النسخة الجديدة حتى عند منح فئة واحدة. تبقى النسخة القديمة على سلوكها الحالي خلال فترة الانتقال فقط.
5. بعد التحقق من وصول نسخة الموقع الجديدة وانتهاء التداخل مع الصفحات القديمة، احذف المشغلات الانتقالية. عند الرجوع، حافظ على الحاوية المتوافقة مع نسخة الموقع التي تخدم الزوار. تجنّب إعادة إصدار حاوية بوسوم All Pages غير مشروطة بينما نسخة الموافقة تخدم الزوار.

## سحب الموافقة والكوكيز

التنفيذ الحالي يعيد تحميل الصفحة عند سحب فئة سبق تفعيلها. قد تُرسل الفئة التي بقيت مفعلة مشاهدة جديدة بسبب إعادة التحميل. طلبات الشبكة التي بدأت قبل السحب قد تكتمل. ينهي الموقع كوكيز Google Analytics وGoogle Ads وMeta المعروفة والقابلة للقراءة للفئة المرفوضة على المسار الجذري ونطاق الموقع. راجع في Preview أي أسماء أو مسارات مخصصة. كوكيز HttpOnly تتطلب معالجة من الخادم الذي أصدرها. كوكيز نطاقات مزودي الطرف الثالث تتبع إمكانات المزود والمتصفح.

يمكن إضافة وسوم TikTok وSnapchat لاحقًا على sail_marketing_page_view وعلى sail_lead_submit بشرط لقطة التسويق، مع فحوص التسويق وتعطيل أحداث المشاهدة الآلية ومراجعة آلية السحب الخاصة بكل مزود. لا توجد وسوم TikTok أو Snapchat ضمن هذه التعديلات.

## تشخيص Consent في Tag Assistant

يضع HTML الأولي أمر consent default قبل hydration. يقرأ مكوّن التفضيلات الاختيار المحفوظ ثم يضع consent update قبل تحميل الحاوية وأحداث الموقع. عند الرفض الكامل لا تُحمّل الحاوية، لذلك تحقّق من الحالة عبر window.dataLayer وNetwork. بعد منح إحدى الفئتين، استخدم Preview للتحقق من حالة الوسوم الفعلية. غياب تقرير Consent في جلسة لم تُحمّل GTM لا يكفي للحكم على تهيئة الأمر الافتراضي.
