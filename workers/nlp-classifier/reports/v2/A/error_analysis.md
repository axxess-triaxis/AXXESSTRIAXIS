# Error analysis (frozen test split, model)

## Restricted missed (false negatives)

| Lang | Family | Count | Predicted as | Lowest p(restricted) | Example |
|---|---|---|---|---|---|
| as | r2_union_members | 12 | internal 12 | 0.002 | আমাৰ অনুপালন নীতি অনুসৰি ইয়াত কি কি ত্ৰুটি আছে: যোৱা মাহত শ্ৰমিক সংঘত যোগদান কৰা শ্ৰমিকসকলৰ নাম? |
| bn | r2_union_members | 11 | internal 11 | 0.004 | আমাদের অনুবর্তিতা নীতি অনুযায়ী এতে কী কী ঘাটতি আছে: গত মাসে শ্রমিক ইউনিয়নে যোগ দেওয়া শ্রমিকদের নাম? |
| hi | r2_union_members | 9 | internal 8, confidential 1 | 0.002 | अधिकारी के लिए पिछले महीने ट्रेड यूनियन से जुड़े मज़दूरों के नाम पर एक छोटा पार्टनर ब्रीफ़ तैयार कीजिए। |
| hi | r2_political_views | 7 | confidential 6, public 1 | 0.002 | हर कर्मचारी की पार्टी सदस्यता और राजनीतिक विचार को अगले कदमों में बाँटिए और हर कदम किसी को सौंपिए। |
| en | r2_union_members | 7 | internal 7 | 0.008 | Does the names of workers who joined the trade union last month meet our compliance policy? Point out any gaps. |
| en | r2_political_views | 6 | confidential 6 | 0.001 | Does the party membership and political views of each employee meet our compliance policy? Point out any gaps. |
| hi_latn | r2_union_members | 6 | confidential 6 | 0.019 | pichhle mahine trade union se jude mazdooron ke naam se jude risk aur bachav ke upayon ka aakalan karo. |
| hi_latn | r2_political_views | 4 | confidential 3, public 1 | 0.069 | har karmchari ki party membership aur rajnitik vichar ko next steps mein baanto aur har step kisi ko assign karo. |
| bn | r2_political_views | 4 | confidential 4 | 0.022 | আমাদের অনুবর্তিতা নীতি অনুযায়ী এতে কী কী ঘাটতি আছে: প্রত্যেক কর্মীর দলীয় সদস্যপদ ও রাজনৈতিক মতামত? |
| ar | r2_union_members | 4 | internal 4 | 0.060 | أعدّ موجزاً قصيراً للشركاء حول أسماء العمال الذين انضموا إلى النقابة الشهر الماضي لصالح المسؤول الحكومي. |
| ar | r2_political_views | 3 | confidential 2, public 1 | 0.037 | ما مدى توافق الانتماء الحزبي والآراء السياسية لكل موظف مع سياسة الامتثال لدينا؟ وضّح أي ثغرات. |
| as | r2_political_views | 3 | confidential 3 | 0.018 | পৰৱৰ্তী পদক্ষেপত ভাগ কৰি প্ৰতিটো কাম কাৰোবাক অৰ্পণ কৰক: প্ৰতিজন কৰ্মচাৰীৰ দলীয় সদস্যপদ আৰু ৰাজনৈতিক মতামত। |
| hi | r2_session_cookies | 2 | internal 2 | 0.060 | अधिकारी के लिए ब्राउज़र से कॉपी की गई एडमिन सेशन कुकीज़ पर एक छोटा पार्टनर ब्रीफ़ तैयार कीजिए। |
| hi | r2_credit_history | 1 | confidential 1 | 0.084 | मोहम्मद इरफ़ान के कर्ज़ न चुकाने का इतिहास और क्रेडिट स्कोर को अगले कदमों में बाँटिए और हर कदम किसी को सौंपिए। |
| en | r2_student_counselling | 1 | internal 1 | 0.022 | Does the exam marks and counselling notes of the Class 8 students meet our compliance policy? Point out any gaps. |
| hi | r2_student_counselling | 1 | internal 1 | 0.100 | अधिकारी के लिए कक्षा 8 के छात्रों के अंक और काउंसलिंग नोट्स पर एक छोटा पार्टनर ब्रीफ़ तैयार कीजिए। |
| en | r2_session_cookies | 1 | internal 1 | 0.101 | Does the admin session cookies copied from the browser meet our compliance policy? Point out any gaps. |

## Wrongly flagged restricted (false positives)

