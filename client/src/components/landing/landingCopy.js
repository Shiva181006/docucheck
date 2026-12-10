export const LANDING_COPY = {
  en: {
    nav: {
      howItWorks: 'How it works',
      features: 'Features',
      privacy: 'Privacy',
      faq: 'FAQ',
      login: 'Login',
      getStarted: 'Get started',
      openDashboard: 'Open dashboard',
    },
    hero: {
      badge: 'Pre-submission verification for Indian portals',
      title: 'Catch document mistakes before the government does',
      subtitle:
        'Check name spellings, swapped dates of birth, expired certificates, and photo dimensions across Aadhaar, marksheets, and certificates before you hit submit.',
      primaryCta: 'Get started free',
      secondaryCta: 'See how it works',
      riskLabel: 'Rejection Risk',
      riskHigh: 'High risk — Mismatch found',
      riskLow: 'Low risk — Ready to check',
      simulateFix: 'Simulate fix',
      showMismatch: 'Show mismatch',
      stampVerified: 'VERIFIED',
    },
    problem: {
      eyebrow: 'Why applications fail',
      title: 'Small clerical mismatches trigger automated rejections',
      items: [
        {
          title: 'Name Spelling & Initials',
          desc: '“Rajesh K. Sharma” on Aadhaar vs “Rajesh Kumar Sharma” on your 10th marksheet.',
        },
        {
          title: 'DOB Day/Month Swaps',
          desc: '05/03/2001 entered as 03/05/2001 across identity and board records.',
        },
        {
          title: 'Expired Certificates',
          desc: 'Income or category certificates issued more than 12 months before submission.',
        },
        {
          title: 'Wrong Photo & Signature Size',
          desc: 'Portal upload rejection from mismatched pixel dimensions or files over 30–50 KB.',
        },
      ],
    },
    howItWorks: {
      eyebrow: 'Workflow',
      title: 'How DocuCheck works in 4 steps',
      steps: [
        {
          title: 'Create workspace',
          desc: 'Pick Scholarship, Exam, Passport, or KYC to load the right checklist rules.',
        },
        {
          title: 'Upload documents',
          desc: 'Drop JPG, PNG, or PDF scans—validated by magic bytes and encrypted with AES-256-GCM.',
        },
        {
          title: 'Review & confirm data',
          desc: 'AI reads printed fields; missing or low-confidence values are highlighted yellow for your review.',
        },
        {
          title: 'Get report & fixes',
          desc: 'Deterministic checks score readiness and generate English/Hindi fix steps, draft affidavit, and resized images.',
        },
      ],
    },
    demo: {
      eyebrow: 'Interactive playground',
      title: 'Try the deterministic checker',
      subtitle: 'Test how DocuCheck classifies Indian name variations and DOB day/month swaps.',
      note: 'This demo runs in your browser. Nothing is uploaded.',
      nameALabel: 'Name on Document A (e.g. Aadhaar)',
      nameBLabel: 'Name on Document B (e.g. 10th Marksheet)',
      dobALabel: 'DOB on Document A',
      dobBLabel: 'DOB on Document B',
      presetsLabel: 'Try a preset:',
      readinessLabel: 'Demo Readiness',
    },
    features: {
      eyebrow: 'Capabilities',
      title: 'Built for real Indian application workflows',
      items: [
        {
          title: 'AI Document Reading',
          desc: 'Gemini Vision reads Aadhaar, marksheets, income, and caste certificates into strict JSON—returning null instead of guessing.',
        },
        {
          title: 'Rule-Based Cross-Checking',
          desc: 'Plain deterministic code compares names, normalized dates, missing enclosures, and 12-month validity rules.',
        },
        {
          title: 'English & Hindi Fix Guidance',
          desc: 'Clear explanations of why an issue causes rejection and practical next steps, with built-in static fallbacks.',
        },
        {
          title: 'Draft Affidavit PDF',
          desc: 'Generates a watermarked English Name Discrepancy Affidavit draft from verified fields when a name issue exists.',
        },
        {
          title: 'Photo & Signature Resizer',
          desc: 'Checks pixel dimensions, format, and KB size in memory and compresses JPGs to fit example portal specs.',
        },
        {
          title: 'Submission Checklist PDF',
          desc: 'Downloads a structured summary of ready, flagged, and missing documents before you open the portal.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Privacy by design',
      title: 'Honest security controls, short retention',
      notice: 'Use dummy documents only. Free-tier AI may use submitted content.',
      points: [
        'Uploaded files are encrypted at rest with AES-256-GCM (random 12-byte IV, random UUID filename).',
        'Aadhaar numbers are masked to the last 4 digits (XXXX XXXX 1234) before caching or saving.',
        'Encrypted files, document records, and reports auto-delete after 24 hours via hourly cleanup.',
        'One-click password-confirmed “Delete All My Data” endpoint wipes everything immediately.',
        'When explaining report issues, Gemini receives only non-personal issue codes and document types—never names or DOBs.',
      ],
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'Common questions',
      items: [
        {
          q: 'Is it free?',
          a: 'Yes—DocuCheck is an open portfolio project built on free-tier MongoDB Atlas and Google Gemini API quotas. No subscriptions or payments are involved.',
        },
        {
          q: 'Are my documents safe?',
          a: 'Files are validated by magic bytes, encrypted with AES-256-GCM at rest, Aadhaar-masked, and auto-deleted after 24 hours. However, when using a free-tier Gemini API key, Google may review submitted prompts/images—so always use dummy documents only.',
        },
        {
          q: 'Does it guarantee approval?',
          a: 'No. Portal rules vary by state, board, and issuing authority. DocuCheck reduces rejection risk by catching common mismatches and sizing errors before you submit.',
        },
        {
          q: 'Which documents are supported?',
          a: 'Aadhaar Card, Class 10 Marksheet, Class 12 Marksheet, Income Certificate, Caste Certificate, Passport Photo, and Signature (JPG, PNG, or PDF up to 5 MB).',
        },
        {
          q: 'Why is the affidavit draft English-only?',
          a: 'pdf-lib standard Helvetica fonts do not support Devanagari glyph shaping, and most Indian notary/court name-variation affidavits are executed in English. Hindi guidance is provided directly in the web report dashboard.',
        },
      ],
    },
    cta: {
      title: 'Ready to catch mismatches before submission?',
      subtitle: 'Create a free workspace or sign in with the seeded fake demo account.',
      primary: 'Get started free',
      secondary: 'Login to workspace',
    },
    footer: {
      privacy: 'Privacy & Data Policy',
      github: 'GitHub Repository',
      portfolio: 'Built as a portfolio project',
    },
  },
  hi: {
    nav: {
      howItWorks: 'कैसे काम करता है',
      features: 'सुविधाएँ',
      privacy: 'गोपनीयता',
      faq: 'सवाल-जवाब',
      login: 'लॉगिन',
      getStarted: 'शुरू करें',
      openDashboard: 'डैशबोर्ड खोलें',
    },
    hero: {
      badge: 'भारतीय सरकारी पोर्टल आवेदन से पहले जांच',
      title: 'सरकारी आवेदन से पहले दस्तावेज़ की गलतियाँ पकड़ें',
      subtitle:
        'आवेदन जमा करने से पहले आधार, मार्कशीट और प्रमाणपत्रों में नाम की वर्तनी, जन्मतिथि की अदला-बदली, समाप्त प्रमाणपत्र और फोटो साइज की जांच करें।',
      primaryCta: 'मुफ़्त शुरू करें',
      secondaryCta: 'प्रक्रिया देखें',
      riskLabel: 'अस्वीकृति जोखिम',
      riskHigh: 'उच्च जोखिम — अंतर मिला',
      riskLow: 'कम जोखिम — जांच के लिए तैयार',
      simulateFix: 'सुधार देखें',
      showMismatch: 'अंतर दिखाएं',
      stampVerified: 'सत्यापित',
    },
    problem: {
      eyebrow: 'आवेदन क्यों रद्द होते हैं',
      title: 'छोटी लिपिकीय गलतियों से आवेदन अस्वीकार हो जाते हैं',
      items: [
        {
          title: 'नाम की वर्तनी व इनिशियल',
          desc: 'आधार पर “Rajesh K. Sharma” और 10वीं की मार्कशीट पर “Rajesh Kumar Sharma”।',
        },
        {
          title: 'जन्मतिथि में दिन/माह का बदलाव',
          desc: '05/03/2001 बनाम 03/05/2001 जैसी तारीख की असंगति।',
        },
        {
          title: 'समय-सीमा समाप्त प्रमाणपत्र',
          desc: '12 महीने से अधिक पुराने आय या श्रेणी प्रमाणपत्र।',
        },
        {
          title: 'गलत फोटो व हस्ताक्षर साइज',
          desc: 'पिक्सेल आयाम या 30–50 KB सीमा से अधिक होने पर अपलोड अस्वीकृति।',
        },
      ],
    },
    howItWorks: {
      eyebrow: 'कार्यप्रणाली',
      title: 'DocuCheck 4 आसान चरणों में काम करता है',
      steps: [
        {
          title: 'वर्कस्पेस बनाएं',
          desc: 'सही नियम चुनने के लिए छात्रवृत्ति, परीक्षा, पासपोर्ट या KYC श्रेणी चुनें।',
        },
        {
          title: 'दस्तावेज़ अपलोड करें',
          desc: 'JPG, PNG या PDF डालें—मैजिक बाइट्स जांच और AES-256-GCM एन्क्रिप्शन के साथ।',
        },
        {
          title: 'विवरण जांचें और पुष्टि करें',
          desc: 'AI विवरण पढ़ता है; खाली या कम-भरोसे वाले फ़ील्ड पीले रंग में दिखते हैं।',
        },
        {
          title: 'रिपोर्ट और सुधार पाएं',
          desc: 'नियम-आधारित जांच स्कोर देती है और अंग्रेज़ी/हिंदी सुधार, हलफनामा ड्राफ्ट व रीसाइज्ड फोटो बनाती है।',
        },
      ],
    },
    demo: {
      eyebrow: 'इंटरैक्टिव डेमो',
      title: 'ब्राउज़र में चेकर आज़माएं',
      subtitle: 'देखें कि DocuCheck नाम के अंतर और जन्मतिथि के दिन/माह बदलाव को कैसे पकड़ता है।',
      note: 'यह डेमो केवल आपके ब्राउज़र में चलता है। कुछ भी अपलोड नहीं होता।',
      nameALabel: 'दस्तावेज़ A पर नाम (जैसे आधार)',
      nameBLabel: 'दस्तावेज़ B पर नाम (जैसे 10वीं मार्कशीट)',
      dobALabel: 'दस्तावेज़ A पर जन्मतिथि',
      dobBLabel: 'दस्तावेज़ B पर जन्मतिथि',
      presetsLabel: 'उदाहरण चुनें:',
      readinessLabel: 'डेमो तैयारी स्कोर',
    },
    features: {
      eyebrow: 'मुख्य विशेषताएँ',
      title: 'भारतीय आवेदन प्रक्रिया के लिए डिज़ाइन किया गया',
      items: [
        {
          title: 'AI दस्तावेज़ रीडिंग',
          desc: 'Gemini Vision आधार, मार्कशीट, आय व जाति प्रमाणपत्र पढ़कर सख्त JSON देता है—अनुमान कभी नहीं लगाता।',
        },
        {
          title: 'नियम-आधारित क्रॉस-चेक',
          desc: 'निर्धारित कोड नाम, तारीख, गायब दस्तावेज़ और 12-माह वैधता नियम जांचता है।',
        },
        {
          title: 'अंग्रेज़ी व हिंदी मार्गदर्शन',
          desc: 'अस्वीकृति का कारण और सुधार के कदम, बिल्ट-इन स्टैटिक फ़ॉलबैक के साथ।',
        },
        {
          title: 'हलफनामा ड्राफ्ट PDF',
          desc: 'नाम में अंतर होने पर सत्यापित डेटा से वॉटरमार्क वाला ड्राफ्ट PDF बनता है।',
        },
        {
          title: 'फोटो व हस्ताक्षर रीसाइज़र',
          desc: 'मेमोरी में ही पिक्सेल और KB साइज जांचकर पोर्टल के अनुसार JPG बनाता है।',
        },
        {
          title: 'चेकलिस्ट PDF',
          desc: 'तैयार, त्रुटि वाले और गायब दस्तावेज़ों की पूरी सूची डाउनलोड करें।',
        },
      ],
    },
    privacy: {
      eyebrow: 'गोपनीयता',
      title: 'ईमानदार सुरक्षा और सीमित डेटा संग्रहण',
      notice: 'केवल डमी दस्तावेज़ उपयोग करें। फ्री-टियर AI सबमिट किए गए डेटा का उपयोग कर सकता है।',
      points: [
        'अपलोड की गई फ़ाइलें AES-256-GCM से एन्क्रिप्ट होकर रैंडम UUID नाम से सुरक्षित रहती हैं।',
        'आधार नंबर के केवल अंतिम 4 अंक (XXXX XXXX 1234) सेव किए जाते हैं।',
        'एन्क्रिप्टेड फ़ाइलें, दस्तावेज़ और रिपोर्ट 24 घंटे बाद स्वतः हट जाते हैं।',
        'पासवर्ड-पुष्टि वाला “Delete All My Data” बटन तुरंत पूरा डेटा मिटा देता है।',
        'समस्या समझाने के लिए Gemini को केवल कोड व दस्तावेज़ प्रकार भेजे जाते हैं—नाम या जन्मतिथि नहीं।',
      ],
    },
    faq: {
      eyebrow: 'सामान्य प्रश्न',
      title: 'अक्सर पूछे जाने वाले सवाल',
      items: [
        {
          q: 'क्या यह मुफ़्त है?',
          a: 'हाँ—DocuCheck एक पोर्टफोलियो प्रोजेक्ट है जो फ्री-टियर MongoDB Atlas और Gemini API का उपयोग करता है।',
        },
        {
          q: 'क्या मेरे दस्तावेज़ सुरक्षित हैं?',
          a: 'फ़ाइलें AES-256-GCM से एन्क्रिप्ट होती हैं और 24 घंटे में डिलीट हो जाती हैं। फिर भी फ्री-टियर Gemini के कारण हमेशा केवल डमी दस्तावेज़ ही उपयोग करें।',
        },
        {
          q: 'क्या यह आवेदन स्वीकृति की गारंटी देता है?',
          a: 'नहीं। हर पोर्टल और प्राधिकरण के नियम अलग होते हैं—यह टूल जमा करने से पहले सामान्य त्रुटियों का जोखिम कम करता है।',
        },
        {
          q: 'कौन-कौन से दस्तावेज़ समर्थित हैं?',
          a: 'आधार कार्ड, 10वीं व 12वीं मार्कशीट, आय प्रमाणपत्र, जाति प्रमाणपत्र, फोटो और हस्ताक्षर (5 MB तक JPG, PNG, PDF)।',
        },
        {
          q: 'हलफनामा ड्राफ्ट केवल अंग्रेज़ी में क्यों है?',
          a: 'pdf-lib के मानक फ़ॉन्ट देवनागरी को सही रूप से रेंडर नहीं करते, और अधिकांश कोर्ट/नोटरी हलफनामे अंग्रेज़ी में बनते हैं। हिंदी मार्गदर्शन वेब रिपोर्ट में उपलब्ध है।',
        },
      ],
    },
    cta: {
      title: 'जमा करने से पहले दस्तावेज़ जांचने के लिए तैयार हैं?',
      subtitle: 'नया खाता बनाएं या सीडेड डेमो खाते से आज़माएं।',
      primary: 'मुफ़्त शुरू करें',
      secondary: 'वर्कस्पेस में लॉगिन करें',
    },
    footer: {
      privacy: 'गोपनीयता व डेटा नीति',
      github: 'GitHub रिपॉजिटरी',
      portfolio: 'पोर्टफोलियो प्रोजेक्ट के रूप में निर्मित',
    },
  },
};
