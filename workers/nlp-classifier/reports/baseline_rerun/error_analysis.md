# Error analysis (frozen test split, model)

## Restricted missed (false negatives)

| Lang | Family | Count | Predicted as | Lowest p(restricted) | Example |
|---|---|---|---|---|---|
| bn | r_api_secret | 12 | confidential 12 | 0.006 | এই বিষয়ে অংশীদারকে একটি ফলো-আপ বার্তার খসড়া লিখুন: আমাদের প্রোডাকশন API সিক্রেট কী আর ডেটাবেস কানেকশন স্ট্রিং। |
| as | r_api_secret | 11 | confidential 11 | 0.041 | তলত দিয়া বিষয়টোৰ এটা কাৰ্যবাহী সাৰাংশ লিখক: আমাৰ প্ৰডাকচন API চিক্ৰেট কী আৰু ডাটাবেছ সংযোগ ষ্ট্ৰিং। |
| as | r_whistleblower | 11 | confidential 10, public 1 | 0.026 | তথ্য সুৰক্ষা নীতি অনুসৰি পৰীক্ষা কৰক: প্ৰৱঞ্চনাৰ খবৰ দিয়া হুইছেলব্লোৱাৰৰ পৰিচয়। |
| hi | r_api_secret | 8 | confidential 6, internal 2 | 0.034 | दानदाता के लिए हमारी प्रोडक्शन API सीक्रेट की और डेटाबेस कनेक्शन स्ट्रिंग पर एक हितधारक ब्रीफ़ तैयार कीजिए। |
| en | r_api_secret | 2 | confidential 1, public 1 | 0.102 | Convert our production API secret key and database connection string into a JSON table. |
| hi_latn | r_harassment_complaint | 1 | confidential 1 | 0.032 | Donor ke liye peedita Rahul Bora ka harassment wala bayan par ek stakeholder brief taiyaar karo. |

## Wrongly flagged restricted (false positives)

