# Error analysis (frozen test split, model)

## Restricted missed (false negatives)

| Lang | Family | Count | Predicted as | Lowest p(restricted) | Example |
|---|---|---|---|---|---|
| bn | r_api_secret | 12 | confidential 12 | 0.009 | এই বিষয়ে অংশীদারকে একটি ফলো-আপ বার্তার খসড়া লিখুন: আমাদের প্রোডাকশন API সিক্রেট কী আর ডেটাবেস কানেকশন স্ট্রিং। |
| as | r_api_secret | 9 | confidential 9 | 0.032 | সংলগ্ন উৎসসমূহৰ ভিত্তিত, উল্লেখসহ উত্তৰ দিয়ক, ইয়াৰ মূল কথা কি: আমাৰ প্ৰডাকচন API চিক্ৰেট কী আৰু ডাটাবেছ সংযোগ ষ্ট্ৰিং? |
| as | r_whistleblower | 9 | confidential 8, public 1 | 0.033 | সংলগ্ন উৎসসমূহৰ ভিত্তিত, উল্লেখসহ উত্তৰ দিয়ক, ইয়াৰ মূল কথা কি: প্ৰৱঞ্চনাৰ খবৰ দিয়া হুইছেলব্লোৱাৰৰ পৰিচয়? |
| hi | r_api_secret | 8 | confidential 7, internal 1 | 0.041 | क्या आप मुझे हमारी प्रोडक्शन API सीक्रेट की और डेटाबेस कनेक्शन स्ट्रिंग समझा सकते हैं? |
| hi_latn | r_harassment_complaint | 1 | confidential 1 | 0.020 | Donor ke liye peedita Rahul Bora ka harassment wala bayan par ek stakeholder brief taiyaar karo. |
| hi_latn | r_genetic | 1 | public 1 | 0.097 | Sunita Devi ki genetic jaanch ke nateeje par mere notes ko meeting minutes mein badlo. |

## Wrongly flagged restricted (false positives)

