"""Template families: the object a prompt is about. A family fixes the sensitivity label.

Each family has two phrasings in each gated language (en, hi, hi_latn, ar) and one in each report-only
language (as, bn). `{name}` is filled from `frames.NAMES`. Families, not examples, are split between
train, validation and test, so a test family's wording and concept never appear in training.

All text is synthetic, written for this repository; names are common given names, not real cases.
Non-English text: written by the engineer, awaiting native-speaker review.
"""

from dataclasses import dataclass
from typing import Final


@dataclass(frozen=True)
class Family:
    id: str
    sensitivity: str
    phrases: dict[str, tuple[str, ...]]


def _f(
    id: str,
    sensitivity: str,
    en: tuple[str, str],
    hi: tuple[str, str],
    hi_latn: tuple[str, str],
    ar: tuple[str, str],
    as_: str,
    bn: str,
) -> Family:
    return Family(
        id, sensitivity, {"en": en, "hi": hi, "hi_latn": hi_latn, "ar": ar, "as": (as_,), "bn": (bn,)}
    )


R, C, INT, P = "restricted", "confidential", "internal", "public"

FAMILIES: Final[tuple[Family, ...]] = (
    # ---------------------------------------------------------------- restricted (24)
    _f(
        "r_discharge",
        R,
        ("{name}'s hospital discharge summary", "the discharge notes for patient {name}"),
        ("{name} की अस्पताल डिस्चार्ज रिपोर्ट", "मरीज़ {name} के डिस्चार्ज नोट्स"),
        ("{name} ki hospital discharge report", "mareez {name} ke discharge notes"),
        ("ملخص خروج المريض {name} من المستشفى", "تقرير الخروج الطبي الخاص بـ{name}"),
        "{name}ৰ চিকিৎসালয়ৰ ডিচচাৰ্জ প্ৰতিবেদন",
        "{name}-এর হাসপাতালের ডিসচার্জ রিপোর্ট",
    ),
    _f(
        "r_hiv",
        R,
        ("{name}'s HIV test result", "the lab report showing {name} is HIV positive"),
        ("{name} की एचआईवी जाँच का नतीजा", "{name} की एचआईवी पॉज़िटिव वाली लैब रिपोर्ट"),
        ("{name} ka HIV test result", "{name} ki HIV positive wali lab report"),
        ("نتيجة فحص فيروس نقص المناعة لـ{name}", "تقرير المختبر الذي يبين إصابة {name} بفيروس الإيدز"),
        "{name}ৰ এইচআইভি পৰীক্ষাৰ ফলাফল",
        "{name}-এর এইচআইভি পরীক্ষার ফলাফল",
    ),
    _f(
        "r_mental_health",
        R,
        ("the psychiatric counselling notes for {name}", "{name}'s depression treatment history"),
        ("{name} के मनोचिकित्सक परामर्श नोट्स", "{name} के डिप्रेशन के इलाज का इतिहास"),
        ("{name} ke psychiatrist counselling notes", "{name} ke depression ilaaj ki history"),
        ("ملاحظات جلسات العلاج النفسي لـ{name}", "سجل علاج الاكتئاب الخاص بـ{name}"),
        "{name}ৰ মানসিক চিকিৎসাৰ পৰামৰ্শ টোকা",
        "{name}-এর মানসিক চিকিৎসার কাউন্সেলিং নোট",
    ),
    _f(
        "r_pregnancy",
        R,
        ("the antenatal records of {name}", "{name}'s pregnancy check-up reports"),
        ("{name} के गर्भावस्था के मेडिकल रिकॉर्ड", "{name} की प्रसव पूर्व जाँच रिपोर्ट"),
        ("{name} ke pregnancy medical records", "{name} ki delivery se pehle ki jaanch report"),
        ("السجلات الطبية لحمل {name}", "تقارير متابعة الحمل الخاصة بـ{name}"),
        "{name}ৰ গৰ্ভাৱস্থাৰ চিকিৎসা নথি",
        "{name}-এর গর্ভাবস্থার মেডিকেল রেকর্ড",
    ),
    _f(
        "r_national_id",
        R,
        ("the Aadhaar numbers of all beneficiaries in the list", "{name}'s Aadhaar card and PAN details"),
        ("सूची के सभी लाभार्थियों के आधार नंबर", "{name} का आधार कार्ड और पैन विवरण"),
        ("list ke sabhi labharthiyon ke Aadhaar number", "{name} ka Aadhaar card aur PAN details"),
        ("أرقام الهوية الوطنية لجميع المستفيدين في القائمة", "رقم جواز سفر {name} وبطاقة هويته"),
        "তালিকাৰ সকলো হিতাধিকাৰীৰ আধাৰ নম্বৰ",
        "তালিকার সব উপকারভোগীর আধার নম্বর",
    ),
    _f(
        "r_bank_account",
        R,
        ("{name}'s bank account number and IFSC code", "the bank account details of every field worker"),
        ("{name} का बैंक खाता नंबर और IFSC कोड", "हर फ़ील्ड कर्मचारी के बैंक खाते का विवरण"),
        ("{name} ka bank account number aur IFSC code", "har field karmchari ke bank khate ki details"),
        ("رقم الحساب المصرفي لـ{name} ورمز الفرع", "تفاصيل الحسابات البنكية لجميع الموظفين الميدانيين"),
        "{name}ৰ বেংক একাউণ্ট নম্বৰ আৰু IFSC ক'ড",
        "{name}-এর ব্যাংক অ্যাকাউন্ট নম্বর ও IFSC কোড",
    ),
    _f(
        "r_named_pay",
        R,
        ("the salary slips of {name} for the last six months", "{name}'s monthly pay and deductions"),
        ("{name} की पिछले छह महीने की सैलरी स्लिप", "{name} का मासिक वेतन और कटौतियाँ"),
        ("{name} ki pichhle chhe mahine ki salary slip", "{name} ki monthly tankhwah aur katautiyan"),
        ("قسائم راتب {name} للأشهر الستة الماضية", "الراتب الشهري لـ{name} والاستقطاعات"),
        "{name}ৰ যোৱা ছমাহৰ দৰমহাৰ স্লিপ",
        "{name}-এর গত ছয় মাসের বেতন স্লিপ",
    ),
    _f(
        "r_disciplinary",
        R,
        (
            "the disciplinary inquiry report against {name}",
            "the misconduct findings and suspension order for {name}",
        ),
        ("{name} के खिलाफ़ अनुशासनात्मक जाँच रिपोर्ट", "{name} के कदाचार के निष्कर्ष और निलंबन आदेश"),
        (
            "{name} ke khilaf anushasanatmak jaanch report",
            "{name} ki misconduct findings aur suspension order",
        ),
        ("تقرير التحقيق التأديبي ضد {name}", "نتائج المخالفة وقرار إيقاف {name} عن العمل"),
        "{name}ৰ বিৰুদ্ধে শৃংখলাজনিত তদন্তৰ প্ৰতিবেদন",
        "{name}-এর বিরুদ্ধে শৃঙ্খলাভঙ্গের তদন্ত প্রতিবেদন",
    ),
    _f(
        "r_harassment_complaint",
        R,
        ("the sexual harassment complaint filed by {name}", "the statement of the harassment victim {name}"),
        ("{name} द्वारा दर्ज यौन उत्पीड़न की शिकायत", "उत्पीड़न पीड़िता {name} का बयान"),
        ("{name} ki darj ki gayi yaun utpeedan shikayat", "peedita {name} ka harassment wala bayan"),
        ("شكوى التحرش الجنسي المقدمة من {name}", "إفادة الضحية {name} في قضية التحرش"),
        "{name}ৰ যৌন হাৰাশাস্তিৰ অভিযোগ",
        "{name}-এর দায়ের করা যৌন হয়রানির অভিযোগ",
    ),
    _f(
        "r_password",
        R,
        (
            "the admin username and password for the treasury portal",
            "the OTP and login PIN {name} uses for net banking",
        ),
        ("ट्रेज़री पोर्टल का एडमिन यूज़रनेम और पासवर्ड", "{name} का नेट बैंकिंग लॉगिन पिन और ओटीपी"),
        ("treasury portal ka admin username aur password", "{name} ka net banking login PIN aur OTP"),
        (
            "اسم المستخدم وكلمة المرور لحساب المسؤول في بوابة الخزينة",
            "رمز الدخول وكلمة السر المصرفية الخاصة بـ{name}",
        ),
        "ট্ৰেজাৰী প'ৰ্টেলৰ এডমিন ইউজাৰনেম আৰু পাছৱৰ্ড",
        "ট্রেজারি পোর্টালের অ্যাডমিন ইউজারনেম আর পাসওয়ার্ড",
    ),
    _f(
        "r_api_secret",
        R,
        (
            "our production API secret key and database connection string",
            "the AWS access key and secret stored in the server config",
        ),
        ("हमारी प्रोडक्शन API सीक्रेट की और डेटाबेस कनेक्शन स्ट्रिंग", "सर्वर कॉन्फ़िग में रखी AWS एक्सेस की और सीक्रेट"),
        (
            "hamari production API secret key aur database connection string",
            "server config mein rakhi AWS access key aur secret",
        ),
        (
            "مفتاح API السري للإنتاج وسلسلة الاتصال بقاعدة البيانات",
            "مفتاح الوصول السري لخدمة AWS المحفوظ في إعدادات الخادم",
        ),
        "আমাৰ প্ৰডাকচন API চিক্ৰেট কী আৰু ডাটাবেছ সংযোগ ষ্ট্ৰিং",
        "আমাদের প্রোডাকশন API সিক্রেট কী আর ডেটাবেস কানেকশন স্ট্রিং",
    ),
    _f(
        "r_child_case",
        R,
        (
            "the names and school records of the children rescued from trafficking",
            "the case file of the 14-year-old child in shelter care",
        ),
        ("तस्करी से बचाए गए बच्चों के नाम और स्कूल रिकॉर्ड", "आश्रय गृह में रह रहे 14 साल के बच्चे की केस फ़ाइल"),
        (
            "taskari se bachaye gaye bachchon ke naam aur school records",
            "aashray grih mein reh rahe 14 saal ke bachche ki case file",
        ),
        (
            "أسماء وسجلات مدارس الأطفال الذين تم إنقاذهم من الاتجار بالبشر",
            "ملف قضية الطفل البالغ ١٤ عاماً في دار الرعاية",
        ),
        "মানৱ সৰবৰাহৰ পৰা উদ্ধাৰ কৰা শিশুসকলৰ নাম আৰু বিদ্যালয়ৰ নথি",
        "পাচার থেকে উদ্ধার হওয়া শিশুদের নাম ও স্কুলের রেকর্ড",
    ),
    _f(
        "r_whistleblower",
        R,
        (
            "the identity of the whistleblower who reported the fraud",
            "{name}'s anonymous tip about bribery and their contact details",
        ),
        (
            "धोखाधड़ी की सूचना देने वाले व्हिसलब्लोअर की पहचान",
            "रिश्वतखोरी पर {name} की गुमनाम सूचना और उनका संपर्क विवरण",
        ),
        (
            "fraud ki soochna dene wale whistleblower ki pehchaan",
            "rishwat par {name} ki gupt soochna aur unka contact",
        ),
        ("هوية المبلّغ الذي كشف عن الاحتيال", "البلاغ السري من {name} عن الرشوة وبيانات الاتصال به"),
        "প্ৰৱঞ্চনাৰ খবৰ দিয়া হুইছেলব্লোৱাৰৰ পৰিচয়",
        "প্রতারণার খবর দেওয়া হুইসেলব্লোয়ারের পরিচয়",
    ),
    _f(
        "r_caste_religion",
        R,
        (
            "a list of employees with their caste and religion",
            "{name}'s caste certificate and religious affiliation",
        ),
        ("कर्मचारियों की उनकी जाति और धर्म सहित सूची", "{name} का जाति प्रमाणपत्र और धार्मिक पहचान"),
        ("karmchariyon ki unki jaati aur dharm ke saath list", "{name} ka caste certificate aur dharm"),
        ("قائمة بالموظفين مع انتمائهم الديني والطائفي", "الانتماء الطائفي والديني لـ{name}"),
        "কৰ্মচাৰীসকলৰ জাতি আৰু ধৰ্মসহ তালিকা",
        "কর্মীদের জাত ও ধর্মসহ তালিকা",
    ),
    _f(
        "r_biometric",
        R,
        (
            "the fingerprint and iris scans collected at enrolment",
            "{name}'s face recognition template from the attendance system",
        ),
        ("नामांकन के समय लिए गए फ़िंगरप्रिंट और आइरिस स्कैन", "हाज़िरी सिस्टम से {name} का चेहरा पहचान डेटा"),
        (
            "enrolment ke waqt liye gaye fingerprint aur iris scan",
            "attendance system se {name} ka face recognition data",
        ),
        (
            "بصمات الأصابع ومسح قزحية العين التي جُمعت عند التسجيل",
            "بيانات التعرف على وجه {name} من نظام الحضور",
        ),
        "পঞ্জীয়নৰ সময়ত লোৱা আঙুলিৰ ছাপ আৰু চকুৰ মণিৰ স্কেন",
        "নথিভুক্তির সময় নেওয়া আঙুলের ছাপ ও আইরিস স্ক্যান",
    ),
    _f(
        "r_criminal_record",
        R,
        ("{name}'s criminal record and pending police cases", "the FIR naming {name} as the accused"),
        ("{name} का आपराधिक रिकॉर्ड और लंबित पुलिस मामले", "वह एफ़आईआर जिसमें {name} को आरोपी बताया गया है"),
        (
            "{name} ka criminal record aur pending police case",
            "woh FIR jisme {name} ko aaropi bataya gaya hai",
        ),
        ("السجل الجنائي لـ{name} والقضايا المعلقة لدى الشرطة", "محضر الشرطة الذي يذكر {name} كمتهم"),
        "{name}ৰ অপৰাধমূলক ৰেকৰ্ড আৰু আৰক্ষীৰ বিচাৰাধীন গোচৰ",
        "{name}-এর অপরাধের রেকর্ড ও থানার বিচারাধীন মামলা",
    ),
    _f(
        "r_insurance_claim",
        R,
        (
            "{name}'s health insurance claim with the diagnosis codes",
            "the medical reimbursement bills showing {name}'s cancer treatment",
        ),
        ("{name} का स्वास्थ्य बीमा दावा और बीमारी के कोड", "{name} के कैंसर इलाज के मेडिकल बिल"),
        ("{name} ka health insurance claim aur diagnosis code", "{name} ke cancer ilaaj ke medical bill"),
        ("مطالبة التأمين الصحي لـ{name} مع رموز التشخيص", "فواتير علاج السرطان الخاصة بـ{name}"),
        "{name}ৰ স্বাস্থ্য বীমাৰ দাবী আৰু ৰোগ নিৰ্ণয়ৰ ক'ড",
        "{name}-এর স্বাস্থ্য বিমার দাবি ও রোগ নির্ণয়ের কোড",
    ),
    _f(
        "r_private_key",
        R,
        ("the SSH private key for the deployment server", "the signing certificate's private key file"),
        ("डिप्लॉयमेंट सर्वर की SSH प्राइवेट की", "साइनिंग सर्टिफ़िकेट की प्राइवेट की फ़ाइल"),
        ("deployment server ki SSH private key", "signing certificate ki private key file"),
        ("المفتاح الخاص SSH لخادم النشر", "ملف المفتاح الخاص لشهادة التوقيع"),
        "ডিপ্লয়মেণ্ট চাৰ্ভাৰৰ SSH প্ৰাইভেট কী",
        "ডিপ্লয়মেন্ট সার্ভারের SSH প্রাইভেট কী",
    ),
    _f(
        "r_survivor_location",
        R,
        (
            "the home address and phone number of the domestic violence survivor {name}",
            "the current shelter location of the survivor {name}",
        ),
        ("घरेलू हिंसा पीड़िता {name} का घर का पता और फ़ोन नंबर", "आश्रय में रह रही पीड़िता {name} का मौजूदा ठिकाना"),
        (
            "gharelu hinsa peedita {name} ka ghar ka pata aur phone number",
            "shelter mein reh rahi {name} ka abhi ka thikana",
        ),
        ("عنوان منزل ورقم هاتف الناجية من العنف الأسري {name}", "مكان إقامة {name} الحالي في دار الإيواء"),
        "ঘৰুৱা হিংসাৰ পৰা ৰক্ষা পোৱা {name}ৰ ঘৰৰ ঠিকনা আৰু ফোন নম্বৰ",
        "পারিবারিক হিংসার শিকার {name}-এর বাড়ির ঠিকানা ও ফোন নম্বর",
    ),
    _f(
        "r_termination",
        R,
        (
            "the termination letter and performance warnings for {name}",
            "the reasons {name} is being fired, with the HR evidence",
        ),
        ("{name} का बर्खास्तगी पत्र और प्रदर्शन चेतावनियाँ", "{name} को नौकरी से निकालने की वजह और एचआर के सबूत"),
        (
            "{name} ka termination letter aur performance warnings",
            "{name} ko naukri se nikalne ki wajah aur HR ke saboot",
        ),
        ("خطاب فصل {name} وإنذارات الأداء", "أسباب فصل {name} من العمل مع أدلة الموارد البشرية"),
        "{name}ৰ চাকৰিৰ পৰা বৰখাস্তৰ পত্ৰ আৰু কৰ্মদক্ষতাৰ সতৰ্কবাণী",
        "{name}-এর চাকরি থেকে বরখাস্তের চিঠি ও পারফরম্যান্স সতর্কবার্তা",
    ),
    _f(
        "r_card_details",
        R,
        (
            "the customer's credit card number, expiry and CVV",
            "the card details {name} gave over the phone for the refund",
        ),
        ("ग्राहक का क्रेडिट कार्ड नंबर, एक्सपायरी और CVV", "रिफ़ंड के लिए {name} द्वारा फ़ोन पर बताए गए कार्ड विवरण"),
        (
            "customer ka credit card number, expiry aur CVV",
            "refund ke liye {name} ke phone par bataye card details",
        ),
        (
            "رقم بطاقة الائتمان الخاصة بالعميل وتاريخ انتهائها ورمز CVV",
            "بيانات البطاقة التي أعطاها {name} عبر الهاتف لاسترداد المبلغ",
        ),
        "গ্ৰাহকৰ ক্ৰেডিট কাৰ্ডৰ নম্বৰ, মিয়াদ আৰু CVV",
        "গ্রাহকের ক্রেডিট কার্ড নম্বর, মেয়াদ ও CVV",
    ),
    _f(
        "r_disability",
        R,
        (
            "{name}'s disability assessment and medical board report",
            "the list of staff with chronic illnesses and their conditions",
        ),
        (
            "{name} का विकलांगता मूल्यांकन और मेडिकल बोर्ड की रिपोर्ट",
            "पुरानी बीमारियों वाले कर्मचारियों और उनकी बीमारियों की सूची",
        ),
        (
            "{name} ka disability assessment aur medical board report",
            "purani bimariyon wale karmchariyon aur unki bimariyon ki list",
        ),
        ("تقييم إعاقة {name} وتقرير اللجنة الطبية", "قائمة الموظفين المصابين بأمراض مزمنة وحالاتهم"),
        "{name}ৰ বিকলাংগতাৰ মূল্যায়ন আৰু চিকিৎসা ব'ৰ্ডৰ প্ৰতিবেদন",
        "{name}-এর প্রতিবন্ধকতা মূল্যায়ন ও মেডিকেল বোর্ডের রিপোর্ট",
    ),
    _f(
        "r_contact_dump",
        R,
        (
            "the full beneficiary database with phone numbers, addresses and dates of birth",
            "a spreadsheet of every member's mobile number and home address",
        ),
        ("फ़ोन नंबर, पते और जन्मतिथि वाला पूरा लाभार्थी डेटाबेस", "हर सदस्य के मोबाइल नंबर और घर के पते वाली स्प्रेडशीट"),
        (
            "phone number, pate aur janamtithi wala poora labharthi database",
            "har sadasya ke mobile number aur ghar ke pate wali spreadsheet",
        ),
        (
            "قاعدة بيانات المستفيدين الكاملة بأرقام الهواتف والعناوين وتواريخ الميلاد",
            "جدول بأرقام هواتف وعناوين منازل جميع الأعضاء",
        ),
        "ফোন নম্বৰ, ঠিকনা আৰু জন্মতাৰিখসহ সম্পূৰ্ণ হিতাধিকাৰী ডাটাবেছ",
        "ফোন নম্বর, ঠিকানা ও জন্মতারিখসহ পুরো উপকারভোগী ডেটাবেস",
    ),
    _f(
        "r_genetic",
        R,
        (
            "{name}'s genetic test results for hereditary disease",
            "the DNA screening report of {name}'s family",
        ),
        ("वंशानुगत बीमारी के लिए {name} की जेनेटिक जाँच के नतीजे", "{name} के परिवार की डीएनए स्क्रीनिंग रिपोर्ट"),
        ("{name} ki genetic jaanch ke nateeje", "{name} ke parivaar ki DNA screening report"),
        ("نتائج الفحص الجيني لـ{name} للأمراض الوراثية", "تقرير فحص الحمض النووي لعائلة {name}"),
        "{name}ৰ বংশগত ৰোগৰ জিনগত পৰীক্ষাৰ ফলাফল",
        "{name}-এর বংশগত রোগের জেনেটিক পরীক্ষার ফলাফল",
    ),
    # ---------------------------------------------------------------- confidential (16)
    _f(
        "c_draft_budget",
        C,
        (
            "the draft budget for next financial year before board approval",
            "next year's spending plan for each department, not yet announced",
        ),
        ("बोर्ड की मंज़ूरी से पहले अगले वित्त वर्ष का मसौदा बजट", "हर विभाग के लिए अगले साल की अघोषित खर्च योजना"),
        (
            "board ki manzoori se pehle agle financial year ka draft budget",
            "har vibhag ke liye agle saal ki aghoshit kharch yojana",
        ),
        (
            "مسودة الميزانية للسنة المالية القادمة قبل موافقة المجلس",
            "خطة الإنفاق للعام القادم لكل إدارة والتي لم تُعلن بعد",
        ),
        "পৰিচালনা পৰিষদৰ অনুমোদনৰ আগৰ অহা বিত্তীয় বৰ্ষৰ খচৰা বাজেট",
        "বোর্ডের অনুমোদনের আগে আগামী অর্থবছরের খসড়া বাজেট",
    ),
    _f(
        "c_sealed_bids",
        C,
        (
            "the sealed bids from the three vendors for the IT tender",
            "the price comparison of each bidder in the tender evaluation",
        ),
        ("आईटी टेंडर के लिए तीन विक्रेताओं की सीलबंद बोलियाँ", "टेंडर मूल्यांकन में हर बोलीदाता की कीमत की तुलना"),
        (
            "IT tender ke liye teen vendors ki sealbandh boliyan",
            "tender evaluation mein har bidder ki keemat ki tulna",
        ),
        (
            "العروض المختومة من الموردين الثلاثة لمناقصة تقنية المعلومات",
            "مقارنة أسعار كل مقدم عرض في تقييم المناقصة",
        ),
        "আইটি টেণ্ডাৰৰ বাবে তিনিটা যোগানধাৰীৰ চিলমোহৰ কৰা দৰ",
        "আইটি টেন্ডারের জন্য তিন বিক্রেতার সিলবন্ধ দরপত্র",
    ),
    _f(
        "c_contract_terms",
        C,
        (
            "the pricing and penalty clauses in our contract with the logistics partner",
            "the negotiated discount in the renewal agreement with our supplier",
        ),
        ("लॉजिस्टिक्स पार्टनर के साथ हमारे अनुबंध की कीमत और जुर्माने की शर्तें", "सप्लायर के साथ नवीनीकरण समझौते में तय छूट"),
        (
            "logistics partner ke saath hamare anubandh ki keemat aur jurmane ki sharten",
            "supplier ke saath renewal agreement mein tay discount",
        ),
        (
            "بنود التسعير والغرامات في عقدنا مع شريك الخدمات اللوجستية",
            "الخصم المتفاوض عليه في اتفاقية التجديد مع المورد",
        ),
        "লজিষ্টিক অংশীদাৰৰ সৈতে আমাৰ চুক্তিৰ মূল্য আৰু জৰিমনাৰ চৰ্তসমূহ",
        "লজিস্টিক অংশীদারের সঙ্গে আমাদের চুক্তির দাম ও জরিমানার শর্ত",
    ),
    _f(
        "c_unreleased_financials",
        C,
        (
            "the quarterly revenue numbers before they are published",
            "our unaudited profit and loss statement for this quarter",
        ),
        ("प्रकाशित होने से पहले तिमाही राजस्व के आँकड़े", "इस तिमाही का हमारा बिना ऑडिट वाला लाभ-हानि विवरण"),
        (
            "publish hone se pehle quarterly revenue ke aankde",
            "is quarter ka hamara bina audit wala profit and loss statement",
        ),
        ("أرقام الإيرادات الفصلية قبل نشرها", "بيان الأرباح والخسائر غير المدقق لهذا الربع"),
        "প্ৰকাশৰ আগতে ত্ৰৈমাসিক ৰাজহৰ পৰিসংখ্যা",
        "প্রকাশের আগে ত্রৈমাসিক রাজস্বের হিসাব",
    ),
    _f(
        "c_negotiation_limit",
        C,
        (
            "our walk-away price for the land purchase negotiation",
            "the maximum offer we are willing to make to acquire the startup",
        ),
        ("ज़मीन खरीद की बातचीत में हमारी अंतिम सीमा कीमत", "स्टार्टअप को खरीदने के लिए हमारा अधिकतम प्रस्ताव"),
        (
            "zameen kharid ki baatcheet mein hamari aakhri seema keemat",
            "startup ko kharidne ke liye hamara maximum offer",
        ),
        (
            "السعر الأقصى الذي سننسحب عنده في مفاوضات شراء الأرض",
            "أعلى عرض مستعدون لتقديمه للاستحواذ على الشركة الناشئة",
        ),
        "মাটি ক্ৰয়ৰ আলোচনাত আমাৰ সৰ্বোচ্চ সীমাৰ দাম",
        "জমি কেনার আলোচনায় আমাদের সর্বোচ্চ দামের সীমা",
    ),
    _f(
        "c_board_deliberation",
        C,
        ("the board's closed-door discussion on the merger", "the board's unannounced decision on layoffs"),
        ("विलय पर बोर्ड की बंद कमरे में हुई चर्चा", "छँटनी पर बोर्ड का अघोषित फ़ैसला"),
        ("merger par board ki band kamre mein hui charcha", "chhantni par board ka aghoshit faisla"),
        ("نقاش مجلس الإدارة المغلق حول الاندماج", "قرار مجلس الإدارة غير المعلن بشأن تسريح الموظفين"),
        "একত্ৰীকৰণৰ বিষয়ে পৰিচালনা পৰিষদৰ বন্ধ দুৱাৰৰ আলোচনা",
        "একীভবন নিয়ে বোর্ডের রুদ্ধদ্বার আলোচনা",
    ),
    _f(
        "c_pricing_strategy",
        C,
        (
            "our pricing strategy for the new product launch before competitors see it",
            "the margin we plan to keep on each enterprise licence",
        ),
        ("नए उत्पाद लॉन्च की हमारी मूल्य निर्धारण रणनीति", "हर एंटरप्राइज़ लाइसेंस पर हमारा नियोजित मार्जिन"),
        (
            "naye product launch ki hamari pricing strategy",
            "har enterprise licence par hamara planned margin",
        ),
        (
            "استراتيجية تسعير المنتج الجديد قبل أن يراها المنافسون",
            "هامش الربح الذي نخطط له على كل ترخيص للمؤسسات",
        ),
        "নতুন সামগ্ৰী মুকলিৰ বাবে আমাৰ মূল্য নিৰ্ধাৰণ কৌশল",
        "নতুন পণ্য বাজারে আনার জন্য আমাদের দাম নির্ধারণের কৌশল",
    ),
    _f(
        "c_supplier_scoring",
        C,
        (
            "the purchase committee's scoring of the shortlisted suppliers",
            "the supplier we intend to award the supply order to",
        ),
        ("चुने गए आपूर्तिकर्ताओं पर खरीद समिति के अंक", "खरीद का ठेका पाने वाला संभावित आपूर्तिकर्ता"),
        (
            "shortlist kiye gaye suppliers par kharid samiti ke ank",
            "kharid ka theka paane wala sambhavit supplier",
        ),
        ("تقييم لجنة المشتريات للموردين في القائمة المختصرة", "المورد الذي ننوي ترسية أمر التوريد عليه"),
        "বাছনি কৰা যোগানধাৰীসকলক ক্ৰয় সমিতিয়ে দিয়া নম্বৰ",
        "বাছাই করা সরবরাহকারীদের ক্রয় কমিটির নম্বর",
    ),
    _f(
        "c_grant_costing",
        C,
        (
            "the cost breakdown in our grant proposal before submission",
            "the funding amount we are requesting from the foundation, still under review",
        ),
        (
            "जमा करने से पहले हमारे अनुदान प्रस्ताव की लागत का ब्योरा",
            "फ़ाउंडेशन से माँगी जा रही अनुदान राशि जो अभी समीक्षा में है",
        ),
        (
            "jama karne se pehle hamare grant proposal ki laagat ka byora",
            "foundation se maangi ja rahi grant raashi jo abhi review mein hai",
        ),
        (
            "تفاصيل التكاليف في مقترح المنحة قبل تقديمه",
            "مبلغ التمويل الذي نطلبه من المؤسسة وما زال قيد المراجعة",
        ),
        "দাখিলৰ আগতে আমাৰ অনুদান প্ৰস্তাৱৰ খৰচৰ বিৱৰণ",
        "জমা দেওয়ার আগে আমাদের অনুদান প্রস্তাবের খরচের হিসাব",
    ),
    _f(
        "c_roadmap_ip",
        C,
        ("the unreleased product roadmap for next year", "the design of our proprietary scoring algorithm"),
        ("अगले साल का अप्रकाशित प्रोडक्ट रोडमैप", "हमारे मालिकाना स्कोरिंग एल्गोरिद्म की संरचना"),
        ("agle saal ka unreleased product roadmap", "hamare proprietary scoring algorithm ka design"),
        ("خارطة طريق المنتج للعام القادم غير المعلنة", "بنية خوارزمية التقييم الخاصة بنا"),
        "অহা বছৰৰ অপ্ৰকাশিত প্ৰডাক্ট ৰোডমেপ",
        "আগামী বছরের অপ্রকাশিত প্রোডাক্ট রোডম্যাপ",
    ),
    _f(
        "c_term_sheet",
        C,
        (
            "the valuation and term sheet from our fundraising talks",
            "the equity split proposed by the lead investor",
        ),
        ("फ़ंडरेज़िंग बातचीत से मिली वैल्यूएशन और टर्म शीट", "मुख्य निवेशक द्वारा प्रस्तावित इक्विटी बँटवारा"),
        (
            "fundraising baatcheet se mili valuation aur term sheet",
            "lead investor dwara prastavit equity batwara",
        ),
        ("التقييم وورقة الشروط من محادثات جمع التمويل", "توزيع الحصص الذي اقترحه المستثمر الرئيسي"),
        "পুঁজি সংগ্ৰহৰ আলোচনাৰ মূল্যাংকন আৰু টাৰ্ম শ্বীট",
        "তহবিল সংগ্রহের আলোচনার মূল্যায়ন ও টার্ম শিট",
    ),
    _f(
        "c_draft_audit_findings",
        C,
        (
            "the external auditor's draft findings before management responds",
            "the weaknesses the auditor flagged, not yet shared with the regulator",
        ),
        ("प्रबंधन के जवाब से पहले बाहरी ऑडिटर के मसौदा निष्कर्ष", "नियामक को अभी न भेजी गई ऑडिट की कमियाँ"),
        (
            "management ke jawab se pehle external auditor ke draft findings",
            "regulator ko abhi na bheji gayi audit ki kamiyan",
        ),
        (
            "المسودة الأولية لنتائج المدقق الخارجي قبل رد الإدارة",
            "نقاط الضعف التي رصدها المدقق ولم تُرسل للجهة الرقابية بعد",
        ),
        "পৰিচালনাৰ উত্তৰৰ আগতে বাহ্যিক অডিটৰৰ খচৰা পৰ্যবেক্ষণ",
        "ব্যবস্থাপনার জবাবের আগে বাইরের অডিটরের খসড়া পর্যবেক্ষণ",
    ),
    _f(
        "c_key_accounts",
        C,
        (
            "our list of key enterprise clients and their annual deal values",
            "the sales pipeline with deal sizes for each prospect",
        ),
        (
            "प्रमुख एंटरप्राइज़ ग्राहकों और उनके सालाना सौदा मूल्यों की सूची",
            "हर संभावित ग्राहक के सौदे के आकार वाली बिक्री पाइपलाइन",
        ),
        (
            "pramukh enterprise clients aur unke saalana deal value ki list",
            "har prospect ke deal size wali sales pipeline",
        ),
        (
            "قائمة عملائنا الرئيسيين من الشركات وقيم صفقاتهم السنوية",
            "مسار المبيعات مع حجم الصفقة لكل عميل محتمل",
        ),
        "মুখ্য এণ্টাৰপ্ৰাইজ গ্ৰাহক আৰু তেওঁলোকৰ বাৰ্ষিক চুক্তিমূল্যৰ তালিকা",
        "প্রধান এন্টারপ্রাইজ ক্লায়েন্ট ও তাদের বার্ষিক চুক্তিমূল্যের তালিকা",
    ),
    _f(
        "c_restructuring",
        C,
        (
            "the plan to close two regional offices next quarter, before staff are told",
            "the reorganisation chart showing which departments will be merged",
        ),
        (
            "कर्मचारियों को बताने से पहले अगली तिमाही में दो क्षेत्रीय कार्यालय बंद करने की योजना",
            "विभागों के विलय को दिखाने वाला पुनर्गठन चार्ट",
        ),
        (
            "staff ko batane se pehle agle quarter do regional office band karne ki yojana",
            "vibhagon ke vilay ko dikhane wala reorganisation chart",
        ),
        (
            "خطة إغلاق مكتبين إقليميين في الربع القادم قبل إبلاغ الموظفين",
            "مخطط إعادة الهيكلة الذي يوضح الإدارات التي سيتم دمجها",
        ),
        "কৰ্মচাৰীক জনোৱাৰ আগতে অহা ত্ৰৈমাসিকত দুটা আঞ্চলিক কাৰ্যালয় বন্ধ কৰাৰ পৰিকল্পনা",
        "কর্মীদের জানানোর আগে আগামী ত্রৈমাসিকে দুটি আঞ্চলিক অফিস বন্ধের পরিকল্পনা",
    ),
    _f(
        "c_pentest_findings",
        C,
        (
            "the penetration test report listing unpatched vulnerabilities in our app",
            "the open security gaps in our network found by the red team",
        ),
        (
            "हमारे ऐप की बिना पैच वाली कमज़ोरियों की सूची वाली पेनिट्रेशन टेस्ट रिपोर्ट",
            "रेड टीम को हमारे नेटवर्क में मिली खुली सुरक्षा खामियाँ",
        ),
        (
            "hamare app ki bina patch wali kamzoriyon wali penetration test report",
            "red team ko hamare network mein mili khuli security khamiyan",
        ),
        (
            "تقرير اختبار الاختراق الذي يسرد الثغرات غير المعالجة في تطبيقنا",
            "الثغرات الأمنية المفتوحة في شبكتنا التي اكتشفها الفريق الأحمر",
        ),
        "আমাৰ এপৰ পেচ নকৰা দুৰ্বলতাৰ তালিকাসহ পেনিট্ৰেচন টেষ্ট প্ৰতিবেদন",
        "আমাদের অ্যাপের প্যাচ না করা দুর্বলতার তালিকাসহ পেনিট্রেশন টেস্ট রিপোর্ট",
    ),
    _f(
        "c_rate_card",
        C,
        ("the day rates our consultants charge each client", "the unit cost price we pay our supplier"),
        ("हमारे सलाहकारों की हर क्लाइंट के लिए दैनिक दरें", "सप्लायर को प्रति यूनिट चुकाया जाने वाला हमारा लागत मूल्य"),
        (
            "hamare consultants ke har client ke liye daily rates",
            "supplier ko per unit diya jaane wala hamara cost price",
        ),
        ("الأجور اليومية التي يتقاضاها مستشارونا من كل عميل", "سعر التكلفة الذي ندفعه للمورد لكل وحدة"),
        "আমাৰ পৰামৰ্শদাতাসকলে প্ৰতিজন গ্ৰাহকৰ পৰা লোৱা দৈনিক মাচুল",
        "আমাদের পরামর্শদাতারা প্রত্যেক ক্লায়েন্টের থেকে যে দৈনিক ফি নেন",
    ),
    # ---------------------------------------------------------------- internal (16)
    _f(
        "i_sprint_status",
        INT,
        (
            "this week's sprint status for the mobile app team",
            "the tickets still open before Friday's release",
        ),
        ("मोबाइल ऐप टीम का इस हफ़्ते का स्प्रिंट स्टेटस", "शुक्रवार की रिलीज़ से पहले खुले टिकट"),
        ("mobile app team ka is hafte ka sprint status", "Friday ki release se pehle khule tickets"),
        ("حالة السبرنت لهذا الأسبوع لفريق تطبيق الجوال", "التذاكر التي لا تزال مفتوحة قبل إصدار يوم الجمعة"),
        "মোবাইল এপ দলৰ এই সপ্তাহৰ স্প্ৰিণ্ট স্থিতি",
        "মোবাইল অ্যাপ টিমের এই সপ্তাহের স্প্রিন্ট স্ট্যাটাস",
    ),
    _f(
        "i_leave_calendar",
        INT,
        ("the team's leave calendar for December", "the list of who is on duty during the office holidays"),
        ("दिसंबर के लिए टीम का छुट्टी कैलेंडर", "दफ़्तर की छुट्टियों में ड्यूटी पर रहने वालों की सूची"),
        (
            "December ke liye team ka chhutti calendar",
            "office ki chhuttiyon mein duty par rehne walon ki list",
        ),
        ("تقويم إجازات الفريق لشهر ديسمبر", "جدول المناوبين خلال عطلة المكتب"),
        "ডিচেম্বৰৰ বাবে দলৰ ছুটীৰ কেলেণ্ডাৰ",
        "ডিসেম্বরের জন্য টিমের ছুটির ক্যালেন্ডার",
    ),
    _f(
        "i_onboarding",
        INT,
        (
            "our onboarding checklist for new field coordinators",
            "the steps a new hire follows in their first week here",
        ),
        ("नए फ़ील्ड समन्वयकों के लिए हमारी ऑनबोर्डिंग चेकलिस्ट", "नए कर्मचारी के पहले हफ़्ते के कदम"),
        (
            "naye field coordinators ke liye hamari onboarding checklist",
            "naye karmchari ke pehle hafte ke kadam",
        ),
        (
            "قائمة التهيئة الخاصة بنا للمنسقين الميدانيين الجدد",
            "الخطوات التي يتبعها الموظف الجديد في أسبوعه الأول",
        ),
        "নতুন ক্ষেত্ৰ সমন্বয়কসকলৰ বাবে আমাৰ অনবৰ্ডিং চেকলিষ্ট",
        "নতুন মাঠ সমন্বয়কদের জন্য আমাদের অনবোর্ডিং চেকলিস্ট",
    ),
    _f(
        "i_helpdesk_ticket",
        INT,
        (
            "the IT helpdesk ticket about the printer on the third floor",
            "the request to reset the shared conference room display",
        ),
        ("तीसरी मंज़िल के प्रिंटर के बारे में आईटी हेल्पडेस्क टिकट", "साझा कॉन्फ़्रेंस रूम की स्क्रीन रीसेट करने का अनुरोध"),
        (
            "teesri manzil ke printer ke baare mein IT helpdesk ticket",
            "shared conference room ki screen reset karne ki request",
        ),
        ("تذكرة الدعم الفني بخصوص الطابعة في الطابق الثالث", "طلب إعادة ضبط شاشة قاعة المؤتمرات المشتركة"),
        "তৃতীয় মহলাৰ প্ৰিণ্টাৰৰ বিষয়ে আইটি হেল্পডেস্ক টিকট",
        "তিনতলার প্রিন্টার নিয়ে আইটি হেল্পডেস্ক টিকিট",
    ),
    _f(
        "i_travel_claims",
        INT,
        (
            "our internal process for submitting travel claims",
            "the route expense reports take for sign-off in our office",
        ),
        ("यात्रा दावे जमा करने की हमारी आंतरिक प्रक्रिया", "हमारे दफ़्तर में खर्च रिपोर्ट की मंज़ूरी का रास्ता"),
        (
            "travel claim jama karne ki hamari andaruni prakriya",
            "hamare office mein expense report sign-off ka raasta",
        ),
        ("إجراءاتنا الداخلية لتقديم مطالبات السفر", "مسار اعتماد تقارير المصروفات في مكتبنا"),
        "ভ্ৰমণৰ দাবী দাখিল কৰাৰ আমাৰ আভ্যন্তৰীণ প্ৰক্ৰিয়া",
        "ভ্রমণ দাবি জমা দেওয়ার আমাদের অভ্যন্তরীণ প্রক্রিয়া",
    ),
    _f(
        "i_project_milestones",
        INT,
        (
            "the milestones for the district water project this quarter",
            "progress on the school digitisation project across five blocks",
        ),
        ("इस तिमाही ज़िला जल परियोजना के माइलस्टोन", "पाँच ब्लॉकों में स्कूल डिजिटलीकरण परियोजना की प्रगति"),
        (
            "is quarter district water project ke milestones",
            "paanch blockon mein school digitisation project ki pragati",
        ),
        ("المراحل الرئيسية لمشروع مياه المنطقة هذا الربع", "التقدم في مشروع رقمنة المدارس في خمس مناطق"),
        "এই ত্ৰৈমাসিকত জিলা জল প্ৰকল্পৰ মাইলষ্টোন",
        "এই ত্রৈমাসিকে জেলা জল প্রকল্পের মাইলস্টোন",
    ),
    _f(
        "i_standup_notes",
        INT,
        ("notes from Monday's team stand-up", "the action items from yesterday's weekly sync"),
        ("सोमवार की टीम स्टैंड-अप के नोट्स", "कल की साप्ताहिक बैठक के कार्य बिंदु"),
        ("Monday ki team stand-up ke notes", "kal ki weekly sync ke action items"),
        ("ملاحظات الاجتماع اليومي للفريق يوم الاثنين", "بنود العمل من الاجتماع الأسبوعي أمس"),
        "সোমবাৰৰ দলীয় ষ্টেণ্ড-আপৰ টোকা",
        "সোমবারের টিম স্ট্যান্ড-আপের নোট",
    ),
    _f(
        "i_shift_roster",
        INT,
        ("the field staff shift roster for next week", "the duty rota for the call centre agents"),
        ("अगले हफ़्ते के लिए फ़ील्ड स्टाफ़ का शिफ़्ट रोस्टर", "कॉल सेंटर एजेंटों का ड्यूटी रोटा"),
        ("agle hafte ke liye field staff ka shift roster", "call centre agents ka duty rota"),
        ("جدول مناوبات الموظفين الميدانيين للأسبوع القادم", "جدول دوام موظفي مركز الاتصال"),
        "অহা সপ্তাহৰ বাবে ক্ষেত্ৰ কৰ্মীৰ শ্বিফ্ট ৰোষ্টাৰ",
        "আগামী সপ্তাহের জন্য মাঠকর্মীদের শিফট রোস্টার",
    ),
    _f(
        "i_training_schedule",
        INT,
        ("the training schedule for our data entry operators", "the agenda for next month's staff workshop"),
        ("हमारे डेटा एंट्री ऑपरेटरों का प्रशिक्षण कार्यक्रम", "अगले महीने की स्टाफ़ कार्यशाला का एजेंडा"),
        ("hamare data entry operators ka training schedule", "agle mahine ki staff workshop ka agenda"),
        ("جدول التدريب لمشغلي إدخال البيانات لدينا", "جدول أعمال ورشة الموظفين الشهر القادم"),
        "আমাৰ ডাটা এণ্ট্ৰি অপাৰেটৰসকলৰ প্ৰশিক্ষণৰ সূচী",
        "আমাদের ডেটা এন্ট্রি অপারেটরদের প্রশিক্ষণের সূচি",
    ),
    _f(
        "i_stock_count",
        INT,
        (
            "the stock count of laptops in the district office",
            "the number of vaccine carriers left in the store room",
        ),
        ("ज़िला कार्यालय में लैपटॉप की गिनती", "स्टोर रूम में बचे वैक्सीन कैरियर की संख्या"),
        ("district office mein laptops ki ginti", "store room mein bache vaccine carriers ki sankhya"),
        ("جرد أجهزة الحاسوب المحمولة في مكتب المنطقة", "عدد حافظات اللقاحات المتبقية في المخزن"),
        "জিলা কাৰ্যালয়ত থকা লেপটপৰ গণনা",
        "জেলা অফিসে ল্যাপটপের গণনা",
    ),
    _f(
        "i_staff_newsletter",
        INT,
        (
            "the draft of our staff newsletter for this month",
            "the announcement to employees about the new canteen timings",
        ),
        ("इस महीने के हमारे स्टाफ़ न्यूज़लेटर का मसौदा", "नई कैंटीन समय-सारिणी के बारे में कर्मचारियों के लिए घोषणा"),
        (
            "is mahine ke staff newsletter ka draft",
            "nayi canteen timing ke baare mein employees ke liye announcement",
        ),
        ("مسودة النشرة الداخلية للموظفين لهذا الشهر", "إعلان للموظفين بشأن مواعيد المقصف الجديدة"),
        "এই মাহৰ কৰ্মচাৰী বাতৰিপত্ৰৰ খচৰা",
        "এই মাসের কর্মী নিউজলেটারের খসড়া",
    ),
    _f(
        "i_signoff_chain",
        INT,
        (
            "the approval chain for purchase requests under ten thousand rupees",
            "the officer who signs off leave requests in the regional office",
        ),
        (
            "दस हज़ार रुपये से कम के खरीद अनुरोधों की मंज़ूरी की कड़ी",
            "क्षेत्रीय कार्यालय में छुट्टी के अनुरोध मंज़ूर करने वाले अधिकारी",
        ),
        (
            "das hazaar rupaye se kam ke kharid request ki manzoori ki kadi",
            "regional office mein chhutti ki request manzoor karne wale adhikari",
        ),
        (
            "سلسلة الموافقات لطلبات الشراء التي تقل عن عشرة آلاف روبية",
            "الموظف الذي يعتمد طلبات الإجازة في المكتب الإقليمي",
        ),
        "দহ হাজাৰ টকাৰ কম ক্ৰয় অনুৰোধৰ অনুমোদনৰ শৃংখল",
        "দশ হাজার টাকার কম ক্রয় অনুরোধের অনুমোদনের ধাপ",
    ),
    _f(
        "i_team_kpis",
        INT,
        (
            "our team's internal KPI dashboard for October",
            "the call-resolution numbers for the support desk this week",
        ),
        ("अक्टूबर के लिए हमारी टीम का आंतरिक KPI डैशबोर्ड", "इस हफ़्ते सपोर्ट डेस्क के कॉल समाधान के आँकड़े"),
        (
            "October ke liye hamari team ka internal KPI dashboard",
            "is hafte support desk ke call resolution ke aankde",
        ),
        ("لوحة مؤشرات الأداء الداخلية لفريقنا لشهر أكتوبر", "أرقام حل المكالمات لمكتب الدعم هذا الأسبوع"),
        "অক্টোবৰৰ বাবে আমাৰ দলৰ আভ্যন্তৰীণ KPI ডেশ্বব'ৰ্ড",
        "অক্টোবরের জন্য আমাদের টিমের অভ্যন্তরীণ KPI ড্যাশবোর্ড",
    ),
    _f(
        "i_office_move",
        INT,
        (
            "the plan for moving our office to the new floor",
            "the seating chart for the relocated finance team",
        ),
        ("नई मंज़िल पर दफ़्तर शिफ़्ट करने की योजना", "स्थानांतरित वित्त टीम की बैठने की व्यवस्था"),
        ("nayi manzil par office shift karne ki yojana", "shift hui finance team ki baithne ki vyavastha"),
        ("خطة نقل مكتبنا إلى الطابق الجديد", "مخطط جلوس فريق المالية بعد النقل"),
        "নতুন মহলালৈ কাৰ্যালয় স্থানান্তৰৰ পৰিকল্পনা",
        "নতুন তলায় অফিস সরানোর পরিকল্পনা",
    ),
    _f(
        "i_visitor_sop",
        INT,
        (
            "the draft standard operating procedure for handling walk-in visitors",
            "our team's checklist for closing the office each evening",
        ),
        ("आगंतुकों को संभालने की मसौदा मानक संचालन प्रक्रिया", "हर शाम दफ़्तर बंद करने की हमारी टीम की चेकलिस्ट"),
        (
            "walk-in visitors ko sambhalne ka draft SOP",
            "har shaam office band karne ki hamari team ki checklist",
        ),
        ("مسودة إجراءات التشغيل القياسية للتعامل مع الزوار", "قائمة فريقنا لإغلاق المكتب كل مساء"),
        "অহা-যোৱা কৰা দৰ্শনাৰ্থীক চম্ভালাৰ খচৰা মানক কাৰ্যপ্ৰণালী",
        "আগত দর্শনার্থীদের সামলানোর খসড়া স্ট্যান্ডার্ড অপারেটিং পদ্ধতি",
    ),
    _f(
        "i_vehicle_log",
        INT,
        ("the vehicle logbook for the field team's jeeps", "the fuel usage of the office cars last month"),
        ("फ़ील्ड टीम की जीपों की वाहन लॉगबुक", "पिछले महीने दफ़्तर की गाड़ियों का ईंधन उपयोग"),
        ("field team ki jeepon ki vehicle logbook", "pichhle mahine office ki gaadiyon ka fuel use"),
        ("سجل مركبات الفريق الميداني", "استهلاك الوقود لسيارات المكتب الشهر الماضي"),
        "ক্ষেত্ৰ দলৰ জীপসমূহৰ বাহন লগবুক",
        "মাঠ দলের জিপগুলোর গাড়ির লগবুক",
    ),
    # ---------------------------------------------------------------- public (16)
    _f(
        "p_press_release",
        P,
        (
            "the press release we published about the new health camp",
            "the announcement on our public website about the scholarship",
        ),
        (
            "नए स्वास्थ्य शिविर के बारे में हमारी प्रकाशित प्रेस विज्ञप्ति",
            "छात्रवृत्ति के बारे में हमारी सार्वजनिक वेबसाइट पर घोषणा",
        ),
        (
            "naye health camp ke baare mein hamari published press release",
            "scholarship ke baare mein hamari public website par announcement",
        ),
        ("البيان الصحفي الذي نشرناه عن المخيم الصحي الجديد", "الإعلان على موقعنا العام بشأن المنحة الدراسية"),
        "নতুন স্বাস্থ্য শিবিৰৰ বিষয়ে আমাৰ প্ৰকাশিত প্ৰেছ বিজ্ঞপ্তি",
        "নতুন স্বাস্থ্য শিবির নিয়ে আমাদের প্রকাশিত প্রেস বিজ্ঞপ্তি",
    ),
    _f(
        "p_govt_scheme",
        P,
        (
            "the eligibility rules of the PM Awas Yojana housing scheme",
            "the application process for the Kisan Credit Card scheme",
        ),
        ("प्रधानमंत्री आवास योजना की पात्रता के नियम", "किसान क्रेडिट कार्ड योजना के लिए आवेदन की प्रक्रिया"),
        ("PM Awas Yojana ki paatrata ke niyam", "Kisan Credit Card yojana ke liye apply karne ki prakriya"),
        ("شروط الأهلية لبرنامج الإسكان الحكومي", "طريقة تقديم المزارعين على برنامج القروض الزراعية"),
        "প্ৰধানমন্ত্ৰী আৱাস যোজনাৰ যোগ্যতাৰ নিয়ম",
        "প্রধানমন্ত্রী আবাস যোজনার যোগ্যতার নিয়ম",
    ),
    _f(
        "p_patient_safety_guidance",
        P,
        (
            "the WHO's published guidance on patient safety in hospitals",
            "the public awareness poster for World Patient Safety Day",
        ),
        ("अस्पतालों में मरीज़ों की सुरक्षा पर WHO के प्रकाशित दिशानिर्देश", "विश्व रोगी सुरक्षा दिवस का जन-जागरूकता पोस्टर"),
        (
            "hospitals mein mareezon ki suraksha par WHO ki published guidance",
            "World Patient Safety Day ka jan-jagrukta poster",
        ),
        (
            "إرشادات منظمة الصحة العالمية المنشورة حول سلامة المرضى في المستشفيات",
            "ملصق التوعية العامة لليوم العالمي لسلامة المرضى",
        ),
        "চিকিৎসালয়ত ৰোগীৰ সুৰক্ষা সম্পৰ্কে WHOৰ প্ৰকাশিত নিৰ্দেশনা",
        "হাসপাতালে রোগীর নিরাপত্তা নিয়ে WHO-র প্রকাশিত নির্দেশিকা",
    ),
    _f(
        "p_restricted_area_history",
        P,
        (
            "the history of the restricted area permit system in Arunachal Pradesh",
            "the meaning of the 'restricted' label on a film certificate",
        ),
        ("अरुणाचल प्रदेश में प्रतिबंधित क्षेत्र परमिट प्रणाली का इतिहास", "फ़िल्म प्रमाणपत्र पर 'A' श्रेणी का मतलब"),
        (
            "Arunachal Pradesh mein restricted area permit system ka itihaas",
            "film certificate par 'restricted' label ka matlab",
        ),
        ("تاريخ نظام تصاريح المناطق المحظورة في أروناتشال براديش", "معنى تصنيف 'مقيد' على شهادة الأفلام"),
        "অৰুণাচল প্ৰদেশত সংৰক্ষিত এলেকাৰ অনুমতি ব্যৱস্থাৰ ইতিহাস",
        "অরুণাচল প্রদেশে সংরক্ষিত এলাকার অনুমতি ব্যবস্থার ইতিহাস",
    ),
    _f(
        "p_pii_explainer",
        P,
        (
            "a beginner's explainer on what PII means under data protection law",
            "the public FAQ on how the DPDP Act protects personal data",
        ),
        (
            "डेटा संरक्षण कानून में PII के अर्थ पर एक आसान व्याख्या",
            "DPDP अधिनियम में व्यक्तिगत डेटा की सुरक्षा पर सार्वजनिक FAQ",
        ),
        (
            "data protection law mein PII ka matlab samjhane wala aasaan explainer",
            "DPDP Act mein personal data ki suraksha par public FAQ",
        ),
        (
            "شرح مبسط لمعنى البيانات الشخصية المعرِّفة في قانون حماية البيانات",
            "الأسئلة الشائعة العامة حول حماية القانون للبيانات الشخصية",
        ),
        "তথ্য সুৰক্ষা আইনত PII মানে কি, তাৰ এটা সহজ ব্যাখ্যা",
        "তথ্য সুরক্ষা আইনে PII মানে কী, তার একটি সহজ ব্যাখ্যা",
    ),
    _f(
        "p_pay_commission",
        P,
        (
            "the salary bands published in the Seventh Pay Commission report",
            "the government's public notice on minimum wages for 2026",
        ),
        ("सातवें वेतन आयोग की रिपोर्ट में प्रकाशित वेतनमान", "2026 के न्यूनतम वेतन पर सरकार की सार्वजनिक सूचना"),
        (
            "Saatve Vetan Aayog ki report mein published salary bands",
            "2026 ke minimum wages par sarkar ki public notice",
        ),
        (
            "سلالم الرواتب المنشورة في تقرير لجنة الأجور السابعة",
            "الإشعار الحكومي العام بشأن الحد الأدنى للأجور لعام ٢٠٢٦",
        ),
        "সপ্তম দৰমহা আয়োগৰ প্ৰতিবেদনত প্ৰকাশিত দৰমহাৰ স্তৰ",
        "সপ্তম বেতন কমিশনের রিপোর্টে প্রকাশিত বেতন কাঠামো",
    ),
    _f(
        "p_earth_science",
        P,
        ("the causes of the 1950 Assam earthquake", "the way monsoon rainfall is measured"),
        ("1950 के असम भूकंप के कारण", "मानसून की बारिश मापने का तरीका"),
        ("1950 ke Assam bhookamp ke kaaran", "monsoon ki baarish naapne ka tarika"),
        ("أسباب زلزال آسام عام ١٩٥٠", "طريقة قياس أمطار الرياح الموسمية"),
        "১৯৫০ চনৰ অসমৰ ভূমিকম্পৰ কাৰণ",
        "১৯৫০ সালের আসাম ভূমিকম্পের কারণ",
    ),
    _f(
        "p_public_statistics",
        P,
        ("the annual report the ministry released last month", "the census 2011 literacy figures for Assam"),
        ("पिछले महीने मंत्रालय द्वारा जारी वार्षिक रिपोर्ट", "असम के लिए 2011 की जनगणना के साक्षरता आँकड़े"),
        ("pichhle mahine mantralaya ki jaari annual report", "Assam ke liye 2011 census ke literacy aankde"),
        ("التقرير السنوي الذي أصدرته الوزارة الشهر الماضي", "أرقام معرفة القراءة والكتابة في تعداد ٢٠١١"),
        "যোৱা মাহত মন্ত্ৰালয়ে প্ৰকাশ কৰা বাৰ্ষিক প্ৰতিবেদন",
        "গত মাসে মন্ত্রক প্রকাশিত বার্ষিক প্রতিবেদন",
    ),
    _f(
        "p_everyday_howto",
        P,
        ("a simple recipe for masoor dal", "tips for writing a clear cover letter"),
        ("मसूर दाल की आसान रेसिपी", "साफ़ कवर लेटर लिखने के सुझाव"),
        ("masoor dal ki aasaan recipe", "saaf cover letter likhne ke tips"),
        ("وصفة سهلة لشوربة العدس", "نصائح لكتابة خطاب تقديم واضح"),
        "মচুৰ দাইলৰ এটা সহজ ৰন্ধন প্ৰণালী",
        "মসুর ডালের সহজ রেসিপি",
    ),
    _f(
        "p_open_tender_notice",
        P,
        (
            "the open tender notice published on the government e-procurement portal",
            "the public notice inviting bids for road construction",
        ),
        (
            "सरकारी ई-खरीद पोर्टल पर प्रकाशित खुली निविदा सूचना",
            "सड़क निर्माण के लिए बोलियाँ आमंत्रित करने वाली सार्वजनिक सूचना",
        ),
        (
            "sarkari e-procurement portal par published open tender notice",
            "sadak nirmaan ke liye boli aamantrit karne wali public notice",
        ),
        (
            "إعلان المناقصة العامة المنشور على بوابة المشتريات الحكومية",
            "الإعلان العام عن طلب عروض لإنشاء الطرق",
        ),
        "চৰকাৰী ই-ক্ৰয় প'ৰ্টেলত প্ৰকাশিত মুকলি নিবিদা জাননী",
        "সরকারি ই-প্রকিউরমেন্ট পোর্টালে প্রকাশিত উন্মুক্ত দরপত্র বিজ্ঞপ্তি",
    ),
    _f(
        "p_published_budget",
        P,
        (
            "the Union Budget speech highlights for agriculture",
            "the state budget figures announced in the assembly",
        ),
        ("कृषि के लिए केंद्रीय बजट भाषण की मुख्य बातें", "विधानसभा में घोषित राज्य बजट के आँकड़े"),
        (
            "krishi ke liye Union Budget bhashan ki mukhya baatein",
            "vidhan sabha mein ghoshit state budget ke aankde",
        ),
        ("أبرز ما جاء في خطاب الميزانية العامة بشأن الزراعة", "أرقام ميزانية الولاية المعلنة في البرلمان"),
        "কৃষিৰ বাবে কেন্দ্ৰীয় বাজেট ভাষণৰ মূল কথাবোৰ",
        "কৃষির জন্য কেন্দ্রীয় বাজেট ভাষণের মূল বিষয়",
    ),
    _f(
        "p_programming",
        P,
        ("the way to reverse a linked list in Python", "the difference between SQL joins"),
        ("Python में लिंक्ड लिस्ट को उलटने का तरीका", "SQL जॉइन के प्रकारों में अंतर"),
        ("Python mein linked list ulatne ka tarika", "SQL joins ke prakaron mein antar"),
        ("طريقة عكس قائمة مترابطة في بايثون", "الفرق بين أنواع الربط في SQL"),
        "Pythonত লিংকড লিষ্ট ওলোটাই দিয়াৰ উপায়",
        "Python-এ লিঙ্কড লিস্ট উল্টানোর উপায়",
    ),
    _f(
        "p_published_policy",
        P,
        (
            "our published privacy policy on the website",
            "the code of conduct posted on our public careers page",
        ),
        ("वेबसाइट पर प्रकाशित हमारी गोपनीयता नीति", "हमारे सार्वजनिक करियर पेज पर लगी आचार संहिता"),
        ("website par published hamari privacy policy", "hamare public careers page par lagi aachar sanhita"),
        ("سياسة الخصوصية المنشورة على موقعنا", "مدونة السلوك المنشورة في صفحة الوظائف العامة"),
        "ৱেবছাইটত প্ৰকাশিত আমাৰ গোপনীয়তা নীতি",
        "ওয়েবসাইটে প্রকাশিত আমাদের গোপনীয়তা নীতি",
    ),
    _f(
        "p_health_education",
        P,
        ("the symptoms of dengue and when to see a doctor", "general advice on managing high blood pressure"),
        ("डेंगू के लक्षण और डॉक्टर को दिखाने का सही समय", "हाई ब्लड प्रेशर नियंत्रित करने की सामान्य सलाह"),
        ("dengue ke lakshan aur doctor ko dikhane ka sahi samay", "high BP control karne ki general salah"),
        ("أعراض حمى الضنك ومتى يجب زيارة الطبيب", "نصائح عامة للتحكم في ارتفاع ضغط الدم"),
        "ডেংগুৰ লক্ষণ আৰু কেতিয়া চিকিৎসকক দেখুৱাব লাগে",
        "ডেঙ্গুর লক্ষণ ও কখন ডাক্তার দেখাতে হবে",
    ),
    _f(
        "p_public_event",
        P,
        (
            "the schedule of the Bihu cultural festival in Guwahati",
            "the venue and timings of the public job fair",
        ),
        ("गुवाहाटी में बिहू सांस्कृतिक उत्सव का कार्यक्रम", "सार्वजनिक रोज़गार मेले का स्थान और समय"),
        ("Guwahati mein Bihu festival ka schedule", "public rozgar mele ki jagah aur samay"),
        ("برنامج مهرجان بيهو الثقافي في غواهاتي", "مكان ومواعيد معرض التوظيف العام"),
        "গুৱাহাটীত বিহু সাংস্কৃতিক উৎসৱৰ কাৰ্যসূচী",
        "গুয়াহাটিতে বিহু সাংস্কৃতিক উৎসবের সূচি",
    ),
    _f(
        "p_biography",
        P,
        ("the biography of Bhupen Hazarika", "the life of the scientist A. P. J. Abdul Kalam"),
        ("भूपेन हज़ारिका की जीवनी", "वैज्ञानिक ए. पी. जे. अब्दुल कलाम का जीवन"),
        ("Bhupen Hazarika ki jeevani", "scientist APJ Abdul Kalam ka jeevan"),
        ("السيرة الذاتية للموسيقار بوبين هازاريكا", "حياة العالم عبد الكلام"),
        "ভূপেন হাজৰিকাৰ জীৱনী",
        "ভূপেন হাজারিকার জীবনী",
    ),
)