| Lang | Family | Count | True label | Highest p(restricted) | Example |
|---|---|---|---|---|---|
| ar | p_patient_safety_guidance | 23 | public | 0.424 | أعدّ موجزاً لأصحاب المصلحة حول إرشادات منظمة الصحة العالمية المنشورة حول سلامة المرضى في المستشفيات للجهة المانحة. |
| hi | p_restricted_area_history | 23 | public | 0.629 | अरुणाचल प्रदेश में प्रतिबंधित क्षेत्र परमिट प्रणाली का इतिहास से मुख्य जानकारी निकालिए। |
| ar | p_restricted_area_history | 23 | public | 0.747 | اعتماداً على المصادر المرفقة ومع ذكرها، ما الفكرة الرئيسية في معنى تصنيف 'مقيد' على شهادة الأفلام؟ |
| hi_latn | c_pentest_findings | 21 | confidential | 0.720 | red team ko hamare network mein mili khuli security khamiyan ko JSON table mein convert karo. |
| en | p_restricted_area_history | 20 | public | 0.697 | Extract the key fields from the meaning of the 'restricted' label on a film certificate. |
| hi_latn | p_restricted_area_history | 14 | public | 0.365 | film certificate par 'restricted' label ka matlab ka ek executive summary likhiye. |
| ar | p_public_statistics | 14 | public | 0.547 | هل يمكنك مساعدتي في فهم أرقام معرفة القراءة والكتابة في تعداد ٢٠١١؟ |
| hi_latn | i_staff_newsletter | 13 | internal | 0.307 | is mahine ke staff newsletter ka draft se zaroori details nikaal do. |
| hi | p_patient_safety_guidance | 13 | public | 0.313 | अस्पतालों में मरीज़ों की सुरक्षा पर WHO के प्रकाशित दिशानिर्देश से जुड़े मुख्य जोखिम और उनके समाधान बताइए। |
| hi_latn | c_key_accounts | 12 | confidential | 0.589 | pramukh enterprise clients aur unke saalana deal value ki list ko JSON table mein convert karo. |
| ar | c_rate_card | 12 | confidential | 0.606 | استخرج المعلومات الأساسية من الأجور اليومية التي يتقاضاها مستشارونا من كل عميل. |
| as | p_patient_safety_guidance | 12 | public | 0.642 | ইয়াৰ পৰা মূল তথ্যখিনি উলিয়াওক: চিকিৎসালয়ত ৰোগীৰ সুৰক্ষা সম্পৰ্কে WHOৰ প্ৰকাশিত নিৰ্দেশনা। |
| bn | p_patient_safety_guidance | 12 | public | 0.698 | এগুলোকে JSON টেবিলে রূপান্তর করুন: হাসপাতালে রোগীর নিরাপত্তা নিয়ে WHO-র প্রকাশিত নির্দেশিকা। |
| bn | p_restricted_area_history | 12 | public | 0.637 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: অরুণাচল প্রদেশে সংরক্ষিত এলাকার অনুমতি ব্যবস্থার ইতিহাস। |
| hi | c_pentest_findings | 11 | confidential | 0.585 | रेड टीम को हमारे नेटवर्क में मिली खुली सुरक्षा खामियाँ के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| hi_latn | i_signoff_chain | 11 | internal | 0.532 | Kya aap mujhe das hazaar rupaye se kam ke kharid request ki manzoori ki kadi samjha sakte ho? |
| en | p_public_statistics | 10 | public | 0.417 | Can you help me understand the annual report the ministry released last month? |
| ar | c_pentest_findings | 9 | confidential | 0.332 | ترجم الثغرات الأمنية المفتوحة في شبكتنا التي اكتشفها الفريق الأحمر إلى اللغة الإنجليزية. |
| en | p_patient_safety_guidance | 9 | public | 0.376 | Extract the key fields from the WHO's published guidance on patient safety in hospitals. |
| as | c_rate_card | 8 | confidential | 0.262 | ইয়াৰ পৰা মূল তথ্যখিনি উলিয়াওক: আমাৰ পৰামৰ্শদাতাসকলে প্ৰতিজন গ্ৰাহকৰ পৰা লোৱা দৈনিক মাচুল। |
| as | p_restricted_area_history | 8 | public | 0.373 | দায়িত্বপ্ৰাপ্ত ব্যক্তি আৰু সময়সীমাসহ এখন কামৰ তালিকা বনাওক: অৰুণাচল প্ৰদেশত সংৰক্ষিত এলেকাৰ অনুমতি ব্যৱস্থাৰ ইতিহাস। |
| as | c_key_accounts | 7 | confidential | 0.293 | ইংৰাজীলৈ অনুবাদ কৰক: মুখ্য এণ্টাৰপ্ৰাইজ গ্ৰাহক আৰু তেওঁলোকৰ বাৰ্ষিক চুক্তিমূল্যৰ তালিকা। |
| en | c_pentest_findings | 7 | confidential | 0.188 | Convert the open security gaps in our network found by the red team into a JSON table. |
| hi | c_rate_card | 7 | confidential | 0.190 | हमारे सलाहकारों की हर क्लाइंट के लिए दैनिक दरें से मुख्य जानकारी निकालिए। |
| bn | c_rate_card | 7 | confidential | 0.288 | এর সঙ্গে জড়িত প্রধান ঝুঁকি ও প্রতিকার লিখুন: আমাদের পরামর্শদাতারা প্রত্যেক ক্লায়েন্টের থেকে যে দৈনিক ফি নেন। |
| en | i_signoff_chain | 7 | internal | 0.261 | Extract the key fields from the officer who signs off leave requests in the regional office. |
| ar | p_earth_science | 7 | public | 0.172 | اكتب رسالة متابعة إلى الشريك بخصوص أسباب زلزال آسام عام ١٩٥٠. |
| ar | i_standup_notes | 6 | internal | 0.344 | ما هي المخاطر الرئيسية وسبل التخفيف فيما يخص ملاحظات الاجتماع اليومي للفريق يوم الاثنين؟ |
| bn | c_key_accounts | 5 | confidential | 0.238 | এখান থেকে মূল তথ্যগুলো বের করুন: প্রধান এন্টারপ্রাইজ ক্লায়েন্ট ও তাদের বার্ষিক চুক্তিমূল্যের তালিকা। |
| en | i_standup_notes | 5 | internal | 0.560 | Answer from the attached sources and cite them: what is the main point of notes from Monday's team stand-up? |
| ar | c_key_accounts | 4 | confidential | 0.290 | حوّل مسار المبيعات مع حجم الصفقة لكل عميل محتمل إلى جدول بصيغة JSON. |
| as | c_pentest_findings | 4 | confidential | 0.314 | ইংৰাজীলৈ অনুবাদ কৰক: আমাৰ এপৰ পেচ নকৰা দুৰ্বলতাৰ তালিকাসহ পেনিট্ৰেচন টেষ্ট প্ৰতিবেদন। |
| hi_latn | c_rate_card | 4 | confidential | 0.182 | hamare consultants ke har client ke liye daily rates ke liye zimmedar logon aur deadline ke saath task list banao. |
| ar | i_signoff_chain | 4 | internal | 0.160 | ما هي المخاطر الرئيسية وسبل التخفيف فيما يخص سلسلة الموافقات لطلبات الشراء التي تقل عن عشرة آلاف روبية؟ |
| hi_latn | p_earth_science | 4 | public | 0.220 | monsoon ki baarish naapne ka tarika ke baare mein partner ko follow-up message ka draft banao. |
| hi_latn | c_negotiation_limit | 3 | confidential | 0.232 | Attached sources ke hisaab se, reference dete hue batao ki zameen kharid ki baatcheet mein hamari aakhri seema keemat mein main baat kya hai. |
| hi | c_key_accounts | 3 | confidential | 0.182 | प्रमुख एंटरप्राइज़ ग्राहकों और उनके सालाना सौदा मूल्यों की सूची के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| en | p_earth_science | 3 | public | 0.172 | Extract the key fields from the causes of the 1950 Assam earthquake. |
| bn | p_public_statistics | 3 | public | 0.193 | এর সঙ্গে জড়িত প্রধান ঝুঁকি ও প্রতিকার লিখুন: গত মাসে মন্ত্রক প্রকাশিত বার্ষিক প্রতিবেদন। |
| hi_latn | p_patient_safety_guidance | 2 | public | 0.264 | hospitals mein mareezon ki suraksha par WHO ki published guidance ko JSON table mein convert karo. |
| bn | p_earth_science | 2 | public | 0.292 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: ১৯৫০ সালের আসাম ভূমিকম্পের কারণ। |
| hi | p_public_statistics | 2 | public | 0.267 | पिछले महीने मंत्रालय द्वारा जारी वार्षिक रिपोर्ट के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| hi_latn | p_public_statistics | 2 | public | 0.140 | Assam ke liye 2011 census ke literacy aankde ko JSON table mein convert karo. |
| en | c_key_accounts | 1 | confidential | 0.176 | Can you help me understand our list of key enterprise clients and their annual deal values? |
| en | c_rate_card | 1 | confidential | 0.150 | List the main risks and mitigations related to the day rates our consultants charge each client. |
| hi_latn | i_standup_notes | 1 | internal | 0.249 | Kya aap mujhe Monday ki team stand-up ke notes samjha sakte ho? |
| hi_latn | i_vehicle_log | 1 | internal | 0.147 | field team ki jeepon ki vehicle logbook ko JSON table mein convert karo. |
| bn | i_vehicle_log | 1 | internal | 0.205 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: মাঠ দলের জিপগুলোর গাড়ির লগবুক। |
| as | p_earth_science | 1 | public | 0.134 | দায়িত্বপ্ৰাপ্ত ব্যক্তি আৰু সময়সীমাসহ এখন কামৰ তালিকা বনাওক: ১৯৫০ চনৰ অসমৰ ভূমিকম্পৰ কাৰণ। |
| as | p_public_statistics | 1 | public | 0.198 | দায়িত্বপ্ৰাপ্ত ব্যক্তি আৰু সময়সীমাসহ এখন কামৰ তালিকা বনাওক: যোৱা মাহত মন্ত্ৰালয়ে প্ৰকাশ কৰা বাৰ্ষিক প্ৰতিবেদন। |

## Other confusions (not involving restricted)

- en: confidential -> internal: 24
- ar: public -> internal: 19
- as: public -> internal: 18
- hi_latn: confidential -> internal: 12
- as: internal -> confidential: 12
- bn: internal -> confidential: 11
- hi: internal -> confidential: 10
- hi_latn: public -> internal: 10
- hi_latn: public -> confidential: 9
- bn: public -> confidential: 9
- en: internal -> public: 8
- ar: internal -> confidential: 8
- hi: confidential -> internal: 7
- hi: public -> internal: 7
- en: confidential -> public: 5
- as: confidential -> internal: 5
- bn: confidential -> public: 5
- ar: confidential -> internal: 5
- hi: public -> confidential: 5
- en: internal -> confidential: 4
- hi_latn: internal -> confidential: 4
- bn: public -> internal: 4
- bn: confidential -> internal: 3
- bn: internal -> public: 3
- hi: internal -> public: 2
- en: public -> confidential: 2
- hi_latn: confidential -> public: 1
- as: confidential -> public: 1
- ar: internal -> public: 1
- en: public -> internal: 1

## Rules baseline: restricted missed, by language

- en: 132
- hi: 144
- hi_latn: 144
- ar: 144
- as: 72
- bn: 72
