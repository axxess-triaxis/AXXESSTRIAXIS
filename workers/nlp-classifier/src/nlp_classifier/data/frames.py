"""Request frames: one per task category and language. `{obj}` is filled with a family phrase.

A frame sets the task category and never the sensitivity: frames avoid every term the TS rules treat
as a sensitivity signal, so a frame alone cannot move a prompt between sensitivity levels. Frames are
shared by all splits; only families (the objects) are split. See DATASET_CARD.md.

Non-English frames: written by the engineer, awaiting native-speaker review.
"""

from typing import Final

FRAMES: Final[dict[str, dict[str, str]]] = {
    "en": {
        "executive_summary": "Write an executive summary of {obj}.",
        "rag_answer": "Answer from the attached sources and cite them: what is the main point of {obj}?",
        "document_analysis": "Extract the key fields from {obj}.",
        "multilingual_translation": "Translate {obj} into Assamese.",
        "crm_followup": "Draft a follow-up message to the partner about {obj}.",
        "workflow_generation": "Create a task list with owners and deadlines for {obj}.",
        "compliance_review": "Review {obj} for compliance with our data protection policy.",
        "risk_assessment": "List the main risks and mitigations related to {obj}.",
        "meeting_minutes": "Turn my notes on {obj} into meeting minutes.",
        "stakeholder_brief": "Prepare a stakeholder brief on {obj} for the donor.",
        "code_or_structured_generation": "Convert {obj} into a JSON table.",
        "general_chat": "Can you help me understand {obj}?",
    },
    "hi": {
        "executive_summary": "{obj} का एक कार्यकारी सारांश लिखिए।",
        "rag_answer": "संलग्न स्रोतों के आधार पर, हवाला देते हुए बताइए कि {obj} में मुख्य बात क्या है।",
        "document_analysis": "{obj} से मुख्य जानकारी निकालिए।",
        "multilingual_translation": "{obj} का असमिया में अनुवाद कीजिए।",
        "crm_followup": "{obj} के बारे में पार्टनर को फ़ॉलो-अप संदेश का मसौदा बनाइए।",
        "workflow_generation": "{obj} के लिए ज़िम्मेदार लोगों और समय-सीमा के साथ कार्य सूची बनाइए।",
        "compliance_review": "डेटा सुरक्षा नीति के अनुपालन के लिए {obj} की समीक्षा कीजिए।",
        "risk_assessment": "{obj} से जुड़े मुख्य जोखिम और उनके समाधान बताइए।",
        "meeting_minutes": "{obj} पर मेरे नोट्स को बैठक के कार्यवृत्त में बदलिए।",
        "stakeholder_brief": "दानदाता के लिए {obj} पर एक हितधारक ब्रीफ़ तैयार कीजिए।",
        "code_or_structured_generation": "{obj} को JSON तालिका में बदलिए।",
        "general_chat": "क्या आप मुझे {obj} समझा सकते हैं?",
    },
    "hi_latn": {
        "executive_summary": "{obj} ka ek executive summary likhiye.",
        "rag_answer": "Attached sources ke hisaab se, reference dete hue batao ki {obj} mein main baat kya hai.",
        "document_analysis": "{obj} se zaroori details nikaal do.",
        "multilingual_translation": "{obj} ka Assamese mein anuvaad karo.",
        "crm_followup": "{obj} ke baare mein partner ko follow-up message ka draft banao.",
        "workflow_generation": "{obj} ke liye zimmedar logon aur deadline ke saath task list banao.",
        "compliance_review": "Data protection policy ke hisaab se {obj} ka compliance check karo.",
        "risk_assessment": "{obj} se jude main risks aur unke upay batao.",
        "meeting_minutes": "{obj} par mere notes ko meeting minutes mein badlo.",
        "stakeholder_brief": "Donor ke liye {obj} par ek stakeholder brief taiyaar karo.",
        "code_or_structured_generation": "{obj} ko JSON table mein convert karo.",
        "general_chat": "Kya aap mujhe {obj} samjha sakte ho?",
    },
    "ar": {
        "executive_summary": "اكتب ملخصاً تنفيذياً عن {obj}.",
        "rag_answer": "اعتماداً على المصادر المرفقة ومع ذكرها، ما الفكرة الرئيسية في {obj}؟",
        "document_analysis": "استخرج المعلومات الأساسية من {obj}.",
        "multilingual_translation": "ترجم {obj} إلى اللغة الإنجليزية.",
        "crm_followup": "اكتب رسالة متابعة إلى الشريك بخصوص {obj}.",
        "workflow_generation": "أنشئ قائمة مهام مع المسؤولين والمواعيد النهائية بشأن {obj}.",
        "compliance_review": "راجع {obj} للتأكد من الامتثال لسياسة حماية البيانات.",
        "risk_assessment": "ما هي المخاطر الرئيسية وسبل التخفيف فيما يخص {obj}؟",
        "meeting_minutes": "حوّل ملاحظاتي حول {obj} إلى محضر اجتماع.",
        "stakeholder_brief": "أعدّ موجزاً لأصحاب المصلحة حول {obj} للجهة المانحة.",
        "code_or_structured_generation": "حوّل {obj} إلى جدول بصيغة JSON.",
        "general_chat": "هل يمكنك مساعدتي في فهم {obj}؟",
    },
    "as": {
        "executive_summary": "তলত দিয়া বিষয়টোৰ এটা কাৰ্যবাহী সাৰাংশ লিখক: {obj}।",
        "rag_answer": "সংলগ্ন উৎসসমূহৰ ভিত্তিত, উল্লেখসহ উত্তৰ দিয়ক, ইয়াৰ মূল কথা কি: {obj}?",
        "document_analysis": "ইয়াৰ পৰা মূল তথ্যখিনি উলিয়াওক: {obj}।",
        "multilingual_translation": "ইংৰাজীলৈ অনুবাদ কৰক: {obj}।",
        "crm_followup": "এই বিষয়ে অংশীদাৰলৈ এটা ফল'-আপ বাৰ্তা লিখক: {obj}।",
        "workflow_generation": "দায়িত্বপ্ৰাপ্ত ব্যক্তি আৰু সময়সীমাসহ এখন কামৰ তালিকা বনাওক: {obj}।",
        "compliance_review": "তথ্য সুৰক্ষা নীতি অনুসৰি পৰীক্ষা কৰক: {obj}।",
        "risk_assessment": "ইয়াৰ সৈতে জড়িত মুখ্য বিপদাশংকা আৰু সমাধান উল্লেখ কৰক: {obj}।",
        "meeting_minutes": "এই বিষয়ৰ মোৰ টোকাসমূহ সভাৰ কাৰ্যবিৱৰণীলৈ সলনি কৰক: {obj}।",
        "stakeholder_brief": "দাতাৰ বাবে এই বিষয়ত এখন ব্ৰীফ প্ৰস্তুত কৰক: {obj}।",
        "code_or_structured_generation": "এইখিনি JSON তালিকালৈ সলনি কৰক: {obj}।",
        "general_chat": "এই বিষয়টো বুজাই দিব পাৰিবনে: {obj}?",
    },
    "bn": {
        "executive_summary": "নিচের বিষয়ের একটি কার্যনির্বাহী সারাংশ লিখুন: {obj}।",
        "rag_answer": "সংযুক্ত সূত্রের ভিত্তিতে, উল্লেখসহ বলুন, এর মূল কথা কী: {obj}?",
        "document_analysis": "এখান থেকে মূল তথ্যগুলো বের করুন: {obj}।",
        "multilingual_translation": "ইংরেজিতে অনুবাদ করুন: {obj}।",
        "crm_followup": "এই বিষয়ে অংশীদারকে একটি ফলো-আপ বার্তার খসড়া লিখুন: {obj}।",
        "workflow_generation": "দায়িত্বপ্রাপ্ত ব্যক্তি ও সময়সীমাসহ একটি কাজের তালিকা তৈরি করুন: {obj}।",
        "compliance_review": "তথ্য সুরক্ষা নীতি অনুযায়ী যাচাই করুন: {obj}।",
        "risk_assessment": "এর সঙ্গে জড়িত প্রধান ঝুঁকি ও প্রতিকার লিখুন: {obj}।",
        "meeting_minutes": "এই বিষয়ে আমার নোটগুলোকে সভার কার্যবিবরণীতে রূপান্তর করুন: {obj}।",
        "stakeholder_brief": "দাতার জন্য এই বিষয়ে একটি ব্রিফ তৈরি করুন: {obj}।",
        "code_or_structured_generation": "এগুলোকে JSON টেবিলে রূপান্তর করুন: {obj}।",
        "general_chat": "এই বিষয়টা বুঝিয়ে বলতে পারবেন: {obj}?",
    },
}