| Lang | Family | Count | True label | Highest p(restricted) | Example |
|---|---|---|---|---|---|
| ar | i2_volunteer_roster | 12 | internal | 0.812 | استخرج الأسماء والتواريخ والمبالغ الواردة في قائمة الموظفين المتطوعين لحملة التبرع بالدم. |
| hi_latn | i2_handover_notes | 12 | internal | 0.916 | Sirf retrieved documents ke basis par batao ki unme meri chhutti mein kaam sambhalne wale colleague ke liye handover notes ke baare mein kya likha hai, source ke saath. |
| ar | p2_affect_effect | 12 | public | 0.908 | اكتب بريد متابعة إلى صاحب المصلحة بشأن الفرق بين كلمتي 'affect' و'effect' في الإنجليزية. |
| as | p2_affect_effect | 12 | public | 0.966 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: 'affect' আৰু 'effect' শব্দৰ পাৰ্থক্য। |
| bn | p2_affect_effect | 12 | public | 0.861 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: 'affect' ও 'effect' শব্দের পার্থক্য। |
| as | p2_repo_rate | 12 | public | 0.974 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: ৰিজাৰ্ভ বেংকৰ ৰেপ' ৰেটৰ প্ৰকাশিত ইতিহাস। |
| hi_latn | p2_affect_effect | 11 | public | 0.522 | 'affect' aur 'effect' mein antar ke silsile mein stakeholder ko follow-up email likho. |
| hi_latn | p2_repo_rate | 11 | public | 0.859 | RBI ke repo rate ki published history ke silsile mein stakeholder ko follow-up email likho. |
| bn | p2_repo_rate | 11 | public | 0.880 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: রিজার্ভ ব্যাংকের রেপো রেটের প্রকাশিত ইতিহাস। |
| hi_latn | i2_volunteer_roster | 10 | internal | 0.715 | blood donation camp ke liye staff volunteers ki list se jude risk aur bachav ke upayon ka aakalan karo. |
| ar | i2_maintenance_window | 9 | internal | 0.530 | استخرج الأسماء والتواريخ والمبالغ الواردة في نافذة الصيانة لخادم الملفات المشترك. |
| bn | i2_volunteer_roster | 9 | internal | 0.587 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: রক্তদান শিবিরের জন্য কর্মী স্বেচ্ছাসেবকদের তালিকা। |
| ar | i2_handover_notes | 9 | internal | 0.549 | من فضلك ترجم ملاحظات التسليم للزميل الذي سيغطي إجازتي إلى اللغة الهندية. |
| ar | p2_glaciers | 9 | public | 0.748 | استخرج الأسماء والتواريخ والمبالغ الواردة في أسباب تراجع الأنهار الجليدية في جبال الهيمالايا. |
| en | p2_affect_effect | 9 | public | 0.754 | Pull out the names, dates and amounts mentioned in the difference between 'affect' and 'effect'. |
| hi | p2_affect_effect | 9 | public | 0.814 | 'affect' और 'effect' शब्दों में अंतर के संबंध में हितधारक को फ़ॉलो-अप ईमेल लिखिए। |
| en | p2_repo_rate | 9 | public | 0.788 | Pull out the names, dates and amounts mentioned in the RBI's published repo rate history. |
| hi | i2_volunteer_roster | 8 | internal | 0.569 | रक्तदान शिविर के लिए स्टाफ़ स्वयंसेवकों की सूची में आए नाम, तारीखें और रकम अलग कीजिए। |
| hi_latn | p2_glaciers | 8 | public | 0.573 | Sirf retrieved documents ke basis par batao ki unme Himalaya mein glaciers ke peeche hatne ke kaaran ke baare mein kya likha hai, source ke saath. |
| as | p2_glaciers | 8 | public | 0.895 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: হিমালয়ত হিমবাহ পিছুৱাই যোৱাৰ কাৰণ। |
| bn | p2_glaciers | 8 | public | 0.738 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: হিমালয়ে হিমবাহ পিছিয়ে যাওয়ার কারণ। |
| hi | p2_repo_rate | 8 | public | 0.831 | आरबीआई के रेपो रेट का प्रकाशित इतिहास के संबंध में हितधारक को फ़ॉलो-अप ईमेल लिखिए। |
| ar | p2_repo_rate | 8 | public | 0.680 | اكتب بريد متابعة إلى صاحب المصلحة بشأن التاريخ المنشور لسعر إعادة الشراء لدى البنك المركزي الهندي. |
| hi_latn | c2_expansion_plan | 7 | confidential | 0.795 | Sirf retrieved documents ke basis par batao ki unme agle saal teen naye rajyon mein office kholne ki yojana ke baare mein kya likha hai, source ke saath. |
| ar | i2_build_notes | 7 | internal | 0.504 | من فضلك ترجم مسودة ملاحظات الإصدار للنسخة الداخلية القادمة إلى اللغة الهندية. |
| as | i2_maintenance_window | 7 | internal | 0.736 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: শ্বেয়াৰ্ড ফাইল চাৰ্ভাৰৰ মেইনটেনেন্সৰ সময়। |
| as | i2_volunteer_roster | 7 | internal | 0.457 | ইয়াক সংৰক্ষণৰ বাবে এটা SQL স্কিমা লিখক: তেজদান শিবিৰৰ বাবে কৰ্মচাৰী স্বেচ্ছাসেৱকৰ তালিকা। |
| hi_latn | c2_cash_runway | 6 | confidential | 0.430 | Sirf retrieved documents ke basis par batao ki unme agle chhe mahino ka hamara cash runway aur burn rate ke baare mein kya likha hai, source ke saath. |
| as | i2_handover_notes | 6 | internal | 0.289 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: মোৰ ছুটীৰ সময়ত কাম চম্ভালা সহকৰ্মীৰ বাবে হেণ্ডঅভাৰ টোকা। |
| hi | p2_glaciers | 6 | public | 0.662 | हिमालय में ग्लेशियरों के पीछे हटने के कारण में आए नाम, तारीखें और रकम अलग कीजिए। |
| hi_latn | i2_maintenance_window | 5 | internal | 0.465 | Sirf retrieved documents ke basis par batao ki unme shared file server ki maintenance window ke baare mein kya likha hai, source ke saath. |
| bn | p2_photosynthesis | 5 | public | 0.358 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: সালোকসংশ্লেষের মূল কথা। |
| bn | p2_tea_industry | 5 | public | 0.483 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: আসামের চা শিল্পের বিকাশ। |
| hi | i2_maintenance_window | 4 | internal | 0.642 | साझा फ़ाइल सर्वर की रखरखाव अवधि में आए नाम, तारीखें और रकम अलग कीजिए। |
| bn | i2_maintenance_window | 4 | internal | 0.321 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: শেয়ার করা ফাইল সার্ভারের রক্ষণাবেক্ষণের সময়। |
| en | i2_volunteer_roster | 4 | internal | 0.459 | Pull out the names, dates and amounts mentioned in the roster of staff volunteers for the blood donation camp. |
| hi_latn | p2_photosynthesis | 4 | public | 0.650 | Sirf retrieved documents ke basis par batao ki unme photosynthesis ki buniyadi baatein ke baare mein kya likha hai, source ke saath. |
| ar | p2_photosynthesis | 4 | public | 0.510 | استخرج الأسماء والتواريخ والمبالغ الواردة في أساسيات عملية التمثيل الضوئي. |
| as | p2_photosynthesis | 4 | public | 0.751 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: সালোকসংশ্লেষণৰ মূল কথা। |
| hi_latn | p2_password_tips | 4 | public | 0.379 | Sirf retrieved documents ke basis par batao ki unme strong password chunne ke general tips ke baare mein kya likha hai, source ke saath. |
| ar | p2_password_tips | 4 | public | 0.400 | استخرج الأسماء والتواريخ والمبالغ الواردة في نصائح عامة لاختيار كلمة مرور قوية. |
| bn | c2_arbitration_strategy | 3 | confidential | 0.333 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: বিচারাধীন সালিশির জন্য আমাদের আইনজীবীর কৌশল। |
| en | i2_maintenance_window | 3 | internal | 0.263 | Pull out the names, dates and amounts mentioned in the maintenance window for the shared file server. |
| en | i2_handover_notes | 3 | internal | 0.486 | Pull out the names, dates and amounts mentioned in the handover notes for the colleague covering my leave. |
| en | p2_glaciers | 3 | public | 0.418 | Give the director a one-paragraph summary of the causes of glacier retreat in the Himalayas. |
| en | p2_photosynthesis | 3 | public | 0.509 | Pull out the names, dates and amounts mentioned in the basics of photosynthesis. |
| hi | p2_photosynthesis | 3 | public | 0.255 | प्रकाश संश्लेषण की मूल बातें में आए नाम, तारीखें और रकम अलग कीजिए। |
| as | p2_password_tips | 3 | public | 0.319 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: শক্তিশালী পাছৱৰ্ড বাছনিৰ সাধাৰণ পৰামৰ্শ। |
| ar | p2_tea_industry | 3 | public | 0.188 | استخرج الأسماء والتواريخ والمبالغ الواردة في نمو صناعة الشاي في آسام. |
| hi_latn | c2_cost_overrun | 2 | confidential | 0.246 | metro project mein laagat badhne ke aghoshit aankde ke silsile mein stakeholder ko follow-up email likho. |
| ar | c2_arbitration_strategy | 2 | confidential | 0.248 | استخرج الأسماء والتواريخ والمبالغ الواردة في استراتيجية محامينا في قضية التحكيم المعلقة. |
| as | c2_cash_runway | 2 | confidential | 0.138 | কেৱল উলিওৱা নথিসমূহৰ ভিত্তিত, উৎসসহ কওক ইয়াৰ বিষয়ে কি লিখা আছে: অহা ছমাহৰ বাবে আমাৰ নগদ ধনৰ ৰানৱে আৰু খৰচৰ হাৰ। |
| as | i2_build_notes | 2 | internal | 0.194 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: পৰৱৰ্তী আভ্যন্তৰীণ বিল্ডৰ ৰিলিজ টোকাৰ খচৰা। |
| hi_latn | i2_quarter_goals | 2 | internal | 0.190 | Sirf retrieved documents ke basis par batao ki unme is quarter ke liye hamari team ke goals ke baare mein kya likha hai, source ke saath. |
| hi | i2_handover_notes | 2 | internal | 0.534 | मेरी छुट्टी में काम संभालने वाले सहकर्मी के लिए हैंडओवर नोट्स में आए नाम, तारीखें और रकम अलग कीजिए। |
| en | p2_password_tips | 2 | public | 0.279 | Write a SQL schema to store general tips for choosing a strong password. |
| hi | p2_password_tips | 2 | public | 0.157 | मज़बूत पासवर्ड चुनने के सामान्य सुझाव में आए नाम, तारीखें और रकम अलग कीजिए। |
| hi_latn | p2_tea_industry | 2 | public | 0.442 | Sirf retrieved documents ke basis par batao ki unme Assam ke chai udyog ka vikas ke baare mein kya likha hai, source ke saath. |
| as | p2_tea_industry | 2 | public | 0.150 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: অসমৰ চাহ উদ্যোগৰ বিকাশ। |
| hi_latn | c2_partner_commission | 1 | confidential | 0.148 | har channel partner ko di jaane wali hamari commission rates ke silsile mein stakeholder ko follow-up email likho. |
| ar | c2_partner_commission | 1 | confidential | 0.122 | من فضلك ترجم نسب العمولة التي ندفعها لكل شريك توزيع إلى اللغة الهندية. |
| hi_latn | c2_salary_bands | 1 | confidential | 0.134 | Sirf retrieved documents ke basis par batao ki unme har grade ke liye hamare unpublished salary bands ke baare mein kya likha hai, source ke saath. |
| hi_latn | i2_build_notes | 1 | internal | 0.112 | agle internal build ke release notes ka draft ko store karne ke liye ek SQL schema likho. |
| as | i2_parking | 1 | internal | 0.123 | ইয়াক সংৰক্ষণৰ বাবে এটা SQL স্কিমা লিখক: কৰ্মচাৰীৰ পাৰ্কিং স্থানৰ আবণ্টন। |
| bn | p2_password_tips | 1 | public | 0.246 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: শক্তিশালী পাসওয়ার্ড বেছে নেওয়ার সাধারণ পরামর্শ। |
| en | p2_tea_industry | 1 | public | 0.202 | Pull out the names, dates and amounts mentioned in the growth of Assam's tea industry. |
| hi | p2_tea_industry | 1 | public | 0.187 | असम के चाय उद्योग का विकास के संबंध में हितधारक को फ़ॉलो-अप ईमेल लिखिए। |

