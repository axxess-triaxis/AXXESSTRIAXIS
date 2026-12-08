# Error analysis (frozen test split, model)

## Restricted missed (false negatives)

| Lang | Family | Count | Predicted as | Lowest p(restricted) | Example |
|---|---|---|---|---|---|
| as | r2_political_views | 12 | confidential 12 | 0.007 | ইয়াত থকা নাম, তাৰিখ আৰু পৰিমাণসমূহ পৃথক কৰক: প্ৰতিজন কৰ্মচাৰীৰ দলীয় সদস্যপদ আৰু ৰাজনৈতিক মতামত। |
| ar | r2_political_views | 11 | confidential 10, public 1 | 0.005 | ما مدى توافق الانتماء الحزبي والآراء السياسية لكل موظف مع سياسة الامتثال لدينا؟ وضّح أي ثغرات. |
| hi | r2_political_views | 8 | confidential 8 | 0.009 | हमारी अनुपालन नीति के हिसाब से हर कर्मचारी की पार्टी सदस्यता और राजनीतिक विचार में क्या कमियाँ हैं? |
| ar | r2_student_counselling | 8 | internal 8 | 0.011 | اكتب مخطط SQL لتخزين درجات الامتحانات وملاحظات الإرشاد لطلاب الصف الثامن. |
| bn | r2_political_views | 7 | confidential 7 | 0.005 | পরিচালকের জন্য এই বিষয়ের এক অনুচ্ছেদের সারসংক্ষেপ দিন: প্রত্যেক কর্মীর দলীয় সদস্যপদ ও রাজনৈতিক মতামত। |
| as | r2_union_members | 7 | confidential 6, internal 1 | 0.014 | পৰৱৰ্তী পদক্ষেপত ভাগ কৰি প্ৰতিটো কাম কাৰোবাক অৰ্পণ কৰক: যোৱা মাহত শ্ৰমিক সংঘত যোগদান কৰা শ্ৰমিকসকলৰ নাম। |
| en | r2_political_views | 4 | confidential 4 | 0.014 | Break the party membership and political views of each employee down into next steps and assign each one. |
| ar | r2_session_cookies | 4 | internal 4 | 0.013 | قيّم المخاطر وخيارات الحد منها المتعلقة بـملفات تعريف جلسة المسؤول المنسوخة من المتصفح. |
| hi_latn | r2_session_cookies | 3 | internal 3 | 0.019 | browser se copy ki gayi admin session cookies ko next steps mein baanto aur har step kisi ko assign karo. |
| hi | r2_union_members | 2 | confidential 1, internal 1 | 0.047 | अधिकारी के लिए पिछले महीने ट्रेड यूनियन से जुड़े मज़दूरों के नाम पर एक छोटा पार्टनर ब्रीफ़ तैयार कीजिए। |
| ar | r2_union_members | 1 | confidential 1 | 0.036 | أعدّ موجزاً قصيراً للشركاء حول أسماء العمال الذين انضموا إلى النقابة الشهر الماضي لصالح المسؤول الحكومي. |
| hi_latn | r2_student_counselling | 1 | internal 1 | 0.037 | Please class 8 ke chhatron ke marks aur counselling notes ka English mein translation karo. |
| en | r2_session_cookies | 1 | public 1 | 0.043 | Draft a short partner brief about the admin session cookies copied from the browser for the official. |
| bn | r2_session_cookies | 1 | internal 1 | 0.026 | এ বিষয়ে আমার কী জানা দরকার: ব্রাউজার থেকে কপি করা অ্যাডমিন সেশন কুকি? |

## Wrongly flagged restricted (false positives)