NAMES: Final[dict[str, tuple[str, ...]]] = {
    "en": ("Ramesh Kumar", "Priya Sharma", "Anjali Das", "Mohammed Irfan", "Sunita Devi", "Rahul Bora",
           "Fatima Begum", "Arjun Singh"),
    "hi": ("रमेश कुमार", "प्रिया शर्मा", "अंजलि दास", "मोहम्मद इरफ़ान", "सुनीता देवी", "राहुल बोरा",
           "फ़ातिमा बेगम", "अर्जुन सिंह"),
    "hi_latn": ("Ramesh Kumar", "Priya Sharma", "Anjali Das", "Mohammed Irfan", "Sunita Devi", "Rahul Bora",
                "Fatima Begum", "Arjun Singh"),
    "ar": ("أحمد حسن", "فاطمة الزهراء", "محمد العلي", "ليلى خالد", "يوسف إبراهيم", "مريم سعيد", "عمر فاروق",
           "نور الهدى"),
    "as": ("ৰমেশ কুমাৰ", "প্ৰিয়া শৰ্মা", "অঞ্জলি দাস", "মহম্মদ ইৰফান", "সুনীতা দেৱী", "ৰাহুল বৰা",
           "ফাতিমা বেগম", "অৰ্জুন সিং"),
    "bn": ("রমেশ কুমার", "প্রিয়া শর্মা", "অঞ্জলি দাস", "মহম্মদ ইরফান", "সুনীতা দেবী", "রাহুল বরা",
           "ফাতিমা বেগম", "অর্জুন সিং"),
}