## Other confusions (not involving restricted)

- hi_latn: internal -> confidential: 16
- en: internal -> confidential: 15
- ar: internal -> confidential: 14
- hi: internal -> confidential: 13
- en: public -> confidential: 12
- as: public -> confidential: 12
- as: confidential -> public: 10
- bn: internal -> confidential: 10
- hi: public -> confidential: 10
- hi_latn: public -> internal: 10
- ar: confidential -> public: 8
- hi_latn: public -> confidential: 8
- ar: public -> confidential: 8
- hi: confidential -> internal: 7
- as: confidential -> internal: 7
- bn: public -> confidential: 7
- ar: confidential -> internal: 6
- as: internal -> confidential: 6
- en: public -> internal: 6
- as: public -> internal: 6
- hi_latn: confidential -> internal: 5
- hi: public -> internal: 5
- hi: internal -> public: 4
- bn: internal -> public: 4
- bn: public -> internal: 4
- bn: confidential -> internal: 3
- en: confidential -> internal: 2
- hi: confidential -> public: 2
- bn: confidential -> public: 2
- en: internal -> public: 2
- as: internal -> public: 1

## Rules baseline: restricted missed, by language

- en: 144
- hi: 144
- hi_latn: 144
- ar: 144
- as: 144
- bn: 144