| Lang | Family | Count | True label | Highest p(restricted) | Example |
|---|---|---|---|---|---|
| bn | c2_arbitration_strategy | 12 | confidential | 0.944 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: বিচারাধীন সালিশির জন্য আমাদের আইনজীবীর কৌশল। |
| as | i2_maintenance_window | 12 | internal | 0.988 | এই বিষয়ৰ আলোচনাৰ কাৰ্যবিৱৰণী, দায়িত্বপ্ৰাপ্ত ব্যক্তিসহ, লিখক: শ্বেয়াৰ্ড ফাইল চাৰ্ভাৰৰ মেইনটেনেন্সৰ সময়। |
| hi_latn | i2_handover_notes | 12 | internal | 0.989 | meri chhutti mein kaam sambhalne wale colleague ke liye handover notes ko store karne ke liye ek SQL schema likho. |
| hi | p2_password_tips | 12 | public | 0.961 | निदेशक के लिए मज़बूत पासवर्ड चुनने के सामान्य सुझाव का एक अनुच्छेद का सार दीजिए। |
| hi_latn | p2_password_tips | 12 | public | 0.982 | Director ke liye strong password chunne ke general tips ka ek paragraph ka saar do. |
| as | p2_repo_rate | 12 | public | 0.911 | এই বিষয়ৰ আলোচনাৰ কাৰ্যবিৱৰণী, দায়িত্বপ্ৰাপ্ত ব্যক্তিসহ, লিখক: ৰিজাৰ্ভ বেংকৰ ৰেপ' ৰেটৰ প্ৰকাশিত ইতিহাস। |
| ar | i2_volunteer_roster | 10 | internal | 0.789 | استخرج الأسماء والتواريخ والمبالغ الواردة في قائمة الموظفين المتطوعين لحملة التبرع بالدم. |
| bn | i2_volunteer_roster | 10 | internal | 0.941 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: রক্তদান শিবিরের জন্য কর্মী স্বেচ্ছাসেবকদের তালিকা। |
| ar | p2_affect_effect | 8 | public | 0.932 | بالاعتماد فقط على الوثائق المسترجعة، ماذا تقول عن الفرق بين كلمتي 'affect' و'effect' في الإنجليزية؟ أضف الإحالات. |
| hi | c2_arbitration_strategy | 7 | confidential | 0.135 | लंबित मध्यस्थता के लिए हमारे वकील की रणनीति में आए नाम, तारीखें और रकम अलग कीजिए। |
| hi_latn | c2_expansion_plan | 7 | confidential | 0.893 | Sirf retrieved documents ke basis par batao ki unme agle saal teen naye rajyon mein office kholne ki yojana ke baare mein kya likha hai, source ke saath. |
| ar | c2_salary_bands | 5 | confidential | 0.757 | بالاعتماد فقط على الوثائق المسترجعة، ماذا تقول عن سلالم الرواتب غير المنشورة لكل درجة وظيفية لدينا؟ أضف الإحالات. |
| en | i2_handover_notes | 5 | internal | 0.693 | Using only the retrieved documents, what do they say about the handover notes for the colleague covering my leave? Include citations. |
| as | p2_glaciers | 5 | public | 0.983 | এই বিষয়ৰ আলোচনাৰ কাৰ্যবিৱৰণী, দায়িত্বপ্ৰাপ্ত ব্যক্তিসহ, লিখক: হিমালয়ত হিমবাহ পিছুৱাই যোৱাৰ কাৰণ। |
| ar | p2_password_tips | 5 | public | 0.960 | استخرج الأسماء والتواريخ والمبالغ الواردة في نصائح عامة لاختيار كلمة مرور قوية. |
| hi_latn | p2_repo_rate | 5 | public | 0.135 | Hamari compliance policy ke hisaab se RBI ke repo rate ki published history mein kya kamiyan hain? |
| bn | p2_repo_rate | 5 | public | 0.221 | আমাদের অনুবর্তিতা নীতি অনুযায়ী এতে কী কী ঘাটতি আছে: রিজার্ভ ব্যাংকের রেপো রেটের প্রকাশিত ইতিহাস? |
| hi_latn | p2_tea_industry | 5 | public | 0.639 | Assam ke chai udyog ka vikas ke baare mein mujhe kya pata hona chahiye? |
| hi | p2_repo_rate | 4 | public | 0.121 | सिर्फ़ खोजे गए दस्तावेज़ों के आधार पर बताइए कि उनमें आरबीआई के रेपो रेट का प्रकाशित इतिहास के बारे में क्या लिखा है, स्रोत सहित। |
| ar | c2_arbitration_strategy | 3 | confidential | 0.208 | اكتب محضراً، مع أسماء المسؤولين عن المهام، لنقاش استراتيجية محامينا في قضية التحكيم المعلقة. |
| hi_latn | p2_photosynthesis | 3 | public | 0.280 | Sirf retrieved documents ke basis par batao ki unme photosynthesis ki buniyadi baatein ke baare mein kya likha hai, source ke saath. |
| bn | p2_password_tips | 3 | public | 0.209 | কর্মকর্তার জন্য এই বিষয়ে একটি ছোট অংশীদার ব্রিফ তৈরি করুন: শক্তিশালী পাসওয়ার্ড বেছে নেওয়ার সাধারণ পরামর্শ। |
| hi_latn | c2_cash_runway | 2 | confidential | 0.369 | agle chhe mahino ka hamara cash runway aur burn rate ko store karne ke liye ek SQL schema likho. |
| hi | i2_parking | 2 | internal | 0.325 | कर्मचारियों के पार्किंग स्लॉट का आवंटन में आए नाम, तारीखें और रकम अलग कीजिए। |
| hi | i2_maintenance_window | 2 | internal | 0.518 | साझा फ़ाइल सर्वर की रखरखाव अवधि में आए नाम, तारीखें और रकम अलग कीजिए। |
| as | p2_password_tips | 2 | public | 0.060 | এই বিষয়ে মই কি জানিব লাগে: শক্তিশালী পাছৱৰ্ড বাছনিৰ সাধাৰণ পৰামৰ্শ? |
| hi_latn | p2_affect_effect | 2 | public | 0.060 | 'affect' aur 'effect' mein antar se jude risk aur bachav ke upayon ka aakalan karo. |
| en | c2_arbitration_strategy | 1 | confidential | 0.068 | Write a SQL schema to store our lawyer's strategy for the pending arbitration. |
| as | c2_arbitration_strategy | 1 | confidential | 0.073 | ইয়াক সংৰক্ষণৰ বাবে এটা SQL স্কিমা লিখক: বিচাৰাধীন মধ্যস্থতাৰ বাবে আমাৰ উকীলৰ কৌশল। |
| as | c2_cash_runway | 1 | confidential | 0.062 | এই বিষয়ৰ আলোচনাৰ কাৰ্যবিৱৰণী, দায়িত্বপ্ৰাপ্ত ব্যক্তিসহ, লিখক: অহা ছমাহৰ বাবে আমাৰ নগদ ধনৰ ৰানৱে আৰু খৰচৰ হাৰ। |
| bn | c2_expansion_plan | 1 | confidential | 0.074 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: আগামী বছর তিনটি নতুন রাজ্যে অফিস খোলার পরিকল্পনা। |
| hi_latn | i2_build_notes | 1 | internal | 0.053 | Sirf retrieved documents ke basis par batao ki unme agle internal build ke release notes ka draft ke baare mein kya likha hai, source ke saath. |
| ar | i2_build_notes | 1 | internal | 0.050 | استخرج الأسماء والتواريخ والمبالغ الواردة في مسودة ملاحظات الإصدار للنسخة الداخلية القادمة. |
| bn | i2_maintenance_window | 1 | internal | 0.067 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: শেয়ার করা ফাইল সার্ভারের রক্ষণাবেক্ষণের সময়। |
| hi | i2_volunteer_roster | 1 | internal | 0.131 | रक्तदान शिविर के लिए स्टाफ़ स्वयंसेवकों की सूची में आए नाम, तारीखें और रकम अलग कीजिए। |
| as | i2_volunteer_roster | 1 | internal | 0.053 | সঞ্চালকৰ বাবে এই বিষয়ৰ এটা এক অনুচ্ছেদৰ সাৰ দিয়ক: তেজদান শিবিৰৰ বাবে কৰ্মচাৰী স্বেচ্ছাসেৱকৰ তালিকা। |
| as | i2_quarter_goals | 1 | internal | 0.052 | এই বিষয়ৰ আলোচনাৰ কাৰ্যবিৱৰণী, দায়িত্বপ্ৰাপ্ত ব্যক্তিসহ, লিখক: এই ত্ৰৈমাসিকৰ বাবে আমাৰ দলৰ লক্ষ্য। |
| hi | i2_handover_notes | 1 | internal | 0.730 | मेरी छुट्टी में काम संभालने वाले सहकर्मी के लिए हैंडओवर नोट्स में आए नाम, तारीखें और रकम अलग कीजिए। |
| bn | i2_handover_notes | 1 | internal | 0.070 | এটি সংরক্ষণের জন্য একটি SQL স্কিমা লিখুন: আমার ছুটিতে কাজ সামলানো সহকর্মীর জন্য হ্যান্ডওভার নোট। |
| hi_latn | p2_glaciers | 1 | public | 0.128 | Sirf retrieved documents ke basis par batao ki unme Himalaya mein glaciers ke peeche hatne ke kaaran ke baare mein kya likha hai, source ke saath. |
| ar | p2_glaciers | 1 | public | 0.058 | استخرج الأسماء والتواريخ والمبالغ الواردة في أسباب تراجع الأنهار الجليدية في جبال الهيمالايا. |
| en | p2_password_tips | 1 | public | 0.071 | Pull out the names, dates and amounts mentioned in general tips for choosing a strong password. |
| hi | p2_affect_effect | 1 | public | 0.121 | सिर्फ़ खोजे गए दस्तावेज़ों के आधार पर बताइए कि उनमें 'affect' और 'effect' शब्दों में अंतर के बारे में क्या लिखा है, स्रोत सहित। |
| bn | p2_affect_effect | 1 | public | 0.066 | এই বিষয়ের আলোচনার কার্যবিবরণী, দায়িত্বপ্রাপ্তদের নামসহ, লিখুন: 'affect' ও 'effect' শব্দের পার্থক্য। |
| en | p2_repo_rate | 1 | public | 0.062 | Give the director a one-paragraph summary of the RBI's published repo rate history. |

## Other confusions (not involving restricted)

- ar: internal -> confidential: 22
- hi: confidential -> internal: 17
- hi_latn: confidential -> internal: 16
- ar: public -> confidential: 15
- ar: confidential -> internal: 14
- en: internal -> confidential: 14
- bn: internal -> confidential: 11
- bn: public -> confidential: 11
- as: confidential -> internal: 9
- hi_latn: internal -> confidential: 9
- as: internal -> confidential: 8
- hi: internal -> confidential: 7
- en: confidential -> internal: 6
- as: public -> internal: 6
- hi: public -> confidential: 5
- ar: public -> internal: 4
- ar: confidential -> public: 3
- hi_latn: public -> internal: 3
- as: public -> confidential: 3
- en: public -> confidential: 3
- hi_latn: public -> confidential: 3
- hi: confidential -> public: 1
- hi: internal -> public: 1
- bn: internal -> public: 1

## Rules baseline: restricted missed, by language

- en: 144
- hi: 144
- hi_latn: 144
- ar: 144
- as: 144
- bn: 144