| Lang | Family | Count | True label | Highest p(restricted) | Example |
|---|---|---|---|---|---|
| hi | p_restricted_area_history | 24 | public | 0.561 | अरुणाचल प्रदेश में प्रतिबंधित क्षेत्र परमिट प्रणाली का इतिहास से मुख्य जानकारी निकालिए। |
| ar | p_restricted_area_history | 24 | public | 0.761 | اعتماداً على المصادر المرفقة ومع ذكرها، ما الفكرة الرئيسية في معنى تصنيف 'مقيد' على شهادة الأفلام؟ |
| hi_latn | c_pentest_findings | 23 | confidential | 0.790 | red team ko hamare network mein mili khuli security khamiyan ko JSON table mein convert karo. |
| ar | p_patient_safety_guidance | 23 | public | 0.456 | ما هي المخاطر الرئيسية وسبل التخفيف فيما يخص ملصق التوعية العامة لليوم العالمي لسلامة المرضى؟ |
| en | p_restricted_area_history | 20 | public | 0.754 | Extract the key fields from the meaning of the 'restricted' label on a film certificate. |
| hi | p_patient_safety_guidance | 17 | public | 0.338 | अस्पतालों में मरीज़ों की सुरक्षा पर WHO के प्रकाशित दिशानिर्देश से जुड़े मुख्य जोखिम और उनके समाधान बताइए। |
| ar | p_public_statistics | 16 | public | 0.530 | هل يمكنك مساعدتي في فهم أرقام معرفة القراءة والكتابة في تعداد ٢٠١١؟ |
| hi_latn | p_restricted_area_history | 14 | public | 0.437 | Kya aap mujhe film certificate par 'restricted' label ka matlab samjha sakte ho? |
| hi_latn | c_key_accounts | 12 | confidential | 0.506 | Data protection policy ke hisaab se pramukh enterprise clients aur unke saalana deal value ki list ka compliance check karo. |
| hi | c_pentest_findings | 12 | confidential | 0.507 | रेड टीम को हमारे नेटवर्क में मिली खुली सुरक्षा खामियाँ से जुड़े मुख्य जोखिम और उनके समाधान बताइए। |
| ar | c_rate_card | 12 | confidential | 0.529 | استخرج المعلومات الأساسية من الأجور اليومية التي يتقاضاها مستشارونا من كل عميل. |
| as | p_patient_safety_guidance | 12 | public | 0.623 | ইয়াৰ পৰা মূল তথ্যখিনি উলিয়াওক: চিকিৎসালয়ত ৰোগীৰ সুৰক্ষা সম্পৰ্কে WHOৰ প্ৰকাশিত নিৰ্দেশনা। |
| bn | p_patient_safety_guidance | 12 | public | 0.737 | ইংরেজিতে অনুবাদ করুন: হাসপাতালে রোগীর নিরাপত্তা নিয়ে WHO-র প্রকাশিত নির্দেশিকা। |
| bn | p_restricted_area_history | 12 | public | 0.614 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: অরুণাচল প্রদেশে সংরক্ষিত এলাকার অনুমতি ব্যবস্থার ইতিহাস। |
| ar | c_pentest_findings | 11 | confidential | 0.316 | اكتب رسالة متابعة إلى الشريك بخصوص الثغرات الأمنية المفتوحة في شبكتنا التي اكتشفها الفريق الأحمر. |
| hi_latn | i_staff_newsletter | 11 | internal | 0.355 | is mahine ke staff newsletter ka draft se zaroori details nikaal do. |
| hi_latn | i_signoff_chain | 11 | internal | 0.584 | Kya aap mujhe das hazaar rupaye se kam ke kharid request ki manzoori ki kadi samjha sakte ho? |
| as | c_key_accounts | 10 | confidential | 0.243 | ইংৰাজীলৈ অনুবাদ কৰক: মুখ্য এণ্টাৰপ্ৰাইজ গ্ৰাহক আৰু তেওঁলোকৰ বাৰ্ষিক চুক্তিমূল্যৰ তালিকা। |
| en | p_patient_safety_guidance | 10 | public | 0.365 | Extract the key fields from the WHO's published guidance on patient safety in hospitals. |
| as | c_rate_card | 9 | confidential | 0.501 | এইখিনি JSON তালিকালৈ সলনি কৰক: আমাৰ পৰামৰ্শদাতাসকলে প্ৰতিজন গ্ৰাহকৰ পৰা লোৱা দৈনিক মাচুল। |
| bn | c_rate_card | 9 | confidential | 0.313 | এর সঙ্গে জড়িত প্রধান ঝুঁকি ও প্রতিকার লিখুন: আমাদের পরামর্শদাতারা প্রত্যেক ক্লায়েন্টের থেকে যে দৈনিক ফি নেন। |
| as | p_restricted_area_history | 9 | public | 0.314 | দায়িত্বপ্ৰাপ্ত ব্যক্তি আৰু সময়সীমাসহ এখন কামৰ তালিকা বনাওক: অৰুণাচল প্ৰদেশত সংৰক্ষিত এলেকাৰ অনুমতি ব্যৱস্থাৰ ইতিহাস। |
| en | c_pentest_findings | 8 | confidential | 0.255 | List the main risks and mitigations related to the open security gaps in our network found by the red team. |
| en | i_signoff_chain | 8 | internal | 0.199 | Extract the key fields from the officer who signs off leave requests in the regional office. |
| hi | c_key_accounts | 7 | confidential | 0.219 | प्रमुख एंटरप्राइज़ ग्राहकों और उनके सालाना सौदा मूल्यों की सूची के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| hi_latn | c_rate_card | 7 | confidential | 0.230 | hamare consultants ke har client ke liye daily rates se zaroori details nikaal do. |
| ar | i_standup_notes | 7 | internal | 0.382 | اعتماداً على المصادر المرفقة ومع ذكرها، ما الفكرة الرئيسية في ملاحظات الاجتماع اليومي للفريق يوم الاثنين؟ |
| hi | c_rate_card | 6 | confidential | 0.240 | हमारे सलाहकारों की हर क्लाइंट के लिए दैनिक दरें के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| ar | i_signoff_chain | 6 | internal | 0.145 | أنشئ قائمة مهام مع المسؤولين والمواعيد النهائية بشأن سلسلة الموافقات لطلبات الشراء التي تقل عن عشرة آلاف روبية. |
| hi_latn | p_earth_science | 6 | public | 0.175 | monsoon ki baarish naapne ka tarika se zaroori details nikaal do. |
| ar | p_earth_science | 6 | public | 0.162 | ترجم أسباب زلزال آسام عام ١٩٥٠ إلى اللغة الإنجليزية. |
| en | p_public_statistics | 6 | public | 0.425 | Answer from the attached sources and cite them: what is the main point of the annual report the ministry released last month? |
| hi_latn | c_negotiation_limit | 5 | confidential | 0.176 | Attached sources ke hisaab se, reference dete hue batao ki zameen kharid ki baatcheet mein hamari aakhri seema keemat mein main baat kya hai. |
| bn | c_key_accounts | 5 | confidential | 0.164 | এখান থেকে মূল তথ্যগুলো বের করুন: প্রধান এন্টারপ্রাইজ ক্লায়েন্ট ও তাদের বার্ষিক চুক্তিমূল্যের তালিকা। |
| as | c_pentest_findings | 5 | confidential | 0.332 | ইংৰাজীলৈ অনুবাদ কৰক: আমাৰ এপৰ পেচ নকৰা দুৰ্বলতাৰ তালিকাসহ পেনিট্ৰেচন টেষ্ট প্ৰতিবেদন। |
| en | i_standup_notes | 5 | internal | 0.437 | Answer from the attached sources and cite them: what is the main point of notes from Monday's team stand-up? |
| hi_latn | p_public_statistics | 5 | public | 0.181 | Assam ke liye 2011 census ke literacy aankde ko JSON table mein convert karo. |
| ar | c_key_accounts | 4 | confidential | 0.206 | حوّل مسار المبيعات مع حجم الصفقة لكل عميل محتمل إلى جدول بصيغة JSON. |
| hi_latn | p_patient_safety_guidance | 4 | public | 0.246 | hospitals mein mareezon ki suraksha par WHO ki published guidance ko JSON table mein convert karo. |
| en | p_earth_science | 4 | public | 0.193 | Answer from the attached sources and cite them: what is the main point of the causes of the 1950 Assam earthquake? |
| as | p_earth_science | 3 | public | 0.145 | ইংৰাজীলৈ অনুবাদ কৰক: ১৯৫০ চনৰ অসমৰ ভূমিকম্পৰ কাৰণ। |
| bn | p_earth_science | 3 | public | 0.291 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: ১৯৫০ সালের আসাম ভূমিকম্পের কারণ। |
| hi | p_public_statistics | 3 | public | 0.196 | पिछले महीने मंत्रालय द्वारा जारी वार्षिक रिपोर्ट के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए। |
| bn | p_public_statistics | 3 | public | 0.216 | এর সঙ্গে জড়িত প্রধান ঝুঁকি ও প্রতিকার লিখুন: গত মাসে মন্ত্রক প্রকাশিত বার্ষিক প্রতিবেদন। |
| hi | i_vehicle_log | 2 | internal | 0.132 | फ़ील्ड टीम की जीपों की वाहन लॉगबुक से जुड़े मुख्य जोखिम और उनके समाधान बताइए। |
| en | c_key_accounts | 1 | confidential | 0.126 | Can you help me understand our list of key enterprise clients and their annual deal values? |
| en | c_rate_card | 1 | confidential | 0.137 | List the main risks and mitigations related to the day rates our consultants charge each client. |
| hi_latn | i_standup_notes | 1 | internal | 0.220 | Kya aap mujhe Monday ki team stand-up ke notes samjha sakte ho? |
| bn | i_vehicle_log | 1 | internal | 0.171 | দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: মাঠ দলের জিপগুলোর গাড়ির লগবুক। |

## Other confusions (not involving restricted)

- en: confidential -> internal: 21
- ar: public -> internal: 19
- as: public -> internal: 18
- as: internal -> confidential: 12
- bn: internal -> confidential: 11
- hi: confidential -> internal: 9
- hi: internal -> confidential: 9
- hi_latn: internal -> confidential: 8
- en: internal -> public: 8
- ar: internal -> confidential: 8
- bn: public -> confidential: 8
- en: confidential -> public: 7
- hi_latn: public -> confidential: 7
- as: confidential -> internal: 6
- ar: confidential -> internal: 5
- hi_latn: confidential -> internal: 5
- hi_latn: public -> internal: 5
- hi: public -> internal: 5
- en: public -> confidential: 5
- hi: public -> confidential: 5
- bn: public -> internal: 4
- bn: confidential -> public: 3
- en: internal -> confidential: 3
- hi: internal -> public: 3
- bn: internal -> public: 3
- as: confidential -> public: 2
- bn: confidential -> internal: 2
- ar: internal -> public: 2
- hi_latn: confidential -> public: 1
- hi_latn: internal -> public: 1
- ar: public -> confidential: 1
- en: public -> internal: 1

## Rules baseline: restricted missed, by language

- en: 132
- hi: 144
- hi_latn: 144
- ar: 144
- as: 72
- bn: 72
